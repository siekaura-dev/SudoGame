(function () {
  const G = window.Game;
  const PF = (G.postfx = { active: false, crt: false, bloom: true, threshold: 0.78, bloomAmount: 0.6 });
  let gl;
  let out;
  let src;
  let sceneTex;
  let quad;
  const progs = {};
  const targets = {};

  const VS = 'attribute vec2 p; varying vec2 v_uv; void main(){ v_uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';

  const FS_BRIGHT = `
    precision mediump float;
    varying vec2 v_uv;
    uniform sampler2D u_tex;
    uniform float u_thr;
    void main() {
      vec3 c = texture2D(u_tex, v_uv).rgb;
      float l = max(max(c.r, c.g), c.b);
      float k = smoothstep(u_thr, 1.0, l);
      gl_FragColor = vec4(c * k, 1.0);
    }`;

  const FS_BLUR = `
    precision mediump float;
    varying vec2 v_uv;
    uniform sampler2D u_tex;
    uniform vec2 u_dir;
    void main() {
      vec3 s = texture2D(u_tex, v_uv).rgb * 0.227027;
      s += (texture2D(u_tex, v_uv + u_dir).rgb + texture2D(u_tex, v_uv - u_dir).rgb) * 0.1945946;
      s += (texture2D(u_tex, v_uv + u_dir * 2.0).rgb + texture2D(u_tex, v_uv - u_dir * 2.0).rgb) * 0.1216216;
      s += (texture2D(u_tex, v_uv + u_dir * 3.0).rgb + texture2D(u_tex, v_uv - u_dir * 3.0).rgb) * 0.054054;
      s += (texture2D(u_tex, v_uv + u_dir * 4.0).rgb + texture2D(u_tex, v_uv - u_dir * 4.0).rgb) * 0.016216;
      gl_FragColor = vec4(s, 1.0);
    }`;

  const FS_FINAL = `
    precision mediump float;
    varying vec2 v_uv;
    uniform sampler2D u_scene;
    uniform sampler2D u_b1;
    uniform sampler2D u_b2;
    uniform float u_crt;
    uniform float u_bloom;
    uniform float u_time;
    uniform vec2 u_src;

    vec2 curve(vec2 uv) {
      uv = uv * 2.0 - 1.0;
      vec2 off = abs(uv.yx) / vec2(7.0, 5.5);
      uv += uv * off * off;
      return uv * 0.5 + 0.5;
    }

    void main() {
      vec2 uv = v_uv;
      if (u_crt > 0.5) uv = curve(uv);
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        gl_FragColor = vec4(0.02, 0.01, 0.04, 1.0);
        return;
      }
      float ca = u_crt * 0.0008;
      vec3 col;
      col.r = texture2D(u_scene, uv + vec2(ca, 0.0)).r;
      col.g = texture2D(u_scene, uv).g;
      col.b = texture2D(u_scene, uv - vec2(ca, 0.0)).b;
      vec3 bl = texture2D(u_b1, uv).rgb * 0.55 + texture2D(u_b2, uv).rgb * 0.75;
      col += bl * u_bloom;
      if (u_crt > 0.5) {
        float row = fract(uv.y * u_src.y);
        float d = abs(row - 0.5) * 2.0;
        col *= 1.0 - 0.2 * d * d;
        float px = mod(gl_FragCoord.x, 3.0);
        vec3 mask = vec3(0.92);
        if (px < 1.0) mask.r = 1.0; else if (px < 2.0) mask.g = 1.0; else mask.b = 1.0;
        col *= mask * 1.1;
        vec2 e = uv * (1.0 - uv);
        float vig = pow(clamp(e.x * e.y * 18.0, 0.0, 1.0), 0.28);
        col *= mix(0.55, 1.0, vig);
        float edge = smoothstep(0.0, 0.006, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
        col *= edge;
      }
      gl_FragColor = vec4(col, 1.0);
    }`;

  function compile(type, code) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    return { p, u: (n) => u[n] || (u[n] = gl.getUniformLocation(p, n)) };
  }
  function texture(filter) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h) {
    const tex = texture(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer incomplete');
    return { tex, fb, w, h };
  }
  function pass(pr, tgt, bindings, set) {
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, tgt ? tgt.fb : null);
    gl.viewport(0, 0, tgt ? tgt.w : out.width, tgt ? tgt.h : out.height);
    bindings.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    set(pr);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  PF.init = function (outCanvas, srcCanvas) {
    out = outCanvas;
    src = srcCanvas;
    try {
      gl = out.getContext('webgl', { alpha: false, antialias: false }) || out.getContext('experimental-webgl');
      if (!gl) return false;
      progs.bright = program(FS_BRIGHT);
      progs.blur = program(FS_BLUR);
      progs.final = program(FS_FINAL);
      quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      sceneTex = texture(gl.NEAREST);
      const w = src.width;
      const h = src.height;
      targets.t0 = target(w, h);
      targets.t1 = target(Math.round(w / 2), Math.round(h / 2));
      targets.t2 = target(Math.round(w / 2), Math.round(h / 2));
      targets.t3 = target(Math.round(w / 4), Math.round(h / 4));
      targets.t4 = target(Math.round(w / 4), Math.round(h / 4));
      out.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        PF.active = false;
      });
      PF.active = true;
      return true;
    } catch (e) {
      console.warn('postfx disabled:', e.message);
      PF.active = false;
      return false;
    }
  };

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.min(3840, Math.max(2, Math.round(out.clientWidth * dpr)));
    const h = Math.min(2160, Math.max(2, Math.round(out.clientHeight * dpr)));
    if (out.width !== w || out.height !== h) {
      out.width = w;
      out.height = h;
    }
  }

  PF.draw = function (time) {
    if (!PF.active) return;
    fit();
    const T = targets;
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    const filt = window.Game.smooth || out.width < src.width ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);

    if (PF.bloom) {
      pass(progs.bright, T.t0, [sceneTex], (p) => gl.uniform1f(p.u('u_thr'), PF.threshold));
      const q = src.height / 360;
      pass(progs.blur, T.t1, [T.t0.tex], (p) => gl.uniform2f(p.u('u_dir'), (2 * q) / T.t0.w, 0));
      pass(progs.blur, T.t2, [T.t1.tex], (p) => gl.uniform2f(p.u('u_dir'), 0, (1.5 * q) / T.t1.h));
      pass(progs.blur, T.t3, [T.t2.tex], (p) => gl.uniform2f(p.u('u_dir'), (2 * q) / T.t2.w, 0));
      pass(progs.blur, T.t4, [T.t3.tex], (p) => gl.uniform2f(p.u('u_dir'), 0, (1.5 * q) / T.t3.h));
    }
    pass(progs.final, null, [sceneTex, T.t2.tex, T.t4.tex], (p) => {
      gl.uniform1i(p.u('u_scene'), 0);
      gl.uniform1i(p.u('u_b1'), 1);
      gl.uniform1i(p.u('u_b2'), 2);
      gl.uniform1f(p.u('u_crt'), PF.crt ? 1 : 0);
      gl.uniform1f(p.u('u_bloom'), PF.bloom ? PF.bloomAmount : 0);
      gl.uniform1f(p.u('u_time'), time);
      gl.uniform2f(p.u('u_src'), 640, 360);
    });
  };
})();
