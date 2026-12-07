// Product-specific assisted two-wheel handling, backend-neutral fixed-step reference.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const approach=(v,target,rate,dt)=>v+clamp(target-v,-rate*dt,rate*dt);
export const BASE_BIKE=Object.freeze({wheelbase:1.22,wheelRadius:.36,mass:92,brake:9.0,grip:1,drag:.023,rolling:.18,steerRate:1.7,travel:.18,spring:19,damping:7,pedal:3.8});
export function spawnBike(x,z,heading=0){if(![x,z,heading].every(Number.isFinite))throw Error('Invalid spawn');return {x,z,y:null,heading,speed:0,verticalSpeed:0,lean:0,steer:0,frontCompression:0,rearCompression:0,distance:0,grounded:false,crash:null,slip:0,yawRate:0};}
export function steeringLimit(speed,grip,wheelbase){const lateral=9.81*Math.max(.1,grip)*.72;return Math.min(.55,Math.atan(lateral*wheelbase/Math.max(1,speed*speed)));}
export function stepBike(s,input,surface,params=BASE_BIKE,dt=1/60){
 if(!(dt>0&&dt<=1/30))throw Error('Invalid fixed step');if(s.crash)return {...s};
 const p=params,steer=clamp((Number(input.steer)||0)+(Number(input.weight)||0)*.12,-1,1),pedal=clamp(Number(input.pedal)||0,0,1),brake=clamp(Number(input.brake)||0,0,1),half=p.wheelbase/2;
 const f=[Math.sin(s.heading),-Math.cos(s.heading)],sample=(x,z)=>surface(x,z);
 const front=sample(s.x+f[0]*half,s.z+f[1]*half),rear=sample(s.x-f[0]*half,s.z-f[1]*half);
 if(!front||!rear)return {...s,blocked:'terrain-unavailable'};
 const pitch=Math.atan2(front.height-rear.height,p.wheelbase),grade=-Math.sin(pitch),friction=clamp(Math.min(front.friction??.65,rear.friction??.65)*p.grip,.12,1.35);
 // A combined tire budget: braking reserves longitudinal grip, steering uses the remainder.
 const available=9.81*friction,brakeAccel=brake*Math.min(p.brake,available*.93),driveAccel=pedal*p.pedal*(1-brake)*(1+.8*Math.max(0,1-s.speed/3));
 const longitudinal=clamp(driveAccel-brakeAccel,-available*.96,available*.96);
 const speed=clamp(s.speed+(9.81*grade+longitudinal-p.rolling-p.drag*s.speed*s.speed)*dt,0,35);
 const lateralBudget=Math.sqrt(Math.max(0,available*available-longitudinal*longitudinal));
 const steerTarget=steer*steeringLimit(speed,friction,p.wheelbase);
 const steerAngle=approach(s.steer,steerTarget,p.steerRate,dt);
 const requestedYaw=speed*Math.tan(steerAngle)/p.wheelbase;
 const requestedLateral=Math.abs(speed*requestedYaw),maxYaw=lateralBudget*.92/Math.max(speed,.5);
 // Assisted trackstand: at walking speed the rider can foot-pivot to recover.
 const pivot=steer*.85*clamp(1-speed/1.4,0,1);
 const yaw=clamp(clamp(requestedYaw,-maxYaw,maxYaw)+pivot,-maxYaw,maxYaw);
 const slipTarget=clamp((requestedLateral-lateralBudget*.85)/Math.max(available,.1),0,1);
 const slip=approach(s.slip??0,slipTarget,3.5,dt);
 const leanTarget=clamp(Math.atan2(speed*yaw,9.81),-.78,.78),lean=approach(s.lean,leanTarget,2.5,dt);
 const heading=s.heading+yaw*dt;
 // Midpoint integration avoids a direction discontinuity at the beginning of a turn.
 const mid=s.heading+yaw*dt*.5,x=s.x+Math.sin(mid)*speed*dt,z=s.z-Math.cos(mid)*speed*dt;
 const nf=sample(x+Math.sin(heading)*half,z-Math.cos(heading)*half),nr=sample(x-Math.sin(heading)*half,z+Math.cos(heading)*half);
 if(!nf||!nr)return {...s,blocked:'terrain-unavailable'};
 const target=(nf.height+nr.height)/2+p.wheelRadius+.32,oldY=s.y??((front.height+rear.height)/2+p.wheelRadius+.32);
 let vs=s.verticalSpeed+(p.spring*(target-oldY)-p.damping*s.verticalSpeed)*dt,y=oldY+vs*dt;
 const frontCompression=clamp(nf.height-front.height,0,p.travel),rearCompression=clamp(nr.height-rear.height,0,p.travel);
 const stepHeight=Math.max(nf.height-front.height,nr.height-rear.height),impact=stepHeight>p.travel+p.wheelRadius*.8&&speed>4;
 if(y<target-p.travel){y=target-p.travel;vs=Math.max(0,vs);}
 const newPitch=Math.atan2(nf.height-nr.height,p.wheelbase);
 return {...s,x,z,y,heading,speed,verticalSpeed:vs,steer:steerAngle,lean,pitch:newPitch,frontCompression,rearCompression,distance:s.distance+Math.hypot(x-s.x,z-s.z),grounded:Math.abs(y-target)<p.travel,blocked:null,crash:impact?'impact':null,slip,yawRate:yaw};
}
