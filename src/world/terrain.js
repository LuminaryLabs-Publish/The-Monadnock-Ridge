// Product adapter: samples measured DEM payloads; never generates missing geography.
export class Terrain {
  constructor(index, cells = new Map()) {
    if (!Number.isInteger(index?.grid?.columns) || !Number.isInteger(index?.grid?.rows)) throw Error('Invalid world index');
    this.index = index; this.cells = cells;
    this.lookup = new Map(index.cells.map(c => [`${c.column},${c.row}`, c]));
  }
  cellAt(x,z) {
    const size=this.index.grid.cell_size_m;
    return this.lookup.get(`${Math.floor(x/size)},${Math.floor(-z/size)}`);
  }
  sample(x,z) {
    const c=this.cellAt(x,z); if(!c) return null;
    const tile=this.cells.get(c.id); if(!tile) return null;
    const {heights,width,height,step,anchor}=tile;
    const u=(x-anchor[0])/step,v=(z-anchor[2])/step;
    if(u<0||v<0||u>width-1||v>height-1)return null;
    const i=Math.min(width-2,Math.floor(u)),j=Math.min(height-2,Math.floor(v)),a=u-i,b=v-j;
    const A=heights[j*width+i],B=heights[j*width+i+1],C=heights[(j+1)*width+i],D=heights[(j+1)*width+i+1];
    // Same diagonal as measured terrain mesh triangles (A,C,B and B,C,D).
    let y,dx,dz;
    if(a+b<=1){y=A+(B-A)*a+(C-A)*b;dx=(B-A)/step;dz=(C-A)/step;}
    else {y=D+(C-D)*(1-a)+(B-D)*(1-b);dx=(D-C)/step;dz=(D-B)/step;}
    if(![y,dx,dz].every(Number.isFinite))return null;
    const n=Math.hypot(dx,1,dz);return {height:y,normal:[-dx/n,1/n,-dz/n],gradient:[dx,dz],friction:tile.friction??0.65,cellId:c.id};
  }
}
export function decodeTile(meta,bytes) {
  const [height,width]=meta.shape??[];const step=meta.sample_spacing_m,anchor=meta.anchor_local_m;
  if(!Number.isInteger(width)||width<2||!Number.isInteger(height)||height<2||!(step>0)||anchor?.length!==3||!anchor.every(Number.isFinite)||bytes.byteLength!==width*height*4)throw Error('Invalid terrain payload');
  const view=new DataView(bytes),heights=new Float32Array(width*height);for(let i=0;i<heights.length;i++){heights[i]=view.getFloat32(i*4,true);if(!Number.isFinite(heights[i]))throw Error('Invalid elevation');}
  return {heights,width,height,step,anchor};
}
export class CellStreamer {
  constructor(load,dispose=()=>{}){this.load=load;this.dispose=dispose;this.active=new Map();this.epoch=0;}
  async update(ids){const epoch=++this.epoch,wanted=new Set(ids),created=new Map();try{for(const id of wanted)if(!this.active.has(id)){const value=await this.load(id);created.set(id,value);if(epoch!==this.epoch){for(const v of created.values())this.dispose(v);return false;}}}catch(e){for(const v of created.values())this.dispose(v);throw e;}if(epoch!==this.epoch){for(const v of created.values())this.dispose(v);return false;}for(const [id,v] of this.active)if(!wanted.has(id)){this.dispose(v);this.active.delete(id);}for(const [id,v] of created)this.active.set(id,v);return true;}
  clear(){this.epoch++;for(const v of this.active.values())this.dispose(v);this.active.clear();}
}
