import * as THREE from 'three';

const skyDistance = 1800;
const toRadians = THREE.MathUtils.degToRad;
const { sin, cos } = Math;

// Low-precision geocentric lunar coordinates. Correct for the observer's
// displacement from Earth's center before placing the Moon in the local sky.
export function lunarPosition(date, latitude, longitude, sunDirection) {
  const days = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const anomaly = toRadians(134.963 + 13.064993 * days);
  const lon = toRadians(218.316 + 13.176396 * days + 6.289 * sin(anomaly));
  const lat = toRadians(5.128 * sin(toRadians(93.272 + 13.229350 * days)));
  const tilt = toRadians(23.4397);
  const equatorialX = cos(lat) * cos(lon);
  const equatorialY = cos(lat) * sin(lon) * cos(tilt) - sin(lat) * sin(tilt);
  const equatorialZ = cos(lat) * sin(lon) * sin(tilt) + sin(lat) * cos(tilt);
  const sidereal = toRadians((280.16 + 360.9856235 * days + longitude) % 360);
  const observerLat = toRadians(latitude);
  const meridian = equatorialX * cos(sidereal) + equatorialY * sin(sidereal);
  const east = -equatorialX * sin(sidereal) + equatorialY * cos(sidereal);
  const north = equatorialZ * cos(observerLat) - meridian * sin(observerLat);
  const up = equatorialZ * sin(observerLat) + meridian * cos(observerLat);
  const direction = new THREE.Vector3(east, up, -north);
  const distance = 385001 - 20905 * cos(anomaly);
  const sunDistance = 149598000;
  const elongationCos = THREE.MathUtils.clamp(direction.dot(sunDirection), -1, 1);
  const fraction = (1 + (distance - sunDistance * elongationCos)
    / Math.hypot(distance - sunDistance * elongationCos, sunDistance * Math.sqrt(1 - elongationCos ** 2))) / 2;
  direction.y -= 6371 / distance;
  return { direction: direction.normalize(), fraction };
}

function createBody(scene, name, angularWidth) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, depthWrite: false, toneMapped: false, fog: false });
  const sprite = new THREE.Sprite(material);
  sprite.name = name;
  sprite.visible = false;
  sprite.scale.setScalar(2 * skyDistance * Math.tan(toRadians(angularWidth / 2)));
  scene.add(sprite);
  return { sprite, texture, context: canvas.getContext('2d'), direction: new THREE.Vector3() };
}

function paintSun(context) {
  const glow = context.createRadialGradient(96, 96, 30, 96, 96, 94);
  glow.addColorStop(0, 'rgba(255, 227, 150, .85)');
  glow.addColorStop(.35, 'rgba(255, 206, 117, .36)');
  glow.addColorStop(1, 'rgba(255, 206, 117, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 192, 192);
  const disk = context.createRadialGradient(92, 90, 2, 96, 96, 36);
  disk.addColorStop(0, '#fffff4');
  disk.addColorStop(.78, '#fff6c8');
  disk.addColorStop(1, '#ffe3a0');
  context.fillStyle = disk;
  context.beginPath();
  context.arc(96, 96, 36, 0, Math.PI * 2);
  context.fill();
}

function paintMoon(context, fraction, daylight) {
  context.clearRect(0, 0, 192, 192);
  const radius = 77;
  // Follow the illuminated limb and return along the projected terminator.
  context.beginPath();
  context.ellipse(96, 96, radius, radius, 0, -Math.PI / 2, Math.PI / 2);
  for (let step = 48; step >= 0; step--) {
    const angle = Math.PI * (step / 48 - .5);
    context.lineTo(96 + (1 - 2 * fraction) * radius * cos(angle), 96 + radius * sin(angle));
  }
  context.closePath();
  context.save();
  context.clip();
  const disk = context.createRadialGradient(99, 85, 8, 96, 96, radius);
  disk.addColorStop(0, '#f3f5f1');
  disk.addColorStop(1, '#c9d3d8');
  context.fillStyle = disk;
  context.fillRect(0, 0, 192, 192);
  context.globalAlpha = .24 - .10 * daylight;
  for (const [x, y, rx, ry] of [[65, 64, 24, 14], [109, 70, 17, 20], [113, 97, 16, 10], [81, 116, 24, 17], [133, 124, 13, 11], [114, 143, 12, 9]]) {
    context.fillStyle = '#798b96';
    context.beginPath();
    context.ellipse(x, y, rx, ry, -.45, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

export function createCampusSky(scene) {
  // Slightly enlarge the disks so the phases remain visible on a phone.
  const sun = createBody(scene, 'campus-sun', 4.2);
  const moon = createBody(scene, 'campus-moon', 2.05);
  const toSun = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const horizonRight = new THREE.Vector3();
  const horizonUp = new THREE.Vector3();
  paintSun(sun.context);
  sun.texture.needsUpdate = true;
  let moonAppearance;

  function setBody(body, direction, opacity) {
    body.direction.copy(direction);
    body.sprite.material.opacity = opacity;
    body.sprite.visible = direction.y > 0 && opacity > .06;
  }

  function set(sunDirection, lunar, cloud, kind, daylight) {
    const transmission = (1 - .96 * cloud ** 1.55) * ({ fog: .14, rain: .25, snow: .25 }[kind] ?? 1);
    setBody(sun, sunDirection, transmission);
    sun.sprite.material.color.set(sunDirection.y < .13 ? 0xffc486 : 0xffffff);
    setBody(moon, lunar.direction, transmission * (1 - .30 * daylight)
      * THREE.MathUtils.smoothstep(lunar.fraction, .01, .10));
    const appearance = [Math.round(lunar.fraction * 200), Math.round(daylight * 20)].join(':');
    if (appearance !== moonAppearance) {
      paintMoon(moon.context, lunar.fraction, daylight);
      moon.texture.needsUpdate = true;
      moonAppearance = appearance;
    }
    toSun.copy(sun.direction).addScaledVector(moon.direction, -sun.direction.dot(moon.direction));
  }

  function update(camera) {
    for (const body of [sun, moon]) {
      if (body.sprite.visible) body.sprite.position.copy(camera.position).addScaledVector(body.direction, skyDistance);
    }
    if (moon.sprite.visible) {
      // Rotate the illuminated limb toward the Sun in the camera's image plane.
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      moon.sprite.material.rotation = Math.atan2(toSun.dot(up), toSun.dot(right));
    }
  }

  function drawPreview(name, canvas) {
    const context = canvas.getContext('2d');
    const size = canvas.width;
    context.clearRect(0, 0, size, size);
    if (name === 'sun') {
      context.drawImage(sun.texture.image, 40, 40, 112, 112, 0, 0, size, size);
      return;
    }
    const direction = moon.direction;
    horizonRight.set(-direction.z, 0, direction.x).normalize();
    horizonUp.crossVectors(horizonRight, direction);
    context.save();
    context.translate(size / 2, size / 2);
    context.rotate(-Math.atan2(toSun.dot(horizonUp), toSun.dot(horizonRight)));
    context.drawImage(moon.texture.image, -size / 2, -size / 2, size, size);
    context.restore();
  }

  return {
    set, update, drawPreview,
    target(name) {
      const body = name === 'sun' ? sun : moon;
      return { direction: body.direction, visible: body.sprite.visible };
    }
  };
}
