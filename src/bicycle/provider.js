import {stepBike} from './dynamics.js';
export const BIKE_BODY='rider-bike';
const vector=(x,y,z)=>({x,y,z});
// Product state remains portable; backend handles never escape the provider.
export function bikeBodyResult(b){
 const a=-b.heading*.5,p=(b.pitch??0)*.5,r=-(b.lean??0)*.5;
 const sy=Math.sin(a),cy=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p),sr=Math.sin(r),cr=Math.cos(r);
 return {bodyId:BIKE_BODY,position:vector(b.x,b.y??0,b.z),rotation:b.rotation??{x:sp*cy*cr+cp*sy*sr,y:cp*sy*cr-sp*cy*sr,z:cp*cy*sr-sp*sy*cr,w:cp*cy*cr+sp*sy*sr},linearVelocity:vector(Math.sin(b.heading)*b.speed,b.verticalSpeed,-Math.cos(b.heading)*b.speed),angularVelocity:vector(b.pitchRate??0,-(b.yawRate??0),-(b.rollRate??0)),grounded:b.grounded===true,tags:[b.crash??b.recovery??'ride']};
}
export function createBikeProvider({surface,collision,resolve,advance=stepBike,id='monadnock-assisted-surface'}){
 if(typeof surface!=='function')throw Error('Bike provider requires a terrain sampler');
 let state=null,params=null,request=null,frame=null,colliders=undefined,disposed=false,previousContact=null;
 return {id,version:'2',deterministic:true,capabilities:{bike:true,terrainSampling:true,rigidBodies:false,recoverableContact:typeof resolve==='function'},
  initialize(){disposed=false;},
  syncBodies(bodies){const b=bodies.find(b=>b.id===BIKE_BODY);if(!b){state=null;params=null;return;}state=structuredClone(b.state);params=structuredClone(b.params);},
  syncColliders(list){colliders=structuredClone(list);},
  submitMotionRequests(requests){request=structuredClone(requests.find(r=>r.bodyId===BIKE_BODY)?.intent??{});},
  step(tick){if(disposed||!state||!params)throw Error('Bike provider not initialized');if(!tick?.tickId)throw Error('Physics tick identity required');if(frame?.stepId===tick.tickId)return;
   const old=state,controls=request??{},raw=advance(state,controls,surface,params,tick.delta);
   let hit=null;
   if(resolve){const result=resolve(old,raw,controls,tick.delta,colliders);state=result.bike;hit=result.contact;}
   else{state=raw;hit=collision?.(old,state,colliders);if(hit&&hit.fatal!==false&&!state.crash)state={...state,crash:hit.reason,speed:0};}
   const contacts=[];
   const current=hit?.colliderId?{bodyA:BIKE_BODY,bodyB:hit.colliderId,actorId:BIKE_BODY,colliderId:hit.colliderId,point:vector(state.x,state.y??0,state.z),normal:hit.normal??[0,1,0],impulse:hit.closingSpeed!=null?hit.closingSpeed*params.mass:0,tags:[hit.reason,hit.fatal?'fatal':'recoverable']}:null;
   if(previousContact&&previousContact.colliderId!==current?.colliderId)contacts.push({...previousContact,started:false,ended:true});
   if(current)contacts.push({...current,started:previousContact?.colliderId!==current.colliderId,ended:false});
   previousContact=current;
   frame={stepId:tick.tickId,providerId:id,bodyResults:[bikeBodyResult(state)],contacts};request=null;
  },
  getFrame(){return frame&&structuredClone(frame);},getBikeState(){if(!state)throw Error('No bike body');return structuredClone(state);},
  reset(){state=null;params=null;request=null;frame=null;colliders=undefined;previousContact=null;},dispose(){this.reset();disposed=true;}
 };
}
