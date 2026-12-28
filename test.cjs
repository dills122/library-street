'use strict'
const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const engine=vm.runInThisContext(fs.readFileSync('assets/living-timeline.global.js','utf8')+';LivingTimeline')
const make=require('./world.js')
const seeds=['1274','Violet','Snow','Starlight']
const d=(y,m,n)=>(Date.UTC(y,m-1,n)-Date.UTC(2026,10,6))/86400000
const rampKeys=['snow','spring','warm','green','autumn','festive','pumpkins','lanterns','petals','leaves','patio','furniture']
let days=0,midnights=0,months=0,traffic=0,checks=0,replays=0,appearances=0
const weights=c=>{
  const w={winter:0,spring:0,summer:0,thaw:0,maples:0,library:0}
  w[c.previous]+=1-c.phase
  w[c.next]+=c.phase
  return w
}
function verify(f){
  assert(new Set(f.active.map(e=>e.id)).size===f.active.length)
  assert(f.rain+f.snow<=1.000001&&f.snow>=0&&f.rain>=0)
  assert(f.openings.every(x=>x>=0&&x<=1))
  const diners=f.active.filter(e=>e.kind==='meal')
  assert.equal(diners.length,new Set(diners.map(m=>m.table)).size)
  for(const e of f.active){
    assert(e.age>=-.0001&&e.u<=1.0001)
    if(e.kind==='meal')assert.equal(f.openings[e.table],e.outside)
  }
  return f
}
for(const seed of seeds){
  const w=make(engine,seed)
  for(let i=d(2026,2,1);i<d(2031,2,1);i++){
    const c=w.calendar(i+.5)
    assert(Math.abs(Object.values(weights(c)).reduce((a,b)=>a+b)-1)<1e-7)
    for(const k of rampKeys)assert(c[k]>=0&&c[k]<=1,k)
    assert(!(c.festive&&c.patio))
    const before=w.calendar(i-1e-7),after=w.calendar(i+1e-7)
    const a=weights(before),b=weights(after)
    for(const k in a)assert(Math.abs(a[k]-b[k])<1e-5,'plate jump at '+i+' '+k)
    for(const k of [...rampKeys,'sunrise','sunset','lightAt'])assert(Math.abs(before[k]-after[k])<1e-5,'jump at '+i+' '+k)
    midnights++
    if(c.md===101)assert.equal(c.festive,1)
    if(c.md===110)assert.equal(c.festive,0)
    if(c.md===1031)assert.equal(c.lanterns,1)
    if(c.md===1225)assert.equal(c.festive,1)
    if(c.md===229)assert.equal(c.year,2028)
    if(c.md%100===1)months++
  }
  for(let i=d(2026,12,15);i<d(2027,12,15);i++){
    const cal=w.calendar(i+.5)
    const noon=verify(w.at(86400*i+44952,'clear'))
    const evening=verify(w.at(86400*i+66520))
    const wet=verify(w.at(86400*i+44952,'rain'))
    assert.equal(wet.terrace,0)
    assert.equal(noon.rec.off,evening.rec.off)
    if(cal.patio===1)assert.equal(noon.terrace,1)
    if(cal.patio===0)assert.equal(noon.terrace,0)
    if(cal.patio===1){
      const start=i*86400+3600*cal.kitchen
      const openings=[-34,-23,-16,-9,0].map(t=>verify(w.at(start+t,'clear')))
      assert.deepEqual(openings.map(f=>f.openings.filter(v=>v>.99).length),[0,1,2,3,3])
      assert(openings[2].active.some(e=>e.kind==='setup'))
      appearances++
    }
    if(cal.festive===1){
      let t=i*86400+17*3600
      for(let j=0;j<4;j++)t=i*86400+w.calendar(t/86400).lightAt*3600
      const switcher=w.at(t).active.find(e=>e.kind==='switch')
      assert(switcher&&Math.abs(switcher.age-9)<.015)
      appearances++
    }
    days++
  }
  const fresh=make(engine,seed)
  const picks=Array.from({length:120},(_,j)=>Math.floor((j*161107+105.625)*1000)/1000)
  const snapshots=picks.map(t=>JSON.stringify(verify(w.at(t))))
  for(let j=picks.length-1;j>=0;j--){
    assert.equal(JSON.stringify(fresh.at(picks[j])),snapshots[j])
    replays++
  }
  let last=new Map()
  const t=39*86400+62500
  for(let i=0;i<2400;i++){
    const f=verify(w.at(t+i/10))
    const cars=f.active.filter(e=>e.kind==='car')
    for(const lane of [0,1]){
      const row=cars.filter(e=>e.lane===lane).sort((a,b)=>a.x-b.x)
      for(let j=1;j<row.length;j++)assert(row[j].x-row[j-1].x>180)
    }
    for(const e of cars){
      const prev=last.get(e.id)
      if(e.stopped)assert.equal(e.x,e.stop)
      if(!prev)continue
      const diff=(e.x-prev.x)*(e.lane?1:-1)
      assert(diff>=-1e-7&&diff<=(e.lane?15.4:12.5))
      if(e.lane?prev.x<135&&e.x>=135:prev.x>=235&&e.x<235)assert(f.sec%50<23)
    }
    last=new Map(cars.map(e=>[e.id,e]))
    traffic++
  }
  // The year study compresses the landscape clock only. Adjacent frames
  // must retain the same actor identities and their wall-clock ages.
  let actors=new Map()
  for(let n=0;n<=1728;n++){
    const f=verify(w.at(39*86400+62752+n/24,'auto',39+365*n/1728))
    for(const e of f.active)if(actors.has(e.id)){
      assert(Math.abs(e.age-actors.get(e.id)-1/24)<.0011)
    }
    actors=new Map(f.active.map(e=>[e.id,e.age]))
    checks++
  }
}
console.log('Passed',{midnights,months,days,appearances,replays,traffic,yearFrames:checks})
