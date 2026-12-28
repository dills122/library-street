'use strict'
// Coordinates in the 1672 × 941 paintings. The shop lintels and street stay
// fixed. Each vertical remains vertical. All seasons share this perspective.
function facadeColumn(x){
  const sill=Math.round(x<250?350+.4*x:450-.069*(x-250))
  const lift=clamp((x-738)*.043,-21,21)
  // Meet at an integer destination row so adjacent strips never leave a seam.
  return {sill,source:70+lift}
}
function facadeY(x,y){
  const {sill,source}=facadeColumn(x)
  if(y>=sill)return y
  if(y<source)return 70*y/source
  return 70+(sill-70)*(y-source)/(sill-source)
}

// Keep world.js's original route keys and timings. Map their endpoints to
// clear portions of the painted doors, including the gap beside the patio.
const entrances={
  329: {x:332,y:598,half:22},
  550: {x:696,y:564,half:10},
  760: {x:967,y:537,half:9},
  1000:{x:1116,y:523,half:11,aisle:16},
  1140:{x:1294,y:503,half:13},
  1430:{x:1493,y:482,half:12}
}
function sidewalkY(x,offset,furniture){
  const apron=smooth(893,978,x)*(1-smooth(1190,1265,x))
  return 660-.104*x+offset-max(0,260-x)*.74+apron*furniture*16
}
function visitPose(e,furniture,partner=false){
  // Parameterize both directions outwards from the same threshold. Pairs
  // take turns in the recess before resuming their side-by-side walk.
  const exit=e.fromDoor,door=entrances[exit?e.a:e.b],edge=exit?e.b:e.a
  const stagger=e.pair ? .72 : 0
  const delay=partner===exit?stagger:0
  const seconds=max(0,(exit?e.age:e.length-e.age)-delay)
  const lane=sidewalkY(door.x,e.offset,furniture)
  const crossing=clamp((lane-door.y+9)/23,1.25,2.1)
  const turn=crossing-.64,elapsed=max(0,seconds-turn)
  // Accelerate into the horizontal leg while the depth motion eases out.
  const travel=elapsed<.64?elapsed*elapsed/1.28:elapsed-.32
  const u=clamp(travel/(e.length-stagger-turn-.32))
  const depth=clamp(seconds/crossing)
  const clear=smooth(0,1,depth)
  const aisle=(door.aisle||0)*furniture
  const x=mix(door.x+aisle*smooth(.10,.83,depth),edge,u)
  const y=mix(door.y-8,sidewalkY(x,e.offset+(partner?6:0),furniture),clear)
  return {x,y,door,dir:Math.sign(e.b-e.a),clear,seconds,back:!exit&&depth<.83}
}
