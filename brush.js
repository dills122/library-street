'use strict'
// Screen coordinates are registered to each painted plate. Moving subjects have
// independent joints, occlusion and ground contact. The camera stays fixed.
const W=1672,H=941,TAU=Math.PI*2,{sin,cos,abs,min,max,sqrt}=Math
const clamp=(v,a=0,b=1)=>max(a,min(v,b)), mix=(a,b,x)=>a+(b-a)*x
const ramp=(a,b,v)=>clamp((v-a)/(b-a))
const smooth=(a,b,v)=>{const t=ramp(a,b,v);return t*t*(3-2*t)}
const noise=n=>{const x=sin(117.77*n+42.2)*4289.34;return x-Math.floor(x)}
let c
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,col,ang=0){c.beginPath();c.ellipse(x,y,w,h,ang,0,TAU);c.fillStyle=col;c.fill()}
function trace(p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
function poly(col,...p){trace(p);c.closePath();c.fillStyle=col;c.fill()}
function line(col,width,...p){trace(p);c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function path(col,d){c.fillStyle=col;c.fill(new Path2D(d))}
function gloss(x,y,x2,y2,...t){const g=c.createLinearGradient(x,y,x2,y2);t.forEach((v,i)=>g.addColorStop(i/(t.length-1),v));return g}
function glow(x,y,s,col){let g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,col);g.addColorStop(1,'transparent');box(x-s,y-s,2*s,2*s,g)}
function light(x,y,s,col){c.save();c.globalCompositeOperation='screen';glow(x,y,s,col);c.restore()}
function layer(x,y,z=1,dir=1){c.save();c.translate(x,y);c.scale(z*dir,z)}
function done(){c.restore()}
function crop(x,y,w,h){c.beginPath();c.rect(x,y,w,h);c.clip()}
function restorePlate(img,p){c.save();trace(p);c.closePath();c.clip();c.drawImage(img,0,0,W,H);done()}
function bouquet(x,y){
  for(let j=0;j<24;j++){
    const a=j*2.4,s=sqrt(j)*2.1,m=x+cos(a)*s,n=y-15+sin(a)*s*.68
    line('#678143',.9,x,y+4,m,n)
  }
  poly('#c89760',x-8,y-9,x+8,y-10,x+3,y+6,x-2,y+6)
  for(let j=23;j>=0;j--){
    const a=j*2.4,s=sqrt(j)*2.1
    oval(x+cos(a)*s,y-15+sin(a)*s*.68,2.35,2,['#f9b421','#ffe079','#d68c22','#ffca26'][j%4])
  }
}
const coats=['#434959','#926042','#27535a','#ad7134','#7a3740','#af957a','#536374','#483840','#374250','#325748','#947b64','#685768','#2c3c56','#935047','#524f4b','#353441']
function figure(x,y,h,facing,t,style,opts={}){
  const {walk=0,old=false,carry='',job='',rain=false,run=false,shadow=true,back=false}=opts
  const female=style%3===1||job==='flower'||job==='clerk',skirt=female&&old
  const coat=opts.coat||(job==='flower'?'#334f9e':job==='mail'?'#27384e':job==='clerk'?'#75524a':coats[style%coats.length])
  const skin=['#a5684d','#cf956f','#87533f','#eab98c','#774636','#c38966','#dfab83'][(style*17+2)%7]
  const hair=job==='flower'?'#a6a09b':['#291e20','#654638','#443435','#b28a5d','#38302d'][style%5]
  const dark='#211e27',pants=style%5?'#2e2c37':'#494956'
  const phase=t*(run?10.6:5.4+style%7*.11)+style,amp=sin(phase)*walk
  const bob=(1-Math.cos(2*phase))*walk*.92+.33*sin(t*2+style)
  const stride=(run?29:18)*amp,lean=(run?10:3)*walk
  layer(x,y,h/100,facing)
  if(shadow){
    c.save()
    c.globalAlpha*=Number(shadow)
    oval(-2,1,20,3.8,'#2217296e')
    oval(-13,4,32,3.5,'#3726352a',-.12)
    if(!old)oval(-2,13,8,15,'#261f2e28')
    c.restore()
  }
  const foot = side=>{
    const dx=side*stride+side*3.5
    const lift=walk*max(0,side*cos(phase))*(run?18:7)
    const ankle=-4-lift,kneeX=dx*.53+3+lift*.64
    line(dark,9,side*3,-46-bob,kneeX,-24-lift*.43,dx,ankle)
    line(pants,7,side*3,-46-bob,kneeX,-24-lift*.43,dx,ankle)
    line('#ffffff23',1.45,side*3+3,-42-bob,kneeX+3,-24-lift*.43,dx+2,ankle)
    poly('#211c25',dx-4,ankle-2,dx+3,ankle-2,dx+9,ankle+1,dx+9,ankle+4,dx-4,ankle+4)
  }
  foot(-1);foot(1)
  c.translate(0,-bob)
  if(skirt){
    const s=amp*4
    poly(gloss(-22,0,18,0,'#262432',coat,'#51424a'),-10,-54,9,-54,19+s,-8,7+s,-5,-9+s,-6,-21+s,-9)
    line('#ffddb136',1.3,3,-37,10+s,-9)
    line('#05081b53',2,-7,-36,-13+s,-10)
  }
  const gesture=job==='clerk'?7*sin(t*1.3):job==='mail'?14*cos(.83*t):0
  const bend=job==='clerk'?4+3*cos(1.3*t):0
  c.translate(lean+bend,0)
  const brim=old||style%4===2
  const arm=(far)=>{
    const swing=stride*.74*(far?1:-1)
    const sx=far?4:-4
    let ax=swing+sx+4,ay=-42-abs(swing)*.21
    if(carry||job||rain||run){ax=(far?14:19)+sin(phase)*walk*1.65;ay=-58+(far?2:0)+gesture}
    if(job==='host'){
      ax=13+5*opts.reach;ay=-52-44*opts.reach+(far?10:0)
    }
    if(job==='clerk')ay+=5
    if(job==='mail'){ax=22;ay-=10}
    if(carry==='bag'&&!rain){ay=-40;ax=swing*.55+3}
    const elbow=[sx+swing*.34-(run?6:0)+(job==='host'?10:0),-57+gesture*.3-(job==='host'?19*opts.reach:0)]
    line('#2b222ae0',10,sx,-72,...elbow,ax-2,ay)
    line(far?'#443745':coat,8.6,sx,-72,...elbow,ax-2,ay)
    if(!far)line('#ffe6c12e',1.7,sx-2,-73,elbow[0]-2,elbow[1],ax-3,ay-2)
    oval(ax,ay,3.4,3,skin)
    if(!far&&carry==='flowers')bouquet(ax,ay)
    if(!far&&carry==='bag'){
      line('#3f2f30',1.4,ax-5,ay+8,ax,ay,ax+6,ay+8)
      poly('#bd8d56',ax-8,ay+7,ax+8,ay+7,ax+9,ay+22,ax-8,ay+22)
      box(ax-8,ay+7,3,15,'#664736')
    }
    if(!far&&carry==='letter')poly('#ffe8b8',ax,ay-6,ax+12,ay-5,ax+12,ay+3,ax,ay+2)
  }
  arm(true)
  const hem=old&&!female?-29:skirt?-47:-39
  const body=gloss(-14,0,13,0,'#292537',coat,coat)
  poly(body,-5,-80,6,-80,11,-73,10,-56,14-lean,hem+1,-13-lean,hem,-11,-57,-12,-71)
  line('#ffdcad66',1.5,5,-79,10,-72,10,-58,13-lean,hem)
  if(job==='host'){poly('#dcc9ab',-8,-68,5,-68,10,-45,12,-29,-11,-29,-9,-47);line('#a28b72',2,-8,-46,10,-46)}
  if(job==='clerk'){poly('#edd9b9',-9,-76,-4,-77,2,-67,8,-76,11,-70,10,-58,14,-39,-10,-39,-7,-60);line('#b3936e',1,-6,-50,9,-52)}
  if(!back){
    poly(old?'#efe1c7':'#252a38',-5,-78,8,-79,7,-62)
    line('#302b36',1,6,-62,6,hem+3)
    for(let j=0;j<3;j++)oval(7,-60+j*5,.84,.84,'#e1bd87')
  }
  if(carry==='parcel'){
    poly('#a7754d',9,-67,24,-70,32,-65,32,-54,9,-53)
    poly('#dbad77',9,-67,25,-67,25,-53,9,-53)
    line('#f2d9a0',1.2,18,-67,18,-54)
  }
  if(!old&&style%3===0){oval(-11,-60,7,14,'#242b36');line('#827971',1.7,-13,-68,-15,-55)}
  if(job==='flower')path(gloss(-12,-73,15,-56,'#586faa','#283e7c'),'M-4 -82 Q-20 -75 -17 -58 L-10 -45 L15 -69 L6 -80Z')
  if(!old&&!opts.summer&&style%4<2){const scarf=style%4?'#b05a35':'#937135';line(scarf,5,-8,-78,6,-76,9,-64)}
  arm(false)
  // A small turn towards the counter when waiting.
  c.translate(2+bend*.3,-87+bend*.5+sin(t*1.7+style)*.38)
  box(-4,3,8,6,skin)
  oval(0,-1,8.5,10,hair)
  if(!back) {
    oval(2.2,0,6.6,8.8,skin)
    poly(skin,7,-3,10,2,7,3)
    oval(0,1,1.7,2,skin)
    line('#492e29',1,5,-2,7,-2)
    line('#834f40',.7,6,5,7.5,5)
    poly(hair,-7,-5,0,-10,8,-6,7,-5,1,-4,-3,3,-6,3)
    line('#fcd49885',1.3,7,-5,8,-1)
  }
  if(female){oval(-7,.7,5,6.5,hair);if(old)oval(-8,-5,5.2,4,hair);line('#f0d5a768',1.3,-9,-7,-5,-10,0,-10)}
  if(job==='mail'||(brim&&!job&&(!female||style%2===1))){
    const hat=job==='mail'?'#233143':style%4===2?'#855439':dark
    oval(0,-6,old&&female?16:12,2.8,hat)
    poly(hat,-9,-6,-7,-(old&&!female?15:11),6,-(old&&!female?15:11),9,-6)
    line('#edbc7f87',1.1,-8,-9,6,-9)
    if(job==='mail')oval(6,-9,1.1,1.3,'#eabb73')
  }
  if(rain){
    c.save()
    c.translate(17,30)
    c.scale(Number(rain),Number(rain))
    c.translate(-17,-30)
    const top=gloss(-29,-28,27,-11,'#242839',style%7===0?'#964239':'#484655','#211f2d')
    line('#3c2c27',1.25,17,30,13,-25)
    path(top,'M-24 -8 Q-15 -27 10 -27 Q34 -26 44 -6 Q33 -9 25 -5 Q16 -8 6 -5 Q0 -9 -10 -6 Q-15 -9 -24 -8Z')
    line('#e5d6c251',1,-22,-10,-9,-21,10,-27,21,-21,25,-6)
    line('#d6ced33b',1,10,-29,4,-22,6,-6)
    c.restore()
  }
  done()
}
function along(points,u) {
  // Each node is [fraction, x, y]. Repeated positions make short stops.
  let i=1
  while(i<points.length-1&&points[i][0]<u)i++
  const [a,x,y]=points[i-1],[b,X,Y]=points[i],q=clamp((u-a)/(b-a))
  return {x:mix(x,X,q),y:mix(y,Y,q),dir:X===x?(i>1&&x<points[i-2][1]?-1:1):Math.sign(X-x),walk:+(x!==X||y!==Y),back:Y<y&&abs(Y-y)>abs(X-x)}
}
function bird(x,y,z,t,flying){
  layer(x,y,z)
  if(flying){
    const wing=sin(t*11)*10
    poly('#3c3841',-2,-1,-14,wing,-7,wing+5,0,3,8,wing+4,14,wing,-1,-1)
    oval(0,0,4,2,'#474551')
  } else {
    oval(0,0,8,2,'#2c21343d');line('#8a5548',1.4,-3,0,-2,-4,2,-4,3,0)
    oval(-1,-6,7,4,'#605c67',.3);oval(4,-9+sin(t*2),3.4,4.3,'#303c47')
    poly('#39363f',-4,-9,-12,-6,-1,-4,3,-7)
    poly('#d59457',6,-10,10,-9,6,-8)
  }
  done()
}
