'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const engine=vm.runInThisContext(fs.readFileSync('assets/living-timeline.global.js','utf8')+';LivingTimeline')
const make=require('./world.js')
const DAY=86400
const shops=['bistro','brick','corner','east','west']
let nights=0,transitions=0,replays=0
for(const seed of ['1274','Locust','Grand River','Midnight']){
  const street=make(engine,seed),revisit=make(engine,seed)
  const schedule=d=>street.program(d).filter(e=>e.kind==='shop')
  const times=new Set()
  for(let d=0;d<366;d++){
    const list=schedule(d)
    assert.deepEqual(list.map(e=>e.data.shop).sort(),shops)
    const close=street.calendar(d+.5).close
    const midnight=(d+1)*DAY
    times.add(list[0].at-d*DAY)
    for(const [i,e] of list.entries()){
      assert(e.at>d*DAY+20*3600&&e.at+e.data.fade<midnight)
      assert(e.at+e.length>midnight+5*3600&&e.at+e.length<midnight+10*3600)
      if(i)assert(e.at-list[i-1].at>240,'shops dimming together')
      if(e.data.shop==='bistro')assert(e.at>d*DAY+close*3600,'still serving')
    }
    nights++
  }
  assert(times.size>100)
  // Exercise actual engine windows at the extremes, seasonal changes and
  // both sides of midnight. A cold seek must agree with an uninterrupted night.
  for(const d of [-300,-1,0,52,100,148,252,330,357,420,480,11998]){
    const midnight=(d+1)*DAY
    const before=street.at(midnight-.001),after=street.at(midnight)
    assert.deepEqual(before.shops,after.shops)
    for(const k of shops)assert.equal(after.shops[k],0)
    assert.deepEqual(Object.values(street.at(midnight+12*3600).shops),[1,1,1,1,1])
    for(const e of schedule(d)){
      const {shop,fade}=e.data
      const at=t=>street.at(t).shops[shop]
      const end=e.at+e.length
      assert.equal(at(e.at-.1),1)
      assert.equal(at(e.at),1)
      assert(Math.abs(at(e.at+fade/2)-.5)<.001)
      assert.equal(at(e.at+fade),0)
      assert.equal(at(end-120),0)
      assert(Math.abs(at(end-60)-.5)<.001)
      assert.equal(at(end),1)
      const nextWindow=Math.ceil((e.at+fade)/180)*180
      assert.equal(at(nextWindow-.001),at(nextWindow))
      assert.equal(at(e.at+2.75),revisit.at(e.at+2.75,'rain').shops[shop])
      assert.deepEqual(revisit.at(end-45,'snow').shops,street.at(end-45,'clear').shops)
      transitions+=2;replays+=2
    }
  }
}
console.log('Night lighting passed',{nights,transitions,replays})
