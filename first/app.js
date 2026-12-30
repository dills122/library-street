'use strict'
const $=id=>document.getElementById(id)
const sceneCanvas=$('view'),daySec=86400,minDay=-300,maxDay=11999,yearLength=72
let sheet=sceneCanvas,finish
c=sceneCanvas.getContext('2d',{alpha:false})
c.lineJoin=c.lineCap='round'
const source={fleet:'assets/fleet.webp',empty:'assets/empty.webp',library:'assets/library.webp',winter:'assets/winter.webp',thaw:'assets/thaw.webp',
  spring:'assets/spring.webp',summer:'assets/summer.webp',maples:'assets/maples.webp'}
const pictures=Object.fromEntries(Object.entries(source).map(([key,url])=>{
  const img=new Image();img.src=url;return [key,img]
}))
const backdrop=landscape(pictures)
const qs=new URLSearchParams(location.hash.slice(1))
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function saved(name){try{return localStorage.getItem('libraryStreet.'+name)}catch{return null}}
let key=(qs.get('seed')||saved('seed')||'1274').slice(0,60).trim()||'1274'
const stylePick=$('paint')
stylePick.value=paintStyle(qs.get('style'),saved('style'))
stylePick.onchange=()=>{
  const style=stylePick.value
  try{localStorage.setItem('libraryStreet.style',style)}catch{}
  const link=new URLSearchParams(location.hash.slice(1))
  if(link.has('style')||link.has('at')||link.has('year')){
    link.set('style',style)
    try{history.replaceState(null,'','#'+link)}catch{}
  }
  dirty=true
  showControls()
}
let world=streets(OrdinaryHours,key)
const bound=t=>clamp(t,minDay*daySec,(maxDay+1)*daySec-.01)
const hasMoment=qs.has('at')&&Number.isFinite(+qs.get('at'))
let time=hasMoment?bound(+qs.get('at')):39*daySec+62752
let paused=qs.has('still')||reduced(),follow=!hasMoment&&!qs.has('still')&&!qs.has('year'),weather=qs.get('weather')||'auto'
let last=performance.now(),then=-1,frame,dirty=true,tour=null
if(!['rain','clear','snow','auto'].includes(weather))weather='auto'
const timeFmt=sec=>[Math.floor(sec/3600),Math.floor(sec/60)%60].map(n=>String(n).padStart(2,'0')).join(':')
const dateFmt=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const dayISO=d=>new Date(DETROIT_ZERO+d*DAY_MS).toISOString().slice(0,10)
const showDate=d=>dateFmt.format(new Date(DETROIT_ZERO+d*DAY_MS))
const tz=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Detroit',year:'numeric',month:'numeric',day:'numeric',hourCycle:'h23',hour:'numeric',minute:'numeric',second:'numeric'})
function here(){
  const now=new Date(),p=Object.fromEntries(tz.formatToParts(now).map(v=>[v.type,+v.value]))
  return (Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second,now.getMilliseconds())-DETROIT_ZERO)/1000
}
if(follow)time=bound(here())
const panels=[$('book'),$('calendar'),$('daybook')]
const inPanel=()=>panels.some(d=>d.open)
let idleTimer,pinned=false
const stage=$('stage')
const chromeFocus=()=>document.activeElement?.matches('button:focus-visible,input:focus-visible,select:focus-visible')
function showControls(){
  if(pinned)return
  document.body.classList.remove('quiet')
  clearTimeout(idleTimer)
  if(!inPanel())idleTimer=setTimeout(()=>{
    if(inPanel()||chromeFocus()||!$('mixer').hidden||document.querySelector('button:active,input:active'))return
    hide(true,false)
  },3400)
}
for(const dialog of panels)dialog.addEventListener('close',()=>{
  last=performance.now()
  showControls()
})
document.addEventListener('visibilitychange',()=>{
  last=performance.now()
  if(!document.hidden){
    if(follow&&!paused)time=bound(here())
    dirty=true
  }
})
window.addEventListener('pageshow',()=>{last=performance.now();dirty=true})
function message(s){
  $('phases').textContent=s
  $('phases').classList.add('on')
  clearTimeout(message.timer);message.timer=setTimeout(()=>$('phases').classList.remove('on'),3300)
}
const tourName='Library Street Through the Seasons'
function ui(){
  if(!tour&&document.body.classList.contains('study'))$('phases').classList.remove('on')
  document.body.classList.toggle('study',!!tour)
  $('place').textContent=tour?'Through the Seasons':'Detroit, MI'
  $('cue').textContent=tour?'Stay here':'Daybook'
  $('moment').title=tour?'Visit this date at normal speed':'Daybook (D)'
  $('now').textContent=follow&&!paused?'Live':'Now'
  $('now').setAttribute('aria-pressed',String(follow&&!paused))
  $('toggle').setAttribute('aria-label',paused?'Play':'Pause')
  $('watch').setAttribute('aria-pressed',String(!!tour))
  $('watch').querySelector('span').textContent=tour?'Exit tour':'Through the Seasons'
  $('watch').setAttribute('aria-label',tour?'Exit tour':tourName)
  $('watch').title=tour?'Exit tour and return to the previous view':tourName+' · 72 seconds'
  $('scrub').max=tour?yearLength:86399
  $('scrub').step=tour?.01:1
  $('scrub').setAttribute('aria-label',tour?'Seasonal tour date':'Time of day')
  $('toggle').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><path d="'+(paused?'M6 3 21 12 6 21Z':'M5 4h5v16H5ZM14 4h5v16h-5Z')+'"/></svg>'
  $('toggle').setAttribute('aria-label',paused?'Play':'Pause')
  dirty=true;last=performance.now()
  showControls()
}
function clearLink(){
  if(location.hash){try{history.replaceState(null,'',location.href.split('#')[0])}catch{location.hash=''}}
}
function seek(t,run=false){
  tour=null;follow=false;time=bound(t)
  clearLink()
  if(run)paused=false
  ui()
}
function toggle(){
  if(tour&&tour.elapsed>=yearLength)tour.elapsed=0
  paused=!paused
  if(!paused)clearLink()
  ui()
}
function hide(on,lock=true){
  pinned=on&&lock
  clearTimeout(idleTimer)
  if(on){
    $('mixer').hidden=true
    $('soundMenu').setAttribute('aria-expanded','false')
    document.body.classList.add('quiet')
  }else showControls()
}
function reveal(){
  hide(false)
}
window.addEventListener('pointermove',e=>{
  if(e.pointerType!=='touch'&&!e.buttons)showControls()
})
document.addEventListener('focusin',e=>{
  if(!inPanel()&&e.target.matches(':focus-visible'))reveal()
})
document.addEventListener('pointerup',e=>{if(e.target!==stage)showControls()})
document.addEventListener('fullscreenchange',reveal)
$('fit').onclick=()=>{
  resetLens()
  const fitted=document.querySelector('main').classList.toggle('fit')
  $('fit').setAttribute('aria-pressed',String(fitted))
  $('fit').title=fitted?'Fill window (F)':'Show whole painting (F)'
}

