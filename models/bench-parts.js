// Pitch units (2.54 mm), y up. All paths follow the electrical A → B orientation.
// Conductors end below the plastic face so no lead floats above its contact.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const v = (x,y,z) => new T.Vector3(x,y,z);
const up = v(0,1,0);
const metal = {roughness:.3,metalness:.74};
const silver = 0xbcc6d0, black = 0x202635, ruby=0xd41221, gold=0xc79736;
const standard = (color, params) => new T.MeshStandardMaterial({color,roughness:.48,...params});
function add(parent,geo,material,p) {
  const m=new T.Mesh(geo,material);
  m.position.copy(p);
  parent.add(m);
  return m;
}
function box(parent,p,w,h,d,mat,r=0) {
  return add(parent,r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d),mat,p);
}
function cyl(parent,p,r,h,mat,top=r) {
  return add(parent,new T.CylinderGeometry(top,r,h,28),mat,p);
}
function lathe(parent,p,profile,mat) {
  return add(parent,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),mat,p);
}
function curve(points) {
  return new T.CatmullRomCurve3(points);
}
function tube(parent,points,r,mat,steps=18) {
  const c=curve(points);
  add(parent,new T.TubeGeometry(c,steps,r,10),mat,v(0,0,0));
  return c;
}
function face(parent,p,w,d,texture) {
  const panel=add(parent,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:texture}),p);
  panel.rotation.x=-Math.PI/2;
  panel.userData.noShadow=true;
  return panel;
}
function canvasMap(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return [map,c.getContext('2d')];
}
function effect(node) {
  node.userData.noShadow=true;
  node.raycast=()=>{};
  return node;
}
function halo(parent,center,width,tint,onBoard=false) {
  const [map,c]=canvasMap(96,96);
  const wash=c.createRadialGradient(48,48,0,48,48,48);
  wash.addColorStop(0,'#fff');wash.addColorStop(.34,'#ffffff70');
  wash.addColorStop(.7,'#ffffff18');wash.addColorStop(1,'#ffffff00');
  c.fillStyle=wash;c.fillRect(0,0,96,96);
  const art={map,color:tint,transparent:true,depthWrite:false};
  const flare=onBoard
    ?new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial(art))
    :new T.Sprite(new T.SpriteMaterial({...art,blending:T.AdditiveBlending}));
  if(onBoard)flare.rotation.x=-Math.PI/2;
  effect(flare);
  parent.add(flare);
  flare.position.copy(center);flare.scale.setScalar(width);
  flare.visible=false;
  return flare;
}

