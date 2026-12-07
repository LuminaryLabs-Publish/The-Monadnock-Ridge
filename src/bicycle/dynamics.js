// Product-owned, fixed-step assisted bicycle provider. No Cannon-es solver is claimed.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const approach=(v,target,rate,dt)=>v+clamp(target-v,-rate*dt,rate*dt);
const G=9.81;
export const BASE_BIKE=Object.freeze({wheelbase:1.22,wheelRadius:.36,mass:92,brake:9,grip:1,drag:.023,rolling:.18,steerRate:1.7,travel:.18,spring:19,damping:7,pedal:3.8});
export function spawnBike(x,z,heading=0){if(![x,z,heading].every(Number.isFinite))throw Error('Invalid spawn');return {x,z,y:null,heading,speed:0,verticalSpeed:0,lean:0,steer:0,frontCompression:0,rearCompression:0,distance:0,grounded:false,crash:null,slip:0,yawRate:0,rollRate:0,pitchRate:0,riderWeight:0,frontContact:false,rearContact:false,airTime:0};}
export function steeringLimit(speed,grip,wheelbase){return Math.min(.55,Math.atan(G*Math.max(.1,grip)*.72*wheelbase/Math.max(1,speed*speed)));}
function normal(g){const n=g.normal??[0,1,0],l=Math.hypot(...n);return l>1e-8?n.map(x=>x/l):[0,1,0];}
// Each wheel provides a separate compressive-only spring/damper force. The
// neutral ride datum is the old .68 m chassis height, at 35% travel sag.
export function axleSupport(ground,y,pitch,verticalSpeed,pitchRate,sign,p){
 const half=p.wheelbase/2,sag=p.travel*.35,offset=sign*half*Math.sin(pitch),normalY=Math.max(.15,normal(ground)[1]);
 const neutral=ground.height+p.wheelRadius+.32,compression=clamp(sag+neutral-y-offset,0,p.travel);
 const rate=verticalSpeed+sign*half*Math.cos(pitch)*pitchRate;
 const k=p.mass*G/(2*sag)*(p.spring/19),damp=2*Math.sqrt(k*p.mass*.5)*.70*(p.damping/7);
 const load=compression>0?clamp(k*compression-damp*rate,0,p.mass*G*3)*normalY:0;
 return {compression,load,contact:compression>1e-5,limit:neutral+sag-p.travel-offset};
}
export function stepBike(s,input,surface,params=BASE_BIKE,dt=1/60,integrate=null){
 if(!(dt>0&&dt<=1/30))throw Error('Invalid fixed step');if(s.crash)return {...s};
 const p=params,weight=clamp(Number(input.weight)||0,-1,1),steer=clamp(Number(input.steer)||0,-1,1),pedal=clamp(Number(input.pedal)||0,0,1),brake=clamp(Number(input.brake)||0,0,1),half=p.wheelbase/2;
 const f=[Math.sin(s.heading),-Math.cos(s.heading)],front=surface(s.x+f[0]*half,s.z+f[1]*half),rear=surface(s.x-f[0]*half,s.z-f[1]*half);
 if(!front||!rear)return {...s,blocked:'terrain-unavailable'};
 const surfacePitch=Math.atan2(front.height-rear.height,p.wheelbase),pitch0=s.y==null?surfacePitch:(s.pitch??surfacePitch),pr=s.pitchRate??0;
 const oldY=s.y??((front.height+rear.height)/2+p.wheelRadius+.32),oldV=s.verticalSpeed??0;
 const beforeF=axleSupport(front,oldY,pitch0,oldV,pr,1,p),beforeR=axleSupport(rear,oldY,pitch0,oldV,pr,-1,p),supported=beforeF.contact||beforeR.contact;
 const grade=supported?-Math.sin(surfacePitch):0,friction=clamp(Math.min(front.friction??.65,rear.friction??.65)*p.grip,.12,1.35);
 const available=supported?G*friction:0,brakeAccel=brake*Math.min(p.brake,available*.93),driveAccel=pedal*p.pedal*(1-brake)*(1+.8*Math.max(0,1-s.speed/3));
 const longitudinal=clamp(driveAccel-brakeAccel,-available*.96,available*.96),speed=clamp(s.speed+(G*grade+longitudinal-(supported?p.rolling:0)-p.drag*s.speed*s.speed)*dt,0,35);
 const lateralBudget=Math.sqrt(Math.max(0,available*available-longitudinal*longitudinal));
 const riderWeight=approach(s.riderWeight??0,weight,3.2,dt);
 // Rider lean is an independent COM shift; a small automatic bar correction
 // is retained for accessibility and compatibility with the previous controls.
 const steerTarget=clamp(steer+riderWeight*.12,-1,1)*steeringLimit(speed,friction,p.wheelbase),steerAngle=approach(s.steer,steerTarget,p.steerRate,dt);
 const requestedYaw=speed*Math.tan(steerAngle)/p.wheelbase+riderWeight*.20*clamp(speed/4,0,1),requestedLateral=Math.abs(speed*requestedYaw),maxYaw=lateralBudget*.92/Math.max(speed,.5);
 const pivot=steer*.85*clamp(1-speed/1.4,0,1),yaw=supported?clamp(requestedYaw+pivot,-maxYaw,maxYaw):(s.yawRate??0)*Math.exp(-1.5*dt);
 const slip=approach(s.slip??0,clamp((requestedLateral-lateralBudget*.85)/Math.max(available,.1),0,1),3.5,dt);
 let heading=s.heading+yaw*dt;const mid=s.heading+yaw*dt*.5;let x=s.x+Math.sin(mid)*speed*dt,z=s.z-Math.cos(mid)*speed*dt;
 const nf=surface(x+Math.sin(heading)*half,z-Math.cos(heading)*half),nr=surface(x-Math.sin(heading)*half,z+Math.cos(heading)*half);if(!nf||!nr)return {...s,blocked:'terrain-unavailable'};
 const n1=normal(nf),n2=normal(nr),nx=(n1[0]+n2[0])*.5,ny=(n1[1]+n2[1])*.5,nz=(n1[2]+n2[2])*.5;
 const terrainBank=Math.atan2(-(nx*Math.cos(heading)+nz*Math.sin(heading)),ny);
 const targetLean=clamp(Math.atan2(speed*yaw,G)+riderWeight*.42-(supported?terrainBank*.55:0),-.78,.78);
 const rollRate=clamp((s.rollRate??0)+(18*(targetLean-s.lean)-8*(s.rollRate??0))*dt,-2.5,2.5);let lean=clamp(s.lean+rollRate*dt,-.78,.78);
 const targetPitch=Math.atan2(nf.height-nr.height,p.wheelbase),nextPitchRate=clamp(pr+(supported?26*(targetPitch-pitch0)-9*pr: -1.2*pr)*dt,-2.5,2.5);let pitch=clamp(pitch0+nextPitchRate*dt,-1.15,1.15);
 const a=axleSupport(nf,oldY,pitch,oldV,nextPitchRate,1,p),b=axleSupport(nr,oldY,pitch,oldV,nextPitchRate,-1,p);
 let vs,y,rotation=null;
 if(integrate){const body=integrate({state:s,params:p,dt,oldY,oldV,pitch0,heading,pitch,lean,vx:Math.sin(mid)*speed,vz:-Math.cos(mid)*speed,load:a.load+b.load});({x,z,y,vs,heading,pitch,lean,rotation}=body);}
 else {vs=oldV+((a.load+b.load)/p.mass-G)*dt;y=oldY+vs*dt;}
 // Only the hard suspension travel limit corrects penetration. The normal
 // spring solution never pulls an airborne body down onto the ground.
 const stop=Math.max(a.limit,b.limit);if(y<stop){y=stop;vs=Math.max(0,vs);}
 const fa=axleSupport(nf,y,pitch,vs,nextPitchRate,1,p),ra=axleSupport(nr,y,pitch,vs,nextPitchRate,-1,p),grounded=fa.contact||ra.contact;
 const stepHeight=Math.max(nf.height-front.height,nr.height-rear.height),impact=stepHeight>p.travel+p.wheelRadius*.8&&speed>4&&supported;
 return {...s,x,z,y,heading,speed,verticalSpeed:vs,steer:steerAngle,lean,pitch,rollRate,pitchRate:nextPitchRate,riderWeight,terrainBank,frontCompression:fa.compression,rearCompression:ra.compression,frontContact:fa.contact,rearContact:ra.contact,frontLoad:fa.load,rearLoad:ra.load,distance:s.distance+Math.hypot(x-s.x,z-s.z),grounded,rotation,airTime:grounded?0:(s.airTime??0)+dt,blocked:null,crash:impact?'impact':null,slip,yawRate:yaw};
}
