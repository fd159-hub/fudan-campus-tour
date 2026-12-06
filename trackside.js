import * as THREE from 'three';

export const elephantSlide = { x: -93.2, z: 34.4, stairStart: -1.67, tread: .254, rise: .195, steps: 9, platformStart: .616 };
const slide = elephantSlide;
const stage = { x: -54.8, z: 5.5 };
const slideGround = { x: -96, y: 29.8, width: 4.75, height: 12.3, fill: '#457250' };
const bleachers = Array.from({ length: 7 }, (_, i) => -37.6 + 10 * i);
const trees = [
  ...[-44, -35, -26, -17, -8, 2, 11, 21, 29.5, 42.6].map((z, i) => [-98, z, 8.5 + (i % 3) * .8]),
  ...[-93, -87, -81, -74, -67, -59].map((x, i) => [x, -56, 4.8 + i % 3]),
  [-95.7, 43.1, 5.7], [-86, 44.3, 6.4], [-77, 44.7, 6], [-69, 43.5, 6.7], [-54.9, -.2, 6.7]
];
const climbing = { x: -81.5, z: -52.3 };
const swing = { x: -82.7, z: 40.8 };
const domes = [[-64.8, -48.7, 1.03, 0x79aec7], [-61.3, -47.6, .74, 0x77a37e]];

export const elephantArea = {
  name: '象憶流轉童夢園', description: '位於操場西南彎道外側。彩繪大象兩側夾著北面的樓梯，南面是並排的雙道滑面。',
  x: slide.x, z: slide.z + 1, camera: [-77, 17, 43],
  walk: { x: slide.x, z: slide.z + slide.stairStart - 1.0, yaw: Math.PI, pitch: -.11 }, map: slideGround
};

export const tracksideObstacles = [
  ...bleachers.map(z => ({ x: -96.8, z, width: 2.55, depth: 8.75 })),
  ...trees.map(([x, z]) => ({ x, z, width: .5, depth: .5 })),
  { id: 'elephant-slide', x: slide.x, z: slide.z + .87, width: 2.55, depth: 8.65 },
  { x: stage.x - .2, z: stage.z, width: 5.2, depth: 8.4 },
  { x: stage.x + 1.35, z: stage.z - 4.54, width: 1.38, depth: .75 },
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

// Photo-derived UV surfaces: outdoor reference thumbnails only, no invented mural content.
const photoCache = new Map();
function photoFinish(file) {
  if (!photoCache.has(file)) {
    const map = new THREE.TextureLoader().load('./assets/reconstruction/' + file);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    photoCache.set(file, new THREE.MeshStandardMaterial({map,roughness:.92,side:THREE.DoubleSide}));
  }
  return photoCache.get(file);
}
function photoPanel(parent,name,file,rect,x,y,z,width,height){
  const geometry=new THREE.PlaneGeometry(width,height);
  const uv=geometry.attributes.uv;
  const [left,top,right,bottom]=rect;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(left+uv.getX(i)*(right-left))/693,1-(bottom-uv.getY(i)*(bottom-top))/520);
  const panel=new THREE.Mesh(geometry,photoFinish(file));panel.name=name;
  panel.rotation.y=-Math.PI/2;panel.position.set(x,y,z);parent.add(panel);return panel;
}