// Panning and the listening direction share the exact visible crop.
let across=.17,down=.62,lensScale=1,grab
const fingers=new Map()
function cropSize(){
  const w=stage.clientWidth,h=stage.clientHeight
  const scale=Math.max(w/sheet.width,h/sheet.height)*lensScale
  return {w,h,dx:sheet.width*scale-w,dy:sheet.height*scale-h}
}
function listenView(follow){
  if(!follow)return {turn:0,zoom:0}
  const {w,h,dx,dy}=cropSize()
  const zoom=(lensScale-1)/.65
  return {turn:clamp((across-.5)*4*dx/(w+dx),-1,1),zoom,
    level:((down-.5)*dy/(h+dy)),
    viewport:{x:across*dx/(w+dx),y:down*dy/(h+dy),w:w/(w+dx),h:h/(h+dy)}}
}
function crop(){
  stage.style.setProperty('--across',across*100+'%')
  stage.style.setProperty('--down',down*100+'%')
  stage.style.setProperty('--lens',lensScale)
  $('resetLens').textContent=Math.round(lensScale*100)+'%'
  $('farLens').disabled=lensScale===1
  $('nearLens').disabled=lensScale>=1.65
}
function setLens(n,x=.5,y=.5){
  const old=cropSize()
  if(n>1&&$('fit').getAttribute('aria-pressed')==='true')$('fit').click()
  lensScale=clamp(n,1,1.65)
  const {w,h,dx,dy}=cropSize()
  if(dx>1)across=clamp(((x*w+old.dx*across)*(w+dx)/(old.dx+w)-x*w)/dx)
  if(dy>1)down=clamp(((y*h+old.dy*down)*(h+dy)/(old.dy+h)-y*h)/dy)
  crop()
}
function resetLens(){lensScale=1;across=.17;down=.62;crop()}
$('nearLens').onclick=()=>setLens(lensScale+.13)
$('farLens').onclick=()=>setLens(lensScale-.13)
$('resetLens').onclick=resetLens
stage.addEventListener('wheel',e=>{
  if(e.altKey||inPanel())return
  e.preventDefault()
  const r=stage.getBoundingClientRect()
  setLens(lensScale-clamp(e.deltaY*(e.deltaMode?.044:.0013),-.14,.14),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
},{passive:false})
function grip(){
  const [a,b]=[...fingers.values()]
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,d:0}
}
stage.onpointerdown=e=>{
  if(e.button!==0)return
  stage.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  grab={...grip(),drag:fingers.size>1}
}
stage.onpointermove=e=>{
  if(!grab||!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const g=grip(),x=grab.x-g.x,y=grab.y-g.y
  if(!grab.drag&&Math.hypot(x,y)<5)return
  if(g.d&&grab.d)setLens(lensScale*g.d/grab.d,g.x/stage.clientWidth,g.y/stage.clientHeight)
  grab={...g,drag:true}
  if($('fit').getAttribute('aria-pressed')==='true')return
  const {dx,dy}=cropSize()
  if(dx>1)across=clamp(across+x/dx)
  if(dy>1)down=clamp(down+y/dy)
  crop()
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
  if(!grab||!fingers.delete(e.pointerId))return
  if(!grab.drag&&e.type==='pointerup')hide(!document.body.classList.contains('quiet'))
  grab=fingers.size?{...grip(),drag:true}:null
}
crop()


audition($,(md,sec,sky,event)=>{
  if(event==='live'){$('now').click();return}
  const d=seasonDay(2027,md)
  let at=d*daySec+sec
  if(event==='curb'){
    // Resolve a real departure for this seed, including the doors and
    // ignition before it. A parked car spans the upcoming green.
    for(let i=0;i<72;i++){
      const probe=at+17*3600+i*50
      const car=world.at(probe,sky).active.find(e=>e.kind==='curb'&&e.move-e.age>=0&&e.move-e.age<50)
      if(car){at=probe+car.move-car.age-5.6;break}
    }
  }
  else if(event){
    const routine=world.program(d).find(e=>event==='birds'?e.kind==='walk'&&!e.data.evening:e.kind===event)
    if(routine)at=routine.at+(event==='birds'?3:0)
  }
  weather=sky;$('speed').value='1';seek(at,true);dirty=true
})
$('prev').onclick=()=>seek(time-daySec)
$('next').onclick=()=>seek(time+daySec)
$('toggle').onclick=toggle
$('speed').onchange=()=>seek(time,true)
$('now').onclick=()=>{
  pinned=false;reveal()
  tour=null;follow=true;weather='auto';time=bound(here());$('speed').value='1';paused=false;clearLink();ui()
}
$('scrub').oninput=e=>{
  if(tour){tour.elapsed=+e.target.value;dirty=true}
  else seek(Math.floor(time/daySec)*daySec+Number(e.target.value))
}
function yearOf(d){return Math.min(Number(dayISO(maxDay).slice(0,4))-1,Number(dayISO(d).slice(0,4)))}
// The accelerated study advances only the calendar. People are never
// replaced by hundreds of unrelated daily snapshots every second.
function studyAt(y,elapsed){
  const first=seasonDay(y,1215),next=seasonDay(y+1,1215)
  const civil=first+(next-first)*elapsed/yearLength
  return world.at(first*daySec+62752+elapsed,'auto',civil)
}
function beginYear(y,elapsed=0){
  tour={year:y,elapsed,previous:{time,paused,follow,weather}}
  paused=false;follow=false;ui()
}
function stopYear(){
  const old=tour.previous
  tour=null;time=old.time;paused=old.paused;follow=old.follow;weather=old.weather;ui()
}
$('watch').onclick=()=>{
  if(tour)stopYear()
  else{beginYear(yearOf(Math.floor(time/daySec)));message('Four seasons unfold over one 72-second evening.')}
}
$('moment').onclick=()=>{
  if(tour){$('speed').value='1';weather='auto';seek(frame.day*daySec+frame.sec,true);return}
  if(!frame)return
  const day=frame.day
  $('dayHeading').textContent='Detroit · '+showDate(day)
  $('entries').replaceChildren()
  const hints={round:'Follow the flashlight along the storefronts.',pickup:'Look for a green coat at the corner door.',
    sill:'Under the lamp just right of the door at 1274.',
    closing:'A figure crosses the last lit window at 1274.'}
  for(const event of world.program(day).filter(e=>e.title)){
    const item=document.createElement('button')
    const hint=hints[event.kind]||(event.data.evening?'The pair returns past the park.':'Watch the bench on the left.')
    item.innerHTML='<time></time><div><strong></strong><small></small></div><svg viewBox="0 0 12 16" aria-hidden="true"><path d="M3 2l6 6-6 6"/></svg>'
    item.querySelector('time').textContent=timeFmt(event.at-day*daySec)
    item.querySelector('strong').textContent=event.title
    item.querySelector('small').textContent=hint
    item.onclick=()=>{
      $('daybook').close()
      $('speed').value='1';weather='auto';seek(event.visit,true)
    }
    $('entries').append(item)
  }
  $('daybook').showModal()
}
$('leaveDay').onclick=()=>$('daybook').close()
$('moreDates').onclick=()=>{$('daybook').close();$('year').click()}
$('dayLive').onclick=()=>{$('daybook').close();$('now').click()}
if(!document.fullscreenEnabled)$('expand').hidden=true
$('expand').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
  }catch{message('Fullscreen is unavailable in this browser.')}
}
document.addEventListener('keydown',e=>{
  if(inPanel()||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select'))return
  if(e.key==='Escape'||e.key==='Tab')reveal()
  if(e.key==='='||e.key==='+')setLens(lensScale+.13)
  if(e.key==='-')setLens(lensScale-.13)
  if(e.key==='0')resetLens()
  if(e.key.toLowerCase()==='m'&&!e.repeat)$('speaker').click()
  if(e.key.toLowerCase()==='d'&&!tour){reveal();$('moment').click()}
  if(e.key.toLowerCase()==='n')$('now').click()
  if(e.key.toLowerCase()==='y'){reveal();$('year').click()}
  if(e.key.toLowerCase()==='f'&&!e.repeat){reveal();$('fit').click()}
  if(e.key.toLowerCase()==='h')hide(!document.body.classList.contains('quiet'))
  if(e.key===' '&&!e.target.matches('button')){e.preventDefault();reveal();toggle()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault()
    const dir=e.key==='ArrowRight'?1:-1
    if(tour){tour.elapsed=clamp(tour.elapsed+dir*.5,0,yearLength);dirty=true}
    else seek(time+dir*10)
  }
})
$('notes').onclick=()=>{
  if(!frame)return
  $('sceneTitle').textContent=tour?tourName:'Library Street'
  $('eyebrow').textContent='Detroit   /   '+showDate(frame.day)
  $('note').textContent='From an imagined perch on Hudson’s Tower, look past the copper roof to the white and green corner of 1274 Library. A courier steps out around 16:50. One upstairs window stays bright after the others go dark.'
  const k=frame.cal
  $('log').textContent=tour?'Watch the trees, terrace and storefronts change through four seasons while one evening unfolds on the street. Choose Stay here to visit the date shown.':'The last office light goes out at '+timeFmt(frame.rec.off)+'.'+(k.festive?' The first garland lights up around '+timeFmt(k.lightAt*3600)+'.':k.patio?' On fine days the terrace opens at '+timeFmt(k.kitchen*3600)+'.':k.lanterns?' Look for tiny pumpkins by the restaurant.':'')
  $('key').value=key;$('weather').value=weather;$('weather').disabled=!!tour
  $('book').showModal()
}
$('close').onclick=()=>$('book').close()
$('roll').onclick=()=>{$('key').value=['Elm','Gable','Violet','Brick','Rain','Teal','Maple'][Math.floor(Math.random()*7)]+' '+(100+Math.floor(Math.random()*900))}
function apply(){
  const next=$('key').value.trim()||'1274'
  if(next!==key){world=streets(OrdinaryHours,next);key=next;try{localStorage.setItem('libraryStreet.seed',key)}catch{}}
  weather=$('weather').value;dirty=true
}
$('apply').onclick=()=>{apply();$('book').close();clearLink()}
$('bookmark').onclick=()=>{
  apply();paused=true;follow=false
  const data=new URLSearchParams({at:time.toFixed(4),seed:key,weather,style:stylePick.value,still:'1'})
  if(tour){data.set('year',tour.year);data.set('elapsed',tour.elapsed.toFixed(5))}
  const url=new URL(location);url.hash=data.toString()
  try{history.replaceState(null,'',url)}catch{location.hash=data.toString()}
  $('book').close();ui()
  message('Paused here. Bookmark this page to return to this moment.')
}
const vignettes=[
  ['Blossom time',515,44882,'clear','spring'],
  ['Supper outside',824,66522,'clear','summer'],
  ['Golden maples',1010,63010,'clear','maples'],
  ['Christmas lights',1215,62752,'snow','winter']
]
$('when').min=dayISO(minDay)
$('when').max=dayISO(maxDay)
function findVisit(y,[title,md,sec,sky]){
  const date=seasonDay(y,md)
  let best=null,score=-1
  for(const offset of [0,1,-1,2,-2,3,-3]){
    const day=date+offset
    if(day<minDay||day>=maxDay)continue
    const at=day*daySec+sec,probe=world.at(at)
    const n=probe.active.filter(e=>e.kind==='meal').length
    const value=(probe.weather===sky?5:0)+n
    if(value>score){best=at;score=value}
    if(score===8)break
  }
  return best
}
function visit(at,preset,sky='auto'){
  if(preset){weather=sky;$('speed').value='1'}
  $('calendar').close()
  seek(at,preset&&!reduced())
  $('phases').classList.remove('on')
  clearLink()
}
$('year').onclick=()=>{
  if(!frame)return
  const day=frame.day,y=yearOf(day)
  $('when').value=dayISO(day)
  $('visits').replaceChildren()
  for(const v of vignettes){
    const at=findVisit(y,v)
    const button=document.createElement('button')
    const thumbnail=document.createElement('img')
    thumbnail.src=pictures[v[4]].src;thumbnail.alt=''
    const title=document.createElement('strong'),desc=document.createElement('span')
    title.textContent=v[0]
    desc.textContent=showDate(Math.floor(at/daySec))+' · '+timeFmt((at%daySec+daySec)%daySec)
    button.append(thumbnail,title,desc)
    button.onclick=()=>visit(at,true)
    $('visits').append(button)
  }
  $('switchOn').onclick=()=>{
    const d=seasonDay(y,1215)
    // Solve for the first circuit's switch time even as twilight drifts.
    let at=d*daySec+17*3600
    for(let i=0;i<4;i++)at=d*daySec+3600*world.calendar(at/daySec).lightAt
    visit(at-9,true,'snow')
  }
  $('setup').onclick=()=>{
    const d=seasonDay(y,824)
    visit(d*daySec+world.calendar(d).kitchen*3600-35,true,'clear')
  }
  $('calendar').showModal()
}
$('leaveCal').onclick=()=>$('calendar').close()
$('dayPick').onsubmit=e=>{
  e.preventDefault()
  const d=($('when').valueAsNumber-DETROIT_ZERO)/DAY_MS
  if(Number.isInteger(d)&&d>=minDay&&d<=maxDay)visit(d*daySec+frame.sec,false)
}
function weatherLayer(f){
  const {hour:h,time:t}=f,night=streetNight(f)
  if(h<10)box(0,0,W,H,'rgba(108,157,202,'+(.13*smooth(4,7,h)*(1-smooth(8,10,h)))+')')
  if(night>0){
    box(0,0,W,H,'rgba(6,16,40,'+night*(.65-.12*f.cal.snow)+')')
    c.save();c.globalAlpha=night;c.globalCompositeOperation='screen'
    for(const x of [319,451,553,756,853,1000,1145,1287,1404,1541]){
      c.globalAlpha=night*shopSpill(f,x)
      glow(x,556-x*.082,88,'#f295403d')
      oval(x,532-.08*x,13,10,'#f7983324')
    }
    const office=smooth(7.58,7.61,h)*(1-smooth(f.rec.off-3,f.rec.off+3,f.sec))
    if(office>0){c.globalAlpha=night*office;lastOfficeLight(f.rec.window)}
    done()
  }
  streetAtmosphere(f,night)
  bistroGlow(f)
  for(const snow of [true,false]){
    const wet=snow?f.snow:f.rain
    if(wet<.001)continue
    c.save();c.globalAlpha=wet
    box(0,0,W,H,snow?'#bbd1ef12':'#3545611e')
    for(let i=1;i<(snow?465:290);i++){
      const z=.28+noise(i*3)*.87
      const y=(noise(i)*H+t*z*(snow?53:680)+10000000000)%(H+40)-20
      const x=((noise(i*7)*W+t*z*17+(snow?sin(t*.57+i)*35:y*-.18))%W+W)%W
      if(snow)oval(x,y,z*1.6,z*1.75,'#f9f5e7c9')
      else line('#c7d9f43a',z,x,y,x-3*z,y+16*z)
      if(!snow&&i<65){
        const a=(t*2.7+noise(i)*12+1e8)%1
        c.strokeStyle='rgba(251,224,190,'+(.36*(1-a))+')'
        c.beginPath();c.ellipse(noise(i+223)*W,657+noise(i+33)*266,1+a*7,.4+a*1.8,0,0,TAU);c.stroke()
      }
    }
    done()
  }
  for(let i=0;i<4;i++){
    const x=((t+50000000)*93+i*59)%7217-80
    if(x<W+50)bird(x,110+56*sin(t*.21+i)*.48+i*11,.66,t+i,true)
  }
  const vignette=c.createRadialGradient(W*.47,H*.45,210,W*.47,H*.45,1080)
  vignette.addColorStop(0,'#19162a00');vignette.addColorStop(1,'#180d223c')
  box(0,0,W,H,vignette)
}
function draw(){
  frame=tour?studyAt(tour.year,tour.elapsed):world.at(time,weather)
  const img=backdrop(frame.cal)
  c.drawImage(img,0,0,W,H)
  detroit(frame,img,pictures.thaw)
  weatherLayer(frame)
  finish(stylePick.value,streetNight(frame))
  $('clock').textContent=timeFmt(frame.sec)
  $('date').textContent=showDate(frame.day)
  $('scrub').value=tour?tour.elapsed:Math.floor(frame.sec)
  $('scrub').style.setProperty('--p',(tour?tour.elapsed/yearLength*100:frame.sec/864)+'%')
  $('scrub').setAttribute('aria-valuetext',tour?showDate(frame.day):timeFmt(frame.sec))
  dirty=false
}
function tick(m){
  if(!paused&&!inPanel()&&!document.hidden){
    const dt=max(0,m-last)/1000
    if(tour){
      tour.elapsed=min(yearLength,tour.elapsed+dt)
      if(tour.elapsed===yearLength){paused=true;ui()}
    }else time=bound(follow?here():time+dt*Number($('speed').value))
    dirty=true
  }
  last=m
  if(dirty&&(paused||m-then>=16)){draw();then=m}
  requestAnimationFrame(tick)
}
if(qs.has('year')&&Number.isInteger(+qs.get('year'))&&+qs.get('year')>=2026&&+qs.get('year')<=yearOf(maxDay)){
  beginYear(+qs.get('year'),clamp(+qs.get('elapsed')||0,0,yearLength))
  paused=true
}
ui()
Promise.all(Object.values(pictures).map(p=>p.decode())).then(()=>{
  finish=streetFinish(sceneCanvas,pictures.library,display=>{
    if(sheet!==display){sheet.replaceWith(display);sheet=display}
    dirty=true
  })
  if(follow)time=bound(here())
  draw();last=performance.now();requestAnimationFrame(tick)
}).catch(e=>{message('Could not open the painting. '+e.message);console.error(e)})
