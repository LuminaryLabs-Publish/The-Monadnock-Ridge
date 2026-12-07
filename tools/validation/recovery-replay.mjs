// Diagnostic recording of actual game simulation, not the browser renderer.
import fs from 'node:fs';
import {newPracticeRun,practiceTick,createPracticeProvider,COURSE_COLLIDERS,COURSE_LENGTH,WORLD_WIDTH,center,elevation,HAZARDS} from '../../src/prototype/course.js';
import {newProfile} from '../../src/progression/profile.js';
import {BIKE_BODY} from '../../src/bicycle/provider.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dt=1/60;
let run=newPracticeRun('recorded-recovery-v05',newProfile());
const provider=createPracticeProvider();provider.initialize();provider.syncBodies([{id:BIKE_BODY,state:run.bike,params:run.params}]);provider.syncColliders(COURSE_COLLIDERS);
const frames=[];
const script=i=>{if(i<=140)return {stage:'Accelerate from summit',pedal:1};if(i<=400)return {stage:'Hold hard right steering',steer:1,pedal:.4};if(i<=640)return {stage:'Brake and countersteer',brake:1,steer:-1};const b=run.bike,s=-b.z,look=3.5+b.speed*.55,goal=Math.atan2(center(Math.min(COURSE_LENGTH,s+look))-b.x,Math.min(COURSE_LENGTH,s+look)-s),e=Math.atan2(Math.sin(goal-b.heading),Math.cos(goal-b.heading));return {stage:'Rejoin trail and descend',steer:clamp(e*2.8,-1,1),pedal:b.speed<6.3&&Math.abs(e)<.8?.55:0,brake:Math.abs(e)>.8?1:b.speed>7.2?.55:0};};
for(let i=1;i<=6000&&run.status==='riding';i++){const input=script(i);provider.submitMotionRequests([{id:'ride-intent',bodyId:BIKE_BODY,intent:input}]);provider.step({tickId:`tick:${i}`,delta:dt});run=practiceTick(run,input,dt,provider.getBikeState());const frame=provider.getFrame();if(i%2===0||run.status!=='riding')frames.push({tick:i,time:run.elapsed,status:run.status,progress:run.progress,bike:run.bike,input,provider:frame.providerId,step:frame.stepId,contacts:frame.contacts});}
if(run.status!=='finished')throw Error(JSON.stringify(run));
const data={source:'V0.5 recovery candidate',base:'cb89447ce5064dbd31adf33f0253378836985da7',mode:'scripted actual fixed-step simulation replay; no browser or Cannon-es runtime',stepHz:60,recordHz:30,width:WORLD_WIDTH,length:COURSE_LENGTH,route:Array.from({length:301},(_,i)=>[center(i),-i,elevation(center(i),-i)]),colliders:COURSE_COLLIDERS,frames};
fs.writeFileSync(process.argv[2]??'recovery-trace.json',JSON.stringify(data));console.log(JSON.stringify({status:run.status,elapsed:run.elapsed,distance:run.bike.distance,progress:run.progress,frames:frames.length,edgeFrames:frames.filter(x=>x.bike.recovery==='terrain-edge').length,maxShoulder:Math.max(...frames.map(f=>Math.abs(f.bike.x-center(-f.bike.z))))}));
