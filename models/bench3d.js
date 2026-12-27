// Coordinates in breadboard pitches. The top surface is y=0, the mat is y=-1.7.
// Node voltages and signed currents come from the same solver as the reader.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {placement} from './clearance.mjs';
import {makePart} from './bench-parts.js';

const V=T.Vector3, cols=17, width=19.45, depth=15.68, floor=-1.7;
const names='pabcdefghijn';
const holes=new Map(), nets=new Map();
for (let row=0;row<names.length;row++) {
  const z=[-7,-5.5,-4.5,-3.5,-2.5,-1.5,1.5,2.5,3.5,4.5,5.5,7][row];
  for (let col=1;col<=cols;col++) {
    const id=names[row]+col;
    const net=row===0?'P':row===11?'N':(row<=5?'T':'B')+col;
    const hole={id,net,pos:new V(col-9,0,z)};
    holes.set(id,hole);
    if (!nets.has(net)) nets.set(net,[]);
    nets.get(net).push(hole);
  }
}

function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
}
function mapOf(ctx) {
  const tex=new T.CanvasTexture(ctx.canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
function mesh(root,geo,mat,x=0,y=0,z=0) {
  const m=new T.Mesh(geo,mat);
  m.position.set(x,y,z);
  root.add(m);
  return m;
}
function box(root,x,y,z,w,h,d,color,r=.07) {
  const m=mesh(root,new RoundedBoxGeometry(w,h,d,2,r),
    new T.MeshStandardMaterial({color,roughness:.65}),x,y,z);
  m.receiveShadow=m.castShadow=true;
  return m;
}
function disposeGroup(obj) {
  const resources=new Set();
  obj.traverse(m=>{
    if (m.geometry && !m.isSprite) resources.add(m.geometry);
    if (m.isInstancedMesh) resources.add(m);
    for (const mat of [m.material].flat()) if(mat){
      if (mat.map) resources.add(mat.map);
      resources.add(mat);
    }
  });
  resources.forEach(r=>r.dispose());
  obj.clear();
}

// A single texture for the antistatic mat. The faint ticks are registration
// marks, not a ruler. Keep the coloured power rails visually distinct.
function addMat(scene) {
  const ctx=canvas(1024,1024);
  ctx.fillStyle='#263c50';ctx.fillRect(0,0,1024,1024);
  const grains=ctx.getImageData(0,0,1024,1024);
  let seed=53;
  for(let i=0;i<grains.data.length;i+=4) {
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    const delta=(seed>>>28)-7;
    for(let c=0;c<3;c++)grains.data[i+c]+=delta;
  }
  ctx.putImageData(grains,0,0);
  for(let i=0;i<16;i++){
    const u=i*64;
    ctx.fillStyle=i%4?'#b1dafa16':'#b1dafa30';
    ctx.fillRect(u,0,1.6,1024);ctx.fillRect(0,u,1024,1.6);
    if(i%4)continue;
    for(let j=0;j<16;j+=4){
      ctx.fillRect(u-8,64*j,17,1.6);ctx.fillRect(u,64*j-8,1.6,17);
    }
  }
  const map=mapOf(ctx);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(8,8);
  const mat=mesh(scene,new T.PlaneGeometry(128,128),
    new T.MeshStandardMaterial({map,roughness:.95}),0,floor,0);
  mat.rotation.x=-Math.PI/2;mat.receiveShadow=true;
  // Diffuse contact shadow, in addition to the directional shadow map.
  const ao=canvas(512,448);
  ao.fillStyle='#000b';ao.filter='blur(11px)';ao.fillRect(32,33,448,382);
  const contact=mesh(scene,new T.PlaneGeometry(22.8,18.9),
    new T.MeshBasicMaterial({map:mapOf(ao),transparent:true,depthWrite:false}),0,floor+.004,.01);
  contact.rotation.x=-Math.PI/2;
}

// The stamped characters, registration lines and physical openings use one
// coordinate system. Every socket has a sloped rim, a well and two spring jaws.
function face(root,side,rail) {
  const z=side*(rail?7.11:3.414),d=rail?1.4:5.89;
  const m=box(root,0,-.682,z,width,1.364,d,0xefece3,.09);
  const c=canvas(1536,rail?112:466);
  c.scale(c.canvas.width/width,c.canvas.height/d);
  c.translate(width/2,d/2-z);
  c.fillStyle='#dfded8';c.fillRect(-width/2,z-d/2,width,d);
  const ink='#3b5259',tint=side>0?'#006bb2':'#be3629';
  c.textAlign='center';c.textBaseline='middle';
  function print(str,x,v,size,color=ink) {
    c.fillStyle=color;
    c.save();c.translate(x,v);c.scale(.01,.01);
    c.font='bold '+size*100+'px Arial, sans-serif';
    c.fillText(str,0,2);
    c.restore();
  }
  if (rail) {
    c.fillStyle=tint;c.fillRect(-8.53,side*7.46-.045,17.06,.09);
    print(side>0?'N −':'P +',-9.05,7*side,.49,tint);
    print(side>0?'−':'+',9.05,7*side,.8,tint);
  } else {
    for (let col=1;col<=cols;col++) {
      print(col,col-9,side*6.014,.44);
      if (side<0) print(col,col-9,side*.89,.39,'#758188');
    }
    for(const end of [-1,1]){
      for(let i=0;i<5;i++){
        print(names[i+(side<0?1:6)],end*9.03,i+(side<0?-5.5:1.5),.56);
      }
    }
  }
  for (const {pos:p} of holes.values()) {
    if(Math.abs(z-p.z)>d/2)continue;
    c.fillStyle='#dbd9d2';
    c.beginPath();c.roundRect(p.x-.233,p.z-.237,.466,.474,.055);c.fill();
    c.clearRect(p.x-.215,p.z-.215,.43,.43);
  }
  // Regenerate the UVs of the upper face after rounding the plastic edges.
  const {uv,position}=m.geometry.attributes;
  const top=m.geometry.groups[2];
  for (let i=top.start;i<top.start+top.count;i++)
    uv.setXY(i,.5+position.getX(i)/width,.5-position.getZ(i)/d);
  const cover=new T.MeshStandardMaterial({map:mapOf(c),roughness:.58,alphaTest:.55});
  const wall=m.material;
  m.material=[wall,wall,cover,wall,wall,wall];
}
function sockets(root) {
  const xyz=[],colors=[];
  function ring(r,y) {
    const k=.79*r;
    return [[-k,y,-r],[k,y,-r],[r,y,-k],[r,y,k],[k,y,r],[-k,y,r],[-r,y,k],[-r,y,-k]];
  }
  function quad(a,b,c,d,hex) {
    const rgb=new T.Color(hex).toArray();
    for(const p of [a,b,c,c,d,a]){xyz.push(...p);colors.push(...rgb)}
  }
  const levels=[ring(.25,.002),ring(.211,.005),ring(.136,-.097),ring(.13,-.27),ring(.0001,-.3)];
  const tints=[0xf4f1eb,0xc4c1b9,0x44403e,0x12171a];
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){
    const a=levels[i],b=levels[i+1],k=(j+1)%8;
    quad(a[j],b[j],b[k],a[k],tints[i]);
  }
  for(const s of [-1,1]){
    const a=s*.117,b=s*.071;
    quad([a,-.122,-.103],[b,-.177,-.103],[b,-.177,.103],[a,-.122,.103],0x977043);
    quad([b,-.177,-.103],[b,-.24,-.103],[b,-.24,.103],[b,-.177,.103],0x504330);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const wells=new T.InstancedMesh(geo,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.58}),holes.size);
  let i=0;
  const matrix=new T.Matrix4();
  for(const {pos} of holes.values()){
    matrix.makeRotationY(Math.abs(pos.z)===7?Math.PI/2:0);
    wells.setMatrixAt(i++,matrix.setPosition(pos));
  }
  wells.receiveShadow=true;
  root.add(wells);
}
function addBoard(root) {
  box(root,0,-1.523,0,width-.098,.345,depth-.09,'#acb3b4',.085);
  box(root,0,-.95,0,width-.15,1.15,depth-.19,'#cccbc4');
  box(root,0,-.374,0,width-.185,.055,.91,'#bcbbb1',.017);
  for(const side of [-1,1]){
    face(root,side,true);face(root,side,false);
    // Fixed DC supply feeds enter from the right, outside the usable holes.
    const z=side*7;
    const red=side<0;
    const line=new T.CatmullRomCurve3([new V(9.62,-.71,z),new V(10.45,-.74,z),
      new V(11.4,-1.24,z+.15*side),new V(14,-1.56,z+.16*side),new V(24,-1.56,z-1.1*side),
      new V(44,-1.56,z-2.1*side)]);
    const cable=mesh(root,new T.TubeGeometry(line,92,.14,12,false),
      new T.MeshStandardMaterial({color:red?0xcc3125:0x152434,roughness:.44}));
    cable.castShadow=true;
    box(root,9.78,-.71,z,.4,.65,.65,'#192839');
    box(root,10.12,-.71,z,.45,.48,.48,red?'#b83130':'#323841');
    for (const end of [-1,1]) {
      box(root,end*9.774,-.64,side*4.7,.22,.71,.34,'#e9e5d9',.027);
      box(root,end*9.85,-.64,side*4.7,.1,.71,.52,'#e0ded3',.022);
    }
  }
  sockets(root);
}

