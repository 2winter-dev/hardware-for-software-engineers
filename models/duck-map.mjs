// One passive DATA tree. Power travels from HUB, requests originate at HAT.
// A cut is a single open conductor, never a device failure or a brownout.
export const paths = {
  '头颈':['HUB',30,31,34,32,33,'HAT'],
  '右腿':['HUB',10,11,12,13,14],
  '左腿':['HUB',20,21,22,23,24]
};
export const links = Object.values(paths).flatMap(path=>path.slice(1).map((id,i)=>[path[i],id]));
export function trace(cut=-1,kind='data'){
  const visible=new Set([kind==='data'?'HAT':'HUB']);
  for(const node of visible){
    links.forEach(([a,b],i)=>{
      if(i===cut)return;
      if(a===node)visible.add(b);
      if(b===node)visible.add(a);
    });
  }
  const host=kind==='data'||visible.has('HAT');
  const online=id=>host&&visible.has(id);
  const ids=links.map(([,id])=>id).filter(Number.isInteger);
  return {host,online,powered:id=>kind==='data'||visible.has(id),seen:ids.filter(online),
          missing:ids.filter(id=>!online(id))};
}
export function worksheet(joints){
  const rows=joints.map(({name,id,label})=>[name,id,label,'',''].join(','));
  return '\uFEFFposition,expected_id,label,tag,read_id\r\n'+rows.join('\r\n')+'\r\n';
}
