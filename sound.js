'use strict'
// Sounds from the upper floors. The simulation owns time and motion. Music,
// distant sounds and envelopes use audio time, even during an accelerated tour.
const scores=[
  {id:'day',title:'Copper Roof',balance:.083},
  {id:'evening',title:'The Last Window',balance:0},
  {id:'glass',title:'Glass & Steel',balance:-.115}
]
function firstScore(hour){return hour<6||hour>=22?2:hour<16?0:1}

function streetLevels(f,moving){
  const day=smooth(5,8.5,f.hour)*(1-smooth(19,23.8,f.hour))
  let sidewalk=0,tables=0
  // Five overlapping road sections follow the cars within them. The nearer
  // lane sweeps wider in stereo and has its closest approach left of center.
  const lanes=[0,0,0,0,0],centers=[0,0,0,0,0]
  let walker=null,door=null
  for(const e of f.active){
    if(e.kind==='car'||e.kind==='curb'){
      if(!moving||e.stopped)continue
      const speed=e.speed??(e.halt==null?123:123*clamp(Math.max(e.halt-e.age,e.age-e.move)/(e.kind==='curb'?3.2:2)))
      const body=e.style==='bus'?1.35:e.style==='van'?1.12:1
      const position=(e.x-836)/836
      const close=1/Math.hypot(1,(position+.18)*(e.lane?1.24:.88))
      const energy=body*(e.lane?1.32:.8)*close*clamp(speed/130)*smooth(-120,140,e.x)*(1-smooth(1540,1792,e.x))
      for(let j=0;j<lanes.length;j++){
        const distance=position-(j-2)*.5
        const power=energy*energy*Math.exp(-14*distance*distance)
        lanes[j]+=power
        centers[j]+=power*position*(e.lane?.93:.62)
      }
    }else if(e.kind==='meal'){
      tables+=e.outside*(e.pair?1:.65)
    }else if(e.kind==='side'||e.kind==='run'){
      sidewalk+=e.pair?2:1
      if(!moving)continue
      if(e.toDoor){
        const seconds=e.fromDoor?e.age:e.length-e.age
        if(seconds>.45&&seconds<.78)door=e
      }else if(e.side||e.kind==='run'){
        const running=e.kind==='run'
        const x=running?mix(-60,1740,e.reverse?1-e.u:e.u):mix(e.a,e.b,e.u)
        const near=smooth(145,330,x)*(1-smooth(365,530,x))
        if(near>0&&(!walker||near>walker.near)){
          const phase=f.time*(running?10.6:5.4+e.style%7*.11)+e.style
          walker={id:e.id,x,near,step:Math.floor(phase/Math.PI)}
        }
      }
    }
  }
  return {
    city:(.23+.39*day)*(1-.25*f.snow),
    terrace:(.085*clamp(sidewalk/9)+.46*clamp(tables/2))*(1-.7*f.rain),
    pan:centers.map((n,i)=>lanes[i]>.0001?clamp(n/lanes[i],-.91,.91):(i-2)*.36),
    lanes:lanes.map(n=>Math.min(1.28,Math.sqrt(n))*(1-.32*f.snow)),
    rain:f.rain, snow:f.snow, walker,door,rail:f.hour>=7&&f.hour<23
  }
}

async function decodeStreet(ctx,bank){
  const pairs=await Promise.all(Object.entries(bank).map(async([id,data])=>{
    const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))
    const b=await ctx.decodeAudioData(bytes.buffer)
    return [id,b]
  }))
  return Object.fromEntries(pairs)
}

// Cross the tail into the head, then jump directly to the next sample.
// This also hides encoder padding on browsers that retain it.
function seamless(ctx,source,seconds){
  const count=Math.round(source.sampleRate*seconds)
  const length=source.length-count
  const loop=ctx.createBuffer(source.numberOfChannels,length,source.sampleRate)
  for(let ch=0;ch<source.numberOfChannels;ch++){
    const a=source.getChannelData(ch),b=loop.getChannelData(ch)
    b.set(a.subarray(0,length))
    for(let i=0;i<count;i++){
      const p=i/count*Math.PI/2
      b[i]=a[length+i]*Math.cos(p)+a[i]*Math.sin(p)
    }
  }
  return loop
}

