import * as THREE from 'three';

export const elephantSlide = { x: -93.2, z: 34.4 };
const slide = elephantSlide;
const stage = { x: -54.8, z: 5.5 };
const slideGround = { x: -96, y: 29.8, width: 4.75, height: 12.3, fill: '#457250' };
const bleachers = Array.from({ length: 7 }, (_, i) => -37.6 + 10 * i);
const trees = [
  ...[-44, -35, -26, -17, -8, 2, 11, 21, 29.5, 42.6].map((z, i) => [-98, z, 5.4 + i % 3]),
  ...[-93, -87, -81, -74, -67, -59].map((x, i) => [x, -56, 4.8 + i % 3]),
  [-95.7, 43.1, 5.7], [-86, 44.3, 6.4], [-77, 44.7, 6], [-69, 43.5, 6.7], [-54.9, -.2, 4.4]
];
const climbing = { x: -81.5, z: -52.3 };
const swing = { x: -82.7, z: 40.8 };
const domes = [[-64.8, -48.7, 1.03, 0x79aec7], [-61.3, -47.6, .74, 0x77a37e]];

export const elephantArea = {
  name: '象憶流轉童夢園', description: '位於操場西南彎道外側。彩繪大象兩側夾著北面的樓梯，南面是並排的雙道滑面。',
  x: slide.x, z: slide.z + 1, camera: [-77, 17, 43],
  walk: { x: slide.x, z: slide.z - 4.2, yaw: Math.PI, pitch: -.11 }, map: slideGround
};

export const tracksideObstacles = [
  ...bleachers.map(z => ({ x: -96.8, z, width: 2.55, depth: 8.75 })),
  ...trees.map(([x, z]) => ({ x, z, width: .5, depth: .5 })),
  { id: 'elephant-slide', x: slide.x, z: slide.z + .87, width: 2.55, depth: 8.65 },
  { x: stage.x - .2, z: stage.z, width: 5.2, depth: 8.4 },
  { ...climbing, width: 4.6, depth: 2.4 },
  { ...swing, width: 3.8, depth: 2.1 },
  ...domes.map(([x, z, r]) => ({ x, z, width: r * 2, depth: r * 2 }))
];

const unitBox = new THREE.BoxGeometry();
const material = color => new THREE.MeshStandardMaterial({ color, roughness: .91 });

function box(parent, finish, x, y, z, width, height, depth) {
  const object = new THREE.Mesh(unitBox, finish);
  object.position.set(x, y, z);
  object.scale.set(width, height, depth);
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function batchBoxes(parent, finish, boxes) {
  const batch = new THREE.InstancedMesh(unitBox, finish, boxes.length);
  const transform = new THREE.Object3D();
  boxes.forEach(([x, y, z, w, h, d], index) => {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    batch.setMatrixAt(index, transform.matrix);
  });
  batch.receiveShadow = true;
  parent.add(batch);
}

function canvasMaterial(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: .9, side: THREE.DoubleSide });
}

function elephantPaint(west) {
  return canvasMaterial(512, 384, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, west ? '#ef944c' : '#b279ae');
    gradient.addColorStop(.55, west ? '#86ad70' : '#dd8f9d');
    gradient.addColorStop(1, west ? '#5db8a5' : '#609abb');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    const colors = west ? ['#efb14d', '#dc7557', '#58a88c', '#68a6c5'] : ['#e7a7b1', '#b978a2', '#78b8c5', '#89b189'];
    for (let i = 0; i < 48; i++) {
      const x = 15 + i * 79 % 475, y = 22 + i * 67 % 347;
      ctx.beginPath();
      ctx.ellipse(x, y, 7 + i % 13, 4 + i % 8, i * .26, 0, Math.PI * 2);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
    }
    ctx.fillStyle = west ? '#d96e52' : '#669e84';
    ctx.strokeStyle = '#eed083';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(126, -19, 109, 162, 18);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#efd596';
    for (let y = 15; y <= 117; y += 26) {
      ctx.beginPath();
      ctx.moveTo(148, y);
      ctx.lineTo(214, y + 8);
      ctx.stroke();
    }
    ctx.fillStyle = west ? '#77b899' : '#cd8eac';
    ctx.strokeStyle = west ? '#3c987b' : '#a06f9a';
    ctx.lineWidth = 6;
    for (const [rx, ry] of [[57, 99], [39, 83], [21, 65]]) {
      ctx.beginPath();
      ctx.ellipse(317, 119, rx, ry, -.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f8ead1';
    ctx.beginPath();ctx.ellipse(421, 103, 19, 12, .12, 0, Math.PI * 2);ctx.fill();
    ctx.fillStyle = '#344551';
    ctx.beginPath();ctx.ellipse(427, 103, 7, 8, 0, 0, Math.PI * 2);ctx.fill();
  });
}