// Don't round arbitrary input values to a misleading colour code. Only exact
// two- and three-significant-digit values have these four-/five-band bodies.
const digits=[0x141217,0x72351e,0xcc1d15,0xf07016,0xffcb16,0x078349,0x1059af,0x813a92,0x88888f,0xf4f4ee];
export function resistorBands(value) {
  for (const n of [2,3]) {
    const exp=Math.floor(Math.log10(value))-n+1;
    const m=Math.round(value/10**exp);
    const encoded=exp>=0 ? m*10**exp : m/10**(-exp);
    if(encoded!==value || exp < -2 || exp > 9 || String(m).length!==n)continue;
    const multiplier=exp===-2?silver:exp===-1?gold:digits[exp];
    return [...String(m).split('').map(d=>digits[d]),multiplier,n===2?gold:digits[1]];
  }
  return [];
}
function resistor(parent,value) {
  const bands=resistorBands(value);
  const mat=standard(bands.length===5?0x80c6d5:0xe2bc81);
  const profile=[[.08,-1.29],[.25,-1.27],[.38,-1.21],[.445,-1.12],[.45,-1.06],[.45,-.86],[.437,-.81],[.39,-.7],[.385,-.63]];
  lathe(parent,v(0,0,0),profile.concat(profile.slice().reverse().map(([r,y])=>[r,-y])),mat);
  const offsets=bands.length===5 ? [-.97,-.48,-.11,.28,.97] : [-.97,-.38,.1,.97];
  bands.forEach((color,i)=>{
    const y=offsets[i],end=Math.abs(y)>.8;
    cyl(parent,v(0,y,0),end?.454:.39,end?.186:.17,standard(color,color===gold?metal:{}));
  });
  return mat;
}
function rectifier(parent,zener) {
  const mat=standard(zener?0xe47528:0x242832,{roughness:.24});
  const profile=[[.09,-1.03],[.285,-1.03],[.35,-.96],[.35,.96],[.285,1.03],[.09,1.03]];
  lathe(parent,v(0,0,0),profile,mat);
  if(zener) {
    for(const d of [-1,1])cyl(parent,v(0,.85*d,0),.353,.22,standard(0xb06a36,metal));
  }
  // The band is the cathode, i.e. end B.
  cyl(parent,v(0,.57,0),.357,.26,standard(zener?0x1b1b24:0xe4e6dd));
  return mat;
}
function axial(parent,part,gap,lift) {
  const isR=part.kind==='resistor';
  const body=new T.Group();parent.add(body);
  const mat=isR?resistor(body,+part.value):rectifier(body,part.kind==='zener');
  const scale=isR?T.MathUtils.clamp(Math.pow((part.watts||.25)/.25,.23),.84,1.62):1;
  body.scale.setScalar(scale);
  const leads=standard(silver,metal);
  const h=.49+lift+.28*scale;
  const x=gap/2, y=(isR?1.29:1.03)*scale;
  const wire=(...points)=>tube(parent,points,.081,leads);
  let path;
  if (gap>2*y+.42) {
    body.position.y=h;body.rotation.z=-Math.PI/2;
    const bend=Math.min(.32,x-y-.02);
    for(const sign of [-1,1]) {
      wire(v(sign*x,-.24,0),v(sign*x,h-bend,0),v(sign*(x-bend*.24),h-bend*.25,0),
        v(sign*(x-bend),h,0),v(sign*(y-.05),h,0));
    }
    path=[v(-x,0,0),v(-x,h-bend,0),v(-x+bend,h,0),v(0,h,0),v(x-bend,h,0),v(x,h-bend,0),v(x,0,0)];
  } else {
    // A short span gets a standing body and a folded return lead.
    body.position.set(-x,.28+lift+y,0);
    const top=body.position.y+y;
    wire(v(-x,-.24,0),v(-x,.3+lift,0));
    const loop=[v(-x,top-.04,0),v(-x,top+.24,0),v(-x*.76,top+.55,0),v(0,top+.63,0),v(x*.78,top+.55,0),v(x,top+.22,0),v(x,0,0)];
    wire(...loop,v(x,-.24,0));
    path=[v(-x,0,0),...loop];
  }
  return {path,material:mat};
}

function jumper(parent,part,gap,lift) {
  const x=gap/2, h=1.22+lift+Math.min(2.35,gap*.17);
  const paint=standard(part.color||0x2581d4,{roughness:.38});
  const shell=standard(0x242932);
  for(const sign of [-1,1]) {
    cyl(parent,v(x*sign,.06,0),.085,.64,standard(silver,metal));
    cyl(parent,v(x*sign,.48,0),.204,.48,shell,.19);
    cyl(parent,v(x*sign,.74,0),.184,.09,shell,.147);
  }
  const arch=[v(-x,.69,0),v(-x,h-.43,0),v(-x*.75,h-.085,0),v(0,h+.14,0),v(x*.75,h-.085,0),v(x,h-.43,0),v(x,.69,0)];
  tube(parent,arch,.145,paint,36);
  return {path:[v(-x,0,0),...arch,v(x,0,0)],material:paint};
}

