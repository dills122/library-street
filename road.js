'use strict'
// Camera calibration in painting pixels. The near lane recedes to the same
// point as the double yellow line. Distance runs along the road from the light.
const libraryRoad=(()=>{
  const k=.000074, light=135
  const screenX=d=>light+d/(1+k*d)
  const distance=x=>(x-light)/(1-k*(x-light))
  const ground=x=>831-.102*x
  function drive(actor){
    // Keep the existing crossing instant and light order. Each driver
    // accelerates smoothly from the intersection before reaching cruise speed.
    const t=actor.age-355/123
    const {launch,cruise,rise}=actor
    const u=Math.min(1,Math.max(0,t/rise))
    const gain=cruise-launch
    const travel=launch*t+gain*(rise*u*u*u*(1-.5*u)+Math.max(0,t-rise))
    actor.travel=travel
    actor.speed=launch+gain*u*u*(3-2*u)
    actor.x=screenX(travel)
  }
  // Local coordinates are length along the lane, depth away from the
  // viewer, and height above the asphalt. The origin is the near tire line.
  function view(x){
    const y=ground(x), scale=1-k*(x-light)
    const depth=.26+(x-836)*.000302, pitch=.000302*(y-(ground(light)-.102/k))
    return function project(l,d,h){
      const z=scale/(1+scale*(k*l+.000302*d-.000114*h))
      return [x+z*(scale*l-depth*d+.000114*(x-836)*h),
              y+z*(-.102*scale*l-pitch*d-(.932-.000114*(y-471))*h)]
    }
  }
  return {screenX,distance,ground,drive,view}
})()
if(typeof module!=='undefined')module.exports=libraryRoad
