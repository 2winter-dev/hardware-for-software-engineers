// Axes and heights are in 2.54 mm pitches. Keep the rendered geometry and
// clearance checks in one coordinate frame, including lifted jumper arches.
function hole(id) {
  const row='pabcdefghijn'.indexOf(id[0]);
  return {x:Number(id.slice(1))-9,y:0,z:[-7,-5.5,-4.5,-3.5,-2.5,-1.5,1.5,2.5,3.5,4.5,5.5,7][row]};
}
function crosses(a,b,c,d) {
  const side=(p,q,r)=>(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x);
  const overlaps=k=>Math.min(a[k],b[k])<=Math.max(c[k],d[k])&&Math.min(c[k],d[k])<=Math.max(a[k],b[k]);
  return overlaps('x')&&overlaps('z')&&side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0;
}

export function placement(parts) {
  const levels=[];
  let meterIndex=0;
  const priority=p=>(p.kind.endsWith('meter')||p.kind==='ohm')?2:p.kind==='wire'?1:0;
  for(const part of [...parts].sort((a,b)=>priority(a)-priority(b))){
    const a=hole(part.a), b=hole(part.b), probe=priority(part)===2;
    let height=0;
    // Motors and capacitor cans stand on fixed feet, never on another part.
    if(!probe && part.kind!=='motor' && part.kind!=='capacitor') for(const lower of levels){
      if(crosses(a,b,lower.a,lower.b)){
        const lift=['led','green'].includes(lower.part.kind)?2.1:lower.part.kind==='wire' ? .5 : 1.03;
        height=Math.min(4.8,Math.max(height,lower.height+lift));
      }
    }
    levels.push({part,a,b,height,meterIndex:probe?meterIndex++:-1});
  }
  return levels;
}

// A cross section parallel to the board is a disk or a rotated rectangle.
// Round axial packages shrink towards the top and bottom of the cylinder.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const between=(a,b)=>[b[0]-a[0],b[1]-a[1]];
const along=(a,d,s)=>[a[0]+s*d[0],a[1]+s*d[1]];
const clamp=(x,r)=>Math.min(r,Math.max(-r,x));
const margin=.002;

function solids({part,a,b,height:h}) {
  const center=[(a.x+b.x)/2,(a.z+b.z)/2];
  const gap=Math.hypot(b.x-a.x,b.z-a.z);
  const x=[(b.x-a.x)/gap,(b.z-a.z)/gap],z=[-x[1],x[0]];
  const shapes=[];
  const disc=(at,r,low,high,rotor=false)=>shapes.push({p:along(center,x,at),r,low:low+h,high:high+h,rotor});
  const rect=(at,w,d,low,high,round=false)=>shapes.push({p:along(center,x,at),x,z,w,d,low:low+h,high:high+h,round});
  switch(part.kind){
    case 'motor':
      disc(0,1.55,.65,3.48);
      disc(0,.23,3.48,3.85);
      disc(0,2.65,3.85,4.33,true);
      break;
    case 'capacitor':
      disc(0,1.07,.8,4.34);
      break;
    case 'led': case 'green':
      disc(0,.92,.81,1.01);
      disc(0,.79,1.01,2.61);
      for(let i=0;i<6;i++){
        const radius=.79*Math.sqrt(1-((i+.5)/6)**2);
        disc(0,radius,2.61+.79*i/6,2.61+.79*(i+1)/6);
      }
      break;
    case 'switch': {
      const w=Math.min(2.86,gap+.75);
      rect(0,w/2,.705,.425,1.365);
      rect(w*.17*(part.closed?1:-1),w*.19,.415,1.365,1.97);
      break;
    }
    case 'resistor': case 'diode': case 'zener': {
      const r=part.kind==='resistor';
      const scale=r?Math.min(1.62,Math.max(.84,((part.watts||.25)/.25)**.23)):1;
      const length=(r?1.29:1.03)*scale, radius=(r ? .45 : .35)*scale;
      const y=.49+.28*scale;
      if(gap>2*length+.42)rect(0,length,radius,y-radius,y+radius,true);
      else disc(-gap/2,radius,.28,.28+length*2);
      break;
    }
    case 'wire': {
      // Only the insulated arch can foul a moving rotor. Flexible crossings
      // between wires do not prevent assembly or imply electrical contact.
      const rise=1.22+Math.min(2.35,gap*.17),half=gap/2;
      const top=[[-half,.69],[-half,rise-.43],[-half*.75,rise-.085],[0,rise+.14],
        [half*.75,rise-.085],[half,rise-.43],[half,.69]];
      for(let i=1;i<top.length;i++)shapes.push({p:center,x,wire:[top[i-1],top[i]],low:top[i-1][1]+h,high:top[i][1]+h});
      break;
    }
  }
  return shapes;
}

