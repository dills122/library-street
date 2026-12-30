'use strict'
// A pair of daily walks. The dog gets to the pigeons before the walker
// reaches the bench. It stops and sniffs, then rejoins the same route.
function dogWalk(groups,e,f){
  const direction=e.evening?-1:1,t=e.age
  const from=e.evening?1748:-76,turn=e.evening?365:240
  const rate=1824/66,stop=(turn-from)/(direction*rate)
  const walked=t-clamp(t-stop,0,e.pause)
  const x=from+direction*rate*walked,y=880-.104*x,z=61*(1.075-x*.00009)
  const sniff=smooth(stop-1,stop+.7,t)*(1-smooth(stop+e.pause-1,stop+e.pause+.5,t))
  const lead=40+sin(t*2.1)*3+7*sniff
  const dx=x+direction*lead,dy=882-.104*dx
  const phase=walked*9,step=1-sniff
  groups[1].push({y,draw(){
    figure(x,y,z,direction,t,e.style,{walk:step,job:'walk',coat:'#ab5633',summer:f.cal.warm>.5,rain:f.rain>.65})
    const collY=dy-15+sniff*5
    c.beginPath();c.moveTo(x+direction*z*.19,y-z*.58)
    c.quadraticCurveTo(x+direction*24,dy-6,dx+direction*7,collY)
    c.strokeStyle='#402d24';c.lineWidth=1.2;c.stroke()
    layer(dx,dy,z/62,direction)
    const fur=e.gold?'#c98b4c':'#423035',sun=e.gold?'#ffce85':'#825a45'
    oval(0,1,18,3,'#23151e66')
    for(const foot of [-1,1]){
      for(const end of [-1,1]){
        const stride=step*foot*end,heel=8*end+stride*5*cos(phase)
        const knee=-6-1.7*max(0,stride*sin(phase))
        line(foot<0?'#473039':fur,2.6,7*end,-11,7*end+stride*cos(phase)*2,knee,heel,-1-3*max(0,stride*sin(phase)),heel+1.7,-1-3*max(0,stride*sin(phase)))
      }
    }
    c.translate(0,-abs(sin(phase))*.9*step)
    line(fur,3.7,-8,-12,-14,-15,-17+sin(t*5)*2,-20+sin(t*6)*3)
    oval(-1,-12,11.8,5.4,gloss(0,-17,0,-6,sun,fur,'#57372c'))
    line('#f9db9caa',1.2,-9,-15,-3,-17,4,-16)
    c.translate(6,-12);c.rotate(sniff*.94)
    line(fur,7,0,1,5,-6)
    oval(6,-6,5.1,4.5,fur);oval(10,-5,4.3,2.5,sun)
    oval(3,-4,2.2,4,'#674233');oval(13.6,-5.5,1.25,1,'#241d26')
    oval(8,-7.4,.8,.8,'#221b22');line('#97362c',2,-1,-5,4,-1)
    done()
  }})
  if(e.evening)return
  for(let i=0;i<e.flock;i++){
    const u=t-stop+2.25-.15*i
    if(u>=7)continue
    const fly=max(0,u),rise=fly*min(1,fly*2)
    const px=318+noise(i+17)*52-fly*(69+8*i)+sin(t*2+i)*2
    const py=850+noise(i+95)*14-rise*(46+9*i)+6*sin(fly*2+i)*min(fly,1)
    groups[1].push({y:py,draw(){
      c.save();c.globalAlpha=smooth(0,2,t)
      bird(px,py,.83,f.time+i*.621,u>0)
      done()
    }})
  }
}
function watchPose(e){
  const q=along([[0,-32,408],[15,241,620],[19,328,623],[27,328,623],[29,352,599],[35,352,599],
    [36,352,623],[64,1100,540],[69,1100,540],[72,1130,538],[95,1720,484]],e.age)
  const {x,y,dir}=q,t=e.age
  const step=.7*sin(t*5.4)
  const reach=31+8*sin(t*1.7)+step
  return {...q,hand:x+dir*10,lamp:y-31+.48*step,foot:x+dir*reach,
    ground:y+reach*(.58-.65*smooth(12,15,t))+2*sin(t*.86)}
}
function nightWatch(groups,e){
  const {x,y,dir,walk,back,hand,lamp,foot,ground}=watchPose(e)
  groups[0].push({y,draw(){
    poly(gloss(hand,lamp,foot,ground,'#ffefc87a','#ffdf9f18'),hand,lamp,foot-14,ground+1,foot+14,ground-2)
    light(foot,ground,18,'#ffe3a56e')
    figure(x,y,53,dir,e.age,e.style,{job:'watch',coat:'#384860',walk,back})
    line('#e6bd7c',1.3,x-5,y-30,x+6,y-31)
    light(hand,lamp,7,'#ffe8a6c5');oval(hand,lamp,1.7,1.2,'#fff0bb')
  }})
}
// Let just the lens and a soft, foreshortened patch of pavement catch
// light above the blue night wash. The moving figure stays in the shade.
function watchReflection(e,night){
  const {hand,lamp,foot,ground}=watchPose(e)
  c.save();c.globalAlpha=night
  glow(hand,lamp,8,'#ffe2a98a')
  oval(hand,lamp,1.45,1.1,'#fff4d9ba')
  c.translate(foot,ground);c.rotate(-.10);c.scale(1,.34)
  glow(0,0,23,'#ffe0a44c');glow(0,0,12,'#fff0c657')
  done()
}
function shopCat(e){
  const t=e.age
  const settle=smooth(2,2.56,t)*(1-smooth(e.length-2.6,e.length-2,t))
  const turn=sin(t*.6)+.36*sin(t*1.7)
  const nap=smooth(.15,.75,sin(t*.067-.9))
  const warm=smooth(0,2,t)*(1-smooth(e.length-2,e.length,t))
  c.save();crop(419,528,47,48)
  c.globalAlpha=.88*warm;light(444,551,34,'#ffb142ad')
  layer(442,572+23*(1-settle)-4*sin(settle*Math.PI),.89,e.look)
  const fur='#211c25'
  c.lineWidth=2.7;c.strokeStyle=fur;c.beginPath();c.moveTo(-4,-2)
  c.bezierCurveTo(-12,0,-18,0,-17+sin(t*1.7)*2,-4+3*sin(.93*t))
  c.stroke()
  oval(-3,-5,7.7,5.4,fur)
  oval(1,-8,5.4,8-nap*3,fur,.11)
  oval(5,-1.6,3.2,1.5,fur)
  c.translate(3+turn, -15+nap*7+sin(t*1.9)*.34)
  c.rotate(.15*turn)
  oval(0,0,5.4,4.7,fur)
  poly(fur,-4.4,-.8,-5,-7.2,-.2,-3,1.3,-3.5,5,-7.5,4.5,-1)
  line('#efbf7aab',.72,-4.8,-6.4,-2,-3,1,-3.6,4.8,-7)
  if(nap<.4&&sin(t*1.03)<.96){
    for(const i of [-1,1])oval(i*1.85+.95*turn,-.3,.68,.58,'#f1c576')
  }
  done();done()
}
function officeClosing(e){
  const pane=libraryGlass[e.window]
  const {x,y,w,h}=pane,t=e.age
  const u=.18+.4*smooth(1,8,t)+.66*smooth(14,21,t)
  c.save();c.clip(pane.glass)
  c.globalAlpha=smooth(0,3,t)*(1-smooth(17,21,t))
  const px=x+w*u,py=y+h*.78
  oval(px,py+2,5,12,'#392730')
  oval(px+1,py-12+sin(t)*.6,3.8,4.5,'#2b2130')
  line('#594034',3.4,px,py-5,px+7,py-2-8*sin(smooth(8,14,t)*Math.PI))
  done()
}
// Surface lighting for an unattended view. The plumes are driven by time
// alone. Their particle spacing stays the same after seeking or sleeping.
function rooftopAir(f){
  const cold=clamp(.13+f.cal.snow*.72+(1-f.cal.green)*.22-f.cal.warm*.15)
  if(cold<=0)return
  const t=f.time
  c.save()
  for(const [x,y,j] of [[578,60,1],[947,76,2],[142,61,3]]){
    for(let i=0;i<11;i++){
      const u=((t*.128+i/11+noise(j))%1+1)%1
      const drift=18*sin(t*.054+j*.18)+26
      const px=x+drift*u+u*5*sin(t*.9+u*4)
      c.globalAlpha=cold*(1-u)*smooth(0,.15,u)*.19
      glow(px,facadeY(x,y)-61*u,6+u*20,'#cfdbed')
    }
  }
  done()
}
// Shop windows are painted into the backdrop. Cool the glass behind the
// people, planters and garlands, leaving the cat's small reading lamp on.
const shopGlass=[
  ['corner',.31,'M110 418L242 475V576L110 492Z M279 475L624 462V497L279 513Z M279 531L378 526V593L279 599Z M510 515L624 509V563L510 574Z'],
  ['corner',.12,'M400 520L488 517V577L400 584Z'],
  ['brick',.36,'M661 468L705 465V553L661 559Z M720 463L783 459V546L720 553Z M799 458L913 451V534L799 544Z'],
  ['bistro',.28,'M944 451L1067 443V511L944 524Z M1090 441L1125 439V519L1090 523Z M1137 438L1209 433V498L1137 506Z'],
  ['west',.34,'M1244 411L1424 394V479L1244 496Z'],
  ['east',.34,'M1455 391L1616 376V456L1455 472Z']
].map(([shop,shade,glass])=>({shop,shade,glass:new Path2D(glass)}))
function closedShops(f,night){
  if(!night)return
  c.save();c.fillStyle='#0d1b30'
  for(const {shop,shade,glass} of shopGlass){
    const dim=1-f.shops[shop]
    if(!dim)continue
    c.globalAlpha=night*shade*dim
    c.fill(glass)
  }
  // The original paint also carries the two bright lampshades and streaks
  // of reflected light. Keep some of that color in the wet stone.
  c.globalAlpha=night*(1-f.shops.brick)
  if(c.globalAlpha>0){
    glow(751,492,19,'#131d32a6')
    glow(848,502,20,'#131d32a6')
  }
  for(const x of [332,567,743,847,1046,1137,1328,1387,1524]){
    const dim=1-shopSpill(f,x)
    if(!dim)continue
    c.save();c.globalAlpha=night*dim
    c.translate(x,657-.091*x);c.scale(1,2.3)
    glow(0,0,43,'#101b3057')
    done()
  }
  done()
}
// Share the glass schedule across the warm haze, lintels and reflected light.
function shopSpill(f,x){
  const name=x<650?'corner':x<928?'brick':x<1230?'bistro':x<1435?'west':'east'
  const residual=x>=419&&x<466 ? .65 : x===1391 ? .46 : .26
  return mix(residual,1,f.shops[name])
}
function streetAtmosphere(f,night){
  const {hour:h,time:t,cal}=f
  if(night>.02){
    c.save();c.globalCompositeOperation='screen'
    // Keep the light pools separate from the seasonal decorations.
    for(const [x,y] of [[280,566],[446,546],[671,540],[889,516],[1132,490],[1391,465],[1544,462]]){
      const on=x===280?1:shopSpill(f,x)
      c.globalAlpha=night*on
      glow(x,y,87,'#ffb15449')
      glow(x,y+24,56,'#ffc16732')
      for(let j=0;j<15;j++){
        const n=noise(x+j),v=noise(3*x+j)
        oval(x+17*n-9,y+62+109*v,2+n*7,.8+n,'#ffbd6437',-.1)
      }
    }
    for(const e of f.active)if(e.kind==='round')watchReflection(e,night)
    for(const [i,x] of [1245,1468,1621].entries()){
      for(let row=0;row<6;row++){
        const y=facadeY(x,32+63.4*row-(x-1230)*.027)
        c.globalAlpha=night*(.22+.12*sin(i+row+t*.028))
        glow(x,y,26,'#ffbc6972')
      }
    }
    done()
  }
  const dawn=smooth(cal.sunrise-1,cal.sunrise,h)*(1-smooth(cal.sunrise,cal.sunrise+2,h))
  const dusk=smooth(cal.sunset-1.9,cal.sunset-.47,h)*(1-smooth(cal.sunset-.47,cal.sunset+.75,h))
  const mist=(1-.7*f.rain)*(.16*dawn+.115*dusk)
  if(mist>.001){
    c.save();c.globalAlpha=mist
    box(0,0,W,H,gloss(dawn?0:W,0,dawn?W:0,H*.8,'#ffcd85','#e7975126','#ae576200'))
    done()
  }
}
