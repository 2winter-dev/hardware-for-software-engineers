import * as T from 'three';
import {breadboard} from './breadboard.js';
import {pointer} from './pointer.js';

window.hardwareView=(parent,n)=>{
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  parent.append(canvas);
  const world=new T.Scene(), group=new T.Group();
  const cam=new T.OrthographicCamera(-12,12,8.5,-8.5,.1,100);
  const key=new T.DirectionalLight(0xfff6ee,2.2);key.position.set(-5,11,6);
  const rim=new T.DirectionalLight(0xd0e4ff,1.15);rim.position.set(7,5,-6);
  world.add(group,new T.HemisphereLight(0xf8fbff,0xb8b5b0,1.65),key,rim);
  const model=n===15?pointer(group):null;
  let az,el,zoom,drag=null,frame,previous;
  function render(now){
    frame=0;
    const instant=document.documentElement.classList.contains('no-anim');
    const moving=model?.animate(Math.min(.08,(now-previous)/1000||.016),instant);
    previous=now;
    cam.position.setFromSphericalCoords(26,el,az);
    cam.lookAt(0,0,0);cam.zoom=zoom;
    cam.updateProjectionMatrix();
    renderer.render(world,cam);
    if(moving)draw();
  }
  function draw(){if(!frame)frame=requestAnimationFrame(render)}
  function camera(name){
    zoom=1;
    az=name==='plan'?0:n===9?.28:.32;
    el=name==='plan'?.002:n===9?.58:.82;
    if(name==='plan'&&n===15)az=.06;
    draw();
  }
  new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=parent;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const half=Math.max(8.5,11*h/w);
    cam.left=-half*w/h;cam.right=half*w/h;cam.top=half;cam.bottom=-half;
    draw();
  }).observe(parent);
  canvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    az+=(drag.x-e.clientX)*.009;el=Math.max(.002,Math.min(1.47,el+(drag.y-e.clientY)*.009));
    drag.x=e.clientX;drag.y=e.clientY;draw();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.tabIndex=0;canvas.setAttribute('aria-label','三维模型。方向键旋转，加减键缩放，Home 复位');
  canvas.onkeydown=e=>{
    switch(e.key){
      case 'ArrowRight':az-=.1;break;
      case 'ArrowLeft':az+=.1;break;
      case 'ArrowUp':el=Math.max(.002,el-.1);break;
      case 'ArrowDown':el=Math.min(1.47,el+.1);break;
      case '+':case '=':zoom=Math.min(2,zoom+.1);break;
      case '-':zoom=Math.max(.7,zoom-.1);break;
      case 'Home':camera('home');break;
      default:return;
    }
    e.preventDefault();draw();
  };
  camera('home');
  return {camera,update(state){
    if(model)model.update(state);
    else{
      group.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();o.dispose?.()});
      group.clear();
      breadboard(T,group,state);
    }
    draw();
  }};
};

import {copperModel} from './charge.js';
window.copperModel=copperModel;
