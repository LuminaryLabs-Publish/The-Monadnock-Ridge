import {stepBike} from './dynamics.js';
export const BIKE_BODY='rider-bike';
const vector=(x,y,z)=>({x,y,z});
// Product state remains portable; provider-specific handles stay private.
export function bikeBodyResult(b){
 const a=-b.heading*.5;
 return {bodyId:BIKE_BODY,position:vector(b.x,b.y??0,b.z),rotation:{x:0,y:Math.sin(a),z:0,w:Math.cos(a)},linearVelocity:vector(Math.sin(b.heading)*b.speed,b.verticalSpeed,-Math.cos(b.heading)*b.speed),angularVelocity:vector(0,-(b.yawRate??0),0),grounded:b.grounded===true,tags:[b.crash??'ride']};
}
export function createBikeProvider({surface,collision,advance=stepBike,id='monadnock-assisted-surface'}){
 if(typeof surface!=='function')throw Error('Bike provider requires a terrain sampler');
 let state=null,params=null,request=null,frame=null,colliders=undefined,disposed=false;
 return {id,version:'1',deterministic:true,capabilities:{bike:true,terrainSampling:true,rigidBodies:false},
  initialize(){disposed=false;},
  syncBodies(bodies){const b=bodies.find(b=>b.id===BIKE_BODY);if(b){state=structuredClone(b.state);params=structuredClone(b.params);}},
  syncColliders(list){colliders=structuredClone(list);},
  submitMotionRequests(requests){request=requests.find(r=>r.bodyId===BIKE_BODY)?.intent??null;},
  step(tick){if(disposed||!state||!params)throw Error('Bike provider not initialized');if(frame?.stepId===tick.tickId)return;const old=state;state=advance(state,request??{},surface,params,tick.delta);const hit=collision?.(old,state,colliders);if(hit&&!state.crash)state={...state,crash:hit.reason};frame={stepId:tick.tickId,providerId:id,bodyResults:[bikeBodyResult(state)],contacts:hit?.colliderId?[{bodyA:BIKE_BODY,bodyB:hit.colliderId,actorId:BIKE_BODY,colliderId:hit.colliderId,point:vector(state.x,state.y??0,state.z),tags:[hit.reason]}]:[]};request=null;},
  getFrame(){return frame&&structuredClone(frame);},getBikeState(){if(!state)throw Error('No bike body');return structuredClone(state);},
  reset(){state=null;params=null;request=null;frame=null;colliders=undefined;},dispose(){this.reset();disposed=true;}
 };
}