function buildElephant(parent) {
  const group = new THREE.Group();
  group.name = 'elephant-slide';
  group.position.set(slide.x, -.055, slide.z);
  parent.add(group);
  const stone = material(0xcac6b9), tread = material(0x747b6b), rail = material(0x8b9189);
  const paint = [elephantPaint(true), elephantPaint(false)];
  const body = new THREE.Shape();
  body.moveTo(-1.67, .06);
  body.lineTo(-1.55, .66);
  body.quadraticCurveTo(-1.92, 1.12, -1.57, 1.72);
  body.quadraticCurveTo(-1.2, 2.33, -.38, 2.35);
  body.lineTo(.8, 2.34);
  body.quadraticCurveTo(1.41, 2.34, 1.61, 1.88);
  body.quadraticCurveTo(1.76, 1.53, 1.51, 1.34);
  body.lineTo(1.3, 1.12);
  body.lineTo(1.23, .07);
  body.lineTo(.51, .07);
  body.lineTo(.39, .6);
  body.quadraticCurveTo(-.12, .77, -.86, .55);
  body.lineTo(-.95, .06);
  body.closePath();

  for (const [index, x] of [-1.19, 1.02].entries()) {
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(body, { depth: .17, bevelEnabled: false }), stone);
    slab.rotation.y = -Math.PI / 2;
    slab.position.x = x + .17;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);
    const geometry = new THREE.ShapeGeometry(body, 18);
    const positions = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (positions.getX(i) + 1.78) / 3.52, positions.getY(i) / 2.38);
    uv.needsUpdate = true;
    const panel = new THREE.Mesh(geometry, paint[index]);
    panel.rotation.y = -Math.PI / 2;
    panel.position.x = index === 0 ? x - .014 : x + .184;
    panel.receiveShadow = true;
    group.add(panel);
  }

  for (let i = 0; i < 9; i++) {
    const height = (i + 1) * .195;
    box(group, tread, 0, height / 2, -3.07 + i * .254, 1.99, height, .255);
  }
  box(group, stone, 0, 1.68, .01, 2.1, .19, 2.18);
  const cheek = new THREE.Shape();
  cheek.moveTo(-3.22, .03);
  cheek.lineTo(-3.20, .42);
  cheek.quadraticCurveTo(-2.79, 1.17, -2.10, 1.75);
  cheek.quadraticCurveTo(-1.50, 2.26, -1.10, 2.30);
  cheek.lineTo(-1.08, .04);
  cheek.closePath();
  const cheekGeometry = new THREE.ExtrudeGeometry(cheek, { depth: .14, bevelEnabled: false });
  for (const x of [-1.08, 1.08]) {
    box(group, rail, x, 2.98, -.32, .05, .056, 2.38);
    batchBoxes(group, rail, Array.from({ length: 11 }, (_, i) => [x, 2.59, -1.45 + i * .22, .037, .79, .037]));
    const wall = new THREE.Mesh(cheekGeometry, material(x < 0 ? 0x83aa95 : 0xc096a8));
    wall.rotation.y = -Math.PI / 2;
    wall.position.x = x + .07;
    wall.receiveShadow = true;
    group.add(wall);
  }

  const crossSection = [[-1,.16],[-.85,0],[-.10,0],[0,.125],[.10,0],[.85,0],[1,.16]];
  const steps = 32;
  const slidePoint = (part, lane) => {
    const t = part / steps;
    const [side, rise] = crossSection[lane];
    return [side * (1.10 + t * .09), .07 + 1.70 * (1 - t * t * (3 - 2 * t)) + rise, 1.05 + t * 4.13];
  };
  const track = new THREE.BufferGeometry();
  const faces = [], skirts = [[], []];
  for (let i = 0; i < steps; i++) {
    for (let lane = 0; lane < crossSection.length - 1; lane++) {
      const a = slidePoint(i, lane), b = slidePoint(i, lane + 1);
      const c = slidePoint(i + 1, lane), d = slidePoint(i + 1, lane + 1);
      faces.push(...a, ...c, ...b, ...c, ...d, ...b);
    }
    for (const [index, lane] of [0, crossSection.length - 1].entries()) {
      const a = slidePoint(i, lane), b = slidePoint(i + 1, lane);
      const c = [a[0], Math.max(.03, a[1] - .34), a[2]], d = [b[0], Math.max(.03, b[1] - .34), b[2]];
      skirts[index].push(...a, ...b, ...c, ...b, ...d, ...c);
    }
  }
  track.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3));
  track.computeVertexNormals();
  const chute = new THREE.Mesh(track, stone);
  chute.name = 'elephant-slide-double-chute';
  chute.receiveShadow = true;
  chute.castShadow = true;
  group.add(chute);
  for (const [index, vertices] of skirts.entries()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    const finish = material(index === 0 ? 0x5b9c73 : 0x5b89b2);
    finish.side = THREE.DoubleSide;
    group.add(new THREE.Mesh(geometry, finish));
  }
}

