import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {SCENERY,HAZARDS,center,elevation} from '../src/prototype/course.js';
import {vegetationRows,terrainMeshHeight,lodLevel,LOD_NAMES} from '../src/prototype/vegetation-layout.js';
import {createVegetation,decodeModel} from '../src/prototype/vegetation.js';
import {mineralTexels,groundMaterial} from '../src/prototype/materials.js';
const rows=vegetationRows(SCENERY,elevation);
test('every instance matches actual rendered ground triangles and preserves physical scale',()=>{
 assert.equal(rows.length,2240);for(const r of rows){const h=terrainMeshHeight(r.x,r.z,elevation);assert.ok(Math.abs(r.y-h)<.023);assert.ok(Math.abs(r.y-elevation(r.x,r.z))<.13);assert.ok(r.scale>0&&Number.isFinite(r.scale));}
 assert.equal(rows.filter(r=>r.category==='tree').length,520);for(const r of rows.filter(r=>r.category==='tree'))assert.ok(Math.abs(r.x-center(-r.z))>=5.5);
});
test('LOD policy uses physical size, not artificial distance shrinking, and hysteresis prevents flicker',()=>{
 const r={x:0,z:0,scale:5,category:'tree'};assert.equal(lodLevel(r,0,0),0);assert.equal(lodLevel(r,11,0,0),0);assert.equal(lodLevel(r,13,0,0),1);assert.equal(lodLevel(r,10,0,1),1);assert.equal(lodLevel(r,8,0,1),0);assert.equal(lodLevel(r,80,0),2);assert.equal(lodLevel(r,400,0),3);
 const small={...r,scale:1};assert.equal(lodLevel(small,9,0),1);assert.equal(lodLevel(r,9,0),0);
});
for(const name of LOD_NAMES)test(`${name} has three valid decreasing-detail Blender meshes`,async()=>{
 let prev=Infinity;for(let lod=0;lod<3;lod++){const rec=(await import(`../src/prototype/meshes/${name}-${lod}.js`)).default;const d=decodeModel(rec);assert.ok(rec.triangles<prev);prev=rec.triangles;assert.ok(d.positions.every(Number.isFinite));assert.ok(d.indices.every(x=>x<rec.vertices));assert.ok(d.colors.every(x=>x>=0&&x<=1));if(['spruce','wind-spruce','birch'].includes(name)){let lo=Infinity,hi=-Infinity;for(let i=1;i<d.positions.length;i+=3){lo=Math.min(lo,d.positions[i]);hi=Math.max(hi,d.positions[i]);}assert.ok(Math.abs(lo)<.0002&&Math.abs(hi-1)<.0002);}}
});
test('actual Three.js instancing uses one visible LOD per object, updates counts and keeps scale',()=>{
 const scene=new THREE.Scene(),v=createVegetation(scene,SCENERY,elevation),m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
 let max=0;for(const z of [0,-60,-130,-200,-300]){v.update(center(-z),z);const st=v.stats();let visible=0;for(const ob of scene.children){assert.ok(ob.isInstancedMesh);assert.ok(ob.count<=ob.instanceMatrix.count);visible+=ob.count;for(let i=0;i<ob.count;i++){ob.getMatrixAt(i,m);m.decompose(p,q,s);const found=rows.find(r=>r.type===ob.name.split('/')[0]&&Math.abs(r.x-p.x)<.0001&&Math.abs(r.z-p.z)<.0001&&Math.abs(r.y-p.y)<.00015&&Math.abs(r.scale-s.x)<.0001);assert.ok(found);assert.ok(Math.abs(s.x-s.z)<.0001&&Math.abs(s.x-s.y)<.0001);}}assert.equal(visible,st.visible);assert.ok(st.drawCalls<=15);max=Math.max(max,st.triangles);}
 console.log('max sampled vegetation triangles',max);assert.ok(max<650000);v.dispose();assert.equal(scene.children.length,0);
});
test('mineral texture synthesis deterministic and compatible with real PBR material',()=>{const a=mineralTexels(64),b=mineralTexels(64);assert.deepEqual(a,b);assert.equal(a.pigment.length,64*64*4);assert.ok(a.normal.every(Number.isFinite));assert.ok(new Set(a.pigment).size>40);assert.ok(new Set(a.rough).size>20);const mat=groundMaterial();assert.ok(mat.isMeshStandardMaterial&&mat.normalMap.isDataTexture&&mat.roughnessMap.isDataTexture);assert.equal(mat.map.colorSpace,THREE.SRGBColorSpace);assert.equal(mat.normalMap.colorSpace,THREE.NoColorSpace);for(const t of [mat.map,mat.normalMap,mat.roughnessMap])t.dispose();mat.dispose();});

test('native foliage atlas has transparent leaf gaps and opaque bark; mesh UVs valid',async()=>{const {decodeAtlas}=await import('../src/prototype/vegetation.js');const a=(await import('../src/prototype/meshes/foliage-atlas.js')).default;const data=decodeAtlas(a);assert.equal(data.length,a.width*a.height*4);let clear=0,opaque=0;for(let i=3;i<data.length;i+=4){if(data[i]===0)clear++;if(data[i]===255)opaque++;}assert.ok(clear>100&&opaque>100);for(const type of LOD_NAMES)for(let i=0;i<3;i++){const r=(await import(`../src/prototype/meshes/${type}-${i}.js`)).default;assert.ok(decodeModel(r).uvs.every(x=>x>=0&&x<=1));}});
test('surrounding landscape shares playable boundaries and provides continuous varied distant relief',async()=>{const {apronHeight,landscapeGrid}=await import('../src/prototype/landscape.js');for(const z of [-324,-100,16])for(const x of [-38,0,38])assert.equal(apronHeight(x,z,elevation),elevation(x,z));assert.ok(Math.abs(apronHeight(38.00001,-100,elevation)-elevation(38,-100))<.01);const g=landscapeGrid();assert.equal(g.xs[0],-12000);assert.equal(g.xs.at(-1),12000);assert.equal(g.zs[0],-12000);assert.equal(g.zs.at(-1),12000);assert.ok(g.xs.every((x,i)=>!i||x>g.xs[i-1]));assert.ok(g.zs.every((z,i)=>!i||z>g.zs[i-1]));assert.ok(Math.abs(apronHeight(4000,-5000,elevation)-apronHeight(-4000,5000,elevation))>1);});
