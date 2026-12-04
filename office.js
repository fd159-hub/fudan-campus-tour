import * as THREE from 'three';

export const officeBounds = { west: -5.50, east: 3.10, north: 2.55, south: 10.327 };
export const officeView = { x: -4.62, z: 11.62, yaw: 0, pitch: -.045 };
const { west, east, north, south } = officeBounds;
const xCenter = (west + east) / 2;
const depth = south - north;
const frontSections = [
  [-3.84, -1.82], [-1.82, -.98], [-.98, 1.35], [1.35, 1.57]
];
const deskRows = [
  { x: -.33, z: 7.18, width: 2.35, depth: 1.08 },
  { x: -.18, z: 5.18, width: 2.58, depth: 1.04 },
  { x: .25, z: 3.72, width: 2.18, depth: .84 }
];
const cabinets = [
  { x: 2.72, z: 5.62, width: .61, depth: 4.75 },
  { x: -3.60, z: 3.02, width: 1.9, depth: .60 }
];
const copier = { x: -4.81, z: 8.56, width: .64, depth: .68 };

export const officeObstacles = [
  ...deskRows, ...cabinets, copier,
  ...frontSections.map(([a, b]) => ({ x: (a + b) / 2, z: south - .07, width: b - a, depth: .14 })),
  { x: xCenter, z: north + .07, width: east - west, depth: .14 },
  ...[west + .07, east - .07].map(x => ({ x, z: (north + south) / 2, width: .14, depth }))
];

export function buildOffice(parent) {
  const group = new THREE.Group();
  group.name = 'academic-office';
  parent.add(group);
  const facade = new THREE.Group();
  facade.name = 'academic-office-facade';
  group.add(facade);
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const finish = color => new THREE.MeshStandardMaterial({ color, roughness: .88 });
  const cream = finish(0xf0eadd);
  const green = finish(0x326d52);
  const frame = finish(0xb4bab0);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9ab3aa, roughness: .24, transparent: true, opacity: .38, depthWrite: false });
  const counter = finish(0xceb37a);
  const storage = finish(0x92988d);
  const dark = finish(0x3d4445);
  const screen = finish(0x50686c);
  const board = finish(0xf7f8ee);

  function box(material, x, y, z, w, h, d, owner = group) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.receiveShadow = true;
    owner.add(mesh);
    return mesh;
  }

  // Green lower panels, cream piers, and the aluminum upper windows in the photos.
  frontSections.forEach(([a, b], index) => {
    const x = (a + b) / 2, w = b - a, z = south - .09;
    if (index % 2) {
      box(cream, x, 1.74, z, w, 3.16, .18, facade);
      return;
    }
    box(green, x, .70, z, w, 1.12, .14, facade);
    box(glass, x, 1.98, z, w, 1.44, .045, facade);
    box(cream, x, 3.03, z, w, .57, .14, facade);
    for (const y of [1.26, 1.98, 2.70]) box(frame, x, y, z, w, .045, .095, facade);
    for (let i = 0; i <= 8; i++) box(frame, a + w * i / 8, 1.98, z, .029, 1.44, .10, facade);
  });
  for (const [a, b] of [[west, -3.84], [1.57, east]]) {
    box(cream, (a+b)/2, 2.99, south-.09, b-a, .65, .18, facade);
    for (const x of [a+.02, b-.02]) box(frame, x, 1.44, south-.09, .038, 2.60, .12, facade);
  }
  box(cream, xCenter, 1.73, north+.08, east-west, 3.14, .16);
  for (const x of [west+.08, east-.08]) box(cream, x, 1.73, (north+south)/2, .16, 3.14, depth);
  box(board, -2.25, 1.83, north+.18, 3.70, 1.13, .055);
  box(frame, -2.25, 1.25, north+.21, 3.75, .043, .08);
  for (const item of cabinets) {
    const { x, z, width, depth } = item;
    box(storage, x, .68, z, width, 1.07, depth);
    box(counter, x, 1.24, z, width+.04, .06, depth+.04);
    for (let i=0; i<Math.round(depth/.52); i++){
      box(frame, x-width/2-.015, .80, z-depth/2+.26+i*.52, .036, .040, .17);
    }
  }
  deskRows.forEach(({x,z,width,depth},index)=>{
    box(counter, x, .90, z, width, .09, depth);
    for (const dx of [-width/2+.08,width/2-.08]) {
      for (const dz of [-depth/2+.08,depth/2-.08]) box(storage, x+dx, .51, z+dz, .08, .72, .08);
    }
    if(index===0)box(finish(0x98aa68),x,1.09,z-.37,width*.84,.34,.047);
    for(const dx of [-width*.25,width*.24]){
      if(index>0){
        box(dark,x+dx,1.18,z-.18,.52,.32,.065);
        box(screen,x+dx,1.18,z-.138,.48,.27,.020);
        box(dark,x+dx,.99,z-.18,.14,.14,.12);
      }
      const seatZ=z+depth/2+.32;
      box(dark,x+dx,.57,seatZ,.42,.075,.42);
      box(dark,x+dx,.81,seatZ+.18,.42,.44,.07);
      box(storage,x+dx,.35,seatZ,.08,.33,.08);
    }
  });
  const {x,z,width,depth:copierDepth}=copier;
  box(frame,x,.67,z,width,1.04,copierDepth);
  box(cream,x,1.23,z,width+.06,.11,copierDepth+.035);
  box(dark,x,1.10,z+.025,width*.71,.10,copierDepth+.02);

  return facade;
}
