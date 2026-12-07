import * as THREE from 'three';
import { createCampusSky, lunarPosition } from './sky.js?v=0.9.12';
import { createCloudLayer } from './clouds.js?v=0.9.14';

const latitude = 24.955;
const longitude = 121.208;
const refreshMs = 10 * 60_000;
const cacheKey = 'fudan-campus-weather-cwa-v1';
const timeFormat = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const observationMaxAge = 90 * 60_000;
const cwaUrl = 'https://www.cwa.gov.tw/Data/js/Observe/County/68.js';
const cwaStationUrl = 'https://www.cwa.gov.tw/V8/C/W/OBS_Station.html?ID=C0C65';

// Official county observation feed, also loaded as a classic script by CWA's county page.
// No API key or third-party proxy is needed. Never interpret daily rainfall as current rain.
export function parseCwaObservation(stations, now = Date.now()) {
  const station=Object.values(stations || {}).find(value=>value.StationID==='C0C65');
  if(!station || station.StationStatus!=='1')throw Error('平鎮站暫無觀測');
  const temperature=Number(station.Temperature?.C?.C);
  if(!Number.isFinite(temperature)||temperature < -20||temperature>55)throw Error('氣溫缺測');
  const date=station.Date,time=station.Time;
  if(!/^\d{2}\/\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))throw Error('觀測時間缺測');
  const year=new Date(now+8*3600000).getUTCFullYear();
  const candidates=[year-1,year,year+1].map(y=>Date.parse(`${y}-${date.replace('/','-')}T${time}:00+08:00`));
  const observed=candidates.sort((a,b)=>Math.abs(a-now)-Math.abs(b-now))[0];
  if(!Number.isFinite(observed)||now-observed>observationMaxAge||observed-now>300000)throw Error('觀測已過期');
  const label=station.Weather?.C || '天氣缺測';
  let code=0,cloud=25;
  if(/雷/.test(label)){code=95;cloud=90;}
  else if(/雪/.test(label)){code=71;cloud=90;}
  else if(/雨/.test(label)){code=61;cloud=85;}
  else if(/霧/.test(label)){code=45;cloud=70;}
  else if(/陰/.test(label)){code=3;cloud=90;}
  else if(/多雲/.test(label)){code=2;cloud=55;}
  else if(/晴/.test(label)){code=0;cloud=20;}
  return {temperature_2m:temperature,weather_code:code,cloud_cover:cloud,
    condition:label==='-'||label==='X'||/無觀測|故障|調校/.test(label)?'天氣缺測':label,
    time:new Date(observed).toISOString(),station:'平鎮',provider:'CWA'};
}

function loadCwaObservation(){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.async=true;
  script.src=cwaUrl+'?t='+Math.floor(Date.now()/refreshMs);
  const cleanup=()=>{clearTimeout(timer);script.remove();};
  const timer=setTimeout(()=>{cleanup();reject(Error('氣象署連線逾時'));},8000);
  script.onerror=()=>{cleanup();reject(Error('氣象署暫時無法連線'));};
  script.onload=()=>{try{resolve(parseCwaObservation(window.ST?.['68']));}catch(error){reject(error);}finally{cleanup();}};
  document.head.append(script);
 });
}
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
    && Number.isFinite(value.cloud_cover) && typeof value.time === 'string' && value.provider === 'CWA'
    && typeof value.condition === 'string' && Number.isFinite(Date.parse(value.time));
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
    if (isWeather(cached?.weather) && Date.now() - Date.parse(cached.weather.time) < observationMaxAge && Date.parse(cached.weather.time) <= Date.now()+300000) {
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
    const current = saved && now.getTime() - Date.parse(saved.weather.time) < observationMaxAge ? saved.weather : null;
    const direction = solarDirection(now);
    const daylight = THREE.MathUtils.smoothstep(direction.y, -.12, .20);
    const dancers=scene.getObjectByName('gate-dancer-lights');
    if(dancers) dancers.userData.face.emissiveIntensity=2.3*(1-THREE.MathUtils.smoothstep(direction.y,-.075,.015));
    const cloud = current ? THREE.MathUtils.clamp(current.cloud_cover / 100, 0, 1) : 0;
    clouds.set(cloud, daylight, enabled);
    const [, kind] = current ? conditions(current.weather_code) : ['', 'clear'];
    const condition = current ? current.condition : '氣象署觀測暫無';
    const lunar = lunarPosition(now, latitude, longitude, direction);
    sky.set(direction, lunar, cloud, kind, daylight);
    updateSkyCard(lunar);
    card.hidden = false;
    card.dataset.period = daylight < .15 ? 'night' : 'day';
    clock.textContent = '平鎮 ' + timeFormat.format(now);
    text.textContent = current ? condition + ' ' + Math.round(current.temperature_2m) + '°C' : condition;
    text.hidden = !enabled;
    source.hidden = !enabled || !current;
    source.href=cwaStationUrl;
    source.textContent=current?'氣象署・平鎮站 '+timeFormat.format(new Date(current.time)):'中央氣象署';
    source.title=current?'平鎮測站觀測時間 '+new Date(current.time).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+'；非校園實測。雲量為依天氣現象模擬。':'中央氣象署平鎮站';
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
    try {
      const current = await loadCwaObservation();
      saved = { weather: current, received: Date.now() };
      try { localStorage.setItem(cacheKey, JSON.stringify(saved)); } catch {}
    } catch {
      // Keep the previous recent reading if available. The local solar clock still runs.
    } finally {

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
