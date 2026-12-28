'use strict'
// The painting is drawn from above the near side of the street. Store the
// contact patches, wheel hubs and lamps in the sheet's own pixel coordinates.
// left, top, right, bottom, length, two hub centres, headlamp, tail lamp
const models=[
  [53,59,500,241,148,175,205,402,187,113,180,483,145],
  [574,54,993,240,138,695,200,918,180,642,174,975,129],
  [1108,54,1481,243,120,1225,205,1429,186,1177,169,1459,132],
  [61,281,485,501,140,193,460,407,439,135,419,465,381],
  [569,279,986,505,139,698,459,920,439,649,420,963,368],
  [1064,308,1513,491,149,1205,452,1420,430,1140,427,1493,388],
  [39,540,507,754,153,176,715,411,691,117,674,486,639],
  [579,533,965,751,134,697,715,893,693,647,668,945,627],
  [1060,548,1505,745,141,1193,704,1429,679,1144,672,1483,623],
  [37,791,499,994,149,174,956,397,935,107,925,478,878],
  [602,794,932,993,113,708,956,890,936,662,914,910,878],
  [1060,778,1502,996,146,1191,957,1422,932,1135,918,1484,876]
]
function streetCar(e,dark,wet){
  if(e.lane===1)return rightbound(e,dark,wet)
  const x=e.x,y=755-x*.102-(e.curbOffset||0)
  const model=e.model??(e.style==='van'?7:e.style==='suv'?[3,4,9,11][e.color%4]:[4,8,1,3,0,9,2,10,1][e.color])
  const [left,top,end,bottom,length,wx,wy,vx,vy,hx,hy,rx,ry]=models[model]
  const z=1.045-x*.000054
  const scale=z*length/(end-left)
  const mid=(end+left)/2,base=(wy+vy)/2+28
  const tilt=Math.atan2(vy-wy,vx-wx)
  const lit=e.lit!==false,brake=e.braking||(e.stopped&&e.kind==='car')
  const angle=-.101+(e.turn||0)
  if(lit)roadLight(x-length*z*.45,y-6-length*z*.45*sin(angle),-1,dark,wet)
  c.save();c.translate(x,y);c.rotate(angle)
  oval(0,-7,length*z*.516,12*z,'#241c29a8')
  oval(0,-3,length*z*.46,7*z,'#150f2082')
  c.rotate(-tilt)
  c.scale(scale,scale);c.translate(-mid,-base)
  c.drawImage(pictures.fleet,left,top,end-left,bottom-top,left,top,end-left,bottom-top)
  if(e.kind==='car'||lit){
    const phase=Math.log(z/1.045)/(-.000054*30*length/(end-left))
    for(const [u,v] of [[wx,wy],[vx,vy]]){
      oval(u,v,16.4,17.1,'#473c3ec9')
      for(let j=0;j<5;j++){
        const a=j*TAU/5+phase
        line('#ded4c694',3.7,u+cos(a)*4,v+sin(a)*4,u+cos(a)*15,v+sin(a)*16)
      }
      oval(u,v,4,4,'#d8c5a4')
    }
  }
  if(lit){
    const windowY=base-(bottom-top)*.6
    c.save();c.globalAlpha=shopLight(x)*.67
    light(mid,windowY,55,'#e7ac556f')
    line('#ffe5b2a8',3,mid-12,windowY,mid+9,windowY-2)
    done()
    light(hx,hy,45+dark*24,'#ffd69dbe')
    oval(hx,hy,10.4,5.1,'#fff4cf')
    light(rx,ry,brake?52:23,brake?'#ff3d1ae6':'#ff4c2597')
    oval(rx,ry,5.2,7.6,brake?'#ff6545':'#ce2f20')
    if(brake)oval(rx,ry+62,7,17,'#ff441d51')
  }
  if(e.blink){
    for(const [u,v] of [[hx+11,hy],[rx,ry+8]]){
      light(u,v,54,'#ff9c13fc')
      oval(u,v,7.4,6,'#ffcd2c')
      oval(u,v,4,3,'#fff29f')
      oval(u,v+63,7,15,'#ffa03252')
    }
  }
  done()
}
