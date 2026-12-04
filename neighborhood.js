import * as THREE from 'three';

const groundHeight = -.36;

function shapeFromRings(rings) {
  const vectors = ring => ring.map(([x, z]) => new THREE.Vector2(x, -z));
  const shape = new THREE.Shape(vectors(rings[0]));
  for (const hole of rings.slice(1)) {
    if (hole.length >= 3) shape.holes.push(new THREE.Path(vectors(hole)));
  }
  return shape;
}

function addSurfaces(parent, name, polygons, color, y) {
  const shapes = polygons.filter(rings => rings[0].length >= 3).map(shapeFromRings);
  if (!shapes.length) return;
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shapes), new THREE.MeshStandardMaterial({
    color, roughness: 1
  }));
  mesh.name = name;
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function addBuildings(parent, buildings) {
  const materials = [0xaeb7aa, 0xbfb0a0, 0xa0b4ad, 0xb4a5a4].map(color => (
    new THREE.MeshStandardMaterial({ color, roughness: .92 })
  ));
  const buckets = materials.map(() => ({ positions: [], normals: [] }));

  for (const [index, building] of buildings.entries()) {
    if (building.rings[0].length < 3) continue;
    const geometry = new THREE.ExtrudeGeometry(shapeFromRings(building.rings), {
      depth: building.height, bevelEnabled: false, curveSegments: 1
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, groundHeight, 0);
    const bucket = buckets[index % buckets.length];
    for (const value of geometry.getAttribute('position').array) bucket.positions.push(value);
    for (const value of geometry.getAttribute('normal').array) bucket.normals.push(value);
    geometry.dispose();
  }

  for (const [index, { positions, normals }] of buckets.entries()) {
    if (!positions.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const mesh = new THREE.Mesh(geometry, materials[index]);
    mesh.name = 'osm-buildings-' + (index + 1);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}

export function buildNeighborhood(scene, data) {
  const group = new THREE.Group();
  group.name = 'osm-neighborhood';
  addSurfaces(group, 'osm-ground', [data.terrain], 0xd4d6c9, groundHeight);
  addSurfaces(group, 'osm-green', data.green, 0xa0b489, groundHeight + .13);
  addSurfaces(group, 'osm-major-roads', data.roads.major, 0x687775, groundHeight + .15);
  addSurfaces(group, 'osm-local-roads', data.roads.local, 0x838e89, groundHeight + .15);
  addSurfaces(group, 'osm-paths', data.roads.path, 0xb4b9aa, groundHeight + .15);
  addBuildings(group, data.buildings);
  scene.add(group);
  return group;
}
