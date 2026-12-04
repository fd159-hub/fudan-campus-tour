import * as THREE from 'three';
import { createCampusSky, lunarPosition } from './sky.js?v=0.9.12';
import { createCloudLayer } from './clouds.js?v=0.9.13';

const latitude = 24.955;
const longitude = 121.208;
const refreshMs = 15 * 60_000;
const cacheKey = 'fudan-campus-weather';
const timeFormat = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
forecastUrl.search = new URLSearchParams({
  latitude: String(latitude), longitude: String(longitude),
  current: 'temperature_2m,weather_code,cloud_cover', timezone: 'Asia/Taipei'
});
const nightSky = new THREE.Color(0x25384d);
const daySky = new THREE.Color(0xdce8f3);
const greySky = new THREE.Color(0xc8d0d3);
const bearings = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];

// NOAA fractional-year approximation, evaluated with UTC to avoid using the visitor's time zone.
export function solarDirection(date) {
  const { sin, cos, PI } = Math;
  const year = date.getUTCFullYear();
  const elapsedDays = (date.getTime() - Date.UTC(year, 0, 1)) / 86400000;
  const daysInYear = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const g = 2 * PI * (elapsedDays - .5) / daysInYear;
  const equation = 229.18 * (.000075 + .001868 * cos(g) - .032077 * sin(g)
    - .014615 * cos(2 * g) - .040849 * sin(2 * g));
  const declination = .006918 - .399912 * cos(g) + .070257 * sin(g) - .006758 * cos(2 * g)
    + .000907 * sin(2 * g) - .002697 * cos(3 * g) + .00148 * sin(3 * g);
  const utcMinutes = (elapsedDays % 1) * 1440;
  const angle = THREE.MathUtils.degToRad((utcMinutes + equation + 4 * longitude) / 4 - 180);
  const lat = THREE.MathUtils.degToRad(latitude);
  const east = -cos(declination) * sin(angle);
  const north = cos(lat) * sin(declination) - sin(lat) * cos(declination) * cos(angle);
  const up = sin(lat) * sin(declination) + cos(lat) * cos(declination) * cos(angle);
  return new THREE.Vector3(east, up, -north);
}

function conditions(code) {
  if (code === 0) return ['晴', 'clear'];
  if (code === 1 || code === 2) return ['多雲', 'cloud'];
  if (code === 3) return ['陰', 'cloud'];
  if (code === 45 || code === 48) return ['有霧', 'fog'];
  if (code >= 95) return ['雷雨', 'rain'];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['有雪', 'snow'];
  if (code >= 51) return ['有雨', 'rain'];
  return ['天氣資料暫無', 'clear'];
}

function isWeather(value) {
  return value && Number.isFinite(value.temperature_2m) && Number.isInteger(value.weather_code)
    && Number.isFinite(value.cloud_cover) && typeof value.time === 'string';
}

