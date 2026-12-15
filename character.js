// Semi-realistic 3D model built from the character setting sheet:
// long straight dark-brown hair (lighter brown ends) with see-through bangs,
// warm brown eyes, black ribbed V-neck knit, straight light-wash jeans, white sneakers.
import * as THREE from 'three';

const C = {
  skin: 0xf6dccb,
  lip: 0xd8796f,
  iris: 0x5b3620,
  knit: 0x202127,
  denim: 0x7f9ab6,
  shoe: 0xf3f2ee,
  metal: 0xb59a62,
};

const canvas = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
};

// seeded random so the model is identical on every load
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// strand texture: dark roots -> lighter brown ends, ragged tips in alpha
function hairTexture(alpha) {
  return canvas(256, 512, (g, w, h) => {
    if (!alpha) { g.fillStyle = '#231712'; g.fillRect(0, 0, w, h); }
    for (let i = 0; i < 420; i++) {
      const x = rnd() * w, end = alpha ? h * (0.82 + rnd() * 0.18) : h;
      const gr = g.createLinearGradient(0, 0, 0, end);
      const l = rnd() * 14;
      gr.addColorStop(0, `rgb(${30 + l},${21 + l * 0.7},${17 + l * 0.5})`);
      gr.addColorStop(0.55, `rgb(${46 + l},${31 + l * 0.7},${23 + l * 0.5})`);
      gr.addColorStop(1, `rgb(${92 + l},${62 + l},${44 + l * 0.6})`);
      g.strokeStyle = gr;
      g.lineWidth = 1.5 + rnd() * 3;
      g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x + (rnd() - 0.5) * 8, end * 0.4, x + (rnd() - 0.5) * 10, end * 0.7, x + (rnd() - 0.5) * 12, end);
      g.stroke();
    }
    // sheen band
    const sh = g.createLinearGradient(0, h * 0.12, 0, h * 0.3);
    sh.addColorStop(0, 'rgba(255,230,210,0)'); sh.addColorStop(0.5, 'rgba(255,230,210,0.10)'); sh.addColorStop(1, 'rgba(255,230,210,0)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, w, h);
  });
}

const ribTexture = rep => {
  const t = canvas(64, 8, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 8);
    g.fillStyle = '#9b9ba3';
    for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 8);
  });
  t.repeat.set(rep, 1);
  return t;
};

const denimTexture = () => {
  const t = canvas(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#e6eef6'); gr.addColorStop(0.3, '#ffffff'); gr.addColorStop(0.65, '#dfe7ef'); gr.addColorStop(1, '#c9d3de');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const v = 150 + rnd() * 100 | 0;
      g.fillStyle = `rgba(${v - 20},${v},${v + 20},0.35)`;
      g.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 5);
    }
  });
  t.repeat.set(1, 1);
  return t;
};

const HY = 1.5; // head height

// A strip of hair that wraps around the head: angle a0..a1 around Y,
// from yTop down `len`, radius growing from r0 to r1, optional z squash.
function hairSheet(a0, a1, yTop, len, r0, r1, zs = 1, segX = 24, segY = 16, flare = 0) {
  const g = new THREE.PlaneGeometry(1, 1, segX, segY);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i);
    const a = a0 + (a1 - a0) * u;
    const r = r0 + (r1 - r0) * Math.min(1, v * 1.6) + flare * v * v;
    p.setXYZ(i, Math.sin(a) * r, yTop - v * len, Math.cos(a) * r * zs);
  }
  g.computeVertexNormals();
  return g;
}

