'use strict'
// Audio is opt-in on every visit. A saved mix never unlocks playback.
function listenToStreet(){
  const button=$('speaker'),menu=$('soundMenu'),panel=$('mixer')
  const track=$('trackName'),next=$('nextTrack')
  const levels=[$('songLevel'),$('streetLevel')]
  let ctx,engine,loading,wanted=false,interval,suspendTimer
  function updateMix(remember=false){
    for(const input of levels){
      $(input.id+'Value').textContent=input.value+'%'
      if(remember)try{localStorage.setItem('libraryStreet.'+input.id,input.value)}catch{}
    }
    engine?.levels(...levels.map(el=>el.valueAsNumber/100))
  }
  for(const input of levels){
    const val=saved(input.id)
    if(val!==null&&/^\d{1,3}$/.test(val)&&+val<=100)input.value=val
    input.oninput=()=>updateMix(true)
  }
  updateMix()
  function showPanel(open){
    panel.hidden=!open
    menu.setAttribute('aria-expanded',String(open))
    showControls()
  }
  function describe(){
    const on=wanted&&!!engine
    button.setAttribute('aria-pressed',String(wanted))
    button.setAttribute('aria-busy',String(wanted&&!engine))
    button.title=wanted?'Mute sound':'Turn on sound'
    button.setAttribute('aria-label',button.title)
    next.disabled=!on
    if(!wanted)track.textContent='Sound off'
    else if(!engine)track.textContent='Tuning in…'
  }
  const details=listeningPanel($,()=>engine,'libraryStreet.adaptive.v1')
  const sync=()=>{
    if(!frame||document.hidden||!wanted)return
    const state=streetSoundState(frame,!paused&&!inPanel(),listenView(details.follow()))
    state.speed=tour?1:Number($('speed').value)
    engine.update(state);details.report(state)
  }
  if(new URLSearchParams(location.search).has('review'))window.soundStatus=()=>({enabled:wanted,playing:wanted&&!!engine,state:ctx?.state,sound:engine?.status()})
  function quiet(){
    revision++
    clearInterval(interval)
    engine?.audible(false)
    clearTimeout(suspendTimer)
    suspendTimer=setTimeout(()=>{
      if(ctx&&(!wanted||document.hidden))ctx.suspend().catch(()=>{})
    },450)
  }
  let revision=0
  async function activate(){
    const mark=++revision
    clearTimeout(suspendTimer)
    try{
      ctx??=new AudioContext({latencyHint:'playback',sampleRate:32000})
      const resumed=ctx.resume()
      loading??=openSoundBank(ctx,{...libraryAudio,...originalMusic()},decodeStreet).then(bank=>createAdaptive(ctx,bank,title=>{
        if(wanted)track.textContent=title
        track.dataset.name=title
      }))
      const [audio]=await Promise.all([loading,resumed])
      if(mark!==revision)return
      engine=audio;details.show();showControls()
      if(!wanted||document.hidden){quiet();return}
      updateMix()
      if(track.dataset.name)track.textContent=track.dataset.name
      sync()
      engine.audible(true)
      clearInterval(interval)
      interval=setInterval(sync,100)
      describe()
    }catch(err){
      if(mark!==revision)return
      wanted=false;loading=null;engine=null
      clearInterval(interval)
      ctx?.close().catch(()=>{});ctx=null
      describe()
      message('Sound could not start. Tap the speaker to try again.')
      console.warn('Audio unavailable',err)
    }
  }
  button.onclick=()=>{
    wanted=!wanted
    if(wanted&&levels.every(el=>el.valueAsNumber===0)){
      for(const el of levels)el.value=el.defaultValue
      updateMix(true)
    }
    describe()
    showPanel(false)
    if(wanted)activate()
    else quiet()
  }
  next.onclick=()=>{if(wanted&&engine)engine.next()}
  menu.onclick=()=>showPanel(panel.hidden)
  document.addEventListener('pointerdown',e=>{
    if(!panel.hidden&&!e.target.closest('#listen'))showPanel(false)
  })
  document.addEventListener('focusin',e=>{
    if(!panel.hidden&&!e.target.closest('#listen'))showPanel(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){showPanel(false);menu.focus()}
  })
  document.addEventListener('visibilitychange',()=>{
    if(!wanted)return
    if(document.hidden)quiet()
    else activate()
  })
  window.addEventListener('pagehide',quiet)
  window.addEventListener('pageshow',e=>{if(e.persisted&&wanted)activate()})
  describe()
}
listenToStreet()
