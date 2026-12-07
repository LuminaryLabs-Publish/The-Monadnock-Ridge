"""Original native Blender geometry; run with blender --background --python this.py -- OUTPUT GAME.
All model origins at ground; trees 1 m normalized height; rock 1 m normalized radius.
Exports exact indexed meshes as compact portable data for Three.js, plus GLB and blend.
"""
import bpy, math, random, json, base64, struct, sys, os
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi,sqrt
args=sys.argv[sys.argv.index('--')+1:]; out=Path(args[0]); game=Path(args[1]); meshes=game/'src/prototype/meshes'; meshes.mkdir(parents=True,exist_ok=True)
for d in ['native','glb','previews','evidence']:(out/d).mkdir(parents=True,exist_ok=True)
V=Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
# Original indexed foliage atlas: actual twig and needle silhouettes, no borrowed imagery.
# Texture rows use bottom-up UV coordinates. Alpha remains binary for stable shadow masks.
N=256;T=128;pix=bytearray(N*N);palette=[(0,0,0,0),(255,255,255,255),(80,67,44,255),(108,83,50,255),(35,64,34,255),(47,83,39,255),(59,101,44,255),(76,118,53,255),(95,135,64,255),(120,153,76,255),(75,103,41,255),(108,135,53,255),(145,163,72,255),(154,91,57,255),(95,69,40,255)]
def plot(tile,x,y,c):
 x,y=round(x),round(y)
 if 2<=x<T-2 and 2<=y<T-2:pix[((tile//2)*T+y)*N+(tile%2)*T+x]=c
def line(tile,a,b,c,w=1):
 ax,ay=a;bx,by=b;steps=max(1,math.ceil(math.hypot(bx-ax,by-ay)*1.4));r=max(0,(w-1)/2)
 for k in range(steps+1):
  t=k/steps;x=ax+(bx-ax)*t;y=ay+(by-ay)*t
  for dx in range(-math.ceil(r),math.ceil(r)+1):
   for dy in range(-math.ceil(r),math.ceil(r)+1):
    if dx*dx+dy*dy<=r*r+.5:plot(tile,x+dx,y+dy,c)
def oval(tile,cx,cy,rx,ry,a,col):
 for x in range(int(cx-rx-ry-1),int(cx+rx+ry+2)):
  for y in range(int(cy-rx-ry-1),int(cy+rx+ry+2)):
   u=(x-cx)*cos(a)+(y-cy)*sin(a);v=-(x-cx)*sin(a)+(y-cy)*cos(a)
   if (u/rx)**2+(v/ry)**2<=1:plot(tile,x,y,col)
rng=random.Random(2117)
# Red spruce: tapered side shoots, individually rasterized needles.
line(0,(5,63),(122,67),3,3)
for i in range(19):
 x=13+i*5.4; taper=sin(pi*(.08+.87*i/18))**.66;length=(16+36*taper)*rng.uniform(.79,1.12)
 for sign in [-1,1]:
  a=(x,63+2*sin(i*.7));b=(x+length*.49,a[1]+sign*length*.82);line(0,a,b,3,2)
  for k in range(14):
   f=(k+.4)/14;qx=a[0]+(b[0]-a[0])*f;qy=a[1]+(b[1]-a[1])*f;nl=(8.5-4*f)*rng.uniform(.65,1.25)
   for side in [-1,1]:
    angle=math.atan2(b[1]-a[1],b[0]-a[0])+side*rng.uniform(.60,1.28);line(0,(qx,qy),(qx+nl*cos(angle),qy+nl*sin(angle)),rng.choice([4,5,5,6,6,7,8]),rng.choice([1,2,2]))
# Paper birch and heath: branching leaf silhouettes.
for tile in [1,2]:
 line(tile,(7,63),(119,65),3,2)
 for i in range(11):
  x=14+i*9;taper=sin(pi*(.10+.80*i/10))
  for side in [-1,1]:
   a=(x,64);b=(x+9,64+side*(13+27*taper));line(tile,a,b,3,1)
   for k in range(3 if tile==1 else 5):
    f=(k+.7)/(3 if tile==1 else 5);qx=a[0]+(b[0]-a[0])*f;qy=a[1]+(b[1]-a[1])*f;rad=rng.uniform(8,12) if tile==1 else rng.uniform(4,7);angle=side*.9+rng.uniform(-.5,.5);col=rng.choice([6,7,8,9,10,11,12] if tile==1 else [5,6,7,10,11,13,14]);oval(tile,qx,qy,rad,rad*(.56 if tile==1 else .48),angle,col);line(tile,(qx-rad*.8*cos(angle),qy-rad*.8*sin(angle)),(qx+rad*.8*cos(angle),qy+rad*.8*sin(angle)),rng.choice([7,8,10]),1)
for y in range(T,N):
 for x in range(T,N):pix[y*N+x]=1
# Run-length encoded palette indices keep the exact native atlas inexpensive to transport.
rle=bytearray();i=0
while i<len(pix):
 j=i+1
 while j<len(pix) and pix[j]==pix[i] and j-i<255:j+=1
 rle.extend((j-i,pix[i]));i=j
atlas={'width':N,'height':N,'palette':palette,'runs':base64.b64encode(rle).decode()};(meshes/'foliage-atlas.js').write_text('// Native authored needle/leaf atlas (RGBA palette and run lengths)\nexport default '+json.dumps(atlas,separators=(',',':'))+';\n')
from array import array
image=bpy.data.images.new('Monadnock foliage atlas',width=N,height=N,alpha=True);image.colorspace_settings.name='sRGB';image.pixels.foreach_set(array('f',(v/255 for k in pix for v in palette[k])));image.pack();image.filepath_raw=str(out/'glb'/'foliage-atlas.png');image.file_format='PNG';image.save()
def material(name,textured):
 mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.use_backface_culling=False;mat.diffuse_color=(.2,.3,.12,1);nt=mat.node_tree;p=nt.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.88;attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigment'
 if textured:
  t=nt.nodes.new('ShaderNodeTexImage');t.image=image;t.interpolation='Linear';t.extension='EXTEND';mult=nt.nodes.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;nt.links.new(t.outputs['Color'],mult.inputs[1]);nt.links.new(attr.outputs['Color'],mult.inputs[2]);nt.links.new(mult.outputs['Color'],p.inputs['Base Color']);nt.links.new(t.outputs['Alpha'],p.inputs['Alpha'])
 else:nt.links.new(attr.outputs['Color'],p.inputs['Base Color'])
 return mat
mat=material('Monadnock • needle and leaf pigments',True);stone_mat=material('Monadnock • metamorphic rock pigments',False)
def uv_tile(tile,u,v):return ((tile%2*T+2+u*(T-4))/N,(tile//2*T+2+v*(T-4))/N)
class Builder:
 def __init__(self,seed):self.v=[];self.f=[];self.c=[];self.uv=[];self.smooth=[];self.r=random.Random(seed)
 def vert(self,p,c,uv=(.75,.75)):self.v.append(tuple(p));self.c.append(tuple(max(0,min(1,k)) for k in c));self.uv.append(uv);return len(self.v)-1
 def face(self,ids,smooth=False):self.f.append(tuple(ids));self.smooth.append(smooth)
 def tint(self,c,d=.12):return tuple(x*self.r.uniform(1-d,1+d) for x in c)
 def tube(self,pts,radii,color,sides=6,irreg=.08,birch=False):
  pts=list(map(V,pts)); rings=[]
  for i,(p,r) in enumerate(zip(pts,radii)):
   tangent=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized();ref=V((0,0,1)) if abs(tangent.z)<.92 else V((1,0,0));a=tangent.cross(ref).normalized();b=tangent.cross(a).normalized();ring=[]
   for j in range(sides):
    th=j*2*pi/sides; radius=r*(1+irreg*sin(j*2.3+i*.81));c=self.tint(color,.18)
    if birch and ((i*3+j*5)%11==0 or (i%4==2 and j%3==0)):c=(.09,.075,.06)
    ring.append(self.vert(p+radius*(a*cos(th)+b*sin(th)),c))
   rings.append(ring)
  for i in range(len(rings)-1):
   for j in range(sides):k=(j+1)%sides;self.face((rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]),True)
  self.face(tuple(reversed(rings[0])));self.face(rings[-1])
 def blade(self,p,d,w,color,fold=.3):
  p=V(p);d=V(d);axis=d.normalized();side=axis.cross(V((0,0,1)))
  if side.length<.1:side=axis.cross(V((1,0,0)))
  side.normalize();up=side.cross(axis).normalized();mid=p+d*.48
  a=self.vert(p,color);b=self.vert(mid+side*w,self.tint(color));c=self.vert(p+d,self.tint(color));e=self.vert(mid-side*w,self.tint(color));m=self.vert(mid+up*w*fold,self.tint(color));self.face((a,b,m));self.face((b,c,m));self.face((c,e,m));self.face((e,a,m))
 def spray(self,p,d,lod,color,scale,tile=0):
  # Crossed, slightly folded branches preserve volume from the rider's moving eye.
  p=V(p);d=V(d).normalized();side=d.cross(V((0,0,1)));side=side.normalized() if side.length>.01 else V((1,0,0));up=side.cross(d).normalized()
  rolls=[self.r.uniform(-.24,.24),self.r.uniform(.85,1.35)] if lod<2 else [self.r.uniform(-.35,.35),1.35]
  for roll in rolls:
   across=side*cos(roll)+up*sin(roll);normal=across.cross(d).normalized();rings=[];count=2 if lod==0 else 1
   for k in range(count+1):
    t=k/count;q=p+d*scale*t+normal*scale*.07*sin(pi*t);w=scale*(.43 if tile==0 else .39);c=self.tint(color,.13)
    rings.append([self.vert(q-across*w,c,uv_tile(tile,t,0)),self.vert(q+across*w,c,uv_tile(tile,t,1))])
   for k in range(count):
    a,b=rings[k],rings[k+1];self.face((a[0],b[0],b[1],a[1]))
 def obj(self,name):
  m=bpy.data.meshes.new(name);m.from_pydata(self.v,[],self.f);m.update();m.validate(verbose=False);ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob);m.materials.append(stone_mat if name.startswith('slab') else mat)
  ca=m.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT');m.color_attributes.active_color=ca
  for a,c in zip(ca.data,self.c):a.color=(*c,1)
  uv=m.uv_layers.new(name='FoliageUV');
  for loop in m.loops:uv.data[loop.index].uv=self.uv[loop.vertex_index]
  for p,s in zip(m.polygons,self.smooth):p.use_smooth=s
  return ob

def spruce(lod,wind=False):
 b=Builder(317 if wind else 111);r=b.r; bark=(.18,.105,.065);needle=(.84,.96,.81) if wind else (.72,.90,.74)
 bend=.105 if wind else .022
 trunk=lambda h:V((bend*h*h,.014*sin(h*6),h))
 levels=[12,8,5][lod];n=[8,6,4][lod];b.tube([trunk(i/n) for i in range(n+1)],[.023*(1-i/n)**.83+.0018 for i in range(n+1)],bark,n)
 for j in range(levels):
  h=.17+.76*j/(levels-1);count=[6,5,3][lod] if j<levels-2 else 3
  for k in range(count):
   angle=(k/count)*2*pi+j*2.399+r.uniform(-.25,.25);direction=V((cos(angle),sin(angle),0));length=(.30*(1-h)**.72+.015)*r.uniform(.76,1.23)*(1+.29*cos(angle) if wind else 1)
   root=trunk(h);mid=root+direction*length*.55+V((0,0,-length*.12));end=root+direction*length+V((bend*.10,0,length*.11));b.tube([root,mid,end],[.008*(1-h)+.001,.004*(1-h)+.0008,.0007],bark,[5,4,3][lod]);
   sideways=V((-direction.y,direction.x,0));branches=[3,2,1][lod]
   for i in range(branches):
    t=(i+1)/(branches+1);p=root.lerp(mid,t*2) if t<.5 else mid.lerp(end,(t-.5)*2)
    for s in [-1,1]:
     d=(direction*.55+sideways*s*.82+V((0,0,.18))).normalized();l=length*(.92-.34*t)*r.uniform(.75,1.15);b.spray(p,d,lod,needle,l)
   b.spray(mid,direction+V((0,0,.12)),lod,needle,length*1.03)
 # tapering terminal shoot
 b.spray(trunk(.89),V((.12,0,1)),lod,needle,.11)
 return b

def birch(lod):
 b=Builder(870);r=b.r; bark=(.64,.60,.49);leaf=(.91,.96,.78);n=[9,7,5][lod];trunk=lambda h:V((.028*sin(h*4),.023*h*h,h));b.tube([trunk(i/n*.98) for i in range(n+1)],[.028*(1-i/n)**.77+.002 for i in range(n+1)],bark,n,birch=True)
 for k in range([13,9,6][lod]):
  h=.26+.61*k/([13,9,6][lod]-1);a=k*2.399;d=V((cos(a),sin(a),0));l=(.21+.065*sin(k*1.8))*(1-.48*h);p=trunk(h);m=p+d*l*.58+V((0,0,.12));e=p+d*l+V((0,0,.18*(1-h)+.075));b.tube([p,m,e],[.009,.005,.001],bark,[6,4,3][lod],birch=True)
  for j in range([5,4,3][lod]):
   a2=a+j*2.399;q=m.lerp(e,(j+.3)/[5,4,3][lod]);d2=V((cos(a2),sin(a2),r.uniform(.15,.6))).normalized();end=q+d2*.10*(1-.3*h);b.tube([q,end],[.002,.0005],(.22,.14,.09),3)
   for i in range([3,2,1][lod]):
    a3=a2+i*2.399;anchor=q.lerp(end,(i+1)/([3,2,1][lod]+1));dv=V((cos(a3),sin(a3),r.uniform(-.25,.55))).normalized();b.spray(anchor,dv,lod,leaf,r.uniform(.13,.18),1)
 return b

def heath(lod):
 b=Builder(414);r=b.r;leaf=(.91,.90,.77);bark=(.18,.09,.055)
 for i in range([13,9,6][lod]):
  a=i*2.399;d=V((cos(a),sin(a),0));l=r.uniform(.34,.74);p=V((0,0,.015));m=d*l*.55+V((0,0,.22));e=d*l+V((0,0,r.uniform(.26,.54)));b.tube([p,m,e],[.021,.012,.003],bark,[5,4,3][lod]);
  for j in range([5,3,2][lod]):
   t=(j+1)/([5,3,2][lod]+1);q=m.lerp(e,t)
   for s in [-1,1]:
    a2=a+s*1.15;dv=V((cos(a2),sin(a2),r.uniform(.1,.65))).normalized();c=b.tint(leaf,.12);b.spray(q,dv,lod,c,r.uniform(.22,.34),2)
 return b

def slab(lod):
 b=Builder(537);r=b.r;n=[14,9,6][lod];rings=[]
 for j,(z,rad) in enumerate([(-.16,.69),(.01,1),(.17,.95),(.31,.62),(.34,.19)] if lod==0 else [(-.16,.70),(.035,1),(.28,.79),(.33,.27)] if lod==1 else [(-.16,.7),(.05,1),(.33,.55)]):
  ring=[]
  for i in range(n):
   a=i*2*pi/n;rr=rad*(.85+.18*sin(i*2.8)+.13*cos(i*1.49));x=rr*cos(a)+z*.42;y=.78*rr*sin(a);zz=z+.09*sin(i*1.8+j*.8)+.055*x;c=(.30,.32,.30) if (i+j*3)%6 else (.58,.58,.54)
   if j==2 and i%4==0:c=(.25,.31,.20)
   ring.append(b.vert((x,y,zz),b.tint(c,.13)))
  rings.append(ring)
 for j in range(len(rings)-1):
  for i in range(n):k=(i+1)%n;b.face((rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]))
 b.face(tuple(reversed(rings[0])));b.face(rings[-1]);return b

def encode(ob):
 m=ob.data;m.calc_loop_triangles();p=[];c=[];ix=[];uv=[(0,0)]*len(m.vertices);
 for loop in m.loops:uv[loop.vertex_index]=m.uv_layers.active.data[loop.index].uv[:];
 uvs=[round(q*65535) for pair in uv for q in pair]
 for v in m.vertices:
  x,y,z=v.co;p.extend([round(x*8192),round(z*8192),round(-y*8192)])
 for q in m.color_attributes['Pigment'].data:c.extend(round(max(0,min(1,t))*255) for t in q.color[:3])
 for t in m.loop_triangles:ix.extend(t.vertices)
 enc=lambda fmt,a:base64.b64encode(struct.pack('<'+str(len(a))+fmt,*a)).decode()
 return {'vertices':len(m.vertices),'triangles':len(ix)//3,'positions':enc('h',p),'colors':enc('B',c),'uvs':enc('H',uvs),'indices':enc('H',ix)}
models={'spruce':lambda l:spruce(l),'wind-spruce':lambda l:spruce(l,True),'birch':birch,'heath':heath,'slab':slab}; manifest={};objects={}
for name,fn in models.items():
 records=[];objects[name]=[]
 for lod in range(3):
  ob=fn(lod).obj(f'{name}_LOD{lod}');
  if name in ('spruce','wind-spruce','birch'):
   lo=min(v.co.z for v in ob.data.vertices);hi=max(v.co.z for v in ob.data.vertices)
   for v in ob.data.vertices:v.co=(v.co.x/(hi-lo),v.co.y/(hi-lo),(v.co.z-lo)/(hi-lo))
   ob.data.update()
  objects[name].append(ob);record=encode(ob);records.append({k:v for k,v in record.items() if k in ('vertices','triangles')}); (meshes/f'{name}-{lod}.js').write_text('// Generated from actual Blender mesh by tools/art/build_monadnock_vegetation.py\nexport default '+json.dumps(record,separators=(',',':'))+';\n')
  bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
  bpy.ops.export_scene.gltf(filepath=str(out/'glb'/f'{name}-LOD{lod}.glb'),export_format='GLB',use_selection=True)
  ob.hide_render=True;ob.hide_set(True)
 manifest[name]=records
# Arrange the highest LOD models for a native review render; native asset transforms kept identity before export.
for i,(name,obs) in enumerate(objects.items()):
 for j,ob in enumerate(obs):
  ob.location=(i*1.65,j*2.5,0);ob.hide_render=j!=0;ob.hide_set(j!=0)
  if name in ('heath','slab'):ob.scale=(.55,.55,.55)
# ground and light for native preview
bpy.ops.mesh.primitive_plane_add(size=200,location=(3,0,-.02));ground=bpy.context.object;ground.name='Review ground (not exported)';gm=bpy.data.materials.new('Review ground');gm.diffuse_color=(.12,.13,.11,1);gm.use_nodes=True;gm.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.16,.18,.15,1);ground.data.materials.append(gm)
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Review sky');scene.world.color=(.29,.29,.29)
def aim(obj,point):obj.rotation_euler=(V(point)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='AREA',location=(1,-3,5));light=bpy.context.object;light.data.energy=650;light.data.shape='DISK';light.data.size=5;aim(light,(3,0,.3))
bpy.ops.object.light_add(type='AREA',location=(5,3,4));light=bpy.context.object;light.data.energy=400;light.data.size=5;aim(light,(3,0,.3))
bpy.ops.object.camera_add(location=(3.3,-9,4.2));cam=bpy.context.object;aim(cam,(3.3,0,.35));cam.data.type='ORTHO';cam.data.ortho_scale=9;scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True;scene.render.resolution_x=1400;scene.render.resolution_y=530;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out/'previews'/'native-lineup.png')
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(out/'native'/'Monadnock_vegetation_LODs.blend'));bpy.ops.render.render(write_still=True)
(out/'evidence'/'mesh-inventory.json').write_text(json.dumps(manifest,indent=2)); print('MESH INVENTORY',json.dumps(manifest))