function buildStage(parent) {
  const group = new THREE.Group();
  group.name = 'track-honors-platform';
  group.position.set(stage.x, -.08, stage.z);
  parent.add(group);
  const cream = material(0xeee7cf), column = material(0xb7a681), stone = material(0xb8ae98);
  box(group, stone, -.1, .17, 0, 5.30, .34, 8.30);
  box(group, cream, -.18, .43, 0, 4.61, .28, 7.7);
  box(group, cream, .06, 3.04, 0, 4.96, .34, 8.44);
  box(group, cream, 2.17, 1.72, 0, .18, 2.61, 7.79);
  for (const z of [-3.51, 3.51]) box(group, column, -1.78, 1.77, z, .39, 2.43, .42);
  for (let i = 0; i < 3; i++) box(group, stone, -2.25 - i * .17, .26 - i * .065, 3.37, .19, .12, 1.19);
  const sign = canvasMaterial(512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#eee7cf';ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4b4530';ctx.font = 'bold 50px Microsoft JhengHei';
    ctx.textAlign = 'center';ctx.textBaseline = 'middle';ctx.fillText('榮　譽　台', w / 2, h / 2);
  });
  const mural = canvasMaterial(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e6ddc1';ctx.fillRect(0, 0, w, h);
    for (const [i, color] of ['#eab761', '#73a5bd', '#dd8164', '#81a070'].entries()) {
      ctx.beginPath();
      ctx.moveTo(-15, h - 24 + i * 9);
      for (let x = 0; x <= w + 20; x += 5) ctx.lineTo(x, 78 + 14 * i + Math.sin(x / 33 + i) * 16);
      ctx.lineWidth = 12;ctx.strokeStyle = color;ctx.stroke();
    }
    ctx.fillStyle = '#d69355';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();ctx.arc(22 + i * 56, 28 + (i % 3) * 11, 8 + i % 4, 0, Math.PI * 2);ctx.fill();
    }
  });
  for (const [finish, x, y, width, height] of [[sign,-2.43,3.05,7.74,.30],[mural,2.07,1.71,7.64,2.4],[mural,-2.49,.41,7.56,.26]]) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), finish);
    plane.position.set(x, y, 0);
    plane.rotation.y = -Math.PI / 2;
    group.add(plane);
  }
}

