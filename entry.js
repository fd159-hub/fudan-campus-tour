import * as THREE from 'three';

// Layout uses the same campus coordinates as the gate and roundabout.
const booth = {x:-24.1,z:42.35,width:6.3,depth:4.9};
export const guardView = {x:-22.7,z:38.17,yaw:2.96,pitch:.015};
export const entranceView = {x:-12.321,z:20.8,yaw:0,pitch:.14};
export const gateDetailView = {x:-28.5,z:48.05,yaw:-1.05,pitch:.43};
const palette=[0xad3930,0xc69332,0x354d88,0x356e4b];
export const seats=[];
for(let i=0;i<8;i++){
  const angle=(i-3.5)*.296;
  seats.push({x:-12.321+9.24*Math.sin(angle),z:25.5+9.24*Math.cos(angle),yaw:angle,width:1.46,depth:.46,color:palette[i%4],type:'bench'});
}
for(let i=0;i<6;i++){
  seats.push({x:-22.3-i*.59,z:39.47,yaw:0,width:.39,depth:.36,color:[0xa49878,0x688a75,0x957566,0x7c8c99][i%4],type:'chair'});
}
for(const x of [-25.65,-23.65,-21.65]){
  seats.push({x,z:47.18,yaw:Math.PI,width:1.54,depth:.4,color:0x5d99bc,type:'bench'});
}
export const entryObstacles=[booth,{x:-23.48,z:45.70,width:6.22,depth:.33}];
const boxGeo=new THREE.BoxGeometry();
const finishes=new Map();
function finish(color){
  if(!finishes.has(color)) finishes.set(color,new THREE.MeshStandardMaterial({color,roughness:.86}));
  return finishes.get(color);
}
function box(parent,x,y,z,w,h,d,color){
  const obj=new THREE.Mesh(boxGeo,typeof color==='number'?finish(color):color);
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.receiveShadow=true;parent.add(obj);return obj;
}
function texture(file){
  const map=new THREE.TextureLoader().load(new URL('./assets/reconstruction/'+file,import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}
export function seatContains(s,x,z,r){
  const dx=x-s.x,dz=z-s.z,c=Math.cos(s.yaw),t=Math.sin(s.yaw);
  const across=Math.max(0,Math.abs(dx*c-dz*t)-s.width/2);
  const along=Math.max(0,Math.abs(dx*t+dz*c)-s.depth/2);
  return across*across+along*along<r*r;
}
function buildSeat(parent,s){
  const g=new THREE.Group();g.name='seat-'+s.type;g.position.set(s.x,0,s.z);g.rotation.y=s.yaw;parent.add(g);
  for(let i=0;i<3;i++)box(g,0,.405,(i-1)*s.depth/3,s.width,.085,s.depth/3-.008,s.color);
  for(const side of [-1,1]){
    const x=side*(s.width/2-.085);
    if(s.type==='bench'){
      box(g,x,.205,0,.13,.32,.29,s.color);
      box(g,x,.045,0,.21,.085,.45,s.color);
    }else{
      box(g,x,.19,-.13,.045,.38,.045,s.color);
      box(g,x,.38,.14,.045,.76,.045,s.color);
    }
  }
  if(s.type==='chair')box(g,0,.71,.14,s.width,.095,.045,s.color);
}
function buildGuard(parent){
  const g=new THREE.Group();g.name='guard-pavilion';g.position.set(booth.x,0,booth.z);parent.add(g);
  const siding=texture('guard-wall.jpg');siding.wrapS=siding.wrapT=THREE.RepeatWrapping;siding.repeat.set(5,2);
  box(g,0,1.46,0,booth.width,2.92,booth.depth,new THREE.MeshStandardMaterial({map:siding}));
  box(g,0,3.04,0,7.9,.26,7.15,0x91897d);
  box(g,-.35,3.35,.1,5.85,.45,4.2,0xbdab91);
  box(g,-.35,3.62,.1,6.55,.13,4.75,0xdbd1bc);
  const metal=0xa5a396, glass=0x4c514b;
  // East-facing service counter, north-facing side windows and row of chairs.
  box(g,3.17,1.67,.39,.07,1.45,2.8,glass);
  for(let i=0;i<=12;i++)box(g,3.23,1.67,-1.01+i*2.8/12,.04,1.47,.025,metal);
  for(const y of [1.02,1.75,2.36])box(g,3.23,y,.39,.05,.045,2.85,metal);
  box(g,3.2,1.02,-1.76,.06,2.04,.89,0x4e4c45);
  for(const y of [.12,.48,.86])box(g,3.43,y,.55,.46,.06,2.09,metal);
  for(const z of [-.46,.55,1.56])box(g,3.43,.48,z,.46,.91,.035,metal);
  for(const x of [-1.75,.4]){
    box(g,x,1.62,-2.48,1.12,1.23,.05,glass);
    for(let i=0;i<7;i++)box(g,x-.52+i*.174,1.62,-2.52,.026,1.24,.032,metal);
    box(g,x,1.85,-2.52,1.13,.048,.035,metal);
  }
  box(g,-2.54,1,-2.49,.84,2,.04,0xd2c4a3);
}
function buildDancers(parent){
  // Trace the face-on figure in IMG_3050. Both sides and the raised knee have depth.
  const outline=[[235,133],[243,137],[250,148],[258,174],[265,178],[268,171],[278,170],[282,176],[279,184],[274,187],[284,189],[308,193],[314,197],[312,200],[306,197],[281,196],[271,195],[266,207],[272,210],[292,213],[296,219],[292,225],[268,247],[264,252],[258,253],[258,282],[255,291],[250,290],[250,253],[247,231],[239,227],[239,219],[244,209],[250,201],[250,181],[245,160],[239,144],[234,139]];
  const path=points=>points.map(([x,y])=>new THREE.Vector2((x-228)/92,(296-y)/169));
  const shape=new THREE.Shape(path(outline));
  shape.holes.push(new THREE.Path(path([[257,231],[278,222],[282,222],[263,241],[258,245]])));
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:false});
  const uv=geo.attributes.uv,pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i),pos.getY(i));
  const art=texture('gate-dancer.jpg'), face=new THREE.MeshStandardMaterial({map:art,emissiveMap:art,emissive:0xffead3,emissiveIntensity:0});
  const figures=new THREE.Group();figures.name='gate-dancer-lights';figures.userData.face=face;parent.add(figures);
  const foliage=texture('gate-foliage.jpg');foliage.wrapS=foliage.wrapT=THREE.RepeatWrapping;foliage.repeat.set(7,3);
  box(figures,-23.48,1.04,45.70,6.19,1.67,.10,new THREE.MeshStandardMaterial({map:foliage}));
  box(figures,-23.48,.22,45.70,6.22,.44,.33,0xb1ab98);
  // IMG_3027 shows all five figures together, with a gap at the left end of the hedge.
  for(const center of [-25.32,-24.17,-23.02,-21.98,-21.06]){
    const dancer=new THREE.Mesh(geo,[face,finish(0x9b8275)]);
    dancer.name='gate-dancer';dancer.position.set(center-.43,.42,45.78);dancer.scale.set(.86,1.74,1);figures.add(dancer);
  }
}
export function buildEntryDetails(parent){
  buildGuard(parent);buildDancers(parent);seats.forEach(s=>buildSeat(parent,s));
}
