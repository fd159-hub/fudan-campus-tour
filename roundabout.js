import * as THREE from 'three';

export const roundaboutView = { x: -12.321, z: 34.2, yaw: 0, pitch: -.08 };
export function roundaboutBlocked(x, z, radius) {
  return Math.hypot(x + 12.321, z - 25.5) < 3.15 + radius;
}
export function buildRoundabout(parent) {
  const group = new THREE.Group();
  group.name = 'sunshine-roundabout';
  group.position.set(-12.321, 0, 25.5);
  parent.add(group);
  const material = color => new THREE.MeshStandardMaterial({color,roughness:.92});
  const cream=material(0xd4c7b0),soil=material(0x766248),trunk=material(0x776049);
  const foliage=[material(0x435b29),material(0x566e34),material(0x647f3d)];
  function cylinder(radius,height,y,mat){
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,64),mat);
    mesh.position.y=y;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  cylinder(10.1,.06,-.02,material(0xa06452));
  cylinder(9.65,.055,.018,material(0xb7cec0));
  const colors=[0xb94035,0x42614e,0x789ab3,0x51526f,0x96504c];
  for(let i=0;i<30;i++){
    const angle=i*Math.PI*2/30;
    const points=[[ -.22,3.45],[-.22,7.55],[-.36,7.55],[-.36,9.5],[.36,9.5],[.36,7.55],[.22,7.55],[.22,3.45]];
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,z)));
    const ray=new THREE.Mesh(new THREE.ShapeGeometry(shape),material(colors[i%colors.length]));
    ray.rotation.set(-Math.PI/2,0,angle);ray.position.y=.052;group.add(ray);
  }
  cylinder(3.15,.30,.15,cream);
  cylinder(2.98,.08,.31,soil);
  const stone=new THREE.Mesh(new THREE.BoxGeometry(.90,1.35,.75),material(0x969586));
  stone.position.set(0,1.02,.52);group.add(stone);
  const gold=material(0xbca15a);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.19,.24,.76,12),gold);
  body.position.set(0,2.04,.52);group.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),gold);
  head.position.set(0,2.58,.52);group.add(head);
  for(const x of [-.13,.13]){
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.44,8),gold);
    leg.position.set(x,1.54,.52);group.add(leg);
  }
  for(const [index,[x,z,height]] of [[-1.65,-.5,5.6],[.8,-1.35,6.2],[1.9,.1,5.1],[-.7,1.65,4.7]].entries()){
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.12,.20,height*.57,10),trunk);
    stem.position.set(x,height*.285,z);group.add(stem);
    for(let j=0;j<5;j++){
      const tree=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),foliage[(index+j)%3]);
      tree.scale.set(.82+j%2*.15,1.35,.80);
      tree.position.set(x+Math.sin(j*2.4)*.45, height-1.4+j%3*.40,z+Math.cos(j*2.4)*.4);
      tree.castShadow=true;group.add(tree);
    }
  }
  for(let i=0;i<22;i++){
    const angle=i*Math.PI*2/22;
    const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.43,1),foliage[i%3]);
    bush.position.set(Math.sin(angle)*2.55,.65,Math.cos(angle)*2.55);bush.scale.y=.7;group.add(bush);
  }
  return group;
}
