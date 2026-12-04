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
  makeHead(group, girl);
  shape(group, skin, 0, .840, 0, .093, .082, .078);
  shape(group, red, 0, .665, .008, .202, .225, .115);
  shape(group, gold, 0, .760, -.085, .089, .039, .037);
  if (girl) {
    const skirt = new THREE.CylinderGeometry(.147, .219, .179, 20);
    mesh(group, skirt, capRed, 0, .438, .006, 1, 1, .69);
    mesh(group, skirt, gold, 0, .368, .006, 1.006, .13, .694);
  } else {
    shape(group, shorts, 0, .428, .013, .186, .113, .104);
    shape(group, teal, 0, .638, .112, .165, .204, .098);
    shape(group, navy, 0, .599, .182, .138, .118, .055);
    shape(group, teal, 0, .580, .226, .099, .062, .023);
    for (const side of [-1, 1]) {
      const strap = shape(group, navy, side * .133, .686, -.071, .022, .153, .035);
      strap.rotation.z = side * .18;
    }
  }

  const legs = [], arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * .090, .436, .012);
    group.add(leg);
    legs.push(leg);
    if (!girl) shape(leg, shorts, 0, -.049, 0, .085, .100, .093);
    shape(leg, skin, 0, -.211, .002, .059, .140, .058);
    shape(leg, white, 0, -.304, .002, .066, .045, .062);
    const shoe = girl ? gold : teal;
    shape(leg, dark, 0, -.389, -.044, .088, .036, .133);
    shape(leg, shoe, 0, -.360, -.048, .084, .051, .127);
    shape(leg, gold, 0, -.373, -.123, .074, .031, .053);

    const arm = new THREE.Group();
    arm.position.set(side * .170, .775, .002);
    arm.rotation.z = side * .23;
    group.add(arm);
    arms.push(arm);
    shape(arm, red, side * .015, -.064, 0, .080, .087, .078);
    shape(arm, skin, side * .029, -.148, -.010, .051, .096, .052);
    shape(arm, skin, side * .027, -.221, -.033, .058, .060, .052);
  }
  const booklet = mesh(arms[1], cube, paper, .039, -.177, -.082, .124, .166, .023);
  booklet.rotation.z = -.21;
  if (girl) {
    const magnifier = new THREE.Mesh(new THREE.TorusGeometry(.065, .011, 8, 18), teal);
    magnifier.position.set(-.047, -.167, -.074);
    arms[0].add(magnifier);
    tube(arms[0], dark, [[-.047,-.228,-.074],[-.044,-.261,-.071]], .011);
  }

  group.userData.pose = (phase, moving) => {
    const swing = moving ? Math.sin(phase) : 0;
    for (const [index, leg] of legs.entries()) {
      const direction = index === 0 ? 1 : -1;
      leg.rotation.x = direction * swing * .40;
      arms[index].rotation.x = -direction * swing * .24;
    }
  };
  return group;
}
