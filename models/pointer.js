// Explanatory model. Distances and pointer deflection are exaggerated for legibility.
import * as T from 'three';

export function pointer(root) {
  function part(group,geometry,color,x,y,z,params={}){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.54,...params}));
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  function block(x,y,z,w,h,d,color,g=root){
    return part(g,new T.BoxGeometry(w,h,d),color,x,y,z);
  }
  function disc(x,y,z,r,h,color,g=root){
    return part(g,new T.CylinderGeometry(r,r,h,48),color,x,y,z);
  }
  function tag(text,x,y,z,w){
    const c=document.createElement('canvas');c.width=512;c.height=100;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#173458'; ctx.beginPath();ctx.roundRect(2,2,508,96,25);ctx.fill();
    ctx.font='bold 60px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';ctx.fillText(text,256,54);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
    const item=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false}));
    item.scale.set(w,w/5,1);item.position.set(x,y,z);item.renderOrder=2;root.add(item);
  }
  const navy=0x123360, blue=0x2356bd, silver=0xb6c6cf, bone=0xfffdfa, amber=0xf06023;
  // A small optical module facing a sliding target.
  block(-7,1,-2,.3,3.6,5,0x00635b);
  block(-6.7,1.4,-2,.45,1.35,2.35,0x182335);
  for(const z of [-2.6,-1.4]){
    disc(-6.4,1.4,z,.34,.14,silver).rotation.z=Math.PI/2;
    disc(-6.3,1.4,z,.25,.14,0x24324e).rotation.z=Math.PI/2;
  }
  for(let j=0;j<6;j++){
    block(-7,.05,-4+j*.8,.8,.39,.39,navy);
    block(-7.6,.05,-4+j*.8,1.1,.16,.16,0xc3a052);
  }
  for(const z of [-4,0])disc(-6.8,2.32,z,.24,.12,0xd7bd7a).rotation.z=Math.PI/2;
  block(-6.95,-.84,-2,2.3,.2,5.7,navy);
  tag('VL53L0X',-7.1,3.8,-2.4,4);
  const target=new T.Group();root.add(target);
  block(0,1.55,-2,.18,4.9,5.5,bone,target);
  block(0,-.84,-2,1.4,.26,5.7,blue,target);
  const ray=block(0,1.4,-2,.99,.075,.15,amber);
  const rail=block(1,-.9,-5.3,16,.18,1,0xe5c68f);
  for(let i=0;i<46;i++)block(-6.1+i*.32,-.79,-5.68+(i%5===0?.21:.06),.04,.04,i%5===0?.65:.34,navy);
  // Servo below the light path, so it never occludes the target.
  const base=new T.Group();root.add(base);base.position.set(-.1,-1,4.25);
  block(-.7,.92,0,4.65,2.9,2.5,blue,base);
  block(-.7,2.1,0,5.7,.24,2.5,0x21499b,base);
  disc(0,2.39,0,1.29,.52,blue,base);
  disc(0,2.74,0,.67,.28,silver,base);
  for(const x of [-3.22,1.82])disc(x,2.22,0,.17,.055,navy,base);
  for(const [i,color] of [0x592619,0xe62f22,0xff911e].entries()){
    const points=[[-2.95,.7+i*.21,0],[-4,.7+i*.21,0],[-5.75,-.15,.24+i*.25],[-8,-.36,1.6+i*.23],[-9,-.36,.8+i*.23]];
    part(base,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),40,.098,10),color,0,0,0);
  }
  const hand=new T.Group();base.add(hand);hand.position.y=3.03;
  block(2.01,0,0,4,.28,.69,bone,hand);
  disc(0,0,0,.72,.43,bone,hand);disc(0,.25,0,.28,.1,navy,hand);
  for(let i=1;i<6;i++)disc(.6+i*.52,.15,0,.12,.02,silver,hand);
  block(3.9,.01,0,.42,.31,.74,amber,hand);
  tag('FS90',-2.4,3.66,4.38,2.8);
  tag('1500 µs',6.5,2,5.2,4);
  tag('1650 µs',6.2,2,2.2,4);
  let goal=0;
  return {
    update({distance,us,fail}){
      target.position.x=-5.56+distance*.031;
      ray.position.x=(target.position.x-6.3)/2;
      ray.scale.x=target.position.x+6.3;
      ray.visible=!fail;goal=us===1650?.42:-.10;
    },
    animate(dt,instant){
      hand.rotation.y+=(goal-hand.rotation.y)*(instant?1:1-Math.exp(-dt*20));
      return Math.abs(goal-hand.rotation.y)>.0001;
    }
  };
}
