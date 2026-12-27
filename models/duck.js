import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Original exploded teaching layout, not a printable or calibrated model.
// IDs: fanhao375/microduck-replica, software/image/calib/hd1910-calibration.option-a.toml.
// Axis families: docs/wiring3d/model/duck.json. No sign or angle information.
// Local coordinates: +X is the robot's left, +Y up, +Z forward.
const xyz=(...a)=>new T.Vector3(...a);
const axes={x:xyz(1,0,0),y:xyz(0,1,0),z:xyz(0,0,1)};
const white=0xe6edf2,black=0x1d2634,rubber=0x303948,blue=0x1262b9,metal=0xbac7d2,
      gold=0xfbb42d,pcb=0x12746b,red=0xe12633,glass=0x0c1c2c;

function assemble(scene,joints){
  const materials=new Map();
  function make(parent,geo,color,x,y,z){
    if(!materials.has(color)){
      materials.set(color,new T.MeshStandardMaterial({color,roughness:color===glass?.19:.46,
        metalness:color===metal?.45:.09}));
    }
    const obj=new T.Mesh(geo,materials.get(color));
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  const box=(parent,x,y,z,w,h,d,c,r=1)=>make(parent,r?
    new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d),c,x,y,z);
  function disc(parent,x,y,z,r,h,c,axis='z'){
    const p=make(parent,new T.CylinderGeometry(r,r,h,r<2?8:32),c,x,y,z);
    p.quaternion.setFromUnitVectors(axes.y,axes[axis]);return p;
  }
  function bar(a,b,width,depth,c){
    const pos=xyz(...a),end=xyz(...b),dir=end.clone().sub(pos);
    const p=box(scene,...pos.lerp(end,.5).toArray(),width,dir.length()+width*.33,depth,c,1.3);
    p.quaternion.setFromUnitVectors(axes.y,dir.normalize());
  }
  function cable(color,...points){
    const path=new T.CatmullRomCurve3(points.map(p=>xyz(...p)));
    make(scene,new T.TubeGeometry(path,28,.72,6,false),color,0,0,0);
  }
  // A hub on each bearing is intentionally oversized for readability.
  function servo(id,x,y,z,axis,sign=1){
    const group=new T.Group();
    scene.add(group);group.position.set(x,y,z);
    group.quaternion.setFromUnitVectors(axes.z,axes[axis].clone().multiplyScalar(sign));
    group.userData.id=id;
    box(group,0,0,0,22,24,20,black,2);
    const housing=box(group,0,0,0,22.8,24.7,11,rubber,2);
    housing.material=housing.material.clone();
    box(group,0,0,9,23.5,25.4,5,black,1.6);
    box(group,0,0,-9,23.5,25.4,4,black,1.4);
    for(const side of [-1,1]){
      disc(group,0,0,side*12,9.5,2,black);
      disc(group,0,0,side*13.7,8,2,metal);
      disc(group,0,0,side*15,4.5,2,black);
      disc(group,0,0,side*16,2.1,1.2,metal);
      for(const t of [-1,1]){
        disc(group,t*9.1,side*10.1,11.7,1.25,.9,metal);
        disc(group,t*6.1,0,side*15,1,.9,rubber);
      }
    }
    joints.set(id,{group,housing,pos:group.position,axis:id===34?null:axis});
  }

  for (const s of [-1,1]){
    const i=s===1?20:10;
    servo(i,s*19,139,1,'y',-1);
    servo(i+1,s*19,107,3,'z');
    servo(i+2,s*51,107,1,'x',s);
    servo(i+3,s*51,66,-27,'x',s);
    servo(i+4,s*51,29,2,'x',s);
    box(scene,s*19,123,1,30,4.3,26,rubber);
    box(scene,s*35,106,1,11,26,15,black);
    box(scene,s*51,15,2,33,4,28,red);
    // Contact shadows anchor the feet without a continuously updated shadow map.
    for(let j=0;j<7;j++){
      const shadow=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({
        transparent:true,opacity:.09,depthWrite:false,color:0x06131e}));
      shadow.position.set(s*51,.01,4);
      shadow.scale.set(24+j*3,33+j*3,1);
      shadow.rotation.x=-Math.PI/2;
      scene.add(shadow);
    }
    for(const dx of [-12.8,12.8]){
      const x=s*(51+dx);
      // The knee lies behind the hip and ankle in this illustrative stance.
      bar([x,104,-5],[x,71,-25],4,15,black);
      bar([x,61,-22],[x,33,-1],4,15,black);
      bar([x,27,1],[x,11,1],5,21,red);
    }
    box(scene,s*51,5,5,47,11,63,gold,4);
    box(scene,s*51,10,5,46,8,62,red,3.8);
    box(scene,s*51,12,29,43,6,14,red,2);
    for(let k=-2;k<=2;k++)box(scene,s*51,2,k*11+5,44,4,5,gold,.9);
    for(const dz of [-15,23])for(const sx of [-1,1])disc(scene,s*51+sx*16,14,dz,1.8,1.6,metal,'y');
    box(scene,s*19,138,14,39,31,15,white,5);
    box(scene,s*19,102,20,16,4,2,black);
    for(const off of [-5,5])disc(scene,s*19+off,102,21.5,1,.8,metal);
    for(const [n,c] of [black,rubber,black].entries()){
      cable(c,[s*23,139,-7],[s*37,130,-11-n],[s*35,110,-20-n],[s*47,102,-10]);
      cable(c,[s*52,98,-9],[s*(54+n),89,-34],[s*(55+n),68,-44],[s*54,66,-32]);
      cable(c,[s*51,62,-36],[s*(50+n*2),36,-28],[s*51,24,-8]);
    }
  }
  // Rear battery, carrier, distribution boards, IMU.
  box(scene,0,135,-34,63,67,31,black,4);
  for(let n=-2;n<=2;n++)box(scene,n*10,134,-50,3,50,2,rubber);
  box(scene,0,152,-51,39,9,2,gold);
  box(scene,0,155,0,82,6,46,white,2);
  box(scene,0,160,-7,73,2,35,pcb);
  box(scene,0,164,-8,19,6,18,black);
  box(scene,-22,164,3,19,3,13,blue);
  for(const s of [-1,1]){
    box(scene,s*36,140,1,6,29,42,white,2);
    for(let n=-1;n<=1;n++)box(scene,s*39,141,n*9,2,14,4,rubber);
    for(let n=0;n<4;n++)box(scene,s*26,165,-18+n*7,13,6,5,white);
    for(const z of [-16,10])disc(scene,s*34,161,z,2,8,gold,'y');
    cable(s===1?red:black,[s*14,150,-38],[s*26,172,-32],[s*23,165,-18]);
  }
  box(scene,0,160,17,56,12,6,pcb);
  for(let n=-2;n<=2;n++)box(scene,n*10,161,21,8,7,4,white);
  servo(30,0,159,37,'x',1);
  servo(31,0,207,27,'x',-1);
  servo(32,0,237,27,'y',-1);
  servo(33,0,251,-4,'z',-1);
  servo(34,26,248,41,'x',1);
  for(const s of [-1,1]){
    bar([s*13,159,37],[s*13,207,27],4,18,black);
    bar([s*14,160,37],[s*14,208,27],5,5,metal);
  }
  for(const [n,c] of [red,black,gold].entries())
    cable(c,[-12+n*2,161,14],[-10+n*2,179,11],[-10+n*2,206,13],[-7+n*2,224,27]);
  for(const [x,y,z] of [[0,159,50],[0,207,40],[-51,30,15],[51,30,15]]){
    box(scene,x,y,z,15,19,1,black,.3);
    box(scene,x-4,y,z+1,5,13,1.5,metal,.2);
    for(const n of [-1,0,1])disc(scene,x+4,y+n*5,z+1,1.3,1,[gold,pcb,red][n+1]);
  }
  box(scene,0,184,32,21,29,21,black,1.6).rotation.x=-.2;
  // The arched hood is open at the rear so that rotating the model
  // exposes the head board without copying a mechanical CAD part.
  box(scene,0,224,27,85,6,86,white,2);
  box(scene,0,276,27,45,6,92,white,2);
  box(scene,0,256,60,77,34,3,pcb);
  box(scene,0,253,56,23,19,5,black);
  box(scene,0,270,0,51,5,35,pcb);
  for(let i=-1;i<=1;i++)box(scene,i*13,264,6,10,6,12,rubber);
  for(const s of [-1,1]){
    box(scene,s*25,248,-15,7,47,4,white);
    box(scene,s*31,260,16,6,8,55,metal);
    disc(scene,s*25,260,-18,2,2,metal);
    cable(s===1?gold:black,[s*14,227,14],[s*24,248,-3],[s*31,259,21],[s*31,256,59]);
  }
  for(let n=-6;n<=6;n++)box(scene,n*5,269,57,2.4,5,3,gold,.3);
  const arch=(w,h)=>{
    const a=new T.Shape();
    a.moveTo(-w,0);
    a.bezierCurveTo(-w+3,h*.92,-w*.62,h,0,h);
    a.bezierCurveTo(w*.62,h,w-3,h*.92,w,0);
    a.lineTo(-w,0);return a;
  };
  const hood=arch(52,56);
  const hole=arch(47,51);
  hood.holes.push(hole);
  const extrude=(shape,z,depth,c)=>make(scene,
    new T.ExtrudeGeometry(shape,{depth,bevelThickness:.8,bevelSize:.7,bevelSegments:3,curveSegments:20}),c,0,229,z);
  extrude(hood,-19,103,white);
  extrude(arch(47,51),73,5,0x908e83);
  box(scene,23,249,78,12,6,2,rubber,1);
  box(scene,24,249,79,10,4.5,.7,0x655f54,.3);
  disc(scene,0,252,82,17,9,gold);
  disc(scene,0,252,87,11,2,0xdea02c);
  disc(scene,0,252,88,8.5,2,black);
  disc(scene,0,252,89.1,7,1,glass);
  disc(scene,-2,255,90,1.9,1,0xd1e5e2);
  for(const s of [-1,1]){
    bar([s*45,241,30],[s*45,216,67],5,10,red);
    disc(scene,s*52,241,30,5,4,metal,'x');
    disc(scene,s*54,241,30,2,3,rubber,'x');
  }
  box(scene,0,228,34,104,6,108,red,2.8);
  box(scene,0,222,58,94,10,47,0xbf1829,4);
  box(scene,0,212,60,96,7,50,red,3);
  box(scene,0,216,64,88,2,40,black,1);
}