// Soft occlusion around the feet and under the low parts supplements the
// directional shadow. Nothing here is used to infer electrical connectivity.
function contactLayer(scene) {
  const c=canvas(640,512),map=mapOf(c);
  const shade=mesh(scene,new T.PlaneGeometry(20,16),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false}),0,.009,0);
  shade.rotation.x=-Math.PI/2;
  shade.renderOrder=-1;
  c.scale(32,32);c.translate(10,8);
  const spot=()=> {
    const grad=c.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,'#17202b60');grad.addColorStop(.56,'#17202b20');grad.addColorStop(1,'#17202b00');
    c.fillStyle=grad;c.fillRect(-1,-1,2,2);
  };
  return assembly=>{
    c.clearRect(-10,-8,20,16);
    for(const {a,b,part,height,meterIndex} of assembly){
      for(const p of [a,b]){
        c.save();c.translate(p.x,p.z);c.scale(.46,.48);spot();c.restore();
      }
      if(meterIndex>=0||part.kind==='wire')continue;
      c.save();c.translate((a.x+b.x)/2,(a.z+b.z)/2);
      c.rotate(Math.atan2(b.z-a.z,b.x-a.x));
      const led=part.kind==='led'||part.kind==='green';
      const radius=part.kind==='motor'?2.63:part.kind==='capacitor'?1.74:0;
      c.scale(radius||(led?1.49:2.35),radius||(led?1.37:part.kind==='switch'?1.31:.94));
      c.globalAlpha=1/(1+height);
      spot();c.restore();
    }
    map.needsUpdate=true;
  };
}

