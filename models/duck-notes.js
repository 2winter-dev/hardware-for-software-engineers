// A notebook, not a readiness score. Never infer a hardware state from an entry.
const prompts=[
  [2,'模拟断线','断开哪两颗之间的哪根线？哪几颗没回复？换另一根线，结果有什么不同？'],
  [3,'核对版本','写下舵机的完整型号、打印件版次和主板丝印。哪一对零件要先试装？'],
  [4,'查线序','记录 HUB 与 HAT 的板号和电源入口。你依据的图纸是哪一版？'],
  [5,'准备系统卡','记下镜像名、校验结果、软件版本和识别到的 IMU 型号。不要填密码。'],
  [6,'舵机编号','写下纸签、预期 ID、两次读数。标明这是纸片练习还是实物记录。'],
  [7,'分段装配','装到几号图了？哪几处容易夹线？合盖前的照片放在哪儿？'],
  [8,'整机检查','三次分别缺哪几颗？最后一颗稳定应答的是谁？下一步只查哪一段？'],
  [9,'校准','保存原配置了吗？零位和 IMU 方向各有什么证据？写入后读到了什么？'],
  [10,'停机与试站','谁在控制总线？发出卸力请求前后，回读各是什么？还有什么没验证？'],
  [11,'时间预算','写下通信时间、超时和剩余时间。区分假设和实测，记下最慢的一轮。']
];

export function notebook(root,download){
  const key='hwbook.microduck.notes.v1';
  root.innerHTML=`<div class="dk-log-head"><b>我的工位记录</b><button type="button" data-export>导出记录 TXT</button></div>
    <p>点小节名跳到那一步。每节末尾都能记一笔，没买零件也可以写下猜想。空表也能导出打印。</p>
    <nav aria-label="Microduck 工位记录"></nav>
    <small role="status"></small>`;
  const status=root.querySelector('small');
  const records=[];
  const note='只保存在当前浏览器。换设备、换离线包或清理数据前，记得单独导出。';
  const warn='浏览器无法保存记录。离开前请导出 TXT。';
  let memory={},available=true;
  try{
    memory=JSON.parse(localStorage.getItem(key)||'{}')||{};
  }catch{available=false}
  function render(){
    const count=records.filter(({field})=>field.value.trim()).length;
    for(const {field,link,badge} of records){
      const has=Boolean(field.value.trim());
      link.classList.toggle('written',has);
      badge.textContent=has?'已记录':'';
    }
    status.textContent=`已记 ${count} 节。${available?note:warn}`;
  }
  for(const [n,name,hint] of prompts){
    const next=document.getElementById('ch20-'+(n+1));
    if(!next)continue;
    const link=document.createElement('a');
    link.href='#ch20-'+n;link.textContent=`20.${n} ${name}`;
    root.querySelector('nav').append(link);
    const entry=document.createElement('details');
    entry.className='dk-log-entry';entry.id='duck-note-'+n;
    entry.innerHTML=`<summary>记一笔 · ${name} <span></span></summary>
      <label>${hint}<textarea rows="3" maxlength="3000" placeholder="我看到的现象、还没查清的地方……"></textarea></label>
      <div><a href="#duck-log">回到工位记录 ↑</a><button type="button" data-export>导出全部记录 TXT</button></div>
      <small role="status"></small>`;
    // Keep the chapter quiz and the book's summary together.
    const end=next.previousElementSibling?.matches('.quick-check')?next.previousElementSibling:next;
    end.before(entry);
    const field=entry.querySelector('textarea');
    if(typeof memory[n]==='string')field.value=memory[n];
    records.push({field,n,name,hint,link,badge:entry.querySelector('summary span')});
    field.addEventListener('input',()=>{
      const msg=entry.querySelector('small');
      try{
        localStorage.setItem(key,JSON.stringify(Object.fromEntries(records.map(r=>[r.n,r.field.value]))));
        available=true;
      }catch{available=false}
      msg.textContent=available?'已在本机保存。工位记录和阅读器笔记分开导出。':warn;
      render();
    });
    entry.querySelector('button').onclick=save;
  }
  function save(){
    const text=['Microduck 飞特平脚版 · 我的工位记录',new Date().toLocaleString('zh-CN'),
      '记录用于复盘，不能替代实物核验。分享前请移除隐私信息。','',
      ...records.flatMap(({field,n,name,hint})=>[`20.${n} ${name}`,hint,field.value.trim()||'____________________________\r\n',''])
    ].join('\r\n');
    download('microduck-notes.txt','text/plain','\uFEFF'+text);
  }
  root.querySelector('button').onclick=save;
  render();
}
