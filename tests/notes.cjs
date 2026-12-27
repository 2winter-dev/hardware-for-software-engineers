const fs=require('node:fs'), assert=require('node:assert/strict'),vm=require('node:vm');
const merge=vm.runInNewContext(fs.readFileSync('template/backup.js','utf8')+'\nmergeBackup');
const toc={'ch1.html':'第一章','ch2.html':'第二章'};
const make=(id,note)=>({id,note,quote:'电流',ts:1834567,s:0,e:2,c:'y'});
const old={ch1:{hl:[make('h1','原始笔记')]}};
const payload={
  book:'给软件工程师看的硬件入门小册子',bookmarks:['ch1.html','ch2.html','ch3.html'],
  marks:{
    ch1:{hl:[make('h1','原始笔记'),make('h1','另一份批注'),make('h2','<b>仍然是文本</b>')]},
    ch2:{hl:[make('h3','另一章'),make('h"','无效'),{...make('h4','越界'),e:-1},{...make('h5','颜色'),c:'a"'}]},
    other:{hl:[make('h4','不在目录中')]}
  }
};
const a=merge(payload,toc,['ch1.html'],old);
assert.equal(old.ch1.hl.length,1);
assert.equal(a.newPages,1);
assert.equal(a.added,3);
assert.equal(a.conflicts,1);
assert.equal(a.skipped,5);
assert.equal(a.marks.ch1.hl[0].note,'原始笔记');
assert.equal(a.marks.ch1.hl[1].note,'另一份批注');
assert.equal(a.marks.ch1.hl[2].note,'<b>仍然是文本</b>');
assert.equal(new Set(a.marks.ch1.hl.map(x=>x.id)).size,3);
const b=merge(payload,toc,a.bookmarks,a.marks);
assert.equal(b.added,0);
assert.equal(b.newPages,0);
assert.throws(()=>merge({...payload,book:'别的书'},toc,[],{}));
assert.throws(()=>merge({...payload,marks:null},toc,[],{}));
console.log('PASS bookmarks, annotations, conflicts and duplicate imports');
