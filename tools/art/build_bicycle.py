import bpy, math, json, base64, struct, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
R=Path(sys.argv[sys.argv.index('--')+1]); O=Path(sys.argv[sys.argv.index('--')+2]); P={'frame':(0,0,0),'steer':(0,.24,-.45),'fork':(0,.24,-.45),'front-wheel':(0,-.32,-.61),'swing':(0,-.12,.12),'rear-wheel':(0,-.32,.61),'crank':(0,-.29,-.09)}
PAL={'paint':((.055,.18,.12),.35,.62),'dark':((.027,.032,.035),.4,.65),'tire':((.022,.023,.023),.92,.02),'tread':((.034,.036,.035),.86,0),'silver':((.51,.57,.60),.27,.83),'gold':((.43,.27,.075),.25,.75),'seat':((.04,.045,.04),.83,0),'glove':((.065,.073,.065),.87,0)}
def B(v):return (v[0],-v[2],v[1])
class Mesh:
 def __init__(self):self.v=[];self.f=[]
 def add(self,v,f):
  n=len(self.v);self.v.extend(map(tuple,v));self.f.extend(tuple(n+i for i in a) for a in f)
 def tube(self,pts,r,n=10,flat=1):
  v=[];f=[];ps=list(map(Vector,pts))
  for i,p in enumerate(ps):
   d=(ps[min(i+1,len(ps)-1)]-ps[max(0,i-1)]).normalized();a=Vector((1,0,0));a=a-d*a.dot(d)
   if a.length<.01:a=Vector((0,1,0))-d*d.y
   a.normalize();b=d.cross(a);q=r[i] if isinstance(r,list) else r
   for k in range(n):v.append(p+q*(cos(2*pi*k/n)*a*flat+sin(2*pi*k/n)*b))
  for j in range(len(ps)-1):
   for k in range(n):a=j*n+k;b=j*n+(k+1)%n;f.append((a,b,b+n,a+n))
  f.extend([tuple(reversed(range(n))),tuple((len(ps)-1)*n+k for k in range(n))]);self.add(v,f)
 def ring(self,c,r,section,n):
  x,y,z=c;m=len(section);v=[(x+dx,y+(r+dr)*cos(j*2*pi/n),z+(r+dr)*sin(j*2*pi/n)) for j in range(n) for dx,dr in section];f=[(j*m+k,((j+1)%n)*m+k,((j+1)%n)*m+(k+1)%m,j*m+(k+1)%m) for j in range(n) for k in range(m)];self.add(v,f)
 def block(self,c,s,a=0):
  x,y,z=c;u,w,q=[t/2 for t in s];v=[(x+i*u,y+j*w*cos(a)-k*q*sin(a),z+j*w*sin(a)+k*q*cos(a)) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]];self.add(v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
 def oval(self,c,s,n=12,m=8):
  v=[(c[0]+s[0]*sin(pi*j/m)*cos(2*pi*i/n),c[1]+s[1]*cos(pi*j/m),c[2]+s[2]*sin(pi*j/m)*sin(2*pi*i/n)) for j in range(m+1) for i in range(n)];self.add(v,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(m) for i in range(n)])
