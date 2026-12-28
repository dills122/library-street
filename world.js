// All times used by the drawings are seconds on the local scene clock.
// Only the engine boundary works in integer milliseconds.
'use strict'
const makeCalendar=typeof module!=='undefined'?require('./calendar.js'):libraryCalendar
const road=typeof module!=='undefined'?require('./road.js'):libraryRoad
function streets(engine, seed) {
  const DAY=86400, CHUNK=180
  const collection=16*3600+50*60
  const hash=s=>{
    let n=2166136261
    for(let i=0;i<s.length;i++) n=Math.imul(n^s.charCodeAt(i),16777619)
    n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  const daily=engine.createHistory({
    key:'library-street',seed,revision:'1',start:-370,keep:10,
    initial:()=>({latest:0}),
    step(state,d) {
      const roll=k=>hash(seed+'|'+d+'|'+k)
      const day={d,late:state.latest,
        window:Math.floor(roll('lit')*22),
        off:20*3600+Math.floor(roll('overtime')*9000),
        weekend:[1,2].includes(((d%7)+7)%7),sha:roll('people')}
      state.latest=day.window
      return day
    }
  })
  const calendar=makeCalendar(seed,hash)
  // A single schedule drives the street and its list of visitable moments.
  // New routines use independent draws so they never reshuffle traffic.
  const resident=19+Math.floor(hash(seed+'/neighbour')*67)
  const retriever=hash(seed+'/dog')<.64
  function program(d){
    const day=d*DAY,rec=daily.at(d),cal=calendar.at(d+.5),out=[]
    const roll=k=>hash(seed+'/routines/'+d+'/'+k)
    function cue(kind,name,title,sec,length,focus,data={}){
      out.push({kind,title,at:day+sec,visit:day+sec+focus,length,data:{id:name+'-'+d,...data}})
    }
    for(let j=0;j<3;j++){
      const sec=360+j*6600+Math.floor(roll('round'+j)*4010)
      cue('round','round'+j,j===0?'The night watch':'',sec,95,8,{style:97})
    }
    for(const evening of [false,true]){
      const start=evening?17.1+roll('evening')*2:6.73+roll('morning')*1.55+(rec.weekend?.82:0)
      const sec=Math.floor(3600*start),pause=6+Math.floor(roll('wait'+evening)*8)
      cue('walk',evening?'return':'walk',evening?'The walk home':'A dog and the pigeons',
        sec,66+pause,evening?43:4,{style:resident,gold:retriever,pause,evening,flock:3+Math.floor(roll('birds')*4)})
    }
    const style=37+Math.floor(30*rec.sha)
    if(cal.patio>0)cue('setup','terrace','',cal.kitchen*3600-35,35,0,{style})
    if(cal.festive>0){
      let on=day+cal.lightAt*3600
      for(let k=0;k<4;k++)on=day+calendar.at(on/DAY).lightAt*3600
      cue('switch','garland','',on-day-9,26,0,{style})
    }
    cue('pickup','parcel','The courier at 1274',collection-8+Math.floor(10*rec.sha),57,0)
    cue('closing','office','The last office light',rec.off-23,31,2,{window:rec.window})
    // Each shop owns one overnight interval. Use the same spill into the next
    // day as the cat so midnight and cold seeks preserve the evening's choices.
    function shop(name,close,open){
      const id='shop-'+name
      const start=Math.round(close*3600)
      const morning=Math.round((open+.35*roll(id+'/open'))*3600)
      const fade=6+Math.floor(5*roll(id+'/fade'))
      cue('shop',id,'',start,DAY-start+morning,0,{shop:name,fade})
    }
    shop('brick',Math.max(20.1,cal.sunset-.32)+.36*roll('brick'),7.6)
    shop('corner',21.38+.32*roll('corner'),6.1)
    shop('bistro',cal.close+.22+.16*roll('bistro'),8.4)
    shop('east',22.44+.27*roll('east'),7.1)
    shop('west',23.45+.32*roll('west'),5.8)
    const roost=21*3600+Math.floor(roll('sill')*5400)
    cue('sill','sill','The shop cat',roost,DAY-roost+Math.floor((5.4+roll('wake'))*3600),0,
      {look:roll('look')<.5?1:-1})
    return out.sort((a,b)=>a.at-b.at)
  }
  // Reserve an existing opening in the queue for each turn at the curb.
  // Each bay owns different signal cycles. No path search or stored state.
  const bays=[462,694,924,1324,1558]
  function parking(lower,add){
    const turns=new Set()
    for(const [bay,x] of bays.entries()){
      const short=bay===2,period=short?6:36
      const phase=[0,9,2,16,29][bay]
      for(let k=Math.floor((lower/50-phase)/period)-1;k<=Math.ceil(((lower+CHUNK)/50-phase)/period);k++){
        const id='curb/'+bay+'/'+k
        const roll=j=>hash(seed+'|'+id+'|'+j)
        const enter=k*period+phase+(short?0:6*Math.floor(roll(3)*2))
        const hour=((enter*50%DAY+DAY)%DAY)/3600
        const demand=hour<5?.19:hour<8?.52:hour<16?.88:hour<20?.96:hour<23?.72:.37
        if(roll(0)>demand)continue
        const leave=k*period+phase+(short?5:roll(2)<.45?24:30)
        turns.add(enter);turns.add(leave)
        // The arrival takes one ordinary through-car's place at the light.
        // On departure, acceleration begins early enough to take another.
        const run=(x-235)/123
        const start=enter*50+13-(1910-235)/123
        const halt=enter*50+13-run+1.6
        const move=leave*50+13-run-1.6
        const end=leave*50+13+455/123
        // Alternate palettes so adjacent spaces and consecutive visits differ.
        const cars=bay%2?[1,6,4,2,7,9]:[0,5,8,10,3,11]
        const model=cars[(k&1)*3+Math.floor(roll(1)*3)]
        add('curb',start,end-start,{id,bay,slotX:x,model,
          lane:0,halt:halt-start,move:move-start})
      }
    }
    return turns
  }
  function atCurb(actor){
    const {age,halt,move,slotX}=actor
    const remaining=halt-age,elapsed=age-move
    const t=Math.max(0,remaining,elapsed)
    // 3.2 seconds of braking or acceleration, then match the street speed.
    const distance=123*(t<3.2?t*t/6.4:t-1.6)
    const u=Math.min(1,distance/143)
    const lane=u*u*(3-2*u)
    actor.x=slotX+(remaining>0?distance:-distance)
    actor.curbOffset=(53-.005*actor.x)*(1-lane)
    actor.turn=(remaining>0?1:-1)*.132*Math.sin(Math.PI*u)
    actor.stopped=t===0
    actor.braking=remaining<3.2&&remaining>-.85
    actor.lit=remaining> -1.4||elapsed> -3.4
    actor.signaling=(remaining>-.3&&remaining<5.5)||(elapsed> -3.4&&elapsed<2.8)
    actor.blink=actor.signaling&&age%.76<.39
  }
  const cache=new Map()
  function build(city,slot) {
    const lower=slot*CHUNK
    const epoch=(lower+400*DAY)*1000
    const events=[]
    function add(type,start,dur,data) {
      const s=Math.round(start*1000),e=s+Math.round(dur*1000)
      if(e<=lower*1000||s>=(lower+CHUNK)*1000)return
      events.push({type,s,e,data:{...data,t0:s/1000,length:dur}})
    }
    // Overlap adjacent windows by the maximum trip length. Request IDs and
    // departure times are independent of the order in which a viewer visits.
    function stream(kind,period,span,emit){
      for(let j=Math.floor((lower-span)/period);j<=Math.floor((lower+CHUNK)/period);j++){
        const id=city+':'+kind+':'+j
        const r=k=>hash(seed+'|'+id+'|'+k)
        const t=(j+.73*r(0))*period, d=Math.floor(t/DAY),s=t-d*DAY,h=s/3600
        const busy=(h<5?.045:h<7?.24:h<10?.83:h<15?.89:h<19?1:h<21?.49:h<23?.30:.115)*(daily.at(d).weekend&&h<10?.55:1)
        emit({id,t,d,h,r,j,busy})
      }
    }
    {
      const turns=parking(lower,add)
      // One clock drives the signal and traffic. Cars stack up on the far
      // approach during the red phase, then pull out in their arrival order.
      for(let cycle=Math.floor(lower/50)-1;cycle<=Math.ceil((lower+CHUNK)/50)+1;cycle++){
        const green=cycle*50, h=((green/DAY%1+1)%1)*24
        const busy=h<5?.09:h<7?.34:h<10?.89:h<15?.74:h<19?.98:h<22?.58:.28
        const r=k=>hash(seed+'/motor/'+cycle+'/'+k)
        function car(i,lane,start,duration,extra={}){
          const id='car/'+cycle+'/'+i
          const style=r(i+50)<.08?'van':lane&&r(i+28)<.064?'bus':r(i+37)<.4?'suv':'sedan'
          add('car',start,duration,{id,lane,style,color:Math.floor(r(i+64)*9),...extra})
        }
        const n=Math.floor(r(0)*3.75*busy+.48)
        for(let i=0;i<n;i++){
          const stop=235+230*i,halt=green-16+i*5,move=green+1.2*i
          const start=halt-(1910-stop)/123-1
          car(i,0,start,move-start+(stop+220)/123+1,{stop,halt:halt-start,move:move-start})
        }
        for(let i=0;i<6;i++){
          // A late arrival cannot catch the back of a departing queue.
          const crossing=green+i*4.1+r(i+80)*.93
          if(!(i===3&&turns.has(cycle))&&(!n||i>=3)&&r(i+10)<busy)car(10+i,0,crossing-(1910-235)/123,2130/123)
          if(r(i+21)<busy)car(20+i,1,crossing-355/123,2130/123,{
            launch:101+10*r(i+100)+i*5,cruise:145+8*r(i+110),rise:3.4+1.6*r(i+120)
          })
        }
      }
      for(const side of [0,1]){
        stream('sidewalk'+side,3.9,105,({id,t,r,busy,j})=>{
          if(r(1)>busy*(side?.68:.96))return
          const toDoor=!side&&r(10)<.39, fromDoor=toDoor&&r(6)<.5
          const left=r(5)<.5,l=left?-45:1720
          const door=[329,550,760,1000,1140,1430][Math.floor(r(7)*6)]
          const speed=21+r(8)*15
          let a=toDoor&&fromDoor?door:l,b=toDoor&&!fromDoor?door:1675-l
          if(toDoor&&fromDoor)b=l
          const duration=Math.abs(b-a)/speed+(toDoor?1:0)
          add('side',t,duration,{id,side,a,b,toDoor,fromDoor,offset:(r(2)-.5)*19,style:Math.floor(r(4)*1117),pair:r(9)<.14})
        })
      }
      stream('runner',65,60,({id,t,busy,r})=>{
        if(r(1)<busy)add('run',t,34,{id,reverse:r(3)>.5,style:Math.floor(r(2)*128)})
      })
      // Three independent tables. A sitting is contained in one service slot,
      // even when its duration spans many of the short engine windows.
      for(let ticket=Math.floor(lower/3600);ticket<=Math.floor((lower+CHUNK)/3600);ticket++){
        const hour=((ticket%24)+24)%24
        if(hour<10||hour>22)continue
        const d=Math.floor(ticket/24),hours=calendar.date(d),dayStart=d*DAY
        const rush=(hour>=12&&hour<14)||(hour>=17&&hour<21)
        for(let table=0;table<3;table++){
          const id='service/'+ticket+'/'+table
          const r=k=>hash(seed+'|'+id+'|'+k)
          if(r(0)>(rush?.93:hour===15?.37:.62))continue
          const arrival=Math.max(hours.kitchen*3600+150,hour*3600+60)+Math.floor(415*r(1))
          const end=Math.min((hour+1)*3600-18,hours.close*3600-50,arrival+1460+1700*r(2))
          if(end-arrival<720)continue
          add('meal',dayStart+arrival,end-arrival,{id,table,pair:r(3)>.24,
            style:Math.floor(r(4)*900),course:200+Math.floor(r(5)*370)})
        }
      }
      // Shop lights and the cat both span the civil midnight boundary.
      for(let d=Math.floor(lower/DAY)-1;d<=Math.floor((lower+CHUNK)/DAY);d++){
        for(const e of program(d))add(e.kind,e.at,e.length,e.data)
      }
    }
    // Short windows keep scrubbing and far-future dates inexpensive even with
    // hundreds of journeys. Living Timeline owns event ordering and lifetimes.
    const world=engine.createWorld({
      epoch,seed:seed+'/'+city+'/'+slot,
      rules:Object.fromEntries(['car','curb','side','run','pickup','meal','setup','switch','round','walk','closing','shop','sill'].map(k=>[k,{}])),
      plan({after}){
        for (const {type,s,e,data} of events){
          const a=Math.max(lower*1000,s)
          after(type,a-lower*1000,data,e-a)
        }
      },
      signals:({time})=>({clock:time/1000-400*DAY})
    })
    return world
  }
  function at(time,weatherOverride='auto',studyDay=null){
    const city='detroit'
    const day=Math.floor(time/DAY),sec=time-day*DAY,slot=Math.floor(time/CHUNK),key=city+'/'+slot
    if(!cache.has(key)){
      cache.set(key,build(city,slot))
      if(cache.size>5)cache.delete(cache.keys().next().value)
    }
    const world=cache.get(key),rec=daily.at(day)
    const frame=world.at(Math.floor((time+400*DAY)*1000))
    const active=frame.active.map(e=>{
      const age=frame.signals.clock-e.data.t0
      const actor={...e.data,kind:e.type,age,u:age/e.data.length}
      if(e.type==='curb')atCurb(actor)
      if(e.type==='car'&&actor.lane===1)road.drive(actor)
      else if(e.type==='car') {
        // Two seconds of constant acceleration or braking at the stop line.
        const distance=t=>123*(t<0?0:t<2?t*t/4:t-1)
        actor.x=actor.stop ? actor.stop+distance(actor.halt-age)-distance(age-actor.move) :
          1910-123*age
        actor.stopped=actor.stop&&age>=actor.halt&&age<actor.move
      }
      return actor
    })
    const skyTime=studyDay===null?time/DAY:studyDay
    const cal=calendar.at(skyTime)
    // Clouds gather over ninety seconds either side of a weather boundary.
    // The same seed and instant always have exactly the same cloud cover.
    const front=Math.floor(time/1800),within=time-front*1800
    const wet=k=>Number(hash(seed+city+k+'rain')<.29)
    const a=within>900?front:front-1
    const ramp=(lo,hi,x)=>{const v=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return v*v*(3-2*v)}
    const envelope=wet(a)+(wet(a+1)-wet(a))*ramp(-90,90,within-(within>900?1800:0))
    let snow=envelope*cal.snow,rain=envelope-snow
    if(studyDay!==null){
      snow=cal.snow*.84
      rain=.45*cal.leaves*(1-cal.autumn)
    }else if(weatherOverride!=='auto'){
      rain=Number(weatherOverride==='rain')
      snow=Number(weatherOverride==='snow')
    }
    const weather=rain+snow<.5?'clear':snow>rain?'snow':'rain'
    const start=cal.kitchen*3600,end=cal.close*3600
    const service=cal.patio*(1-ramp(end-55,end+90,sec))
    const dry=1-ramp(.04,.68,rain+snow)
    const reverse=rec.sha>.5
    const openings=[0,1,2].map(i=>{
      const lane=reverse?2-i:i
      const lift=start-28+7*lane
      const fold=1-ramp(end-47+lane*10,end-39+lane*10,sec)
      return ramp(lift,lift+4,sec)*fold*ramp(.26*lane,.48+.26*lane,dry*service)
    })
    const terrace=(openings[0]+openings[1]+openings[2])/3
    const shops={brick:1,corner:1,bistro:1,east:1,west:1}
    for(const e of active){
      if(e.kind==='meal')e.outside=openings[e.table]
      if(e.kind==='shop'){
        // Dim over a few seconds. In the morning, lights return more gradually.
        shops[e.shop]=1-ramp(0,e.fade,e.age)*ramp(0,120,e.length-e.age)
      }
    }
    return {rec,active,shops,day:Math.floor(skyTime),sec,hour:sec/3600,time,weather,rain,snow,
      cal,terrace,openings,reverse,dry,city,study:studyDay!==null}
  }
  return {at,calendar:calendar.at,day:d=>daily.at(d),program,seed,collection}
}
if(typeof module!=='undefined')module.exports=streets