function slideSwitch(parent,gap,lift,closed) {
  const w=Math.min(2.86,gap+.75), x=gap/2, foot=Math.min(x,w/2-.32), y=.6+lift;
  const housing=standard(0x232936),steel=standard(0xaab3bc,metal);
  for(const sign of [-1,1]) {
    tube(parent,[v(x*sign,-.24,0),v(x*sign,y*.47,0),v(sign*(x*.93+.07*foot),y*.8,0),v(foot*sign,y,0),v(foot*sign,y+.16,0)],.093,steel);
  }
  box(parent,v(0,y+.04,0),w-.08,.43,1.3,standard(0x612d1d),.08);
  box(parent,v(0,y+.38,0),w,.7,1.41,steel,.09);
  box(parent,v(0,y+.74,0),w*.82,.05,.91,housing,.02);
  const center=w*.17*(closed?1:-1);
  box(parent,v(-center,y+.78,0),w*.28,.025,.56,standard(closed?0x2fb774:0xd78424));
  box(parent,v(center,y+.98,0),w*.38,.63,.83,housing,.075);
  for(let i=-1;i<=1;i++)box(parent,v(center+i*w*.094,y+1.32,0),.072,.097,.74,housing,.03);
  return {
    material:housing,
    path:[v(-x,0,0),v(-x,y*.48,0),v(-foot,y,0),v(0,y+.36,0),v(foot,y,0),v(x,y*.48,0),v(x,0,0)]
  };
}

function led(parent,green,gap,lift) {
  const x=gap/2,base=.81+lift;
  const metalParts=standard(0xe2d9ce,metal);
  for(const sign of [-1,1]) {
    const leg=[v(sign*x,-.25,0),v(sign*x,.15,0),v(sign*x*.93,.36+lift*.3,0),v(sign*.43,base-.09,0),v(sign*.43,base+.44,0)];
    tube(parent,leg,.081,metalParts);
    box(parent,v(.43*sign,base+.58,0),.2,.69,.23,metalParts);
  }
  // Wider reflector and the flat in the flange both identify the cathode.
  cyl(parent,v(.31,base+.98,0),.18,.36,metalParts,.34);
  const lightColor=green?0x41fc78:0xff2a0a;
  const chipMat=standard(green?0x1c7429:0xbc2414,{emissive:lightColor});
  cyl(parent,v(.31,base+1.19,0),.146,.087,chipMat);
  tube(parent,[v(-.43,base+.91,0),v(-.32,base+1.27,0),v(-.07,base+1.39,0),v(.3,base+1.23,0)],.022,standard(gold,metal));
  const tinted=green?0x00853f:0xcb0d16;
  const lip=cyl(parent,v(0,base+.102,0),.92,.2,standard(tinted,{roughness:.22}));
  const pos=lip.geometry.attributes.position;
  for(let i=0;i<pos.count;i++) if(pos.getX(i)>.73)pos.setX(i,.73);
  lip.geometry.computeVertexNormals();
  const lens=standard(tinted,{transparent:true,opacity:.72,roughness:.118,emissive:lightColor,emissiveIntensity:0,depthWrite:false});
  const profile=[[.79,.19],[.79,1.8]];
  for(let i=1;i<=12;i++)profile.push([.79*Math.cos(Math.PI*i/24),1.8+.79*Math.sin(Math.PI*i/24)]);
  lathe(parent,v(0,base,0),profile,lens);
  const core=halo(parent,v(0,base+1.78,0),4.75,lightColor);
  const die=halo(parent,v(0,base+2.1,0),2.24,green?0xc4ffdc:0xffce89);
  die.renderOrder=1;
  const pool=halo(parent,v(0,.027,0),5.25,lightColor,true);
  return {
    material:lip.material,
    path:[v(-x,0,0),v(-x,.32,0),v(-.43,base,0),v(-.43,base+.91,0),v(-.08,base+1.39,0),v(.31,base+1.19,0),v(.43,base,0),v(x,.32,0),v(x,0,0)],
    set(branch) {
      const current=Math.max(0,branch?.i||0);
      // Illustrative luminous intensity only. The die never lights in reverse.
      const amount=Math.min(1,Math.sqrt(current/.013));
      lens.emissiveIntensity=amount*.94;
      lens.opacity=.72+amount*.15;
      chipMat.emissiveIntensity=2.3*amount;
      core.visible=pool.visible=die.visible=amount>.008;
      die.material.opacity=amount;
      core.material.opacity=amount*.82;
      pool.material.opacity=amount*.51;
    }
  };
}

