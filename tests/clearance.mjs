import assert from 'node:assert/strict';
import {placement,collisions} from '../models/clearance.mjs';
import {preset,presets} from '../models/kit.mjs';

let checked=0;
function check(parts,expect,blocked=[]){
  const before=JSON.stringify(parts);
  const hits=collisions(parts);
  assert.equal(JSON.stringify(parts),before,'placement must not change the wiring');
  assert.deepEqual(hits.map(h=>h.kind),expect?[expect]:[],before);
  for(const h of hits){
    assert.deepEqual(h.blocked.slice().sort(),blocked);
    assert.ok(h.point.length===3&&h.point.every(Number.isFinite));
    assert.ok(h.ids.length===2&&h.ids.every(id=>h.message.includes(id)));
  }
  checked++;
  return hits[0];
}
for(const name of Object.keys(presets)){
  const {parts}=preset(name);
  if(name==='jam'){
    const h=check(parts,'rotor',['M1']);
    assert.deepEqual(h.ids,['M1','C1']);
    assert.ok(h.point[1]>=3.85&&h.point[1]<=4.33);
    for(const p of parts) for(const end of ['a','b']){
      if(p[end].slice(1)==='7')p[end]=p[end][0]+'6';
    }
    check(parts);
  }else check(parts);
}

// Keep the same motor with a capacitor at different translated offsets.
// Close cans cannot fit, a taller can one pitch further obstructs the blades,
// and at four pitches neither envelope can reach the other.
const part=(id,kind,a,b,params={})=>({id,kind,a,b,...params});
const radial=(id,kind,k)=>part(id,kind,'e'+k,'f'+k);
for(let i=1;i<=17;i++)for(let j=1;j<=17;j++){
  if(i===j)continue;
  const d=Math.abs(i-j);
  const motor=radial('M','motor',i),cap=radial('C','capacitor',j);
  const reason=d<3?'body':d===3?'rotor':null;
  check([motor,cap],reason,d===3?['M']:[]);
  check([cap,motor],reason,d===3?['M']:[]);
  check([motor,radial('D','led',j)],d<3?'body':null);
  check([radial('G','green',i),radial('D','led',j)],d===1?'body':null);
  check([motor,radial('N','motor',j)],d<4?'body':d<=5?'rotor':null,
        d>=4&&d<=5?['M','N']:[]);
}

const motor=radial('M','motor',10);
const upright=part('R','resistor','e7','d7',{watts:.25});
check([motor,upright]);
check([motor,{...upright,watts:2}],'rotor',['M']);
check([part('S','switch','b4','b8'),part('T','switch','c4','c8')],'body');
check([part('S','switch','b4','b8'),part('T','switch','d4','d8')]);
const crossed=[part('R','resistor','a2','j14'),part('Q','resistor','a14','j2')];
assert.deepEqual(placement(crossed).map(e=>e.height),[0,1.03]);
check(crossed);
check(crossed.map(p=>({...p,watts:2})),'body');
check(crossed.map(p=>({...p,kind:'wire'})));
// A short jumper arch passes under the disk, a raised arch above it. An
// intermediate arch that crosses the swept volume is a rotor obstruction.
check([motor,part('W','wire','a1','j17')]);
check([motor,part('W','wire','e2','f13')],'rotor',['M']);
check([motor,part('W','wire','a2','j11')]);
console.log('PASS clearance · '+checked+' placements · all demos, housings, sweep, jumper height and two motors');
