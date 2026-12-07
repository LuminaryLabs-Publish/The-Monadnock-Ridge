// Authored development course. NOT survey-derived Monadnock geography.
import {startRace,tickRace,advanceRace} from '../race/session.js';
import {terrainDetail,surfaceAt,placements} from './environment.js';
import {summitRelief,exposure} from './summit.js';
export const COURSE_LENGTH=300, WORLD_WIDTH=76;
export const center=s=>4.2*Math.sin(s/26)+2.2*Math.sin(s/11);
export function elevation(x,z){const s=-z,d=x-center(s);return summitRelief(x,s,d)+terrainDetail(x,s,d);}
export const ROUTE=Object.freeze({id:'practice-descent-v01',name:'Monadnock summit descent — authored',points:Array.from({length:61},(_,i)=>{const s=i*5,x=center(s);return [x,elevation(x,-s),(s===0?0:-s)]})});
export const HAZARDS=Object.freeze(Array.from({length:18},(_,i)=>{const s=23+i*14.4,side=i%2?1:-1,x=center(s)+side*(2.3+(i%3)*.48);return {x,z:-s,radius:i%4===0?.48:.62,kind:exposure(x,s)<.25&&i%4===0?'root':'rock'};}));
// The rendered and collidable scenery comes from the same placement records.
export const SCENERY=placements(center,elevation,COURSE_LENGTH);
export const SCENERY_COLLIDERS=Object.freeze([...SCENERY.trees.map(t=>({...t,radius:t.height*.13*.22,kind:'tree'})),...SCENERY.rocks.filter(r=>r.radius>=.45).map(r=>({...r,kind:'scenery-rock'}))].filter(o=>Math.abs(o.x-center(-o.z))<=24+o.radius));
export function sample(x,z){const s=-z;if(s< -16||s>COURSE_LENGTH+24||Math.abs(x)>WORLD_WIDTH/2)return null;const e=.08,y=elevation(x,z),dx=(elevation(x+e,z)-elevation(x-e,z))/(2*e),dz=(elevation(x,z+e)-elevation(x,z-e))/(2*e),n=Math.hypot(dx,1,dz);return {height:y,normal:[-dx/n,1/n,-dz/n],...surfaceAt(x,s,x-center(s))};}
export const COURSE_COLLIDERS=Object.freeze([...HAZARDS,...SCENERY_COLLIDERS].map((h,i)=>({id:`course-obstacle:${i}`,kind:'sphere',radius:h.radius,x:h.x,y:elevation(h.x,h.z)+h.radius*.35,z:h.z})));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function newPracticeRun(id,profile){return startRace(id,ROUTE,profile);}
function segmentDistance(a,b,h){const dx=b.x-a.x,dz=b.z-a.z,k=dx*dx+dz*dz,t=k?clamp(((h.x-a.x)*dx+(h.z-a.z)*dz)/k,0,1):0;return Math.hypot(a.x+dx*t-h.x,a.z+dz*t-h.z);}
// Contact policy is shared between direct regression tests and the domain provider.
export function practiceCollision(old,b,colliders=COURSE_COLLIDERS){
 if(b.blocked)return {reason:'course-boundary'};
 if(b.speed>1.3){const hit=colliders.find(h=>Math.abs(h.z-b.z)<3&&segmentDistance(old,b,h)<h.radius+.22);if(hit)return {reason:'obstacle',colliderId:hit.id};}
 // A small excursion is recoverable; only the actual outer safety corridor ends the run.
 if(Math.abs(b.x-center(-b.z))>24)return {reason:'off-course'};
 return null;
}
export function practiceTick(run,intent,dt=1/60,physicsBike=null){if(run.status!=='riding')return run;const old=run.bike;const result=physicsBike?advanceRace(run,physicsBike,dt):tickRace(run,intent,sample,dt),b={...result.bike,crankAngle:(old.crankAngle??0)+clamp(intent.pedal||0,0,1)*Math.min(8,Math.max(1.5,old.speed*.68))*dt};const next={...result,bike:b};const reason=b.crash??practiceCollision(old,b)?.reason;if(reason)return {...next,status:'crashed',bike:{...b,crash:reason,speed:0,blocked:null}};return next;}
