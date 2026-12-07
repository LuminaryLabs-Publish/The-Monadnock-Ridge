#!/usr/bin/env python3
"""Explicit opt-in HTTP acquisition. No requests unless --execute is provided."""
import argparse,json,hashlib,time
from pathlib import Path
import requests,rasterio
ROOT=Path(__file__).resolve().parents[1]
def read(p): return json.loads((ROOT/p).read_text())
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1<<20),b''): h.update(b)
 return h.hexdigest()
def atomic_json(p,v):
 p.parent.mkdir(parents=True,exist_ok=True);t=p.with_suffix(p.suffix+'.part');t.write_text(json.dumps(v,indent=2));t.replace(p)
def raster(s,r):
 p=ROOT/r['path'];p.parent.mkdir(parents=True,exist_ok=True);t=p.with_suffix('.part.tif')
 try:
  with s.get(r['url'],stream=True,timeout=(15,120)) as resp:
   resp.raise_for_status()
   with t.open('wb') as f:
    for b in resp.iter_content(1<<20): f.write(b)
  with rasterio.open(t) as ds:
   if ds.crs is None or ds.crs.to_epsg()!=26919: raise ValueError('wrong raster CRS')
   if (ds.width,ds.height)!=(r['width'],r['height']): raise ValueError('wrong raster dimensions')
   if any(abs(a-b)>max(abs(ds.res[0]),abs(ds.res[1]))*.6 for a,b in zip(ds.bounds,r['bounds_utm_m'])):raise ValueError('wrong raster bounds')
   if r['dataset']=='dem' and (ds.count!=1 or ds.dtypes[0]!='float32'):raise ValueError('wrong DEM format')
   meta={'crs':str(ds.crs),'shape':[ds.height,ds.width],'dtype':ds.dtypes,'bounds':list(ds.bounds),'nodata':ds.nodata}
  t.replace(p);return {'bytes':p.stat().st_size,'sha256':sha(p),'metadata':meta}
 finally:
  t.unlink(missing_ok=True)
def vector(s,r):
 url=r['layer']+'/query'
 def query(params):
  a=s.get(url,params=params,timeout=(15,90));a.raise_for_status();d=a.json()
  if 'error' in d:raise ValueError(d['error'])
  return d
 ids=query(r['id_query']).get('objectIds');
 if not isinstance(ids,list):raise ValueError('missing objectIds')
 ids=sorted(set(ids));features=[];seen=set()
 for i in range(0,len(ids),100):
  batch=ids[i:i+100];d=query({'objectIds':','.join(map(str,batch)),'outFields':'*','outSR':4326,'returnGeometry':'true','f':'geojson'})
  if d.get('type')!='FeatureCollection':raise ValueError('not GeoJSON')
  for f in d['features']:
   props=f['properties'];oid=next((v for k,v in props.items() if k.upper()=='OBJECTID'),None)
   if oid is None or oid in seen or f.get('geometry') is None:raise ValueError('duplicate/missing vector identity or geometry')
   seen.add(oid);features.append(f)
 if seen!=set(ids):raise ValueError(f'feature closure mismatch: {len(seen)} vs {len(ids)}')
 p=ROOT/r['path'];atomic_json(p,{'type':'FeatureCollection','features':features});return {'bytes':p.stat().st_size,'sha256':sha(p),'feature_count':len(features)}
def main():
 a=argparse.ArgumentParser();a.add_argument('--datasets',nargs='+',default=['dem','trails','trailheads']);a.add_argument('--limit',type=int);a.add_argument('--execute',action='store_true');x=a.parse_args()
 jobs=[r for r in read('04_acquisition/raster-requests.json') if r['dataset'] in x.datasets]+[r for r in read('04_acquisition/vector-requests.json') if r['id'] in x.datasets]
 if x.limit is not None:jobs=jobs[:x.limit]
 print(f'{len(jobs)} jobs selected. Execute={x.execute}')
 if not x.execute:return
 receipt_path=ROOT/'07_validation/acquisition-receipts.json'; history=json.loads(receipt_path.read_text()) if receipt_path.exists() else []; out=[];s=requests.Session();s.headers['User-Agent']='Monadnock-M01-geospatial-acquisition/1.0'
 for r in jobs:
  try:res=(raster if 'dataset' in r else vector)(s,r);out.append({'id':r['id'],'path':r['path'],'status':'ACQUIRED',**res})
  except Exception as e:out.append({'id':r['id'],'path':r['path'],'status':'FAILED','error':str(e)})
  atomic_json(receipt_path,history+out);print(out[-1]['id'],out[-1]['status']);time.sleep(.25)
 if any(z['status']!='ACQUIRED' for z in out):raise SystemExit(1)
if __name__=='__main__':main()
