import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 20, 12);
const hemisphere = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * .56);
const cube = new THREE.BoxGeometry(1, 1, 1);
const color = (value, glow = .12) => new THREE.MeshStandardMaterial({
  color: value, roughness: .82, emissive: value, emissiveIntensity: glow
});
const skin = color(0xffcc96, .20);
const cheek = color(0xeb8c74, .16);
const red = color(0xb6241a, .25);
const capRed = color(0x9e2118, .21);
const capSeam = color(0x7f1a14);
const visor = color(0xd2d7d9);
const hair = color(0x462c24);
const hairLight = color(0x654431);
const dark = color(0x352620);
const white = color(0xfff7e8, .28);
const gold = color(0xf0bd40, .25);
const navy = color(0x333e49);
const teal = color(0x39717f);
const shorts = color(0x5b6067);
const paper = color(0xf6e8ad, .25);
let capLabel;

function mesh(parent, geometry, material, x, y, z, width, height, depth) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.scale.set(width, height, depth);
  parent.add(part);
  return part;
}

function shape(parent, material, x, y, z, rx, ry, rz) {
  return mesh(parent, sphere, material, x, y, z, rx, ry, rz);
}

function tube(parent, material, points, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 6, false), material));
}

function makeCapLabel() {
  if (capLabel) return capLabel;
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff2b8';
  ctx.font = '900 53px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('復旦', 80, 37);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  capLabel = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .12, toneMapped: false });
  return capLabel;
}

function makeHead(parent, girl) {
  shape(parent, hair, 0, 1.106, .044, .280, .248, .249);
  shape(parent, skin, 0, 1.058, -.047, .252, .225, .210);
  shape(parent, hairLight, 0, 1.212, -.085, .255, .105, .195);
  for (const side of [-1, 1]) {
    shape(parent, skin, side * .238, 1.042, -.074, .055, .071, .046);
    shape(parent, cheek, side * .249, 1.042, -.108, .026, .039, .017);
    shape(parent, cheek, side * .143, .996, -.213, .046, .024, .018);
    shape(parent, white, side * .104, 1.061, -.235, .045, .051, .023);
    shape(parent, dark, side * .101, 1.060, -.255, .032, .041, .014);
    shape(parent, white, side * .101 - .009, 1.077, -.266, .010, .013, .005);
    const lock = shape(parent, hair, side * .201, 1.161, -.155, .058, .107, .084);
    lock.rotation.z = -side * .18;
    if (girl) {
      shape(parent, gold, side * .263, 1.084, .022, .048, .047, .047);
      const tail = shape(parent, hair, side * .329, 1.036, .059, .102, .127, .078);
      tail.rotation.z = side * .71;
      const tip = shape(parent, hairLight, side * .379, .986, .078, .058, .086, .051);
      tip.rotation.z = side * .36;
    } else {
      const fringe = shape(parent, hair, side * .076, 1.159, -.204, .076, .064, .051);
      fringe.rotation.z = side * .48;
    }
  }
  shape(parent, skin, 0, 1.019, -.253, .033, .029, .031);
  tube(parent, dark, [[-.064,.980,-.231],[-.034,.952,-.245],[.032,.952,-.245],[.064,.980,-.231]], .010);
  mesh(parent, hemisphere, capRed, 0, 1.242, .036, .306, .228, .279);
  shape(parent, red, 0, 1.456, .039, .031, .018, .034);
  tube(parent, capSeam, [[0,1.443,.122],[0,1.385,.249],[0,1.258,.313]], .008);
  shape(parent, red, 0, 1.216, -.234, .265, .041, .228);
  shape(parent, visor, 0, 1.236, -.245, .250, .028, .209);
  const lettering = new THREE.Mesh(new THREE.PlaneGeometry(.25,.112), makeCapLabel());
  lettering.rotation.y = Math.PI;
  lettering.position.set(0, 1.356, -.223);
  parent.add(lettering);
  mesh(parent, cube, gold, 0, 1.238, .316, .117, .035, .018);
}