function streetAudio(ctx,sounds,announce=()=>{}){
  function gain(value,out){
    const n=ctx.createGain();n.gain.value=value
    n.connect(out);return n
  }
  function pan(value,out){
    const p=ctx.createStereoPanner();p.pan.value=value;p.connect(out);return p
  }
  function filter(type,hz,q,out){
    const n=ctx.createBiquadFilter()
    n.type=type;n.frequency.value=hz;n.Q.value=q
    if(out)n.connect(out)
    return n
  }
  function play(buffer,out,at,loop=false,offset=0,rate=1){
    const n=ctx.createBufferSource()
    n.buffer=buffer;n.loop=loop;n.playbackRate.value=rate;n.connect(out)
    n.start(at,offset);return n
  }
  // Independent buses. Only outdoor sounds pass through the snow filter.
  const start=ctx.currentTime,master=gain(0,ctx.destination)
  const ceiling=ctx.createDynamicsCompressor()
  ceiling.threshold.value=-10;ceiling.knee.value=6;ceiling.ratio.value=6;ceiling.attack.value=.003
  ceiling.connect(master)
  const music=gain(0,ceiling),street=gain(0,ceiling)
  const air=filter('lowpass',6100,.56,street)
  // A few short, tone-shaped reflections. Feed the moving sounds into the
  // block, keeping the distant skyline and falling rain out of the echoes.
  function reflect(source,out,lo,hi,taps){
    const walls=filter('highpass',lo,.55)
    const send=filter('lowpass',hi,.55,walls)
    // Downmix the reflected signal before placing it on the opposite walls.
    send.channelCountMode='explicit';send.channelCount=1
    source.connect(send)
    for(const [delay,side,amount] of taps){
      const echo=ctx.createDelay(.2)
      echo.delayTime.value=delay
      walls.connect(echo)
      echo.connect(pan(side,gain(amount,out)))
    }
  }
  const block=gain(1,air)
  reflect(block,air,170,2450,[[.047,-.88,.19],[.078,.81,.14],[.119,-.31,.073]])
  const room=gain(1,music)
  reflect(room,music,260,3900,[[.016,.85,.15],[.023,-.87,.15],[.039,.52,.073],[.057,-.52,.061]])
  // Balance the channels independently, then gently lift the stereo sides.
  function stage(balance){
    const split=ctx.createChannelSplitter(2),join=ctx.createChannelMerger(2)
    for(let ch=0;ch<2;ch++){
      const channel=ctx.createGain()
      channel.gain.value=ch?1+balance:1-balance
      split.connect(channel,ch)
      channel.connect(join,0,ch)
      const side=ctx.createGain()
      side.gain.value=-.066
      channel.connect(side)
      side.connect(join,0,1-ch)
    }
    join.connect(room)
    return split
  }
  const inputs=scores.map(entry=>stage(entry.balance))
  const city=gain(0,filter('lowpass',2500,.6,air)),tables=gain(0,pan(.36,block))
  play(seamless(ctx,sounds.city,2.4),city,start,true)
  play(seamless(ctx,sounds.terrace,1.6),tables,start,true,3.1,.975)

  // A real-time layer of wet tire noise sits over a lower road rumble.
  // The number of loop sources stays fixed even when traffic queues.
  let seed=1274
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function texture(duration,rate,fn){
    const b=ctx.createBuffer(1,Math.round(rate*duration),rate),samples=b.getChannelData(0)
    for(let i=0;i<b.length;i++)samples[i]=fn(i/rate)
    return b
  }
  const noise=texture(7.83,24000,()=>2*random()-1)
  const rain=gain(0,air)
  const drops=seamless(ctx,sounds.rain,1.8)
  play(drops,filter('lowpass',3300,.54,rain),start,true)
  // A quieter, brighter patter just off to the right under the eaves.
  play(drops,filter('highpass',2200,.55,pan(.62,gain(.4,rain))),start,true,7,.93)
  const tires=seamless(ctx,sounds.roll,1.3)
  const roads=[-.72,-.36,0,.36,.72].map((x,i)=>{
    const position=pan(x,block),volume=gain(0,position)
    play(tires,gain(.5,volume),start,true,i*2.3,.91+random()*.22)
    const wash=gain(0,volume)
    const wheels=filter('bandpass',640,.73,wash)
    play(noise,wheels,start,true,random()*6,.84+random()*.31)
    return {volume,wash,position}
  })
  const toe=texture(.2,24000,t=>(2*random()-1)*Math.min(1,800*t)*
    (Math.exp(-35*t)+.38*Math.exp(-48*Math.abs(t-.064))))
  const latch=texture(.48,24000,t=>(2*random()-1)*(
    .37*Math.exp(-98*Math.abs(t-.02))+Math.exp(-32*Math.abs(t-.20))))
  const train=pan(-.6,gain(1.68,block))
  const steps=filter('lowpass',1350,.52,gain(.14,block))
  const doorway=filter('lowpass',860,.55,gain(.18,block))
  let priorStep,priorDoor,previousTime,previousTick=-1,lastClick=-1
  let trainDue=start+26+random()*15,track=null,trackIndex=-1,due=start
  function cue(index,t){
    if(track){
      track.fade.gain.setTargetAtTime(0,t,.14)
      track.voice.stop(t+.85)
    }
    const entry=scores[index],buffer=sounds[entry.id],fade=gain(0,inputs[index])
    fade.gain.setTargetAtTime(1,t,.62)
    track={voice:play(buffer,fade,t),fade,end:t+buffer.duration}
    trackIndex=index;due=track.end+22+random()*26
    announce(entry.title)
  }
  function tick(f,moving=true,at=ctx.currentTime){
    if(!f)return
    if(track&&at>=track.end){track=null;announce('Street interlude')}
    if(at>=due)cue(trackIndex<0?firstScore(f.hour):(trackIndex+1)%scores.length,at)
    const levels=streetLevels(f,moving)
    const glide=(p,value,seconds)=>p.setTargetAtTime(value,at,seconds)
    glide(city.gain,levels.city,1.3)
    glide(tables.gain,levels.terrace,1.7)
    glide(air.frequency,6100-3760*levels.snow,1)
    glide(rain.gain,1.1*levels.rain,.8)
    roads.forEach(({volume,wash,position},i)=>{
      glide(position.pan,levels.pan[i],.16)
      glide(volume.gain,levels.lanes[i],.28)
      glide(wash.gain,.026+levels.rain*.041,.85)
    })
    const continuous=previousTick>=0&&moving&&f.time>previousTime&&f.time-previousTime<.46
    const {walker,door}=levels
    if(continuous&&walker&&priorStep?.id===walker.id&&walker.step!==priorStep.step){
      play(toe,pan(clamp((walker.x-836)/1220,-1,1),gain(walker.near,steps)),at,false,0,.86+random()*.23)
    }
    if(continuous&&door&&door.id!==priorDoor&&at-lastClick>3){
      const x=entrances[door.fromDoor?door.a:door.b].x
      play(latch,pan((x-836)/1200,doorway),at,false,0,.8+random()*.32)
      lastClick=at
    }
    if(at>=trainDue&&levels.rail&&moving){
      train.pan.setValueAtTime(-.68,at);train.pan.linearRampToValueAtTime(.42,at+15)
      play(sounds.rail,train,at)
      trainDue=at+192+random()*127
    }
    previousTime=f.time;previousTick=at;priorStep=walker;priorDoor=door?.id
  }
  function mixLevels(song,streetLevel,t=ctx.currentTime){
    music.gain.setTargetAtTime(.15*clamp(song),t,.045)
    street.gain.setTargetAtTime(.077*clamp(streetLevel),t,.045)
  }
  function audible(on,t=ctx.currentTime){
    master.gain.setTargetAtTime(on?1:0,t,on?.64:.055)
  }
  return {tick,mixLevels,audible,next:()=>cue((trackIndex+1)%scores.length,ctx.currentTime)}
}
