'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const engine=vm.runInThisContext(fs.readFileSync('assets/living-timeline.global.js','utf8')+';LivingTimeline')
const streets=require('./world.js'),DAY=86400
let dates=0,events=0,sills=0
const listed=['closing','pickup','round','sill','walk','walk']
for(const seed of ['1274','Grand River']){
  const world=streets(engine,seed),start=seed==='1274'?56:421
  const day0=world.program(start)
  for(let day=start;day<start+365;day++){
    const list=world.program(day)
    const scheduled=list.filter(e=>e.title)
    assert.deepEqual(scheduled.map(e=>e.kind).sort(),listed)
    assert.equal(new Set(list.map(e=>e.data.id)).size,list.length)
    const dogs=scheduled.filter(e=>e.kind==='walk')
    assert.equal(dogs[0].data.style,dogs[1].data.style)
    assert.equal(dogs[0].data.gold,dogs[1].data.gold)
    assert.equal(dogs[0].data.style,day0.find(e=>e.kind==='walk').data.style)
    for(const event of scheduled){
      assert.equal(Math.floor(event.at/DAY),day)
      assert(event.visit>=event.at&&event.visit<event.at+event.length)
      const shot=world.at(event.visit+.05)
      const match=shot.active.filter(actor=>actor.id===event.data.id)
      assert.equal(match.length,1)
      assert.equal(match[0].kind,event.kind)
      if(event.kind==='closing'){
        assert.equal(match[0].window,shot.rec.window)
        assert.equal(event.at+23,day*DAY+shot.rec.off)
      }
      if(event.kind==='sill'){
        const midnight=(day+1)*DAY
        const cat=t=>world.at(t).active.find(v=>v.kind==='sill')
        const before=cat(midnight-.125),after=cat(midnight+.125)
        assert.equal(before.id,event.data.id)
        assert.equal(before.id,after.id)
        assert.equal(before.look,after.look)
        assert(Math.abs(after.age-before.age-.25)<.002)
        assert(!cat(event.at+event.length+.01))
        sills++
      }
      events++
    }
    dates++
  }
  assert.deepEqual(world.program(start),day0)
  for(const d of [-300,-1,0,39,52,11999]){
    const program=world.program(d)
    for(const event of program.filter(e=>e.title)){
      const t=event.visit+1,first=world.at(t).active
      world.at((d<0?512:-299)*DAY)
      assert.deepEqual(world.at(t).active,first)
    }
  }
}
console.log('Daybook passed',{dates,events,sills})
