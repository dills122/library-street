'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const engine=vm.runInThisContext(fs.readFileSync('assets/living-timeline.global.js','utf8')+';LivingTimeline')
const road=require('./road.js'),world=require('./world.js')
const near=(a,b,tol=1e-7)=>assert(Math.abs(a-b)<tol, a+' != '+b)
let samples=0,turns=0,positions=0,worst=Infinity
// Tire contact and foreshortening, checked along the entire lane.
let previousWidth=Infinity,previousTail=0
for(let x=0;x<=1672;x+=2){
  const view=road.view(x),travel=road.distance(x)
  near(road.screenX(travel),x)
  const front=view(46,0,0),back=view(-46,0,0)
  for(const off of [-113,-46,0,46]){
    const [u,v]=view(off,0,0)
    near(v,road.ground(u))
    near(u,road.screenX(travel+off))
    assert(view(off,0,30)[1]<v)
  }
  const w=front[0]-back[0],tail=x-view(0,55,0)[0]
  assert(w<previousWidth&&tail>previousTail)
  previousWidth=w;previousTail=tail
  positions++
}
// Tightest legal headway at the signal, including the largest rear overhang
// (bus) and fastest follower. Span entry, acceleration, cruise and exit.
for(let i=0;i<5;i++){
  const slow={launch:101+5*i,cruise:145,rise:5}
  const fast={launch:116+5*i,cruise:153,rise:3.4}
  for(let frame=0;frame<2130*60/123;frame++){
    slow.age=frame/60;fast.age=slow.age-(4.1-.93)
    road.drive(slow);road.drive(fast)
    if(fast.age>=0){
      const gap=road.view(slow.x)(-154,72,0)[0]-road.view(fast.x)(80,0,0)[0]
      assert(gap>0,'following vehicle reached the bus')
      worst=Math.min(worst,gap)
    }
  }
}
// Timed passes through two engine seams per seed. Seek elsewhere and back
// and compare the complete set of rightbound drivers at the original time.
const cars=f=>f.active.filter(e=>e.kind==='car'&&e.lane===1)
for(const seed of ['1274','Snow','Violet','Starlight']){
  const w=world(engine,seed),start=39*86400+62752
  const initial=cars(w.at(start))
  let previous=new Map()
  for(let n=0;n<8000;n++){
    const t=start+n/20,active=cars(w.at(t))
    for(const car of active){
      const last=previous.get(car.id)
      const origin={...car,age:0},end={...car,age:car.length}
      road.drive(origin);road.drive(end)
      assert(origin.x< -100&&end.x>1850,'appeared inside painting')
      assert(car.speed>=101&&car.speed<=153)
      if(!last)continue
      const step=(car.age-last.age)
      const velocity=(car.travel-last.travel)/step
      assert(velocity>=last.speed-1e-5&&velocity<=car.speed+1e-5)
      if(last.travel<=0&&car.travel>0){
        const crossing=(car.t0+355/123)%50
        assert(crossing>=0&&crossing<23)
        turns++
      }
      samples++
    }
    previous=new Map(active.map(car=>[car.id,car]))
  }
  assert.deepEqual(cars(w.at(start)),initial)
}
assert(turns>100)
console.log('Road passed',{positions,samples,turns,minimumBusClearance:worst.toFixed(1)})
