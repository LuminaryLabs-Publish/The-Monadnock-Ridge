// Product-specific ride model, not a replacement for NexusEngine physics provider.
// Fixed-step two-wheel surface sampling model; calibrated only on isolated test fixtures.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const BASE_BIKE=Object.freeze({wheelbase:1.22,wheelRadius:.36,mass:92,brake:9.0,grip:1,drag:.023,rolling:.18,steerRate:1.7,travel:.18,spring:19,damping:7,pedal:3.8});
export function spawnBike(x,z,heading=0){if(![x,z,heading].every(Number.isFinite))throw Error('Invalid spawn');return {x,z,y:null,heading,speed:0,verticalSpeed:0,lean:0,steer:0,frontCompression:0,rearCompression:0,distance:0,grounded:false,crash:null};}
export function stepBike(s,input,surface,params=BASE_BIKE,dt=1/60){
 if(!(dt>0&&dt<=1/30))throw Error('Invalid fixed step');if(s.crash)return {...s};
 const p=params,steer=clamp(Number(input.steer)||0,-1,1),pedal=clamp(Number(input.pedal)||0,0,1),brake=clamp(Number(input.brake)||0,0,1),half=p.wheelbase/2;
 const f=[Math.sin(s.heading),-Math.cos(s.heading)],sample=(x,z)=>surface(x,z);
 const front=sample(s.x+f[0]*half,s.z+f[1]*half),rear=sample(s.x-f[0]*half,s.z-f[1]*half);
 if(!front||!rear)return {...s,blocked:'terrain-unavailable'};
 const pitch=Math.atan2(front.height-rear.height,p.wheelbase),grade=-Math.sin(pitch),friction=Math.min(front.friction??.65,rear.friction??.65)*p.grip;
 const speed=clamp(s.speed+(9.81*grade+pedal*p.pedal-brake*p.brake*Math.min(1,friction)-p.rolling-p.drag*s.speed*s.speed)*dt,0,35);
 const steerAngle=s.steer+(steer*.55-s.steer)*Math.min(1,dt*p.steerRate*4),yaw=speed*Math.tan(steerAngle)/p.wheelbase;
 const lateral=Math.abs(speed*yaw),lean=clamp(Math.atan2(speed*yaw,9.81),-.95,.95),heading=s.heading+yaw*dt;
 const x=s.x+Math.sin(heading)*speed*dt,z=s.z-Math.cos(heading)*speed*dt;
 const nf=sample(x+Math.sin(heading)*half,z-Math.cos(heading)*half),nr=sample(x-Math.sin(heading)*half,z+Math.cos(heading)*half);
 if(!nf||!nr)return {...s,blocked:'terrain-unavailable'};
 const target=(nf.height+nr.height)/2+p.wheelRadius+.32,oldY=s.y??((front.height+rear.height)/2+p.wheelRadius+.32);
 let vs=s.verticalSpeed+(p.spring*(target-oldY)-p.damping*s.verticalSpeed)*dt,y=oldY+vs*dt;
 const frontCompression=clamp(nf.height-front.height,0,p.travel),rearCompression=clamp(nr.height-rear.height,0,p.travel);
 const stepHeight=Math.max(nf.height-front.height,nr.height-rear.height),impact=stepHeight>p.travel+p.wheelRadius*.8&&speed>4;
 const slip=lateral>Math.max(3,friction*9.81)*1.4&&speed>3;
 if(y<target-p.travel){y=target-p.travel;vs=Math.max(0,vs);}
 return {...s,x,z,y,heading,speed,verticalSpeed:vs,steer:steerAngle,lean,pitch,frontCompression,rearCompression,distance:s.distance+Math.hypot(x-s.x,z-s.z),grounded:Math.abs(y-target)<p.travel,blocked:null,crash:impact?'impact':slip?'loss-of-grip':null};
}