def build(detail,label):
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.unit_settings.system='METRIC';M={};n=[8,10,12][detail];seg=[20,32,48][detail];spokes=[8,16,24][detail]
 def g(p,m):return M.setdefault((p,m),Mesh())
 def t(p,m,pts,r,flat=1):g(p,m).tube(pts,r,n,flat)
 bb=(0,-.29,-.09); seat=(0,.16,.27); head=(0,.24,-.45); low=(0,.10,-.51)
 t('frame','paint',[bb,(0,-.21,-.19),(0,-.07,-.34),low],[.045,.061,.062,.049],.77);t('frame','paint',[seat,(0,.12,.10),(0,.16,-.16),head],[.041,.044,.041,.045],.84);t('frame','paint',[bb,(0,-.10,.08),seat],[.041,.038,.038],.93);t('frame','paint',[low,head],.048);t('frame','dark',[seat,(0,.36,.37)],.018);g('frame','seat').oval((0,.385,.37),(.082,.029,.135));t('frame','dark',[(-.065,-.29,-.09),(.065,-.29,-.09)],.048)
 for side in [-1,1]:
  x=side*.065;t('swing','paint',[(x,-.12,.12),(x*1.15,-.235,.34),(x*1.25,-.32,.61)],[.027,.026,.022],.86);t('swing','paint',[(x,-.12,.12),(x,.055,.28),(x*1.25,-.32,.61)],[.023,.026,.020],.82);t('frame','silver',[(x-.014,-.12,.12),(x+.014,-.12,.12)],.033)
 t('frame','dark',[(0,.12,-.06),(0,-.17,.20)],.035);a=Vector((0,.09,-.03));b=Vector((0,-.135,.18));u=Vector((1,0,0));v=(b-a).normalized().cross(u);g('frame','gold').tube([a+(b-a)*i/(seg*2)+.044*(cos(i/(seg*2)*14*pi)*u+sin(i/(seg*2)*14*pi)*v) for i in range(seg*2+1)],.006,6)
 for x in [-.075,.075]:
  t('steer','gold',[(x,.30,-.43),(x,-.15,-.56)],.018);t('fork','dark',[(x,-.02,-.52),(x,-.32,-.61)],[.028,.024]);g('fork','dark').block((x*1.16,-.245,-.58),(.046,.075,.07))
 for y,z in [(0.25,-.45),(.10,-.5)]:t('steer','dark',[(-.095,y,z),(0,y+.006,z),(.095,y,z)],[.022,.029,.022])
 t('fork','dark',[(-.075,-.12,-.56),(-.06,-.065,-.55),(0,-.042,-.55),(.06,-.065,-.55),(.075,-.12,-.56)],.015);t('steer','dark',[(0,.24,-.45),(0,.33,-.42),(0,.35,-.43)],.023);t('steer','dark',[(-.39,.37,-.39),(-.24,.35,-.41),(-.10,.32,-.45),(0,.32,-.45),(.10,.32,-.45),(.24,.35,-.41),(.39,.37,-.39)],[.013,.015,.017,.018,.017,.015,.013])
 for side in [-1,1]:
  t('steer','tire',[(side*.27,.353,-.41),(side*.39,.37,-.39)],.019);g('steer','dark').block((side*.251,.35,-.41),(.04,.038,.06));t('steer','silver',[(side*.252,.345,-.435),(side*.30,.332,-.49),(side*.36,.33,-.47)],[.009,.008,.006]);t('steer','tire',[(side*.25,.35,-.435),(side*.15,.29,-.51),(side*.10,.18,-.60),(side*.10,.04,-.57),(side*.087,-.19,-.60)],.004);g('steer','glove').oval((side*.33,.405,-.37),(.062,.036,.054),n,6)
  for j in range(4):g('steer','glove').oval((side*.33+(j-1.5)*.024,.371,-.427),(.012,.023,.033),8,5)
 for p,z in [('front-wheel',-.61),('rear-wheel',.61)]:
  c=(0,-.32,z);g(p,'tire').ring(c,.325,[(-.035,-.025),(-.035,.005),(-.026,.028),(-.012,.035),(.012,.035),(.026,.028),(.035,.005),(.035,-.025),(.024,-.035),(-.024,-.035)],seg);g(p,'dark').ring(c,.286,[(-.026,-.01),(-.026,.017),(-.020,.023),(.020,.023),(.026,.017),(.026,-.01),(.016,-.014),(-.016,-.014)],seg);t(p,'dark',[(-.072,-.32,z),(.072,-.32,z)],.029)
  for k in range(spokes):
   a=k*2*pi/spokes;s=(-1)**k;g(p,'silver').tube([(s*.048,-.32+.027*cos(a+s*.38),z+.027*sin(a+s*.38)),(0,-.32+.282*cos(a),z+.282*sin(a))],.002,4)
  g(p,'silver').ring((-.076,-.32,z),.093,[(-.002,-.014),(-.002,.011),(.002,.011),(.002,-.014)],seg)
  for k in range(6):a=k*pi/3;t(p,'silver',[(-.076,-.32+.023*cos(a),z+.023*sin(a)),(-.076,-.32+.09*cos(a+.17),z+.09*sin(a+.17))],.005)
  if p=='rear-wheel':
   for k in range(4 if detail<2 else 7):g(p,'silver').ring((.073+k*.003,-.32,z),.074-k*.006,[(-.002,-.015),(-.002,.002),(.002,.002),(.002,-.015)],seg//2)
  if detail:
   for k in range(seg):
    for x,d in [(-.023,0),(.023,pi/seg)]+([(0,pi/seg*.5)] if detail==2 else []):a=k*2*pi/seg+d;g(p,'tread').block((x,-.32+.353*cos(a),z+.353*sin(a)),(.016,.012,.020),a)
 g('crank','dark').ring((.077,-.29,-.09),.093,[(-.003,-.012),(-.003,.004),(.003,.004),(.003,-.012)],seg)
 for s in [-1,1]:t('crank','dark',[(s*.08,-.29,-.09),(s*.10,-.29+s*.155,-.09)],[.017,.012]);g('crank','dark').block((s*.142,-.29+s*.155,-.09),(.106,.025,.09))
 for dy in [-.056,.056]:t('frame','dark',[(.092,-.29+dy,-.09),(.092,-.32+dy*.72,.61)],.004)
 if detail==2:
  for s in [-1,1]:
   for y,z in [(.24,-.45),(.10,-.50),(-.12,.12)]:t('frame','silver',[(s*.04,y,z),(s*.056,y,z)],.011)
 mats={};out=[]
 for key,(color,rough,metal) in PAL.items():
  m=bpy.data.materials.new(key);m.diffuse_color=(*color,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;mats[key]=m
 for (p,m),mesh in M.items():
  pivot=P[p];d=bpy.data.meshes.new(p+'-'+m);d.from_pydata([B(Vector(v)-Vector(pivot)) for v in mesh.v],[],mesh.f);d.validate();d.update();ob=bpy.data.objects.new(p+'-'+m,d);scene.collection.objects.link(ob);ob.location=B(pivot);d.materials.append(mats[m]);
  for poly in d.polygons:poly.use_smooth=m!='tread'
  bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');ob.select_set(False);d.calc_loop_triangles();idx=[i for tr in d.loop_triangles for i in tr.vertices];coords=[q for v in d.vertices for q in (v.co.x,v.co.z,-v.co.y)]
  def pack(fmt,vals):return base64.b64encode(struct.pack('<'+fmt*len(vals),*vals)).decode()
  out.append({'part':p,'material':m,'vertices':len(d.vertices),'triangles':len(idx)//3,'p':pack('h',[round(q*16000) for q in coords]),'i':pack('H',idx)})
 bpy.ops.wm.save_as_mainfile(filepath=str(R/'native'/f'{label}.blend'));bpy.ops.export_scene.gltf(filepath=str(R/'glb'/f'{label}.glb'),export_format='GLB');(O/f'{label}.js').write_text('// Native Blender-derived mesh, metres.\nexport default '+json.dumps({'pivots':P,'palette':PAL,'meshes':out},separators=(',',':'))+';\n')
 world=bpy.data.worlds.new('Studio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.24,.29,1);world.node_tree.nodes['Background'].inputs[1].default_value=.6
 for loc,power,size in [((3,-2,3),350,3),((-2,1,2),180,2),((0,2,3),240,2)]:
  d=bpy.data.lights.new('Softbox','AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new('Softbox',d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
 d=bpy.data.cameras.new('Camera');o=bpy.data.objects.new('Camera',d);scene.collection.objects.link(o);o.location=(3,-.85,1);o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=2.35;scene.camera=o;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=8;scene.cycles.use_denoising=True;scene.render.resolution_x=720;scene.render.resolution_y=480;scene.render.resolution_percentage=100;scene.render.filepath=str(R/'previews'/f'{label}.png');bpy.ops.render.render(write_still=True);print('BIKE_PASS',label,sum(m['triangles'] for m in out),flush=True)
for detail,label in [(0,'pass-01'),(1,'pass-02'),(2,'pass-03')]:build(detail,label)