// Four-digit teaching display. The external readout retains full solver precision.
function meterReading(branch,isAmps,isOhms=false) {
  // The ohmmeter receives an isolated, power-off test result in branch.v.
  const input=isAmps?branch?.i:branch?.v;
  const base=isOhms?'Ω':isAmps?'mA':'V';
  if ((isOhms && input>1e7) || (isAmps && Math.abs(input)>.2000000001))return ['OL',base];
  if(!Number.isFinite(input))return ['----',base];
  const a=Math.abs(input);
  let raw=a,unit=base;
  if(isOhms){
    if(a>=1e6){raw=a/1e6;unit='MΩ'}
    else if(a>=1e3){raw=a/1e3;unit='kΩ'}
  } else if(isAmps || (a>0 && a<1)){
    raw=a*1e3;
    if(!isAmps) unit='mV';
  }
  const places=raw>=999.95?0:raw>=99.995?1:raw>=9.9995?2:3;
  return [(input<0 && +raw.toFixed(places)!==0?'−':'')+raw.toFixed(places),unit];
}
function meterBody(parent,isAmps,isOhms) {
  const frame=new T.Group();parent.add(frame);
  frame.position.set(-13.15,-1.7,0);
  const rubber=standard(0x1b222c),shell=standard(0xffac0e),dark=standard(0x343e49);
  box(frame,v(0,.61,0),5.8,1.22,10,shell,.43);
  box(frame,v(0,.88,0),5.29,.93,9.6,rubber,.29);
  box(frame,v(0,1.18,0),5.12,.43,9.39,dark,.2);
  box(frame,v(0,1.42,-2.92),4.85,.2,2.29,rubber,.095);
  const [lcd,c]=canvasMap(704,288);
  face(frame,v(0,1.53,-2.92),4.5,1.88,lcd);
  let last;
  function set(branch) {
    const [digits,unit]=meterReading(branch,isAmps,isOhms);
    if(last===digits+unit)return;
    last=digits+unit;
    const bg=c.createLinearGradient(0,0,0,288);
    bg.addColorStop(0,'#7a917d');bg.addColorStop(.12,'#adbc9e');bg.addColorStop(1,'#dce0bb');
    c.fillStyle=bg;c.fillRect(0,0,704,288);
    c.fillStyle='#1b2b27';
    c.font='600 40px sans-serif';c.textAlign='left';c.fillText(isOhms?'OHM':'DC',24,54);
    c.font='600 30px sans-serif';c.fillText('AUTO',562,52);
    c.font='bold 60px sans-serif';c.textAlign='right';c.fillText(unit,690,232,105);
    const mask=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
    const segments=[[54,0,0],[101,46,1],[101,142,1],[54,188,0],[7,142,1],[7,46,1],[54,94,0]];
    mask.O='abcdef';mask.L='def';
    let pos=digits==='OL'?202:80;
    for (const char of digits) {
      if (char==='−') {c.fillRect(18,163,47,16);continue}
      if (char==='.') {c.fillRect(pos-13,241,18,18);continue}
      const active=mask[char]||'g';
      segments.forEach(([x,y,dir],i)=>{
        c.save();c.translate(pos+x,71+y);c.rotate(dir*Math.PI/2);
        c.fillStyle=active.includes('abcdefg'[i])?'#132620':'#50625717';
        c.beginPath();c.moveTo(-44,0);c.lineTo(-35,-9);c.lineTo(35,-9);
        c.lineTo(44,0);c.lineTo(35,9);c.lineTo(-35,9);c.fill();
        c.restore();
      });
      pos+=126;
    }
    lcd.needsUpdate=true;
  }
  // Silkscreen and range legend live on the faceplate, directly below the dial.
  const [stamp,ink]=canvasMap(576,1080);
  ink.fillStyle='#303843';ink.fillRect(0,0,576,1080);
  function mark(text,x,y,size=35,color='#f3f4ee') {
    ink.font='bold '+size+'px sans-serif';ink.textAlign='center';ink.fillStyle=color;
    ink.fillText(text,x,y);
  }
  mark('BW • 17',125,53,39,'#ffc340');mark('DIGITAL MULTIMETER',390,48,23);
  mark('HOLD',124,391,26);mark('RANGE',288,391,26);mark('REL',452,391,26);
  for(const [i,t] of ['mA','COM','V Ω'].entries())mark(t,88+i*200,878,36,i===1?'#edf2fa':'#ff9686');
  for(const [i,t] of ['mA','OFF','V⎓','Ω'].entries()) {
    const a=(i-1)*Math.PI/4;
    mark(t,288+193*Math.sin(a),702-175*Math.cos(a),i===1?31:37);
    ink.fillStyle='#d7dce1';
    ink.fillRect(285+158*Math.sin(a),684-155*Math.cos(a),6,8);
  }
  face(frame,v(0,1.401,0),4.8,9,stamp);
  for(const i of [-1,0,1])box(frame,v(i*1.36,1.48,-.945),1.1,.21,.41,i?rubber:shell,.09);
  const mode=new T.Group();frame.add(mode);
  mode.position.set(0,1.4,1.22);
  mode.rotation.y=isAmps?Math.PI/4:isOhms?-Math.PI/2:-Math.PI/4;
  cyl(mode,v(0,.045,0),1.255,.11,rubber);
  cyl(mode,v(0,.175,0),1.13,.24,standard(0x444a50),1.08);
  box(mode,v(0,.393,0),.62,.43,2.14,rubber,.12);
  box(mode,v(0,.618,-.69),.149,.022,.51,shell,.01);
  const sockets=[];
  for (const i of [-1,0,1]) {
    const jack=standard(i?ruby:0x141923);
    const p=v(i*1.665,1.44,3.64);
    cyl(frame,p,.481,.11,jack);
    cyl(frame,p.clone().add(v(0,.051,0)),.278,.117,rubber);
    if(i===0 || i===(isAmps?-1:1)) {
      cyl(frame,p.clone().add(v(0,.275,0)),.34,.49,jack,.32);
      cyl(frame,p.clone().add(v(0,.61,0)),.268,.35,jack,.22);
      sockets[i?0:1]=p.clone().add(frame.position).add(v(0,.72,0));
    }
  }
  return {sockets,material:shell,set};
}

