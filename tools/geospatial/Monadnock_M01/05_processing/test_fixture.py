"""Run isolated synthetic tests; no generated fixture is accepted as Monadnock."""
import tempfile,subprocess,sys,json
from pathlib import Path
import numpy as np,rasterio,trimesh
from rasterio.transform import from_origin
from pyproj import Transformer
ROOT=Path(__file__).resolve().parents[1]
def main():
 with tempfile.TemporaryDirectory(prefix='m01-synthetic-') as td:
  p=Path(td);(p/'dem').mkdir();x0,y0=250000,4750000
  # 16m x 8m test cells, 2m buffer; analytic planar surface used only for tests.
  a,b=np.meshgrid(np.arange(20)+.5,np.arange(12)+.5);z=(100+.25*a+.1*b).astype('float32');f=p/'dem/fixture.tif'
  with rasterio.open(f,'w',driver='GTiff',height=12,width=20,count=1,dtype='float32',crs='EPSG:26919',transform=from_origin(x0-2,y0+10,1,1),nodata=-9999) as ds:ds.write(z,1)
  grid={'grid':{'origin_easting_m':x0,'origin_northing_m':y0,'grid_bounds_m':[x0,y0,x0+16,y0+8]},'cells':[{'id':'fixture-a','bounds_utm_m':[x0,y0,x0+8,y0+8]},{'id':'fixture-b','bounds_utm_m':[x0+8,y0,x0+16,y0+8]}]};(p/'grid.json').write_text(json.dumps(grid))
  T=Transformer.from_crs(26919,4326,always_xy=True);coords=[T.transform(x0+1,y0+4),T.transform(x0+15,y0+4)];(p/'trails.geojson').write_text(json.dumps({'type':'FeatureCollection','features':[{'type':'Feature','properties':{'OBJECTID':1,'TRAILNAME':'Synthetic fixture only'},'geometry':{'type':'LineString','coordinates':coords}}]}))
  cmd=[sys.executable,str(ROOT/'05_processing/process.py'),'--dem-dir',str(p/'dem'),'--grid',str(p/'grid.json'),'--trails',str(p/'trails.geojson'),'--out',str(p/'out'),'--step','2','--fixture-only'];run=subprocess.run(cmd,check=True,capture_output=True,text=True)
  out=p/'out';v1=np.load(out/'cells/fixture-a/elevation.npy');v2=np.load(out/'cells/fixture-b/elevation.npy');mesh=trimesh.load(out/'cells/fixture-a/terrain.glb',force='mesh');receipt=json.loads((out/'processing-receipt.json').read_text());trail=json.loads((out/'trails/centerlines.json').read_text())
  checks={'two_cells':receipt['cells_generated']==2,'no_failed_cells':not receipt['cells_failed'],'shared_edge_matches':np.array_equal(v1[:,-1],v2[:,0]),'expected_grid_shape':v1.shape==(5,5),'glb_reimport_32_faces':len(mesh.faces)==32,'positive_upward_normals':bool(np.all(mesh.face_normals[:,1]>0)),'one_elevated_trail':len(trail['segments'])==1 and not trail['rejected'],'fixture_not_game_evidence':receipt['mode']=='SYNTHETIC_TEST_ONLY' and not receipt['nexus_runtime_verified']}
  result={'status':'PASS' if all(checks.values()) else 'FAIL','mode':'SYNTHETIC_TEST_ONLY','checks':checks,'shared_edge_max_difference_m':float(np.max(np.abs(v1[:,-1]-v2[:,0]))),'stdout':run.stdout,'note':'Fixture files were temporary and are not included as geographic data. Real-source acquisition and processing not tested.'};(ROOT/'07_validation/processing-fixture-test.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));assert all(checks.values())
if __name__=='__main__':main()
