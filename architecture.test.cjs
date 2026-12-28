'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const read=name=>fs.readFileSync(name,'utf8')
const {facadeY,entrances,visitPose,W}=vm.runInNewContext(
  read('brush.js')+'\n'+read('architecture.js')+'\n;({facadeY,entrances,visitPose,W})')
const engine=vm.runInThisContext(read('assets/living-timeline.global.js')+';LivingTimeline')
const make=require('./world.js')

// Each source column remains ordered and meets the unmodified street.
for(let x=0;x<W;x++){
  assert.equal(facadeY(x,0),0)
  let last=0
  for(let y=1;y<=450;y++){
    const v=facadeY(x,y)
    assert(v>last&&Math.abs(v-y)<=21.001)
    last=v
  }
  assert.equal(last,450)
  assert.equal(facadeY(x,585),585)
}
for(const [x,y,end,bottom] of [[250,84,649,76],[654,116,1082,110]]){
  const slope=(facadeY(end,bottom)-facadeY(x,y))/(end-x)
  assert(slope<-.04&&slope>-.085)
}

let count=0,frames=0
const covered=new Set()
for(const seed of ['1274','Iris','Willow','Walnut']){
  const world=make(engine,seed)
  for(const d of [0,52,150,252,335]){
    for(let sec=57600;sec<61200;sec+=30){
      const {active,cal}=world.at(d*86400+sec)
      for(const e of active){
        if(!e.toDoor)continue
        const key=e.fromDoor?e.a:e.b,door=entrances[key]
        assert(door)
        covered.add([key,e.fromDoor,e.pair].join('/'))
        count++
        const pose=(s,partner)=>visitPose({...e,age:e.fromDoor?s:e.length-s},cal.furniture,partner)
        if(e.pair){
          const first=pose(.6,false),second=pose(.6,true)
          assert.equal(first.seconds>0,e.fromDoor)
          assert.equal(second.seconds>0,!e.fromDoor)
        }
        for(const partner of e.pair?[false,true]:[false]){
          let prev=pose(0,partner)
          assert.equal(prev.seconds,0)
          assert.equal(prev.x,door.x)
          assert(prev.y<door.y)
          const edge=pose(e.length,partner)
          assert.equal(edge.x,e.fromDoor?e.b:e.a)
          assert.equal(edge.clear,1)
          for(let i=1;i<=96;i++){
            const s=i/24,p=pose(s,partner)
            assert(Number.isFinite(p.x+p.y))
            assert(p.clear>=prev.clear&&p.clear<=1)
            assert(Math.hypot(p.x-prev.x,p.y-prev.y)<3,'jump at '+key)
            if(p.clear<1&&p.y<=door.y)assert(Math.abs(p.x-door.x)<door.half,'missed jamb at '+key)
            if(p.seconds<.6)assert.equal(p.back,!e.fromDoor)
            prev=p
            frames++
          }
          const replay=pose(1,partner)
          pose(5,partner)
          assert.deepEqual(pose(1,partner),replay)
        }
      }
    }
  }
}
assert.equal(covered.size,Object.keys(entrances).length*4)
console.log('Facade and thresholds passed',{count,frames,routes:covered.size})
