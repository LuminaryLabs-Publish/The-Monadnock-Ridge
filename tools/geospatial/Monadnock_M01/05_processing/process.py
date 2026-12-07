#!/usr/bin/env python3
"""Produce cell-local GLB geometry and elevation grids from an acquired DEM mosaic.
This is a consumer data preparation tool, not a NexusEngine physics provider.
"""
from pathlib import Path
import argparse,json,hashlib,math
import numpy as np,rasterio,trimesh
from rasterio.merge import merge
from rasterio.transform import from_origin
from rasterio.warp import reproject,Resampling
from pyproj import Transformer
from shapely.geometry import shape,box
from shapely.ops import transform
ROOT=Path(__file__).resolve().parents[1]
def write(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,indent=2)+'\n')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def mosaic(files):
 if not files:raise ValueError('NO ACQUIRED DEM: refusing synthetic terrain')
 ds=[rasterio.open(f) for f in files]
 try:
  if any(d.crs is None or d.crs.to_epsg()!=26919 or d.count!=1 for d in ds):raise ValueError('expected one-band EPSG:26919 DEM files')
  a,t=merge(ds,nodata=np.nan,dtype='float32',method='first');return a[0],t
 finally:
  for d in ds:d.close()
def cell_samples(src,src_t,b,step):
 x0,y0,x1,y1=b;n=int(round((x1-x0)/step));m=int(round((y1-y0)/step))
 if abs(n*step-(x1-x0))>1e-6 or abs(m*step-(y1-y0))>1e-6:raise ValueError('step must divide cell dimensions')
 # shared edge samples exactly at cell boundaries; raster pixels centered on vertices.
 arr=np.full((m+1,n+1),np.nan,dtype=np.float32);t=from_origin(x0-step/2,y1+step/2,step,step)
 reproject(src,arr,src_transform=src_t,src_crs='EPSG:26919',src_nodata=np.nan,dst_transform=t,dst_crs='EPSG:26919',dst_nodata=np.nan,resampling=Resampling.bilinear)
 if not np.isfinite(arr).all() or np.max(np.abs(arr))>10000:raise ValueError('uncovered/invalid cell; no filling invented geography')
 return arr
def emit_cell(arr,b,geo,out,id,step):
 p=out/'cells'/id;p.mkdir(parents=True,exist_ok=True);h,w=arr.shape
 # Right-handed local x east, y up, z south. North edge first. Cell anchor is NW.
 X,Z=np.meshgrid(np.arange(w)*step,np.arange(h)*step);V=np.column_stack([X.ravel(),arr.ravel(),Z.ravel()]);idx=np.arange(h*w).reshape(h,w);a=idx[:-1,:-1].ravel();b1=idx[:-1,1:].ravel();c=idx[1:,:-1].ravel();d=idx[1:,1:].ravel();F=np.vstack([np.column_stack([a,c,b1]),np.column_stack([b1,c,d])]);mesh=trimesh.Trimesh(vertices=V,faces=F,process=False)
 (p/'terrain.glb').write_bytes(mesh.export(file_type='glb')); np.save(p/'elevation.npy',arr,allow_pickle=False); (p/'elevation.bin').write_bytes(arr.astype('<f4',copy=False).tobytes(order='C'))
 meta={'id':id,'status':'DERIVED_DEM_DATA_NOT_ENGINE_QUALIFIED','bounds_utm_m':b,'anchor_local_m':[b[0]-geo['origin_easting_m'],0,-(b[3]-geo['origin_northing_m'])],'sample_spacing_m':step,'shape':[h,w],'height_range_m':[float(arr.min()),float(arr.max())],'mesh_triangles':len(F),'files':{f.name:digest(f) for f in [p/'terrain.glb',p/'elevation.npy',p/'elevation.bin']},'collision_note':'Elevation grid and geometry only; no validated runtime collision provider.'};write(p/'cell.json',meta);return meta

def trail_records(path,src,t,geo,out):
 data=json.loads(path.read_text());T=Transformer.from_crs(4326,26919,always_xy=True);inv=~t;extent=box(*geo['grid_bounds_m']);res=[];rejected=[]
 for feat in data['features']:
  prop=feat['properties'];oid=next((v for k,v in prop.items() if k.upper()=='OBJECTID'),None);name=next((v for k,v in prop.items() if k.upper()=='TRAILNAME'),None)
  g=transform(T.transform,shape(feat['geometry'])).intersection(extent)
  lines=[g] if g.geom_type=='LineString' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='LineString']
  for i,l in enumerate(lines):
   if l.is_empty or l.length<=0:continue
   dist=np.linspace(0,l.length,max(2,math.ceil(l.length/2)+1));xyz=[];ok=True
   for d in dist:
    p=l.interpolate(float(d));col,row=inv*(p.x,p.y);ri=int(math.floor(row));ci=int(math.floor(col))
    if ri<0 or ci<0 or ri>=src.shape[0] or ci>=src.shape[1] or not np.isfinite(src[ri,ci]):ok=False;break
    xyz.append([p.x-geo['origin_easting_m'],float(src[ri,ci]),-(p.y-geo['origin_northing_m'])])
   if not ok:rejected.append({'source_object_id':oid,'part':i,'reason':'missing DEM coverage'});continue
   res.append({'source_object_id':oid,'part':i,'name':name,'length_planar_m':l.length,'points_local_m':xyz,'height_method':'nearest DEM pixel; not surveyed trail surface','status':'candidate centerline; topology/junctions unverified'})
 write(out/'trails/centerlines.json',{'status':'candidate; no junction welding or race qualification','segments':res,'rejected':rejected});return len(res),len(rejected)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--dem-dir',type=Path,default=ROOT/'raw/dem');ap.add_argument('--grid',type=Path,default=ROOT/'02_geography/cell-index.json');ap.add_argument('--trails',type=Path);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--step',type=float,default=2);ap.add_argument('--limit',type=int);ap.add_argument('--fixture-only',action='store_true');a=ap.parse_args()
 if a.step<=0:raise ValueError('positive step required')
 grid=json.loads(a.grid.read_text());geo=grid['grid'];files=sorted(a.dem_dir.glob('*.tif'));src,t=mosaic(files);out=a.out;out.mkdir(parents=True,exist_ok=True);rows=[];fails=[]
 for cell in grid['cells'][:a.limit]:
  try:arr=cell_samples(src,t,cell['bounds_utm_m'],a.step);rows.append(emit_cell(arr,cell['bounds_utm_m'],geo,out,cell['id'],a.step))
  except ValueError as e:fails.append({'id':cell['id'],'reason':str(e)})
 tr=trail_records(a.trails,src,t,geo,out) if a.trails else None
 write(out/'processing-receipt.json',{'mode':'SYNTHETIC_TEST_ONLY' if a.fixture_only else 'ACQUIRED_DATA_CANDIDATE','input_files':[{'name':str(p),'sha256':digest(p)} for p in files],'cells_generated':len(rows),'cells_failed':fails,'trail_segments_and_rejected':tr,'cells':rows,'nexus_runtime_verified':False});print('cells generated',len(rows),'failed',len(fails),'trail segments/rejected',tr)
 if fails or not rows:raise SystemExit(1)
if __name__=='__main__':main()
