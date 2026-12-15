// Banash: cel-shaded monkey rig built from Path2D parts (ported from banash-cel-shaded-rig-v7).
// The rig is authored in its own units (feet on y = 0, facing right) and scaled by K_RIG into game units.
// It reads the same pose fields as the old rig: armF/armB [dx, dy, raised], legF/legB [dx, dy], hy, eyesClosed, noTail, sprites.
(function () {
  const G = window.Game;
  if (!G.modern) return;
  const m = G.monkey;
  const TAU = Math.PI * 2;
  const K_RIG = 0.1995;
  const OX = 10;

  const C = {
    line: '#3a1a0c',
    fur: '#c96f28',
    furLight: '#e8954a',
    furDark: '#9e4c14',
    back: '#9c4b16',
    cream: '#fae0b8',
    creamShade: '#e3b882',
    scarf: '#e63946',
    scarfDark: '#a61c28',
    leaf: '#68c13c',
    leafDark: '#3f8f20',
    stem: '#6e3d14',
  };

  const P = (d) => new Path2D(d);
  const PARTS = {
    torso: P('M-22 -74 C-28 -106 -16 -136 8 -136 C28 -136 34 -106 25 -78 C18 -60 -15 -58 -22 -74 Z'),
    torsoShade: P('M-22 -74 C-28 -106 -16 -136 2 -136 C-8 -118 -8 -86 6 -65 C-8 -62 -18 -66 -22 -74 Z'),
    belly: P('M6 -125 C22 -120 26 -98 20 -78 C14 -68 1 -72 -1 -88 C-2 -106 -1 -121 6 -125 Z'),
    head: P('M14 -206 C-14 -206 -30 -186 -28 -160 C-26 -136 -6 -122 16 -122 C40 -122 56 -140 56 -164 C56 -188 38 -206 14 -206 Z'),
    headShade: P('M-28 -160 C-26 -136 -6 -122 16 -122 C28 -122 38 -126 44 -133 C24 -130 -6 -138 -14 -164 C-18 -178 -14 -194 -4 -202 C-19 -196 -29 -179 -28 -160 Z'),
    headHighlight: P('M6 -201 C22 -202 36 -196 44 -186 C34 -192 18 -194 4 -192 C-4 -191 -4 -199 6 -201 Z'),
    face: P('M18 -188 C28 -193 38 -187 40 -178 C43 -186 52 -188 57 -180 C61 -173 58 -164 54 -160 C63 -154 66 -142 60 -132 C54 -122 38 -120 26 -124 C14 -128 10 -139 14 -150 C9 -162 9 -182 18 -188 Z'),
    faceShade: P('M14 -150 C10 -139 14 -128 26 -124 C38 -120 54 -122 60 -132 C50 -127 32 -127 22 -134 C16 -138 15 -144 14 -150 Z'),
    ear: P('M-12 -180 C-28 -180 -32 -160 -24 -150 C-16 -140 0 -142 2 -154 C4 -166 0 -180 -12 -180 Z'),
    earIn: P('M-13 -172 C-22 -172 -24 -160 -19 -154 C-14 -148 -5 -150 -4 -157 C-3 -164 -6 -172 -13 -172 Z'),
    earSwirl: P('M-17 -162 Q-11 -165 -9 -158'),
    eyeL: P('M30 -180 C37 -180 40 -173 40 -166 C40 -159 36 -155 31 -155 C25 -155 23 -160 23 -167 C23 -174 25 -180 30 -180 Z'),
    eyeR: P('M48 -179 C54 -179 56 -172 56 -166 C56 -160 53 -156 48 -156 C43 -156 41 -160 41 -167 C41 -174 43 -179 48 -179 Z'),
    blinkL: P('M24 -167 Q31 -161 38 -167'),
    blinkR: P('M43 -167 Q49 -161 55 -167'),
    browL: P('M22 -184 Q30 -191 39 -185'),
    browR: P('M43 -185 Q50 -190 56 -184'),
    nose: P('M50 -150 Q55 -153 58 -148 Q57 -144 52 -144 Q48 -146 50 -150 Z'),
    smile: P('M35 -136 Q46 -129 57 -138'),
    stem: P('M14 -204 Q13 -214 16 -221'),
    leafA: P('M15 -216 C2 -218 -14 -228 -16 -245 C0 -248 13 -233 15 -216 Z'),
    leafAVein: P('M14 -217 Q2 -228 -10 -240'),
    leafB: P('M16 -216 C28 -226 43 -230 52 -221 C43 -207 28 -209 16 -216 Z'),
    leafBVein: P('M17 -216 Q32 -219 46 -220'),
    scarfBand: P('M-15 -132 Q8 -124 30 -132 Q34 -124 29 -118 Q8 -110 -15 -120 Q-19 -126 -15 -132 Z'),
    scarfFold: P('M-10 -126 Q8 -119 26 -126'),
    scarfKnot: P('M-17 -129 C-24 -129 -26 -119 -18 -117 C-11 -116 -10 -128 -17 -129 Z'),
    handGround: P('M-7 -2 C-11 2 -10 8 -4 9 L11 9 C17 9 18 3 13 0 C9 -3 2 -4 -7 -2 Z'),
    handKnuckle: P('M4 2 Q8 2 9 8'),
    foot: P('M-7 -2 C-9 6 -5 10 4 10 L23 10 C29 10 29 3 23 1 C17 -1 8 -4 -7 -2 Z'),
    footToe: P('M18 4 Q23 4 24 9'),
  };

  function capsule(len, w0, w1) {
    const a = w0 / 2;
    const b = w1 / 2;
    return P(`M${-a} 0 A${a} ${a} 0 0 1 ${a} 0 L${b} ${len} A${b} ${b} 0 0 1 ${-b} ${len} Z`);
  }
  const BONES = {
    upperArm: { len: 37, w0: 16, w1: 13, path: capsule(37, 16, 13) },
    foreArm: { len: 35, w0: 13, w1: 12, path: capsule(35, 13, 12) },
    thigh: { len: 25, w0: 24, w1: 17, path: capsule(25, 24, 17) },
    shin: { len: 25, w0: 17, w1: 14, path: capsule(25, 17, 14) },
  };

  function paint(ctx, path, fill, line = 3) {
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (line) {
      ctx.lineWidth = line;
      ctx.strokeStyle = C.line;
      ctx.stroke(path);
    }
  }
  function line(ctx, path, w, col) {
    ctx.lineWidth = w;
    ctx.strokeStyle = col || C.line;
    ctx.stroke(path);
  }
  function at(ctx, p, rot, fn) {
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.rotate(rot || 0);
    fn();
    ctx.restore();
  }
  function ik(s, t, a, b, bend) {
    const dx = t[0] - s[0];
    const dy = t[1] - s[1];
    const d = Math.min(a + b - 0.01, Math.max(0.01, Math.hypot(dx, dy)));
    const cosA = (a * a + d * d - b * b) / (2 * a * d);
    const ang = Math.atan2(dy, dx) + bend * Math.acos(Math.max(-1, Math.min(1, cosA)));
    return [s[0] + Math.cos(ang) * a, s[1] + Math.sin(ang) * a];
  }
  function solveLimb(s, target, up, low, bend) {
    const j = ik(s, target, up.len, low.len, bend);
    const dir = Math.atan2(target[1] - j[1], target[0] - j[0]);
    const tip = [j[0] + Math.cos(dir) * low.len, j[1] + Math.sin(dir) * low.len];
    const ang1 = Math.atan2(j[1] - s[1], j[0] - s[0]) - Math.PI / 2;
    const ang2 = dir - Math.PI / 2;
    return { s, j, tip, dir, ang1, ang2, up, low };
  }
  function drawLimb(ctx, L, fill, bend, maskShoulder) {
    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = C.line;
    at(ctx, L.s, L.ang1, () => ctx.stroke(L.up.path));
    at(ctx, L.j, L.ang2, () => ctx.stroke(L.low.path));
    ctx.fillStyle = fill;
    at(ctx, L.s, L.ang1, () => ctx.fill(L.up.path));
    at(ctx, L.j, L.ang2, () => ctx.fill(L.low.path));
    ctx.beginPath();
    ctx.arc(L.j[0], L.j[1], L.low.w0 * 0.49, 0, TAU);
    ctx.fill();
    if (maskShoulder) {
      at(ctx, L.s, L.ang1, () => {
        ctx.beginPath();
        ctx.arc(0, -1, L.up.w0 * 0.48, Math.PI, TAU);
        ctx.fill();
      });
    }
    const bis = (L.ang1 + L.ang2) * 0.5 + Math.PI / 2;
    const side = bend > 0 ? 1 : -1;
    const cx = L.j[0] + Math.cos(bis + (side * Math.PI) / 2) * (L.low.w0 * 0.22);
    const cy = L.j[1] + Math.sin(bis + (side * Math.PI) / 2) * (L.low.w0 * 0.22);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, L.low.w0 * 0.28, bis - 0.5, bis + 0.5);
    ctx.stroke();
    ctx.restore();
  }
  function rotPt(pt, pivot, ang) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const dx = pt[0] - pivot[0];
    const dy = pt[1] - pivot[1];
    return [pivot[0] + dx * c - dy * s, pivot[1] + dx * s + dy * c];
  }

  // Game units <-> rig units. The old rig's hand targets are kept so props (vine, banana) still line up.
  const toRig = (g) => [g[0] / K_RIG + OX, g[1] / K_RIG];
  const toGame = (r) => [(r[0] - OX) * K_RIG, r[1] * K_RIG];
  const oldHand = (a, x0) => (a[2] ? [x0 + a[0] + 2, -32 + a[1]] : [x0 + a[0] + 2, -9 + a[1]]);

  // Walk phase follows distance travelled so feet do not slide. One gait cycle covers STRIDE game units.
  const STRIDE = 25;
  const DEPTH_STEP = 3;
  let dist = 0;
  let climbDist = 0;
  let lastX = m.x;
  let lastY = m.y;
  G.on('update', () => {
    dist += Math.abs(m.x - lastX);
    // Walking into or out of the distance between scenes only changes y, so count that as walking too.
    // A small step in y covers more ground in depth, hence the factor.
    if (GAIT[m.pose]) dist += Math.abs(m.y - lastY) * DEPTH_STEP;
    climbDist += lastY - m.y;
    lastX = m.x;
    lastY = m.y;
  });

  // A raised hand goes forward and up in front of the chin, the highest the leaning body can reach without covering the face.
  const raised = (a, front) => (front ? [98 + a[0] * 2, -70 + a[1] * 2] : [86 + a[0] * 2, -64 + a[1] * 2]);
  const GAIT = { walk: 1, run: 1 };
  // Overhand throw. The leaning body cannot lift a hand above the head, so the wind-up cocks the arm up behind
  // the head (drawn behind it) and the release swings it forward and up with the elbow slightly bent.
  // The throwing shoulder is lifted by `lift` rig units; it is hidden behind the head, so only the raised forearm shows.
  const WINDUP = { hand: [6, -190], lift: 62, behind: true };
  const RELEASE = { hand: [94, -114], behind: false };
  const THROW_ARM = { windup: WINDUP, stonewind: WINDUP, throw: RELEASE, stonethrow: RELEASE };
  const HANG_FROM_HANDS = { vinehang: 1 };
  // A raised front arm bends up at the shoulder and the elbow: the shoulder sits under the chin, the upper arm angles
  // up and forward, and the forearm rises in front of the face so the hand ends beside the eyes.
  // A raised back arm lifts its shoulder behind the head and bends up above it.
  // These poses keep the forward reach because the hand must stay at the mouth, in the water or on a grip.
  const KEEP_FORWARD = { eat: 1, swim: 1, hang: 1, vinehang: 1, climb: 1 };
  const RAISE_SHOULDER = [45, -60];
  const RAISE_HAND = [90, -104];
  const UP_LIFT = 62;
  // Pulls a hand target in so the arm never locks straight (total arm length is 72).
  function reachUp(sh, t) {
    const dx = t[0] - sh[0];
    const dy = t[1] - sh[1];
    const d = Math.hypot(dx, dy);
    const k = d > 64 ? 64 / d : 1;
    return [sh[0] + dx * k, sh[1] + dy * k];
  }

  // Climbing: the body pitches up by CLIMB_PITCH so the leaning spine stands on the trunk (the lean itself is unchanged), the head is turned back by CLIMB_HEAD so it looks up,
  // and hands and feet grab the trunk's near edge. Grip points are in a game-aligned frame in rig units, where
  // x = GRIP_X is the trunk surface. A limb holds still on the bark as the body rises, then lets go and reaches up again.
  const CLIMB_PITCH = -1.0;
  const CLIMB_HEAD = 0.45;
  const CLIMB_ORIGIN = [7, -8];
  const GRIP_X = -5;
  // Each scene's climbable trunk, matching its trunk() call: base y, top y, base width minus w, top width minus w, lean.
  // The whole body slides sideways with height so the grip overlaps the trunk's near edge by GRIP_OVERLAP game units,
  // the same as the tuned jungle climb. Scenes not listed keep the fixed placement.
  const TRUNKS = {
    jungle: { yb: 153, yt: 40, wb: 3, wt: -2, lean: 0 },
    lake: { yb: 152, yt: 66, wb: 3, wt: -4, lean: -5 },
    falls: { yb: 152, yt: 66, wb: 3, wt: -4, lean: -5 },
  };
  const GRIP_OVERLAP = 5;
  const GRIP_HEIGHT = 18;
  function trunkEdgeX(y) {
    if (G.wallEdge != null) return G.wallEdge;
    const T = G.TREE;
    const tr = TRUNKS[G.scene];
    if (!T || !tr) return null;
    const wb = T.w + tr.wb;
    const wt = T.w + tr.wt;
    const side = -m.facing;
    const y0 = tr.yb - 8;
    const t = G.clamp((y0 - y) / (y0 - tr.yt), 0, 1);
    const p0 = T.x + (side * wb) / 2;
    const p1 = T.x + (side * wt) / 2 + tr.lean * 0.5;
    const p2 = T.x + (side * wt) / 2 + tr.lean;
    return (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
  }
  function climbShift() {
    const edge = trunkEdgeX(m.y - GRIP_HEIGHT);
    if (edge === null) return 0;
    const palm = CLIMB_ORIGIN[0] + K_RIG * (GRIP_X + 9);
    return (edge - m.x) * m.facing + GRIP_OVERLAP - palm;
  }
  const CLIMB_STEP = 10;
  const toLocal = (q) => {
    const c = Math.cos(-CLIMB_PITCH);
    const s = Math.sin(-CLIMB_PITCH);
    return [q[0] * c - q[1] * s + OX, q[0] * s + q[1] * c];
  };
  function grab(u, base, span) {
    const f = ((u % 1) + 1) % 1;
    if (f < 0.75) return [GRIP_X, base - span / 2 + (span * f) / 0.75];
    const s = (f - 0.75) / 0.25;
    return [GRIP_X - 8 * Math.sin(Math.PI * s), base + span / 2 - span * s];
  }
  // Rotation that turns a hand or foot so its palm or sole faces the trunk with fingers or toes up.
  const GRIP_ROT = -Math.PI / 2 - CLIMB_PITCH;

  // In the water the body is clipped 10 game units above the feet, which puts the leaning mouth on the surface.
  // Swimming lifts Banash by SWIM_UP game units and tips the chin up so the face stays above the water.
  const SWIM_UP = 6;
  const SWIM_HEAD = -0.15;
  // Tail hang. modern.js flips the rig upside down (y' = 11 - y, in units of 1/1.5 game units). Banash then
  // turns about the hip so the spine hangs straight down, and the tail runs from the hip up to the branch and
  // wraps around it. HANG_UP pulls him up toward the branch, in rig units.
  const HANG_UP = 40;
  const BRANCH_MID = 2.5;
  const BRANCH_R = 2.2;
  const worldToRigY = (wy) => (11 + 1.5 * (m.y - wy)) / K_RIG - HANG_UP;
  // On the ground Banash is drawn GROUND_DROP game units lower so his feet sit in front of the tree trunk bases.
  const GROUND_DROP = 6;
  const groundDrop = () => (m.loc === 'ground' && m.pose !== 'climb' ? GROUND_DROP * (1 - (m.depth || 0)) : 0);

  function drawBanash(ctx, o) {
    const climbing = m.pose === 'climb';
    const swimming = m.loc === 'water';
    const moving = !!GAIT[m.pose];
    const amp = moving ? 1 : 0;
    const w = moving ? (dist / STRIDE) * TAU : G.time * 1.5;
    const af = o.armF || [0, 0, 0];
    const ab = o.armB || [0, 0, 0];
    const lf = o.legF || [0, 0];
    const lb = o.legB || [0, 0];

    const spineAngle = 1.02 + (moving ? Math.sin(w * 2 - 0.4) * 0.05 : Math.sin(G.time * 2) * 0.02);
    const hipBounce = -Math.abs(Math.sin(w)) * 6.5 * amp;
    const hipSwayX = Math.sin(w) * 4 * amp;
    const hip = [-22 + hipSwayX, -42 + hipBounce];
    const shoulderSwayX = -Math.sin(w) * 3 * amp;
    const hipF = [hip[0] + 2, hip[1] - 2];
    const hipB = [hip[0] - 4, hip[1] - 4];
    const shFBase = rotPt([hip[0] + 6, hip[1] - 50], hip, spineAngle);
    const shBBase = rotPt([hip[0] - 2, hip[1] - 52], hip, spineAngle);
    const shF = [shFBase[0] + shoulderSwayX, shFBase[1]];
    const shB = [shBBase[0] + shoulderSwayX, shBBase[1]];

    let fF;
    let fB;
    let hF;
    let hB;
    if (moving) {
      const hindStep = (off, depthY) => {
        const c = Math.cos(w + off);
        const lift = c > 0 ? Math.pow(c, 0.75) * 16 : 0;
        return [-20 + Math.sin(w + off) * 25, depthY - lift];
      };
      const handStep = (off, depthY) => {
        const c = Math.cos(w + off);
        const lift = c > 0 ? Math.pow(c, 0.85) * 11 : 0;
        return [34 + Math.sin(w + off) * 24, depthY - 8 - lift];
      };
      fF = hindStep(0, 0);
      fB = hindStep(Math.PI, -4);
      hF = handStep(Math.PI * 0.7, 0);
      hB = handStep(Math.PI * 1.7, -4);
    } else {
      const R = 1 / K_RIG;
      fF = [-14 + lf[0] * R, Math.min(0, lf[1] * R)];
      fB = [-26 + lb[0] * R, Math.min(-4, -4 + lb[1] * R)];
      hF = af[2] ? raised(af, true) : [34 + af[0] * R, Math.min(-8, -8 + af[1] * R)];
      hB = ab[2] ? raised(ab, false) : [26 + ab[0] * R, Math.min(-12, -12 + ab[1] * R)];
    }
    const hyR = (o.hy || 0) / K_RIG;
    const throwArm = THROW_ARM[m.pose];
    if (throwArm && throwArm.behind) {
      shF[1] -= throwArm.lift;
      hF = reachUp(shF, [throwArm.hand[0], throwArm.hand[1] + hyR]);
    }
    const upF = !moving && af[2] && !KEEP_FORWARD[m.pose] && !(throwArm && throwArm.behind);
    const upB = !moving && ab[2] && !KEEP_FORWARD[m.pose];
    if (upF) {
      shF[0] = RAISE_SHOULDER[0];
      shF[1] = RAISE_SHOULDER[1] + hyR;
      const base = throwArm ? throwArm.hand : RAISE_HAND;
      hF = reachUp(shF, [base[0] + af[0] * 3, base[1] + af[1] * 3 + hyR]);
    }
    if (upB) {
      shB[1] -= UP_LIFT;
      hB = reachUp(shB, [44 + ab[0] * 3, -164 + ab[1] * 3 + hyR]);
    }
    // Hang targets are given in the hanging frame (spine straight up from the hip) and turned back into rig space,
    // since the whole body is drawn rotated by -spineAngle about the hip. Arms dangle past the head, legs fold up.
    const hanging = !!o.hang;
    if (hanging) {
      const sw = af[0] * 6;
      const toRigFrame = (v) => rotPt([hip[0] + v[0], hip[1] + v[1]], hip, spineAngle);
      hF = toRigFrame([52 + sw, -110]);
      hB = toRigFrame([14 - sw, -122]);
      fF = toRigFrame([26, 22]);
      fB = toRigFrame([14, 28]);
    }
    if (climbing) {
      const u = climbDist / CLIMB_STEP;
      hF = toLocal(grab(u, -60, 22));
      hB = toLocal(grab(u + 0.5, -44, 22));
      fF = toLocal(grab(u + 0.5, -2, 18));
      fB = toLocal(grab(u, 8, 18));
    }

    // Poses that hang from the hands move the body so the front hand sits on the old rig's grip point.
    let lift = [0, 0];
    if (HANG_FROM_HANDS[m.pose] && af[2]) {
      const grip = toRig(oldHand(af, 6));
      lift = [grip[0] - hF[0], grip[1] - hF[1]];
    }

    const legB = solveLimb(hipB, fB, BONES.thigh, BONES.shin, -1);
    const armB = solveLimb(shB, hB, BONES.upperArm, BONES.foreArm, 1);
    const legF = solveLimb(hipF, fF, BONES.thigh, BONES.shin, -1);
    const armF = solveLimb(shF, hF, BONES.upperArm, BONES.foreArm, 1);

    const drawFoot = (L, fill, baseY, off) => {
      const fy = climbing || hanging ? L.tip[1] : Math.min(baseY, L.tip[1]);
      const rot = climbing ? GRIP_ROT : fy < baseY - 1 ? Math.cos(w + off) * 0.28 : 0;
      at(ctx, [L.tip[0], fy], rot, () => {
        paint(ctx, PARTS.foot, fill);
        line(ctx, PARTS.footToe, 2);
      });
    };
    const drawHand = (L, fill, baseY, off) => {
      const hy = climbing || hanging ? L.tip[1] : Math.min(baseY, L.tip[1]);
      const rot = climbing ? GRIP_ROT : hy < baseY - 1 ? Math.cos(w + off) * 0.35 : 0;
      at(ctx, [L.tip[0], hy], rot, () => {
        paint(ctx, PARTS.handGround, fill);
        line(ctx, PARTS.handKnuckle, 2);
      });
    };

    ctx.save();
    if (climbing) {
      ctx.translate(CLIMB_ORIGIN[0] + climbShift(), CLIMB_ORIGIN[1]);
      ctx.rotate(CLIMB_PITCH);
    }
    if (swimming) ctx.translate(0, -SWIM_UP);
    ctx.translate(0, groundDrop());
    ctx.scale(K_RIG, K_RIG);
    ctx.translate(-OX + lift[0], lift[1]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (hanging) {
      ctx.translate(0, HANG_UP);
      // The tail rises from the hip to the underside of the branch, then loops once around it.
      const bx = hip[0] - 6;
      const by = worldToRigY(G.TREE.branchY + BRANCH_MID);
      const r = BRANCH_R * 1.5 / K_RIG;
      const tail = new Path2D();
      tail.moveTo(hip[0] + 4, hip[1] + 6);
      tail.bezierCurveTo(hip[0] - 14, hip[1] + 40, bx + 18, by - r * 2.2, bx + r * 0.9, by - r * 0.9);
      tail.arc(bx, by, r * 1.15, -0.8, -0.8 + Math.PI * 1.7, false);
      line(ctx, tail, 16);
      line(ctx, tail, 10, C.fur);
      ctx.translate(hip[0], hip[1]);
      ctx.rotate(-spineAngle);
      ctx.translate(-hip[0], -hip[1]);
    }

    if (!o.noTail && !hanging) {
      ctx.save();
      ctx.translate(hip[0], hip[1]);
      ctx.rotate(spineAngle * 0.45);
      ctx.translate(0, 66);
      const tw = Math.sin(w * 2 - 0.8) * 10;
      const tc = Math.cos(w * 2 - 0.8) * 7;
      const tail = P(`M-18 -80 C-60 -88 -74 -132 -60 -172 C-48 -200 ${-20 + tw} -206 ${-12 + tw} -186 C${-6 + tw + tc} -174 ${-20 + tw} -166 ${-30 + tw} -172`);
      line(ctx, tail, 16);
      line(ctx, tail, 10, C.fur);
      ctx.restore();
    }

    drawLimb(ctx, legB, C.back, -1, false);
    drawFoot(legB, C.creamShade, -4, Math.PI);
    drawLimb(ctx, armB, C.back, 1, false);
    drawHand(armB, C.creamShade, -4, Math.PI * 1.7);

    ctx.save();
    ctx.translate(hip[0], hip[1]);
    ctx.rotate(spineAngle);
    ctx.translate(0, 66);
    paint(ctx, PARTS.torso, C.fur, 0);
    paint(ctx, PARTS.torsoShade, C.furDark, 0);
    paint(ctx, PARTS.belly, C.cream, 2.5);
    line(ctx, PARTS.torso, 3);
    ctx.restore();

    drawLimb(ctx, legF, C.fur, -1, true);
    const armBehind = throwArm && throwArm.behind;
    if (armBehind) {
      drawLimb(ctx, armF, C.fur, 1, true);
      drawHand(armF, C.cream, 0, Math.PI * 0.7);
    }
    drawFoot(legF, C.cream, 0, 0);

    const neck = rotPt([hip[0] + 10, hip[1] - 62], hip, spineAngle);
    const bobY = Math.sin(w * 2 - 0.7) * 2.5 * (moving ? 1 : 0.4);
    const tilt = Math.sin(w * 2 - 0.5) * 0.04 - 0.08 + (climbing ? CLIMB_HEAD : 0) + (swimming ? SWIM_HEAD : 0);
    ctx.save();
    ctx.translate(neck[0] - 10 + shoulderSwayX * 0.8, neck[1] + 128 + bobY + (o.hy || 0) / K_RIG);
    ctx.translate(12, -130);
    ctx.rotate(tilt);
    ctx.translate(-12, 130);

    const flap = Math.sin(w * 2 - 0.9) * 9;
    paint(ctx, P(`M-14 -121 C-30 -115 -42 ${-110 + flap * 0.85} -50 ${-96 + flap * 0.85} L-39 ${-91 + flap * 0.85} C-31 ${-102 + flap * 0.85} -18 -110 -8 -114 Z`), C.scarfDark);
    paint(ctx, P(`M-12 -127 C-30 -130 -48 ${-128 + flap} -64 ${-116 + flap} L-55 ${-106 + flap} C-41 ${-115 + flap} -24 -119 -10 -119 Z`), C.scarf);
    paint(ctx, PARTS.scarfBand, C.scarf, 3);
    line(ctx, PARTS.scarfFold, 2.2, C.scarfDark);
    paint(ctx, PARTS.scarfKnot, C.scarf, 3);

    paint(ctx, PARTS.ear, C.fur);
    paint(ctx, PARTS.earIn, C.cream, 0);
    line(ctx, PARTS.earSwirl, 2.2);

    paint(ctx, PARTS.head, C.fur, 0);
    paint(ctx, PARTS.headShade, C.furDark, 0);
    paint(ctx, PARTS.headHighlight, C.furLight, 0);
    line(ctx, PARTS.head, 3);

    paint(ctx, PARTS.face, C.cream, 0);
    paint(ctx, PARTS.faceShade, C.creamShade, 0);
    line(ctx, PARTS.face, 2.5);

    if (o.eyesClosed || G.time % 4.3 < 0.14) {
      line(ctx, PARTS.blinkL, 2.8);
      line(ctx, PARTS.blinkR, 2.8);
    } else {
      paint(ctx, PARTS.eyeL, '#fff', 2.5);
      paint(ctx, PARTS.eyeR, '#fff', 2.5);
      ctx.fillStyle = '#2a1206';
      ctx.beginPath();
      ctx.ellipse(33, -167, 4.4, 5.8, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(50, -167, 3.8, 5.2, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(34.8, -170, 1.9, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(51.5, -170, 1.6, 0, TAU);
      ctx.fill();
    }
    line(ctx, PARTS.browL, 3);
    line(ctx, PARTS.browR, 3);
    paint(ctx, PARTS.nose, C.furDark, 2);
    line(ctx, PARTS.smile, 2.8);

    line(ctx, PARTS.stem, 7);
    line(ctx, PARTS.stem, 3.5, C.stem);
    ctx.save();
    ctx.translate(15, -216);
    ctx.rotate(Math.sin(w * 2 - 1.1) * 0.14);
    ctx.translate(-15, 216);
    paint(ctx, PARTS.leafA, C.leaf, 2.8);
    line(ctx, PARTS.leafAVein, 2, C.leafDark);
    paint(ctx, PARTS.leafB, C.leaf, 2.8);
    line(ctx, PARTS.leafBVein, 2, C.leafDark);
    ctx.restore();
    ctx.restore();

    if (!armBehind) {
      drawLimb(ctx, armF, C.fur, 1, true);
      drawHand(armF, C.cream, 0, Math.PI * 0.7);
    }
    ctx.restore();

    // Props keep their offset from the old rig's front hand, re-anchored to Banash's front hand.
    if (o.sprites && G.vec.banana) {
      const hand = toGame([armF.tip[0] + lift[0], armF.tip[1] + lift[1]]);
      const ref = oldHand(af, 6);
      for (const [n, sx, sy] of o.sprites) {
        if (n !== 'banana') continue;
        if (throwArm) G.vec.banana(ctx, hand[0] - 3, hand[1] - 8);
        else G.vec.banana(ctx, hand[0] + sx - ref[0], hand[1] + sy - ref[1]);
      }
    }
  }

  G.drawBanash = drawBanash;
  // World position of the throwing hand for a throw pose, so mods can put the held prop or the launch point there.
  G.throwHand = (pose) => {
    const t = THROW_ARM[pose];
    if (!t) return null;
    const p = toGame(t.behind ? t.hand : reachUp(RAISE_SHOULDER, t.hand));
    return { x: m.x + m.facing * p[0], y: m.y + p[1] + groundDrop() };
  };
})();
