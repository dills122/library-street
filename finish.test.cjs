'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const read=name=>fs.readFileSync(name,'utf8')
const {streetNight,paintStyle,pastelAmount}=vm.runInNewContext(
  ['brush.js','patio.js','finish.js'].map(read).join('\n')+
  '\n;({streetNight,paintStyle,pastelAmount})')
const engine=vm.runInThisContext(read('assets/living-timeline.global.js')+';LivingTimeline')
const make=require('./world.js')

assert.equal(paintStyle(null,null),'afterglow')
assert.equal(paintStyle('legacy','soft-pastel'),'soft-pastel')
assert.equal(paintStyle('gouache','soft-pastel'),'gouache')
assert.equal(paintStyle('soft-pastel','gouache'),'soft-pastel')
assert.equal(paintStyle('afterglow','gouache'),'afterglow')
assert.equal(paintStyle('toString','none'),'afterglow')
for(const seed of ['1274','Iris']){
  const world=make(engine,seed)
  for(let day=0;day<366;day++){
    let previous=.6
    for(let minute=0;minute<=1440;minute+=5){
      const night=streetNight({cal:world.calendar(day+minute/1440),hour:minute/60})
      const p=pastelAmount('afterglow',night)
      assert.equal(pastelAmount('gouache',night),0)
      assert.equal(pastelAmount('soft-pastel',night),1)
      if(minute===0||minute===1440)assert.equal(p,.60)
      if(minute===720)assert.equal(p,.18)
      assert(p>=.18&&p<=.60)
      assert(minute<=720?p<=previous:p>=previous)
      assert(Math.abs(p-previous)<.04)
      previous=p
    }
  }
}
console.log('Three finishes, saved and shared choices, 732 Detroit sunrise and sunset cycles passed')
