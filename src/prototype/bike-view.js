import * as THREE from 'three';
import high from './bike-meshes/pass-03.js';import medium from './bike-meshes/pass-02.js';import low from './bike-meshes/pass-01.js';
const records=[high,medium,low],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DEFAULT_FOV=85;
export const fovValue=v=>Number.isFinite(Number(v))&&v!==null&&v!==''?clamp(Number(v),65,95):DEFAULT_FOV;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function decodeBikeMesh(r){const p=bytes(r.p),i=bytes(r.i);if(p.length!==r.vertices*6||i.length!==r.triangles*6)throw Error('Bike mesh malformed');const pv=new DataView(p.buffer),iv=new DataView(i.buffer),positions=new Float32Array(r.vertices*3),indices=new Uint16Array(r.triangles*3);for(let j=0;j<positions.length;j++)positions[j]=pv.getInt16(j*2,true)/16000;for(let j=0;j<indices.length;j++){indices[j]=iv.getUint16(j*2,true);if(indices[j]>=r.vertices)throw Error('Bike mesh index outside bounds');}return {positions,indices};}
// Root axes agree with the physics provider. Parts keep their authored pivots
// and proportions across all LODs. The rider's own bike always uses LOD0.
export function createBikeVisual(scene){
 const root=new THREE.Group();root.name='Monadnock DH';scene.add(root);
 const groups={},pivots=high.pivots;
 const parents={'frame':null,'steer':null,'fork':'steer','front-wheel':'fork','swing':null,'rear-wheel':'swing','crank':null};
 for(const [id,parent] of Object.entries(parents)){const g=new THREE.Group();g.name=id;groups[id]=g;const p=new THREE.Vector3(...pivots[id]);if(parent)p.sub(new THREE.Vector3(...pivots[parent]));g.position.copy(p);(parent?groups[parent]:root).add(g);}
 const mats={};for(const [id,[rgb,roughness,metalness]] of Object.entries(high.palette))mats[id]=new THREE.MeshStandardMaterial({color:new THREE.Color(...rgb),roughness,metalness,flatShading:id==='tread'});
 const levels=records.map((record,lod)=>record.meshes.map(r=>{const {positions,indices}=decodeBikeMesh(r),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setIndex(new THREE.BufferAttribute(indices,1));geometry.computeVertexNormals();geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,mats[r.material]);mesh.name=`${r.part}/${r.material}/LOD${lod}`;mesh.castShadow=true;mesh.receiveShadow=true;mesh.visible=lod===0;groups[r.part].add(mesh);return mesh;}));
 let level=0;const steeringAxis=new THREE.Vector3(0,.96,.28).normalize(),swing=groups.swing,front=groups.steer,fork=groups.fork,rear=groups['rear-wheel'],wheel=groups['front-wheel'],crank=groups.crank;
 function setLOD(distance){const next=distance<10?0:distance<32?1:2;if(next!==level){for(const m of levels[level])m.visible=false;for(const m of levels[next])m.visible=true;level=next;}return level;}
 function pose(s){root.position.set(s.x,s.y??0,s.z);if(s.rotation)root.quaternion.set(s.rotation.x,s.rotation.y,s.rotation.z,s.rotation.w);else root.rotation.set(s.pitch??0,-s.heading,-s.lean,'YXZ');front.quaternion.setFromAxisAngle(steeringAxis,-s.steer);const sag=.063,fc=clamp((s.frontCompression??sag)-sag,-sag,.16),rc=clamp((s.rearCompression??sag)-sag,-sag,.16);fork.position.set(0,fc*.96,fc*.28);swing.rotation.x=-Math.asin(clamp(rc/.49,-.5,.5));rear.rotation.x=wheel.rotation.x=-s.distance/.36;crank.rotation.x=-(s.crankAngle??0);}
 return {root,groups,front,pose,setLOD,stats:()=>({level,triangles:records[level].meshes.reduce((n,r)=>n+r.triangles,0),drawCalls:levels[level].length}),dispose(){root.removeFromParent();for(const l of levels)for(const m of l)m.geometry.dispose();for(const m of Object.values(mats))m.dispose();}};
}
