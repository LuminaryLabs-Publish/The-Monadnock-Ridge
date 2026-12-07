// Authored development course. NOT survey-derived Monadnock geography.
import {startRace,advanceRace} from '../race/session.js';
import {stepBike} from '../bicycle/dynamics.js';
import {createBikeProvider} from '../bicycle/provider.js';
import {createCannonBikeProvider} from '../bicycle/cannon-bike.js';
import {terrainDetail,surfaceAt,placements} from './environment.js';
import {summitRelief,exposure} from './summit.js';
export const COURSE_LENGTH=300, WORLD_WIDTH=76;
export const center=s=>4.2*Math.sin(s/26)+2.2*Math.sin(s/11);
export function elevation(x,z){const s=-z,d=x-center(s);return summitRelief(x,s,d)+terrainDetail(x,s,d);}
export const ROUTE=Object.freeze({id:'practice-descent-v01',name:'Monadnock summit descent — authored',progressRadius:6,points:Array.from({length:61},(_,i)=>{const s=i*5,x=center(s);return [x,elevation(x,-s),(s===0?0:-s)]})});
export const HAZARDS=Object.freeze(Array.from({length:18},(_,i)=>{const s=23+i*14.4,side=i%2?1:-1,x=center(s)+side*(2.3+(i%3)*.48);return {x,z:-s,radius:i%4===0?.48:.62,kind:exposure(x,s)<.25&&i%4===0?'root':'rock'};}));
// The rendered and collidable scenery comes from the same placement records.
export const SCENERY=placements(center,elevation,COURSE_LENGTH);
export const SCENERY_COLLIDERS=Object.freeze([...SCENERY.trees.map(t=>({...t,radius:t.height*.13*.22,kind:'tree'})),...SCENERY.rocks.filter(r=>r.radius>=.45).map(r=>({...r,kind:'scenery-rock'}))]);
export function sample(x,z){const s=-z;if(s< -16||s>COURSE_LENGTH+24||Math.abs(x)>WORLD_WIDTH/2)return null;const e=.08,y=elevation(x,z),dx=(elevation(x+e,z)-elevation(x-e,z))/(2*e),dz=(elevation(x,z+e)-elevation(x,z-e))/(2*e),n=Math.hypot(dx,1,dz);return {height:y,normal:[-dx/n,1/n,-dz/n],...surfaceAt(x,s,x-center(s))};}
export const COURSE_COLLIDERS=Object.freeze([...HAZARDS,...SCENERY_COLLIDERS].map((h,i)=>({id:`course-obstacle:${i}`,kind:'sphere',obstacleKind:h.kind,radius:h.radius,x:h.x,y:elevation(h.x,h.z)+h.radius*.35,z:h.z})));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function newPracticeRun(id,profile){return startRace(id,ROUTE,profile);}
// Resolve genuine terrain limits and contacts without conflating them with a race failure.
export function practiceCollision(old,b,colliders=COURSE_COLLIDERS){
 if(b.blocked)return {reason:'terrain-edge',fatal:false};
 if(b.speed<=.05)return null;
 const dx=b.x-old.x,dz=b.z-old.z,k=dx*dx+dz*dz;
 let best=null;
 for(const h of colliders){
  const radius=h.radius+.22;
  if(Math.abs(h.z-b.z)>radius+2||Math.abs(h.x-b.x)>radius+2)continue;
  const t=k?clamp(((h.x-old.x)*dx+(h.z-old.z)*dz)/k,0,1):0;
  const closestX=old.x+dx*t,closestZ=old.z+dz*t;
  if(Math.hypot(closestX-h.x,closestZ-h.z)>=radius)continue;
  let nx=old.x-h.x,nz=old.z-h.z,n=Math.hypot(nx,nz);
  if(n<1e-5){nx=-Math.sin(b.heading);nz=Math.cos(b.heading);n=1;}
  nx/=n;nz/=n;
  const closing=Math.max(0,-b.speed*(Math.sin(b.heading)*nx-Math.cos(b.heading)*nz));
  // Do not punish an exiting or tangential trajectory. Direct high-energy hits remain fatal.
  if(closing<.02&&Math.hypot(b.x-h.x,b.z-h.z)>=Math.hypot(old.x-h.x,old.z-h.z))continue;
  const hit={reason:'obstacle',colliderId:h.id,normal:[nx,0,nz],closingSpeed:closing,impulse:closing, fatal:closing>=4.25,obstacle:h};
  if(!best||hit.closingSpeed>best.closingSpeed)best=hit;
 }
 return best;
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function resolvePracticeMotion(old,b,intent,dt,colliders=COURSE_COLLIDERS){
 if(b.crash)return {bike:{...b,speed:0,recovery:null},contact:null};
 let hit=practiceCollision(old,b,colliders);
 // At a true mesh edge, hold an outward attempt without oscillatory position corrections.
 const limitX=WORLD_WIDTH/2-.75,loZ=-COURSE_LENGTH-23.25,hiZ=15.25;
 if(!hit&&!b.crash&&(Math.abs(b.x)>limitX||b.z<loZ||b.z>hiZ))hit={reason:'terrain-edge',fatal:false};
 if(!hit)return {bike:{...b,recovery:null},contact:null};
 if(hit.fatal)return {bike:{...b,crash:'obstacle',speed:0,recovery:null},contact:hit};
 if(hit.reason==='terrain-edge'){
  // Actual finite terrain edge: retain the last legal pose and allow rider-controlled pivot.
  // Keep the wheels at least one metre inside the mesh; never create invisible terrain.
  const x=clamp(old.x,-limitX,limitX),z=clamp(old.z,loZ,hiZ);
  const heading=old.heading+clamp((Number(intent.steer)||0)+(Number(intent.weight)||0)*.12,-1,1)*1.1*dt;
  return {bike:{...old,x,z,y:elevation(x,z)+.68,heading,speed:0,verticalSpeed:0,steer:0,lean:0,yawRate:0,rollRate:0,pitchRate:0,rotation:null,blocked:null,recovery:'terrain-edge',grounded:true},contact:hit};
 }
 // Low-energy hit: slide or stop against the actual obstacle, not the entire race.
 const h=hit.obstacle,[nx,,nz]=hit.normal,r=h.radius+.24;
 const x=clamp(h.x+nx*r,-WORLD_WIDTH/2+1,WORLD_WIDTH/2-1),z=clamp(h.z+nz*r,-COURSE_LENGTH-23,15);
 const tangentX=Math.sin(b.heading)*b.speed+nx*hit.closingSpeed;
 const tangentZ=-Math.cos(b.heading)*b.speed+nz*hit.closingSpeed;
 const tangentSpeed=Math.hypot(tangentX,tangentZ);
 // Keep the heading steerable at a stop; deflect moving glances gradually.
 const turn=tangentSpeed>.5?clamp(wrap(Math.atan2(tangentX,-tangentZ)-b.heading),-.18,.18):0;
 return {bike:{...b,x,z,y:elevation(x,z)+.68,heading:b.heading+turn,rotation:null,speed:tangentSpeed*.58,verticalSpeed:0,blocked:null,crash:null,slip:Math.max(b.slip??0,.55),recovery:'contact',distance:old.distance+Math.hypot(b.x-old.x,b.z-old.z)},contact:hit};
}
export function createPracticeProvider({backend='cannon'}={}){return backend==='cannon'?createCannonBikeProvider({surface:sample,resolve:resolvePracticeMotion}):createBikeProvider({surface:sample,resolve:resolvePracticeMotion});}
export function advancePracticeBike(old,intent,params,dt=1/60,colliders=COURSE_COLLIDERS){
 const raw=stepBike(old,intent,sample,params,dt);
 return resolvePracticeMotion(old,raw,intent,dt,colliders);
}
export function practiceTick(run,intent,dt=1/60,physicsBike=null){
 if(run.status!=='riding')return run;
 const old=run.bike;
 // The provider supplies an already resolved state; do not run the same collision or step twice.
 const state=physicsBike??advancePracticeBike(old,intent,run.params,dt).bike;
 const b={...state,crankAngle:(old.crankAngle??0)+clamp(intent.pedal||0,0,1)*Math.min(8,Math.max(1.5,old.speed*.68))*dt};
 const next=advanceRace(run,b,dt);
 if(b.crash)return {...next,status:'crashed',bike:{...b,speed:0,blocked:null}};
 return next;
}
