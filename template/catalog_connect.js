// The camera looks along -Z. Board details are landmarks, not pin maps.
function model_connect(id,{box,tube,steel,brass,dark,red}){
  const white=0xecebe3,black=0x161d24,blue=0x147aa4,ink=0x576775
  const row=(n,step,fn)=>{for(let i=0;i<n;i++)fn((i-(n-1)/2)*step,i)}
  const sides=fn=>{for(const d of [-1,1])fn(d)}
  function usb(x,y,z,w,h){
    box(x,y,z,w,h,.43,steel)
    box(x,y-h/2,z,w*.84,.025,.31,black)
    box(x,y-h/2,z-.07,w*.72,.04,.09,white)
  }
  function cell(x,sign){
    tube('y',x,0,0,.61,3.94,0x235d9c)
    tube('y',x,.93*sign,0,.615,1.7,0x303b45)
    tube('y',x,1.66*sign,0,.62,.44,0xd39d53)
    tube('y',x,1.98*sign,0,.51,.055,steel)
    tube('y',x,2.06*sign,0,.21,.16,steel)
    tube('y',x,-1.98*sign,0,.5,.06,steel)
    box(x,1.08*sign,.62,.42,.075,.015,white)
    box(x,1.08*sign,.62,.075,.42,.015,white)
    box(x,-1.42*sign,.62,.42,.075,.015,white)
  }
  switch(id){
    case 'aa':cell(0,1);break
    case 'holder':
      box(0,0,-.61,2.95,4.65,.2,dark)
      sides(d=>{
        box(0,2.23*d,0,2.95,.18,1.32,dark)
        box(d*1.4,0,-.28,.16,4.5,.67,dark)
        cell(d*.68,d)
        box(d*.68,-2.08*d,0,.6,.15,.5,steel)
      })
      box(0,0,.64,2.93,.68,.14,dark)
      box(0,2.13,0,1.56,.05,.42,steel)
      break
    case 'breadboard':
      box(0,0,0,5.56,3.33,.31,0xc4c6c8)
      sides(d=>{
        box(0,d*.55,.19,5.55,.89,.16,white)
        box(0,d*1.35,.19,5.55,.49,.16,white)
        row(30,.18,(x,i)=>{
          for(let j=0;j<7;j++){
            if(j>=5&&i%6===0)continue
            box(x,d*(.19+j*.18+(j>=5?.16:0)),.277,.085,.085,.02,ink)
          }
        })
        box(0,d*1.16,.28,5.37,.028,.012,red)
        box(0,d*1.54,.28,5.37,.028,.012,blue)
      });break
    case 'socket':
    case 'header':
      row(6,.77,x=>{
        if(id==='socket'){
          box(x,.39,0,.765,2.15,.8,dark)
          box(x,1.47,0,.48,.019,.48,black)
          box(x,-1.21,0,.17,1.12,.18,brass)
        }else{
          box(x,-.14,0,.75,.7,.73,dark)
          box(x,.32,0,.21,3.49,.21,brass)
        }
      });break
    case 'terminal':
      sides(d=>{
        const x=d*.87
        box(x,.32,0,1.72,2.69,2.03,dark)
        tube('y',x,1.68,0,.64,.04,black)
        tube('y',x,1.72,0,.48,.07,steel)
        box(x,1.76,0,.81,.03,.12,ink)
        box(x,-.16,1.03,1.21,1.37,.04,black)
        box(x,.24,1.055,1.03,.37,.04,steel)
        box(x,-.72,1.055,.97,.14,.04,brass)
        tube('y',x,-1.68,0,.145,1.44,steel)
      });break
    case 'slide':
      box(0,0,0,3.72,1.67,1.54,steel)
      box(0,-.85,0,3.89,.24,1.68,0x93452f)
      box(0,.85,0,2.45,.06,.8,black)
      box(-.61,1.37,0,1.13,1.05,.65,dark)
      row(3,1.38,x=>box(x,-1.58,0,.28,1.31,.12,steel))
      sides(d=>box(d*1.32,-.37,.8,.42,.64,.1,ink))
      break
    case 'dip-switch':
      box(0,.23,0,5,1.94,.89,dark)
      row(8,.61,(x,i)=>{
        box(x,.23,.45,.39,1.2,.02,black)
        box(x,[0,2,3].includes(i)?.53:-.07,.61,.32,.45,.31,white)
        sides(d=>{
          box(x,.23+d*1.14,0,.21,.39,.09,steel)
          box(x,.23+d*1.31,-.54,.21,.09,1.09,steel)
        })
      })
      box(-2.12,1,.46,.36,.09,.03,white)
      break
    case 'encoder':
      box(0,-.58,0,2.56,1.17,2.56,dark)
      box(0,.06,0,2.65,.25,2.65,steel)
      tube('y',0,.34,0,1.02,.27,steel,1.02,6)
      tube('y',0,.6,0,.78,.29,ink)
      tube('y',0,1.43,0,.52,1.56,white)
      for(let i=0;i<20;i++)tube('y',.51*Math.cos(i*.314),1.78,.51*Math.sin(i*.314),.032,.79,steel,.032,6)
      sides(d=>{
        row(d===1?3:2,.8,x=>box(x,-1.59,d*1.18,.17,1.26,.12,brass))
        box(d*1.29,-.63,0,.12,1.35,.67,steel)
      });break
    case 'avr':
      box(0,0,0,1.61,4.97,.56,dark)
      tube('z',-.48,2.15,.29,.12,.024,ink)
      tube('z',0,2.43,.29,.18,.027,black)
      sides(d=>row(20,.244,y=>{
        box(d*.9,y,0,.29,.126,.07,steel)
        box(d*1.03,y,-.4,.064,.126,.85,steel)
      }));break
    case 'esp32':
      box(0,0,0,2.6,4.89,.14,0x263335)
      box(0,1.29,.15,1.72,2.35,.14,0x212329)
      box(0,.94,.27,1.62,1.48,.19,steel)
      row(7,.21,(x,i)=>{
        box(x,2.08,.23,.05,.42,.014,brass)
        if(i<6)box(x+.106,i%2?1.89:2.27,.23,.21,.05,.014,brass)
      })
      sides(d=>{
        box(d*1.14,0,-.16,.23,4.65,.24,dark)
        row(19,.246,y=>box(d*1.14,y,-.34,.09,1/11,1.03,brass))
        box(d*.71,-2.1,.17,.38,.38,.18,steel)
        tube('z',d*.71,-2.1,.29,.12,.13,dark)
        row(9,.16,y=>box(d*.7,y-.93,.14,.32,.09,.13,steel))
      })
      box(0,-1.12,.15,.55,.58,.16,black)
      usb(0,-2.19,.28,.76,.66)
      break
    case 'uno':
      box(0,0,0,4.82,3.77,.16,blue)
      box(-1.74,.87,.58,1.66,.97,1,steel)
      box(-2.57,.87,.58,.05,.76,.76,black)
      tube('x',-1.99,-1.13,.41,.37,1.31,dark)
      tube('x',-2.66,-1.13,.41,.24,.04,black)
      box(.79,-.5,.24,2.62,.66,.34,dark)
      sides(d=>{
        row(14,.176,x=>box(.79+x,-.5+d*.38,.17,.078,.13,.18,steel))
        row(d===1?18:14,.18,x=>{
          box(.63+x,1.67*d,.32,.178,.21,.53,dark)
          box(.63+x,1.67*d,.59,.11,.11,.016,black)
        })
      })
      tube('z',-2.1,1.61,.27,.15,.39,red)
      box(-.14,.76,.16,.57,.59,.17,black)
      break
    case 'gps':
      box(0,0,0,4.57,3.29,.19,blue)
      box(.33,0,.29,2.72,2.72,.43,0xe5c1af)
      box(.33,0,.51,2.04,2.04,.04,0xaba8a6)
      tube('z',.33,0,.57,.21,.09,steel)
      row(8,.37,y=>tube('z',-1.94,y,0,.129,.28,brass))
      sides(d=>tube('z',1.96,d*1.29,0,.22,.21,steel))
      box(.4,0,-.22,2.46,2.3,.32,steel)
      break
    case 'serial':
      box(0,0,0,2.58,4.46,.14,blue)
      usb(0,-1.65,.27,1.25,1.29)
      box(0,.38,.24,1.07,1.38,.35,black)
      sides(d=>row(8,.16,y=>box(.7*d,.38+y,.14,.36,.09,.12,steel)))
      row(6,.4,x=>{
        box(x,1.98,.28,.39,.39,.37,dark)
        box(x,2.22,.28,.13,1.56,.13,brass)
      })
      box(-.79,-.66,.12,.31,.15,.09,red)
      break
    case 'usbtest':
      box(.38,0,0,3.88,2.17,1.24,dark)
      box(-2.04,0,0,1.02,1.15,.54,steel)
      box(2.32,0,0,.027,1.48,.68,black)
      box(.49,0,.64,3.12,1.91,.065,black)
      function digit(x,y,n,c){
        const bars=[[0,.33],[.23,.17],[.23,-.17],[0,-.33],[-.23,-.17],[-.23,.17],[0,0]]
        for(const i of n){
          const [dx,dy]=bars[i]
          box(x+dx,y+dy,.7,dx?.055:.43,dx?.27:.055,.035,c)
        }
      }
      for(const [y,c,nums] of [[.46,0xff6254,'012345 01236 01236'],[-.46,0x69cfff,'1256 023456 012356']]){
        nums.split(' ').forEach((n,j)=>digit(-.42+.87*j,y,n,c))
        box(-.035,y-.31,.7,.075,.075,.036,c)
      }
      break
  }
}
