function model_motion(id,{box,tube,face,steel,brass,dark,red}){
  const black=0x18202a, white=0xf6f3e5, blue=0x2669ce, gold=0xefbb62
  const pair=[-1,1]
  function disk(x,y,z,r,h,c,n=28){tube('z',x,y,z,r,h,c,r,n)}
  function pinHole(x,y,r=.11){
    disk(x,y,0,r,.16,gold,16)
    disk(x,y,0,r*.62,.18,black,16)
  }
  function board(w,h,c){
    box(0,0,0,w,h,.13,c)
    for(const sx of pair)for(const sy of pair)pinHole(sx*(w/2-.23),sy*(h/2-.23),.15)
  }
  function leads(x,y,n,step,direction=-1){
    for(let i=0;i<n;i++)box(x+i*step,y,direction*.78,.06,.06,1.1,steel)
  }
  if(id==='servo'){
    box(-.23,-.1,0,2.54,2.42,1.35,blue)
    for(const y of [.96,-1.12])box(-.23,y,0,2.59,.06,1.4,0x0e3980)
    for(const side of pair){
      const x=-.23+side*1.56
      box(x,.7,0,.65,.17,1.34,blue)
      tube('y',x,.7,0,.15,.19,dark)
      for(const z of pair)tube('y',-.23+side*1.06,-1.35,z*.48,.08,.1,steel)
    }
    tube('y',.35,1.28,0,.65,.48,blue)
    tube('y',-.33,1.24,0,.38,.4,blue)
    tube('y',.35,1.58,0,.28,.36,white)
    box(.35,1.8,0,2.8,.13,.35,white)
    tube('y',.35,1.81,0,.31,.24,white)
    tube('y',.35,1.96,0,.14,.09,steel)
    for(const s of pair)for(let i=0;i<5;i++)tube('y',.35+s*(.52+i*.19),1.8,0,.05,.14,dark,.05,10)
    ;[0x754034,red,0xff9737].forEach((c,i)=>tube('x',1.59,-.91,(i-1)*.2,.09,1.12,c))
    box(2.31,-.91,0,.53,.32,.74,black)
    for(let i=-1;i<=1;i++)box(2.58,-.91,i*.2,.02,.14,.13,0x070b17)
  }else if(id==='stepper'){
    for(const s of pair){
      box(s*1.63,.18,1,.92,.52,.08,steel)
      disk(s*2.1,.18,1,.27,.08,steel)
      disk(s*2.1,.18,1,.125,.1,dark)
    }
    disk(0,.18,0,1.62,2.02,steel,52)
    disk(0,.18,1.04,1.66,.12,0xdfe8ed,52)
    disk(0,.18,-1,1.55,.1,0x8293a2)
    disk(0,.99,1.14,.41,.11,steel)
    disk(0,.99,1.31,.28,.32,brass)
    // Opposing flats on the reduction gearbox output shaft.
    const shaft=Array.from({length:32},(_,i)=>[
      .24*Math.cos(i*Math.PI/16), .99+Math.max(-.16,Math.min(.16,.24*Math.sin(i*Math.PI/16)))])
    face(shaft.map(([x,y])=>[x,y,2.16]),gold)
    for(let i=0;i<shaft.length;i++){
      const a=shaft[i],b=shaft[(i+1)%shaft.length]
      face([[...a,1.45],[...b,1.45],[...b,2.16],[...a,2.16]],brass)
    }
    box(0,-1.36,-.23,1.56,.79,1.5,blue)
    box(0,-1.79,-.32,1.08,.22,.41,black)
    ;[blue,0xf990b7,0xffd948,0xff913e,red].forEach((c,i)=>tube('y',(i-2)*.18,-2.09,-.32,.08,.55,c))
  }else if(id==='vibration'){
    tube('x',-.41,0,0,.92,2.24,steel)
    tube('x',-.41,0,0,.98,1.93,0x313641)
    tube('x',.74,0,0,.26,.24,brass)
    tube('x',1.42,0,0,.115,1.33,steel)
    tube('x',1.69,0,0,.19,.72,dark)
    // Half-cylinder eccentric weight centred on the shaft, cut along the diameter.
    const rim=Array.from({length:19},(_,i)=>[-.89*Math.sin(i*Math.PI/18),.89*Math.cos(i*Math.PI/18)])
    const cut=x=>rim.map(([y,z])=>[x,y,z])
    face(cut(1.3).reverse(),steel)
    face(cut(2.06),steel)
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length]
      face([[1.3,...a],[1.3,...b],[2.06,...b],[2.06,...a]],steel)
    }
    for(const s of pair)tube('x',-1.95,.27*s,0,.09,1,s<0?black:red)
  }else if(id==='hbridge'){
    box(0,.24,.1,4,1.84,.98,black)
    box(0,1.05,-.33,3.96,2.3,.19,steel)
    disk(0,1.68,-.33,.33,.21,dark)
    disk(-1.56,.75,.595,.16,.022,0x495567)
    for(let i=0;i<15;i++){
      const x=(i-7)*.25,z=i%2?.48:-.48
      box(x,-.89,0,.105,.48,.09,steel)
      box(x,-1.11,z/2,.105,.09,Math.abs(z)+.09,steel)
      box(x,-1.67,z,.105,1.18,.09,steel)
    }
    // Moulded face with a small inset and the rear thermal pad.
    box(0,-.05,.596,2.78,.46,.018,0x2d3646)
    box(0,.28,-.416,3.52,1.45,.04,0xa1adbe)
  }else if(id==='buzzer'){
    disk(0,.34,0,1.91,.075,brass,64)
    disk(0,.34,.064,1.48,.09,white,52)
    disk(0,.34,.113,1.39,.02,0xc6ccda,52)
    for(const s of pair){
      const x=s*.28,y=s<0?-.81:-1.29
      disk(x,y,.155,.145,.14,steel)
      tube('y',x,(y-2.31)/2,.22,.054,y+2.31,s<0?red:blue)
    }
  }else if(id==='speaker'){
    disk(0,0,-1.1,.97,.56,0x465164)
    disk(0,0,-.82,1.09,.16,steel)
    tube('z',0,0,-.22,1.04,1.15,dark,1.98,56)
    disk(0,0,.34,2.05,.12,black,56)
    for(const x of pair)for(const y of pair){
      disk(x*1.49,y*1.49,.31,.25,.1,steel)
      disk(x*1.49,y*1.49,.31,.12,.12,black)
    }
    // The front is hollow. Revolve the paper cone, surround and dust cap as one profile.
    const contour=[[0,.97],[.29,.91],[.48,.7],[.55,.43],[1.6,.97],[1.75,1.1],[1.88,1.08],[2.05,.84],[2.05,.37]]
    const ink=[0x515d6b,0x404953,0x363f49,0x66737e,0x303b48,0x38414e,0x26303b,black]
    for(let i=0;i<48;i++){
      const point=(p,t)=>[p[0]*Math.cos(t*Math.PI/24),p[0]*Math.sin(t*Math.PI/24),p[1]]
      for(let j=0;j<contour.length-1;j++){
        const a=contour[j],b=contour[j+1]
        const quad=[point(a,i),point(b,i),point(b,i+1)]
        if(j)quad.push(point(a,i+1))
        face(quad,ink[j])
      }
    }
    for(const s of pair)box(s*.42,-1.46,-.62,.27,.44,.11,brass)
  }else if(id==='i2s-amp'){
    box(0,0,0,3.75,3.4,.13,0x1262a0)
    for(let i=0;i<7;i++)pinHole((i-3)*.49,-1.36,.155)
    for(const s of pair){
      pinHole(s*1.44,1.23,.33)
      pinHole(s*.43,1.22,.22)
      box(s*.88,.86,.081,.27,.059,.02,white)
      if(s>0)box(s*.88,.86,.081,.059,.27,.02,white)
      box(s*.98,.11,.17,.37,.59,.17,0xe4b078)
      for(const y of pair)box(s*.98,.11+y*.26,.18,.37,.13,.19,steel)
      for(let i=-2;i<=2;i++)box(s*.46,.07+i*.17,.12,.17,.1,.08,steel)
    }
    box(0,.07,.2,.87,.94,.24,black)
    disk(-.26,.34,.323,.061,.02,steel)
    for(let i=-2;i<=2;i++){
      box(i*.57,-.79,.125,.34,.18,.07,steel)
      box(i*.57,-.79,.16,.22,.19,.12,dark)
    }
  }else if(id==='rgb-strip'){
    box(0,0,0,5.12,1.15,.09,white)
    for(const s of pair)for(let i=0;i<4;i++)box(s*2.39,(i-1.5)*.27,.06,.27,.18,.06,brass)
    for(let i=0;i<3;i++){
      const x=(i-1)*1.59
      for(const y of pair)for(let j=-1;j<=1;j++)box(x+.2*j,y*.41,.1,.12,.21,.08,steel)
      box(x,0,.17,.71,.71,.22,0xe4e5de)
      disk(x,0,.3,.28,.05,0xcad1d2)
      disk(x,0,.33,.24,.03,0xfbf3cf)
      for(let j=-1;j<=1;j++)box(x+j*.13,.04,.36,.088,.13,.015,[red,0x31ae68,blue][j+1])
      const rx=i===0?-.8:.8,ry=i===1?.25:-.25
      box(rx,ry,.088,.41,.18,.07,steel)
      box(rx,ry,.14,.27,.18,.09,black)
    }
  }else if(id==='seven-segment'){
    box(0,0,0,4.52,2.97,.99,white)
    box(0,0,.49,4.51,2.96,.09,black)
    for(const s of pair)leads(-1.79,s*1.16,9,.448)
    function bar(x,y,vertical,on){
      const poly=[[-.58,0],[-.44,-.108],[.44,-.108],[.58,0],[.44,.108],[-.44,.108]]
      face(poly.map(([u,v])=>vertical?[x-v,y+u*.87,.54]:[x+u,y+v,.54]),on?0xff6243:0x495163)
    }
    for(const s of pair){
      const x=s*1.12-.11
      for(const y of [-1,0,1])bar(x,y*1.07,false,s>0)
      for(const y of pair)for(const side of pair)bar(x+side*.63,y*.54,true,side>0||s>0)
      disk(x+.94,-1.03,.55,.125,.025,dark)
    }
  }else if(id==='oled'){
    board(4.87,2.47,0x236395)
    for(let i=-3;i<3;i++)pinHole((i+.5)*.365,.99,.12)
    box(0,-.18,.18,4.26,1.59,.2,black)
    box(0,-.2,.29,3.94,1.12,.04,0x122337)
    box(0,-.14,-.13,1.34,.79,.15,black)
    for(let i=-3;i<=3;i++){
      box(i*.39,-.86,-.12,.27,.22,.1,steel)
      box(i*.39,-.86,-.18,.17,.22,.09,dark)
    }
    for(let i=0;i<4;i++)for(let j=0;j<=i;j++)box(-1.71+i*.23,-.52+j*.19,.325,.13,.15,.018,0x91f7ff)
    for(let i=0;i<2;i++)box(.7,-.06-i*.33,.325,1.83-i*.49,.12,.018,0xabeaff)
  }else if(id==='lcd1602'){
    board(5.32,2.45,0x11745d)
    for(let i=0;i<16;i++)pinHole(-2.02+i*.219,1.037,.083)
    for(const s of pair){
      pinHole(2.45,s*.17,.1)
      disk(s*1.08,0,-.15,.49,.2,black)
    }
    box(0,-.07,.27,4.62,1.78,.36,black)
    box(0,-.07,.46,4.07,1.14,.05,0x73b99b)
    for(let row=0;row<2;row++)for(let col=0;col<16;col++)
      box((col-7.5)*.239,.19-row*.51,.49,.2,.39,.018,row===0&&col<4?0x25484b:0x87c7a4)
  }else if(id==='matrix'){
    box(0,0,0,3.95,3.95,1,0xe8e4d8)
    box(0,0,.49,3.96,3.96,.09,black)
    for(const s of pair)leads(-1.65,s*1.53,12,.3)
    const arrow=['00000000','00001000','00000100','01111110','01111110','00000100','00001000','00000000']
    arrow.forEach((row,y)=>[...row].forEach((v,x)=>{
      const c=v==='0'?0x777a75:x>3?0x67ef99:0xff6744
      disk((x-3.5)*.488,(3.5-y)*.488,.54,.185,.045,c,14)
    }))
  }
}
