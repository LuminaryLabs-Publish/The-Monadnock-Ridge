import * as THREE from 'three';
// Seamless multiscale mineral texture. CPU synthesis, GPU PBR; no unsupported compute shader.
export const TERRAIN_TILE_METRES=12;
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,fade=t=>t*t*(3-2*t),mod=(n,p)=>(n%p+p)%p;
function hash(x,y,seed=0){let n=(Math.imul(x+seed*31,374761393)+Math.imul(y+seed*97,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x,y,p,seed=0){const a=Math.floor(x),b=Math.floor(y),u=fade(x-a),v=fade(y-b),h=(i,j)=>hash(mod(i,p),mod(j,p),seed);return mix(mix(h(a,b),h(a+1,b),u),mix(h(a,b+1),h(a+1,b+1),u),v);}
export function mineralTexels(n=512){
 const height=new Float32Array(n*n),pigment=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n,k=j*n+i,f=(p,seed)=>noise(u*p,v*p,p,seed),warpX=f(5,2)*.45,warpY=f(5,3)*.45;
  // Warped cellular fractures outline large natural slab plates rather than repetitive sine waves.
  const p=7,x=u*p+warpX,y=v*p+warpY,ix=Math.floor(x),iy=Math.floor(y);let a=Infinity,b=Infinity;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const gx=ix+dx,gy=iy+dy,rx=gx+.20+.60*hash(mod(gx,p),mod(gy,p),11),ry=gy+.20+.60*hash(mod(gx,p),mod(gy,p),12),d=Math.hypot(x-rx,y-ry);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  const crack=Math.exp(-Math.pow((b-a)/(.024+.029*f(27,4)),2))*(.28+.72*sat((f(19,31)-.27)*2.3));
  const bed=f(4,1)*.44+f(11,9)*.30+f(27,3)*.16+f(73,7)*.10,grain=f(128,5),speck=hash(i,j,22),lichen=sat((f(17,8)*.72+f(53,6)*.28-.58)*5),quartz=sat((f(10,18)*.64+f(37,20)*.36-.69)*5);
  const fine=(grain-.5)*.11+(speck-.5)*.035;
  height[k]=.48+.16*bed+fine-.16*crack;
  const shade=sat(.66+.23*bed+.13*(grain-.5)+.065*(speck-.5)+.10*quartz-.14*crack),q=k*4;
  pigment.set([Math.round(255*sat(shade-.08*lichen)),Math.round(255*sat(shade-.025*lichen)),Math.round(255*sat(shade-.105*lichen)),255],q);
  const r=Math.round(255*sat(.82+.13*lichen-.11*quartz+.08*crack));rough.set([r,r,r,255],q);
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const get=(x,y)=>height[((y+n)%n)*n+(x+n)%n],dx=(get(i+1,j)-get(i-1,j))*1.3,dy=(get(i,j+1)-get(i,j-1))*1.3,l=Math.hypot(dx,dy,1);normal.set([Math.round(127.5*(1-dx/l)),Math.round(127.5*(1-dy/l)),Math.round(127.5*(1+1/l)),255],(j*n+i)*4);}
 return {pigment,normal,rough};
}
export function groundMaterial(){
 const n=512,{pigment,normal,rough}=mineralTexels(n);const tex=(data,colorSpace)=>{const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.colorSpace=colorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 return new THREE.MeshStandardMaterial({vertexColors:true,map:tex(pigment,THREE.SRGBColorSpace),normalMap:tex(normal,THREE.NoColorSpace),normalScale:new THREE.Vector2(.28,.28),roughnessMap:tex(rough,THREE.NoColorSpace),roughness:1,metalness:0});
}
