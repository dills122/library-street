'use strict'
// All scenery is sampled by civil day, including the fractional part.
// Daily plans expose the same phase from either side of midnight.
const DETROIT_ZERO=Date.UTC(2026,10,6)
const DAY_MS=86400000
const seasonDay=(year,mmdd)=>(Date.UTC(year,Math.floor(mmdd/100)-1,mmdd%100)-DETROIT_ZERO)/DAY_MS
const easeYear=(a,b,v)=>{
  const f=Math.max(0,Math.min(1,(v-a)/(b-a)))
  return f*f*(3-2*f)
}
function libraryCalendar(seed,hash){
  const calendar=new Map()
  function date(d){
    if(calendar.has(d))return calendar.get(d)
    const stamp=new Date(DETROIT_ZERO+d*DAY_MS)
    const year=stamp.getUTCFullYear(),m=stamp.getUTCMonth(),n=stamp.getUTCDate()
    const md=(m+1)*100+n
    const day=mmdd=>seasonDay(year,mmdd)
    const roll=k=>hash(seed+'/calendar/'+year+'/'+k)
    const offset=k=>Math.floor(roll(k)*7)-3
    const season=d<day(315)+offset('thaw')?'winter':d<day(525)+offset('leaf')?'spring':
      d<day(925)+offset('maples')?'summer':d<day(1204)+offset('frost')?'autumn':'winter'
    const changes=[
      [216,320,'thaw','melt'],[328,421,'spring','bloom'],[507,610,'summer','leaf'],
      [904,1009,'maples','colour'],[1016,1110,'library','fall'],
      [1117,1129,'thaw','sweep'],[1129,1215,'winter','snow']
    ]
    let previous='winter',next='winter',lo=0,hi=1
    for(const [a,b,plate,k] of changes){
      // The last two transitions meet at exactly the same instant.
      const shift=k==='sweep'||k==='snow'?offset('frost'):offset(k)
      lo=day(a)+shift;hi=day(b)+shift
      if(d<lo)break
      if(d<hi){next=plate;break}
      previous=next=plate
    }
    const thanksgiving=22+(4-new Date(Date.UTC(year,10,1)).getUTCDay()+7)%7
    const holidayYear=year-(m===0?1:0)
    const accent=hash(seed+'/lights/'+holidayYear)
    const start=m===0?day(101)-45:day(1100+thanksgiving)+1.36+accent*.25
    const finish=m===0?day(104)+accent:day(1231)+5
    const monthly=xs=>xs[m]+(xs[(m+1)%12]-xs[m])*(n-1)/new Date(Date.UTC(year,m+1,0)).getUTCDate()
    const sunset=monthly([17.15,17.8,18.4,20.02,20.53,21.05,21.22,20.88,20.08,19.22,17.65,17.02])
    const sunrise=monthly([8,7.8,7.2,7.25,6.4,5.95,6,6.37,6.97,7.47,7.51,7.68])
    const kitchen=10.7+hash(seed+'/service/'+d)*.64
    const lightAt=sunset-.42+hash(seed+'/switch/'+d)*.28
    const result=Object.freeze({season,year,md,accent,sunset,sunrise,kitchen,lightAt,
      close:(stamp.getUTCDay()===5||stamp.getUTCDay()===6?22.65:21.65)+.28*hash(seed+'/close/'+d),
      previous,next,lo,hi,start,finish,thanksgiving,pattern:roll('patterns')})
    calendar.set(d,result)
    if(calendar.size>16)calendar.delete(calendar.keys().next().value)
    return result
  }
  function at(clock){
    const d=Math.floor(clock),q=clock-d,today=date(d),tomorrow=date(d+1)
    const {previous,next,lo,hi,start,finish,year,thanksgiving}=today
    const day=mmdd=>seasonDay(year,mmdd)
    const ease=(a,b)=>easeYear(a,b,clock)
    const interval=(a,b,c,e)=>ease(day(a),day(b))*(1-ease(day(c),day(e)))
    const lerp=k=>today[k]+q*(tomorrow[k]-today[k])
    const phase=previous===next?0:Math.max(0,Math.min(1,(clock-lo)/(hi-lo)))
    const share=key=>(previous===key?1-phase:0)+(next===key?phase:0)
    const snow=share('winter')
    const warm=share('summer'),green=warm+share('spring')+share('maples')
    const festive=ease(start,start+2.1)*(1-ease(finish,finish+2.2))
    const patio=interval(415,419,1015,1019)
    const pumpkins=interval(930,1004,1100+thanksgiving-2,1100+thanksgiving)
    const lanterns=interval(1021,1023,1101,1102)
    const petals=interval(410,417,511,519)
    const leaves=interval(924,1015,1110,1125)
    return {...today,sunrise:lerp('sunrise'),sunset:lerp('sunset'),lightAt:lerp('lightAt'),
      phase,snow,warm,green,festive,patio,pumpkins,lanterns,petals,leaves,
      spring:share('spring'),autumn:share('maples'),furniture:green+share('library')}
  }
  return {date,at}
}
if(typeof module!=='undefined')module.exports=libraryCalendar
