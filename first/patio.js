'use strict'
// Coordinates belong to the four paintings of the same corner. The calendar
// and table reservations come from world.js, never from the frame counter.
const bistroTables=[[1032,530,1009,465],[1099,523,1094,459],[1162,518,1176,454]]
const bistroWindows=[[991,514],[1043,510],[1173,500]]
function streetNight(f){
  const {sunrise,sunset}=f.cal
  return 1-smooth(sunrise-.82,sunrise+.6,f.hour)+smooth(sunset-.72,sunset+1.24,f.hour)
}
function diner(x,y,dir,s,t,inside){
  // Bent knees, near forearm on the table and the occasional sip.
  const cloth=coats[s%coats.length],hair=['#322127','#563230','#c09c65','#433038'][s%4]
  const skin=['#c99370','#e0a17c','#956045','#774431','#d9a488'][s%5]
  const tilt=sin(t*.72+s)*.65,sip=smooth(.76,.99,sin(.37*t+s))
  layer(x,y,inside?.83:1,dir)
  line('#262130',4,-3,-2,8,0,12,19)
  line('#4a3839',3,0,-2,8,1,10,19)
  line('#251e25',3,9,19,14,19)
  c.translate(tilt,0)
  poly(gloss(-7,-17,6,0,cloth,cloth,'#241e2c'),-6,-13,0,-17,5,-13,6,2,-6,2)
  oval(0,-20+tilt,4.5,5.4,hair)
  oval(1.9,-19.5+tilt,3.6,4.2,skin)
  if(s%3===1)oval(-4.4,-19,2.9,3.1,hair)
  line(hair,2,-3,-21+tilt,0,-24+tilt,4,-23+tilt)
  line('#f7cf9bac',.76,4,-23+tilt,5,-21+tilt)
  const hand=13-sip*6,height=-7-sip*10
  line('#392430',5,-3,-12,1,-3,hand,height)
  line(cloth,3.8,-3,-12,1,-3,hand,height)
  line('#ffd9a452',.85,-4,-12,0,-2,hand,height+.5)
  oval(hand,height,1.9,1.5,skin)
  if(s%3!==1){
    box(hand-1,height-4,3.8,4,'#e5cfad')
    oval(hand+.9,height-4,2,.83,'#735041')
  }
  done()
}
function parasol(x,y,t,i,opening){
  // A faceted sewn parasol with a shallow scalloped valance.
  layer(x,y,1,1)
  c.rotate(-.027+.006*sin(t*.66+i))
  // Fold the ribs toward the shaft. Each panel keeps its own seam.
  const reach=.23+.77*opening
  c.scale(reach,1+1.12*(1-opening))
  oval(0,21,41,10,'#392027ae')
  const edge=[[-43,17],[-32,12],[-3,10],[28,12],[43,17],[34,23],[6,26],[-26,24],[-43,17]]
  const tones=['#8a2c27','#b44134','#87342e','#782429','#93332f','#a13630','#c65038','#d95838']
  for(let j=0;j<8;j++){
    const [x1,y1]=edge[j],[x2,y2]=edge[j+1]
    poly(gloss(0,-3,3,y1,'#e78156',tones[j],tones[j]),0,-3,x1,y1,x2,y2)
    line('#ffd19e69',.8,0,-3,x1,y1)
    if(j>=4){
      c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x2,y2+3)
      c.quadraticCurveTo((x1+x2)/2,y1+9,x1,y1+3);c.closePath()
      c.fillStyle=j%2?'#762132':'#9f332b';c.fill()
      line('#f6c080d4',1,x1,y1,x2,y2)
    }
  }
  oval(0,-3.5,2,2.3,'#d59b52')
  oval(-.7,-4,1,.9,'#f9d690')
  done()
}
function restaurant(f,bare){
  const {cal,sec:t,hour:h}=f
  const opened=i=>f.openings[i]
  const meals=f.active.filter(e=>e.kind==='meal')
  // The swept winter terrace gives us clean window glass behind the folded
  // canvas. Reveal only the sliver under each open parasol.
  if(f.terrace){
    for(const [i,[tx,ty,x,y]] of bistroTables.entries()){
      const spread=opened(i)
      if(!spread)continue
      c.save()
      c.globalAlpha*=smooth(0,.14,spread)
      restorePlate(bare,[x-4,y-5,x+5,y-5,x+16,y+64,x-15,y+64])
      oval(tx,ty+25,36,8,'#35232d51')
      line('#442727',3.2,x,y,x,ty+24)
      line('#cb9861',.85,x-1,y,x-1,ty+21);done()
    }
  }
  for(const e of meals){
    const sit=opened(e.table)
    const outside=sit>.55
    const [x,y]=outside?bistroTables[e.table]:bistroWindows[e.table]
    c.save()
    c.globalAlpha*=clamp(min(e.age,e.length-e.age)/3)*(outside?smooth(.55,.94,sit):1-smooth(.05,.5,sit))
    if(!outside){
      crop(x-23,y-40,45,42)
      c.globalAlpha*=.71
    }
    diner(x-17,y+6,1,e.style,t,!outside)
    if(e.pair)diner(x+17,y+4,-1,e.style+26,t+.61,!outside)
    oval(x,y+2,15,5,'#492e27')
    oval(x,y,15,4.4,gloss(x-14,y,x+14,y,'#937054','#e9c390','#97633f'))
    if(e.age>e.course&&e.u<.9){
      for(const d of e.pair?[-7,7]:[-7]){
        oval(x+d,y,4,1.7,'#f4e0bb');oval(x+d,y,2.6,1,'#99532a')
      }
    }
    if(h>16.7){box(x-1.5,y-5,3,5,'#c98e52');light(x,y-6,9,'#ffb842a9');oval(x,y-6,1,1.5,'#fff0ba')}
    if(!outside){
      box(x-23,y-40,46,44,'#fdb04c32')
      line('#563120bc',2,x+7,y-40,x+7,y+2)
    }
    done()
  }
  // The host comes out through the narrow door between the two dining rooms.
  // Each canopy rises under their hand. In December they check the lights.
  for(const e of f.active){
    if(e.kind!=='setup'&&e.kind!=='switch')continue
    const a=e.age,setting=e.kind==='setup'
    const order=f.reverse?[2,1,0]:[0,1,2]
    const spot=(k,at)=>{
      const i=order[k],[,y,x]=bistroTables[i]
      return [at,x+(f.reverse?10:-10),y+29]
    }
    const door=entrances[1000],threshold=[door.x,door.y-6]
    const route=setting?[[0,...threshold],[1.6,1128,552],spot(0,6),spot(0,11),spot(1,14),
      spot(1,18),spot(2,21),spot(2,25),[32.7,1128,552],[35,...threshold]]:
      [[0,...threshold],[3,1078,543],[7,1009,554],[9,1009,554],[13,1067,567],[18,1067,567],[23,1116,545],[26,...threshold]]
    const q=along(route,a)
    const reach=setting?max(...[7,14,21].map(k=>smooth(k-.36,k+.4,a)*(1-smooth(k+3,k+4,a)))):smooth(7,8,a)*(1-smooth(9,10,a))
    const seconds=min(a,e.length-a)
    c.save();c.globalAlpha*=setting?f.dry*cal.patio:cal.festive
    atThreshold(door,seconds,()=>figure(q.x,q.y,50,q.walk?q.dir:setting&&f.reverse?-1:1,t,e.style,
      {walk:q.walk,shadow:smooth(.4,1.4,seconds),job:'host',coat:'#383e3c',reach,back:q.back||!setting&&a>13&&a<18}))
    done()
  }
  if(f.terrace)bistroTables.forEach(([tx,ty,x,y],i)=>{
    const amount=opened(i)
    if(amount>0){
      c.save();c.globalAlpha*=smooth(0,.14,amount)
      parasol(x,y,t,i,amount);done()
    }
  })
  if(cal.pumpkins){
    for(const [x,y,z] of [[925,551,.82],[940,549,1],[950,548,.55],[1202,526,.9],[1230,523,.66],[413,600,.8],[430,598,.56]]){
      layer(x,y,z);c.globalAlpha*=smooth(0,.88,cal.pumpkins-noise(x)*.12)
      oval(0,0,13,3,'#30172582')
      for(let k=-2;k<=2;k++)oval(k*3,-7,4.9,7.4-abs(k)*.6,['#91451e','#d56b24','#e9892d','#c96922','#91431b'][k+2])
      line('#514726',2,0,-14,-1,-17,1,-18)
      if(cal.lanterns){
        c.globalAlpha*=cal.lanterns
        const lit=h>cal.lightAt&&h<23?'#ffdf83':'#593421'
        for(const dx of [-4,4])poly(lit,dx-1.8,-8,dx,-11,dx+1.8,-8)
        line(lit,1.4,-4,-5,-1,-3.5,2,-4,5,-6)
      }
      done()
    }
  }
}
// A strand follows the sag of a real cord. The geometry and slight bulb-to-bulb
// colour changes stay put for an entire winter, even across New Year's Eve.
function lightsFor(cal){
  const id=[!!cal.festive,cal.accent,!!cal.patio].join('/')
  if(lightsFor.id===id)return lightsFor.set
  const bulbs=[],pine=[],bows=[],wreaths=[]
  function strand(x,y,u,v,sag,count,green,size){
    const pt=t=>[mix(x,u,t),mix(y,v,t)+4*t*(1-t)*sag]
    for(let i=0;i<=count;i++){
      const [a,b]=pt(i/count)
      bulbs.push([a,b+size*1.3,size,noise(a+cal.accent*97)])
    }
    if(green)for(let i=0;i<Math.abs(u-x)*1.1;i++){
      const [a,b]=pt(i/(Math.abs(u-x)*1.1))
      pine.push([a,b,noise(i+x)*2-1])
    }
  }
  if(cal.festive){
    // The bistro hangs the deepest swags. The shop next door just outlines
    // its lintel and hangs a wreath above the entrance.
    for(const [a,b,y,z] of [[933,1007,429,425],[1007,1081,425,421],[1081,1150,421,417],[1150,1221,417,413]]){
      strand(a,y,b,z,12,10,true,1.47)
      bows.push([a,y])
    }
    bows.push([1221,413])
    strand(249,472,642,453,3,38,true,1.1)
    strand(105,412,248,472,3,18,false,1)
    wreaths.push([330,492,15],[1045,461,13],[1174,451,13],[278,562,11])
    if(cal.accent>.42)wreaths.push([553,483,13])
    for(const [x,y,r] of wreaths){
      for(let i=0;i<80;i++)pine.push([x+cos(i*TAU/80)*r,y+sin(i*TAU/80)*r,noise(i*3+x)*2-1])
      for(let i=0;i<12;i++)bulbs.push([x+cos(i*TAU/12)*r,y+sin(i*TAU/12)*r,1.15,noise(x+i)])
      bows.push([x,y+r-2])
    }
  } else if(cal.patio){
    strand(934,430,1082,420,16,9,false,1.95)
    strand(1082,420,1222,412,15,9,false,1.95)
  }
  lightsFor.id=id
  return lightsFor.set={bulbs,pine,bows}
}
function installed(cal,x){
  if(!cal.festive)return cal.patio
  const lag=x<650?.4:x<1080?0:.2
  return smooth(lag,lag+.6,cal.festive)
}
function bistroDecor(f){
  const {cal}=f
  if(!cal.festive&&!cal.patio)return
  c.save()
  const {bulbs,pine,bows}=lightsFor(cal)
  for(const [x,y,d] of pine){
    c.globalAlpha=installed(cal,x)
    oval(x,y,3.9,5+d,'#122723')
    line(d<-.28?'#234237':d>.48?'#597052':'#355844',1.65,x-2.7,y+d*5,x+2,y-d*4)
    if(d>.77)oval(x+2,y-3,1.3,1.5,'#c89c49')
    if(d<-.86)oval(x-1,y,1.7,1.6,'#b53329')
  }
  let prev
  for(const p of bulbs){
    const [x,y,s]=p
    c.globalAlpha=installed(cal,x)
    if(prev&&s===prev[2]&&abs(x-prev[0])<19&&abs(y-prev[1])<9)
      line('#312c2399',.85,prev[0],prev[1]-s*1.8,x,y-s*1.8)
    oval(x,y,s*.89,s,'#d9b783')
    prev=p
  }
  for(const [x,y] of bows){
    c.globalAlpha=installed(cal,x)
    poly('#93251f',x,y,x-5,y+10,x-1,y+8,x+1,y+3,x+4,y+10,x+6,y+9,x+2,y)
    poly('#a32225',x-7,y-4,x+6,y+4,x+7,y-4,x-7,y+4)
    oval(x,y,2.4,2.1,'#ce4833')
  }
  if(cal.festive){
    for(const [x,y,h] of [[951,545,75],[1212,524,59]]){
      c.globalAlpha=installed(cal,x)
      oval(x,y,20,4,'#39202a65')
      poly('#633227',x-12,y-18,x+12,y-18,x+9,y,x-9,y)
      for(let i=0;i<10;i++){
        const a=i/10,w=19*(1-a*.88),v=y-14-a*h*.8
        poly(i%2?'#193d34':'#274b3c',x-w,v,x,v-17,x+w,v,x+4,v-3,x,v+2,x-6,v-2)
        for(let k=-4;k<=4;k++)line(k%2?'#345b46':'#527255',1.6,x,v-12,x+k*w/4,v-2+noise(i+k)*4)
      }
    }
  }
  done()
}
function bistroGlow(f){
  const {cal,hour:h,sec:t}=f
  const at=f.study?cal.sunset-.35:cal.lightAt
  const end=cal.festive?23.67:f.study?22:cal.close
  const elapsed=(h-at)*3600
  const switchOn=lag=>f.study?smooth(-.35,.35,h-at):smooth(lag,lag+2.8,elapsed)
  const power=switchOn(0)*(1-smooth(end,end+.15,h))
  if(power===0)return
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=power
  const bulb=(x,y,s,n)=>{
    c.globalAlpha=power*installed(cal,x)*switchOn(x<650?10:x<1080?0:4)
    const softness=.95+.05*sin(t*.77+n*42)
    glow(x,y,s*6.8*softness,n<.22?'#ff9726aa':'#ffbd529c')
    oval(x,y,s*1.02,s*1.17,n>.3?'#ffe09b':'#ffac5e')
    oval(x,y-.15,s*.65,s*.73,'#fff8d4')
  }
  if(cal.festive||cal.patio){
    for(const b of lightsFor(cal).bulbs)bulb(...b)
    c.globalAlpha=power*(cal.patio||cal.festive)
    for(let i=0;i<33;i++){
      const x=948+noise(i+38)*276
      const y=568-(x-948)*.076+sin(t*.6+i)*1.5
      oval(x,y,1.6,3.2+noise(i)*6,'#ff9e4526',.08)
      if(cal.festive)oval(x,y+39,1.2,noise(i+3)*12,'#ff942726',.05)
    }
  }
  if(cal.festive){
    for(const [x,y,H] of [[951,545,75],[1212,524,59]]){
      c.globalAlpha=power*installed(cal,x)*switchOn(6)
      glow(x,y-H*.52,41,'#ffa24050')
      for(let i=0;i<22;i++){
        const v=i/23
        bulb(x+cos(v*22)*(15-v*12),y-17-v*H*.76+sin(v*22)*2,1.37,noise(i+x))
      }
      bulb(x,y-H,2.25,.6)
    }
  }
  if(cal.lanterns)for(const [x,y] of [[965,539],[1202,520],[413,595]]){
    c.globalAlpha=cal.lanterns*power
    glow(x,y,21+sin(t*3.7+x)*1.6,'#fe781956')
    oval(x,y,3,1.3,'#ffb03596')
  }
  done()
}