function buildElephant(parent) {
  const group = new THREE.Group();
  group.name = 'elephant-slide';
  group.position.set(slide.x, -.055, slide.z);
  parent.add(group);
  const stone = material(0xcac6b9), tread = material(0x747b6b), rail = material(0x8b9189);

  // The painted outer slabs are individually traced from the two photographed sides.
  // Dimensions remain estimates; stair/platform/chute coordinates are preserved for navigation.
  const sides=[
    {name:'west',x:-1.19,file:'elephant-west-reference.jpg',
     points:[[42,258],[57,228],[95,194],[134,166],[176,153],[218,150],[262,148],[309,155],[354,156],[392,144],[423,143],[450,152],[467,172],[474,205],[481,224],[475,239],[447,245],[429,261],[408,271],[401,322],[426,348],[438,381],[432,402],[402,414],[332,424],[323,348],[228,357],[167,377],[139,397],[128,449],[58,455],[56,397],[60,349],[49,314],[37,290]],
     coord:([px,py])=>[(px-35)/448*3.50-1.67,(455-py)/314*2.38]},
    {name:'east',x:1.02,file:'elephant-east-reference.jpg',
     points:[[278,232],[280,215],[298,205],[325,200],[365,202],[400,203],[430,199],[468,200],[506,205],[540,217],[560,238],[568,266],[563,288],[552,307],[553,389],[502,390],[475,383],[467,341],[396,339],[392,381],[340,381],[320,369],[306,347],[307,329],[326,312],[328,282],[311,279],[289,272],[271,272],[265,262],[275,250]],
     coord:([px,py])=>[(570-px)/305*3.50-1.67,(390-py)/191*2.38]}
  ];
  for(const side of sides){
    const points=side.points.map(p=>new THREE.Vector2(...side.coord(p)));
    const body=new THREE.Shape(points);
    const slab=new THREE.Mesh(new THREE.ExtrudeGeometry(body,{depth:.17,bevelEnabled:false}),stone);
    slab.name='elephant-'+side.name+'-sculpted-slab';slab.rotation.y=-Math.PI/2;slab.position.x=side.x+.17;
    slab.castShadow=true;slab.receiveShadow=true;group.add(slab);
    const geometry=new THREE.ShapeGeometry(body,24),positions=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      const z=positions.getX(i),y=positions.getY(i);
      const px=side.name==='east'?570-(z+1.67)/3.50*305:35+(z+1.67)/3.50*448;
      const py=side.name==='east'?390-y/2.38*191:455-y/2.38*314;
      uv.setXY(i,px/693,1-py/520);
    }
    const panel=new THREE.Mesh(geometry,photoFinish(side.file));panel.name='elephant-'+side.name+'-photo-surface';
    panel.rotation.y=-Math.PI/2;panel.position.x=side.name==='west'?side.x-.006:side.x+.176;
    panel.receiveShadow=true;group.add(panel);
    // Raised ears retain volume when viewed obliquely, rather than living only in the texture.
    const earPixels=side.name==='east'
      ?[[322,211],[346,208],[374,214],[398,229],[408,250],[404,276],[386,301],[364,313],[343,307],[328,291],[331,268]]
      :[[319,172],[350,168],[380,181],[402,203],[410,228],[402,255],[384,272],[341,273],[316,259],[305,236],[304,206]];
    const ear=new THREE.Shape(earPixels.map(p=>new THREE.Vector2(...side.coord(p))));
    const relief=new THREE.Mesh(new THREE.ExtrudeGeometry(ear,{depth:.055,bevelEnabled:false}),stone);
    relief.rotation.y=-Math.PI/2;relief.position.x=side.name==='west'?side.x-.006:side.x+.225;
    relief.name='elephant-'+side.name+'-ear-relief';group.add(relief);
    const earGeometry=new THREE.ShapeGeometry(ear),earPositions=earGeometry.attributes.position,earUV=earGeometry.attributes.uv;
    for(let i=0;i<earUV.count;i++){
      const z=earPositions.getX(i),y=earPositions.getY(i);
      const px=side.name==='east'?570-(z+1.67)/3.50*305:35+(z+1.67)/3.50*448;
      const py=side.name==='east'?390-y/2.38*191:455-y/2.38*314;
      earUV.setXY(i,px/693,1-py/520);
    }
    const earPaint=new THREE.Mesh(earGeometry,photoFinish(side.file));earPaint.rotation.y=-Math.PI/2;
    earPaint.position.x=side.name==='west'?side.x-.063:side.x+.227;group.add(earPaint);
  }

  for (let i = 0; i < 9; i++) {
    const height = (i + 1) * slide.rise;
    const z=slide.stairStart+slide.tread/2+i*slide.tread;
    box(group, tread, 0, height / 2, z, 1.99, height, .255).name='elephant-step-'+i;
    box(group, material(0x42483f), 0, height+.004, z-.105, 1.99, .009, .035);
  }
  box(group, stone, 0, 1.68, .84, 2.1, .19, .45).name='elephant-top-landing';
  // The stair cheeks coincide with the elephant slabs; no projecting rear ramp.
  for(const x of [-1.08,1.08]){
    box(group,rail,x,2.98,-.20,.05,.056,2.38);
    batchBoxes(group,rail,Array.from({length:11},(_,i)=>[x,2.59,-1.35+i*.22,.037,.79,.037]));
    const handrail=box(group,rail,x*.90,1.38,-.47,.035,1.9,.035);
    handrail.rotation.x=-.67;
  }

  const crossSection = [[-1,.16],[-.85,0],[-.10,0],[0,.125],[.10,0],[.85,0],[1,.16]];
  const steps = 32;
  const slidePoint = (part, lane) => {
    const t = part / steps;
    const [side, rise] = crossSection[lane];
    return [side * (1.10 + t * .09), .07 + 1.70 * (1 - t * t * (3 - 2 * t)) + rise, 1.05 + t * 4.13];
  };
  const track = new THREE.BufferGeometry();
  const faces = [], skirts = [[], []], skirtUvs=[[],[]];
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
      const corners=index===0?[[476,237],[680,340],[469,271],[680,365]]:[[270,277],[86,356],[270,290],[86,367]];
      const point=(t,bottom)=>{const [start,end]=bottom?corners.slice(2):corners.slice(0,2);return [(start[0]+t*(end[0]-start[0]))/693,1-(start[1]+t*(end[1]-start[1]))/520];};
      skirtUvs[index].push(...point(i/steps,false),...point((i+1)/steps,false),...point(i/steps,true),...point((i+1)/steps,false),...point((i+1)/steps,true),...point(i/steps,true));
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
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(skirtUvs[index],2));
    const finish=photoFinish(index===0?'elephant-west-reference.jpg':'elephant-east-reference.jpg');
    const side=new THREE.Mesh(geometry,finish);side.name='elephant-painted-chute-'+index;group.add(side);
  }
}