export function createDuck(host,onSelect){
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{antialias:true});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  const scene=new T.Scene(),joints=new Map();
  scene.background=new T.Color(0x21374d);
  const key=new T.DirectionalLight(0xfff7e6,2.4),rim=new T.DirectionalLight(0xa4d7ff,2);
  key.position.set(4,8,6);rim.position.set(-6,7,-4);
  scene.add(key,rim,new T.HemisphereLight(0xfffcfc,0xc0d4e5,1.73));
  const grid=new T.GridHelper(480,24,0x547998,0x3b526d);
  grid.position.y=-1;scene.add(grid);
  assemble(scene,joints);
  const cam=new T.OrthographicCamera(-190,190,164,-164,.1,1700);
  const controls=new OrbitControls(cam,canvas);
  controls.enablePan=false;controls.minZoom=.68;controls.maxZoom=3.2;
  controls.minPolarAngle=.1;controls.maxPolarAngle=2.7;
  controls.target.set(0,142,10);
  const zone=document.createElement('div');
  zone.style.cssText='position:absolute;inset:0;overflow:hidden';
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  canvas.setAttribute('aria-label','Microduck 教学模型。拖动旋转，滚轮或双指缩放，点编号选择关节。');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden';
  svg.setAttribute('aria-hidden','true');
  zone.append(canvas,svg);host.append(zone);
  let width=0,height=0,frame=0,active=null,dead=false;
  const project=point=>{
    const p=point.clone().project(cam);
    return [(1+p.x)*width/2,(1-p.y)*height/2];
  };
  const groups=[ [30,31,32,33,34],[10,11,12,13,14],[20,21,22,23,24] ];
  let lost=new Set();
  function labels(){
    const rows=[[],[]],cx=width/2;
    const reverse=cam.position.z<controls.target.z;
    const points=new Map();
    for(const [index,list] of groups.entries()){
      for(const id of list){
        const [x,y]=project(joints.get(id).pos);
        if(y<0||y>height||x<0||x>width)continue;
        const side=index===0?Number(id===34||id===32):Number((index===2)!==reverse);
        rows[side].push({id,x,y});points.set(id,[x,y]);
      }
    }
    let rays='',marks='',cross='';
    const r=Math.min(15,Math.max(10,height/32)),gap=2*r+5;
    rows.forEach((row,i)=>{
      row.sort((a,b)=>a.y-b.y||a.id-b.id);
      let prev=-r;
      row.forEach(({x,y,id},k)=>{
        const sy=Math.min(height-r-6-gap*(row.length-1-k),Math.max(r+6,y,prev+gap));
        prev=sy;
        const sx=cx+(i?1:-1)*Math.min(cx-r-8,height*.47);
        const chosen=active===id,absent=lost.has(id);
        const ink=absent?'#ff887b':chosen?'#ffbf36':'#badeff',bg=chosen?'#ffbf36':absent?'#612735':'#12273f';
        const path='<path fill="none" stroke="'+ink+'" opacity="'+(chosen?1:.72)+'" stroke-width="'+(chosen?2.4:1)+'" d="M'+x+' '+y+'L'+sx+' '+sy+'"/>';
        if(chosen)cross+=path;else rays+=path;
        marks+='<g data-duck-id="'+id+'" style="pointer-events:all;cursor:pointer"><circle cx="'+sx+'" cy="'+sy+'" r="'+r+'" fill="'+bg+'" stroke="'+ink+'" stroke-width="'+(absent?'2.4':'1.4')+'" stroke-dasharray="'+(absent?'5 3':'none')+'"/>'+
          '<text x="'+sx+'" y="'+sy+'" text-anchor="middle" dy=".35em" style="font:bold '+(r*.97)+'px monospace;fill:'+(chosen?'#182939':'white')+'">'+id+'</text></g>';
      });
    });
    if(points.has(active)){
      const [x,y]=points.get(active),{pos,axis}=joints.get(active);
      if(axis){
        const p=project(pos.clone().addScaledVector(axes[axis],34));
        const q=project(pos.clone().addScaledVector(axes[axis],-34));
        cross+='<path d="M'+p.join(' ')+'L'+q.join(' ')+'" stroke="#ffca51" stroke-width="3" stroke-dasharray="5 3"/>';
      }
      cross+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="#ffce4c" stroke-width="2.3" fill="#ffce4c" fill-opacity=".18"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="#ffce4c"/>';
    }
    svg.innerHTML=rays+cross+marks;
  }
  function paint(){
    frame=0;
    if(!width||!height||dead)return;
    renderer.render(scene,cam);labels();
  }
  function redraw(){if(!dead&&!frame)frame=requestAnimationFrame(paint)}
  function resize(){
    width=zone.clientWidth;height=zone.clientHeight;
    if(!width||!height)return;
    renderer.setSize(width,height,false);
    const v=Math.max(167,130*height/width);
    cam.left=-(cam.right=v*width/height);cam.top=v;cam.bottom=-v;
    cam.updateProjectionMatrix();redraw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(zone);
  controls.addEventListener('change',()=>{retarget();redraw()});
  function select(id){
    active=joints.has(Number(id))?Number(id):null;
    for(const [n,joint] of joints){
      joint.housing.material.color.setHex(n===active?gold:rubber);
      joint.housing.material.emissive.setHex(n===active?0x784100:0);
    }
    retarget();redraw();
  }
  function retarget(){
    // At high magnification keep the part the reader picked on screen.
    const center=xyz(0,142,10);
    if(active!==null)center.lerp(joints.get(active).pos,T.MathUtils.clamp((cam.zoom-1)*.87,0,1));
    const delta=center.sub(controls.target);
    cam.position.add(delta);controls.target.add(delta);
  }
  function view(name){
    if(name==='in'||name==='out'){
      cam.zoom=T.MathUtils.clamp(cam.zoom*(name==='in'?1.23:1/1.23),controls.minZoom,controls.maxZoom);
    }else{
      cam.zoom=1;controls.target.set(0,142,10);
      const offsets={front:[0,0,600],back:[0,0,-600],left:[600,0,0],right:[-600,0,0]};
      cam.position.copy(controls.target).add(xyz(...(offsets[name]||[320,93,510])));
    }
    retarget();cam.updateProjectionMatrix();controls.update();redraw();
  }
  function choose(id){select(id);onSelect?.(id)}
  svg.onclick=e=>{
    const el=e.target.closest('[data-duck-id]');
    if(el)choose(Number(el.dataset.duckId));
  };
  let start;
  canvas.addEventListener('pointerdown',e=>{start=e.isPrimary?[e.clientX,e.clientY]:null});
  canvas.addEventListener('pointerup',e=>{
    if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/width*2-1,1-(e.clientY-rect.top)/height*2),cam);
    const hit=ray.intersectObjects([...joints.values()].map(j=>j.group),true)[0];
    if(hit)choose(hit.object.parent.userData.id);
  });
  resize();view('home');
  return {select,view,markMissing(ids){lost=new Set(ids);redraw()},dispose(){
    dead=true;cancelAnimationFrame(frame);controls.dispose();observer.disconnect();
    const mats=new Set();
    scene.traverse(obj=>{obj.geometry?.dispose();if(obj.material)mats.add(obj.material)});
    for(const m of mats)m.dispose();
    renderer.dispose();zone.remove();
  }};
}
