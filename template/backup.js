/* Only copy recognised fields from the reader's own exports. Never overwrite a local note. */
function mergeBackup(data, toc, bookmarks, marks){
  const object=x=>x!==null && typeof x==='object' && !Array.isArray(x);
  const known=f=>typeof f==='string'&&Object.hasOwn(toc,f);
  if(!object(data)||data.book!=='给软件工程师看的硬件入门小册子'||
     !Array.isArray(data.bookmarks)||!object(data.marks)){
    throw new Error('请选择从本书「标注与收藏」面板导出的 JSON 文件。');
  }
  const result=JSON.parse(JSON.stringify(marks));
  const saved=new Set(bookmarks);
  let added=0,skipped=0,conflicts=0;
  for(const f of data.bookmarks){
    if(known(f))saved.add(f);else skipped++;
  }
  for(const [chapter,group] of Object.entries(data.marks)){
    if(!known(chapter+'.html')||!object(group)||!Array.isArray(group.hl)){
      skipped++;continue;
    }
    const list=(result[chapter]??={hl:[]}).hl;
    const ids=new Set(list.map(m=>m.id));
    const fingerprint=m=>JSON.stringify([m.quote,m.ts,m.note||'']);
    const seen=new Set(list.map(fingerprint));
    for(const m of group.hl){
      if(!object(m)||typeof m.id!=='string'||!/^h[a-z0-9]{1,80}$/i.test(m.id)
          ||typeof m.quote!=='string'||!m.quote.length||m.quote.length>1200
          ||!Number.isSafeInteger(m.s)||m.s<0||m.e!==m.s+m.quote.length
          ||!['y','g','p','b'].includes(m.c)||typeof m.note!=='string'
          ||!Number.isSafeInteger(m.ts)||m.ts<0){
        skipped++;continue;
      }
      if(seen.has(fingerprint(m)))continue;
      let id=m.id;
      if(ids.has(id)){
        conflicts++;
        let suffix=1;
        do{id=m.id.slice(0,64)+'copy'+suffix++}while(ids.has(id));
      }
      seen.add(fingerprint(m));ids.add(id);added++;
      list.push({id,s:m.s,e:m.e,c:m.c,ts:m.ts,star:m.star===true,quote:m.quote,note:m.note});
    }
  }
  return {marks:result,bookmarks:[...saved],added,skipped,conflicts,newPages:saved.size-bookmarks.length};
}
