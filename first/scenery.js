'use strict'
// Seasonal background compositor. A different exposure threshold at each
// patch of ground keeps a single dissolve from washing across the buildings.
// Static registration is shared across dates, with no animation history.
function landscape(plates){
  const surface=(w,h)=>{
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    return el.getContext('2d')
  }
  // All six seasonal plates share the same five painted vehicles. A single
  // clean curb patch covers just their silhouettes and shadows, before actors.
  let curb
  function clearCurb(q){
    if(!curb){
      curb=surface(W,H)
      const a=curb
      a.beginPath()
      for(const [x,y,w,h] of [[496,638,186,81],[689,614,157,84],[910,599,155,73],[1390,544,160,82],[1569,532,147,76]]){
        a.save();a.translate(x,y);a.rotate(-.095)
        a.moveTo(-w*.52,3);a.lineTo(-w*.44,-h*.28)
        a.lineTo(-w*.26,-h*.53);a.lineTo(w*.36,-h*.53)
        a.lineTo(w*.52,-h*.18);a.lineTo(w*.52,h*.38)
        a.lineTo(w*.34,h*.55);a.lineTo(-w*.39,h*.55);a.lineTo(-w*.52,h*.3);a.closePath()
        a.restore()
      }
      a.shadowColor='#000';a.shadowBlur=8;a.fill()
      a.shadowBlur=0;a.globalCompositeOperation='source-in';a.drawImage(plates.empty,0,0,W,H)
    }
    back.drawImage(curb.canvas,0,0)
    // Keep a little of the snowbank or leaf litter where each car used to be.
    back.save();back.globalAlpha=q.snow
    back.lineCap='round';back.strokeStyle='#d7e0f4bd';back.lineWidth=2.2
    back.beginPath()
    for(let i=0;i<380;i++){
      const x=383+i*3.35,y=685-x*.098
      if(x>1002&&x<1300||noise(i*3)<.16)continue
      back.moveTo(x,y);back.lineTo(x+3.5,y-noise(i)*2.4)
    }
    back.stroke()
    back.globalAlpha=q.leaves*.85;back.fillStyle='#da862e'
    for(let i=0;i<130;i++){
      const x=384+noise(145+i)*1266
      back.fillRect(x,685-x*.098+noise(i*7)*8,1+noise(i)*3,1.5)
    }
    back.restore()
  }
  const cols=558,rows=314
  const back=surface(W,H),incoming=surface(W,H),mask=surface(cols,rows)
  const pixels=mask.createImageData(cols,rows)
  const centre=new Float32Array(cols*rows),radius=new Float32Array(cols*rows)
  let phaseKey='',pair=''
  const blend=(a,b,x)=>a+(b-a)*x
  function field(x,y,seed){
    const u=Math.floor(x),v=Math.floor(y),a=smooth(0,1,x-u),b=smooth(0,1,y-v)
    const ix=u+v*1259+seed
    return blend(blend(noise(ix),noise(ix+1),a),blend(noise(ix+1259),noise(ix+1260),a),b)
  }
  function map(q){
    const melting=q.previous==='winter',wintry=melting||q.next==='winter'
    const key=Math.floor(q.pattern*7701)
    for(let i=0;i<centre.length;i++){
      const x=i%cols*W/cols,y=Math.floor(i/cols)*H/rows
      const park=smooth(705,782,y+.093*x)
      const roof=smooth(0,10,y-671-abs(x-1125)*.53)
      const crown=park*(1-roof)
      const sidewalk=smooth(508,560,y+.082*x)*(1-smooth(638,688,y+.082*x))
      const small=field(x/9,y/8,key+37)-.5
      const medium=field(x/40,y/29,key)-.5
      const large=field(x/180,y/116,key+551)-.5
      let threshold=.5,range=.33
      if(wintry){
        // Snow settles first on the park and roofs and melts first on stone.
        const drift=.31*small+.32*medium+.24*large+.14*sidewalk-.065*park-.08*roof
        threshold+=(melting?-1:1)*drift
        range=.17
      }else{
        // Branch clusters and their leaves change before the ground below.
        const falling=q.next==='library'||q.next==='maples'
        threshold+=crown*(.31*small+.29*medium+.36*large+(falling?-.07:0))
        threshold+=sidewalk*(.12*large+.08*medium)
        range-=crown*.168
        // Avoid an umbrella or chair disappearing in little pieces.
        if(x>970&&x<1211&&y>439&&y<567){
          threshold=.52+.08*Math.floor((x-970)/80)
          range=.105
        }
      }
      centre[i]=clamp(threshold,range,1-range)
      radius[i]=.5/range
    }
  }
  // Register the snowy and bare facades once each, then reuse them.
  const elevations={}
  function elevation(id){
    if(elevations[id])return elevations[id]
    const ctx=surface(W,450),img=plates[id]
    for(let x=0;x<W;x++){
      const {sill,source}=facadeColumn(x)
      ctx.drawImage(img,x,0,1,source,x,0,1,70)
      ctx.drawImage(img,x,source,1,sill-source,x,70,1,sill-70)
    }
    return elevations[id]=ctx.canvas
  }
  function paint(ctx,id){
    ctx.globalCompositeOperation='source-over'
    ctx.drawImage(plates[id],0,0,W,H)
    if(id!=='winter'&&id!=='library')master(ctx)
    ctx.drawImage(elevation(id==='winter'?'winter':'library'),0,0)
  }
  function master(ctx){
    // Use one master for the masonry and 1274 windows in snow-free months.
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,354)
    ctx.lineTo(1224,399);ctx.lineTo(641,436);ctx.lineTo(251,454)
    ctx.lineTo(86,389);ctx.lineTo(0,361);ctx.closePath()
    ctx.clip();ctx.drawImage(plates.library,0,0,W,H)
    ctx.restore()
  }
  return q=>{
    const id=[q.previous,q.next,q.pattern].join('/')
    const p=Math.round(2048*q.phase)
    const key=id+'/'+p+'/'+Math.round(q.leaves*255)
    if(phaseKey===key)return back.canvas
    phaseKey=key
    paint(back,q.previous)
    if(p>0&&q.previous!==q.next){
      if(pair!==id){map(q);pair=id}
      const a=p/2048
      for(let i=0,j=3;i<centre.length;i++,j+=4){
        const v=(a-centre[i])*radius[i]+.5
        pixels.data[j]=v<=0?0:v>=1?255:255*v*v*(3-2*v)
      }
      mask.putImageData(pixels,0,0)
      paint(incoming,q.next)
      incoming.globalCompositeOperation='destination-in'
      incoming.drawImage(mask.canvas,0,0,W,H)
      back.drawImage(incoming.canvas,0,0)
    }
    clearCurb(q)
    back.canvas.paintKey=key
    return back.canvas
  }
}