export function createAvatar(girl) {
  const group = new THREE.Group();
  group.name = girl ? 'fudan-girl' : 'fudan-boy';
  const body = new THREE.Group();
  group.add(body);
  makeHead(body, girl);
  shape(body, skin, 0, .840, 0, .093, .082, .078);
  shape(body, red, 0, .665, .008, .202, .225, .115);
  shape(body, gold, 0, .760, -.085, .089, .039, .037);
  if (girl) {
    const skirt = new THREE.CylinderGeometry(.147, .219, .179, 20);
    mesh(body, skirt, capRed, 0, .438, .006, 1, 1, .69);
    mesh(body, skirt, gold, 0, .368, .006, 1.006, .13, .694);
  } else {
    shape(body, shorts, 0, .428, .013, .186, .113, .104);
    shape(body, teal, 0, .638, .112, .165, .204, .098);
    shape(body, navy, 0, .599, .182, .138, .118, .055);
    shape(body, teal, 0, .580, .226, .099, .062, .023);
    for (const side of [-1, 1]) {
      const strap = shape(body, navy, side * .133, .686, -.071, .022, .153, .035);
      strap.rotation.z = side * .18;
    }
  }

  // Nested pivots retain real joint locations; feet face local -Z.
  const legs = [], arms = [];
  function joint(parent, name, x, y, z) {
    const pivot = new THREE.Group(); pivot.name = name;
    pivot.position.set(x, y, z); parent.add(pivot); return pivot;
  }
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'left' : 'right';
    const hip = joint(body, label + '-hip', side * .09, .436, .012);
    const knee = joint(hip, label + '-knee', 0, -.175, 0);
    const ankle = joint(knee, label + '-ankle', 0, -.175, 0);
    if (!girl) shape(hip, shorts, 0, -.04, 0, .082, .09, .09);
    shape(hip, skin, 0, -.108, 0, .057, .093, .057);
    shape(knee, skin, 0, -.075, 0, .054, .093, .054);
    shape(knee, white, 0, -.144, 0, .063, .04, .06);
    shape(ankle, dark, 0, -.039, -.044, .088, .036, .133);
    shape(ankle, girl ? gold : teal, 0, -.01, -.048, .084, .051, .127);
    shape(ankle, gold, 0, -.023, -.123, .074, .031, .053);
    legs.push({hip,knee,ankle});
    const shoulder = joint(body, label + '-shoulder', side * .17, .775, .002);
    shoulder.rotation.z = side * .23;
    const elbow = joint(shoulder, label + '-elbow', side * .02, -.125, 0);
    shape(shoulder, red, side * .015, -.06, 0, .08, .085, .078);
    shape(elbow, skin, 0, -.042, 0, .05, .066, .05);
    shape(elbow, skin, 0, -.105, -.01, .058, .06, .052);
    arms.push({shoulder,elbow});
  }
  mesh(arms[1].elbow, cube, paper, .019, -.065, -.065, .124, .166, .023);
  if (girl) {
    const magnifier = new THREE.Mesh(new THREE.TorusGeometry(.065, .011, 8, 18), teal);
    magnifier.position.set(-.027, -.05, -.06); arms[0].elbow.add(magnifier);
    tube(arms[0].elbow, dark, [[-.027,-.11,-.06],[-.024,-.14,-.06]], .011);
  }
  group.userData.joints = {legs,arms,body};
  group.userData.pose = (phase, moving, motion = {}) => {
    if(motion.mode==='seat'){
      body.position.y=0;body.rotation.z=0;
      for(const {hip,knee,ankle} of legs){hip.rotation.x=1.50;knee.rotation.x=-1.50;ankle.rotation.x=0;}
      for(const {shoulder,elbow} of arms){shoulder.rotation.x=.42;elbow.rotation.x=.8;}
      group.userData.motion='seat';return;
    }
    if(motion.mode==='slide'){
      body.position.y=-.31;body.rotation.z=0;
      for(const {hip,knee,ankle} of legs){hip.rotation.x=1.45;knee.rotation.x=-.14;ankle.rotation.x=-.1;}
      for(const {shoulder,elbow} of arms){shoulder.rotation.x=.25;elbow.rotation.x=.6;}
      group.userData.motion='slide';return;
    }
    const running = moving && motion.mode === 'run';
    const stairs = moving && ['upstairs','downstairs'].includes(motion.mode);
    const descending = motion.mode === 'downstairs';
    const amplitude = running ? .105 : stairs ? .07 : .075;
    body.position.y = moving ? (running ? .025 : .009) * (1-Math.cos(phase*2)) : 0;
    // Head and torso stay balanced above the supporting foot.
    body.rotation.z = moving ? Math.sin(phase) * (running ? .025 : .012) : 0;
    for (let i=0;i<2;i++) {
      const t = phase + i*Math.PI, swing = moving ? Math.sin(t) : 0;
      const lift = moving ? Math.max(0,Math.cos(t)) * (running ? .115 : stairs ? (descending ? .09 : .15) : .045) : 0;
      const footZ = -swing * amplitude;
      const ground = motion.footHeight ? motion.footHeight(i, footZ) : 0;
      // Two-link inverse kinematics, with knees bending forward and ankles compensating.
      const down = Math.max(.12,.35-lift-ground+body.position.y);
      const reach = Math.min(.3499,Math.hypot(down,footZ));
      const kneeAngle = Math.acos(THREE.MathUtils.clamp((reach*reach-2*.175*.175)/(2*.175*.175),-1,1));
      const hipAngle = Math.atan2(-footZ,down) + kneeAngle/2;
      const {hip,knee,ankle} = legs[i];
      hip.rotation.x = hipAngle; knee.rotation.x = -kneeAngle;
      ankle.rotation.x = -hipAngle+kneeAngle;
      arms[i].shoulder.rotation.x = -swing*(running ? .75 : stairs ? .35 : .38);
      arms[i].elbow.rotation.x = running ? 1.35 : stairs ? .65 : .25;
    }
    group.userData.motion = moving ? (motion.mode || 'walk') : 'idle';
  };
  group.userData.pose(0,false);
  return group;
}
