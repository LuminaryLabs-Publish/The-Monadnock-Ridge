// Continuous illustrative Monadnock surroundings. NOT surveyed topography.
// Near playable terrain is unchanged; the nonuniform apron uses exact shared boundaries.
import {smooth} from './summit.js';
const lerp=(a,b,t)=>a+(b-a)*t,hash=(x,z)=>{let n=(Math.imul(x,374761393)+Math.imul(z,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
export function terrainNoise(x,z,scale){const u=x/scale,v=z/scale,i=Math.floor(u),j=Math.floor(v),a=smooth(0,1,u-i),b=smooth(0,1,v-j);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b);}
export function outsidePlayable(x,z){return Math.hypot(Math.max(0,Math.abs(x)-38),Math.max(0,z-16,-324-z));}
export function apronHeight(x,z,elevation){const d=outsidePlayable(x,z);if(d===0)return elevation(x,z);const broad=terrainNoise(x,z,2200),mid=terrainNoise(x+871,z-423,720),small=terrainNoise(x-222,z+1234,260),local=terrainNoise(x,z,90);const lower=285+220*broad+105*mid+40*small+10*local;return lerp(elevation(x,z),lower,smooth(0,1500,d));}
export function apronTint(x,z,near,THREE){const d=outsidePlayable(x,z);const field=terrainNoise(x,z,130),wood=terrainNoise(x+72,z+111,390),meadow=terrainNoise(x-55,z+450,75),base=new THREE.Color(0x405940).lerp(new THREE.Color(0x71815a),smooth(.28,.82,field));base.lerp(new THREE.Color(0x344b38),smooth(.35,.82,wood)*.52);base.lerp(new THREE.Color(0x9a996b),smooth(.73,.95,meadow)*.40);return near.clone().lerp(base,smooth(65,850,d));}
function extend(start,end){const out=[];let p=start,step=2;while(p<end){p=Math.min(end,p+step);out.push(p);step=Math.min(260,step*1.15);}return out;}
export function landscapeGrid(){const extent=12000;return {xs:[...extend(38,extent).reverse().map(x=>-x),...Array.from({length:153},(_,i)=>-38+i*.5),...extend(38,extent)],zs:[...extend(324,extent).reverse().map(x=>-x),...Array.from({length:681},(_,i)=>-324+i*.5),...extend(16,extent)]};}
