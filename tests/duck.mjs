import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {links,paths,trace,worksheet} from '../models/duck-map.mjs';

const project=fileURLToPath(new URL('../projects/microduck/',import.meta.url));
const joints=JSON.parse(readFileSync(join(project,'joints.json'),'utf8'));
const right=[10,11,12,13,14],left=[20,21,22,23,24],head=[30,31,34,32,33];
const leg=['hip_yaw','hip_roll','hip_pitch','knee','ankle'];
assert.deepEqual(joints.map(j=>j.id),[...right,...left,...head]);
assert.deepEqual(joints.map(j=>j.name),[
  ...leg.map(name=>'right_'+name),...leg.map(name=>'left_'+name),
  'neck_pitch','head_pitch','mouth','head_yaw','head_roll'
]);
assert.deepEqual(paths,{'头颈':['HUB',...head,'HAT'],'右腿':['HUB',...right],'左腿':['HUB',...left]});
assert.equal(links.length,16);

const all=[...head,...right,...left];
function check(result,host,seen,powered,context){
  assert.equal(result.host,host,context);
  assert.deepEqual(result.seen,seen,context);
  assert.deepEqual(result.missing,all.filter(id=>!seen.includes(id)),context);
  for(const id of all){
    assert.equal(result.powered(id),powered.includes(id),context+' power '+id);
    assert.equal(result.online(id),seen.includes(id),context+' online '+id);
  }
}
check(trace(),true,all,all,'connected');
check(trace(-1,'supply'),true,all,all,'connected supply');

// Each head break separates the HAT end (DATA source) from the HUB end (supply).
for(let i=0;i<=head.length;i++){
  assert.deepEqual(links[i],[head[i-1]??'HUB',head[i]??'HAT']);
  check(trace(i,'data'),true,head.slice(i),all,'head DATA '+i);
  check(trace(i,'supply'),false,[],[...head.slice(0,i),...right,...left],'head supply '+i);
}
// A leg break hides the same distal joints in either scan, but only one cut removes power.
for(const [branch,start] of [[right,6],[left,11]]){
  for(const [i,id] of branch.entries()){
    assert.deepEqual(links[start+i],[branch[i-1]??'HUB',id]);
    const seen=all.filter(n=>!branch.slice(i).includes(n));
    check(trace(start+i,'data'),true,seen,all,'leg DATA to '+id);
    check(trace(start+i,'supply'),true,seen,seen,'leg supply to '+id);
  }
}

const dir=mkdtempSync(join(tmpdir(),'duck-test-'));
try{
  const csv=join(dir,'bench.csv');
  execFileSync('python3',['-B',join(project,'check.py'),'init',csv],{cwd:dir});
  const sheet=worksheet(joints);
  assert.ok(sheet.startsWith('\uFEFFposition,expected_id,label,tag,read_id\r\n'));
  assert.deepEqual(Buffer.from(sheet,'utf8'),readFileSync(csv));
}finally{
  rmSync(dir,{recursive:true,force:true});
}
console.log('Microduck 15 joint IDs, all 16 DATA and supply breaks, Python CSV parity OK');