export function startCampusWeather(scene, hemisphere, sun, lookAtSky) {
  const card = document.querySelector('#campus-weather');
  const clock = card.querySelector('#weather-time');
  const text = card.querySelector('#weather-condition');
  const source = card.querySelector('#weather-source');
  const toggle = document.querySelector('#weather-toggle');
  const effect = document.querySelector('#weather-effect');
  const sky = createCampusSky(scene);
  const clouds = createCloudLayer(scene);
  const skyButtons = card.querySelectorAll('[data-sky-body]');
  for (const button of skyButtons) {
    button.addEventListener('click', () => {
      const target = sky.target(button.dataset.skyBody);
      if (target.visible) lookAtSky(target.direction);
    });
  }
  const defaultLight = {
    sky: scene.background.clone(), sunColor: sun.color.clone(), sunPosition: sun.position.clone(),
    sun: sun.intensity, hemisphere: hemisphere.intensity
  };
  let saved = null;
  let inFlight = false;
  let nextRequestAt = 0;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (isWeather(cached?.weather) && Date.now() - cached.received < 2 * refreshMs) {
      saved = cached;
      nextRequestAt = cached.received + refreshMs;
    }
  } catch {}

  function updateSkyCard(todayMoon) {
    for (const button of skyButtons) {
      const name = button.dataset.skyBody;
      const { direction, visible } = sky.target(name);
      const altitude = Math.max(1, Math.round(THREE.MathUtils.radToDeg(Math.asin(direction.y))));
      const bearing = bearings[(Math.round(Math.atan2(direction.x, -direction.z) / (Math.PI / 4)) + 8) % 8];
      const position = direction.y <= 0 ? '地平線下'
        : name === 'moon' && todayMoon.fraction < .025 ? '接近新月'
        : visible ? `${bearing} ${altitude}°` : '能見度低';
      button.querySelector('.sky-position').textContent = position;
      button.disabled = !visible;
      button.title = visible ? '從地面視角觀看' : position;
      sky.drawPreview(name, button.querySelector('canvas'));
    }
  }

  function render() {
    const now = new Date();
    const enabled = toggle.checked;
    const current = saved && now.getTime() - saved.received < 2 * refreshMs ? saved.weather : null;
    const direction = solarDirection(now);
    const daylight = THREE.MathUtils.smoothstep(direction.y, -.12, .20);
    const cloud = current ? THREE.MathUtils.clamp(current.cloud_cover / 100, 0, 1) : 0;
    clouds.set(cloud, daylight, enabled);
    const [condition, kind] = current ? conditions(current.weather_code) : ['天氣資料暫無', 'clear'];
    const lunar = lunarPosition(now, latitude, longitude, direction);
    sky.set(direction, lunar, cloud, kind, daylight);
    updateSkyCard(lunar);
    card.hidden = false;
    card.dataset.period = daylight < .15 ? 'night' : 'day';
    clock.textContent = '平鎮 ' + timeFormat.format(now);
    text.textContent = current ? condition + ' ' + Math.round(current.temperature_2m) + '°C' : condition;
    text.hidden = !enabled;
    source.hidden = !enabled || !current;
    if (current) source.title = '資料時間 ' + current.time.replace('T', ' ');
    if (!enabled) {
      scene.background.copy(defaultLight.sky);
      sun.position.copy(defaultLight.sunPosition);
      sun.color.copy(defaultLight.sunColor);
      sun.intensity = defaultLight.sun;
      hemisphere.intensity = defaultLight.hemisphere;
      sun.castShadow = true;
      effect.dataset.effect = '';
      return;
    }

    const skyColor = daySky.clone().lerp(greySky, cloud);
    scene.background.copy(nightSky).lerp(skyColor, daylight);
    hemisphere.intensity = .82 + daylight * (1.86 - .22 * cloud);
    sun.intensity = 2.9 * daylight * (1 - .73 * cloud);
    sun.color.set(direction.y > .28 ? 0xfff9e7 : 0xffd0a2);
    // Keep the local shadow frustum pointed at the school even when the solar altitude is low.
    direction.y = Math.max(.07, direction.y);
    sun.position.copy(direction.normalize().multiplyScalar(145));
    sun.castShadow = daylight > .38;
    effect.dataset.effect = current ? kind : '';
  }

  async function refresh() {
    if (inFlight || document.hidden || Date.now() < nextRequestAt) return;
    inFlight = true;
    nextRequestAt = Date.now() + refreshMs;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(forecastUrl, { signal: controller.signal, credentials: 'omit' });
      if (!response.ok) throw new Error('Weather data unavailable');
      const { current } = await response.json();
      if (!isWeather(current)) throw new Error('Unexpected weather response');
      saved = { weather: current, received: Date.now() };
      try { localStorage.setItem(cacheKey, JSON.stringify(saved)); } catch {}
    } catch {
      // Keep the previous recent reading if available. The local solar clock still runs.
    } finally {
      clearTimeout(timeout);
      inFlight = false;
      render();
    }
  }

  function update() {
    render();
    refresh();
  }
  toggle.addEventListener('change', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  setInterval(update, 60_000);
  update();
  return {
    update(camera, aerial, now) {
      sky.update(camera);
      clouds.update(aerial, now);
    }
  };
}
