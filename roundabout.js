import * as THREE from 'three';

const center = { x: -12.321, z: 25.5 };
export const roundaboutView = { x: center.x, z: 36.1, yaw: 0, pitch: -.035 };
export function roundaboutBlocked(x, z, radius) {
  return Math.hypot(x - center.x, z - center.z) < 3.15 + radius;
}

function buildSeatedFigure(parent) {
  // Front-facing surfaces sample the corresponding detail in the gate-side photograph.
  // The chair, arms, bent legs and profile retain their volume from other viewpoints.
  const photo = new THREE.TextureLoader().load(new URL('./assets/reconstruction/roundabout-bronze.jpg',import.meta.url).href);
  photo.colorSpace = THREE.SRGBColorSpace;
  const brass = new THREE.MeshStandardMaterial({color:0xb39746,metalness:.34,roughness:.56});
  const patina = new THREE.MeshStandardMaterial({map:photo,roughness:.72});
  const figure = new THREE.Group();
  figure.name = 'roundabout-seated-bronze';
  figure.position.set(0,1.64,1.10);
  figure.scale.setScalar(.0095);
  parent.add(figure);
  function piece(geometry,x,y,z,w,h,d,tilt=0) {
    geometry.scale(w,h,d);
    geometry.rotateX(tilt);
    geometry.translate(x,y,z);
    geometry = geometry.toNonIndexed();
    geometry.clearGroups();
    const pos=geometry.attributes.position, normal=geometry.attributes.normal, uv=geometry.attributes.uv;
    let start=0, current=-1;
    for(let i=0;i<pos.count;i+=3){
      const front=(normal.getZ(i)+normal.getZ(i+1)+normal.getZ(i+2))/3>.53 ? 1 : 0;
      if(front!==current){
        if(i>start) geometry.addGroup(start,i-start,current);
        start=i;current=front;
      }
      for(let j=i;j<i+3;j++) uv.setXY(j,(70+pos.getX(j))/140,pos.getY(j)/180);
    }
    geometry.addGroup(start,pos.count-start,current);
    const mesh=new THREE.Mesh(geometry,[brass,patina]);
    mesh.castShadow=true;
    figure.add(mesh);
  }
  const box=(...args)=>piece(new THREE.BoxGeometry(),...args);
  const oval=(...args)=>piece(new THREE.SphereGeometry(.5,16,12),...args);
  box(0,8,0,138,16,91);
  box(0,43,-6,111,65,62);
  box(0,88,-35,108,84,13);
  oval(0,104,-14,80,82,48,-.08);
  oval(-4,157,-10,28,37,30);
  oval(-4,156,3,8,12,9);
  for(const side of [-1,1]){
    box(side*55,67,0,16,57,68);
    oval(side*39,103,-9,24,47,28);
    oval(side*49,111,8,23,22,49);
    oval(side*54,110,28,17,17,18);
    oval(side*26,71,9,36,35,62);
    oval(side*30,43,32,23,63,26,-.09);
    oval(side*32,14,42,23,13,35);
  }
}

export function buildRoundabout(parent) {
  const group=new THREE.Group();
  group.name='sunshine-roundabout';
  group.position.set(center.x,0,center.z);
  parent.add(group);
  const mats=new Map();
  function part(geometry,color,x,y,z){
    if(!mats.has(color)) mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.91}));
    const mesh=new THREE.Mesh(geometry,mats.get(color));
    mesh.position.set(x,y,z); mesh.receiveShadow=true; group.add(mesh); return mesh;
  }
  function disk(r,h,y,color){return part(new THREE.CylinderGeometry(r,r,h,96),color,0,y,0);}
  function polar(radius,angle){ return new THREE.Vector2(radius*Math.sin(angle),radius*Math.cos(angle)); }
  function paving(points,y,color){
    const tile=part(new THREE.ShapeGeometry(new THREE.Shape(points)),color,0,y,0);
    tile.rotation.x=-Math.PI/2;
  }
  disk(10.1,.06,-.02,0xa06652);
  disk(9.65,.055,.018,0xb8c9c5);
  const tau=Math.PI*2;
  const colors=[0xae4040,0x6d795c,0x879fba,0x70647f,0x554f68,0x99424a];
  for(let i=0;i<30;i++){
    const a=i*tau/30, half=tau/60;
    const edge=[[3.06,1],[5.35,1],[5.35,.68],[8.1,.68],[8.1,.43],[9.55,.43]];
    paving([...edge.map(([r,k])=>polar(r,a-k*half)),...edge.slice().reverse().map(([r,k])=>polar(r,a+k*half))],.05,colors[i%colors.length]);
  }
  disk(3.15,.32,.16,0xd7d2be);
  disk(2.96,.075,.30,0x76644c);
  for(let i=0;i<8;i++){
    const cap=part(new THREE.RingGeometry(2.92,3.18,10,1,i*tau/8,.35),0x735247,0,.332,0);
    cap.rotation.x=-Math.PI/2;
  }
  function plinth(w,h,d,y,color){return part(new THREE.BoxGeometry(w,h,d),color,0,y,1.1);}
  plinth(1.56,.16,1.36,.42,0xa69a85);
  plinth(1.32,1.03,1.17,1.01,0xaea89a);
  plinth(1.55,.14,1.36,1.57,0xc2b29f);
  part(new THREE.BoxGeometry(.72,.56,.027),0x897344,0,1.03,1.70);
  buildSeatedFigure(group);
  const foliage=[0xeae9ca,0xcfdbb4,0xffffff,0xdfe5bf];
  const foliageMaps=['conifer','shrub'].map(type=>{
    const texture=new THREE.TextureLoader().load(new URL('./assets/reconstruction/roundabout-'+type+'.jpg',import.meta.url).href);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.MirroredRepeatWrapping;
    texture.repeat.set(3,2);
    return texture;
  });
  const leafMaterials=foliageMaps.map(map=>foliage.map(color=>new THREE.MeshStandardMaterial({map,color,roughness:1})));
  const crown=new THREE.IcosahedronGeometry(1,1);
  function leaves(x,y,z,w,h,d,tone,type=0){
    const mesh=new THREE.Mesh(crown,leafMaterials[type][tone]);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;group.add(mesh);
  }
  for(const [i,[x,z,h,lean]] of [[-1.65,-.65,5.4,-.32],[.26,-1.7,5.9,.3],[1.67,-.5,4.8,.46],[-1.05,.4,4.9,-.48]].entries()){
    const stem=part(new THREE.CylinderGeometry(.09,.16,h*.69,9),0x77664f,x+lean*.5,h*.345,z);
    stem.rotation.z=-Math.atan2(lean,h*.69);
    for(let j=0;j<7;j++){
      const t=j/6,angle=j*2.4+i;
      leaves(x+lean+Math.cos(angle)*.47*(1-t),h*(.54+.40*t),z+Math.sin(angle)*.45*(1-t),
        .95-.67*t,.94-.48*t,.85-.56*t,(i+j)%4);
    }
  }
  for(let i=0;i<18;i++){
    const a=i*tau/18, x=Math.sin(a)*2.35,z=Math.cos(a)*2.35;
    const h=.36+.27*(1+Math.sin(i*1.7));
    leaves(x,.34+h*.67,z,.59,h,.56,i%4,1);
  }
  return group;
}
