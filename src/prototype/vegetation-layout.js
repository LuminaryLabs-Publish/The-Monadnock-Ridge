// Pure scene placement/LOD policy, independent of rendering or physics state.
import {exposure} from './summit.js';
export const LOD_NAMES=['spruce','wind-spruce','birch','heath','slab'];
export function terrainMeshHeight(x,z,elevation){
 // Matches PlaneGeometry's indexed triangles, 0.5 m cells, after rotateX(-PI/2).
 const x0=Math.floor((x+38)*2)/2-38,z0=Math.floor((z+324)*2)/2-324;
 const u=(x-x0)*2,v=(z-z0)*2,a=elevation(x0,z0),b=elevation(x0,z0+.5),d=elevation(x0+.5,z0),c=elevation(x0+.5,z0+.5);
 return u+v<=1?a+(d-a)*u+(b-a)*v:c+(b-c)*(1-u)+(d-c)*(1-v);
}
export function vegetationRows(population,elevation){
 const ground=r=>terrainMeshHeight(r.x,r.z,elevation),rows=[];
 for(const t of population.trees){const upper=exposure(t.x,-t.z);const type=t.type==='birch'&&t.tone<.25?'birch':upper>.32?'wind-spruce':'spruce';rows.push({...t,type,y:ground(t)-.022,scale:t.height,category:'tree'});}
 for(const r of population.rocks)rows.push({...r,type:'slab',y:ground(r),scale:r.radius,category:'rock'});
 for(const r of population.understory)rows.push({...r,type:'heath',y:ground(r)-.012,scale:r.size,category:'shrub'});
 return rows;
}
export function lodLevel(row,x,z,previous=-1){
 const d=Math.hypot(row.x-x,row.z-z),scale=Math.max(.15,row.scale),tree=row.category==='tree';
 // Distance / physical size: small assets need less detail, not a reduced world-space scale.
 const near=tree?Math.min(18,Math.max(7,scale*2.1)):Math.min(12,Math.max(3,scale*12));
 const middle=near*(tree?2.3:2.5),far=tree?320:Math.min(75,Math.max(15,scale*55));
 const edges=[near,middle,far],h=.12;
 let target=d<near?0:d<middle?1:d<far?2:3;
 if(previous>=0&&previous<3&&target>previous&&d<edges[previous]*(1+h))target=previous;
 if(previous>0&&previous<=3&&target<previous&&d>edges[previous-1]*(1-h))target=previous;
 return target;
}
