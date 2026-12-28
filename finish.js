'use strict'
// The finish belongs to the viewer. It never feeds the clock or the seed.
function paintStyle(link,saved){
  const names=['afterglow','gouache','soft-pastel']
  return names.includes(link)?link:names.includes(saved)?saved:'afterglow'
}
function pastelAmount(style,night){
  if(style==='gouache')return 0
  if(style==='soft-pastel')return 1
  return .18+.42*clamp(night)
}

// A dry brush map is laid down once, from the architecture of the autumn plate.
// RG stores the pull towards each brush centre, B the paint ridges and A the paper.
function makeGround(base){
  const surface=document.createElement('canvas')
  surface.width=W;surface.height=H
  const q=surface.getContext('2d',{willReadFrequently:true})
  q.drawImage(base,0,0,W,H)
  const paper=q.getImageData(0,0,W,H).data
  const field=new Uint8ClampedArray(W*H*4)
  const luma=new Float32Array(W*H)
  let n=1274
  function rand(){n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  for(let p=0;p<luma.length;p++){
    const i=p<<2
    luma[p]=.3*paper[i]+.6*paper[i+1]+.1*paper[i+2]
    field[i]=field[i+1]=field[i+2]=128
    field[i+3]=rand()*255
  }
  const texture=new Float32Array(W*H)
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x
    texture[i]=(luma[i]*4+luma[i-1]+luma[i+1]+luma[i-W]+luma[i+W])*.125
  }
  for(let j=0;j<71000;j++){
    const x=5+Math.floor(rand()*(W-10)),y=5+Math.floor(rand()*(H-10)),p=y*W+x
    const dx=texture[p+3]-texture[p-3],dy=texture[p+W*3]-texture[p-W*3]
    const edge=Math.min(1,Math.hypot(dx,dy)/90)
    const road=y>540-x*.077&&y<868-x*.08
    let angle=edge>.24?Math.atan2(-dx,dy):road?-.095:Math.floor(rand()*4)*Math.PI/4-.07
    angle+=(rand()-.5)*(.69-.39*edge)
    const vx=Math.cos(angle),vy=Math.sin(angle)
    const len=(5+rand()*11)*(1-.42*edge),r=(1.9+rand()*3.1)*(1-.34*edge)
    const tone=rand()-.5, bend=(rand()-.5)*.42, phase=rand()*6
    const a=Math.ceil(Math.abs(len*vx)+Math.abs(vy*r)+1),b=Math.ceil(Math.abs(len*vy)+Math.abs(vx*r)+1)
    for(let v=Math.max(-b,-y);v<=b&&v+y<H;v++)for(let u=Math.max(-a,-x);u<=a&&x+u<W;u++){
      const across=(v*vx-u*vy)/r,along=(u*vx+v*vy)/len
      const k=across+along*along*bend
      if(Math.abs(k)>1.08||Math.abs(along)>1.12)continue
      const i=((y+v)*W+x+u)*4
      const fibre=field[i+3]/255
      const lobe=k*k*k*k+along*along*along*along
      if(lobe>1.15+.19*(fibre-.5))continue
      const line=Math.sin(k*r*2.08+phase+.25*along)
      const opacity=.83*Math.min(1,(1.26-lobe)*2.55)*(.93+.07*line)
      const old=1-opacity
      field[i]=field[i]*old+(128-u*7.6)*opacity
      field[i+1]=field[i+1]*old+(128-v*7.6)*opacity
      field[i+2]=field[i+2]*old+(128+tone*135+line*31+29*k)*opacity
    }
  }
  return new Uint8Array(field.buffer)
}