export function buildTrackside(parent) {
  const ground = material(0x729561), turf = material(0x416d50), concrete = material(0x9a9990), edge = material(0x6d756e);
  const steel = material(0x9b9e93), greenSteel = material(0x668b7d), blueMat = material(0x6898ad);
  box(parent, ground, -96.5, -.13, -3, 4.6, .035, 84.5);
  box(parent, ground, -77, -.13, -53.45, 42, .035, 10.6);
  box(parent, ground, -83.5, -.13, 42.4, 27.6, .035, 7.6);
  box(parent, turf, slideGround.x + slideGround.width / 2, -.105, slideGround.y + slideGround.height / 2,
    slideGround.width, .04, slideGround.height);

  batchBoxes(parent, concrete, bleachers.flatMap(z => [0, 1, 2].map((step) => {
    const height = .25 + step * .25;
    return [-96 + step * -.80, -.13 + height / 2, z, .83, height, 8.75];
  })));
  batchBoxes(parent, edge, bleachers.flatMap(z => [0, 1, 2].map(
    step => [-95.61 - step * .80, .10 + step * .25, z, .055, .085, 8.75])));
  buildStage(parent);
  buildElephant(parent);

  box(parent, blueMat, climbing.x, -.095, climbing.z, 6.1, .035, 3.7);
  const bars = [];
  for (const dx of [-2.2, 0, 2.2]) {
    for (const dz of [-1.04, 1.04]) bars.push([climbing.x + dx, 1.07, climbing.z + dz, .10, 2.30, .10]);
  }
  for (const dz of [-1.04, 1.04]) bars.push([climbing.x, 2.20, climbing.z + dz, 4.50, .08, .08]);
  for (let i = 0; i < 10; i++) bars.push([climbing.x - 2.15 + i * .47, 2.20, climbing.z, .055, .06, 2.12]);
  batchBoxes(parent, steel, bars);
  for (const dx of [-1.65, 1.65]) {
    for (const side of [-1, 1]) {
      const leg = box(parent, greenSteel, swing.x + dx, 1.02, swing.z + side * .46, .10, 2.35, .10);
      leg.rotation.x = -side * .40;
    }
  }
  box(parent, greenSteel, swing.x, 2.06, swing.z, 3.58, .10, .10);
  for (const dx of [-.78, .78]) {
    box(parent, edge, swing.x + dx, .56, swing.z, .45, .065, .21);
    for (const chain of [-.18, .18]) box(parent, steel, swing.x + dx + chain, 1.3, swing.z, .025, 1.45, .025);
  }
  for (const [x, z, radius, color] of domes) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 12, 0, 2 * Math.PI, 0, Math.PI / 2), material(color));
    dome.position.set(x, -.07, z);
    dome.scale.y = .57;
    dome.receiveShadow = true;
    parent.add(dome);
  }

  const bark = new THREE.InstancedMesh(new THREE.CylinderGeometry(.67, 1, 1, 8), material(0x79604a), trees.length);
  const leafPositions = [];
  const transform = new THREE.Object3D();
  trees.forEach(([x, z, h], i) => {
    transform.position.set(x, h * .39, z);
    transform.scale.set(.24, h * .82, .24);
    transform.updateMatrix();
    bark.setMatrixAt(i, transform.matrix);
    for (const [dx, dz, dy] of [[0,0,0],[-.95,.44,-.35],[.84,-.52,-.38],[.24,.9,-.62]]) {
      leafPositions.push([x + dx, h + dy, z + dz, h * .24, h * .27, h * .23]);
    }
  });
  bark.castShadow = true;
  parent.add(bark);
  const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), material(0xffffff), leafPositions.length);
  const leafColors = [0x729059, 0x60854d, 0x597b46, 0x83a55f].map(color => new THREE.Color(color));
  leafPositions.forEach(([x, y, z, w, h, d], index) => {
    transform.position.set(x, y, z);
    transform.rotation.y = index * .73;
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    leaves.setMatrixAt(index, transform.matrix);
    leaves.setColorAt(index, leafColors[(index + Math.floor(index / 4)) % leafColors.length]);
  });
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  parent.add(leaves);
}
