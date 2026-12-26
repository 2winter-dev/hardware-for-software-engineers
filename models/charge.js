import * as T from 'three';

// All four views share a focal point on the top wire. Distances are schematic.
export function copperModel(host) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {alpha:true,antialias:true});
  if (!context) return null;
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-7,7,4,-4,.01,140);
  camera.position.z=60;
  const sun=new T.DirectionalLight(0xffebd4,2.5),rim=new T.DirectionalLight(0x9bcfff,2.3);
  sun.position.set(-4,5,6);rim.position.set(1,-1,-4);
  scene.add(new T.HemisphereLight(0xfff9ec,0xa7bad4,1.65),sun,rim);
  const groups=Array.from({length:4},()=>new T.Group());
  const [loop,wire,crystal,electron]=groups;
  scene.add(...groups);
  const V=(x,y,z=0)=>new T.Vector3(x,y,z);
  const copper=0xd57c45, steel=0xb3c3d6, blue=0x4edafb;
  function mesh(g,geometry,color,p,metalness=.2) {
    const o=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness,roughness:.36}));
    o.position.copy(p);g.add(o);return o;
  }
  function bar(g,a,b,r,c) {
    const o=mesh(g,new T.CylinderGeometry(r,r,a.distanceTo(b),32),c,a.clone().lerp(b,.5));
    o.quaternion.setFromUnitVectors(V(0,1),b.clone().sub(a).normalize());return o;
  }
  const sphereGeometry=new T.SphereGeometry(1,24,18);
  function sphere(g,p,r,c) {
    const o=mesh(g,sphereGeometry,c,p);
    o.scale.setScalar(r);return o;
  }
  const tags=[];
  function label(g,text,p,h,color='#edf4ff') {
    const tex=document.createElement('canvas');
    tex.width=512;tex.height=104;
    const ctx=tex.getContext('2d');
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 68px sans-serif';ctx.fillText(text,256,54,500);
    const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;
    const o=new T.Sprite(new T.SpriteMaterial({map,depthTest:false}));
    o.position.copy(p);o.scale.set(512*h/104,h,1);o.renderOrder=5;g.add(o);
    if(g.isGroup) tags.push([o,h]);
  }
  // Source, switch, conductor, resistor and LED in series.
  const path=[V(-4.6,-1.08),V(-4.6,0),V(4.6,0),V(4.6,-4.55),V(-4.6,-4.55),V(-4.6,-3.55)];
  for (let i=0;i<path.length-1;i++) {
    if (i===1) continue;
    bar(loop,path[i],path[i+1],.09,copper);
  }
  bar(loop,V(-4.6,0),V(-3.5,0),.09,copper);
  bar(loop,V(-1.85,0),V(4.6,0),.09,copper);
  for (const x of [-4.6,4.6]) for(const y of [0,-4.55]) sphere(loop,V(x,y),.097,copper);
  const arm=new T.Group();arm.position.x=-3.5;loop.add(arm);
  bar(arm,V(0,0),V(1.65,0),.102,0xf6b945);
  for (const x of [-3.5,-1.85]) sphere(loop,V(x,0),.18,steel);
  for(const [a,b,r,c] of [[-3.66,-1.29,.59,0x307895],[-1.85,-1.29,.6,0xe19543],[-1.29,-1.05,.24,steel],[-3.69,-3.57,.6,steel]]) {
    bar(loop,V(-4.6,a),V(-4.6,b),r,c);
  }
  label(loop,'+  ',V(-5.18,-.7,.4),.64);label(loop,'−  ',V(-5.18,-3.98,.4),.64);
  label(loop,'3.3 V',V(-4.6,-2.58,.67),.52);
  label(loop,'开关',V(-2.97,1.11,.1),.56);
  label(loop,'铜线',V(0,.91,.1),.56,'#ffc696');
  label(loop,'220 Ω',V(2.54,.95,.1),.56);
  bar(loop,V(1.65,0),V(3.46,0),.3,0xf2cd91);
  for (const [x,c] of [[1.92,0xd22323],[2.25,0xd22323],[2.6,0x713f1f],[3.18,0xb78a18]]) {
    bar(loop,V(x,0),V(x+.126,0),.308,c);
  }
  const lens=new T.Group();loop.add(lens);
  const lamp=[bar(lens,V(4.6,-2.82),V(4.6,-2.11),.52,0x6b1824),
    sphere(lens,V(4.6,-2.11),.52,0x6b1824),bar(lens,V(4.6,-2.93),V(4.6,-2.76),.62,0x731827)];
  const glow=new T.PointLight(0xff503b,0,4);
  glow.position.set(4.55,-2.2,.95);loop.add(glow);
  label(loop,'LED',V(3.32,-2.28,.3),.55);
  const route = new T.CurvePath();
  for(let i=1;i<path.length;i++) route.add(new T.LineCurve3(path[i-1],path[i]));
  const signals=Array.from({length:26},()=>sphere(loop,V(0,0),.093,blue));
  // A cutaway of a stranded conductor with a magnified region at the origin.
  for(const s of [-1,1]) {
    bar(wire,V(2.56*s,0),V(8*s,0),1.1,0x146691);
    bar(wire,V(2.56*s,0),V(2.58*s,0),.97,0xe6edf4);
  }
  for(let i=0;i<7;i++){
    const a=i*Math.PI/3,r=i===6?0:.604,y=r*Math.cos(a),z=r*Math.sin(a);
    bar(wire,V(-2.63,y,z),V(2.63,y,z),.3,i%2?copper:0xc77136);
  }
  label(wire,'绝缘外皮',V(-3.89,1.75),.72);
  label(wire,'铜芯',V(0,1.75),.72,'#ffc696');
  const focus=mesh(wire,new T.TorusGeometry(.53,.035,10,50),blue,V(0,0,1.04));
  focus.material.emissive.set(blue);
  // Regular rows stand for ion cores. No orbital paths are implied.
  for (const z of [-.92,.92]) for (let i=-3;i<=3;i++) for(let j=-1;j<=1;j++) {
    const p=V(i*1.55,j*1.65,z);
    const o=sphere(crystal,p,.36,copper);
    if(z>0) label(o,'+',V(0,0,1.1),1.52);
  }
  const electrons=Array.from({length:42},(_,i)=>{
    const o=sphere(crystal,V(0,0),.151,blue);
    o.material.emissive.set(0x136990);label(o,'−',V(0,0,1.1),2.3);
    return o;
  });
  const single=sphere(electron,V(0,0),.87,blue);
  single.material.emissive.set(0x18638b);
  label(electron,'−',V(0,0,.98),1.55);
  label(electron,'一个电子',V(0,1.74),.8);
  label(electron,'−1.602 × 10⁻¹⁹ C',V(0,-1.82),1,'#9aeeff');
  const arrows=groups.map((g,i)=>{
    const a=new T.ArrowHelper(V(1,0),V(0,0),3,0xececec,.37,.32);
    g.add(a);a.position.y=[-2.14,-1.89,-2.53,-2.7][i];
    return a;
  });
  // During the zoom, let the same piece of wire fill the view before revealing
  // its next level of detail. Crossfade only while travelling between scales.
  const surfaces=groups.map(g=>{
    const materials=[];
    g.traverse(o=>{if(o.material)materials.push([o.material,o.material.transparent])});
    return materials;
  });
  let angle=-.14,tilt=-.27,drag,stage=0,target=0,clock=0,shift=0,on=false,current=false;
  let opened=1,paused=true,inView=false,frame=0,last=0;
  const reduced=()=>document.documentElement.classList.contains('no-anim');
  function request(){if (!frame && inView && !document.hidden) frame=requestAnimationFrame(draw)}
  function draw(now) {
    frame=0;
    if(!inView||document.hidden)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    const instant=reduced()||paused;
    const approach=(a,b,k)=>instant||Math.abs(a-b)<.002?b:a+(b-a)*Math.min(1,dt*k);
    stage=approach(stage,target,6);opened=approach(opened,on?0:1,10);
    const active=opened<.08&&on;
    arm.rotation.z=opened*.58;
    if (!instant) {clock+=dt;if(active)shift+=dt;}
    const i=Math.round(stage);
    for(let j=0;j<groups.length;j++){
      const g=groups[j],u=stage-j,dist=Math.abs(u);
      g.visible=dist<.68;
      if(!g.visible)continue;
      const weight=1-T.MathUtils.smoothstep(dist,.32,.68);
      if(g.userData.weight!==weight){
        for(const [m,transparent] of surfaces[j]){
          m.transparent=transparent||weight<1;
          m.opacity=weight;
          m.depthWrite=weight>=.5;
        }
        g.userData.weight=weight;
      }
      g.scale.setScalar(Math.pow(u>0?8:2.5,u));
      g.rotation.set(tilt,angle,0);
      g.position.y=j===0?1.92*Math.max(0,1-u*2):0;
    }
    for(const o of lamp)o.material.emissive.set(active?0xff401b:0x090000);
    glow.intensity=active?4*loop.userData.weight:0;
    const dir=current?1:-1;
    arrows.forEach((a,j)=>a.visible=active&&i===j);
    const a=arrows[i];
    a.position.x=-dir*1.5;a.setDirection(V(dir,0));a.setColor(current?0xffbc5b:blue);
    if(loop.visible) signals.forEach((o,k)=>{
      o.visible=active;
      o.material.color.set(current?0xffbc5b:blue);o.material.emissive.copy(o.material.color);
      o.position.copy(route.getPoint(((k/26+dir*shift*.084)%1+1)%1));o.position.z=.19;
    });
    if(crystal.visible) electrons.forEach((o,k)=>{
      const s=k*78.721;
      const x=5.3+k*3.752+.48*Math.sin(s+clock*3.34)+.2*Math.sin(7*clock+s)-.78*shift;
      o.position.set(((x%10.6+10.6)%10.6)-5.3,1.67*Math.cos(s*.66)+.42*Math.sin(s+clock*4),
        .63*Math.cos(k+clock*2.7));
    });
    renderer.render(scene,camera);
    if(stage!==target||opened!==(on?0:1)||(!instant&&(i===2||(active&&i===0))))request();
  }
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','铜线与回路三维模型。用方向键转动，Home 键复位。');
  canvas.onkeydown=e=>{
    const keys={ArrowLeft:[-.09,0],ArrowRight:[.09,0],ArrowUp:[0,-.09],ArrowDown:[0,.09],Home:[-.14-angle,-.27-tilt]};
    const delta=keys[e.key];
    if(!delta)return;
    e.preventDefault();
    angle=T.MathUtils.clamp(angle+delta[0],-.89,.89);
    tilt=T.MathUtils.clamp(tilt+delta[1],-.77,.77);request();
  };
  host.append(canvas);
  new ResizeObserver(()=>{
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    const half=Math.max(3.86,6.44*h/w);
    for(const [o,h] of tags){
      const scale=h*Math.min(1.54,Math.max(1,514/w));
      o.scale.set(512*scale/104,scale,1);
    }
    Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);request();
  }).observe(host);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;request()}).observe(host);
  new MutationObserver(request).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',request);
  canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,tilt];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag)return;
    angle=T.MathUtils.clamp(drag[2]+(e.clientX-drag[0])*.007,-.89,.89);
    tilt=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.007,-.77,.77);request();
  };
  canvas.onlostpointercapture=()=>drag=null;
  return opts=>{
    ({on,paused,current}=opts);target=opts.stage;
    if(opts.reset){angle=-.14;tilt=-.27;clock=shift=0;}
    request();
  };
}
