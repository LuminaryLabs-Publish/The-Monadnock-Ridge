import * as THREE from 'three';
import {randomStream} from './environment.js';
// Generated original textures; no external image or licensing dependency.
export function groundMaterial(){
 const n=256,rnd=randomStream(1241),height=new Float32Array(n*n);const c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=n;const cx=c.getContext('2d'),bx=b.getContext('2d'),color=cx.createImageData(n,n),bump=bx.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*Math.PI*2,v=y/n*Math.PI*2,i=y*n+x;const band=Math.abs(Math.sin(11*u+3*v+.7*Math.sin(5*v)));const h=.47+.10*Math.sin(17*u+8*v)+.10*Math.cos(29*v-11*u)+.08*Math.sin(53*u-41*v)+.13*(rnd()-.5)-.12*Math.exp(-band*band*42);height[i]=h;const j=i*4,shade=Math.round(160+70*h);color.data.set([shade,shade,shade,255],j);const q=Math.round(h*255);bump.data.set([q,q,q,255],j);}
 cx.putImageData(color,0,0);bx.putImageData(bump,0,0);const map=new THREE.CanvasTexture(c),bumpMap=new THREE.CanvasTexture(b);map.colorSpace=THREE.SRGBColorSpace;for(const t of [map,bumpMap]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(38,170);t.anisotropy=4;}return new THREE.MeshStandardMaterial({vertexColors:true,map,bumpMap,bumpScale:.055,roughness:.94,metalness:0});
}
