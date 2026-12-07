// Fail closed before attempting to launch unqualified geography or dependencies.
import {readJSON,loadCell} from './host/asset-loader.js';
import {Terrain,CellStreamer} from './world/terrain.js';
import {selectCells} from './foundation.js';
import {startRace,tickRace,resolveRace} from './race/session.js';
import {readProfile,commitProfile,purchase,equip,EQUIPMENT} from './progression/profile.js';
import {createInput} from './host/input.js';
const canvas=document.querySelector('canvas'),notice=document.querySelector('[role=status]');
try{
 const [m,world,index]=await Promise.all([readJSON('game.nexus'),readJSON('assets/world/world-import-contract.json'),readJSON('assets/world/cell-index.json')]);
 if(world.runtime_eligible!==true)throw Error('Measured terrain and trail data have not been qualified. This development candidate is not playable.');
 const [{createNexusRuntime},{createView}]=await Promise.all([import('./host/nexus-runtime.js'),import('./presentation/three-view.js')]);
 const docs=await Promise.all(m.scenes.filter(p=>p!=='scenes/practice-descent.json').map(readJSON));if(docs.some(d=>d.runtimeEligible!==true))throw Error('Scene documents have not been qualified');
 const {routes}=await readJSON('assets/world/trails/routes.json');if(!Array.isArray(routes)||!routes.length||routes.some(r=>r.qualified!==true))throw Error('Qualified route data required');
 const view=createView(canvas),terrain=new Terrain(index),profileKey=m.saveNamespace;let profile=readProfile(localStorage,profileKey),run=null,active=null,busy=false,paused=false,lastRetry=false,lastPause=false,selected=0;
 const stream=new CellStreamer(async id=>{const tile=await loadCell(id);return {id,tile,mesh:view.mountTile(tile)}},v=>{view.unmountTile(v.mesh)});
 const update=async(x,z)=>{const cells=selectCells(index,x,z,1);if(!cells.length)throw Error('Outside qualified mountain');await stream.update(cells.map(c=>c.id));terrain.cells=new Map([...stream.active].map(([k,v])=>[k,v.tile]));};
 const host={id:'monadnock-three',canLoad:s=>s.kind==='web-three-scene',async load(t){
  if(t.toSceneId==='workshop'){view.workshop(profile,routes,selected,EQUIPMENT);run=null;stream.clear();terrain.cells.clear();}
  else if(t.toSceneId==='staging-area'){view.staging(routes[selected]);run=null;stream.clear();terrain.cells.clear();}
  else if(t.toSceneId==='monadnock'){const r=routes.find(r=>r.id===t.payload.routeId);if(!r)throw Error('Route missing');const next=startRace(crypto.randomUUID(),r,profile);await update(next.bike.x,next.bike.z);view.mountain();run=next;}
  else throw Error('Unsupported product scene');active=t.toSceneId;return {mounted:true,sceneId:active};},async unload(){},async discard(){stream.clear();}};
 const nexus=createNexusRuntime(docs,host);await nexus.enter('workshop');const input=createInput();notice.hidden=true;let prev=performance.now(),acc=0;
 async function enter(id,payload={}){if(busy)return;busy=true;try{await nexus.enter(id,payload);paused=false;acc=0;}finally{busy=false;}}
 async function interact(action){if(!action||busy)return;switch(action.type){case 'route-next':selected=(selected+1)%routes.length;view.workshop(profile,routes,selected,EQUIPMENT);break;case 'stage':await enter('staging-area');break;case 'ride':await enter('monadnock',{routeId:routes[selected].id});break;case 'workshop':await enter('workshop');break;case 'equipment':{const e=EQUIPMENT[action.id];if(profile.owned.includes(action.id))profile=commitProfile(localStorage,profileKey,equip(profile,action.id));else if(profile.currency>=e.cost)profile=commitProfile(localStorage,profileKey,purchase(profile,action.id));view.workshop(profile,routes,selected,EQUIPMENT);break;}}}
 canvas.addEventListener('click',e=>{interact(view.actionAt(e.clientX,e.clientY)).catch(fail);});
 view.renderer.setAnimationLoop(now=>{try{const dt=Math.min(.1,Math.max(0,(now-prev)/1000));prev=now;const controls=input.read();if(controls.pause&&!lastPause)paused=!paused;lastPause=controls.pause;if(controls.retry&&!lastRetry&&active==='monadnock')enter('workshop').catch(fail);lastRetry=controls.retry;
  if(!busy&&!paused){acc+=dt;while(acc>=1/60){nexus.tick(1/60);acc-=1/60;if(active!=='monadnock'||!run)continue;const prior=run.status;run=tickRace(run,controls,(x,z)=>terrain.sample(x,z));if(prior==='riding'&&run.status!=='riding'){profile=commitProfile(localStorage,profileKey,resolveRace(profile,run));enter('workshop').catch(fail);acc=0;break;}if(run.bike.blocked){busy=true;update(run.bike.x,run.bike.z).catch(fail).finally(()=>busy=false);acc=0;break;}}
   if(active==='monadnock'&&run){view.pose(run.bike);const needed=selectCells(index,run.bike.x,run.bike.z,1).map(c=>c.id);if(!busy&&needed.some(id=>!stream.active.has(id))){busy=true;update(run.bike.x,run.bike.z).catch(fail).finally(()=>busy=false);}}}view.render();}catch(e){fail(e);}});
 function fail(e){view.renderer.setAnimationLoop(null);notice.hidden=false;notice.textContent=String(e.message??e);}
}catch(e){notice.hidden=false;notice.textContent=String(e.message??e);}