function buildStage(parent) {
  const group = new THREE.Group();group.name='track-honors-platform';
  group.position.set(stage.x,-.08,stage.z);parent.add(group);
  group.userData.reference='IMG_2937.JPG; IMG_2939.JPG; IMG_2967.JPG; IMG_2968.JPG';
  group.userData.status='Photo-aligned features; dimensions estimated';
  const cream=material(0xe3e0cd),stone=material(0xb9b6a6);
  function roundedSlab(name,front,back,halfWidth,radius,y,height,finish){
    // Coordinates in the horizontal X/Z plane; front corners curve into side returns.
    const shape=new THREE.Shape();
    shape.moveTo(front+radius,-halfWidth);shape.lineTo(back,-halfWidth);shape.lineTo(back,halfWidth);
    shape.lineTo(front+radius,halfWidth);shape.quadraticCurveTo(front,halfWidth,front,halfWidth-radius);
    shape.lineTo(front,-halfWidth+radius);shape.quadraticCurveTo(front,-halfWidth,front+radius,-halfWidth);
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:16});
    geometry.rotateX(Math.PI/2);
    const mesh=new THREE.Mesh(geometry,finish);mesh.name=name;mesh.position.y=y+height;
    mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);return mesh;
  }
  roundedSlab('honors-rounded-platform',-2.65,2.5,4.20,.43,0,.82,cream);
  roundedSlab('honors-rounded-canopy',-2.65,2.5,4.22,.63,3.67,.94,cream);
  // Open sides, full mural wall at the rear, two circular mosaic columns at the front.
  box(group,cream,2.30,2.25,0,.16,2.86,7.80).name='honors-mural-wall';
  const mosaic=canvasMaterial(128,256,(ctx,w,h)=>{
    ctx.fillStyle='#b9b593';ctx.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){
      ctx.fillStyle=['#51564c','#e1dfa9','#929466','#c9c786'][i%4];
      const x=(i*47+i*i*7)%w,y=(i*31+i*i*3)%h;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+i%4,y+1);ctx.lineTo(x+1,y+4+i%3);ctx.closePath();ctx.fill();
    }
  });
  for(const [index,z] of [-3.72,3.72].entries()){
    const column=new THREE.Mesh(new THREE.CylinderGeometry(.205,.205,2.85,28),mosaic);
    column.position.set(-1.97,2.245,z);column.name='honors-round-column-'+index;
    column.castShadow=true;group.add(column);
  }
  for(const z of [-2.8,2.8])box(group,cream,-.05,3.55,z,4.25,.24,.22).name='honors-canopy-beam';
  box(group,cream,1.2,3.55,0,.22,.24,7.45);
  // Photo 2937 has no people across these surfaces. Artwork is mapped from the photograph.
  photoPanel(group,'honors-actual-mural','honors-reference.jpg',[246,215,491,294],2.205,2.23,0,7.53,2.58);
  photoPanel(group,'honors-actual-sign','honors-reference.jpg',[308,143,446,175],-2.657,4.15,0,3.36,.78);
  photoPanel(group,'honors-painted-front','honors-reference.jpg',[222,305,544,341],-2.657,.43,0,7.54,.80);
  // Northern side access is visible in the oblique photos; three treads lead to the deck.
  for(let i=0;i<3;i++)box(group,stone,1.35,.135*(i+1),-4.78+i*.24,1.38,.27*(i+1),.26).name='honors-side-step-'+i;
  // Four small floodlights are visible above the canopy (fixture depth is estimated).
  for(const z of [-3.5,-2.35,2.3,3.5]){
    const lamp=box(group,material(0xe5e5db),-2.05,4.74,z,.22,.26,.32);lamp.rotation.z=-.18;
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
    const stageTree=i===trees.length-1;
    transform.position.set(x, h * .39, z);
    transform.scale.set(.24, h * .82, .24);
    transform.updateMatrix();
    bark.setMatrixAt(i, transform.matrix);
    if(stageTree){
      const foliage=material(0x315832);
      for(const [dx,dz,height,r] of [[0,0,6.8,.8],[-.6,-.2,5.6,.75],[.6,.1,6.1,.7],[-.9,.5,4.8,.8],[.7,-.6,4.7,.9]]){
        for(let tier=0;tier<8;tier++){
          const fraction=tier/7,spread=r*(1-fraction)*.68;
          for(let branch=0;branch<3;branch++){
            const angle=branch*Math.PI*2/3+tier*.73;
            const spire=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),foliage);
            spire.scale.set(.24+(1-fraction)*r*.62,.38+(1-fraction)*.32,.23+(1-fraction)*r*.60);
            spire.position.set(x+dx+Math.cos(angle)*spread,1.65+fraction*(height-1.65),z+dz+Math.sin(angle)*spread);
            spire.name='honors-conifer-foliage';spire.castShadow=true;parent.add(spire);
          }
        }
      }
    }else for (const [dx, dz, dy] of [[0,0,0],[-.65,.34,-.35],[.64,-.42,-.38],[.24,.6,-.62]]) {
      leafPositions.push([x + dx, h + dy, z + dz, i<10?1.05:h*.24, i<10?1.2:h*.27, i<10?1.03:h*.23]);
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