function addOverlays(scene) {
  // The overlay is never a raycast target. It is drawn on top so the hole
  // under a tall lead can still be selected.
  const w=20,h=16;
  const c=canvas(1280,1024),map=mapOf(c);
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const layer=mesh(scene,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map,transparent:true,depthTest:false,depthWrite:false}),0,.016,0);
  layer.rotation.x=-Math.PI/2;layer.renderOrder=8;
  c.scale(64,64);c.translate(w/2,h/2);
  const line=(a,b,width,color)=>{
    c.beginPath();c.lineWidth=width;c.lineCap='round';c.strokeStyle=color;
    c.moveTo(a.x,a.z);c.lineTo(b.x,b.z);c.stroke();
  };
  function highlight(hole,color) {
    if(!hole)return;
    const net=nets.get(hole.net);
    const p=hole.pos;
    line(net[0].pos,net.at(-1).pos,.77,color+'34');
    for(const other of net) {
      c.lineWidth=.045;c.strokeStyle=color+'af';
      c.beginPath();c.arc(other.pos.x,other.pos.z,.319,0,Math.PI*2);c.stroke();
    }
    c.lineWidth=.17;c.strokeStyle='#fff';
    c.beginPath();c.arc(p.x,p.z,.41,0,Math.PI*2);c.stroke();
    c.lineWidth=.096;c.strokeStyle=color;c.stroke();
  }
  let previous;
  return (state,hover,force=false)=>{
    const key=[state.first,state.selected,state.tool,hover,state.targets].join('|');
    if(!force&&key===previous)return;
    previous=key;
    const a=holes.get(state.first),b=holes.get(hover);
    const pick=state.parts.find(p=>p.id===state.selected);
    c.clearRect(-w/2,-h/2,w,h);
    if(pick&&!a) {
      for(const foot of [pick.a,pick.b]){
        const row=nets.get(holes.get(foot).net);
        line(row[0].pos,row.at(-1).pos,.77,'#d9910940');
      }
    }
    if(a&&b&&a!==b&&state.tool!=='select') {
      c.setLineDash([.17,.2]);line(a.pos,b.pos,.093,'#0076a9');c.setLineDash([]);
    }
    highlight(b,'#006ed1');highlight(a,'#008267');
    state.targets?.forEach((id,i)=>{
      const {x,z}=holes.get(id).pos;
      c.fillStyle='#004fa3';c.strokeStyle='white';c.lineWidth=.065;
      c.beginPath();c.arc(x,z,.435,0,Math.PI*2);c.fill();c.stroke();
      c.font='bold 0.60px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='white';c.fillText(state.first===id?'✓':String(i+1),x,z+.04);
    });
    layer.visible=!!a||!!b||!!pick||!!state.targets;
    map.needsUpdate=true;
  };
}

