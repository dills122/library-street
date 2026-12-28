'use strict'
// The warm bands are fixed to the lit shop windows. The body moves through
// them, so a reflection runs across the glass independently of the paint.
const shopFronts=[164,286,347,437,521,624,681,766,846,983,1068,1172,1245,1349,1460,1571]
function shopLight(x){
  let glow=0
  for(const pos of shopFronts){
    const d=Math.abs(pos-x)
    if(d<54)glow+=1-smooth(0,54,d)
  }
  return min(1,glow)
}
function roadLight(x,y,dir,dark,wet){
  c.save();c.translate(x,y);c.transform(dir,-.102*dir,0,1,0,0)
  c.globalAlpha*=.33+.67*dark
  c.save();c.translate(4,-2);c.scale(1,.22)
  glow(0,0,74,'#ffda8657');glow(24,0,63,'#ffe5ac48')
  done()
  c.globalAlpha*=.37+.63*wet
  for(let j=0;j<7;j++){
    const d=5+noise(j+4)*18
    const u=sin(j*2.7)*2+1
    oval(u,d,3+noise(j)*4,1.05,'#ffd4995c')
  }
  done()
}
// Each paint has a rocker, door, shoulder and hood colour.
const enamel=[
  ['#141c28','#264352','#426478','#455565'],
  ['#3f3734','#746359','#b29471','#aa957d'],
  ['#3b212b','#713338','#a35646','#864641'],
  ['#393944','#7b7778','#c5bdb2','#acaaa3'],
  ['#13202c','#1e3b45','#3f5f64','#384957'],
  ['#1f2230','#363e53','#576582','#474f65'],
  ['#3b302a','#89623d','#c18a4e','#a97d50'],
  ['#393941','#736d67','#b2a796','#a19688'],
  ['#20222c','#383944','#585865','#494856']
]
// Length interval, width, belt and roof heights, cabin feet and roof
// endpoints, rear and front wheel centres, tire radius.
const bodies={
  sedan:[-71,70,55,25,44,-51,-28,12,44,-45,44,10.1],
  wagon:[-74,73,56,26,48,-65,-46,10,44,-46,46,10.5],
  compact:[-59,61,53,25,46,-54,-33,6,41,-39,39,9.8],
  sport:[-71,70,56,24,42,-55,-26,9,43,-46,44,10.1],
  suv:[-73,73,61,31,54,-67,-46,9,46,-46,46,11.6],
  van:[-77,73,61,31,63,-72,-62,14,53,-49,49,11.2],
  bus:[-154,80,72,38,86,-151,-147,69,77,-113,46,13.5]
}
function rightbound(e,dark,wet){
  const {x,travel,style,color}=e
  if(x< -120||x>1875)return
  const bus=style==='bus',van=style==='van'
  const shape=bus?'bus':van?'van':style==='suv'?(color%3===1?'wagon':'suv'):
    color===2?'compact':color===4?'sport':'sedan'
  const [back,front,width,belt,high,a,b,d,f,rx,fx,r]=bodies[shape]
  const [base,paint,trim,top]=enamel[bus||van?3:color]
  const project=road.view(x)
  // Axles follow the paving. The sprung body follows a filtered, smaller
  // displacement with slight pitch as each axle crosses a joint.
  function surface(l){
    const s=travel+l
    const joint=(s-425)/11
    return .16*sin(s*.044)+.11*cos(s*.079)-.65*Math.exp(-joint*joint)
  }
  const backAxle=surface(rx),frontAxle=surface(fx)
  const pitch=(frontAxle-backAxle)*.55+.46*(1-smooth(0,4.1,e.age-355/123))
  function p(l,z,h){return project(l,z,h+.38*(frontAxle+backAxle)+pitch*(l/(fx-rx)))}
  function contour(v){
    c.beginPath()
    c.moveTo(v[0][0],v[0][1])
    for(let i=1;i<v.length;i++)c.lineTo(v[i][0],v[i][1])
  }
  function face(ink,...v){contour(v);c.closePath();c.fillStyle=ink;c.fill()}
  function stroke(ink,w,...v){contour(v);c.lineWidth=w;c.strokeStyle=ink;c.stroke()}
  const shade=(u,v,...inks)=>gloss(...u,...v,...inks)
  function band(l,z,u,v,h,k,col){
    face(col,p(l,z,h),p(u,v,h),p(u,v,k),p(l,z,k))
  }
  function roof(l,u,z,v,h,col){
    face(col,p(l,z,h),p(l,v,h),p(u,v,h),p(u,z,h))
  }
  const warm=shopLight(x),mid=width*.5
  const lamp=project(front,6,0),tail=project(back,3,0)
  roadLight(...lamp,1,dark,wet)
  // A broad cast, a tight shadow and a darker patch under each tire.
  const cast=project((back+front)/2,mid*.69,0)
  const half=(project(front,0,0)[0]-project(back,0,0)[0])*.52
  c.save();c.translate(...cast);c.rotate(-.101)
  oval(0,0,half+8,16,'#201a2a68')
  oval(-1,0,half,12,'#1614248a')
  oval(0,7,half*.91,5.5,'#161323a3')
  done()
  const roadGlow=wet*(.28+.72*dark)
  if(roadGlow>.015){
    c.save();c.globalAlpha=roadGlow
    for(let j=0;j<8;j++)oval(tail[0]+2*sin(j*4),tail[1]+6+2*j,2+4*noise(j+2),1.55,'#e9463270',-.1)
    c.globalAlpha*=.55
    for(let j=0;j<12;j++){
      const s=project(mix(back,front,noise(j*21)),0,0)
      oval(s[0],s[1]+5+noise(j+5)*10,3+noise(j)*12,1.8,base+'77',-.1)
    }
    done()
  }
  // Tires are circles in the vertical plane. Roll is measured in road units,
  // independent of the view angle, playback speed and frame cadence.
  function tire(l,far){
    const z=far?width-4:0
    const [tx,ty]=project(l,z,surface(l))
    oval(tx,ty,13,2.1,'#130f1ac9',-.101)
    const [cx,cy]=project(l,z,r+surface(l))
    const [ux,uy]=project(l+1,z,r+surface(l))
    const [vx,vy]=project(l,z,r+surface(l)-1)
    c.save();c.transform(ux-cx,uy-cy,vx-cx,vy-cy,cx,cy)
    oval(-1,0,r+1,r,'#16151f')
    if(!far){
      oval(0,0,r,r,gloss(0,-r,0,r,'#423b3b','#221e27','#15141f'))
      oval(0,0,r*.68,r*.68,'#131322')
      oval(0,0,r*.61,r*.61,gloss(0,-r*.65,0,r*.65,'#a6a2a0','#484855','#958c7e'))
      oval(0,0,r*.48,r*.48,'#302f3b')
      for(let i=0;i<5;i++){
        const phase=travel/r+i*TAU/5
        line(sin(phase)<0?'#b8a997':'#8d8984',1.55,1.3*cos(phase),1.3*sin(phase),r*.51*cos(phase+.18),r*.51*sin(phase+.18))
      }
      oval(0,0,r*.22,r*.22,'#494451')
      oval(-.4,-.6,1.23,1.15,'#bdb3a5')
    }
    done()
  }
  for(const j of [rx,fx])tire(j,true)
  if(bus)drawBus()
  else coachwork({p,shape,color,travel,dark,stroke,shade})
  // Wheel wells, painted lips and exposed rotating rims.
  for(const j of [rx,fx]){
    const point=project(j,0,r+surface(j))
    const rw=project(j+r,0,r)[0]-point[0]
    oval(point[0],point[1],rw+1.5,r*.96,'#171521',-.12)
    const arc=[]
    for(let i=0;i<=10;i++)arc.push(p(j-(r+2.1)*cos(i*Math.PI/10),0,r+(r+1.9)*sin(i*Math.PI/10)))
    stroke(base,2,...arc)
    stroke('#d7cab16e',.9,...arc.slice(1,9))
    tire(j,false)
  }
  function drawBus(){
    // The visible tail, side and roof turn in perspective as they pass.
    const lo=7,corner=2.7
    const L=back+corner,R=front-corner
    const skin=shade(p(0,0,belt),p(0,0,lo),trim,paint,paint,base,base)
    const end=shade(p(back,0,belt),p(back,0,lo),top,paint,base,'#201f2c')
    const nose=1
    face('#1b1824',p(back,width-5,lo),p(back,2,lo),p(L,0,lo-1),p(R,0,lo-1),p(front,5,lo+1),p(front,5,belt-nose),p(back,width-5,belt))
    band(back,width-4,back,4,lo,belt,end)
    band(back,4,L,0,lo,belt,paint)
    band(L,0,R,0,lo,belt,skin)
    face(paint,p(R,0,lo),p(front,5,lo+2),p(front,5,belt-nose),p(R,0,belt))
    const ledge=shade(p(0,width,belt),p(0,0,belt),trim,top,paint,trim)
    face(ledge,p(back,4,belt-1),p(back,width-4,belt-1),p(L,width,belt),p(R-5,width,belt),p(R+1,width-2,belt-1),p(front,width-7,belt-nose),p(front,6,belt-nose),p(R,0,belt),p(L,0,belt))
    face('#211f2c4a',p(R-8,1,belt),p(R-8,width-1,belt),p(R+1,width-2,belt-1),p(front,width-7,belt-nose),p(front,6,belt-nose),p(R,0,belt-1))
    stroke('#ead6aa9c',1,p(back,5,belt-1),p(L,0,belt),p(R-5,0,belt),p(R+2,2,belt-1),p(front,6,belt-nose))
    stroke('#c9b8928a',1,p(back,width-4,belt),p(L,width,belt),p(R,width,belt))
    band(back,4,back,width-4,lo+1,lo+5,'#282532')
    band(back,4,L,0,lo+1,lo+5,'#29272d')
    stroke('#ada18d',.95,p(back,width-4,lo+5),p(back,4,lo+5),p(L,0,lo+5),p(R,0,lo+5))
    band(back,mid-7,back,mid+7,lo+7,lo+13,'#c9bfa7')
    band(back,mid-6,back,mid+6,lo+9,lo+10,'#645749')
    // Door reflections and seams run in the local side plane.
    function glints(l,u,low,hi,z){
      for(const pos of shopFronts){
        const j=road.distance(pos)-travel+z*.22
        if(j<=l-6||j>=u+6)continue
        const intensity=smooth(l-6,l+6,j)*(1-smooth(u-6,u+6,j))
        c.save();c.globalAlpha*=intensity
        const left=max(l,j-6),right=min(u,j+8)
        face('#ffa64023',p(left,z,low),p(right-1,z,low),p(right,z,hi),p(min(u,left+4),z,hi))
        if(j>l&&j<u-2)stroke('#ffe2a75e',1,p(j,z,low+2),p(j+2,z,hi))
        done()
      }
    }
    glints(L,R,lo+6,belt,0)
    {
      band(L,0,R,0,lo+1,belt-4,'#afa99b')
      band(L,0,R,0,lo+6,lo+15,'#296362')
      band(L,0,R,0,lo+3,lo+5,'#caa655')
      glints(L,R,lo+6,belt-3,0)
    }
    // Glass, roof, rear windshield, pillars and reflected skyline.
    const rim=2, sill=1.4
    const upper=high-2.5
    const glass=shade(p(0,0,upper),p(0,0,belt),'#77808a','#343d4b','#202839','#171e29')
    const wind=shade(p(d,mid,high),p(f,mid,belt),'#958877','#696972','#3c4756','#303848')
    face(paint,p(a,sill,belt),p(a,width-sill,belt),p(b,width-rim,upper),p(d,width-rim,upper),p(f,width-sill,belt),p(f,sill,belt))
    face(wind,p(d,rim,upper),p(d,width-rim,upper),p(f,width-sill,belt),p(f,sill,belt))
    face('#d7e5ed30',p(d,rim+4,upper),p(d,rim+11,upper),p(f,sill+9,belt),p(f,sill+4,belt))
    const rearGlass=shade(p(a,mid,belt),p(b,mid,high),'#1e222f','#394359','#484e5d','#656a6f')
    face(rearGlass,p(a,sill,belt),p(a,width-sill,belt),p(b,width-rim,upper),p(b,rim,upper))
    for(const fraction of [.25,.49,.73]){
      const j=mix(a,b,fraction),z=mix(sill,rim,fraction),h=mix(belt,upper,fraction)
      stroke('#20223349',.7,p(j,z,h),p(j,width-z,h))
    }
    stroke('#d3c4a687',1,p(a,sill,belt),p(a,width-sill,belt))
    stroke('#151b27',2.2,p(a,mid,belt),p(b,mid,upper))
    const frame=shade(p(0,rim,high),p(0,sill,belt),trim,paint,base)
    face(frame,p(a,sill,belt),p(b,rim,upper),p(d,rim,upper),p(f,sill,belt))
    const start=a+4, endL=b+3
    const windows=[p(start,sill,belt+1),p(endL-1,rim,upper-4),p(endL+4,rim,upper-1.5),p(d-6,rim,upper-1.5),p(d+2,rim,upper-3),p(f-5,sill,belt+1)]
    face(glass,...windows)
    c.save();contour(windows);c.closePath();c.clip()
    const post=15
    band(post,4,post+6,4,belt,belt+7,'#191e29')
    oval(...p(post+3,5,belt+8),3.3,4.1,'#222430')
    stroke('#363041',2,p(post+4,5,belt+3),p(post+14,5,belt+5))
    for(let i=-140;i<60;i+=18){
      face('#dae6f11b',p(i,2,belt),p(i+5,2,belt),p(i+12,6,upper),p(i+4,6,upper))
    }
    glints(start,f,belt,upper,4)
    const posts=Array.from({length:10},(_,i)=>i*22-129)
    for(const j of posts){
      stroke('#171a24',3.2,p(j,2,belt),p(j-2,rim,upper))
      stroke('#b9b8b577',.8,p(j+.9,2,belt),p(j-1,rim,upper))
    }
    {
      stroke('#c5aa7f73',1.4,p(a,3,belt+5),p(f,3,belt+5))
      for(let i=-131;i<56;i+=22){
        oval(...p(i+6,3,belt+8),3.4,4.8,'#1f202b')
        stroke('#ffe4ad99',1.7,p(i+1,3,upper-6),p(i+12,3,upper-6))
      }
    }
    done()
    stroke('#c8c0abaf',1.12,p(a,sill,belt),p(f,sill,belt))
    stroke('#d9cbb498',1.15,p(d,rim,upper),p(f,sill,belt))
    stroke('#ebdbc78c',1.1,p(a,sill,belt),p(b,rim,upper))
    const roofColor=shade(p(0,width-rim,high),p(0,rim,high),'#d0cbc1','#a5a5a3','#b0b0aa','#c1b8a9')
    face(roofColor,p(b,rim,upper),p(b,width-rim,upper),p(b+4,width-rim,high),p(d-3,width-rim,high),p(d,width-rim,upper),p(d,rim,upper),p(d-3,rim,high),p(b+4,rim,high))
    roof(b+3,d-3,rim,width-rim,high,roofColor)
    stroke('#e3dcc7a0',1.1,p(b-4,rim,upper-2),p(b+4,rim,high-.7),p((b+d)/2,rim,high),p(d-6,rim,high-.5),p(d+2,rim,upper-1))
    stroke('#eed8b4bd',1.15,p(b,width-rim,upper),p(b+4,width-rim,high),p(d-3,width-rim,high))
    c.save();c.globalAlpha=warm*.18
    roof(b+4,d-4,rim+2,width-rim-1,high+.1,'#ffce81')
    done()
    {
      for(const j of [-109,-48,13]){
        band(j,15,j+37,15,high,high+4,'#635e61')
        roof(j,j+37,15,width-15,high+4,'#bbb6a8')
        for(let i=6;i<34;i+=5)stroke('#56586caa',1.7,p(j+i,19,high+4),p(j+i,width-19,high+4))
      }
    }
    // Short dabs break up the smooth surfaces. Their positions stay on the car.
    // The warm light on each surface comes from a different piece of the street.
    const strokes=175
    for(let j=0;j<strokes;j++){
      const u=noise(j+21),v=noise(j+12),k=noise(j+37)
      const l=mix(L+1,R-6,u)
      const ink=j%3===0?'#ead7bc30':j%3===1?'#25163319':'#b5c4dc20'
      const pt=j%3===0?p(l,0,mix(lo+3,belt-1,v)):
          j%3===1?p(mix(b+3,d-6,u),mix(rim+1,width-rim-3,v),high):
          p(mix(a+6,f-9,u),sill+(rim-sill)*v,mix(belt+2,upper-3,v))
      const len=k*3+1
      line(ink,.55+v*1.25,...pt,pt[0]+len,pt[1]-.18*len+k*1.4-.7)
    }
    for(const [start,end,h] of [[b+3,d-4,high],[d+3,f-4,upper],[f+2,R-6,belt],[a+3,b-3,upper]]){
      if(end<=start)continue
      const glint=shopLight(x+(start+end)*.5-10)
      c.save();c.globalAlpha=.10+.54*glint
      for(let j=0;j<14;j++){
        const u=noise(j+8),v=noise(j+18)
        const i=mix(start,end,u)
        const frontGlass=start===d+3,rear=start===a+3
        const h0=rear?mix(belt+2,upper-2,u):frontGlass?mix(upper-2,belt+2,u):h
        const z=mix(rim+1,width-rim-4,v)
        const [px,py]=p(i,z,h0)
        line(j%4===0?'#ffe1a5a1':'#f5b96367',j%4===0?.87:1,px,py,px+1+noise(j+27)*3,py-.45)
      }
      done()
    }
    // Reflections in side windows arrive successively, rather than brightening
    // the whole cabin at once.
    for(let j=0;j<(29);j++){
      const i=mix(start+6,f-9,noise(j+15))
      const pt=p(i,3,belt+4+noise(j+11)*(upper-belt-9))
      c.save();c.globalAlpha=.12+.62*shopLight(pt[0])
      line(j%3?'#ffbd60b0':'#ffecd6ca',1.1,...pt,pt[0]+.45,pt[1]+.45+noise(j+51)*3.4)
      done()
    }
    const mirror=p(f-11,-2,belt+4)
    oval(...mirror,4.8,2.6,'#141827',-.08)
    oval(mirror[0]-.35,mirror[1]-.96,3.65,1.37,trim,-.09)
    const lampZ=24
    for(const v of [5,width-6]){
      const u=p(back,v,lampZ)
      band(back,v-3,back,v+4,lampZ-2,lampZ+1.6,'#e24b2c')
      light(...u,6+6*dark,'#fd46169a')
      oval(...u,1.6,1.2,'#ff8863')
    }
    const tailTip=p(L,0,lampZ)
    stroke('#b63128',3,p(back,4,lampZ),p(L+3,0,lampZ))
    stroke('#ff664a',1.3,p(back,4,lampZ+.5),tailTip)
    const head=p(front-4,1,lampZ)
    stroke('#ffdb9a',3,p(R-4,0,lampZ),p(front,5,lampZ-2))
    light(...head,9+10*dark,'#ffdc979f')
    oval(...head,2.8,1.35,'#fff3cc',-.12)
  }
}

