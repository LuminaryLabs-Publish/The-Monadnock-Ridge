// Export only the environment's exact terrain and placement data for Blender art review.
// This does not replace or execute the game's browser renderer.
import fs from 'node:fs';import * as THREE from 'three';
import {COURSE_LENGTH,WORLD_WIDTH,center,elevation,HAZARDS,SCENERY} from '../../src/prototype/course.js';
import {surfaceAt} from '../../src/prototype/environment.js';
import {exposure,SUMMIT_METERS,smooth} from '../../src/prototype/summit.js';
import {vegetationRows,lodLevel} from '../../src/prototype/vegetation-layout.js';
import {mineralTexels} from '../../src/prototype/materials.js';
import {apronHeight,apronTint,landscapeGrid} from '../../src/prototype/landscape.js';
const out=process.argv[2];
const dirt=new THREE.Color(0x987955),grass=new THREE.Color(0x495335),schist=new THREE.Color(0x8c9190),quartzite=new THREE.Color(0xbabbb4),duff=new THREE.Color(0x5f503c);
function terrainColor(x,s){const d=Math.abs(x-center(s)),kind=surfaceAt(x,s,x-center(s)).kind,rock=exposure(x,s);let c=grass.clone().lerp(dirt,1-THREE.MathUtils.smoothstep(d,2,4));if(kind==='schist'||kind==='quartzite')c.copy(kind==='schist'?schist:quartzite);else if(d>3.6)c.lerp(duff,.3+.22*Math.sin(x*.32+s*.1));c.lerp(schist,rock*.20);if(kind==='schist'||kind==='quartzite')c.lerp(dirt,(1-THREE.MathUtils.smoothstep(d,1.1,2.3))*.13);return c.multiplyScalar(.91+.065*Math.sin(x*.13+s*.085)+.025*Math.cos(x*.37-s*.18));}
const terrain=new THREE.PlaneGeometry(WORLD_WIDTH,COURSE_LENGTH+40,152,680);terrain.rotateX(-Math.PI/2);terrain.translate(0,0,-154);const pos=terrain.attributes.position,vertices=[],colors=[];for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);vertices.push([x,-z,elevation(x,z)-SUMMIT_METERS]);colors.push(terrainColor(x,-z).toArray());}
const indices=Array.from(terrain.index.array),faces=[];for(let i=0;i<indices.length;i+=3)faces.push(indices.slice(i,i+3));
const {xs,zs}=landscapeGrid();const av=[],ac=[],af=[],lookup=new Map();
function vertex(i,j){const key=j*xs.length+i;if(lookup.has(key))return lookup.get(key);const x=xs[i],z=zs[j],y=apronHeight(x,z,elevation),tint=apronTint(x,z,terrainColor(x,-z),THREE),id=av.length;av.push([x,-z,y-SUMMIT_METERS]);ac.push(tint.toArray());lookup.set(key,id);return id;}
for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){if(xs[i]>=-38&&xs[i+1]<=38&&zs[j]>=-324&&zs[j+1]<=16)continue;const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),d=vertex(i+1,j+1);af.push([a,c,b],[b,c,d]);}
const rows=vegetationRows({...SCENERY,rocks:[...SCENERY.rocks,...HAZARDS.filter(h=>h.kind!=='root').map((h,i)=>({...h,rotation:i*2.399,tone:.65}))]},elevation).map(r=>({...r,y:r.y-SUMMIT_METERS}));
const cameras=[{id:'summit',x:center(9),z:-9,y:elevation(center(9),-9)-SUMMIT_METERS+1.85},{id:'woodland',x:center(195),z:-195,y:elevation(center(195),-195)-SUMMIT_METERS+1.85}].map(c=>({...c,levels:rows.map(r=>lodLevel(r,c.x,c.z))}));
const tex=mineralTexels(512);fs.writeFileSync(out,JSON.stringify({vertices,colors,faces,apron:{vertices:av,colors:ac,faces:af},rows,cameras,tex:{pigment:Buffer.from(tex.pigment).toString('base64'),normal:Buffer.from(tex.normal).toString('base64'),rough:Buffer.from(tex.rough).toString('base64')}}));
