'use strict'
const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const engine=vm.runInThisContext(fs.readFileSync('assets/living-timeline.global.js','utf8')+';LivingTimeline')
const streets=require('./world.js')
const seeds=['1274','Violet','Snow','Starlight']
const DAY=86400
const visits=f=>f.active.filter(e=>e.kind==='curb')
const seen=new Set(),bays=new Set()
let moves=0,frames=0,crossings=0,seams=0

function check(frame){
  const parked=visits(frame)
  assert.equal(parked.length,new Set(parked.map(e=>e.bay)).size,'duplicate space')
  const lane=frame.active.filter(e=>e.kind==='curb'||(e.kind==='car'&&e.lane===0))
  for(const car of parked){
    seen.add(car.model);bays.add(car.bay)
    assert(car.curbOffset>=0&&car.curbOffset<=54)
    if(car.stopped){
      assert.equal(car.x,car.slotX)
      assert(car.curbOffset>44)
    }
    // Only compare cars sharing the same strip of road, in local painting pixels.
    for(const other of lane){
      if(car===other||Math.abs(car.curbOffset-(other.curbOffset||0))>=28)continue
      assert(Math.abs(car.x-other.x)>=150,
        'close pass '+frame.time+' '+car.id+' '+other.id+' '+car.x+' '+other.x)
    }
  }
  frames++
  return parked
}
for(const [index,seed] of seeds.entries()){
  const w=streets(engine,seed)
  const start=[39,-104,115,846][index]*DAY+16*3600
  const sample=new Map()
  // Include the light queue at rush hour and a window around midnight.
  for(const base of [start,start+8*3600-600]){
    for(let t=base;t<base+3600;t+=90){
      const current=check(w.at(t))
      for(const e of current)sample.set(e.id,e)
      if(t%180===0){
        const prev=visits(w.at(t-.02))
        for(const a of current){
          const b=prev.find(e=>e.id===a.id)
          if(!b)continue
          assert.equal(a.model,b.model)
          assert.equal(a.t0,b.t0)
          assert(Math.abs(a.x-b.x)<2.6)
          seams++
        }
      }
    }
  }
  const windows=[]
  for(const e of sample.values()){
    assert(e.halt>0&&e.move-e.halt>240&&e.length>e.move)
    windows.push([e,e.t0,e.t0+e.halt+2],[e,e.t0+e.move-4,e.t0+e.length])
  }
  for(const [car,a,b] of windows.sort((u,v)=>u[1]-v[1])){
    let last,signals=0,stopped=false
    for(let i=1;a+i/8<b;i++){
      const frame=w.at(a+i/8),e=check(frame).find(v=>v.id===car.id)
      assert(e,car.id+' disappeared')
      assert.equal(e.model,car.model)
      if(e.blink)signals++
      if(e.stopped)stopped=true
      if(last){
        const dx=last.x-e.x
        assert(dx>=-1e-6&&dx<=123*.126,'car jumped or reversed')
        assert(Math.abs(e.curbOffset-last.curbOffset)<7)
        if(last.x>=235&&e.x<235){
          const t=frame.time-(235-e.x)/123
          assert(Math.abs(((t%50+50)%50)-13)<.003,'missed green')
          crossings++
        }
      }
      last=e
    }
    assert(stopped&&signals>1,'missing stop or signal')
    moves++
  }
  const shot=check(w.at(start+183))
  w.at(start+50*DAY)
  assert.deepEqual(visits(w.at(start+183)),shot)
}
assert.equal(seen.size,12)
assert.equal(bays.size,5)
assert.equal(2*crossings,moves)
const w=streets(engine,'1274'),t=39*DAY+62752
const middle=s=>visits(w.at(t+s)).find(e=>e.bay===2)
assert.equal(middle(0).model,5)
assert(middle(1).signaling&&!middle(6).stopped)
assert.equal(middle(33),undefined)
assert(middle(55).braking&&middle(60).stopped)
assert.equal(middle(60).model,10)
console.log('Parking passed',{moves,frames,crossings,seams,bays:bays.size,models:seen.size})