// At each contact strip, signed currents add along the copper clip. A lamp
// and a parallel voltmeter, for example, do not draw equal currents.
function runningEffects(group,models,result,flow,oldKey) {
  // A transient step can update every meter without rebuilding the 3D lines.
  // Keys include each clip segment's direction; branch directions alone are
  // insufficient at junctions where two currents can cancel.
  const plan=[];
  let key=(flow?'1':'0')+result.issues.filter(i=>i.level==='danger'||i.code==='breakdown')
    .map(i=>i.code+i.ids.join(',')).join(';');
  const links=[],alarms=[];
  const stamps=new Map();
  const hot=new Set(result.issues.filter(i=>i.level==='danger').flatMap(i=>i.ids));
  const signal=0x03b6d3,alert=0xff5722;
  function pulse(path,i,color,clip=false) {
    if(!flow)return;
    const sign=Math.abs(i)<1e-7||!path?0:Math.sign(i);
    key+=sign===1?'+':sign===0?'0':'-';
    if(sign)plan.push({path,i,color,clip});
  }
  function lineFor({path,i,color,clip}){
    const points=path.getSpacedPoints(Math.max(8,Math.ceil(path.getLength()*7)));
    const line=new T.Line(new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({color,opacity:clip ? .74:.42,transparent:true,depthWrite:false,depthTest:false}));
    line.renderOrder=2;group.add(line);
    const length=path.getLength();
    if(length>.06) links.push({path,color,length,sign:Math.sign(i),count:Math.max(1,Math.ceil(length/1.92))});
  }
  function stamp(hole,i) {
    const {pos,net}=holes.get(hole);
    if(!stamps.has(net))stamps.set(net,[]);
    stamps.get(net).push({pos,i});
  }
  for (const {part:p,model} of models.values()) {
    const branch=result.branches[p.id],i=branch?.i??0;
    if(p.kind!=='voltmeter')for(const path of model.paths)pulse(path,i,hot.has(p.id)?alert:0x0defee);
    stamp(p.a,i);stamp(p.b,-i);
    const issue=result.issues.find(x=>x.ids.includes(p.id)&&
       (x.level==='danger'||x.code==='breakdown'||x.code==='reverse'));
    if(issue)alarms.push({issue,model});
  }
  function alarmFor({issue,model}){
      const calm=issue.code==='breakdown'&&issue.level!=='danger';
      const ring=mesh(group,new T.RingGeometry(.86,1,48),
        new T.MeshBasicMaterial({color:calm?0x038ac2:0xeb431c,side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false}));
      ring.position.copy(model.target);
      ring.rotation.x=-Math.PI/2;ring.renderOrder=6;
      return ring;
  }
  for(const [net,list] of stamps){
    const rail=net==='P'||net==='N';
    if(rail)list.push({pos:new V(9.54,0,net==='P'?-7:7),i:result.current*(net==='P'?-1:1)});
    const axis=rail?'x':'z';
    list.sort((a,b)=>a.pos[axis]-b.pos[axis]);
    let current=0;
    for(let j=1;j<list.length;j++){
      current-=list[j-1].i;
      const a=list[j-1].pos.clone(),b=list[j].pos.clone();
      a.y=b.y=.031;
      pulse(new T.LineCurve3(a,b),current,signal,true);
    }
  }
  if(key===oldKey)return null;
  disposeGroup(group);
  plan.forEach(lineFor);
  const rings=alarms.map(alarmFor);
  const count=links.reduce((n,l)=>n+l.count,0);
  if(!count&&!rings.length)return {key,step:null};
  const dots=new T.InstancedMesh(new T.SphereGeometry(.094,10,7),
    new T.MeshBasicMaterial({depthWrite:false,depthTest:false,transparent:true}),count);
  dots.frustumCulled=false;dots.renderOrder=5;
  const shadow=new T.InstancedMesh(new T.SphereGeometry(.132,10,7),
    new T.MeshBasicMaterial({color:0x05343c,opacity:.6,depthWrite:false,depthTest:false,transparent:true}),count);
  shadow.frustumCulled=false;shadow.renderOrder=4;
  if(count){
    group.add(shadow,dots);
    let index=0;
    for (const {color,count:n} of links) for(let j=0;j<n;j++)dots.setColorAt(index++,new T.Color(color));
  }
  const matrix=new T.Matrix4(),v=new V();
  return {key,step:(seconds,still)=>{
    for(const ring of rings){
      const f=still ? .36:seconds%1;
      ring.scale.setScalar(.46+.8*f);ring.material.opacity=.93-.64*f;
    }
    let k=0;
    for(const {path,length,sign,count:n} of links)for(let i=0;i<n;i++) {
      let u=(i/n+(still ? .45/n:seconds*1.52/length))%1;
      path.getPointAt(sign===1?u:1-u,v);
      matrix.makeTranslation(v.x,v.y,v.z);
      dots.setMatrixAt(k,matrix);shadow.setMatrixAt(k++,matrix);
    }
    if(count)dots.instanceMatrix.needsUpdate=shadow.instanceMatrix.needsUpdate=true;
  }};
}

