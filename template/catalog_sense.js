// Orientation aids only. The breakout variants follow the exhibit photographs.
function model_sense(id,{box,tube,face,steel,brass,dark,red}){
  const black=0x141d28,cream=0xfff7de,blue=0x185897,green=0x176c51
  const sides=fn=>{for(const s of [-1,1])fn(s)}
  const row=(n,step,fn)=>{for(let i=0;i<n;i++)fn((i-(n-1)/2)*step,i)}
  function pad(x,y,r=.16,c=brass){
    sides(s=>{
      tube('z',x,y,s*.102,r,.03,c,r,16)
      tube('z',x,y,s*.122,r*.67,.02,black,r*.67,16)
    })
  }
  function smd(x,y,w=.47,c=dark){
    box(x,y,.18,w,.2,.16,steel)
    box(x,y,.19,w*.65,.21,.17,c)
  }
  function legs(n,step,y,len){
    row(n,step,x=>box(x,y,0,.105,len,.075,steel))
  }
  function ic(x,y,w,h,leads=4){
    box(x,y,.29,w,h,.34,black)
    row(leads,h/(leads+1),p=>sides(s=>box(x+s*w/2,p+y,.2,.24,.075,.14,steel)))
    tube('z',x-w*.3,y+h*.29,.47,.055,.025,steel)
  }
  switch(id){
    case 'sht31':
      box(0,0,0,4.5,3.2,.18,blue)
      row(7,.63,x=>pad(x,-1.07,.2))
      sides(s=>{
        pad(s*1.66,1,.42,steel)
        pad(s*2,.22,.15)
        smd(s*.96,-.25)
        smd(s*1.78,-.32,.45,cream)
      })
      ic(0,.48,.75,.75,3)
      tube('z',0,.48,.485,.14,.035,0x634b43)
      tube('z',0,.48,.51,.072,.02,black)
      smd(0,-.28,.73)
      break
    case 'tof':
      box(0,0,0,4.85,3.42,.18,0x414551)
      row(6,.465,x=>pad(x,-1.27))
      sides(s=>{
        sides(t=>pad(s*1.94,t*1.25,.35,steel))
        box(s*1.94,0,.46,.92,1.16,.77,cream)
        box(s*2.39,0,.46,.06,.94,.49,dark)
        row(4,.22,y=>{
          box(s*1.41,y,.2,.28,.09,.09,steel)
          box(s*2.4,y,.46,.055,.046,.13,brass)
        })
        smd(s*.73,.91)
        smd(s*.73,-.74,.45,cream)
        ic(s*.98,.02,.47,.59,3)
      })
      box(0,.04,.27,.68,1.01,.36,black)
      box(0,.04,.47,.59,.94,.067,0x8e6118)
      box(0,.04,.53,.46,.83,.069,0x392526)
      sides(s=>tube('z',0,.04+s*.21,.57,s<0?.13:.082,.03,black))
      break
    case 'sonar':
      box(0,.35,0,4.88,2.32,.18,red)
      sides(s=>{
        sides(t=>pad(2.27*s,.35+t*.98,.11,steel))
        const x=s*1.27
        tube('z',x,.35,.79,.88,1.42,steel)
        tube('z',x,.35,1.52,.815,.065,black)
        row(13,.115,p=>{
          const l=2*Math.sqrt(.79*.79-p*p)
          box(x+p,.35,1.56,.023,l,.023,0x72808f)
          box(x,.35+p,1.567,l,.023,.023,0x72808f)
        })
        box(x,.38,-.24,.72,1.29,.28,black)
        row(6,.18,p=>sides(t=>box(x+t*.38,.38+p,-.18,.21,.09,.12,steel)))
      })
      row(3,.38,p=>smd(0,.35+p,.41))
      box(0,-.77,0,1.22,.36,.48,dark)
      row(4,.3,x=>box(x,-1.36,0,.102,.98,.102,brass))
      break
    case 'pir':{
      box(0,0,0,4.2,3.08,.18,blue)
      sides(s=>{
        pad(s*1.84,0,.17,steel)
        box(s*.57,-1.25,-.64,.8,.65,.94,cream)
        tube('y',s*.57,-1.63,-.63,.32,.42,0xff8135)
        box(s*.57,-1.847,-.63,.38,.02,.07,dark)
        tube('z',s*1.62,-.98,-.65,.21,1.15,black)
        tube('z',s*1.62,-.98,-1.24,.192,.04,steel)
      })
      box(0,.35,-.3,1.96,.97,.39,black)
      row(8,.23,x=>sides(s=>box(x,.35+s*.51,-.17,.1,.31,.14,steel)))
      box(0,1.14,-.34,1.11,.39,.48,black)
      row(3,.33,x=>box(x,1.14,-1,.099,.099,1.07,brass))
      box(0,0,.28,3,3,.39,cream)
      // Staggered facets approximate the white lens cap.
      const ring=(j,i)=>{
        const theta=(i+.5*(j%2))*Math.PI/8,a=j*Math.PI/12
        return [1.46*Math.cos(a)*Math.cos(theta),1.46*Math.cos(a)*Math.sin(theta),.47+1.46*Math.sin(a)]
      }
      for(let j=0;j<6;j++)for(let i=0;i<16;i++){
        const a=ring(j,i),b=ring(j,i+1),c=ring(j+1,i+1),d=ring(j+1,i)
        if(j%2){
          face([a,b,c],0xf7f9fa)
          if(j<5)face([a,c,d],0xe5e9eb)
        }else{
          face([a,b,d],0xeeeff1)
          face([b,c,d],0xf9faf8)
        }
      }
      break
    }
    case 'reed':
      // Leave the front open to reveal the overlapping contacts and the gap.
      tube('x',0,0,-.17,.31,3.36,0x79bca4)
      sides(s=>{
        tube('x',1.63*s,0,0,.354,.38,0x46967e)
        tube('x',2.1*s,0,0,.068,1.16,steel)
        box(.68*s,s*.086,.23,1.78,.08,.18,0x595655)
        box(.18*s,s*.086,.23,.77,.091,.21,brass)
        box(0,s*.288,.1,3.16,.075,.16,0x99e1c5)
      })
      break
    case 'ntc':
      sides(s=>{
        tube('y',s*.158,-1.82,0,.069,1.33,steel)
        tube('y',s*.158,.14,0,.116,3.08,0x3884c7)
      })
      tube('y',0,1.57,0,.28,.75,black,.48)
      tube('y',0,2.045,0,.48,.2,black,.42)
      tube('y',0,2.238,0,.42,.19,black,.26)
      tube('y',0,2.37,0,.26,.08,black,.079)
      break
    case 'ds18b20':{
      legs(3,.58,-.9,3.08)
      // TO-92 has a flat front and a rounded back.
      const ring=Array.from({length:21},(_,i)=>{
        const a=Math.PI*i/20
        return [1.12*Math.cos(a),.49-1.13*Math.sin(a)]
      })
      const at=(i,y)=>[ring[i][0],y,ring[i][1]]
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length
        face([at(i,.51),at(j,.51),at(j,2.42),at(i,2.42)],black)
      }
      face(ring.map((_,i)=>at(i,2.42)),dark)
      face(ring.map((_,i)=>at(i,.51)).reverse(),dark)
      row(2,.27,y=>box(-.19,y+1.58,.502,1.2,.063,.023,0x77808b))
      break
    }
    case 'dht22':
      box(0,.54,0,2.7,3.63,1.13,cream)
      box(0,.91,.58,2.39,2.57,.051,0x454749)
      row(8,.317,x=>box(x,.91,.68,.119,2.62,.235,cream))
      row(9,.311,y=>box(0,y+.91,.68,2.41,.13,.237,cream))
      sides(s=>box(s*1.27,.91,.64,.161,2.67,.152,cream))
      box(0,-.79,.59,2.65,.79,.14,cream)
      row(2,.17,y=>box(0,y-.77,.667,1.61,.056,.025,0x989691))
      legs(4,.53,-1.81,1.23)
      sides(s=>box(s*.88,1.39,-.57,.45,1.36,.18,cream))
      break
    case 'bmp280':
      box(0,0,0,3.37,4.33,.18,0x26567e)
      row(6,.51,x=>pad(x,-1.74))
      pad(.95,1.44,.51,steel)
      box(-.7,1.18,.28,1.17,1.03,.36,black)
      box(-.7,1.18,.52,1.02,.9,.22,steel)
      tube('z',-.51,1.35,.643,.102,.04,black)
      ic(.72,-.3,.8,1.23)
      row(3,.43,y=>smd(-.64,y-.29,.68,y===0?dark:0xd8b479))
      sides(s=>smd(.74*s,-1.09))
      break
    case 'adxl345':
      box(0,0,0,3.66,4.38,.18,red)
      row(8,.511,y=>pad(-1.47,y,.194,steel))
      sides(s=>pad(1.26,1.66*s,.39,steel))
      ic(.32,.25,1.11,1.45,7)
      smd(.26,1.55,.76)
      smd(1.3,.36,.49,cream)
      box(.16,-.784,.112,1.22,.067,.032,cream)
      box(-.45,-1.32,.112,.067,1.07,.032,cream)
      face([[.65,-.914,.14],[.92,-.784,.14],[.65,-.654,.14]],cream)
      face([[-.58,-1.69,.14],[-.45,-1.96,.14],[-.32,-1.69,.14]],cream)
      tube('z',.1,-1.31,.11,.22,.04,cream)
      tube('z',.1,-1.31,.14,.146,.032,red)
      tube('z',.1,-1.31,.16,.061,.02,cream)
      break
    case 'loadcell':
      box(.42,0,-.33,3.22,3.55,.49,dark)
      box(-1,0,.019,.56,3.55,.33,steel)
      box(1.83,0,.019,.48,2.58,.33,steel)
      box(.94,0,.019,1.58,.46,.33,steel)
      sides(s=>{
        box(.46,s*1.58,.019,2.76,.39,.33,steel)
        box(.88,s*1.14,.019,1.89,.32,.33,steel)
        box(.47,s*.71,.019,1.48,.29,.33,steel)
        box(.13,s*.91,.019,.39,.34,.33,steel)
        box(.37,s*1.37,.15,.84,.29,.15,black)
      })
      box(.4,0,.239,2.39,.68,.12,cream)
      row(5,.34,x=>box(.4+x,0,.31,.08,.34,.03,black))
      row(3,.17,(y,i)=>tube('x',-1.94,y,0,.085,1.45,[black,red,cream][i]))
      break
    case 'mic':
      tube('z',0,0,.67,1.76,2.12,steel)
      tube('z',0,0,1.75,1.665,.09,black)
      row(9,.32,(x,i)=>row(9,.32,(y,j)=>{
        if(x*x+y*y<2.36&&(i+j)%2===0)tube('z',x,y,1.8,.069,.03,dark,.069,9)
      }))
      tube('z',0,0,-.409,1.59,.077,green)
      sides(s=>{
        tube('z',s*.69,0,-.477,.33,.126,steel)
        tube('z',s*.69,0,-1.51,.082,2.18,steel)
      })
      box(-1.25,0,-.46,.68,.22,.059,steel)
      break
  }
}
