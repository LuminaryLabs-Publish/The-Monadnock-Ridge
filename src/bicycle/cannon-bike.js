import * as C from '../vendor/cannon-es.js';
import {stepBike} from './dynamics.js';
import {createBikeProvider} from './provider.js';
const G=9.81,vec=(x=0,y=0,z=0)=>new C.Vec3(x,y,z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Authoritative rigid-body integrator. Wheel contact queries use Cannon's
// heightfield triangles; suspension loads and assisted steering are game laws.
// No RaycastVehicle four-wheel assumptions or second authoritative body step.
export function createCannonAdvance(surface,{minX=-38,maxX=38,minZ=-324,maxZ=16,spacing=.5}={}){
 const origin=surface(minX,maxZ)?.height;if(!Number.isFinite(origin))throw Error('Cannon terrain origin unavailable');
 const grid=Array.from({length:Math.round((maxX-minX)/spacing)+1},(_,i)=>Array.from({length:Math.round((maxZ-minZ)/spacing)+1},(_,j)=>{const q=surface(minX+i*spacing,maxZ-j*spacing);if(!q)throw Error('Cannon heightfield incomplete');return q.height-origin;}));
 const world=new C.World({gravity:vec(0,-G,0)});world.allowSleep=false;world.solver.iterations=12;
 const field=new C.Heightfield(grid,{elementSize:spacing});const ground=new C.Body({mass:0,shape:field});ground.position.set(minX,origin,maxZ);ground.quaternion.setFromEuler(-Math.PI/2,0,0);world.addBody(ground);
 const normal=vec(),forward=vec(0,0,-1),right=vec(1,0,0),up=vec(0,1,0);let body=null,mass=0;
 // Exact triangles from the authored .5 m visual grid. Explicit wheel
 // springs own the contact forces; the rider chassis has no duplicate ground
 // collision constraint. Gameplay obstacles retain the existing swept policy.
 function query(x,z){const q=surface(x,z);if(!q)return null;const u=x-minX,v=maxZ-z;field.getNormalAt(u,v,true,normal);return {...q,height:origin+field.getHeightAt(u,v,true),normal:[normal.x,normal.z,-normal.y]};}
 function integrate({state:s,params:p,dt,oldY,oldV,pitch0,heading,pitch,lean,vx,vz,load}){
  if(!body||mass!==p.mass){if(body)world.removeBody(body);mass=p.mass;body=new C.Body({mass,shape:new C.Box(vec(.13,.26,.48)),linearDamping:0,angularDamping:0,allowSleep:false,collisionFilterMask:0});world.addBody(body);}
  // Portable state is synchronized before a step (including collision recovery).
  // The body advances only through world.step. No post-step teleport except the
  // same explicit bottom-out and boundary safety policy as the reference.
  body.position.set(s.x,oldY,s.z);body.velocity.set(Math.sin(s.heading)*s.speed,oldV,-Math.cos(s.heading)*s.speed);body.quaternion.setFromEuler(pitch0,-s.heading,-s.lean,'YXZ');body.updateInertiaWorld(true);body.aabbNeedsUpdate=true;
  const desired=new C.Quaternion();desired.setFromEuler(pitch,-heading,-lean,'YXZ');const delta=desired.mult(body.quaternion.inverse());if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
  // Assisted angular motor: the target roll/pitch/yaw rates are controlled,
  // but Cannon integrates the body quaternion and rigid-body translation.
  const factor=2/(Math.max(1e-8,delta.w)*dt);body.angularVelocity.set(delta.x*factor,delta.y*factor,delta.z*factor);
  body.force.set(mass*(vx-body.velocity.x)/dt,load,mass*(vz-body.velocity.z)/dt);body.torque.setZero();world.step(dt);
  const f=body.quaternion.vmult(forward),r=body.quaternion.vmult(right),u=body.quaternion.vmult(up),h=Math.atan2(f.x,-f.z);const actualHeading=s.heading+wrap(h-s.heading);
  return {x:body.position.x,z:body.position.z,y:body.position.y,vs:body.velocity.y,heading:actualHeading,pitch:Math.atan2(f.y,Math.hypot(f.x,f.z)),lean:-Math.atan2(r.y,u.y),rotation:{x:body.quaternion.x,y:body.quaternion.y,z:body.quaternion.z,w:body.quaternion.w}};
 }
 return {query,advance:(s,input,_surface,params,dt)=>stepBike(s,input,query,params,dt,integrate),get stepCount(){return world.stepnumber;},dispose(){if(body)world.removeBody(body);body=null;world.removeBody(ground);}};
}
export function createCannonBikeProvider({surface,resolve,bounds}){
 let backend=null;
 const provider=createBikeProvider({surface,resolve,id:'monadnock-cannon-es-0.20.0',advance:(s,input,_surface,p,dt)=>{backend??=createCannonAdvance(surface,bounds);return backend.advance(s,input,surface,p,dt);}});
 const reset=provider.reset.bind(provider),dispose=provider.dispose.bind(provider);
 provider.capabilities={bike:true,rigidBodies:true,heightfield:true,independentWheelSprings:true,assistedAngularMotor:true,recoverableContact:true,backend:'cannon-es@0.20.0'};
 provider.reset=()=>{backend?.dispose();backend=null;reset();};provider.dispose=()=>{backend?.dispose();backend=null;dispose();};provider.getSolverStepCount=()=>backend?.stepCount??0;
 return provider;
}