// Paint the near tree crowns in front of passing cars and walkers.
function foliage(img,f){
  const spring=f.cal.spring
  const buds=[[43,808,146,134],[492,779,132,71],[794,759,89,60],[876,746,96,63],[1340,724,105,74],[1588,692,115,79]]
  const summer=
    [[37,815,165,141],[486,784,132,80],[798,762,79,59],[872,733,107,63],[1341,713,110,72],[1585,687,116,79]]
  c.save()
  c.beginPath()
  const crowns=summer.map((a,i)=>a.map((x,k)=>mix(x,buds[i][k],spring)))
  c.globalAlpha*=smooth(.08,.9,f.cal.green)
  for(const [index,[x,y,rx,ry]] of crowns.entries()) {
    for(let j=0;j<64;j++){
      const a=j*TAU/64,r=.85+.125*noise(j+index*64)
      const u=x+r*rx*cos(a),v=y+r*ry*sin(a)
      if(j===0)c.moveTo(u,v)
      else c.lineTo(u,v)
    }
    c.closePath()
  }
  c.clip()
  c.drawImage(img,0,0,W,H)
  done()
  if(f.cal.petals&&f.weather==='clear'){
    for(let i=0;i<30;i++){
      const [x,y]=crowns[1+i%5]
      const a=(f.sec*.085+noise(i+73))%1
      c.save();c.globalAlpha=f.cal.petals*.77*sin(a*Math.PI)
      oval(x+95*(noise(i)-.5)+68*a+9*sin(11*a+i),y-32+131*a,2.8,1.45,'#fce8d6',a*12+i)
      done()
    }
  }
}
