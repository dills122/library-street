'use strict'
// Hand-measured glass boundaries in the 1672 x 941 painting of 1274.
// Each column has four [top, bottom] pairs. The shop and loft stay separate.
const libraryGlass=(()=>{
  const front=[
    [280,352,148,221,248,295,322,373,400,435],
    [375,443,148,219,247,293,321,370,398,432],
    [466,531,147,218,246,291,320,367,395,429],
    [555,620,146,216,245,289,317,364,393,426]
  ]
  const side=[
    [114,128,117,186,213,263,283,328,350,387],
    [135,147,123,191,217,268,289,335,357,394],
    [154,167,130,197,223,274,295,342,365,402],
    [175,189,136,203,229,279,302,350,374,411],
    [198,212,143,209,235,285,310,359,382,420],
    [222,237,149,216,242,291,318,366,390,428]
  ]
  function row(columns,n,tilt){
    return columns.map(col=>{
      const [x,end]=col,top=col[2+2*n],bottom=col[3+2*n],w=end-x
      const left=v=>facadeY(x,v),right=v=>facadeY(end,v+tilt)
      const y=(left(top)+right(top))/2,h=(left(bottom)+right(bottom))/2-y
      const glass=new Path2D()
      const rise=n===0?Math.min(w*.84,24):0
      glass.moveTo(x,left(bottom))
      glass.lineTo(x,left(top+rise))
      if(rise)glass.bezierCurveTo(x,left(top-rise/3),end,right(top-rise/3),end,right(top+rise))
      else glass.lineTo(end,right(top))
      glass.lineTo(end,right(bottom))
      glass.closePath()
      return {glass,x,y,w,h}
    })
  }
  // Keep the 22 existing seeded late-office choices. Six face Grand River
  // and sixteen face Library. The other side windows close on ordinary hours.
  return [...row(side,1,4),...[0,1,2,3].flatMap(n=>row(front,n,-1)),
    ...[0,2,3].flatMap(n=>row(side,n,4))]
})()
function lastOfficeLight(i){
  const {glass,x,y,w,h}=libraryGlass[i]
  c.save()
  c.clip(glass)
  glow(x+w*.5,y+h*.61,Math.max(w,h)*.9,'#ffae51bf')
  for(let j=0;j<3;j++)box(x+w*(.05+j*.32),y+2,w*.25,h-4,'#ffc25b5c')
  done()
}
// Restore branches from the current painting where the near lane and the
// footpath pass behind them. Coordinates use the top of the street detail.
const bareLimbs=[
  [8,'M17 340L24 287L25 246L31 202 M509 340L512 306L516 267L511 240 M795 329L799 278L801 244 M875 287L875 238L879 216 M1347 279L1346 226L1344 179 M1596 298L1598 247L1599 208L1593 178'],
  [5,'M16 337L48 303L81 291L118 288 M25 287L52 263L77 250L93 225 M28 251L8 223L0 218 M31 203L50 181L58 159 M508 330L477 300L451 290L421 276 M511 318L540 297L572 283L596 269 M512 289L492 264L465 250L444 226 M515 274L540 246L571 228 M512 248L490 223L480 201 M512 244L510 207L502 180 M798 286L778 252L756 242L739 218 M800 262L821 236L850 221 M801 246L788 215L772 202 M876 265L856 230L844 209 M877 250L900 224L926 208L942 187 M878 227L896 199L906 175 M1346 223L1324 198L1296 183L1261 166 M1347 211L1371 185L1396 169L1411 150 M1344 189L1325 162L1319 134 M1347 182L1357 148L1362 118 M1597 243L1624 206L1654 190L1670 165 M1597 220L1572 190L1548 175L1522 160 M1593 184L1574 153L1570 130 M1597 203L1618 171L1626 148L1647 124'],
  [3.2,'M50 301L65 269L91 245L120 235 M34 240L53 211L80 198L104 180 M29 209L21 175L7 159 M483 304L471 264L446 241L412 227 M494 264L482 228L458 204 M537 299L554 261L582 251L608 231 M540 245L557 214L565 192 M517 249L527 220L548 193 M444 240L413 216 M778 249L761 221L742 209 M799 264L797 225L802 202L795 181 M827 229L834 200L829 182 M881 222L875 189L856 169 M903 226L931 217L963 196 M1326 199L1315 170L1293 146L1275 141 M1344 171L1344 137L1335 117 M1371 187L1384 152L1398 125 M1397 168L1433 156L1446 144 M1570 191L1564 162L1541 141 M1593 178L1598 140L1614 115 M1616 180L1641 154L1670 145']
].map(([width,coordinates])=>{
  const path=new Path2D()
  path.addPath(new Path2D(coordinates),new DOMMatrix().translate(0,529))
  return [width*.8,path]
})
let branchPattern,branchVersion
function bareBranches(img,alpha){
  if(!alpha)return
  c.save()
  c.globalAlpha=alpha*.91
  if(!branchPattern||img.paintKey!==branchVersion){
    branchPattern=c.createPattern(img,'no-repeat')
    branchVersion=img.paintKey
  }
  c.strokeStyle=branchPattern
  for(const [width,path] of bareLimbs){
    c.lineWidth=width
    c.stroke(path)
  }
  done()
}
// Composite the whole silhouette before fading it. Fading individual strokes
// would reveal a second set of limbs through the coat. The jambs mask the
// sides of the recess and release the figure as it steps out.
let thresholdLayer
function atThreshold(door,seconds,draw){
  if(seconds<=0)return
  if(seconds>=1.05){draw();return}
  if(!thresholdLayer){
    const el=document.createElement('canvas')
    el.width=112;el.height=128
    thresholdLayer=el.getContext('2d')
    thresholdLayer.lineJoin=thresholdLayer.lineCap='round'
  }
  const view=c,left=door.x-56,top=door.y-92
  c=thresholdLayer
  c.clearRect(0,0,112,128)
  c.save()
  try{
    c.translate(-left,-top)
    const w=door.half+42*smooth(.42,1.05,seconds)
    crop(door.x-w,top,2*w,128)
    draw()
  }finally{c.restore();c=view}
  c.save()
  c.globalAlpha*=smooth(.04,.98,seconds)
  c.drawImage(thresholdLayer.canvas,left,top)
  done()
}
function doorWalker(groups,e,f,rain,partner){
  const {x,y,door,seconds,clear,dir,back}=visitPose(e,f.cal.furniture,partner)
  const z=52*(1.075-x*.00009)*(partner ? .92 : 1)*mix(.93,1,clear)
  const umbrella=rain&&(partner?e.style%3===0:e.style%3!==0)
  groups[0].push({y,draw:()=>atThreshold(door,seconds,()=>{
    // Pass behind the edge of the open canopy until the head clears it.
    const behindCanopy=door.aisle&&seconds<1.7&&f.openings[1]>.8
    if(behindCanopy){
      c.save()
      c.beginPath()
      c.moveTo(0,487);c.lineTo(1100,487)
      c.quadraticCurveTo(1111,491,1120,484)
      c.quadraticCurveTo(1130,486,1137,480)
      c.lineTo(1137,0);c.lineTo(W,0);c.lineTo(W,H);c.lineTo(0,H);c.clip()
    }
    figure(x,y,z,dir,f.time+(partner ? .17 : 0),e.style+(partner?41:0),{
      walk:.42+.58*clear,back,shadow:clear,summer:f.cal.season==='summer',
      rain:umbrella&&smooth(.7,1.65,seconds),carry:!partner&&e.style%5===2?'bag':''
    })
    if(behindCanopy)done()
  })})
}
function detroit(f,img,bare){
  const {time:t,hour:h,rec}=f
  const rain=f.weather==='rain'&&!f.study
  const dark=streetNight(f)
  closedShops(f,dark)
  rooftopAir(f)
  for(const [i,pane] of libraryGlass.entries()){
    const lamp=rec.window===i
    const opens=lamp?7.6:7+.95*noise(i+rec.d*3)
    const closes=lamp?rec.off/3600:(rec.weekend?14.5:16.8)+noise(i+rec.d*5)*2.1
    const level=clamp(smooth(opens-.03,opens,h)-smooth(closes,closes+.025,h))
    const {glass,x,y,w,h:heightPx}=pane
    if(level<1){
      c.fillStyle='rgba(12,20,34,'+.85*(1-level)+')'
      c.fill(glass)
    }
    if(lamp&&level>.5){
      c.save()
      c.clip(glass)
      light(x+w*.5,y+heightPx*.6,Math.max(w,heightPx)*.78,'#ffab4948')
      const pos=x+w*(.47+.21*sin(t*.093)),head=y+heightPx*.66
      oval(pos,head,Math.min(3,w*.14),3.6,'#342634b0')
      oval(pos,head+8,Math.min(5.4,w*.22),6,'#30232c99')
      done()
    }
  }
  // Headlights behind the open folds of the Z.
  for(let i=0;i<6;i++){
    const x=1210+((t*(15+i*2)+i*217)%1100+1100)%1100
    if(x<1640&&x>1260&&abs(x-1440)>28){
      const y=facadeY(x,31+63.4*i-(x-1230)*.027)
      light(x,y,20,'#fbd78b66')
      oval(x,y,3,1.3,'#ffdda4')
    }
  }
  for(const [x,y,offset] of [[39,438,0],[93,479,0],[5,331,1]]){
    const phase=(f.sec+offset*25)%50,s=phase<23?2:phase<26?1:0
    const color=['#fd4233','#ffbd3a','#3edfa4'][s]
    oval(x,y-10+s*10,3.1,3.8,color);light(x,y-10+s*10,12,color+'9e')
  }
  restaurant(f,bare)
  bistroDecor(f)
  const groups=[[],[]]
  for (const e of f.active){
    if(e.kind==='walk')dogWalk(groups,e,f)
    if(e.kind==='round')nightWatch(groups,e)
    if(e.kind==='closing')officeClosing(e)
    if(e.kind==='sill')shopCat(e)
    if(e.toDoor){
      doorWalker(groups,e,f,rain,false)
      if(e.pair)doorWalker(groups,e,f,rain,true)
      continue
    }
    if(e.kind==='side'||e.kind==='run'){
      const run=e.kind==='run',front=run||e.side
      const x=run?mix(-60,1740,e.reverse?1-e.u:e.u):mix(e.a,e.b,e.u)
      const dir=run?(e.reverse?-1:1):Math.sign(e.b-e.a)
      const y=front?872-.104*x+(e.offset||0):sidewalkY(x,e.offset,f.cal.furniture)
      groups[+!!front].push({y,draw:()=>{
        const z=(front?61:52)*(1.075-x*.00009)
        figure(x,y,z,dir,t,e.style,{walk:1,rain:rain&&!run&&e.style%3!==0,run,summer:f.cal.season==='summer',carry:!run&&e.style%5===2?'bag':''})
        if(e.pair)figure(x-dir*17,y+7,z*.92,dir,t+.17,e.style+41,{walk:1,summer:f.cal.season==='summer',rain:rain&&e.style%3===0})
      }})
    }
    if(e.kind==='pickup'){
      const q=along([[0,332,590],[.035,330,623],[.12,350,623],[.62,350,623],[.72,240,620],[1,-35,427]],e.u)
      groups[0].push({y:q.y,draw:()=>atThreshold(entrances[329],e.age,()=>{
        figure(q.x,q.y,55,q.dir,t,73,{walk:q.walk,shadow:smooth(.35,1.5,e.age),coat:'#25614e',carry:'parcel'})
      })})
    }
  }
  function group(i){groups[i].sort((a,b)=>a.y-b.y).forEach(v=>v.draw())}
  group(0)
  // Parked cars sit between the far sidewalk and live traffic. Sort by
  // lane depth so a car can leave its spot without cutting through a walker.
  const cars=f.active.filter(e=>e.kind==='car'||e.kind==='curb')
  cars.sort((a,b)=>(a.lane-b.lane)*100+(b.curbOffset||0)-(a.curbOffset||0))
  for(const car of cars)streetCar(car,dark,.3+.7*f.rain)
  group(1)
  restorePlate(img,[626,941,1087,714,1113,709,1124,669,1145,706,1662,941])
  if(f.cal.green>0)foliage(img,f)
  bareBranches(img,1-f.cal.green)
  c.save();c.globalAlpha=f.cal.leaves
  if(f.cal.leaves)for(let i=0;i<19;i++){
    const a=((t*31+i*77)%1950+1950)%1950-150,x=a+Math.sin(t+i)*6,y=833-a*.102+24*sin(i*132)+sin(t*3+i)*6
    if(x>795&&x<1400)continue
    oval(x,y,2+noise(i)*2,1.4,'#d88134bb',i+t*2.5)
  }
  done()
  if(dark>0){
    c.save()
    for(const x of [287,338,442,544,641,785,851,995,1159,1291,1462,1573]){
      c.globalAlpha=smooth(0,.2,dark)*shopSpill(f,x)
      light(x,579-.076*x,78,'#ffac4440')
    }
    done()
  }
}