// Find the closest point of each straight section of the arch to the
// finite swept blade cylinder. Squared distance is convex along the section.
// Include the insulation thickness even when only the rim can touch.
function archHit(w,r){
  const radius=.145;
  if(!r.rotor||Math.max(w.low,w.high)<r.low-radius||Math.min(w.low,w.high)>r.high+radius)return;
  const [a,b]=w.wire, start=along(w.p,w.x,a[0]), delta=between(r.p,start);
  const dx=w.x[0]*(b[0]-a[0]),dz=w.x[1]*(b[0]-a[0]),dy=w.high-w.low;
  let lo=0,hi=1;
  for(let k=0;k<24;k++){
    const t=(lo+hi)/2;
    const x=delta[0]+dx*t,z=delta[1]+dz*t,y=w.low+dy*t;
    const d=Math.hypot(x,z);
    const excess=d>r.r?1-r.r/d:0;
    const offset=y-Math.max(r.low,Math.min(r.high,y));
    if(Math.hypot(d*excess,offset)<radius-margin){
      return [r.p[0]+x*(1-excess),y-offset,r.p[1]+z*(1-excess)];
    }
    if((x*dx+z*dz)*excess+offset*dy<0)lo=t;
    else hi=t;
  }
}

function widthAt(box,y){
  if(!box.round)return box.d;
  const dy=y-(box.low+box.high)/2;
  return Math.sqrt(Math.max(0,box.d**2-dy**2));
}
function nearest(box,p,y){
  const delta=between(box.p,p);
  return along(along(box.p,box.x,clamp(dot(delta,box.x),box.w)),box.z,clamp(dot(delta,box.z),widthAt(box,y)));
}
function contact(a,b){
  if(a.wire||b.wire)return a.wire?archHit(a,b):archHit(b,a);
  const lo=Math.max(a.low,b.low),hi=Math.min(a.high,b.high);
  if(hi-lo<=margin)return;
  let y=(lo+hi)/2;
  if(a.round!==b.round&&(a.round||b.round)){
    const q=a.round?a:b;
    y=Math.max(lo,Math.min(hi,(q.low+q.high)/2));
  }
  const delta=between(a.p,b.p);
  let p;
  if(a.r&&b.r){
    if(Math.hypot(...delta)>=a.r+b.r-margin)return;
    p=along(a.p,delta,a.r/(a.r+b.r));
  }else if(a.r||b.r){
    const disk=a.r?a:b;
    p=nearest(a.r?b:a,disk.p,y);
    if(Math.hypot(...between(disk.p,p))>=disk.r-margin)return;
  }else{
    // Separating axes of both oriented rectangular sections.
    const extent=(box,axis)=>Math.abs(dot(axis,box.x))*box.w+Math.abs(dot(axis,box.z))*widthAt(box,y);
    for(const axis of [a.x,a.z,b.x,b.z]){
      if(Math.abs(dot(delta,axis))>=extent(a,axis)+extent(b,axis)-margin)return;
    }
    p=a.p;
    for(let i=0;i<6;i++)p=nearest(a,nearest(b,p,y),y);
  }
  return [p[0],y,p[1]];
}

// Report one conflict per pair. A casing clash is an impossible placement.
// A clear casing with an obstructed rotor is mountable but stalls the shaft.
export function collisions(parts){
  const groups=placement(parts).map(entry=>({id:entry.part.id,shapes:solids(entry)}));
  const hits=[];
  for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
    const a=groups[i], b=groups[j], ids=[a.id,b.id];
    let body,rotor;
    const jammed=new Set();
    outer:for(const x of a.shapes)for(const y of b.shapes){
      const point=contact(x,y);
      if(!point)continue;
      if(!x.rotor&&!y.rotor){body=point;break outer}
      if(x.rotor)jammed.add(a.id);
      if(y.rotor)jammed.add(b.id);
      rotor=point;
    }
    if(!body&&!rotor)continue;
    const pair=ids.join(' 和 ');
    const message=body?pair+' 的外壳重叠。把其中一件移到更远的孔位。':
      pair+' 会在扇叶转动时相撞。先断电，移开挡住扇叶的元件，再试一次。';
    hits.push({ids,kind:body?'body':'rotor',blocked:body?[]:[...jammed],message,point:body||rotor});
  }
  return hits;
}