// Project the control points as well as the endpoints of each body curve.
// All paint lives on the vehicle. Moving shop reflections are applied last.
let stipple
function brushwork(origin,end,color){
  if(!stipple){
    const paper=document.createElement('canvas')
    paper.width=324;paper.height=200
    const ctx=paper.getContext('2d')
    const swatches=['#150f293b','#ffbe7c40','#f1cda23a','#32203838','#8191a342','#f5ddbc3c']
    for(let i=0;i<4100;i++){
      const x=noise(i)*324,y=noise(i+90)*200
      const size=.4+noise(i+882)**4*5
      ctx.fillStyle=swatches[i%swatches.length]
      ctx.beginPath()
      ctx.ellipse(x,y,size,.38+size*.34,(noise(i+77)-.5)*1.6,0,TAU)
      ctx.fill()
    }
    stipple=c.createPattern(paper,'repeat')
  }
  const dx=(end[0]-origin[0])/200,dy=(end[1]-origin[1])/200
  stipple.setTransform(new DOMMatrix([dx,dy,-dy,dx,origin[0]-color*43,origin[1]]))
  return stipple
}
function coachwork({p,shape,color,travel,dark,stroke,shade}){
  const [rear,nose,w,h,peak,a,b,d,f,rx,fx,r]=bodies[shape]
  const [low,paint,bright,deck]=enamel[shape==='van'?3:color]
  const van=shape==='van',long=shape==='wagon'||shape==='suv'
  const fast=shape==='sport'||shape==='sedan'
  const G=van?4:7,M=w/2,top=peak-2,H=h+1
  const grain=brushwork(p(-90,0,84),p(10,0,84),color)
  const Q=(a,b)=>[...a,...b],B=(a,b,c)=>[...a,...b,...c]
  function draw(fill,edge,weight,points,texture=0){
    c.beginPath()
    c.moveTo(...points[0])
    for(let i=1;i<points.length;i++){
      const point=points[i]
      if(point.length===6)c.bezierCurveTo(...point)
      else if(point.length===4)c.quadraticCurveTo(...point)
      else c.lineTo(...point)
    }
    if(fill){
      c.closePath()
      c.fillStyle=fill;c.fill()
      if(texture){
        c.globalAlpha=texture*(van||color===7||color===3?.36:.51);c.fillStyle=grain;c.fill()
        c.globalAlpha=1
      }
    }
    if(edge){c.lineWidth=weight;c.strokeStyle=edge;c.stroke()}
  }
  const accent=(ink,line,...pts)=>draw(null,ink,line,pts)
  const skin=(ink,pts,strength=.58)=>draw(ink,'#201a254d',.68,pts,strength)
  const rocker=p(0,0,4),shoulder=p(0,0,h+2)
  const L=rear+9,R=nose-11
  const waist=[p(rear+1,5,h-3),B(p(rear+2,0,h+1),p(rx,0,h+2.6),p(rx+14,0,h+1)),
    B(p(-3,-.6,h-1),p(fx,0,h+2),p(R,1,h-2)),Q(p(nose-3,2,h-3),p(nose-1,6,h-8))]
  // Tapered rear and swept front fenders.
  const shell=[p(rear+3,w-7,h-4),
    Q(p(rear-1,w-5,h-7),p(rear,w-8,10)),
    Q(p(rear,w-9,6),p(rear,8,6)),
    Q(p(rear+1,1,4),p(L+3,.6,4)),p(R-1,.6,4),
    Q(p(nose,2,4),p(nose,8,10)),Q(p(nose+1,w-6,16),p(R,w-1,h-2)),
    Q(p(fx,w,h),p(f,w,h)),p(a,w,H),Q(p(rear+5,w,H),p(rear+3,w-7,h-4))]
  skin(shade(p(rear,0,h),p(rear,0,4),bright,paint,low,'#211d28'),shell)
  skin(shade(shoulder,rocker,bright,paint,paint,low,'#332d33',low),[...waist,
    Q(p(nose+1,5,5),p(R,1,4)),Q(p(5,0,2),p(L,.3,4)),
    B(p(rear+1,2,5),p(rear-1,3,10),p(rear+1,5,h-3))])
  const bonnet=[...waist,
    Q(p(nose+2,M,h-6),p(nose-3,w-9,h-6)),
    Q(p(nose-7,w-1,h),p(fx-6,w-1,h+.3)),p(a,w-1,H),
    Q(p(rear+3,w-1,H),p(rear+1,w-8,h-2)),
    Q(p(rear-2,M,h-3),waist[0])]
  skin(shade(p(0,w,h),shoulder,bright,deck,paint,deck,bright),bonnet,.83)
  accent('#f9d9a48a',.95,...waist)
  accent('#17142190',2,p(rear,6,9),Q(p(rear+1,0,5),p(L+3,0,5)),p(R,0,5),Q(p(nose,5,6),p(nose,8,9)))
  accent('#d2ae805c',.85,p(rx+4,0,9),Q(p(0,0,6),p(fx-3,0,9)))
  // Curved door seams and a double glint along the belt.
  for(const j of [rx-2,-4,fx-12]){
    accent('#16121e91',.82,p(j,0,h),Q(p(j+2,0,15),p(j-1,0,7)))
  }
  for(const j of [rx+14,2]){
    if(j<0&&(van||shape==='sport'))continue
    stroke('#261e28c7',2.1,p(j,0,h-3.5),p(j+6,0,h-3.5))
    stroke('#f6cd8bbb',.94,p(j,0,h-3),p(j+4,0,h-3))
  }
  for(const z of [6,w-7]){
    accent('#ffeece76',.95,p(f-1,z,h+.5),Q(p(R-1,z,h+1),p(nose-6,z,h-4)))
  }
  const rearWindow=[p(a,4,H+1),Q(p(a-4,M,H),p(a,w-5,H)),
    Q(p((a+b)*.5,w-6,top-3),p(b+1,w-G,top)),
    Q(p(b-4,M,top+2),p(b,G,top)),Q(p(b-5,G-2,top-2),p(a,4,H+1))]
  const frontWindow=[p(d,G,top),Q(p(d+3,M,top+3),p(d,w-G,top)),
    Q(p((d+f)*.5,w-4,top-4),p(f,w-4,h)),
    Q(p(f+6,M,h-1),p(f,3,h)),Q(p(d+8,G-1,top-3),p(d,G,top))]
  const roof=[p(b,G,top),Q(p(b-4,M,top+2),p(b,w-G,top)),
    B(p(b+4,w-G+1,peak+2),p(d-6,w-G+1,peak+2),p(d,w-G,top)),
    Q(p(d+3,M,top+3),p(d,G,top)),Q(p(.5*(b+d),G,peak+3),p(b,G,top))]
  const side=[p(a-1,3,h),
    B(p(a+3,3,h+7),p(b-12,G,top-1),p(b+1,G,top)),
    Q(p(.5*(b+d),G,peak+3),p(d,G,top)),
    B(p(d+9,G,top-1),p(f-6,4,h+4),p(f+1,2,h-.3)),
    Q(p(0,2,h-1),p(a-1,3,h))]
  // A single backing keeps tiny seams between the curved panels opaque.
  skin(paint,[p(a-1,3,h),p(a,w-5,H),p(b,w-G,top),p(d,w-G,top),p(f,w-4,h),p(f+1,2,h-.3)],0)
  const sky=shade(p(d,M,peak),p(f,M,h),'#bda789','#686675','#333844','#212838')
  skin(sky,frontWindow,.85)
  skin(shade(p(a,M,h),p(b,M,peak),'#1a1e2a','#373846','#454859','#736556'),rearWindow,.96)
  for(const n of [.26,.48,.67]){
    const j=mix(a,b,n),z=mix(5,G,n),y=mix(H+1,top,n)
    accent('#130f2246',.72,p(j,z,y),Q(p(j-2,M,y+.4),p(j,w-z,y)))
  }
  if(van)stroke('#272031',1.4,p(a,M,H),p(b,M,peak))
  accent('#ffe5af91',1,p(a,4,H+1),rearWindow[1])
  skin(shade(p(0,w-G,peak),p(0,G,peak),bright,deck,paint,deck,bright),roof,1)
  accent('#ffe0a49e',1.1,p(b,w-G,top),roof[2])
  skin(shade(p(0,G,peak),shoulder,bright,paint,paint,low),side,.8)
  const start=van?-6:a+(fast?9:6),lt=van?-5:b+5
  const glass=[p(start+3,3,H+1),
    Q(p(start,3,H+1),p(start+2,4,H+4)),
    B(p(start+7,5,top-5),p(lt-2,G,top-1.5),p(lt+5,G,top-1)),
    Q(p(d-2,G,peak-.5),p(d+4,G,top-4)),
    Q(p(f-10,4,h+6),p(f-5,3,h+1)),Q(p(f-4,3,h),p(f-7,3,h)),
    Q(p(0,3,h-.9),p(start+3,3,H+1))]
  skin(shade(p(0,G,peak),shoulder,'#827777','#333849','#222633','#1a202a'),glass,.81)
  c.save();c.clip()
  oval(...p(15,4,h+7),3.5,4.3,'#171b24ce')
  stroke('#161624ad',3,p(14,4,h+4),p(23,4,h+3))
  for(const j of (van?[]:long?[-32,-5]:[-5])){
    stroke('#151824',3.4,p(j+1,3,h),p(j-1,G,top))
    stroke('#dcc7a579',.85,p(j+3,3,h),p(j+1,G,top))
  }
  for(let j=0;j<9;j++){
    const l=mix(start,f-6,noise(j+4))
    stroke('#a9bdce21',1.4+noise(j+24)*3,p(l,3,h),p(l+7,G,top))
  }
  done()
  accent('#f4c38aa8',.84,p(f-7,3,h),glass[6])
  accent('#ffda948d',.88,p(b+1,G,top),side[2],side[3])
  if(long){
    for(const z of [G+3,w-G-3]){
      const rail=[p(b+5,z,peak),Q(p(b+11,z,peak+5),p(d-6,z,peak+1))]
      accent('#222333',2.5,...rail)
      accent('#ecce9fc7',.84,...rail)
    }
  }else if(van){
    accent('#47393989',1.1,p(a+7,3,h+4),p(-11,3,h+4),p(-11,5,top-3),p(b+5,5,top-3),Q(p(a+5,4,top-3),p(a+7,3,h+4)))
  }
  // Reflections are clipped to the panel carrying them. Avoid a field of
  // dots stuck to the roof. Each break in a glint passes at a different time.
  function reflection(panel,near,far,height,depth,span,strength){
    draw(null,null,0,panel)
    c.save();c.clip()
    for(const pos of shopFronts){
      const l=road.distance(pos)-travel
      if(l<near-30||l>far+30)continue
      const pt=p(l+depth*.25,depth,height)
      c.globalAlpha=strength
      glow(...pt,21,'#ffaf5163')
      for(let j=0;j<12;j++){
        const u=pt[0]+(noise(j+46)-.5)*15
        const v=pt[1]+(noise(j+7)-.5)*span
        const dw=noise(j+36)*3.3
        line(j%4?'#fdad5575':'#ffe1aadd',.5+noise(j)*1.1,u,v,u+dw,v-.55)
      }
    }
    done()
  }
  reflection(bonnet,rear,nose,h,M,w*.42,.58)
  reflection(roof,b,d,peak,M,13,.45)
  reflection(glass,start,f,h+7,4,15,.91)
  const mirror=p(f-11,-1,h+3)
  oval(...mirror,4.2,2.45,'#1e1c29',-.14)
  oval(mirror[0]-.6,mirror[1]-.82,3.1,1.3,bright,-.11)
  const lampZ=h-4
  const end=p(rear+3,1,lampZ)
  accent('#852127',3.8,p(rear+1,10,lampZ-1),Q(end,p(L+2,0,lampZ+.6)))
  accent('#f76237',1.35,p(rear+1,9,lampZ),Q(end,p(L+2,0,lampZ+1.1)))
  for(const z of [6,w-8]){
    const u=p(rear+1,z,lampZ-1)
    light(...u,6+4*dark,'#ff421b9b');oval(...u,1.45,1.34,'#ff8765')
  }
  stroke('#d2c4aeae',3.1,p(rear,M-5,13),p(rear,M+5,13))
  const head=p(nose-5,2,h-5.8)
  accent('#ffe4b1',2.2,p(R,1,h-3.7),Q(head,p(nose-2,5,h-7)))
  light(...head,11+10*dark,'#ffda8f9f')
  oval(...head,2.8,1.15,'#fff0c7',.15)
}
