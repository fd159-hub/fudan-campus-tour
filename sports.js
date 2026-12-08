import * as THREE from 'three';
import { buildTrackside, elephantArea, tracksideObstacles } from './trackside.js?v=0.9.24';

// Photo-based placements in the existing campus model. Positive Z is south.
const laneWidth = .93; // Metres between successive lane markings, confirmed on site.
const laneCount = 5;
const innerLaneRadius = 13.3;
const racingWidth = laneWidth * laneCount;
const edgeMargin = .05;
const track = { x: -76, z: -5, straight: 25.5, radius: innerLaneRadius + racingWidth + edgeMargin };
const court = { x: -40, z: -24, width: 25, depth: 37 };
const colors = { track: 0xb74735, green: 0x629854, blue: 0x2759b0, red: 0xb84935, white: 0xf3eee0, yellow: 0xe2d269 };

export const sportsAreas = {
  track: {
    name: '飛耀羚羊競速場（操場）', description: '沿跑道可看見榮耀臺、西側階梯看台與北側攀爬架。中央全場中圈是復旦國小校徽。',
    x: track.x, z: track.z,
    labelX: track.x - 15,
    camera: [-23, 94, 23], walk: { x: -64.22, z: 30.38, yaw: -.70, pitch: -.03 },
    map: { x: track.x - track.radius, y: track.z - track.straight - track.radius,
      width: track.radius * 2, height: (track.straight + track.radius) * 2, rx: track.radius, fill: '#b74735' }
  },
  basketball: {
    name: '籃球場', description: '白線是南北向躲避球標線。綠色鋪面接到第一棟北側與第二棟西側，第二棟外廊沿牆設有排水溝。',
    x: court.x, z: court.z,
    camera: [-78, 52, 12], walk: { x: -19.5, z: -2.8, yaw: .22, pitch: -.025 },
    map: { x: court.x - court.width / 2, y: court.z - court.depth / 2, width: court.width, height: court.depth, fill: '#629854' }
  },
  elephant: elephantArea
};

const trackCourts = [
  { name: 'track-north-half', z: track.z - 23.25, length: 15, ends: [1] },
  { name: 'track-full-court', z: track.z, length: 27, ends: [-1, 1], emblem: true },
  { name: 'track-south-half', z: track.z + 23.25, length: 15, ends: [-1] }
];
function courtHoops(secondBuilding) {
  return [
    { x: court.x, z: court.z - 15.5, angle: 0 },
    { x: court.x, z: court.z + 15.5, angle: Math.PI },
    { x: court.x - 11, z: court.z - 1, angle: Math.PI / 2, side: true },
    { x: secondBuilding.x - secondBuilding.width / 2 - 3.8, z: court.z + 2,
      angle: -Math.PI / 2, side: true, name: 'basket-by-building-two' }
  ];
}
// Each gap has one shared pole with a basket facing into each adjoining court.
const trackHoops = [-1, 1].map(side => ({
  name: side < 0 ? 'track-north-hoops' : 'track-south-hoops',
  x: track.x, z: track.z + side * 14.625, directions: [0, Math.PI]
}));
const pergola = { x: -55.6, z: -27.3, width: 2.2, depth: 7 };
const flag = { x: -55.8, z: -14 };

const fixedObstacles = [
  ...[-1, 1].flatMap(dx => [-1, 1].map(dz => ({
    x: pergola.x + dx * .95, z: pergola.z + dz * 3.25, width: .22, depth: .22
  }))),
  { ...flag, width: .75, depth: .75 },
  ...tracksideObstacles
];

export function sportsObstacles(secondBuilding) {
  return [...fixedObstacles, ...[...trackHoops, ...courtHoops(secondBuilding)].map(
    ({ x, z }) => ({ x, z, width: .55, depth: .55 }))];
}

function arc(x, z, r, from = 0, to = Math.PI * 2, steps = 40) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + (to - from) * i / steps;
    return [x + r * Math.cos(angle), z + r * Math.sin(angle)];
  });
}

function capsule(radius) {
  return [
    ...arc(track.x, track.z + track.straight, radius, 0, Math.PI),
    ...arc(track.x, track.z - track.straight, radius, Math.PI, 2 * Math.PI)
  ];
}

function rectangle(x, z, width, depth) {
  return [
    [x - width / 2, z - depth / 2], [x + width / 2, z - depth / 2],
    [x + width / 2, z + depth / 2], [x - width / 2, z + depth / 2]
  ];
}

