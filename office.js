import * as THREE from 'three';

// The west jamb meets the east wall of the central corridor.
export const officeBounds = { west: -8.201, east: 3.10, north: 2.55, south: 10.327 };
const { west, east, north, south } = officeBounds;
const xCenter = (west + east) / 2;
const depth = south - north;
export const officeFootprint = { x: xCenter, z: (north + south) / 2, width: east - west, depth };
const hallDoor = { name: 'office-hall-door', start: west + .16, end: west + 1.52, hinge: west + .19 };
const eastDoor = { name: 'office-east-door', start: east - 1.51, end: east - .14, hinge: east - .17 };
export const officeView = { x: (hallDoor.start + hallDoor.end) / 2, z: 11.62, yaw: 0, pitch: -.045 };
const frontSections = [
  [hallDoor.end, -4.74], [-4.74, -3.84], [-3.84, -.68], [-.68, .07], [.07, eastDoor.start]
];
const deskRows = [
  { x: -4.88, z: 9.30, width: 2.64, depth: .74 },
  { x: -1.69, z: 9.30, width: 2.58, depth: .74 },
  { x: -3.99, z: 5.72, width: 3.82, depth: 1.25 },
  { x: -.43, z: 5.72, width: 2.64, depth: 1.25 }
];
const cabinets = [
  { x: 2.69, z: 5.65, width: .62, depth: 4.77 },
  { x: -2.25, z: 3.01, width: 7.05, depth: .63 },
  { x: west + .48, z: 6.40, width: .66, depth: 4.1 }
];
const copier = { x: .88, z: 9.52, width: 1.02, depth: .69 };

export const officeObstacles = [
  ...deskRows, ...cabinets, copier,
  ...frontSections.map(([a, b]) => ({ x: (a + b) / 2, z: south - .07, width: b - a, depth: .14 })),
  { x: west + .08, z: south - .07, width: .16, depth: .14 },
  { x: east - .07, z: south - .07, width: .14, depth: .14 },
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
  const tile = finish(0xc79b99);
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
  for (const x of [west+.08,east-.07]) {
    box(tile,x,1.73,south-.09,.17,3.15,.25,facade);
    for(let i=1;i<18;i++)box(frame,x,.135+i*.175,south+.038,.17,.011,.012,facade);
  }
  for (const { name, start, end, hinge } of [hallDoor, eastDoor]) {
    const door = new THREE.Group();
    door.name = name;
    facade.add(door);
    const center = (start + end) / 2;
    const width = end - start;
    box(glass,center,2.90,south-.09,width,.52,.055,door);
    for(const y of [2.62,3.16])box(frame,center,y,south-.09,width,.045,.13,door);
    for (const x of [start+.02,end-.02]) box(frame,x,1.64,south-.09,.038,3.02,.12,door);
    box(cream,hinge,.68,south-.63,.055,1.07,1.02,door);
    box(glass,hinge,1.83,south-.63,.04,1.18,1.02,door);
    for(const z of [south-.12,south-1.14])box(frame,hinge,1.42,z,.066,2.54,.048,door);
    for(const y of [1.19,2.42])box(frame,hinge,y,south-.63,.061,.040,1.02,door);
  }
  box(cream, xCenter, 1.73, north+.08, east-west, 3.14, .16);
  box(tile, west+.08, 1.73, (north+south)/2, .16, 3.14, depth);
  box(cream, east-.08, 1.73, (north+south)/2, .16, 3.14, depth);
  for (const z of [5.25,7.25]) {
    box(board,west+.18,1.86,z,.052,1.15,1.78);
    box(frame,west+.21,1.28,z,.075,.048,1.84);
  }
  for (const [index,item] of cabinets.entries()) {
    const { x, z, width, depth } = item;
    box(storage, x, .68, z, width, 1.07, depth);
    box(counter, x, 1.24, z, width+.04, .06, depth+.04);
    if (index===1) {
      box(cream,x,1.85,z,width,1.19,depth*.88);
      for (let i=0;i<5;i++) {
        const span=width/5, nx=x-width/2+(i+.5)*span;
        box(storage,nx,1.85,z+depth*.47,span-.075,1.10,.07);
        box(glass,nx,1.97,z+depth*.54,span-.13,.81,.04);
        box(frame,nx,1.26,z+depth*.56,span,.035,.04);
      }
    } else {
      for (let i=0;i<Math.round(depth/.52);i++){
        box(frame,x+(index===0?-1:1)*(width/2+.015),.80,z-depth/2+.26+i*.52,.036,.040,.17);
      }
    }
  }
  const partition = finish(0x98aa68);
  deskRows.forEach(({x,z,width,depth},index)=>{
    box(counter, x, .90, z, width, .09, depth);
    for (const dx of [-width/2+.08,width/2-.08]) {
      for (const dz of [-depth/2+.08,depth/2-.08]) box(storage, x+dx, .51, z+dz, .08, .72, .08);
    }
    if(index>=2)box(partition,x,1.09,z-.37,width*.84,.34,.047);
    for(const dx of [-width*.25,width*.24]){
      const facing=index<2?-1:1;
      const screenZ=z-facing*.18;
      box(dark,x+dx,1.18,screenZ,.52,.32,.065);
      box(screen,x+dx,1.18,screenZ+facing*.042,.48,.27,.020);
      box(dark,x+dx,.99,screenZ,.14,.14,.12);
      const seatZ=z+facing*(depth/2+.32);
      box(dark,x+dx,.57,seatZ,.42,.075,.42);
      box(dark,x+dx,.81,seatZ+facing*.18,.42,.44,.07);
      box(storage,x+dx,.35,seatZ,.08,.33,.08);
    }
  });
  const {x,z,width,depth:copierDepth}=copier;
  box(frame,x,.67,z,width,1.04,copierDepth);
  box(cream,x,1.23,z,width+.06,.11,copierDepth+.035);
  box(dark,x,1.10,z+.025,width*.71,.10,copierDepth+.02);

  return facade;
}