export function buildCharacter() {
  seed = 7;
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...extra });
  const hairA = hairTexture(true), hairO = hairTexture(false);
  const den = denimTexture();
  const M = {
    skin: new THREE.MeshPhysicalMaterial({ color: C.skin, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffc6b5), sheenRoughness: 0.6 }),
    hairCap: std(0xffffff, { map: hairO, roughness: 0.55 }),
    hair: std(0xffffff, { map: hairA, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.55 }),
    white: std(0xf6f3f0, { roughness: 0.3 }),
    iris: std(C.iris, { roughness: 0.25 }),
    pupil: std(0x120b08, { roughness: 0.2 }),
    spec: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    lash: std(0x16100d, { roughness: 0.9 }),
    crease: new THREE.MeshBasicMaterial({ color: 0xc9998a, transparent: true, opacity: 0.6 }),
    brow: std(0x4b3326),
    lip: std(C.lip, { roughness: 0.35 }),
    mouthIn: std(0x7a3434),
    teeth: std(0xfbf8f2, { roughness: 0.3 }),
    blush: new THREE.MeshBasicMaterial({ color: 0xf0a2a0, transparent: true, opacity: 0.22, depthWrite: false }),
    knit: std(C.knit, { map: ribTexture(48), roughness: 0.95 }),
    knitArm: std(C.knit, { map: ribTexture(12), roughness: 0.95 }),
    knitPlain: std(C.knit, { roughness: 0.95 }),
    denim: std(C.denim, { map: den, roughness: 0.9 }),
    denimSeam: std(0x6a83a0, { roughness: 0.9 }),
    stitch: std(0xc49a5a),
    shoe: std(C.shoe, { roughness: 0.6 }),
    sole: std(0xe4e0d8),
    metal: std(C.metal, { metalness: 0.8, roughness: 0.35 }),
  };

  const root = new THREE.Group(); root.name = 'Character';
  const add = (parent, geo, mat, name, pos, rot, scl) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scl) m.scale.set(...scl);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // ---------- jeans + sneakers ----------
  const legs = new THREE.Group(); legs.name = 'Jeans'; root.add(legs);
  const hp = [[0.0, 0.73], [0.11, 0.74], [0.148, 0.79], [0.152, 0.85], [0.142, 0.91], [0.136, 0.965]].map(([r, y]) => new THREE.Vector2(r, y));
  add(legs, new THREE.LatheGeometry(hp, 48), M.denim, 'Hips', null, null, [1, 1, 0.66]);
  add(legs, new THREE.CylinderGeometry(0.137, 0.139, 0.04, 40, 1, true), M.denimSeam, 'Waistband', [0, 0.95, 0], null, [1, 1, 0.68]);
  add(legs, new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16), M.metal, 'Button', [0, 0.952, 0.094], [Math.PI / 2, 0, 0]);
  add(legs, new THREE.BoxGeometry(0.003, 0.1, 0.003), M.stitch, 'FlyStitch', [0.016, 0.875, 0.098], [0.08, 0, 0]);
  for (const s of [-1, 1]) {
    // straight, slightly wide leg
    add(legs, new THREE.CylinderGeometry(0.078, 0.084, 0.72, 32, 4), M.denim, 'Leg', [s * 0.07, 0.43, 0], null, [1, 1, 1.05]);
    add(legs, new THREE.TorusGeometry(0.084, 0.006, 8, 32), M.denimSeam, 'Hem', [s * 0.07, 0.075, 0], [Math.PI / 2, 0, 0], [1, 1.05, 1]);
    add(legs, new THREE.BoxGeometry(0.003, 0.7, 0.003), M.stitch, 'SideSeam', [s * 0.152, 0.44, 0]);
    add(legs, new THREE.BoxGeometry(0.014, 0.028, 0.006), M.denimSeam, 'BeltLoop', [s * 0.088, 0.95, 0.083], [0, s * 0.55, 0]);
    // front pocket curve
    add(legs, new THREE.TorusGeometry(0.05, 0.0018, 4, 16, Math.PI / 2), M.stitch, 'Pocket', [s * 0.125, 0.94, 0.07], [0, s * 0.9, s > 0 ? Math.PI : -Math.PI / 2]);
    // back pockets
    add(legs, new THREE.BoxGeometry(0.06, 0.07, 0.004), M.denimSeam, 'BackPocket', [s * 0.065, 0.85, -0.1], [0.12, 0, 0]);
    // sneakers
    add(legs, new THREE.SphereGeometry(0.058, 24, 14), M.shoe, 'Shoe', [s * 0.07, 0.048, 0.03], null, [0.85, 0.6, 1.55]);
    add(legs, new THREE.CylinderGeometry(0.05, 0.052, 0.022, 24), M.sole, 'Sole', [s * 0.07, 0.012, 0.03], null, [1, 1, 1.75]);
    add(legs, new THREE.BoxGeometry(0.03, 0.003, 0.05), M.sole, 'Laces', [s * 0.07, 0.078, 0.06], [0.35, 0, 0]);
  }

  // ---------- black ribbed V-neck knit ----------
  const torso = new THREE.Group(); torso.name = 'Knit'; root.add(torso);
  const prof = [[0.134, 0.9], [0.138, 0.95], [0.124, 1.04], [0.13, 1.1], [0.146, 1.17], [0.152, 1.23], [0.146, 1.28], [0.11, 1.315], [0.05, 1.335]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const sweater = new THREE.LatheGeometry(prof, 56);
  // chest volume at the front
  const sp = sweater.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    if (z > 0) {
      const b = Math.exp(-(((y - 1.165) / 0.06) ** 2)) * (Math.exp(-(((Math.abs(x) - 0.068) / 0.06) ** 2)));
      sp.setZ(i, z + b * 0.05);
    }
  }
  sweater.computeVertexNormals();
  add(torso, sweater, M.knit, 'Sweater', null, null, [1, 1, 0.66]);
  add(torso, new THREE.TorusGeometry(0.134, 0.011, 8, 48), M.knitPlain, 'Hem', [0, 0.905, 0], [Math.PI / 2, 0, 0], [1, 0.68, 1]);
  const v = new THREE.Shape();
  v.moveTo(-0.052, 0); v.lineTo(0.052, 0); v.lineTo(0, -0.13); v.closePath();
  add(torso, new THREE.ShapeGeometry(v), M.skin, 'Decollete', [0, 1.33, 0.083], [-0.28, 0, 0]);
  for (const s of [-1, 1]) {
    add(torso, new THREE.BoxGeometry(0.011, 0.14, 0.012), M.knitPlain, 'Collar', [s * 0.027, 1.267, 0.098], [-0.28, 0, -s * 0.38]);
  }
  add(torso, new THREE.CylinderGeometry(0.034, 0.04, 0.17, 24), M.skin, 'Neck', [0, 1.385, -0.01]);

  // ---------- arms ----------
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true);
  unitCyl.translate(0, 0.5, 0);
  const arms = [-1, 1].map(s => {
    const g = new THREE.Group(); g.name = s < 0 ? 'ArmR' : 'ArmL'; root.add(g);
    return {
      side: s,
      sh: add(g, new THREE.SphereGeometry(0.043, 20, 14), M.knitPlain, 'Shoulder'),
      up: add(g, unitCyl, M.knitArm, 'UpperArm'),
      el: add(g, new THREE.SphereGeometry(0.037, 16, 10), M.knitPlain, 'Elbow'),
      fo: add(g, unitCyl, M.knitArm, 'Forearm'),
      cuff: add(g, new THREE.TorusGeometry(0.033, 0.007, 8, 20), M.knitPlain, 'Cuff'),
      hand: add(g, new THREE.SphereGeometry(0.03, 18, 12), M.skin, 'Hand'),
      fingers: add(g, new THREE.CapsuleGeometry(0.012, 0.035, 4, 10), M.skin, 'Fingers'),
      thumb: add(g, new THREE.CapsuleGeometry(0.008, 0.022, 4, 8), M.skin, 'Thumb'),
      S: new THREE.Vector3(s * 0.152, 1.275, -0.01),
      E: new THREE.Vector3(), H: new THREE.Vector3(),
    };
  });
  const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), side = new THREE.Vector3();
  function limb(mesh, a, b, r) {
    tmp.subVectors(b, a);
    mesh.position.copy(a);
    mesh.scale.set(r, tmp.length(), r * 0.95);
    mesh.quaternion.setFromUnitVectors(up, tmp.normalize());
  }
  function placeArm(a) {
    a.sh.position.copy(a.S);
    limb(a.up, a.S, a.E, 0.041);
    a.el.position.copy(a.E);
    limb(a.fo, a.E, a.H, 0.035);
    tmp.subVectors(a.H, a.E).normalize();
    a.cuff.position.copy(a.H).addScaledVector(tmp, -0.01);
    a.cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmp);
    a.hand.position.copy(a.H).addScaledVector(tmp, 0.028);
    a.hand.quaternion.setFromUnitVectors(up, tmp);
    a.hand.scale.set(0.72, 1.25, 1.0);
    a.fingers.position.copy(a.H).addScaledVector(tmp, 0.06);
    a.fingers.quaternion.copy(a.hand.quaternion);
    a.fingers.scale.set(1.45, 1, 0.55);
    side.set(-a.side, 0, 0.4).normalize();
    a.thumb.position.copy(a.H).addScaledVector(tmp, 0.03).addScaledVector(side, 0.02);
    a.thumb.quaternion.copy(a.hand.quaternion);
  }

  // ---------- head ----------
  const head = new THREE.Group(); head.name = 'Head'; head.position.set(0, HY, 0); root.add(head);
  const skull = new THREE.SphereGeometry(0.112, 64, 48);
  const pa = skull.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
    if (y < 0) {
      const k = -y / 0.112;
      x *= 1 - 0.28 * k * k;           // soft, rounded jaw
      z *= 1 - 0.1 * k;
      y *= 1.16;
      if (z > 0) z += 0.01 * k;
    }
    // slightly flatter sides and fuller cheeks
    x *= 0.95;
    if (z > 0.04 && y < 0 && y > -0.07) z += 0.006 * Math.sin((-y / 0.07) * Math.PI);
    pa.setXYZ(i, x, y, z * 0.98);
  }
  skull.computeVertexNormals();
  add(head, skull, M.skin, 'Face');
  // nose: bridge + tip + nostril wings
  add(head, new THREE.SphereGeometry(0.008, 16, 12), M.skin, 'NoseBridge', [0, -0.012, 0.104], [0.25, 0, 0], [0.75, 2.4, 0.9]);
  add(head, new THREE.SphereGeometry(0.0105, 16, 12), M.skin, 'NoseTip', [0, -0.037, 0.109], null, [1, 0.85, 0.9]);
  for (const s of [-1, 1]) add(head, new THREE.SphereGeometry(0.0065, 12, 8), M.skin, 'NoseWing', [s * 0.009, -0.04, 0.103]);
  // ears (mostly hidden)
  for (const s of [-1, 1]) add(head, new THREE.SphereGeometry(0.018, 12, 10), M.skin, 'Ear', [s * 0.104, -0.01, 0.0], null, [0.4, 1.3, 0.9]);

  // eyes: open set + closed (smiling) set
  const eyeOpen = [], eyeClosed = [], brows = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.name = 'Eye'; e.position.set(s * 0.037, -0.006, 0.094); e.rotation.y = s * 0.3; head.add(e);
    const o = new THREE.Group(); e.add(o);
    add(o, new THREE.SphereGeometry(0.0155, 24, 16), M.white, 'Sclera', null, null, [1.25, 0.74, 0.45]);
    add(o, new THREE.SphereGeometry(0.0098, 24, 16), M.iris, 'Iris', [0, -0.0008, 0.0048], null, [1, 1, 0.38]);
    add(o, new THREE.SphereGeometry(0.0045, 16, 10), M.pupil, 'Pupil', [0, -0.0008, 0.0084], null, [1, 1, 0.3]);
    add(o, new THREE.SphereGeometry(0.0019, 8, 6), M.spec, 'Catchlight', [s * -0.003, 0.0028, 0.0098]);
    // upper lash line (thicker at the outer corner) + crease + lower lash
    add(o, new THREE.TorusGeometry(0.0195, 0.0015, 6, 28, Math.PI * 0.92), M.lash, 'UpperLash', [0, -0.0035, 0.004], [0, 0, 0.12 * s > 0 ? 0.05 : 0.2], [1, 0.62, 1]);
    add(o, new THREE.TorusGeometry(0.02, 0.0007, 4, 24, Math.PI * 0.8), M.crease, 'Crease', [0, 0.0005, 0.004], [0, 0, 0.3], [1, 0.62, 1]);
    add(o, new THREE.TorusGeometry(0.018, 0.0006, 4, 24, Math.PI * 0.7), M.crease, 'LowerLash', [0, 0.003, 0.004], [0, 0, Math.PI + 0.47], [1, 0.5, 1]);
    eyeOpen.push(o);
    const cl = new THREE.Group(); cl.visible = false; e.add(cl);
    add(cl, new THREE.TorusGeometry(0.017, 0.0017, 6, 24, Math.PI * 0.85), M.lash, 'ClosedEye', [0, -0.008, 0.006], [0, 0, 0.24], [1, 0.6, 1]);
    eyeClosed.push(cl);
    brows.push(add(head, new THREE.CapsuleGeometry(0.0022, 0.03, 4, 8), M.brow, 'Brow', [s * 0.038, 0.028, 0.1], [0, s * 0.3, s * 1.45], [1, 1, 0.6]));
    add(head, new THREE.CircleGeometry(0.02, 24), M.blush, 'Blush', [s * 0.056, -0.034, 0.094], [-0.1, s * 0.5, 0], [1.3, 0.8, 1]);
  }

  // mouths: smile with teeth / closed smile / pout(thinking) / surprised
  const mouth = new THREE.Group(); mouth.name = 'Mouth'; mouth.position.set(0, -0.064, 0.1); mouth.rotation.x = -0.22; head.add(mouth);
  const shape = (pts) => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) sh.quadraticCurveTo(...pts[i], ...pts[i + 1]); return new THREE.ShapeGeometry(sh, 16); };
  const mouths = {};
  {
    const g = new THREE.Group(); mouth.add(g); mouths.smile = g;
    add(g, shape([[-0.025, 0.002], [0, -0.034], [0.025, 0.002], [0, -0.003], [-0.025, 0.002]]), M.lip, 'SmileLips');
    add(g, shape([[-0.021, 0.0], [0, -0.026], [0.021, 0.0], [0, -0.004], [-0.021, 0.0]]), M.mouthIn, 'SmileInside', [0, 0, 0.0006]);
    add(g, shape([[-0.019, -0.0005], [0, -0.0135], [0.019, -0.0005], [0, -0.004], [-0.019, -0.0005]]), M.teeth, 'Teeth', [0, 0, 0.0012]);
  }
  {
    const g = new THREE.Group(); mouth.add(g); mouths.soft = g;
    add(g, shape([[-0.019, 0.002], [0, -0.012], [0.019, 0.002], [0, -0.004], [-0.019, 0.002]]), M.lip, 'SoftSmile');
  }
  {
    const g = new THREE.Group(); mouth.add(g); mouths.pout = g;
    add(g, new THREE.SphereGeometry(0.009, 16, 10), M.lip, 'Pout', [0, -0.006, 0], null, [1.3, 0.7, 0.4]);
  }
  {
    const g = new THREE.Group(); mouth.add(g); mouths.oh = g;
    add(g, new THREE.TorusGeometry(0.0085, 0.0035, 8, 20), M.lip, 'OhLips', [0, -0.008, 0], null, [1, 1.2, 0.6]);
    add(g, new THREE.CircleGeometry(0.0075, 20), M.mouthIn, 'OhInside', [0, -0.008, -0.0005], null, [1, 1.2, 1]);
  }

  // ---------- hair ----------
  const hair = new THREE.Group(); hair.name = 'Hair'; head.add(hair);
  // scalp cap with center-ish part
  add(hair, new THREE.SphereGeometry(0.118, 48, 24, 0, Math.PI * 2, 0, 0.75), M.hairCap, 'Scalp', [0, 0.006, -0.004], null, [0.98, 1.02, 1.0]);
  add(hair, new THREE.SphereGeometry(0.119, 48, 24, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 0.6, 1.2), M.hairCap, 'ScalpSides', [0, 0.006, -0.006], null, [0.99, 1.02, 1.0]);
  // long back hair, two layers, draping over the shoulders to mid-chest
  add(hair, hairSheet(1.0, Math.PI * 2 - 1.0, 0.06, 0.52, 0.12, 0.165, 0.82, 40, 24, 0.02), M.hair, 'BackHairInner', [0, 0, -0.012]);
  add(hair, hairSheet(1.15, Math.PI * 2 - 1.15, 0.1, 0.5, 0.124, 0.172, 0.84, 40, 24, 0.03), M.hair, 'BackHairOuter', [0, 0, -0.012]);
  // front locks falling over the chest, layered
  for (const s of [-1, 1]) {
    for (const [a, w, l, r1, dz] of [[0.95, 0.42, 0.48, 0.165, 0.0], [0.75, 0.38, 0.44, 0.15, 0.006], [1.15, 0.36, 0.5, 0.17, -0.004]]) {
      const a0 = s > 0 ? a - w / 2 : -a - w / 2, a1 = a0 + w;
      add(hair, hairSheet(a0, a1, 0.035, l, 0.122, r1, 0.95, 10, 20, 0.03), M.hair, 'FrontLock', [0, 0, dz]);
    }
    // face-framing strands at the cheeks
    add(hair, hairSheet(s * 0.62 - 0.09, s * 0.62 + 0.09, 0.03, 0.2, 0.118, 0.122, 1, 6, 12), M.hair, 'FaceFrame', [0, 0, 0.002]);
  }
  // see-through bangs: thin cards over the forehead, slightly parted
  for (let i = 0; i < 9; i++) {
    const c = -0.62 + i * 0.155 + (i === 4 ? 0 : 0);
    const L = 0.085 + Math.abs(c) * 0.06 + rnd() * 0.01;
    add(hair, hairSheet(c - 0.1, c + 0.1, 0.095, L, 0.121, 0.124, 1, 6, 10), M.hair, 'Bangs');
  }

  // ---------- poses & expressions ----------
  const P = {
    clasp: { E: [[-0.19, 1.035, -0.01], [0.19, 1.035, -0.01]], H: [[-0.03, 0.9, 0.12], [0.03, 0.9, 0.12]] },
    wave: { E: [[-0.29, 1.2, 0.05], [0.19, 1.03, 0.0]], H: [[-0.31, 1.46, 0.08], [0.16, 0.8, 0.05]] },
    relax: { E: [[-0.19, 1.03, -0.02], [0.19, 1.03, -0.02]], H: [[-0.19, 0.8, 0.03], [0.19, 0.8, 0.03]] },
    think: { E: [[-0.19, 1.035, -0.01], [0.2, 1.04, 0.02]], H: [[-0.03, 0.9, 0.12], [0.03, 1.36, 0.13]] },
  };
  const X = {
    smile: { eyes: 'open', mouth: 'smile', lid: 0.9, brow: 0 },
    cheerful: { eyes: 'closed', mouth: 'smile', lid: 1, brow: 0.004 },
    thoughtful: { eyes: 'open', mouth: 'pout', lid: 1, brow: -0.003, look: 0.0025 },
    surprised: { eyes: 'open', mouth: 'oh', lid: 1.15, brow: 0.008 },
  };
  let pose = 'clasp', blend = 1, expr = 'smile';
  const cur = arms.map(a => ({ E: new THREE.Vector3(...P.clasp.E[a.side < 0 ? 0 : 1]), H: new THREE.Vector3(...P.clasp.H[a.side < 0 ? 0 : 1]) }));
  arms.forEach((a, i) => { a.E.copy(cur[i].E); a.H.copy(cur[i].H); placeArm(a); });

  function setExpression(name) {
    if (!X[name]) return;
    expr = name;
    const x = X[name];
    Object.entries(mouths).forEach(([k, g]) => (g.visible = k === x.mouth));
    eyeOpen.forEach(g => (g.visible = x.eyes === 'open'));
    eyeClosed.forEach(g => (g.visible = x.eyes === 'closed'));
    brows.forEach(b => (b.position.y = 0.028 + x.brow));
    eyeOpen.forEach(g => g.children.slice(1, 4).forEach(m => (m.position.x = (x.look || 0) * (m.name === 'Catchlight' ? 1 : 1))));
  }
  function setPose(name) { if (P[name]) { pose = name; blend = 0; } }
  setExpression('smile');

  const tE = new THREE.Vector3(), tH = new THREE.Vector3();
  function update(t, dt = 1 / 60) {
    const breathe = Math.sin(t * 1.8);
    torso.scale.set(1 + breathe * 0.005, 1, 1 + breathe * 0.008);
    head.rotation.z = Math.sin(t * 0.7) * 0.03 + (pose === 'wave' ? 0.07 : pose === 'think' ? -0.08 : 0);
    head.rotation.y = Math.sin(t * 0.45) * 0.05;
    head.rotation.x = pose === 'think' ? -0.08 : 0;
    head.position.y = HY + breathe * 0.002;
    const lid = X[expr].lid * ((t % 4.3) < 0.11 ? 0.1 : 1);
    eyeOpen.forEach(e => (e.scale.y = lid));
    blend = Math.min(1, blend + dt * 3);
    const k = 1 - (1 - blend) ** 3;
    arms.forEach((a, i) => {
      const pi = a.side < 0 ? 0 : 1;
      tE.set(...P[pose].E[pi]); tH.set(...P[pose].H[pi]);
      if (pose === 'wave' && a.side < 0) tH.x += Math.sin(t * 7) * 0.05;
      a.E.lerpVectors(cur[i].E, tE, k);
      a.H.lerpVectors(cur[i].H, tH, k);
      a.S.y = 1.275 + breathe * 0.002;
      placeArm(a);
      if (blend >= 1) { cur[i].E.copy(a.E); cur[i].H.copy(a.H); }
    });
  }

  return { root, update, setPose, setExpression };
}