export function basketballConnections(firstBuilding, secondBuilding) {
  const seam = court.x + court.width / 2;
  const east = secondBuilding.x - secondBuilding.width / 2;
  const north = secondBuilding.z - secondBuilding.depth / 2;
  const south = firstBuilding.z - firstBuilding.depth / 2;
  const courtSouth = court.z + court.depth / 2;
  return [
    { x: seam - court.width, y: courtSouth, width: court.width, height: south - courtSouth, fill: '#629854' },
    { x: seam, y: north, width: east - seam, height: south - north, fill: '#629854' }
  ];
}

export function buildSportsGrounds(scene, firstBuilding, secondBuilding) {
  const group = new THREE.Group();
  group.name = 'sports-grounds';
  scene.add(group);
  const markings = new Map();
  const materials = new Map();

  function mesh(geometry, color, parent = group) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .92 }));
    const object = new THREE.Mesh(geometry, materials.get(color));
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function surface(points, y, color) {
    const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
    const object = mesh(new THREE.ShapeGeometry(shape), color);
    object.rotation.x = -Math.PI / 2;
    object.position.y = y;
    return object;
  }

  function paint(points, { color = colors.white, width = .072, closed = false, y = .014, name } = {}) {
    const key = name ?? color;
    if (!markings.has(key)) markings.set(key, { color, vertices: [] });
    const { vertices } = markings.get(key);
    for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
      const [x, z] = points[i], [nextX, nextZ] = points[(i + 1) % points.length];
      const length = Math.hypot(nextX - x, nextZ - z);
      if (length < 1e-6) continue;
      const dx = (nextZ - z) / length * width / 2, dz = (x - nextX) / length * width / 2;
      vertices.push(x + dx, y, z + dz, x - dx, y, z - dz, nextX - dx, y, nextZ - dz,
        x + dx, y, z + dz, nextX - dx, y, nextZ - dz, nextX + dx, y, nextZ + dz);
    }
  }

  function block(parent, x, y, z, width, height, depth, color) {
    const object = mesh(new THREE.BoxGeometry(width, height, depth), color, parent);
    object.position.set(x, y, z);
    object.castShadow = height > .15;
    return object;
  }

  const rubber = new THREE.TextureLoader().load(new URL('./assets/reconstruction/track-rubber.jpg', import.meta.url).href);
  rubber.colorSpace = THREE.SRGBColorSpace;
  rubber.wrapS = rubber.wrapT = THREE.RepeatWrapping;
  rubber.repeat.set(3,3);
  rubber.anisotropy = 4;
  const runningSurface = surface(capsule(track.radius), -.12, colors.track);
  runningSurface.name = 'track-rubber-surface';
  runningSurface.material.map = rubber;
  runningSurface.material.color.setHex(0xffffff);
  surface(capsule(13.15), -.095, 0x325e91);
  surface(capsule(12.85), -.075, colors.green);
  // Follow the inner kerb continuously through both curves and both straights.
  const drain = capsule(13);
  let travel = 0, nextSlot = .3, slot = 0;
  for (let i=0;i<drain.length;i++){
    const [x,z]=drain[i], [nx,nz]=drain[(i+1)%drain.length];
    const span=Math.hypot(nx-x,nz-z), tx=(nx-x)/span,tz=(nz-z)/span;
    while(nextSlot < travel+span){
      const along=nextSlot-travel, px=x+along*tx,pz=z+along*tz;
      const grate=slot%6===0, half=grate?.22:.045;
      paint([[px-half*tx,pz-half*tz],[px+half*tx,pz+half*tz]],{name:'track-drain-openings',color:0x333f49,width:grate?.19:.07,y:-.082});
      if(grate){
        for(const gap of [-.12,0,.12]) paint([[px+gap*tx-.09*tz,pz+gap*tz+.09*tx],[px+gap*tx+.09*tz,pz+gap*tz-.09*tx]],
          {color:0x939997,width:.026,y:-.079});
      }
      slot++;nextSlot+=.86;
    }
    travel+=span;
  }
  paint(capsule(11.85),{closed:true,width:.065,y:-.054});
  const insideX = track.x + innerLaneRadius;
  surface(rectangle(insideX + racingWidth / 2, 0, racingWidth + 2 * edgeMargin, 87), -.13, colors.track);
  for (let lane = 0; lane <= laneCount; lane++) {
    const radius = innerLaneRadius + lane * laneWidth;
    paint(capsule(radius), { closed: true, y: -.075 });
    const x = track.x + radius;
    paint([[x, -43.5], [x, -30.5]], { y: -.075 });
    const crossing = Math.sqrt(track.radius**2-radius**2);
    const bendStart = track.z+track.straight;
    for(let offset=0;offset<crossing;offset+=1.18){
      paint([[x,bendStart+offset],[x,bendStart+Math.min(offset+.65,crossing)]],{y:-.073});
    }
    paint([[x,bendStart+crossing],[x,43.5]],{y:-.075});
    if (lane < laneCount) {
      paint([[x,29.3],[x+laneWidth,29.3]],{color:colors.yellow,width:.075,y:-.068});
      const angle = -.2 - lane * .079;
      const stagger = [radius, radius + laneWidth].map(r => [
        track.x + r * Math.cos(angle), track.z - track.straight + r * Math.sin(angle)
      ]);
      paint(stagger, { y: -.07 });
    }
  }
  paint([[insideX, 32], [insideX + racingWidth, 32]], { width: .11, y: -.07 });

  surface(rectangle(court.x, court.z, court.width, court.depth), -.075, colors.green);
  const connections = basketballConnections(firstBuilding, secondBuilding);
  for (const [index, { x, y, width, height }] of connections.entries()) {
    surface(rectangle(x + width / 2, y + height / 2, width, height), -.075, colors.green).name =
      index === 0 ? 'court-to-building-one' : 'court-to-building-two';
  }
  const { x: west, y: north, width, height } = connections[1];
  surface(rectangle(-54.8, court.z, 4.2, court.depth + 2), -.13, 0xb9b8a0);
  const courtNorth = court.z - court.depth / 2;
  surface(rectangle(west + .8, (courtNorth + north) / 2, 1.6, north - courtNorth), -.075, 0x398f85);
  const grateX = west + width - .24;
  surface(rectangle(grateX, north + height / 2, .30, height), -.041, 0x424a47).name = 'court-drain-building-two';
  for (let z = north + .09; z < north + height - .03; z += .16) {
    paint([[grateX - .14, z], [grateX + .14, z]], { color: 0x747975, width: .022, y: -.026 });
  }

  function centerEmblem(x, z) {
    surface(arc(x, z, 1.65).slice(0, -1), -.013, colors.white);
    const map = new THREE.TextureLoader().load(new URL('./school-logo.png', import.meta.url).href);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 2.96),
      new THREE.MeshBasicMaterial({ map, alphaTest: .05, toneMapped: false }));
    logo.name = 'track-center-emblem';
    logo.rotation.x = -Math.PI / 2;
    logo.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    logo.position.set(x, .024, z);
    group.add(logo);
  }

  function basketballLines(x, z, width, length, { ends = [-1, 1], name, emblem } = {}) {
    if (name) surface(rectangle(x, z, width + 1.1, length + 1.1), -.046, colors.blue).name = name;
    const line = { color: colors.yellow, width: .055 };
    paint(rectangle(x, z, width, length), { ...line, closed: true });
    if (ends.length === 2) {
      if (emblem) {
        centerEmblem(x, z);
      } else {
        surface(arc(x, z, 1.65).slice(0, -1), -.016, colors.red);
      }
      paint(arc(x, z, 1.65), line);
    }
    for (const side of ends) {
      const baseline = z + side * length / 2;
      const freeThrow = baseline - side * 4.5;
      const [from, to] = side < 0 ? [0, Math.PI] : [Math.PI, 2 * Math.PI];
      const threePoint = arc(x, baseline, Math.min(6.45, width / 2 - .6), from, to);
      if (!name) surface(threePoint, -.046, colors.blue);
      surface(rectangle(x, (baseline + freeThrow) / 2, 4.4, 4.5), -.016, colors.red);
      paint(rectangle(x, (baseline + freeThrow) / 2, 4.4, 4.5), { ...line, closed: true });
      paint(threePoint, line);
      paint(arc(x, freeThrow, 1.65), line);
    }
  }

  // The long axis follows the direction of play; the center line runs across it.
  function dodgeballLines(name, x, z, width, depth, northSouth, centerGap = 0) {
    const options = { name, width: .105, y: .022 };
    paint(rectangle(x, z, width, depth), { ...options, closed: true });
    if (northSouth) {
      const left = x - width / 2, right = x + width / 2;
      if (centerGap) {
        paint([[left, z], [x - centerGap, z]], options);
        paint([[x + centerGap, z], [right, z]], options);
      } else {
        paint([[left, z], [right, z]], options);
      }
    } else {
      paint([[x, z - depth / 2], [x, z + depth / 2]], options);
    }
  }

  for (const area of trackCourts) basketballLines(track.x, area.z, 18, area.length, area);
  basketballLines(court.x, court.z, 16, 28);
  dodgeballLines('dodgeball-track-center', track.x, track.z, 21, 28, true, 1.65);
  dodgeballLines('dodgeball-track-north', track.x, trackCourts[0].z, 22, 13, false);
  dodgeballLines('dodgeball-track-south', track.x, trackCourts[2].z, 22, 13, false);
  dodgeballLines('dodgeball-east-court', court.x, court.z, 19, 30, true);

  for (const [key, { color, vertices }] of markings) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    mesh(geometry, color).name = typeof key === 'string' ? key : '';
  }

  function hoop({ x, z, angle, side, name = '', directions = [angle] }) {
    const support = new THREE.Group();
    support.name = name;
    support.position.set(x, -.12, z);
    const pole = 0x236a9f, board = 0xe6e8dc, rim = 0xd45a31;
    const height = side ? 2.55 : 3.04;
    block(support, 0, .045, 0, .55, .09, .55, 0xa8ada1);
    block(support, 0, height / 2, 0, .17, height, .17, pole);
    const reach = directions.length > 1 ? 1.6 : 1;
    const rimZ = reach + .29;
    for (const direction of directions) {
      const head = new THREE.Group();
      head.rotation.y = direction;
      support.add(head);
      block(head, 0, height + .04, reach / 2, .105, .12, reach + .12, pole);
      block(head, 0, height + .28, reach, 1.65, .94, .07, board);
      for (const xx of [-.27, .27]) block(head, xx, height + .15, reach + .04, .025, .33, .015, rim);
      for (const yy of [height, height + .31]) block(head, 0, yy, reach + .04, .55, .025, .015, rim);
      const ring = mesh(new THREE.TorusGeometry(.225, .018, 8, 28), rim, head);
      ring.name = 'basket-rim';
      ring.position.set(0, height - .015, rimZ);
      ring.rotation.x = -Math.PI / 2;
      const strands = [];
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5, b = a + Math.PI / 10;
        strands.push(.221 * Math.cos(a), height - .028, rimZ + .221 * Math.sin(a),
          .13 * Math.cos(b), height - .35, rimZ + .13 * Math.sin(b));
      }
      const net = new THREE.BufferGeometry();
      net.setAttribute('position', new THREE.Float32BufferAttribute(strands, 3));
      head.add(new THREE.LineSegments(net, new THREE.LineBasicMaterial({ color: 0xf3f1dd })));
    }
    group.add(support);
  }

  for (const basket of [...trackHoops, ...courtHoops(secondBuilding)]) hoop(basket);
  for (const dx of [-.95, .95]) {
    for (const dz of [-3.25, 3.25]) block(group, pergola.x + dx, 1.08, pergola.z + dz, .13, 2.4, .13, 0x4c352c);
    block(group, pergola.x + dx, 2.28, pergola.z, .15, .18, pergola.depth, 0x4c352c);
  }
  for (let i = 0; i < 9; i++) block(group, pergola.x, 2.4, pergola.z - 3.25 + i * .81, pergola.width, .10, .13, 0x4c352c);
  for (const z of [-29.6, -28.2, -26.7, -25.3]) {
    const foliage = mesh(new THREE.IcosahedronGeometry(.85, 1), 0x667c3d);
    foliage.position.set(pergola.x, 2.46, z);
    foliage.scale.set(1.25, .37, 1.3);
  }
  block(group, flag.x, .03, flag.z, .75, .3, .75, 0xa7a394);
  block(group, flag.x, 2.9, flag.z, .075, 5.8, .075, 0xc2c8c3);
  block(group, flag.x + .62, 5.37, flag.z, 1.19, .71, .028, 0xb73732);
  block(group, flag.x + .30, 5.55, flag.z + .018, .55, .32, .022, 0x254c80);
  buildTrackside(group);
  return group;
}
