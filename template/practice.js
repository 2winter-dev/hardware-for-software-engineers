// Keep all of the questions and answers readable without JS and in print.
(() => {
  const $ = (s, el=document) => el.querySelector(s);
  const all = (s, el=document) => [...el.querySelectorAll(s)];
  const sheets = all('.case-sheet'), menu=$('#case-list'), options=all('option',menu);
  const titles=options.map(n=>n.textContent);
  const key='hwbook.practice.v1';
  const progress=new Map();
  const note=$('#case-save'), localOnly='浏览器无法保存本次进度。离开此页后，新记录可能会丢失。';
  try {
    const data=JSON.parse(localStorage.getItem(key)||'{}');
    for(const {value} of options){
      if(['review','retry','pass'].includes(data[value]))progress.set(value,data[value]);
    }
  }catch{note.textContent=localOnly}
  let current, review=false, queue=[];
  function save(id,value){
    progress.set(id,value);
    try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(progress)))}
    catch{note.textContent=localOnly}
  }
  const needsReview=o=>['retry','review'].includes(progress.get(o.value));
  function update(){
    let total=0;
    options.forEach((o,i)=>{
      const value=progress.get(o.value);
      if(value==='retry'||value==='pass')total++;
      const suffix=needsReview(o)?' · 待复习':value==='pass'?' · 已答对':'';
      o.textContent=titles[i]+suffix;
      o.hidden=review&&!queue.includes(o.value);
    });
    const count=options.filter(needsReview).length;
    $('#case-total').textContent=`答对 ${total} / ${options.length}${count?'　待复习 '+count:''}`;
    $('.case-meter span').style.width=(100*total/options.length)+'%';
    $('#case-review').disabled=!review&&!count;
    $('#case-review').textContent=review?'全部题目':'复习错题';
    $('#case-next').textContent=nextId()?'下一题 →':review?'返回全部题目':'从头再练';
  }
  function nextId(){
    const ids=review?queue:options.map(o=>o.value);
    return ids[ids.indexOf(current)+1];
  }
  function show(id,scroll=true){
    let index=options.findIndex(o=>o.value===id);
    if(index<0)index=0;
    current=options[index].value;
    if(review&&!queue.includes(current))review=false;
    sheets.forEach((el,i)=>el.hidden=i!==index);
    menu.value=current;
    update();
    if(scroll)$('#case-nav').scrollIntoView({block:'start'});
  }
  function go(id){
    if(location.hash.slice(1)!==id)history.pushState(null,'','#'+id);
    show(id);
    menu.focus({preventScroll:true});
  }
  function setup(sheet){
    const id=$('h2',sheet).id;
    const tests=all('.evidence',sheet), choices=all('.diagnosis',sheet);
    const status=$('.case-status',sheet);
    let tried=false, solved=false;
    function ready(){
      const n=tests.filter(t=>t.open).length;
      status.textContent=n<2?'再看 '+(2-n)+' 项记录':solved?'展开其他选项也能看理由':'选一项看理由';
      for(const item of choices){
        $('summary',item).setAttribute('aria-disabled',n<2);
        if(n<2)item.open=false;
      }
    }
    tests.forEach(t=>t.ontoggle=ready);
    for(const d of choices)$('summary',d).onclick=e=>{
      if(tests.filter(t=>t.open).length<2){
        e.preventDefault();status.textContent='先展开至少两项记录，再比较它们。';return;
      }
      if(d.open)return;
      choices.forEach(other=>other.open=false);
      if(!solved){
        solved=d.dataset.pass==='1';
        if(solved)save(id,tried?'retry':'pass');
        else{
          tried=true;
          save(id,progress.get(id)==='pass'||progress.get(id)==='retry'?'retry':'review');
        }
        ready();update();
      }
    };
    ready();
    return ()=>{
      tried=false;solved=false;
      tests.concat(choices).forEach(d=>d.open=false);
      ready();
    };
  }
  const resets=sheets.map(setup);
  for(const el of [$('#case-nav'),$('#case-actions'),note])el.hidden=false;
  menu.onchange=()=>go(menu.value);
  $('#case-review').onclick=()=>{
    review=!review;
    if(review)queue=options.filter(needsReview).map(o=>o.value);
    if(review)queue.forEach(id=>resets[options.findIndex(o=>o.value===id)]());
    go(review?queue[0]:current);
  };
  $('#case-next').onclick=()=>{
    let next=nextId();
    if(!next&&review){review=false;next=current}
    if(!next){resets.forEach(reset=>reset());next=options[0].value}
    go(next);
  };
  $('#case-print').onclick=()=>window.print();
  $('#case-again').onclick=()=>{
    resets[menu.selectedIndex]();
    show(current);
    $('.evidence summary',sheets[menu.selectedIndex]).focus({preventScroll:true});
  };
  addEventListener('hashchange',()=>show(location.hash.slice(1),location.hash.startsWith('#case-')));
  const initial=location.hash.slice(1);
  show(initial,false);
  if(initial.startsWith('case-'))requestAnimationFrame(()=>$('#case-nav').scrollIntoView({block:'start'}));
})();