// The contact symbol is projected at the computed 3D overlap, independent
// of current flow. It stays visible before power is applied.
function contactsAt(group,collisions){
  disposeGroup(group);
  if(!collisions.length)return;
  const ink=canvas(128,128);
  ink.fillStyle='#b22d0c';ink.beginPath();ink.arc(64,64,56,0,2*Math.PI);ink.fill();
  ink.lineWidth=7;ink.strokeStyle='white';ink.stroke();
  ink.lineWidth=14;ink.lineCap='round';ink.beginPath();
  ink.moveTo(43,43);ink.lineTo(85,85);ink.moveTo(85,43);ink.lineTo(43,85);ink.stroke();
  const mat=new T.SpriteMaterial({map:mapOf(ink),transparent:true,depthTest:false,depthWrite:false});
  for(const {point} of collisions){
    if(!point)continue;
    const x=new T.Sprite(mat);
    x.renderOrder=10;
    x.position.fromArray(point);x.scale.setScalar(.90);
    group.add(x);
  }
}

function lightScene(world,renderer) {
  const key=new T.DirectionalLight(0xfff5e9,1.93);
  key.position.set(-9,23,-7);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-21,right:20,top:20,bottom:-20,near:1,far:58});
  key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00019;key.shadow.normalBias=.022;
  const rim=new T.DirectionalLight(0xd0e7ff,.65);
  rim.position.set(7,4,2);
  world.add(key,rim,new T.HemisphereLight(0xfcfcff,0xc1c8d4,1.30));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  // Softboxes reflected by metal legs, probe tips and the curved LED lens.
  const env=canvas(256,128);
  env.fillStyle='#949ca1';env.fillRect(0,0,256,128);
  env.fillStyle='#455266';env.fillRect(0,62,256,66);
  env.fillStyle='#ffffff';env.fillRect(12,14,64,48);env.fillRect(111,38,46,26);
  env.fillRect(182,18,33,54);
  const tex=mapOf(env);tex.mapping=T.EquirectangularReflectionMapping;
  world.environment=tex;world.environmentIntensity=.35;
  return ()=>{key.shadow.dispose();tex.dispose()};
}

