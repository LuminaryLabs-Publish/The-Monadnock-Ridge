import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENERY,SCENERY_COLLIDERS,center,elevation,sample,newPracticeRun,practiceTick,COURSE_LENGTH} from '../src/prototype/course.js';
import {placements} from '../src/prototype/environment.js';
import {newProfile} from '../src/progression/profile.js';

test('deterministic vegetation and rock population, clear main riding corridor',()=>{
 assert.deepEqual(placements(center,elevation,COURSE_LENGTH),SCENERY);
 assert.equal(SCENERY.trees.length,520);assert.equal(SCENERY.rocks.length,220);assert.equal(SCENERY.understory.length,1500);
 assert.ok(SCENERY.trees.every(t=>Math.abs(t.x-center(-t.z))>=5.5&&Number.isFinite(t.y)));
 assert.ok(SCENERY.rocks.every(r=>Math.abs(r.x-center(-r.z))-r.radius>2.4));
});
test('material samples have finite upward normals and bounded physical coefficients',()=>{
 const kinds=new Set();for(let s=0;s<=300;s+=2)for(const d of [-6,0,6]){const q=sample(center(s)+d,-s);assert.ok(Number.isFinite(q.height));assert.ok(q.normal[1]>0);assert.ok(Math.abs(Math.hypot(...q.normal)-1)<1e-10);assert.ok(q.friction>0&&q.friction<=1);kinds.add(q.kind);}
 assert.deepEqual([...kinds].sort(),['forest-duff','packed-dirt','quartzite','schist']);
});
test('solid decorative rocks and trees within playable shoulder cause collision',()=>{
 for(const kind of ['tree','scenery-rock']){const h=SCENERY_COLLIDERS.find(x=>x.kind===kind&&x.z<-20&&x.z>-270);assert.ok(h);let r=newPracticeRun(kind,newProfile());r={...r,bike:{...r.bike,x:h.x,z:h.z+.1,heading:0,speed:5,y:elevation(h.x,h.z+.1)+.68}};const hit=practiceTick(r,{});assert.equal(hit.status,'crashed');assert.equal(hit.bike.crash,'obstacle');}
});
test('crank cadence advances under pedal input and holds while coasting',()=>{
 let r=newPracticeRun('cadence',newProfile());for(let i=0;i<90;i++)r=practiceTick(r,{pedal:.5});assert.ok(r.bike.crankAngle>0);let angle=r.bike.crankAngle;for(let i=0;i<15;i++)r=practiceTick(r,{});assert.equal(r.bike.crankAngle,angle);assert.equal(r.status,'riding');
});
