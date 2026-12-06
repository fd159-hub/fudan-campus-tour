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

const placeKinds = {
  shop: ['🛒', '便利商店'],
  park: ['🌳', '公園'],
  community: ['親', '親子與活動場所'],
  parking: ['P', '停車場'],
  medical: ['＋', '醫療院所'],
  school: ['校', '學校與幼兒園'],
  bus: ['🚌', '公車站'],
  bicycle: ['🚲', '公共自行車'],
  market: ['市', '公共市場'],
  landmark: ['廟', '宗教地標']
};

// Clip in homogeneous coordinates before dividing by W. This also works
// when a road crosses the screen or lies partly behind the camera.
function visibleSegment(a, b, width, height) {
  let from = 0, to = 1;
  const planes = [
    [.92 * a.w + a.x, .92 * b.w + b.x], [.92 * a.w - a.x, .92 * b.w - b.x],
    [.89 * a.w + a.y, .89 * b.w + b.y], [.89 * a.w - a.y, .89 * b.w - b.y],
    [a.w + a.z, b.w + b.z], [a.w - a.z, b.w - b.z]
  ];
  for (const [left, right] of planes) {
    if (left < 0 && right < 0) return null;
    if (left < 0) from = Math.max(from, left / (left - right));
    if (right < 0) to = Math.min(to, left / (left - right));
    if (from >= to) return null;
  }
  const point = t => {
    const w = THREE.MathUtils.lerp(a.w, b.w, t);
    return [
      (THREE.MathUtils.lerp(a.x, b.x, t) / w * .5 + .5) * width,
      (-THREE.MathUtils.lerp(a.y, b.y, t) / w * .5 + .5) * height
    ];
  };
  return [point(from), point(to)];
}

const overlaps = (a, b) => Math.abs(a.x - b.x) < a.halfWidth + b.halfWidth
  && Math.abs(a.y - b.y) < a.halfHeight + b.halfHeight;

export function createNeighborhoodRoadLabels(roads) {
  const layer = document.querySelector('#neighborhood-roads');
  const matrix = new THREE.Matrix4();
  const a = new THREE.Vector4(), b = new THREE.Vector4();
  let lastView = '';
  const entries = roads.map(road => {
    const label = document.createElement('span');
    label.className = 'road-name';
    label.textContent = road.name;
    label.hidden = true;
    layer.append(label);
    return { road, label };
  });
  return (camera, width, height, visible, closeView, markers = [], vicinity) => {
    layer.hidden = !visible;
    if (!visible) {
      lastView = '';
      return;
    }
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const view = matrix.elements.map(value => value.toFixed(5)).join(',') + ':' + width + ':' + height
      + ':' + markers.map(mark => Math.round(mark.x) + ',' + Math.round(mark.y)).join(';');
    if (view === lastView) return;
    lastView = view;
    const occupied = [...markers];
    const compact = width < 580;
    const limit = compact ? 6 : 12;
    let shown = 0;
    for (const { road, label } of entries) {
      let best = null, score = Infinity;
      let visibleLength = 0;
      if ((closeView || road.major) && shown < limit) {
        const halfWidth = (road.name.length * (compact ? 9 : 11) + 12) / 2;
        for (const path of road.paths) {
          for (let i = 1; i < path.length; i++) {
            let [x1, z1] = path[i - 1], [x2, z2] = path[i];
            if(vicinity){
              const dx=x2-x1,dz=z2-z1,px=x1-vicinity.x,pz=z1-vicinity.z;
              const a2=dx*dx+dz*dz,b2=2*(px*dx+pz*dz),c2=px*px+pz*pz-vicinity.radius**2;
              if(a2<.00001){if(c2>0)continue;}
              else{const disc=b2*b2-4*a2*c2;if(disc<0)continue;
                const low=Math.max(0,(-b2-Math.sqrt(disc))/(2*a2)),high=Math.min(1,(-b2+Math.sqrt(disc))/(2*a2));
                if(low>high)continue;
                x2=x1+dx*high;z2=z1+dz*high;x1+=dx*low;z1+=dz*low;
              }
            }
            a.set(x1, 1, z1, 1).applyMatrix4(matrix);
            b.set(x2, 1, z2, 1).applyMatrix4(matrix);
            const segment = visibleSegment(a, b, width, height);
            if (!segment) continue;
            const [[sx, sy], [ex, ey]] = segment;
            const length = Math.hypot(ex - sx, ey - sy);
            visibleLength += length;
            if (length < 4) continue;
            for (const t of [.25, .5, .75]) {
              const point = { x: THREE.MathUtils.lerp(sx, ex, t), y: THREE.MathUtils.lerp(sy, ey, t),
                halfWidth, halfHeight: 11 };
              if (point.x < halfWidth || point.x > width - halfWidth || occupied.some(box => overlaps(point, box))) continue;
              const candidate = Math.hypot(point.x - width / 2, point.y - height / 2) - Math.min(length, 180) * .12;
              if (candidate < score) { best = point; score = candidate; }
            }
          }
        }
      }
      label.hidden = !best || visibleLength < (road.major ? 22 : 36);
      if (!label.hidden) {
        label.style.left = best.x + 'px';
        label.style.top = best.y + 'px';
        occupied.push(best);
        shown++;
      }
    }
  };
}

