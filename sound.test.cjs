'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const read=name=>fs.readFileSync(name,'utf8')
const {streetLevels,firstScore,scores,seamless,streetRecordings}=vm.runInNewContext(
  ['brush.js','sound.js','assets/soundbank.js'].map(read).join('\n')+
  '\n;({streetLevels,firstScore,scores,seamless,streetRecordings})')
const engine=vm.runInThisContext(read('assets/living-timeline.global.js')+';LivingTimeline')
const make=require('./world.js')

for(const id of [...scores.map(s=>s.id),'city','terrace','roll','rain','rail']){
  const data=Buffer.from(streetRecordings[id],'base64')
  assert(data.length>10000&&data.toString('ascii',0,3)==='ID3',id)
}
for(const [hour,id] of [[0,'glass'],[5.99,'glass'],[6,'day'],[15.99,'day'],[16,'evening'],[21.99,'evening'],[22,'glass']]){
  assert.equal(scores[firstScore(hour)].id,id)
}

// Use artificial stereo samples to check the wrap point without a browser.
function createBuffer(numberOfChannels,length,sampleRate){
  const channels=Array.from({length:numberOfChannels},()=>new Float32Array(length))
  return {numberOfChannels,length,sampleRate,getChannelData:i=>channels[i]}
}
const source=createBuffer(2,1000,100)
for(let i=0;i<1000;i++){
  source.getChannelData(0)[i]=i/1000
  source.getChannelData(1)[i]=-i/1000
}
const loop=seamless({createBuffer},source,2)
assert.equal(loop.length,800)
for(const ch of [0,1]){
  const a=source.getChannelData(ch),b=loop.getChannelData(ch)
  assert.equal(b[0],a[800])
  assert(Math.abs(b[799]-b[0])<.002)
  assert.deepEqual(b.subarray(200),a.subarray(200,800))
}

const empty={time:60,hour:12,rain:0,snow:0,active:[]}
const car={kind:'car',speed:140,lane:1,x:240}
const sample=(event,extra={},moving=true)=>streetLevels({...empty,...extra,active:[event]},moving)
const left=sample(car),right=sample({...car,x:1432})
assert(left.lanes[0]>left.lanes[4]&&right.lanes[4]>right.lanes[0])
assert(left.pan[0]<0&&right.pan[4]>0)
const far=sample({...car,lane:0})
assert(Math.abs(left.pan[0])>Math.abs(far.pan[0]))
assert(left.lanes[0]>far.lanes[0])
const centered=sample({...car,x:836})
assert.equal(centered.pan[2],0)
assert(centered.lanes[2]>Math.max(...right.lanes))
for(let x=210;x<1480;x+=10){
  const here=sample({...car,x}),after=sample({...car,x:x+10})
  const i=here.lanes.indexOf(Math.max(...here.lanes))
  assert(after.pan[i]>=here.pan[i]&&after.pan[i]-here.pan[i]<.02)
}
assert(sample(car,{snow:1}).lanes[0]<left.lanes[0])
assert(sample(car,{hour:2}).city<left.city)
assert(!sample(car,{hour:2}).rail)
for(const silent of [sample({...car,stopped:true}),sample({...car,speed:0}),sample({...car,kind:'curb',stopped:true}),sample(car,{},false)]){
  assert(silent.lanes.every(v=>v===0))
}
const table={kind:'meal',pair:true,outside:1}
assert(sample(table).terrace>sample(table,{rain:1}).terrace)
assert.equal(sample({...table,outside:0}).terrace,0)
const enter={kind:'side',toDoor:true,age:14.4,length:15}
assert.equal(sample(enter).door,enter)
assert.equal(sample(enter,{},false).door,null)

let frames=0,walkers=0,doors=0
for(const seed of ['1274','Grand River','Campus Martius','Woodward']){
  const world=make(engine,seed)
  for(let d=0;d<366;d++){
    const t=d*86400+(d*13873)%86400+.67
    const f=world.at(t)
    const before=JSON.stringify(f.active)
    const levels=streetLevels(f,true)
    assert.deepEqual(streetLevels(f,true),levels)
    assert.equal(JSON.stringify(f.active),before)
    for(const v of [levels.city,levels.terrace,levels.rain,levels.snow])assert(v>=0&&v<=1)
    assert(levels.lanes.every(n=>n>=0&&n<=1.28))
    assert(levels.pan.every(n=>n>=-.91&&n<=.91))
    assert(streetLevels(f,false).lanes.every(n=>n===0))
    if(levels.walker){
      assert(Number.isInteger(levels.walker.step))
      walkers++
    }
    if(levels.door)doors++
    frames++
  }
}
assert(walkers>0&&doors>0)
console.log('Sound, loop seams, scores and street activity passed',{frames,walkers,doors})