function meter(parent,part,a,b,index,lift) {
  const amp=part.kind==='ammeter';
  const frame=index===0 ? meterBody(parent,amp,part.kind==='ohm') : null;
  const leads=[];
  for(const [i,start] of [a,b].entries()) {
    const red=i===0, color=standard(red?ruby:0x202630,{roughness:.4});
    const dir=start.z<0?-1:1;
    const east=index===0?-1:1;
    // Fan adjacent probes apart. Keep the rear probes low at the edge of
    // the board, then bend each lead over the rim towards the mat.
    const adjacent=a.z*b.z>0 && Math.abs(a.x-b.x)<2;
    const side=adjacent ? ((red===(a.x<=b.x))?-1:1) : east;
    const zMax=dir<0?6.5:7.3;
    const dz=dir*Math.min(.69,(zMax-Math.abs(start.z))/4);
    const dy=(dir<0 && Math.abs(start.z)>5?.4:.55)+Math.min(lift,.7)*.05;
    const pole=v(side*Math.sqrt(1-dy*dy-dz*dz),dy,dz);
    const probe=new T.Group();parent.add(probe);probe.position.copy(start);
    probe.quaternion.setFromUnitVectors(up,pole);
    const steel=standard(silver,metal);
    cyl(probe,v(0,.56,0),.042,1.36,steel,.103);
    cyl(probe,v(0,1.42,0),.195,.66,color,.268);
    cyl(probe,v(0,1.76,0),.42,.144,color,.414);
    cyl(probe,v(0,2.66,0),.276,1.75,color,.309);
    for(let j=0;j<4;j++)cyl(probe,v(0,2.21+j*.18,0),.307,.065,color);
    cyl(probe,v(0,3.81,0),.236,.58,color,.155);
    const tip=start.clone().addScaledVector(pole,4);
    const jack=frame?frame.sockets[i]:v(13.25+index*.42,-1.46,dir*4.6);
    const z=dir*(8.56+(i?.36:0));
    const pts=[tip,tip.clone().addScaledVector(pole,.42)];
    const rear=dir<0;
    const outerX=east*(red?9.86:10.05);
    const atEdge=rear && tip.x*east>8.45;
    const cableX=T.MathUtils.clamp(tip.x+pole.x*1.32,-9.62,9.62);
    if (atEdge) {
      pts.push(v(east*Math.max(10.23,Math.abs(tip.x)+.83),1.11,-7.2));
    } else {
      const corner=side===east?.29:.03;
      pts.push(v(cableX,1.86,dir*7.7),
        v(T.MathUtils.lerp(cableX,outerX,corner),.62,z));
    }
    if(frame) {
      if(rear){
        // If both leads return over the rear edge, split them around the
        // two sides of the meter instead of superimposing them in the gap.
        const left=(red && amp) || (!red && !amp && a.z<0);
        const channel=left?-16.62:-10.04;
        if(!atEdge)pts.push(v(T.MathUtils.lerp(cableX,outerX,.7),-.79,z+dir*.3),v(outerX,-.95,z));
        if(left) {
          pts.push(v(-14.8,-1.52,-7.3),v(channel,-1.41,-5.8),
            v(channel-.17,-.94,-1.15),v(channel-.08,-.55,3.86));
        } else {
          pts.push(v(channel,-.82,-6.84),v(channel,-.34,-4.9),
            v(channel,.08,-.52),v(channel,.18,4.2));
        }
        pts.push(v(channel+(left?.32:-.44),.23,5.49),
          v(jack.x+(left?-.2:.26),.69,5.33));
      } else {
        pts.push(v(T.MathUtils.lerp(cableX,outerX,.67),.09,z+.38),v(outerX,-.46+i*.3,z+.26),
          v(jack.x+.82,-.84,8.15),v(jack.x-.23,-.31,6.96),v(jack.x-.24,.63,5.77));
      }
      pts.push(jack.clone().add(v(0,.43,.62)));
    } else {
      pts.push(v(outerX,.05,z),jack.clone().add(v(-.14,.09,dir*.87)));
      cyl(parent,jack.clone().add(v(0,-.08,0)),.27,.28,color);
    }
    pts.push(jack);
    tube(parent,pts,.115,color,76);
    leads.push([start,...pts]);
  }
  return {path:leads[0].concat(leads[1].reverse()),material:frame?.material,set:frame?.set};
}

