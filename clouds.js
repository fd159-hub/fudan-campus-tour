import * as THREE from 'three';

const { smoothstep } = THREE.MathUtils;
const layout = [
  [-158, 4, 81, 49], [30, -72, 95, 63], [162, 101, 135, 69],
  [-51, 91, 95, 58], [-260, -91, 121, 62], [298, -87, 170, 68],
  [-315, 171, 139, 84], [92, -225, 145, 71], [-30, 219, 170, 83],
  [245, 222, 145, 84], [335, -220, 140, 78], [-212, -230, 164, 96]
];

function cloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // Overlapping soft lobes with darker edges give the layer depth from above.
  const puffs = [
    [57, 139, 41], [74, 105, 51], [115, 85, 53], [149, 107, 64],
    [191, 118, 50], [164, 150, 53], [107, 146, 54], [129, 181, 43], [203, 149, 37]
  ];
  for (const [x, y, r] of puffs) {
    const glow = ctx.createRadialGradient(x - r * .17, y - r * .24, r * .1, x, y, r);
    glow.addColorStop(0, 'rgba(250, 253, 255, .94)');
    glow.addColorStop(.48, 'rgba(231, 239, 246, .76)');
    glow.addColorStop(.75, 'rgba(214, 226, 237, .23)');
    glow.addColorStop(1, 'rgba(210, 221, 232, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCloudLayer(scene) {
  const layer = new THREE.Group();
  layer.name = 'campus-clouds';
  layer.visible = false;
  scene.add(layer);
  const geometry = new THREE.PlaneGeometry(1, 1);
  const texture = cloudTexture();
  const tint = new THREE.Color();
  const night = new THREE.Color(0x617287);
  const daytime = new THREE.Color(0xffffff);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let cover = 0;
  const patches = layout.map(([x, z, width, depth], index) => {
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
    const patch = new THREE.Mesh(geometry, material);
    patch.name = 'cloud-' + (index + 1);
    patch.rotation.set(-Math.PI / 2, 0, index * .71);
    patch.position.set(x, 38 + index % 4 * 4, z);
    patch.scale.set(width, depth, 1);
    layer.add(patch);
    return patch;
  });

  function set(cloudCover, daylight, enabled) {
    // Keep a few decorative clouds even when the weather service reports clear sky.
    cover = enabled ? .22 + .78 * cloudCover : 0;
    tint.copy(night).lerp(daytime, daylight);
    for (const patch of patches) patch.material.color.copy(tint);
  }

  function update(aerial, now) {
    layer.visible = aerial && cover > 0;
    if (!layer.visible) return;
    const time = reducedMotion.matches ? 0 : now / 1000;
    patches.forEach((patch, index) => {
      const [startX, startZ] = layout[index];
      const nearCampus = index === 0;
      const x = nearCampus ? -22 + 76 * Math.sin(time / 31 - 1.1)
        : THREE.MathUtils.euclideanModulo(startX + time * 4 + 420, 840) - 420;
      const z = nearCampus ? 10 + 46 * Math.cos(time / 31 - 1.1)
        : THREE.MathUtils.euclideanModulo(startZ - time * 1.45 + 265, 530) - 265;
      const edge = Math.min(1 - smoothstep(Math.abs(x), 335, 420), 1 - smoothstep(Math.abs(z), 204, 265));
      const amount = smoothstep(cover, index / patches.length * .83, index / patches.length * .83 + .16);
      patch.visible = amount > 0 && edge > 0;
      patch.position.x = x;
      patch.position.z = z;
      patch.material.opacity = (.28 + cover * .52) * amount * edge;
    });
  }

  return { set, update };
}
