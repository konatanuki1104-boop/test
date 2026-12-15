// Stylized 3D model of the original character, built from primitives.
// Long dark-brown hair with see-through bangs, black ribbed V-neck knit,
// light-wash denim, white sneakers.
import * as THREE from 'three';

const C = {
  skin: 0xf7dccb,
  blush: 0xf2a0a0,
  hair: 0x2b1c17,
  hairTip: 0x4a3226,
  eye: 0x3b2418,
  knit: 0x1b1c22,
  denim: 0x8ea6bf,
  denimDark: 0x6f88a3,
  lip: 0xd9706f,
  shoe: 0xf4f4f2,
  metal: 0xb8b3a8,
};

function ribTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 8);
  g.fillStyle = '#bdbdc4';
  for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 8);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function denimTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const v = 200 + Math.random() * 55 | 0;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const HY = 1.5;

export function buildCharacter({ toon = true } = {}) {
  let grad = null;
  if (toon) {
    grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1);
    grad.minFilter = grad.magFilter = THREE.NearestFilter;
    grad.needsUpdate = true;
  }
  let soft = null;
  if (toon) {
    soft = new THREE.DataTexture(new Uint8Array([185, 185, 185, 255, 225, 225, 225, 255, 255, 255, 255, 255]), 3, 1);
    soft.minFilter = soft.magFilter = THREE.NearestFilter;
    soft.needsUpdate = true;
  }
  const mat = (color, extra = {}) => toon
    ? new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...extra });

  const rib = ribTexture(); rib.repeat.set(36, 1);
  const ribArm = ribTexture(); ribArm.repeat.set(10, 1);
  const den = denimTexture(); den.repeat.set(2, 3);

  const M = {
    skin: toon ? new THREE.MeshToonMaterial({ color: C.skin, gradientMap: soft }) : mat(C.skin),
    hair: mat(C.hair, { side: THREE.DoubleSide }),
    hairTip: mat(C.hairTip, { side: THREE.DoubleSide }),
    eye: mat(C.eye),
    white: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    lash: new THREE.MeshBasicMaterial({ color: 0x1a110d }),
    lip: mat(C.lip),
    teeth: mat(0xffffff),
    blush: new THREE.MeshBasicMaterial({ color: C.blush, transparent: true, opacity: 0.45, depthWrite: false }),
    knit: mat(C.knit, { map: rib }),
    knitArm: mat(C.knit, { map: ribArm }),
    knitPlain: mat(C.knit),
    denim: mat(C.denim, { map: den }),
    denimDark: mat(C.denimDark),
    shoe: mat(C.shoe),
    sole: mat(0xdedad2),
    metal: mat(C.metal),
  };

  const root = new THREE.Group();
  root.name = 'Character';
  const add = (parent, geo, material, name, pos, rot, scl) => {
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scl) m.scale.set(...scl);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  // ---------- lower body ----------
  const legs = new THREE.Group(); legs.name = 'Legs'; root.add(legs);
  const hp = [[0.0, 0.74], [0.12, 0.75], [0.152, 0.79], [0.154, 0.85], [0.145, 0.91], [0.14, 0.96]].map(([r, y]) => new THREE.Vector2(r, y));
  add(legs, new THREE.LatheGeometry(hp, 40), M.denim, 'Hips', null, null, [1, 1, 0.64]);
  add(legs, new THREE.CylinderGeometry(0.14, 0.14, 0.045, 32, 1, true), M.denimDark, 'Waistband', [0, 0.945, 0], null, [1, 1, 0.66]);
  add(legs, new THREE.CylinderGeometry(0.011, 0.011, 0.006, 16), M.metal, 'Button', [0, 0.945, 0.094], [Math.PI / 2, 0, 0]);
  add(legs, new THREE.BoxGeometry(0.004, 0.11, 0.004), M.denimDark, 'Fly', [0.012, 0.87, 0.097], [0.05, 0, 0]);
  for (const s of [-1, 1]) {
    add(legs, new THREE.CylinderGeometry(0.078, 0.082, 0.72, 24), M.denim, s < 0 ? 'LegR' : 'LegL', [s * 0.072, 0.43, 0], null, [1, 1, 1.05]);
    add(legs, new THREE.TorusGeometry(0.08, 0.008, 8, 24), M.denimDark, 'Hem', [s * 0.072, 0.075, 0], [Math.PI / 2, 0, 0], [1, 0.92, 1]);
    add(legs, new THREE.BoxGeometry(0.015, 0.03, 0.006), M.denimDark, 'BeltLoop', [s * 0.09, 0.945, 0.083], [0, s * 0.5, 0]);
    // sneakers
    const shoe = add(legs, new THREE.SphereGeometry(0.06, 20, 12), M.shoe, 'Shoe', [s * 0.075, 0.045, 0.035], null, [0.85, 0.55, 1.5]);
    add(legs, new THREE.CylinderGeometry(0.052, 0.054, 0.02, 20), M.sole, 'Sole', [s * 0.075, 0.012, 0.035], null, [1, 1, 1.7]);
    shoe.receiveShadow = true;
  }

  // ---------- torso (black ribbed knit) ----------
  const torso = new THREE.Group(); torso.name = 'Torso'; root.add(torso);
  const prof = [[0.135, 0.9], [0.142, 0.96], [0.128, 1.05], [0.138, 1.13], [0.152, 1.2], [0.16, 1.26], [0.148, 1.3], [0.1, 1.33], [0.045, 1.345]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  add(torso, new THREE.LatheGeometry(prof, 40), M.knit, 'Sweater', [0, 0, 0], null, [1, 1, 0.7]);
  add(torso, new THREE.TorusGeometry(0.138, 0.012, 8, 40), M.knitPlain, 'SweaterHem', [0, 0.905, 0], [Math.PI / 2, 0, 0], [1, 0.72, 1]);
  // V-neck: skin triangle + collar rims
  const v = new THREE.Shape();
  v.moveTo(-0.05, 0.0); v.lineTo(0.05, 0.0); v.lineTo(0, -0.115); v.closePath();
  add(torso, new THREE.ShapeGeometry(v), M.skin, 'Neckline', [0, 1.335, 0.094], [-0.32, 0, 0]);
  for (const s of [-1, 1]) {
    add(torso, new THREE.BoxGeometry(0.012, 0.135, 0.012), M.knitPlain, 'Collar',
      [s * 0.028, 1.275, 0.108], [-0.32, 0, -s * 0.42]);
  }
  add(torso, new THREE.CylinderGeometry(0.037, 0.043, 0.16, 20), M.skin, 'Neck', [0, 1.39, -0.008]);

  // ---------- arms (simple two-bone limbs driven by target points) ----------
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true);
  unitCyl.translate(0, 0.5, 0);
  const arms = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.name = s < 0 ? 'ArmR' : 'ArmL'; root.add(g);
    const arm = {
      side: s,
      sh: add(g, new THREE.SphereGeometry(0.046, 18, 12), M.knitPlain, 'Shoulder'),
      up: add(g, unitCyl, M.knitArm, 'UpperArm'),
      el: add(g, new THREE.SphereGeometry(0.041, 16, 10), M.knitPlain, 'Elbow'),
      fo: add(g, unitCyl, M.knitArm, 'Forearm'),
      cuff: add(g, new THREE.TorusGeometry(0.036, 0.008, 8, 18), M.knitPlain, 'Cuff'),
      hand: add(g, new THREE.SphereGeometry(0.034, 16, 12), M.skin, 'Hand'),
      fingers: add(g, new THREE.CapsuleGeometry(0.014, 0.035, 4, 8), M.skin, 'Fingers'),
      S: new THREE.Vector3(s * 0.158, 1.28, -0.005),
      E: new THREE.Vector3(), H: new THREE.Vector3(),
    };
    arms.push(arm);
  }
  const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  function limb(mesh, a, b, r0, r1) {
    tmp.subVectors(b, a);
    const len = tmp.length();
    mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(up, tmp.normalize());
    mesh.scale.set((r0 + r1) / 2, len, ((r0 + r1) / 2) * 0.95);
  }
  function placeArm(a) {
    a.sh.position.copy(a.S);
    limb(a.up, a.S, a.E, 0.046, 0.041);
    a.el.position.copy(a.E);
    limb(a.fo, a.E, a.H, 0.04, 0.036);
    tmp.subVectors(a.H, a.E).normalize();
    a.cuff.position.copy(a.H).addScaledVector(tmp, -0.012);
    a.cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmp);
    a.hand.position.copy(a.H).addScaledVector(tmp, 0.03);
    a.hand.quaternion.setFromUnitVectors(up, tmp);
    a.hand.scale.set(0.75, 1.25, 1.0);
    a.fingers.position.copy(a.H).addScaledVector(tmp, 0.062);
    a.fingers.quaternion.copy(a.hand.quaternion);
    a.fingers.scale.set(1.4, 1, 0.6);
  }

  // ---------- head ----------
  const head = new THREE.Group(); head.name = 'Head'; head.position.set(0, HY, 0); head.scale.setScalar(1.14); root.add(head);
  const skull = new THREE.SphereGeometry(0.115, 48, 36);
  const pa = skull.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    if (y < 0) { const k = -y / 0.115; x *= 1 - 0.3 * k * k; z *= 1 - 0.12 * k; y *= 1.12; if (z > 0) z += 0.012 * k; }
    pa.setXYZ(i, x, y, z * 0.97);
  }
  skull.computeVertexNormals();
  add(head, skull, M.skin, 'Face', [0, 0.004, 0]);
  add(head, new THREE.SphereGeometry(0.007, 10, 8), M.skin, 'Nose', [0, -0.025, 0.108], null, [0.8, 1, 0.8]);

  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.name = 'Eye'; e.position.set(s * 0.042, -0.008, 0.098); e.rotation.y = s * 0.38; head.add(e);
    add(e, new THREE.SphereGeometry(0.022, 20, 14), M.white, 'Sclera', [0, 0, 0], null, [1.15, 1.0, 0.35]);
    add(e, new THREE.SphereGeometry(0.018, 20, 14), M.eye, 'Iris', [0, -0.001, 0.004], null, [0.95, 1.12, 0.35]);
    add(e, new THREE.SphereGeometry(0.009, 12, 8), M.lash, 'Pupil', [0, -0.002, 0.0095], null, [1, 1.1, 0.3]);
    add(e, new THREE.SphereGeometry(0.0055, 10, 8), M.white, 'Highlight', [s * -0.006, 0.008, 0.012]);
    add(e, new THREE.SphereGeometry(0.003, 8, 6), M.white, 'Highlight2', [s * 0.005, -0.008, 0.012]);
    add(e, new THREE.TorusGeometry(0.023, 0.0028, 6, 20, Math.PI * 0.95), M.lash, 'Lash', [0, 0.001, 0.007], [0, 0, 0.08], [1.12, 1.05, 1]);
    add(e, new THREE.BoxGeometry(0.03, 0.003, 0.004), M.hairTip, 'Brow', [0, 0.042, 0.004], [0, 0, s * -0.08]);
    eyes.push(e);
    add(head, new THREE.CircleGeometry(0.018, 20), M.blush, 'Blush', [s * 0.058, -0.035, 0.1], [-0.15, s * 0.55, 0], [1.25, 0.75, 1]);
  }
  // smile
  const mouth = new THREE.Group(); mouth.name = 'Mouth'; mouth.position.set(0, -0.062, 0.095); mouth.rotation.x = -0.15; head.add(mouth);
  const ms = new THREE.Shape();
  ms.moveTo(-0.022, 0); ms.quadraticCurveTo(0, -0.03, 0.022, 0); ms.quadraticCurveTo(0, -0.006, -0.022, 0);
  add(mouth, new THREE.ShapeGeometry(ms, 12), M.lip, 'Lips');
  const ts = new THREE.Shape();
  ts.moveTo(-0.017, -0.002); ts.quadraticCurveTo(0, -0.012, 0.017, -0.002); ts.quadraticCurveTo(0, -0.006, -0.017, -0.002);
  add(mouth, new THREE.ShapeGeometry(ts, 12), M.teeth, 'Teeth', [0, 0, 0.0008]);

  // ---------- hair ----------
  const hair = new THREE.Group(); hair.name = 'Hair'; head.add(hair);
  // crown cap
  add(hair, new THREE.SphereGeometry(0.128, 40, 20, 0, Math.PI * 2, 0, 0.62), M.hair, 'Crown', [0, 0.012, -0.006]);
  // back/side shell around head, open at the face
  add(hair, new THREE.SphereGeometry(0.128, 40, 24, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0.5, 1.55), M.hair, 'HairShell', [0, 0.012, -0.006]);
  // long hair falling to the chest (back)
  const back = new THREE.CylinderGeometry(0.122, 0.165, 0.38, 36, 6, true, 1.05, Math.PI * 2 - 2.1);
  add(hair, back, M.hair, 'BackHair', [0, -0.18, -0.03], null, [1, 1, 0.78]);
  // strands at the hem of the back hair
  for (let i = 0; i < 16; i++) {
    const a = 1.15 + (i / 15) * (Math.PI * 2 - 2.3);
    add(hair, new THREE.ConeGeometry(0.024, 0.07, 6), M.hairTip, 'Tip',
      [Math.sin(a) * 0.162, -0.39 - (i % 2) * 0.015, Math.cos(a) * 0.162 * 0.78 - 0.03], [Math.PI, 0, 0], [1, 1, 0.45]);
  }
  // front side locks over the shoulders
  for (const s of [-1, 1]) {
    for (const [x0, z0, x1, z1, w] of [[0.09, 0.05, 0.128, 0.078, 0.034], [0.07, 0.07, 0.1, 0.092, 0.026]]) {
      const top = new THREE.Vector3(s * x0, -0.01, z0), bot = new THREE.Vector3(s * x1, -0.37, z1);
      const L = top.distanceTo(bot);
      const lock = add(hair, new THREE.CapsuleGeometry(1, 1, 4, 12), M.hair, 'SideLock');
      lock.position.copy(top).add(bot).multiplyScalar(0.5);
      lock.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bot.clone().sub(top).normalize());
      lock.scale.set(w, L * 0.5, 0.008);
      lock.rotateY(s * -0.5);
    }
    // cheek-framing strands
    add(hair, new THREE.ConeGeometry(0.02, 0.13, 6), M.hair, 'FaceFrame', [s * 0.093, -0.02, 0.07], [Math.PI, s * 0.6, s * -0.08], [1, 1, 0.4]);
  }
  // see-through bangs
  const nB = 14;
  for (let i = 0; i < nB; i++) {
    const a = -0.85 + (i / (nB - 1)) * 1.7;
    const L = 0.07 + Math.abs(a) * 0.03 + (i % 3) * 0.008;
    add(hair, new THREE.ConeGeometry(0.014, L, 5), M.hair, 'Bang',
      [Math.sin(a) * 0.124, 0.1 - L / 2, Math.cos(a) * 0.12], [Math.PI - 0.25, a, 0], [1, 1, 0.3]);
  }

  // ---------- poses ----------
  const P = {
    clasp: {
      E: [[-0.205, 1.04, 0.0], [0.205, 1.04, 0.0]],
      H: [[-0.035, 0.955, 0.135], [0.035, 0.955, 0.135]],
    },
    wave: {
      E: [[-0.3, 1.2, 0.06], [0.2, 1.03, 0.02]],
      H: [[-0.33, 1.47, 0.1], [0.165, 0.81, 0.06]],
    },
    relax: {
      E: [[-0.2, 1.03, -0.01], [0.2, 1.03, -0.01]],
      H: [[-0.2, 0.8, 0.04], [0.2, 0.8, 0.04]],
    },
  };
  let pose = 'clasp', blend = 1;
  const cur = arms.map(a => ({ E: new THREE.Vector3(...P.clasp.E[a.side < 0 ? 0 : 1]), H: new THREE.Vector3(...P.clasp.H[a.side < 0 ? 0 : 1]) }));
  arms.forEach((a, i) => { a.E.copy(cur[i].E); a.H.copy(cur[i].H); placeArm(a); });

  function setPose(name) { if (P[name]) { pose = name; blend = 0; } }

  const tE = new THREE.Vector3(), tH = new THREE.Vector3();
  function update(t, dt = 1 / 60) {
    const breathe = Math.sin(t * 1.8);
    torso.scale.set(1 + breathe * 0.006, 1, 1 + breathe * 0.01);
    head.rotation.z = Math.sin(t * 0.7) * 0.035 + (pose === 'wave' ? 0.08 : 0);
    head.rotation.y = Math.sin(t * 0.45) * 0.06;
    head.position.y = HY + breathe * 0.002;
    // blink
    const b = (t % 4.2) < 0.12 ? 0.12 : 1;
    eyes.forEach(e => (e.scale.y = b));
    blend = Math.min(1, blend + dt * 3);
    const k = 1 - (1 - blend) ** 3;
    arms.forEach((a, i) => {
      const pi = a.side < 0 ? 0 : 1;
      tE.set(...P[pose].E[pi]); tH.set(...P[pose].H[pi]);
      if (pose === 'wave' && a.side < 0) tH.x += Math.sin(t * 7) * 0.06;
      a.E.lerpVectors(cur[i].E, tE, k);
      a.H.lerpVectors(cur[i].H, tH, k);
      a.S.y = 1.28 + breathe * 0.002;
      placeArm(a);
      if (blend >= 1) { cur[i].E.copy(a.E); cur[i].H.copy(a.H); }
    });
  }

  return { root, update, setPose, poses: Object.keys(P) };
}
