// Component landmarks and package shapes. Lengths are relative, not footprints.
function model_core(id,{box,tube,face,steel,brass,dark,red}){
  const silver=0xe3e7e9, body=0x303239, black=0x171c24, copper=0xe98433
  const ink=0xc2c3b1, blue=0x197ead
  const signs=[-1,1]
  const lead=(x,y,z,length,r=.05)=>tube('y',x,y,z,r,length,steel,r,16)
  // An open bore with front and back rims, or a cutaway for the glass tube.
  function shell(x,r,R,width,color,cut=0){
    const point=(d,a,k)=>[x+d*width/2,k*Math.cos(a),k*Math.sin(a)]
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20,b=(i+1)*Math.PI/20
      if(a>=cut&&a<Math.PI-cut&&cut)continue
      for(const d of signs){
        const k=d===1?R:r
        face([point(-d,a,k),point(-d,b,k),point(d,b,k),point(d,a,k)],color)
        const near=d===1?a:b,far=d===1?b:a
        face([point(d,near,r),point(d,near,R),point(d,far,R),point(d,far,r)],color)
      }
    }
  }
  // Moulded package markings made from short strokes on the face.
  function mark(label,x,y,z,s,color=ink){
    const pattern={'0':'abcdef','1':'bc','2':'abdeg','3':'abcdg','4':'bcfg','5':'acdfg','6':'acdefg','7':'abc','8':'abcdefg','9':'abcdfg','L':'def','F':'aefg','Z':'ad','A':'abcefg','S':'acdfg'}
    const glyph=[[0,1,1],[.55,.5,0],[.55,-.5,0],[0,-1,1],[-.55,-.5,0],[-.55,.5,0],[0,0,1]]
    Array.from(label).forEach((ch,i)=>{
      const dx=x+(i-(label.length-1)/2)*s*1.7
      if(ch==='Z'){
        const pt=(u,v)=>[dx+u*s,y+v*s,z+.006]
        face([pt(-.65,-1),pt(-.45,-1),pt(.65,1),pt(.45,1)],color)
      }
      for(const segment of pattern[ch]||''){
        const [u,v,h]=glyph[segment.charCodeAt(0)-97]
        box(dx+u*s,y+v*s,z,s*(h?1:.16),s*(h?.16:.94),.012,color)
      }
    })
  }
  if(id==='inductor'){
    tube('y',0,.41,0,.53,2.74,dark)
    // A continuous helix, with the two wire ends on opposite sides.
    const vertex=(i,j)=>{
      const a=i*Math.PI/10,t=j*Math.PI/4,r=.654+.103*Math.cos(t)
      return [r*Math.cos(a),-.27+1.43*i/130+.103*Math.sin(t),r*Math.sin(a)]
    }
    for(let i=0;i<130;i++)for(let j=0;j<8;j++)
      face([vertex(i,j),vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j)],copper)
    for(const d of signs){
      const h=d===1?-.27:1.16,x=d*.85
      tube('x',d*.75,h,0,.096,.34,copper)
      tube('y',x,(h-1.1)/2,0,.084,h+1.1,copper)
      lead(x,-1.56,0,.96,.075)
    }
  }else if(id==='regulator'||id==='mosfet'){
    const fet=id==='mosfet',c=fet?steel:0x65666b
    // Real through-hole in the mounting tab.
    box(0,.73,-.24,1.86,1.68,.16,c)
    for(const d of signs){
      box(.733*d,1.961,-.24,.394,.782,.16,c)
      box(0,1.961+d*.353,-.24,1.1,.076,.16,c)
    }
    for(let i=0;i<32;i++){
      const at=(j,z,outer)=>{
        const a=j*Math.PI/16,u=Math.cos(a),v=Math.sin(a)
        const r=outer?Math.min(.54/Math.abs(u),.32/Math.abs(v)):.29
        return [r*u,1.961+r*v,z]
      }
      for(const d of signs){
        const z=-.24+.08*d
        const pts=[at(i,z,false),at(i,z,true),at(i+1,z,true),at(i+1,z,false)]
        face(d===1?pts:pts.reverse(),c)
      }
      face([at(i,-.32,false),at(i,-.16,false),at(i+1,-.16,false),at(i+1,-.32,false)],c)
    }
    box(0,.671,.07,1.9,1.72,.58,body)
    for(const x of [-.52,0,.52]){
      box(x,-.48,0,.26,.68,.106,steel)
      box(x,-1.58,0,.145,1.59,.094,steel)
    }
    mark(fet?'FZ44':'7805',0,.72,.365,.177)
    if(!fet)for(const d of signs)tube('z',d*.61,1.265,.367,.107,.018,black)
  }else if(id==='timer555'||id==='opamp'||id==='optocoupler'){
    const smd=id==='opamp',opto=id==='optocoupler',w=opto?2.34:3.75
    box(0,0,0,w,2.25,.85,body)
    box(0,0,-.45,w-.12,2.14,.13,black)
    tube('z',-w/2+.34,-.78,.435,.146,.022,0x696b6d)
    for(const d of signs){
      for(const x of opto?[-.56,.56]:[-1.38,-.46,.46,1.38]){
        box(x,d*1.26,0,.35,.38,.12,steel)
        box(x,d*1.4,smd?-.25:-.38,.35,.14,smd?.6:.86,steel)
        if(smd)box(x,1.575*d,-.53,.35,.48,.14,steel)
        else box(x,1.4*d,-1.34,.167,.118,1.14,steel)
      }
    }
    if(smd)box(-1.57,.2,.432,.16,1.34,.016,ink)
    if(opto)box(-.86,.28,.431,.09,1.53,.014,ink)
    mark(opto?'617A':smd?'358':'555',0,.08,.432,opto?.166:.24)
  }else if(id==='zener'){
    for(const d of signs){
      tube('x',d*1.75,0,0,.092,1.74,steel)
      tube('x',d*1.04,0,0,d<0?.29:.48,.29,0x9d452a,d<0?.48:.29)
    }
    tube('x',0,0,0,.48,1.8,0xc85425)
    tube('x',.742,0,0,.487,.29,black)
    tube('x',-.12,0,0,.487,.045,0x894129)
  }else if(id==='schottky'){
    box(0,0,0,3.63,2.21,1.29,body)
    for(const d of signs){
      box(d*2,0,-.346,.4,1.48,.205,steel)
      box(d*2.12,0,-.519,.156,1.48,.52,steel)
      box(d*1.652,0,-.72,1.09,1.48,.15,steel)
    }
    for(const x of [-1.54,-1.39,-1.24])box(x,0,.649,.068,2.18,.02,ink)
    mark('SS14',.31,0,.65,.29)
  }else if(id==='bridge'){
    box(0,.57,0,4.32,2.38,.81,body)
    for(const x of [-1.5,-.5,.5,1.5]){
      lead(x,-1.19,0,1.29,.075)
      if(Math.abs(x)>1){
        box(x,-.158,.411,.42,.055,.02,ink)
        if(x<0)box(x,-.158,.411,.055,.42,.02,ink)
      }else for(let i=-4;i<=4;i++)box(x+i*.046,-.158-.061*Math.sin(i*.78),.411,.069,.063,.02,ink)
    }
    mark('80',0,.96,.412,.21)
  }else if(id==='fuse'){
    for(const d of signs){
      tube('x',d*1.94,0,0,.618,1.174,steel)
      tube('x',d*1.44,0,0,.623,.155,silver)
    }
    shell(0,.497,.564,2.83,0xabcedc,.55)
    tube('x',0,0,0,.035,2.83,brass)
  }else if(id==='ferrite'){
    shell(0,.376,.772,2.836,0x50545d)
    tube('x',0,0,0,.282,5.4,0x20364c)
    for(const d of signs)tube('x',d*2.76,0,0,.132,.128,copper)
  }else if(id==='varistor'||id==='pptc'){
    const mov=id==='varistor',c=mov?blue:0xb54021
    tube('z',0,.786,0,1.264,.358,c)
    for(const d of signs){
      tube('z',0,.786,.231*d,d<0?1.132:1.264,.114,c,d<0?1.264:1.132)
      tube('y',d*.627,-.27,d*.102,.081,.649,c,.228)
      lead(d*.627,-1.36,d*.102,1.658,.054)
    }
    mark(mov?'681':'110',0,.819,.296,.218,mov?0x14384d:0x441d1e)
  }else if(id==='crystal'){
    // Oval metal can and crimped base.
    for(const [y,r,h,c] of [[.348,.791,.16,dark],[.448,.833,.15,steel],[1.026,.741,1.093,silver],[1.587,.686,.087,steel]]){
      box(0,y,0,2.104,h,2*r,c)
      for(const d of signs)tube('y',d*1.052,y,0,r,h,c)
    }
    for(const x of [-.793,.793]){
      lead(x,-.881,0,2.45,.068)
      tube('y',x,.226,0,.191,.145,black)
    }
    mark('12 00',0,1.07,.749,.194,0x656870)
    tube('z',0,.889,.749,.044,.014,dark)
  }else if(id==='buck'){
    box(0,0,-.527,5.12,2.628,.175,0x176099)
    for(const d of signs){
      for(const e of signs){
        box(d*2.31,e*1.073,-.525,.381,.372,.201,brass)
        tube('z',d*2.31,e*1.073,-.52,.123,.223,black)
        box(d*1.938,e*1.075,-.42,.202,.033,.023,silver)
        if(e===1)box(d*1.938,e*1.075,-.42,.033,.204,.023,silver)
      }
      tube('z',d*2,.043,.061,.423,1.028,dark)
      tube('z',d*2,.043,.552,.416,.091,silver)
      box(d*2,.043,.605,.564,.024,.018,dark)
      box(d*2,.043,.605,.024,.564,.018,dark)
    }
    box(-.825,.452,-.297,1.111,1.135,.305,steel)
    box(-.825,.371,-.083,1.088,.92,.302,black)
    for(let i=-2;i<=2;i++){
      box(-.825+i*.2,-.284,-.144,.094,.473,.089,steel)
      box(-.825+i*.2,-.497,-.281,.094,.152,.314,steel)
    }
    box(-.821,-.962,-.261,.786,.332,.362,body)
    box(-1.06,-.962,-.055,.102,.33,.058,ink)
    box(.638,-.378,-.023,1.457,1.46,.815,body)
    tube('z',.638,-.378,.439,.624,.188,dark)
    mark('470',.638,-.378,.539,.174)
    box(.618,.86,.018,1.188,.569,.903,blue)
    tube('z',.211,.861,.503,.15,.165,brass)
    box(.211,.861,.59,.224,.048,.018,dark)
  }
}
