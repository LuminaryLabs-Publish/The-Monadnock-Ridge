import test from 'node:test';
import assert from 'node:assert/strict';
import {SUMMIT_METERS,exposure} from '../src/prototype/summit.js';
import {center,elevation,SCENERY,ROUTE,sample,HAZARDS,newPracticeRun} from '../src/prototype/course.js';
import {newProfile} from '../src/progression/profile.js';
test('spawn at the documented summit elevation with open rocky terrain',()=>{const r=newPracticeRun('summit',newProfile());assert.equal(r.bike.x,0);assert.equal(r.bike.z,0);assert.ok(Math.abs(elevation(0,0)-SUMMIT_METERS)<.1);assert.equal(exposure(0,0),1);assert.ok(['schist','quartzite'].includes(sample(0,0).kind));assert.ok(SCENERY.trees.every(t=>-t.z>=126));});
test('summit shoulders fall away and never form the old raised trench',()=>{for(const s of [0,25,60,100,180,280]){const x=center(s);assert.ok(elevation(x-25,-s)<elevation(x,-s)-1);assert.ok(elevation(x+25,-s)<elevation(x,-s)-1);}});
test('upper slabs transition into lower woodland with compatible physical surfaces',()=>{assert.ok(HAZARDS.filter(h=>-h.z<96).every(h=>h.kind==='rock'));assert.ok(exposure(0,300)<.01);assert.equal(sample(center(290)+8,-290).kind,'forest-duff');assert.ok(ROUTE.points[0][1]-ROUTE.points.at(-1)[1]>50);});