export function createNeighborhoodPlaces(places) {
  const layer = document.querySelector('#neighborhood-places');
  const list = document.querySelector('#neighborhood-places-list');
  const listItems = list.querySelector('ul');
  const detail = document.querySelector('#place-detail');
  const legend = document.querySelector('#place-legend');
  const total = document.querySelector('#place-total');
  const closeButton = document.querySelector('#place-close');
  const temp = new THREE.Vector3();
  let active = null;
  let previousFocus = null;
  let filter = 'all';

  function logoFor(place){
    if(place.category==='school'){
      if(place.name==='復旦國小')return './school-logo.png';
      if(place.name==='平興國中')return './assets/place-logos/pinghsing.png';
      if(place.name==='育達高中')return './assets/place-logos/yuda.jpg';
    }
    if(place.category==='shop'){
      if(/^7-Eleven/i.test(place.name))return './assets/place-logos/seven-eleven.png';
      if(/^全家/.test(place.name))return './assets/place-logos/familymart.png';
    }
    return null;
  }
  function symbol(place) {
    const icon = document.createElement('span');
    icon.className = 'place-icon';
    icon.dataset.kind = place.category;
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = placeKinds[place.category][0];
    const logo=logoFor(place);
    if(logo){
      const img=document.createElement('img');img.src=logo;img.alt='';img.width=28;img.height=28;
      img.onerror=()=>{icon.classList.remove('has-logo');icon.textContent=placeKinds[place.category][0];};
      icon.replaceChildren(img);icon.classList.add('has-logo');
      if(place.name==='育達高中'||/^7-Eleven/i.test(place.name))icon.classList.add('wide-logo');
    }
    return icon;
  }

  function close(restoreFocus = false) {
    active?.button.setAttribute('aria-pressed', 'false');
    active = null;
    detail.hidden = true;
    if (restoreFocus && previousFocus?.offsetWidth) previousFocus.focus({ preventScroll: true });
    previousFocus = null;
  }

  function open(entry, trigger) {
    close();
    active = entry;
    previousFocus = trigger;
    const { place, button } = entry;
    button.setAttribute('aria-pressed', 'true');
    detail.querySelector('#place-name').textContent = place.name;
    detail.querySelector('#place-distance').textContent = place.distance === 0 ? '校園導覽起點'
      : placeKinds[place.category][1] + ' · 距校界直線約 ' + place.distance + ' 公尺';
    const address = detail.querySelector('#place-address');
    address.textContent = place.address || '';
    address.hidden = !place.address;
    const source = detail.querySelector('#place-source');
    source.href = place.source || place.osm;
    source.textContent = place.source ? '查閱官方資訊' : 'OpenStreetMap 圖資';
    detail.hidden = false;
    closeButton.focus({ preventScroll: true });
  }

  const entries = places.map(place => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'place-marker';
    button.title = place.name;
    button.setAttribute('aria-label', place.name + '，' + placeKinds[place.category][1]);
    button.setAttribute('aria-pressed', 'false');
    button.append(symbol(place));
    if(place.name==='育達高中'||/^7-Eleven/i.test(place.name))button.classList.add('wide-place');
    if (place.distance === 0) {
      button.classList.add('campus-place');
      const label = document.createElement('span');
      label.textContent = place.name;
      button.append(label);
    }
    layer.append(button);

    const item = document.createElement('li');
    const listButton = document.createElement('button');
    const name = document.createElement('span');
    listButton.type = 'button';
    listButton.className = 'place-list-button';
    name.textContent = place.name;
    listButton.append(symbol(place), name);
    item.append(listButton);
    listItems.append(item);

    const entry = { place, button, item };
    button.onclick = () => open(entry, button);
    listButton.onclick = () => {
      open(entry, listButton);
      if (innerWidth <= 620) detail.closest('.viewport').scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    return entry;
  });
  const markerPriority = { school: 0, community: 1, park: 1, market: 2, landmark: 2,
    medical: 3, shop: 4, parking: 5, bicycle: 6, bus: 7 };
  const markerOrder = [...entries].sort((a, b) => markerPriority[a.place.category] - markerPriority[b.place.category]);

  const matches = place => filter === 'all' || filter === place.category;
  function setFilter(category) {
    filter = category;
    for (const button of legend.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    }
    let count = 0;
    for (const entry of entries) {
      const shown = matches(entry.place);
      entry.item.hidden = !shown;
      if (shown) count++;
    }
    if (active && !matches(active.place)) close();
    total.textContent = '符合 ' + count + ' 處地標';
  }
  for (const category of ['all', ...new Set(places.map(place => place.category))]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.filter = category;
    if (category === 'all') button.textContent = '全部';
    else button.append(symbol({ category }), placeKinds[category][1]);
    button.onclick = () => setFilter(category);
    legend.append(button);
  }
  setFilter('all');
  closeButton.onclick = () => close(true);
  detail.onkeydown = event => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close(true);
    }
  };

  return {
    update(camera, width, height, visible, vicinity) {
      layer.hidden = list.hidden = !visible;
      if (!visible) {
        if (active) close();
        return [];
      }
      const nearby=place=>!vicinity||Math.hypot(place.position[0]-vicinity.x,place.position[1]-vicinity.z)<=vicinity.radius;
      let count=0;
      for(const entry of entries){entry.item.hidden=!matches(entry.place)||!nearby(entry.place);if(!entry.item.hidden)count++;}
      total.textContent='目前視野附近 '+count+' 處地標';
      if(active&&!nearby(active.place))close();
      const occupied = [];
      const ordered = active ? [active, ...markerOrder.filter(item => item !== active)] : markerOrder;
      for (const { place, button } of ordered) {
        temp.set(place.position[0], 7, place.position[1]).project(camera);
        const radius = width < 580 ? 15 : 18;
        const box = { x: (temp.x * .5 + .5) * width, y: (-temp.y * .5 + .5) * height,
          halfWidth: place.distance === 0 ? 49 : (place.name==='育達高中'||/^7-Eleven/i.test(place.name))?40:radius, halfHeight: radius };
        const clipped = !matches(place) || !nearby(place) || temp.z < -1 || temp.z > 1 || Math.abs(temp.x) > .98
          || Math.abs(temp.y) > .98 || occupied.some(other => overlaps(box, other));
        button.hidden = clipped;
        if (!clipped) {
          button.style.left = box.x + 'px';
          button.style.top = box.y + 'px';
          occupied.push(box);
        }
      }
      return occupied;
    }
  };
}
