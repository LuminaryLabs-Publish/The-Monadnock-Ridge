import * as THREE from 'three';
import {LOD_NAMES,vegetationRows,lodLevel} from './vegetation-layout.js';
import atlas from './meshes/foliage-atlas.js';
import model00 from './meshes/spruce-0.js';
import model01 from './meshes/spruce-1.js';
import model02 from './meshes/spruce-2.js';
import model10 from './meshes/wind-spruce-0.js';
import model11 from './meshes/wind-spruce-1.js';
import model12 from './meshes/wind-spruce-2.js';
import model20 from './meshes/birch-0.js';
import model21 from './meshes/birch-1.js';
import model22 from './meshes/birch-2.js';
import model30 from './meshes/heath-0.js';
import model31 from './meshes/heath-1.js';
import model32 from './meshes/heath-2.js';
import model40 from './meshes/slab-0.js';
import model41 from './meshes/slab-1.js';
import model42 from './meshes/slab-2.js';
const records={'spruce': [model00,model01,model02],'wind-spruce': [model10,model11,model12],'birch': [model20,model21,model22],'heath': [model30,model31,model32],'slab': [model40,model41,model42]};
// Decodes the indexed geometry generated from the actual native Blender mesh.
export function decodeModel(record){
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const p=bytes(record.positions),c=bytes(record.colors),i=bytes(record.indices),u=bytes(record.uvs),pv=new DataView(p.buffer),iv=new DataView(i.buffer),uv=new DataView(u.buffer);
 if(p.length!==record.vertices*6||c.length!==record.vertices*3||i.length!==record.triangles*6||u.length!==record.vertices*4)throw Error('Vegetation mesh size mismatch');
 const positions=new Float32Array(record.vertices*3),colors=new Float32Array(c.length),indices=new Uint16Array(record.triangles*3),uvs=new Float32Array(record.vertices*2);
 for(let k=0;k<positions.length;k++){positions[k]=pv.getInt16(k*2,true)/8192;colors[k]=c[k]/255;}
 for(let k=0;k<indices.length;k++){indices[k]=iv.getUint16(k*2,true);if(indices[k]>=record.vertices)throw Error('Vegetation index out of bounds');}
 for(let k=0;k<uvs.length;k++)uvs[k]=uv.getUint16(k*2,true)/65535;
 return {positions,colors,indices,uvs};
}
function geometry(record){const {positions,colors,indices,uvs}=decodeModel(record),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.setAttribute('uv',new THREE.BufferAttribute(uvs,2));g.setIndex(new THREE.BufferAttribute(indices,1));g.computeVertexNormals();g.computeBoundingSphere();return g;}
// Palette/RLE decodes the same authored RGBA atlas embedded in the Blender project.
export function decodeAtlas(record=atlas){const runs=Uint8Array.from(atob(record.runs),c=>c.charCodeAt(0)),data=new Uint8Array(record.width*record.height*4);let p=0;if(runs.length%2)throw Error('Foliage atlas malformed');for(let i=0;i<runs.length;i+=2){const n=runs[i],color=record.palette[runs[i+1]];if(!n||!color||p+n*4>data.length)throw Error('Foliage atlas overflow');for(let j=0;j<n;j++){data.set(color,p);p+=4;}}if(p!==data.length)throw Error('Foliage atlas incomplete');return data;}
function foliageMap(){const t=new THREE.DataTexture(decodeAtlas(),atlas.width,atlas.height,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
export function createVegetation(scene,population,elevation){
 const rows=vegetationRows(population,elevation),groups=new Map(),dummy=new THREE.Object3D(),tint=new THREE.Color(),states=new Int8Array(rows.length);states.fill(-1);
 const map=foliageMap(),foliage=new THREE.MeshStandardMaterial({vertexColors:true,map,alphaTest:.28,roughness:.91,metalness:0,side:THREE.DoubleSide}),stone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:0,flatShading:true});
 for(const type of LOD_NAMES){const capacity=rows.filter(r=>r.type===type).length;for(let lod=0;lod<3;lod++){const g=geometry(records[type][lod]),m=new THREE.InstancedMesh(g,type==='slab'?stone:foliage,capacity);m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.castShadow=lod===0&&type!=='heath';m.receiveShadow=true;m.frustumCulled=false;m.name=`${type}/LOD${lod}`;scene.add(m);groups.set(`${type}:${lod}`,m);}}
 let lastX=Infinity,lastZ=Infinity,stats={};
 function update(x,z){if(Math.hypot(x-lastX,z-lastZ)<1.4)return;lastX=x;lastZ=z;for(const m of groups.values())m.count=0;let triangles=0,visible=0,levels=[0,0,0];
  rows.forEach((r,i)=>{const lod=lodLevel(r,x,z,states[i]);states[i]=lod;if(lod===3)return;const m=groups.get(`${r.type}:${lod}`),n=m.count++;dummy.position.set(r.x,r.y,r.z);dummy.rotation.set(0,r.rotation??0,0);dummy.scale.setScalar(r.scale);dummy.updateMatrix();m.setMatrixAt(n,dummy.matrix);tint.setScalar(.80+.20*(r.tone??.5));m.setColorAt(n,tint);triangles+=records[r.type][lod].triangles;visible++;levels[lod]++;});
  for(const m of groups.values()){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  stats={triangles,visible,levels,drawCalls:[...groups.values()].filter(m=>m.visible).length};
 }
 update(0,0);return {update,stats:()=>({...stats,levels:[...stats.levels]}),dispose(){for(const m of groups.values()){scene.remove(m);m.geometry.dispose();m.dispose();}map.dispose();foliage.dispose();stone.dispose();}};
}
