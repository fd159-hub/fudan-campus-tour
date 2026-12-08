import * as THREE from 'three';
import { elephantSlide } from './trackside.js?v=0.9.24';
import { roundaboutView, roundaboutBlocked } from './roundabout.js?v=0.9.25';
import { gateObstacles } from './architecture.js?v=0.9.27';
import { sidewalks, wallObstacles, walkBounds } from './perimeter.js';
import { corridorObstacles, corridorView, stairHeight, corridorGroundHeight, onEntrySteps } from './corridor.js?v=0.9.27';
import { officeObstacles, officeView } from './office.js?v=0.9.14';
import { createAvatar } from './avatars.js?v=0.9.26';
import { basketballConnections, sportsAreas, sportsObstacles } from './sports.js?v=0.9.28';

import {seats,seatContains,entryObstacles,entranceView,guardView,gateDetailView} from './entry.js?v=0.9.27';

export function createGroundWalk({camera,controls,scene,canvas,config,onStart,onExit}){
 const $=s=>document.querySelector(s),panel=$('#walk-panel'),start=$('#walk-start');
 const bounds=walkBounds,spawn=new THREE.Vector3(-7,1.65,34),radius=.42,maxPitch=Math.PI/2-.012;
 const player=spawn.clone(),focus=new THREE.Vector3(),chase=new THREE.Vector3(),offset=new THREE.Vector3();
 const perspective=$('#walk-perspective'),characterField=$('#walk-character-field'),character=$('#walk-character');
 const menu=$('#walk-menu'),menuToggle=$('#walk-menu-toggle');
 function setMenu(open){menu.hidden=!open;menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'× 收起選單':'☰ 漫遊選單';}
 menuToggle.onclick=()=>setMenu(menu.hidden);
 $('#walk-show-labels').onchange=e=>document.body.classList.toggle('walk-show-labels',e.target.checked);
 $('#walk-show-map').onchange=e=>document.body.classList.toggle('walk-show-map',e.target.checked);
 // Selecting a destination returns the view to its unobstructed state.
 panel.querySelectorAll('.walk-actions button').forEach(button=>button.addEventListener('click',()=>{setMenu(false);menuToggle.focus({preventScroll:true});}));
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const avatar=new THREE.Group();
 avatar.name='walk-avatar';avatar.visible=false;scene.add(avatar);
 const models=new Map();
 let model;
 const firstBuilding=config.floorLayouts['B1:1F'].envelope,secondBuilding=config.floorLayouts['B2:1F'].envelope;
 const solids=Object.entries(config.floorLayouts).filter(([key])=>key.endsWith(':1F')&&key!=='B1:1F').flatMap(([,layout])=>[...layout.plates,...layout.passages]).concat(gateObstacles,entryObstacles,wallObstacles,corridorObstacles,officeObstacles,sportsObstacles(secondBuilding)).filter(p=>p.id!=='elephant-slide');
 const keys=new Set(),held=new Map();let active=false,saved=null,yaw=0,pitch=-.04,look=null,last=0,blockedAt=-Infinity;
 let seated=null,returnPosition=null;
 let thirdPerson=false,stepPhase=0,heading=0,runEnabled=false,motion={mode:"idle"};
 // Wake on input, not on rendering or weather updates.
 let idleTimer;
 function wakeInterface(){
  clearTimeout(idleTimer);
  document.body.classList.remove('walk-idle');
  if(active)idleTimer=setTimeout(hideIdleInterface,5000);
 }
 function hideIdleInterface(){
  if(!active)return;
  if(keys.size||held.size||look||slideState==='sliding'){wakeInterface();return;}
  document.body.classList.add('walk-idle');
 }
 for(const event of ['pointermove','pointerdown','pointerup','pointercancel','keydown','keyup','wheel','focusin']){
  window.addEventListener(event,()=>{if(active)wakeInterface();},{capture:true,passive:true});
 }
 document.addEventListener('visibilitychange',()=>{if(active)wakeInterface();});
 let slideState='ground',slideProgress=0,slideLane=1,warningUntil=0;
 function slideHeight(x,z){
  if(slideState==='ground')return 0;
  const local=z-elephantSlide.z;
  if(local < elephantSlide.stairStart)return 0;
  if(local < elephantSlide.platformStart)return Math.min(elephantSlide.steps,Math.floor((local-elephantSlide.stairStart)/elephantSlide.tread)+1)*elephantSlide.rise-.055-.15;
  return 1.775-.055-.15;
 }
 const groundHeight=(x,z)=>slideState==='ground'?corridorGroundHeight(x,z):slideHeight(x,z);
 function slideMove(x,z,now){
  const dx=x-elephantSlide.x,dz=z-elephantSlide.z,previous=player.z-elephantSlide.z;
  if(slideState!=='ground'){
   if(Math.abs(dx)>.57)return false;
   if(dz < elephantSlide.stairStart-.12){slideState='ground';return true;}
   if(dz>=1.02){startSlide();return false;}
   return true;
  }
  if(Math.abs(dx)<1.65 && dz>=elephantSlide.stairStart-.25 && dz<5.65){
   if(previous<=elephantSlide.stairStart && dz<elephantSlide.stairStart+.3 && Math.abs(dx)<.57){slideState='climbing';return true;}
   if(dz>1){warningUntil=now+3000;}
   return false;
  }
  return true;
 }
 function startSlide(){
  if(slideState==='ground'||slideState==='sliding'||player.z-elephantSlide.z<elephantSlide.platformStart)return;
  slideLane=player.x<elephantSlide.x?-1:1;slideState='sliding';slideProgress=0;
  heading=Math.PI;clear();
 }
 $('#walk-slide').onclick=startSlide;
 const svgNS='http://www.w3.org/2000/svg';
 const sportsMap=Object.values(sportsAreas).map(area=>area.map);
 sportsMap.push(...basketballConnections(firstBuilding,secondBuilding));
 for(const area of sportsMap){
  const rect=document.createElementNS(svgNS,'rect');
  for(const [key,value] of Object.entries(area))rect.setAttribute(key,value);
  $('#walk-map-buildings').append(rect);
 }
 for(const [areas,fill] of [[sidewalks,'#ba8073'],[wallObstacles,'#765c53']]){
  for(const p of areas){const rect=document.createElementNS(svgNS,'rect');for(const [key,value] of Object.entries({x:p.x-p.width/2,y:p.z-p.depth/2,width:p.width,height:p.depth,fill}))rect.setAttribute(key,value);$('#walk-map-buildings').append(rect);}
 }
 for(const b of config.buildings){const rect=document.createElementNS(svgNS,'rect');for(const [k,v] of Object.entries({x:b.x-b.width/2,y:b.z-b.depth/2,width:b.width,height:b.depth,fill:'#cbd7bd',stroke:'#708965','stroke-width':.6}))rect.setAttribute(k,v);$('#walk-map-buildings').append(rect);}
 function blocked(x,z,aboveSeats=false){if(!aboveSeats&&seats.some(s=>seatContains(s,x,z,radius)))return true;if(roundaboutBlocked(x,z,radius))return true;if(x<bounds.left+radius||x>bounds.right-radius||z<bounds.north+radius||z>bounds.south-radius)return true;return solids.some(p=>{const cx=Math.max(p.x-p.width/2,Math.min(x,p.x+p.width/2)),cz=Math.max(p.z-p.depth/2,Math.min(z,p.z+p.depth/2));return (x-cx)**2+(z-cz)**2<radius**2;});}
 function clear(){keys.clear();held.clear();look=null;document.querySelectorAll('.walk-direction').forEach(b=>b.classList.remove('pressed'));}
 function selectCharacter(){
  const name=character.value;
  if(!models.has(name))models.set(name,createAvatar(name==='girl'));
  avatar.clear();
  model=models.get(name);
  avatar.add(model);
  placeCamera();
 }
 function placeCamera(moving=false){
  avatar.visible=false;
  if(!thirdPerson){
   camera.position.copy(player);camera.rotation.set(pitch,yaw,0,'YXZ');
   return;
  }
  const slope=THREE.MathUtils.clamp(-.30+pitch*.7,-1.10,.12);
  offset.set(Math.sin(yaw)*Math.cos(slope),-Math.sin(slope),Math.cos(yaw)*Math.cos(slope));
  if(seated){offset.x*=-1;offset.z*=-1;} // Frame the seated avatar from the aisle.
  focus.set(player.x,player.y-.60,player.z);
  // Shorten the camera boom before it reaches a wall.
  let safe=0;
  for(let distance=.16;distance<=3.68;distance+=.16){
   chase.copy(focus).addScaledVector(offset,distance);
   if(blocked(chase.x,chase.z,chase.y>.90 || Boolean(seated)))break;
   safe=distance;
  }
  if(safe<.55){
   camera.position.copy(player);camera.rotation.set(pitch,yaw,0,'YXZ');
   return;
  }
  camera.position.copy(focus).addScaledVector(offset,safe);
  camera.position.y=Math.max(.75,camera.position.y);
  if(innerWidth<=620)focus.add(offset.set(-Math.cos(yaw)*.68,-.26,Math.sin(yaw)*.68));
  camera.lookAt(focus);
  avatar.visible=Boolean(model);
  const animate=moving&&!reducedMotion.matches;
  avatar.position.set(player.x,seated ? .06 : player.y-(corridorGroundHeight(player.x,player.z)!==0 ? 1.65 : 1.50),player.z);
  avatar.rotation.y=heading;
  model?.userData.pose(stepPhase,animate,motion);
 }
 function setPerspective(enabled){
  thirdPerson=enabled;
  perspective.setAttribute('aria-pressed',String(enabled));
  perspective.textContent=enabled?'切回第一人稱':'切換第三人稱';
  characterField.hidden=!enabled;
  if(enabled)selectCharacter();
  else placeCamera();
 }
 $('#walk-run').onclick=()=>{runEnabled=!runEnabled;$('#walk-run').setAttribute('aria-pressed',String(runEnabled));};
 perspective.onclick=()=>setPerspective(!thirdPerson);
 character.onchange=selectCharacter;
 function reset(view={x:spawn.x,z:spawn.z,yaw:0}){seated=null;returnPosition=null;motion={mode:'idle'};$('#walk-seat').hidden=true;slideState='ground';warningUntil=0;$('#walk-slide').hidden=true;player.set(view.x,spawn.y,view.z);yaw=heading=view.yaw;pitch=view.pitch??-.04;placeCamera();clear();blockedAt=-Infinity;$('#walk-message').textContent='';}
 function lookAtSky(direction){
  if(!active){start.click();reset(sportsAreas.track.walk);}
  if(thirdPerson)setPerspective(false);
  yaw=Math.atan2(-direction.x,-direction.z);
  // On phones, keep the target above the ground-walk controls.
  const lift=innerWidth<=620?THREE.MathUtils.degToRad(7):0;
  pitch=Math.min(maxPitch,Math.asin(direction.y)-lift);
  placeCamera();
 }
 function stop({restore=true,focus=true}={}){
  if(!active)return;active=false;slideState='ground';avatar.visible=false;clear();panel.hidden=true;clearTimeout(idleTimer);document.body.classList.remove('walking','walk-show-labels','walk-show-map','walk-idle');start.setAttribute('aria-expanded','false');
  controls.enabled=saved.enabled;camera.fov=saved.fov;camera.updateProjectionMatrix();
  if(restore){camera.position.copy(saved.position);camera.quaternion.copy(saved.quaternion);controls.target.copy(saved.target);controls.update();}
  onExit({restore});saved=null;if(focus)start.focus({preventScroll:true});
 }
 start.onclick=()=>{
  if(active){stop();return;}
  onStart();saved={position:camera.position.clone(),quaternion:camera.quaternion.clone(),target:controls.target.clone(),enabled:controls.enabled,fov:camera.fov};
  setMenu(false);$('#walk-show-labels').checked=false;$('#walk-show-map').checked=false;
  active=true;controls.enabled=false;camera.fov=68;camera.updateProjectionMatrix();panel.hidden=false;document.body.classList.add('walking');start.setAttribute('aria-expanded','true');reset();last=performance.now();wakeInterface();
  $('#walk-exit').focus({preventScroll:true});requestAnimationFrame(()=>{if(innerWidth<=620)document.querySelector('.viewport').scrollIntoView({behavior:'instant',block:'start'});});
 };
 $('#walk-exit').onclick=()=>stop();$('#walk-reset').onclick=()=>reset();$('#walk-gate').onclick=()=>reset(gateDetailView);
 $('#walk-guard').onclick=()=>reset(guardView);
 $('#walk-hallfront').onclick=()=>reset(entranceView);
 $('#walk-corridor').onclick=()=>reset(corridorView);
 $('#walk-office').onclick=()=>reset(officeView);
 $('#walk-roundabout').onclick=()=>reset(roundaboutView);
 for(const [id,area] of Object.entries(sportsAreas))$('#walk-'+id).onclick=()=>reset(area.walk);
 window.addEventListener('keydown',e=>{if(!active||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='Escape'){e.preventDefault();stop();return;}const key=e.key.toLowerCase();if(key==='e'&&!e.repeat){e.preventDefault();toggleSeat();return;}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(key)){e.preventDefault();keys.add(key);}});
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 canvas.addEventListener('pointerdown',e=>{if(!active||look||e.button!==0)return;e.preventDefault();look={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!active||look?.id!==e.pointerId)return;yaw-=(e.clientX-look.x)*.005;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-look.y)*.004,-.85,maxPitch);look.x=e.clientX;look.y=e.clientY;placeCamera();});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(look?.id===e.pointerId)look=null;});
 document.querySelectorAll('.walk-direction').forEach(button=>{
  button.addEventListener('pointerdown',e=>{if(!active)return;e.preventDefault();button.setPointerCapture(e.pointerId);held.set(e.pointerId,button.dataset.direction);button.classList.add('pressed');});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>{held.delete(e.pointerId);button.classList.remove('pressed');});
 });
 const seatButton=$('#walk-seat');
 function nearbySeat(){
  if(slideState!=='ground')return null;
  let best=null,range=1.7;
  for(const seat of seats){
   const dx=player.x-seat.x,dz=player.z-seat.z,dist=Math.hypot(dx,dz);
   if(dist<range && (seat.type==='bench'||dx*Math.sin(seat.yaw)+dz*Math.cos(seat.yaw)<.10)){
    best=seat;range=dist;
   }
  }
  return best;
 }
 function toggleSeat(){
  if(!active)return;
  if(seated){
   player.copy(returnPosition);seated=null;motion={mode:'idle'};
  }else{
   const seat=nearbySeat();if(!seat)return;
   returnPosition=player.clone();seated=seat;
   player.set(seat.x,1.27,seat.z);heading=yaw=seat.yaw;pitch=0;motion={mode:'seat'};
  }
  clear();wakeInterface();placeCamera();
 }
 seatButton.onclick=toggleSeat;
 function update(now){
  if(!active)return;const dt=Math.max(0,Math.min((now-last)/1000,.15));last=now;
  seatButton.hidden=!(seated||nearbySeat());
  seatButton.textContent=seated?'起身':'坐下';
  if(seated){
   if(keys.has('arrowleft'))yaw+=dt*1.4;if(keys.has('arrowright'))yaw-=dt*1.4;
   placeCamera();return;
  }
  if(slideState==='sliding'){
   slideProgress=Math.min(1,slideProgress+dt/2.25);
   const t=slideProgress*slideProgress*(3-2*slideProgress);
   player.set(elephantSlide.x+slideLane*(.52+t*.04),.015+1.70*(1-t*t*(3-2*t))+1.65,elephantSlide.z+1.05+t*4.13);
   motion={mode:'slide'};placeCamera(true);$('#walk-slide').hidden=true;
   $('#walk-message').textContent='坐好扶穩，雙腳朝前。';
   if(slideProgress===1){player.z=elephantSlide.z+5.8;player.y=1.65;slideState='ground';motion={mode:'idle'};clear();placeCamera();$('#walk-message').textContent='已到出口，請從旁邊繞回階梯。';warningUntil=0;}
   return;
  }
  const directions=new Set(held.values());let forward=(keys.has('w')||keys.has('arrowup')||directions.has('forward')?1:0)-(keys.has('s')||keys.has('arrowdown')||directions.has('back')?1:0);
  let strafe=(keys.has('d')||directions.has('right')?1:0)-(keys.has('a')||directions.has('left')?1:0);
  if(keys.has('arrowleft'))yaw+=dt*1.4;if(keys.has('arrowright'))yaw-=dt*1.4;
  const oldX=player.x,oldZ=player.z;
  const length=Math.hypot(forward,strafe);if(length){forward/=length;strafe/=length;const distance=dt*((slideState!=='ground'||stairHeight(oldX,oldZ)>0||onEntrySteps(oldX,oldZ))? .65 : (keys.has('shift')||runEnabled)?3.2:1.5),dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*distance,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*strafe)*distance;
   const steps=Math.max(1,Math.ceil(distance/.12));
   for(let i=0;i<steps;i++){
    if(!blocked(player.x+dx/steps,player.z)&&slideMove(player.x+dx/steps,player.z,now))player.x+=dx/steps;else blockedAt=now;
    if(!blocked(player.x,player.z+dz/steps)&&slideMove(player.x,player.z+dz/steps,now))player.z+=dz/steps;else blockedAt=now;
   }
  }
  const traveled=Math.hypot(player.x-oldX,player.z-oldZ);
  if(traveled>0)heading=Math.atan2(oldX-player.x,oldZ-player.z);
  const height=groundHeight(player.x,player.z);
  player.y += THREE.MathUtils.clamp(1.65+height-player.y,-dt*2,dt*2);
  const onStairs=slideState!=='ground'||stairHeight(player.x,player.z)>0||onEntrySteps(player.x,player.z)||onEntrySteps(oldX,oldZ);
  motion={mode:onStairs ? ((slideState!=='ground'?Math.cos(heading)<0:Math.cos(heading)>=0)?'upstairs':'downstairs') : (keys.has('shift')||runEnabled)?'run':'walk',
   footHeight:(index,z)=>{
    const x=(index===0?-.09:.09);
    return groundHeight(player.x+Math.cos(heading)*x+Math.sin(heading)*z,player.z-Math.sin(heading)*x+Math.cos(heading)*z)-(player.y-1.65);
   }};
  stepPhase+=traveled*(onStairs?Math.PI/.26:5.8);
  placeCamera(traveled>0);
  $('#walk-slide').hidden=slideState!=='climbing'||player.z-elephantSlide.z<elephantSlide.platformStart;
  $('#walk-message').textContent=now<warningUntil?'請從階梯上去，勿逆向攀爬。':slideState==='climbing'?'沿階梯往上，抵達平台後按「坐好溜下」。':now-blockedAt<1200?'前方有設施、校舍或步道邊界。':'';
  $('#walk-map-position').setAttribute('cx',player.x);$('#walk-map-position').setAttribute('cy',player.z);
  $('#walk-map-heading').setAttribute('x1',player.x);$('#walk-map-heading').setAttribute('y1',player.z);$('#walk-map-heading').setAttribute('x2',player.x-Math.sin(yaw)*9);$('#walk-map-heading').setAttribute('y2',player.z-Math.cos(yaw)*9);
 }
 return {stop,update,blocked,lookAtSky,get slideState(){return slideState;},get active(){return active;},get position(){return player.clone();}};
}