const vertexShader=`#version 300 es
out vec2 coord;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 coord=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`
const paintShader=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D scene, ground;
uniform float chalkShare;
in vec2 coord;
out vec4 outputColor;
const vec2 size=vec2(${W}.,${H}.);
vec3 paint(vec2 p){return texture(scene,p/size).rgb;}
vec4 board(vec2 p){return texture(ground,p/size);}
float lum(vec3 c){return dot(c,vec3(.273,.609,.118));}
vec3 vivid(vec3 c,float s){return mix(vec3(lum(c)),c,s);}
float fibers(vec2 p){return board(p).a-.5;}
float pigment(vec2 p){return board(p).b-.5;}
float hot(vec3 c){return smoothstep(.06,.38,c.r-c.b)*smoothstep(.26,.84,c.r);}
vec3 four(vec2 p,float r){
 vec2 v=vec2(r,.41*r);
 return .25*(paint(p+v)+paint(p-v)+paint(p+vec2(v.y,-v.x))+paint(p+vec2(-v.y,v.x)));
}
vec3 halo(vec2 p){
 vec3 glow=vec3(0.);
 vec2 a=vec2(1.,0.);
 for(int i=0;i<14;i++){
   float r=2.8+float(i)*1.18;
   vec3 c=paint(p+a*r);
   glow+=c*(hot(c)*.9+smoothstep(.61,1.,lum(c))*.24);
   a=mat2(-.73737,.67549,-.67549,-.73737)*a;
 }
 return glow/14.;
}
vec3 keepEdge(vec3 origin,vec3 mark,float limit){
 vec3 d=mark-origin;
 return origin+d*inversesqrt(1.+dot(d,d)/(limit*limit));
}
vec3 finish(vec2 p,vec3 base) {
 vec4 f=board(p);
 float grain=f.a-.5,bristle=f.b-.5;
 float tooth=fibers(p*vec2(.67,.8));
 vec2 path=(f.rg-vec2(.502))*33.55;
 float lineY=p.y+p.x*.086;
 float people=smoothstep(456.,540.,lineY)*(1.-smoothstep(858.,924.,lineY));
 float vig=smoothstep(.23,.75,length((p/size-.5)*vec2(1.,.87)));
 vec2 shake=vec2(grain, tooth);
 float b=lum(base);
 vec3 near=four(p,1.72);
 vec3 middle=four(p,4.4);
 vec3 wide=four(p,8.8);
 float local=lum(near);
 float grad=lum(near-middle);
 float warm=hot(near);
 vec3 c=base;
 vec3 bloom=halo(p);
 if(chalkShare<1.){
    // Opaque broken colour. Paint further across large planes, less at street level.
    vec2 centre=p+path*(.78-.22*people)+shake*.65;
    vec3 stroke=.62*paint(centre)+.38*four(centre,1.54);
    vec3 chunk=keepEdge(near,stroke,.39-.12*people);
    vec3 coat=mix(near,chunk,.88);
    vec3 drag=paint(p+path*.27);
    c=mix(coat,mix(drag,base,.32),.25+.18*people);
    c=vec3(.026,.035,.039)+c*vec3(1.04,.986,.877);
    c=vivid(c,1.25);
    float y=lum(c);
    c+=mix(vec3(-.032,.012,.021),vec3(.068,.017,.001),smoothstep(.13,.85,y));
    c+=vec3(.045,.037,.021)*warm+vec3(1.,.65,.41)*grad*.24;
    float ridge=pigment(p+vec2(0.,1.3))-bristle;
    c+=(bristle*.228+grain*.031+ridge*.096)*(.44+.87*y);
    c+=bloom*vec3(.21,.18,.12);
    c-=vig*.033;
 }
 if(chalkShare>0.){
    vec3 under=c;
    // Soft chalk catches the tooth of the paper. Lamplight blooms into the blue.
    vec3 fog=mix(middle,wide,.54);
    vec3 chalk=mix(near,paint(p+path*.53+shake*1.37),.57);
    c=mix(mix(chalk,fog,.36),base,.26+.14*people);
    float y=lum(c);
    vec3 shadow=vec3(.10,.124,.253);
    vec3 lavender=vec3(.545,.523,.723);
    vec3 light=vec3(1.,.836,.722);
    vec3 sky=mix(mix(shadow,lavender,smoothstep(.07,.6,y)),light,smoothstep(.45,.9,y));
    c=mix(vivid(c,1.32),sky,.43);
    c+=bloom*vec3(.62,.32,.18)+warm*vec3(.163,.080,-.012);
    float chalkDust=grain*.097+tooth*.073+bristle*.133;
    vec2 diagonal=vec2(.66*p.x+.55*p.y,.78*p.y-.92*p.x)*.72+vec2(5.,330.);
    float scuff=fibers(fract(diagonal/size)*size);
    c+=vec3(.95,.89,1.)*(chalkDust+.064*scuff)*(.68+.69*y);
    c+=vec3(.093,.051,.049)*smoothstep(.09,.25,b-local);
    c+=vec3(.095,.04,.035)*smoothstep(.14,.56,y)*(1.-vig);
    c-=vig*vec3(.065,.054,.037);
    c=mix(clamp(under,0.,1.),clamp(c,0.,1.),chalkShare);
 }
 return clamp(c,0.,1.);
}
void main(){
 vec2 p=coord*size;
 vec3 c=paint(p);
 outputColor=vec4(mix(c,finish(p,c),.92),1.);
}`

function brushRenderer(target,sourceCanvas,base){
 const gl=target.getContext('webgl2',{antialias:false,alpha:false,depth:false,preserveDrawingBuffer:true})
 if(!gl)return null
 const program=gl.createProgram()
 for(const [kind,code] of [[gl.VERTEX_SHADER,vertexShader],[gl.FRAGMENT_SHADER,paintShader]]){
  const s=gl.createShader(kind);gl.shaderSource(s,code);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=n=>gl.getUniformLocation(program,n)
 function texture(unit,name,data){
   const t=gl.createTexture()
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   for(const w of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
   gl.uniform1i(loc(name),unit)
 }
 texture(1,'ground',makeGround(base))
 texture(0,'scene',null)
 const weight=loc('chalkShare')
 return share=>{
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,sourceCanvas)
   gl.uniform1f(weight,share)
   gl.drawArrays(gl.TRIANGLES,0,3)
 }
}

// Keep a simpler, softly tinted painting available on devices without WebGL.
// One fixed paper texture covers all three choices, even during context loss.
function paperRenderer(ctx){
  const paper=document.createElement('canvas')
  paper.width=W;paper.height=H
  const pen=paper.getContext('2d')
  const pixels=pen.createImageData(W,H)
  let n=1274
  for(let i=0;i<pixels.data.length;i+=4){
    n=(Math.imul(1664525,n)+1013904223)>>>0
    const v=n>>>24
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v
    pixels.data[i+3]=26
  }
  pen.putImageData(pixels,0,0)
  return share=>{
    ctx.save()
    ctx.globalCompositeOperation='soft-light'
    ctx.fillStyle='rgba(249,151,58,'+(.43*(1-share))+')'
    ctx.fillRect(0,0,W,H)
    ctx.fillStyle='rgba(159,119,244,'+(.47*share)+')'
    ctx.fillRect(0,0,W,H)
    ctx.globalAlpha=.54+.46*share
    ctx.drawImage(paper,0,0)
    ctx.restore()
  }
}

// The source stays a 2D canvas, so the scene never depends on GPU availability.
// Swap only the display surface on context loss, then re-upload a fresh frame.
function streetFinish(source,base,onDisplay){
  const target=source.cloneNode(false)
  let render,paper
  function usePaper(){
    paper??=paperRenderer(source.getContext('2d'))
    render=paper
    onDisplay(source)
  }
  function prepare(){
    try{
      render=brushRenderer(target,source,base)
      if(render)onDisplay(target)
      else usePaper()
    }catch(error){
      console.warn('Using the canvas painting.',error)
      usePaper()
    }
  }
  target.addEventListener('webglcontextlost',event=>{event.preventDefault();usePaper()})
  target.addEventListener('webglcontextrestored',prepare)
  prepare()
  return (style,night)=>{
    const share=pastelAmount(style,night)
    try{render(share)}
    catch(error){
      console.warn('Using the canvas painting.',error)
      usePaper()
      render(share)
    }
  }
}
