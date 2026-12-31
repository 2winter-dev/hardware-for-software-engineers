// Exercise the assembled offline renderer, including all catalogue modules.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const vm = require('node:vm')

const { script, ids, groups } = JSON.parse(execFileSync('python3', ['-B','-c', `
from template import atlas as a
import json, re
from collections import Counter
assert a.PARTS.keys() == a.FIND.keys() == a.SOURCES.keys()
assert {p.stem for p in a.ROOT.glob('*.jpg')} == a.CREDITS.keys()
assert a.PARTS.keys() - {s for s,e in a.PARTS.items() if e[3]} == a.GUIDES.keys()
assert all(c['width'] > 0 and c['height'] > 0 and c['source'].startswith('https://')
           and c['artist'] and c['license'] for c in a.CREDITS.values())
assert all(url.startswith('https://') for _,url in a.REFS.values())
assert all(l in a.PARTS and r in a.PARTS and l != r for l,r,*_ in a.RELATED)
assert {slug for pair in a.RELATED for slug in pair[:2]}==a.PARTS.keys()
assert len({p[2] for p in a.PARTS.values()}) == len(a.PARTS)
assert len({p[0] for p in a.PARTS.values()}) == len(a.PARTS)
for slug,p in a.PARTS.items():
    assert re.fullmatch('[a-z0-9-]+',slug), slug
    assert len(p)==11 and p[5].startswith('M') and all(p[6:]), slug
    assert all(a.caption(slug,p[2])),slug
    assert p[0] in a.turntable(slug)
    assert '](' not in a.plain(' '.join(p[6:])),slug
assert '](' not in a.index()
print(json.dumps(dict(script=a.script(),ids=a.ORDER,groups=Counter(g for g,_ in a.FIND.values()))))
`], { encoding:'utf8' }))

assert.ok(ids.length>=68)
assert.ok(Object.values(groups).every(n=>n>=3),'need two plausible distractors per photo')
const state={document:{querySelectorAll:()=>[]}}
vm.runInNewContext(script.replace('function geometry(id) {','globalThis.model=geometry; function geometry(id) {'),state)
const seen=new Map()
for(const id of ids){
  const faces=state.model(id)
  assert.ok(faces.length>=6,id+' has no model')
  for(const [vertices,...colour] of faces){
    assert.ok(vertices.length>=3,id)
    for(const v of vertices)assert.ok(v.length===3 && v.every(Number.isFinite),id)
    assert.ok(colour.length===3 && colour.every(c=>Number.isInteger(c)&&c>=0&&c<=255),id)
  }
  const key=JSON.stringify(faces)
  assert.ok(!seen.has(key),id+' duplicates '+seen.get(key))
  seen.set(key,id)
}
assert.equal(state.model('unknown').length,0)
console.log('Museum checked',ids.length,'exhibits and models in',Object.keys(groups).length,'groups')