export function makePart(part,A,B,{height=0,meterIndex=0}={}) {
  const object=new T.Group();
  const isMeter=part.kind==='voltmeter'||part.kind==='ammeter'||part.kind==='ohm';
  const center=A.clone().lerp(B,.5), gap=A.distanceTo(B);
  const span=new T.Group();object.add(span);
  span.position.copy(center);
  span.rotation.y=-Math.atan2(B.z-A.z,B.x-A.x);
  let model;
  switch(part.kind) {
    case 'wire': model=jumper(span,part,gap,height);break;
    case 'led': case 'green': model=led(span,part.kind==='green',gap,height);break;
    case 'resistor': case 'diode': case 'zener': model=axial(span,part,gap,height);break;
    case 'switch': model=slideSwitch(span,gap,height,part.closed);break;
    case 'voltmeter': case 'ammeter': case 'ohm': model=meter(object,part,A,B,meterIndex,height);break;
    default: throw new RangeError('Unsupported part: '+part.kind);
  }
  span.updateMatrix();
  const path=curve(isMeter?model.path:model.path.map(p=>p.applyMatrix4(span.matrix)));
  const rings=[A,B].map(p=>{
    const m=effect(add(object,new T.RingGeometry(.266,.39,28),new T.MeshBasicMaterial({color:0xf58714}),p.clone().add(v(0,.045,0))));
    m.rotation.x=-Math.PI/2;
    return m;
  });
  let hot=false,selected=false;
  const mat=model.material;
  function update(branch,issues,running,active){
    model.set?.(running?branch:null);
    selected=!!active;
    rings.forEach(r=>r.visible=selected);
    hot=running && (issues||[]).some(issue=>issue.level==='danger');
    animate(0,true);
  }
  function animate(t,reduced) {
    if(mat) {
      mat.emissive.setHex(hot?0xff3106:0xe68927);
      mat.emissiveIntensity=hot ? (reduced?.45:.4+.29*Math.sin(t*6.28)) : selected?.18:0;
    }
    return hot && !reduced;
  }
  update(null,[],false,false);
  return {object,path,update,animate};
}