export function bench3d(parent,{onHole,onPart,onHover}) {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','三维面包板。点孔接线，拖动旋转，Shift 加拖动平移，方向键旋转，按加减键缩放，Home 复位。');
  parent.append(canvas);

  const scene=new T.Scene(),cam=new T.OrthographicCamera(-14,14,9,-9,.1,130);
  const parts=new T.Group(),effects=new T.Group(),models=new Map();
  const lightsOff=lightScene(scene,renderer);
  scene.background=new T.Color('#23384c');
  addMat(scene);addBoard(scene);
  const overlay=addOverlays(scene),contacts=contactLayer(scene);
  const impacts=new T.Group();
  scene.add(parts,effects,impacts);
  let effectKey='',contactKey='',shapeKey='',ordered=[];

  let data={tool:'select',parts:[]},flowStep=null,frame=0,disposed=false,visible=true;
  let w=0,h=0,az=.095,el=.53,zoom=1,panX=0,panY=0,hover='',withMeter=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTime=0,lastPaint=0,seconds=0;
  function render(now){
    frame=0;
    if(!w||!h||disposed||!visible)return;
    const still=motion.matches||document.documentElement.classList.contains('no-anim');
    seconds+=Math.min(.1,(now-lastTime)/1000);lastTime=now;
    let moving=false;
    for(const {model} of models.values())moving=model.animate?.(seconds,still)||moving;
    flowStep?.(seconds,still||!!data.paused);
    renderer.render(scene,cam);
    lastPaint=now;
    if(!still&&(moving||(flowStep&&!data.paused)))frame=requestAnimationFrame(animate);
  }
  function animate(now){
    frame=0;
    if(visible&&!disposed){
      if(now-lastPaint<30)frame=requestAnimationFrame(animate);
      else render(now);
    }
  }
  function draw(){
    if(frame)cancelAnimationFrame(frame);
    if(visible&&!disposed)frame=requestAnimationFrame(render);
  }
  function frameCamera() {
    if(!w||!h)return;
    const center=withMeter?-3.1:.12;
    cam.position.setFromSphericalCoords(52,el,az);
    cam.lookAt(0,0,0);
    cam.position.x+=center;
    cam.position.y-=.46;
    const reach=withMeter?13.38:10.25;
    const c=Math.abs(Math.cos(az)),s=Math.abs(Math.sin(az));
    const wide=reach*c+8.08*s;
    const tall=(reach*s+8.1*c)*Math.cos(el)+1.56*Math.sin(el);
    const extra=withMeter ? .60+.74*Math.max(0,1-el/.53) : 0;
    const half=Math.max(tall+extra,wide*h/w);
    cam.left=-half*w/h;cam.right=half*w/h;cam.top=half;cam.bottom=-half;
    cam.translateX(panX);cam.translateY(panY+extra*.13);cam.zoom=zoom;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    draw();
  }
  function scale(factor,x=0,y=0){
    const prev=zoom;
    zoom=T.MathUtils.clamp(prev*factor,.72,4);
    const units=2*cam.top*(1/prev-1/zoom)/Math.max(h,1);
    panX+=x*units;panY-=y*units;
    frameCamera();
  }
  function camera(name){
    if(name==='in'||name==='out')return scale(name==='in'?1.24:1/1.24);
    const plan=name==='plan';
    az=plan?0:.095;el=plan ? .0001:.53;zoom=1;panX=panY=0;
    frameCamera();
  }
  const resize=new ResizeObserver(()=>{
    w=parent.clientWidth;h=parent.clientHeight;
    if(w&&h){renderer.setSize(w,h,false);frameCamera()}
  });
  resize.observe(parent);
  const visibility=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible)draw();
  });
  visibility.observe(canvas);
  const preference=new MutationObserver(draw);
  preference.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  motion.addEventListener('change',draw);

  function project(id){
    const v=holes.get(id)?.pos.clone().project(cam);
    return v?{x:(v.x+1)*w/2,y:(1-v.y)*h/2}:null;
  }
  const ray=new T.Raycaster(),plane=new T.Plane(new V(0,1,0),0),point=new V();
  function pick(event,partHit){
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(event.clientX-rect.left)/rect.width-1,y:1-2*(event.clientY-rect.top)/rect.height},cam);
    let hole='',best=.38;
    if(ray.ray.intersectPlane(plane,point)){
      for(const {id,pos} of holes.values()){
        const d=pos.distanceToSquared(point);
        if(d<best){hole=id;best=d}
      }
    }
    const placing=data.tool!=='select';
    let part='';
    if(partHit&&(!placing||!hole)) {
      const hit=ray.intersectObject(parts,true)[0];
      if(hit)part=hit.object.userData.part;
    }
    return {hole,part};
  }
  function focus(id) {
    if(id!==hover){
      hover=id;onHover?.(id);
      overlay(data,hover);draw();
    }
  }
  function turn(dx,dy) {
    az-=dx;el=T.MathUtils.clamp(el+dy,.0001,1.27);frameCamera();
  }
  function pan(dx,dy) {
    const unit=2*cam.top/zoom/Math.max(1,h);
    panX=T.MathUtils.clamp(panX-dx*unit,-18,18);
    panY=T.MathUtils.clamp(panY+dy*unit,-16,16);
    frameCamera();
  }
  const down=new Map();
  let dragged=false;
  canvas.onpointerdown=e=>{
    if(e.button>2)return;
    canvas.setPointerCapture(e.pointerId);
    down.set(e.pointerId,{x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,pan:e.shiftKey||e.button!==0});
    dragged=down.size>1;
  };
  canvas.onpointermove=e=>{
    const item=down.get(e.pointerId);
    if(!item){
      if(!down.size){
        const id=pick(e,false).hole;
        canvas.style.cursor=id?(data.tool==='select'?'pointer':'crosshair'):'grab';
        focus(id);
      }
      return;
    }
    const dx=e.clientX-item.x,dy=e.clientY-item.y;
    if (!dragged&&Math.hypot(e.clientX-item.px,e.clientY-item.py)<5)return;
    dragged=true;focus('');canvas.style.cursor='grabbing';
    if(down.size>1){
      const other=[...down.values()].find(p=>p!==item);
      const before=Math.hypot(item.x-other.x,item.y-other.y);
      const after=Math.hypot(e.clientX-other.x,e.clientY-other.y);
      const rect=canvas.getBoundingClientRect();
      if(before>4&&after>4)scale(after/before,(e.clientX+other.x)/2-rect.left-rect.width/2,
        (e.clientY+other.y)/2-rect.top-rect.height/2);
      pan(dx/2,dy/2);
    } else if(item.pan)pan(dx,dy);
    else turn(dx*.0085,-dy*.0085);
    item.x=e.clientX;item.y=e.clientY;
  };
  canvas.onpointerleave=()=>focus('');
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onwheel=e=>{
    e.preventDefault();
    const rect=canvas.getBoundingClientRect();
    scale(Math.exp(-T.MathUtils.clamp(e.deltaY*(e.deltaMode?14:1),-140,140)*.0022),
      e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2);
  };
  canvas.onpointerup=e=>{
    const item=down.get(e.pointerId);down.delete(e.pointerId);
    canvas.style.cursor='grab';
    if(!item||dragged||item.pan||Math.hypot(e.clientX-item.px,e.clientY-item.py)>=5)return;
    const {hole,part}=pick(e,true);
    if(part)onPart?.(part);
    else if(hole)onHole?.(hole);
    if(e.pointerType==='touch')focus('');
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>down.delete(e.pointerId);
  canvas.onkeydown=e=>{
    if(e.key==='+'||e.key==='=')camera('in');
    else if(e.key==='-')camera('out');
    else if(e.key==='Home')camera('home');
    else if(e.key.startsWith('Arrow')){
      const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft');
      const dy=(e.key==='ArrowDown')-(e.key==='ArrowUp');
      if(e.shiftKey)pan(dx*32,dy*32);else turn(dx*.1,dy*.1);
    } else return;
    e.preventDefault();
  };
  function update(state) {
    data=state;
    const result=data.running&&data.result?.ok?data.result:null;
    const existing=new Set(models.keys());
    let changed=false,hasMeter=false;
    const layout=JSON.stringify(data.parts);
    if(layout!==shapeKey){
      shapeKey=layout;
      ordered=placement(data.parts);
    }
    const playback={time:data.physics?.time,speed:data.speed,paused:data.paused,collisions:data.collisions};
    for(const spec of ordered){
      const {part,a,b,height,meterIndex}=spec;
      if(meterIndex===0)hasMeter=true;
      existing.delete(part.id);
      const signature=JSON.stringify([part,height,meterIndex]);
      let entry=models.get(part.id);
      if(!entry||entry.signature!==signature){
        if(entry){parts.remove(entry.model.object);disposeGroup(entry.model.object)}
        const model=makePart(part,new V().copy(a),new V().copy(b),{height,meterIndex});
        model.object.traverse(m=>{
          m.userData.part=part.id;
          if(!m.isMesh||m.userData.noShadow||m.material?.transparent)return;
          m.receiveShadow=m.castShadow=true;
        });
        parts.add(model.object);
        entry={model,part,signature};
        models.set(part.id,entry);
        changed=true;
      }
      const issues=result?.issues.filter(i=>i.ids.includes(part.id))||[];
      // The battery-backed ohmmeter is visible only with the bench supply off.
      // It receives the UI's independent resistance-measurement result.
      const ohms=part.kind==='ohm'&&data.tool==='ohm'&&!data.running&&data.probe;
      const reading=ohms?{v:ohms.value,i:0,p:0}:result?.branches[part.id]??null;
      entry.model.update(reading,issues,!!result||!!ohms,data.selected===part.id,data.physics?.parts?.[part.id],playback);
    }
    for(const id of existing){
      const old=models.get(id).model.object;
      parts.remove(old);disposeGroup(old);models.delete(id);changed=true;
    }
    parts.updateMatrixWorld(true);
    if(withMeter!==hasMeter){withMeter=hasMeter;frameCamera()}
    if(changed){contacts(ordered);renderer.shadowMap.needsUpdate=true}
    if(result){
      const next=runningEffects(effects,models,result,state.flow!==false,changed?'':effectKey);
      if(next){flowStep=next.step;effectKey=next.key}
    }else if(effectKey){
      disposeGroup(effects);effectKey='';flowStep=null;
    }
    const contactsNow=JSON.stringify(data.collisions||[]);
    if(contactKey!==contactsNow){contactsAt(impacts,data.collisions||[]);contactKey=contactsNow}
    overlay(data,hover,changed);
    draw();
  }
  return {update,camera,project,destroy(){
    disposed=true;
    if(frame)cancelAnimationFrame(frame);
    visibility.disconnect();resize.disconnect();preference.disconnect();
    motion.removeEventListener('change',draw);
    disposeGroup(scene);models.clear();lightsOff();renderer.dispose();
    canvas.remove();
  }};
}
