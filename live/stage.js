// Puts the picture together: Blender's empty city, live figures standing in it, then paint.
import * as T from 'three'
import { Painter } from './paint.js'
import { SUN } from './shade.js'
import { Snow } from './snow.js'
import { Press } from './styles.js'
import { ASPECT, pieces, hidden, whereabouts } from './pieces.js'
import { left } from './season.js'
const VS = 'out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', flat = new T.PlaneGeometry(2, 2), nobody = new T.Camera()
const opt = { depthTest: false, depthWrite: false, blending: T.NoBlending, glslVersion: T.GLSL3 }
const pass = (fragmentShader, uniforms, o = {}) => { const m = new T.Mesh(flat, new T.ShaderMaterial({ ...opt, vertexShader: VS, fragmentShader: 'precision highp float;precision highp sampler2D;in vec2 v;' + fragmentShader, uniforms, ...o })); m.frustumCulled = false; return m }
const HASH = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}'

// how bright to develop the picture: from the average of the whole view, measured afresh every frame on a tiny copy of it. Lean in and the eye settles, most of the way, to what it is looking at
export const METER = 'uniform sampler2D uMeter,uMeterIn;uniform float uMood;float X(){vec2 m=textureLod(uMeter,vec2(.5),9.).rg,n=textureLod(uMeterIn,vec2(.5),9.).rg;float a=m.r/max(m.g,1e-3),b=n.r/max(n.g,1e-3);return .135*exp2(uMood-mix(a,b,.6*min(1.,n.g*1.5)));}'
const SKY = `uniform sampler2D uSky;uniform vec3 uCloud;uniform vec4 uAir;uniform float uHeavy;float bank=0.;vec2 gr(vec2 i){float a=6.2832*h1(i+.37);return vec2(cos(a),sin(a));}float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(gr(i),f),dot(gr(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(gr(i+vec2(0,1)),f-vec2(0,1)),dot(gr(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
float cloud(vec3 d){vec2 q=(d.xy/(max(d.z,0.)+.11)+uAir.z*vec2(.8,-.6))*.62;q+=.35*vec2(gn(q+3.7),gn(q+vec2(9.1,5.3)));float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*gn(q);q=q*2.03+vec2(11.3,7.9);a*=.57;}bank=smoothstep(-.3,.3,s);return smoothstep(.72-.5*uAir.w,.9-.42*uAir.w,.5+s*.95)*.86;}
vec3 sky(vec3 d){float a=acos(clamp(dot(normalize(d.xy),normalize(uSun.xy)),-1.,1.))/3.14159;vec3 s=texture(uSky,vec2(a,sqrt(asin(clamp(d.z,0.,1.))/1.5708))).rgb;float l=dot(s,vec3(.2126,.7152,.0722)),k=cloud(d);s=mix(s,l*uCloud*mix(1.,mix(.86,.34,bank),uHeavy),k);l=dot(s,vec3(.2126,.7152,.0722));s=max(l+(s-l)*uAir.y,0.)*uAir.x;float u=acos(clamp(dot(d,uSun),-1.,1.));return s+uSunlight*(1.-k)*70.*smoothstep(.0105,.0065,u);}`

/** How white a spot is: s from 0, where snow goes first, to 1, where it holds on; a: how thick it lies and how much of it has gone. The same as left() in season.js.
 *  Which spot holds how long: the map of the ground says it for the streets (blender/plow.py), roofs keep it, ledges and cars do not, and steep things hardly at all. In patches */
export const LIES = `uniform vec4 uSnow;uniform float uMelts;
float left(float s,vec2 a){float c=.4-.9*a.x*a.x;return (1.-(1.-a.x)*(1.-a.x))*smoothstep(c,c+.5,s)*smoothstep(-.05,.09,s-1.15*a.y+.1);}
float white(vec3 P,float up){vec2 q=(P.xy-uGround.xy)/uGround.zw,e=abs(q-.5),w=P.xy+P.z*vec2(.7,-.4);float low=step(P.z,.7),s=low>.5?(max(e.x,e.y)<.5?texture(uClear,q).g:.55):up<.8?.25:P.z>10.5?.72:.42,n=.5*ns(w*.42)+.3*ns(w*.97+7.)+.2*ns(w*2.1+3.);return left(clamp(s+.5*(n-.5),.02,.98),uSnow.xy);}`
/** the light on people and cars in a winter without snow, beside that over snow: from the sky overhead, from its sides, from lamps and shops, from the sun by way of what it shines on */
const DIM = [.8, .87, .85, .55]
/** What moves carries a number into the picture, so that the painter knows it from the street: cars and trains from 1, everybody on foot this one, 0 stands still */
export const CROWD = 99, PUSS = 98
const free = (x) => { x.dispose(); x.image.close?.() }
export class Stage {
  constructor(gl, plate, file) {
    this.gl = gl; this.P = plate; this.white = Object.assign(new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), { needsUpdate: true }); this.file = file; this.view = { x: 0, y: 0, w: ASPECT, h: 1 }; this.tiles = new Map(); this.sprites = []; this.knows = new WeakSet(); this.line = []
    const t = plate.turn, e = new T.Vector3(...plate.eye); this.eye = e
    // world (x east, y north, z up) to the whole picture, u to the right and v up, both in picture heights
    const V = new T.Matrix4().set(t[0][0], t[1][0], t[2][0], 0, t[0][1], t[1][1], t[2][1], 0, t[0][2], t[1][2], t[2][2], 0, 0, 0, 0, 1).multiply(new T.Matrix4().makeTranslation(-e.x, -e.y, -e.z)); this.V = V
    this.vp = new T.Matrix4(); const N = 12, F = 6000; this.near = N; this.farther = F
    this.G = { uVP: { value: this.vp }, uEye: { value: e }, uView: { value: new T.Vector4() }, uTime: { value: 0 }, uWind: { value: 1 }, uFog: { value: new T.Vector4(1, 1, 1, 2600) }, uC: { value: [0, 1, 2, 3].map(() => new T.Vector3()) }, uO: { value: [0, 1, 2, 3].map(() => new T.Vector3()) }, uLamp: { value: new T.Vector3() }, uShop: { value: new T.Vector3() }, uBounce: { value: [0, 0, 0, 0, 0, 0] }, uInside: { value: new T.Vector3() }, uOwn: { value: 0 }, uSun: { value: new T.Vector3(0, 0, 1) }, uSunlight: { value: new T.Vector3() }, uCloud: { value: new T.Vector3(1, 1, 1) }, uAir: { value: new T.Vector4(1, 1, 0, .45) }, uHeavy: { value: 0 }, uSky: { value: null }, uOn: { value: null }, uB: { value: null }, uMeter: { value: null }, uMeterIn: { value: null }, uMeterOn: { value: 0 }, uMood: { value: 0 }, uLevel: { value: 0 }, uS0: { value: null }, uS1: { value: null }, uS2: { value: null }, uS3: { value: null }, uL0: { value: null }, uL1: { value: null }, uL2: { value: null }, uTan: { value: new T.Vector2(plate.tan, plate.shift) }, uTurn: { value: new T.Matrix3().set(...t.flat()) },
      uZ: { value: null }, uColor: { value: null }, uShade: { value: null }, uFell: { value: null }, uPlow: { value: 0 }, uSnow: { value: new T.Vector4(1, 0, 0, 1) }, uMelts: { value: 0 }, uDim: { value: new T.Vector4(1, 1, 1, 1) }, uCols: { value: 1 }, uRoad: { value: null }, uClear: { value: null }, uGround: { value: new T.Vector4(-100, -52, 206, 236) }, uHot: { value: null }, uGlow: { value: null }, uScene: { value: null }, uDark: { value: null }, uDay: { value: null }, uNight: { value: 1 }, uGrid: { value: null }, uGridAt: { value: new T.Vector4() }, uMetre: { value: 1 }, uWalls: { value: [new T.Vector3(), new T.Vector3()] }, uDepth: { value: new T.Vector2((F + N) / (F - N), 2 * F * N / (F - N)) } }
    const G = this.G, half = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }
    this.blends = !!gl.getContext().getExtension('EXT_float_blend'); this.A = new T.WebGLRenderTarget(4, 4, { ...half, count: 3 }); Object.assign(this.A.textures[1], { type: T.FloatType, format: T.RGFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.A.textures[2].type = T.UnsignedByteType; G.uFell.value = this.A.textures[2]; this.shade = new T.WebGLRenderTarget(4, 4, half); this.S = new T.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, count: 2 }); this.hot = new T.WebGLRenderTarget(4, 4, { ...half, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.glow = new T.WebGLRenderTarget(4, 4, half); this.G.uGlow.value = this.glow.texture; this.meter = new T.WebGLRenderTarget(128, 128, { ...half, generateMipmaps: true, minFilter: T.LinearMipmapNearestFilter }); this.meterIn = this.meter.clone(); G.uMeter.value = this.meter.texture; G.uMeterIn.value = this.meterIn.texture
    // one piece of the city: its surfaces and how each light reaches them, mixed for this moment. Leaves and light bulbs stir: each looks up its color a little to one side, and that side drifts
    this.piece = (tex, [q, i, j]) => { const m = new T.Mesh(flat, new T.ShaderMaterial({ ...opt, uniforms: { ...G, ...Object.fromEntries('kslwdnc'.split('').map((k, n) => ['t' + k, { value: tex[n] ?? this.white }])), uIn: { value: 1 }, uRect: { value: new T.Vector4(i / q, 1 - (j + 1) / q, 1 / q, 1 / q) } }, vertexShader: 'uniform vec4 uRect,uView;out vec2 v;void main(){v=position.xy*.5+.5;vec2 p=(uRect.xy+v*uRect.zw)*vec2(16./9.,1.);gl_Position=vec4((p-uView.xy)/uView.zw*2.-1.,0.,1.);}',
      fragmentShader: `precision highp float;in vec2 v;uniform sampler2D tk,ts,tl,tw,td,tn,tc,uB,uOn,uRoad,uClear;uniform vec4 uGround;uniform float uPlow;uniform vec4 uRect,uFog;uniform vec3 uC[4],uO[4],uLamp,uShop,uEye,uInside;uniform vec2 uTan;uniform mat3 uTurn;uniform float uTime,uWind,uIn,uMeterOn,uCols;layout(location=0) out vec4 o;layout(location=1) out vec4 oz;layout(location=2) out vec4 fell;${HASH}${SUN}${SKY}${LIES}
vec3 col(vec2 p,float n){float h=.5*uCols/float(textureSize(uB,0).x);return texture(uB,vec2((clamp(p.x,h,1.-h)+n)/uCols,p.y)).rgb;}     // sunlight off snow, off bare ground, and how much of the other light is left without snow: side by side in one picture
vec4 D(vec2 p){return floor(texture(td,p)*255.+.5);}float Z(vec4 d){float k=d.r*32.+floor(d.g/8.);return 16.*exp2(k/8191.*8.);}vec3 un(vec3 x,float c,float t){return (exp2(x*log2(1.+c*t))-1.)/c;}
vec3 ray(vec2 f){return vec3((f.x*2.-1.)*uTan.x,(f.y*2.-1.)*9./16.*uTan.x+2.*uTan.y*uTan.x,-1.);}
float low(vec2 p){return step(uEye.z+(uTurn*ray(uRect.xy+p*uRect.zw)).z*Z(D(p)),.7);}
void main(){if(uIn<1.&&h1(floor(gl_FragCoord.xy))>=uIn)discard;vec4 d=D(v);vec2 full=(uRect.xy+v*uRect.zw)*vec2(16./9.,1.);float z=Z(d),m=floor(d.b/64.),room=0.,per=(16./9.)/(2.*uTan.x*z);
 vec2 w=full/per;float t=uTime,gust=.35+.65*ns(vec2(t*.11,w.x*.02-t*.05));
 vec2 big=vec2(sin(t*.9+w.x*.7+w.y*.23)+.5*sin(t*1.7+w.x*1.3),.35*sin(t*1.1+w.x*.9)),small=vec2(ns(w*2.3+vec2(t*.9,0.))-.5,ns(w*2.3+vec2(7.,t*.8))-.5);
 vec2 off=(big*.045+small*.16)*gust*uWind*per;vec2 p=v+off/(vec2(16./9.,1.)*uRect.zw);vec4 e=D(p);float me=floor(e.b/64.),leaf=(m==1.||me==1.)?1.:0.,bulb=(m==2.||me==2.)?1.:0.;
 if(bulb>0.){p=v+vec2(sin(t*.8+w.x*.4)*.05,sin(t*1.3+w.x*.5)*.03)*uWind*gust*per/(vec2(16./9.,1.)*uRect.zw);e=D(p);}
 if(leaf+bulb>0.&&abs(Z(e)-z)<14.){d=e;z=Z(d);}else p=v;
 vec4 k=texture(tk,p);vec2 at=uRect.xy+p*uRect.zw;vec3 r=ray(at),dir=uTurn*r,c=vec3(0.),dark=vec3(0.);
 if(k.a>.004){vec3 K=k.rgb*k.rgb,S=un(texture(ts,p).rgb,30.,4.),l=texture(tl,p).rgb,g=texture(tn,p).rgb,W=(exp2(texture(tw,p).rgb*log2(961.))-1.)/60.;float id=mod(d.g,8.)*256.+floor(g.b*255.+.5);
  vec3 N=vec3(0.,0.,1.),P=vec3(0.),dim=vec3(1.);if(uMelts>.5||uPlow>0.||uSunlight.r>1e-4){vec2 f=g.rg*2.-1.;N=vec3(f,1.-abs(f.x)-abs(f.y));if(N.z<0.)N.xy=(1.-abs(N.yx))*vec2(N.x>=0.?1.:-1.,N.y>=0.?1.:-1.);N=normalize(N);
  // the depth picture is coarser than the color: slide along the surface to the very spot this pixel shows
  vec2 half_=vec2(textureSize(td,0));vec3 r0=uTurn*ray(uRect.xy+(floor(p*half_)+.5)/half_*uRect.zw);float den=dot(N,dir),zz=abs(den)>.02?z*dot(N,r0)/den:z;if(leaf>0.||abs(zz/z-1.)>.01)zz=z;P=uEye+dir*zz;}
  // Blender's winter lies white on every street. The plow, the salt and the wheels take it off again: down to wet asphalt, with slush where the two meet
  bool street=uPlow>0.&&P.z<.7&&N.z>.75;
  // a twig or a wire is thinner than the pixels: some of the white street behind it is in its color. It has street on both sides
  if(uPlow>0.&&P.z>=.7&&P.z<16.&&dir.z<-.05&&dot(K,vec3(.3,.55,.15))>.08){vec2 u=2./vec2(textureSize(td,0));if(low(p+u*vec2(1,0))*low(p-u*vec2(1,0))+low(p+u*vec2(0,1))*low(p-u*vec2(0,1))+low(p+u*vec2(.7,.7))*low(p-u*vec2(.7,.7))+low(p+u*vec2(.7,-.7))*low(p-u*vec2(.7,-.7))>.5){street=true;P=uEye-dir*uEye.z/dir.z;}}
  if(street){vec2 q=(P.xy-uGround.xy)/uGround.zw;vec2 e=abs(q-.5);if(max(e.x,e.y)<.5){float white=smoothstep(.1,.34,dot(K,vec3(.3,.55,.15))),n=.6*ns(P.xy*1.1)+.4*ns(P.xy*4.7+9.);
   float gone=texture(uClear,q).r-(1.-uPlow)+.24*(n-.5),bare=smoothstep(-.03,.12,gone),slush=smoothstep(-.2,-.02,gone)*(1.-bare);vec3 road=texture(uRoad,q).rgb;road*=road;
   bare*=mix(.72,1.,smoothstep(.2,.52,uPlow+.3*(n-.5)));slush=max(slush,(1.-bare)*smoothstep(-.02,.1,gone));      // while it falls, fresh snow keeps dusting the tracks
   vec3 was=K;K=mix(K,mix(K*vec3(.5,.475,.45),road*mix(.85,1.25,ns(P.xy*.55+3.))+vec3(.011,.012,.014),bare),white*max(bare,slush*.6));W*=K/max(was,1e-3);}}      // what the windows threw on the snow is in the picture already: the asphalt gives back less of it
  // the same winter without snow, mixed in spot by spot
  float shows=0.;if(uMelts>.5){shows=1.-white(P,N.z);if(shows>.003){vec3 B=texture(tc,p).rgb,was=K;B*=B;if(P.z<.7&&N.z>.75)B*=1.-.3*uSnow.z;K=mix(K,B,shows);W*=min(K/max(was,1e-3),vec3(1.5));}vec3 less=mix(col(at,2.),vec3(1.),uSnow.w);S*=less.rgg;dim=less;}
  vec2 lit=texelFetch(uOn,ivec2(int(id),0),0).rg;room=lit.g;float s3=un(l.rrr,30.,4.).r*dim.g,high=smoothstep(.05,.4,S.g+S.b+s3);
  c=K*(S.r*mix(uC[0],uO[0],high)+S.g*mix(uC[1],uO[1],high)+S.b*mix(uC[2],uO[2],high)+s3*mix(uC[3],uO[3],high)+(un(l.ggg,60.,64.).r*uLamp+un(l.bbb,60.,64.).r*uShop)*dim.b)+W*mix(uInside*room,vec3(1.),lit.r);
  if(uSunlight.r>1e-4){float cosn=dot(N,uSun),s=sunAt(P,N,1.),hit=leaf>0.?.42*max(cosn,0.)+.22*max(-cosn,0.)+.16:max(cosn,0.);hit*=room>.5?.05:id<1024.?1.:.4;
   c+=K*uSunlight*(hit*empty+(uMelts>.5?mix(col(at,1.),col(at,0.),uSnow.w):col(at,0.))*(room>.5?.3:1.));dark=K*uSunlight*hit*(empty-s);}
  float stir=1.+leaf*.34*gust*(ns(w*3.1+vec2(t*1.1,-t*.7))-.5),air=exp(-max(z-70.,0.)/uFog.w);c=mix(uFog.rgb,c*stir,air);dark*=stir*air;}
 if(uMeterOn>.5){float solid=step(.5,k.a);o=vec4(log2(max(dot(c,vec3(.2126,.7152,.0722)),1e-5))*solid,solid,0.,1.);oz=vec4(0.);fell=vec4(1.);return;}
 if(k.a<.996){dir=normalize(dir);c=mix(dir.z>0.?sky(dir):uFog.rgb,c,k.a);dark*=k.a;}
 float g=mod(d.b,64.);o=vec4(c,g<.5?0.:(g-1.)/61.*.992+.005);oz=vec4(z,0.,0.,1.);fell=vec4(clamp(1.-dark/max(c,1e-5),0.,1.),1.);} // the shadows of cars and people, apart` })); m.frustumCulled = false; return m }
    this.toScene = pass(`${METER}uniform sampler2D uColor,uZ,uShade,uFell;uniform vec2 uDepth;layout(location=0) out vec4 o;layout(location=1) out vec4 who;void main(){who=vec4(0.);vec4 c=texture(uColor,v);float z=texture(uZ,v).r;o=vec4(c.rgb*texture(uShade,v).rgb*texture(uFell,v).rgb*X(),c.a);gl_FragDepth=clamp((uDepth.x-uDepth.y/z)*.5+.5,0.,1.);}`, G, { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth })
    this.toHot = pass(`uniform sampler2D uScene;out vec4 o;void main(){vec2 p=1./vec2(textureSize(uScene,0));vec3 s=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)s+=clamp(texture(uScene,v+(vec2(i,j)-1.5)*p*1.5).rgb-1.1,0.,14.);o=vec4(s/16.,1.);}`, G)
    // glow, worked out once at half the size; then the color recipe Blender's pictures were finished with, then the painter's own curve backwards so that it lands on these colors
    this.toGlow = pass(`uniform sampler2D uHot;uniform vec4 uView;out vec4 o;
vec3 B(float s){float px=s*float(textureSize(uHot,0).y)/1440./uView.w,l=max(0.,log2(px*.9));vec2 r=px*vec2(1.)/vec2(textureSize(uHot,0));vec3 c=textureLod(uHot,v,l).rgb*.25;for(int i=0;i<8;i++){float a=float(i)*.7854;c+=textureLod(uHot,v+vec2(cos(a),sin(a))*r*(i%2==0?1.:1.7),l).rgb*(i%2==0?.125:.0625);}return c;}
void main(){o=vec4(.10*(.55*B(4.)+.3*B(14.)+.15*B(51.)),1.);}`, G)
    this.develop = pass(`uniform sampler2D uScene,uGlow,uDark,uDay;uniform float uNight;out vec4 o;
vec3 look(sampler2D t,vec3 c){vec3 q=clamp((log2(max(c,1e-6))+12.5)/17.,0.,1.)*32.;float b=floor(min(q.b,31.));vec2 u=vec2((q.r+.5)/1089.,1.-(q.g+.5)/33.);return mix(texture(t,u+vec2(b*33./1089.,0.)).rgb,texture(t,u+vec2((b+1.)*33./1089.,0.)).rgb,q.b-b);}
void main(){vec4 s=texture(uScene,v);vec3 c=s.rgb+texture(uGlow,v).rgb;c=mix(look(uDay,c),look(uDark,c),uNight);c=pow(c,vec3(2.2));float l=dot(c,vec3(.3,.55,.15));c=clamp(mix(vec3(l),c,1./1.14),0.,.992);o=vec4(-log(1.-c)/1.32,s.a);}`, G)
    this.copy = pass('uniform sampler2D uScene;out vec4 o;void main(){o=texelFetch(uScene,ivec2(gl_FragCoord.xy),0);}', G)
    this.plain = pass('uniform sampler2D uScene;out vec4 o;void main(){vec3 c=1.-exp(-max(textureLod(uScene,v,0.).rgb,0.)*1.32);float l=dot(c,vec3(.3,.55,.15));o=vec4(pow(mix(vec3(l),c,1.14),vec3(.4545)),1.);}', { uScene: { value: null } })
    // shadows and pools of light on the ground: soft marks, worked out at the place each pixel really is
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', flat.attributes.position); g.setIndex(flat.index); this.marks = { n: 0, a: new Float32Array(4 * 900), b: new Float32Array(4 * 900), c: new Float32Array(4 * 900) }; for (const k of 'abc') { const q = new T.InstancedBufferAttribute(this.marks[k], 4); q.setUsage(T.DynamicDrawUsage); g.setAttribute('m' + k, q) }
    this.markMesh = new T.Mesh(g, new T.ShaderMaterial({ ...opt, uniforms: G, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, blendEquation: T.AddEquation, transparent: true,
      vertexShader: 'in vec4 ma,mb,mc;uniform mat4 uVP;flat out vec4 a,b,c;void main(){a=ma;b=mb;c=mc;vec2 d=mb.xy-ma.xy;float l=length(d);d=l>1e-3?d/l:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);float r=max(ma.z,mb.z)*1.8;vec2 p=mix(ma.xy,mb.xy,position.x*.5+.5)+d*position.x*r+n*position.y*r;gl_Position=uVP*vec4(p,ma.w+.05,1.);}',
      fragmentShader: `precision highp float;flat in vec4 a,b,c;uniform sampler2D uZ;uniform vec4 uView;uniform vec2 uTan;uniform mat3 uTurn;uniform vec3 uEye,uWalls[2];out vec4 o;void main(){vec2 v=gl_FragCoord.xy/vec2(textureSize(uZ,0)/2);float z=texture(uZ,v).r;vec2 f=uView.xy+v*uView.zw;vec3 r=vec3((f.x*9./16.*2.-1.)*uTan.x,(f.y*2.-1.)*9./16.*uTan.x+2.*uTan.y*uTan.x,-1.);vec3 p=uEye+uTurn*r*z;if(p.z>a.w+.45||p.z<a.w-.7)discard;if(c.w>0.){vec3 k=uWalls[int(c.w+.5)-1];if(dot(k.xy,p.xy)>k.z)discard;}
 vec2 d=b.xy-a.xy;float l2=dot(d,d),t=l2>1e-5?clamp(dot(p.xy-a.xy,d)/l2,0.,1.):0.,w=mix(a.z,b.z,t),q=length(p.xy-a.xy-d*t)/w;float k=exp(-q*q*1.4);
 if(b.w>0.){k*=b.w>1.5?1.:1.-smoothstep(.0,1.,t)*.75;o=vec4(1.-c.rgb*k,1.);}else{k*=smoothstep(0.,.12,t)*(1.-smoothstep(.25,1.,t));o=vec4(1.+c.rgb*k,1.);}}` })); this.markMesh.frustumCulled = false
  }
  // a sharper piece is 66 MB, in winter 81. It goes to the graphics card a little with every picture, or everything would stop for a moment as it arrives. The tools do not wait, and the very first piece goes one sheet after the other, before there are any pictures
  async carry(own, now) { if (this.instant) return own; if (now) { for (const t of own) { this.gl.initTexture(t); await new Promise((r) => setTimeout(r)) } return own } return new Promise((ok) => { own.forEach((t, i) => this.line.push([t, i === own.length - 1 ? () => ok(own) : null])) }) }
  #unload() { for (let room = this.roomy ? 3e7 : 1.5e7; room > 0 && this.line.length;) { const [t, done] = this.line.shift(); room -= t.image.width * t.image.height * 4; this.gl.initTexture(t); done?.() } }
  /** can the graphics card draw this already? If not it is asked to get ready, which it does on the side, and the picture goes on without this for a moment. Building a drawing program can take a graphics card, above all on Windows, half a second in which the whole browser would stand still. The tools wait */
  ok(m, only = false) { if (!m || this.instant || this.knows.has(m.material)) return true; const its = this.gl.properties.get(m.material); if (!its.currentProgram) this.gl.compile(m, nobody); if (!its.currentProgram.isReady()) return false; if (only) return true; its.currentProgram.getUniforms(); its.currentProgram.getAttributes(); /* asked now, while nothing is waiting to be drawn, the answer comes at once */ this.knows.add(m.material); return true }
  /** gets these things ready */
  async warm(things) { const nap = (ms) => new Promise((r) => setTimeout(r, ms)), all = new Set(things.filter((m) => m?.isMesh)); while ([...all].map((m) => this.ok(m, true)).includes(false)) await nap(15) /* any question about one of them would have to wait until the card is through with all */; for (const m of all) if (!this.knows.has(m.material)) { this.ok(m); await nap(0) } }
  /** everything a picture is drawn with. picture: goes through the motions of one; nothing is drawn */
  needs(picture) { const { gl } = this, { render, clear } = gl, all = new Set(); this.instant = true; gl.render = (m) => { all.add(m) }; gl.clear = () => {}; try { picture() } finally { gl.render = render; gl.clear = clear; this.instant = false; this.shader.key = null } return [...all] }
  /** whatever else may come by later: every part of the painter, strokes that travel, falling snow */
  extras() { if (this.P.name === 'winter-view') this.snow ??= new Snow(this.gl, this.G, this.P.tan); return [...Object.values(this), ...this.shader.things, this.snow?.mesh, ...this.shown === 'oil' ? this.strokes : []] }
  /** A drawing program is only finished when it is first used, and all of them in one picture can hold up the whole browser for seconds. So a few small pictures nobody sees come first, each with some programs that are new. picture: draws one and says how long it took */
  async rehearse(picture) { const { gl } = this, render = gl.render, met = new Set(); let some = 3, left, more = true
    gl.render = (m, c) => { const its = gl.properties.get(m.material).currentProgram; if (!met.has(its)) { if (left < 1) { more = true; return } left--; met.add(its) } render.call(gl, m, c) }
    try { while (more) { more = false; left = some; const ms = await picture(); some = ms < 60 ? some * 3 : ms > 250 ? 1 : some } } finally { gl.render = render; this.shader.key = null } }
  /** what ready() is going to ask for, so that it can be on its way before there is a stage. name: of the view, such as winter-view */
  static files = (name) => { const six = [0, 1, 2, 3, 4, 5].map((k) => `s${k}`), of = (v, more) => [...more, ...six, '1-0-0'].map((f) => `${v}/${f}.webp`); return ['color-dark.png', 'color-day.png', `${name}/plate.json`, ...of(name, []), ...name === 'winter-view' ? ['winter/road.webp', 'winter/clear.webp', ...of('bare-view', ['light'])] : []] }
  /** The big drawing programs have nothing to do with what is still on its way. The graphics card can begin with them right now */
  ahead() { if (!this.instant) for (const m of [this.example = this.piece([], [1, 0, 0]), this.toScene, this.toHot, this.toGlow, this.develop, this.markMesh, ...(this.painter(), this.strokes)]) this.ok(m, true) }
  async ready() {
    const { file } = this
    const make = this.make = async (blob, near, raw) => { const t = new T.Texture(await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.needsUpdate = true; t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = near ? T.NearestFilter : T.LinearFilter; if (raw) t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.onUpdate = () => t.image.close?.(); /* the graphics chip has it now */ return t }, tex = async (f, near, raw) => make(new Blob([await file(f)]), near, raw)
    const winter = this.P.name === 'winter-view', { G } = this, try_ = (all) => winter ? Promise.all(all()).catch((e) => { console.warn(String(e)) }) : undefined; this.melts = false
    // winter without snow: only its colors, a file for every piece, and how its light differs. Without them snow lies all winter
    const bareWinter = try_(() => ['light', 's0', 's1', 's2', 's3', 's4', 's5'].map((k) => tex(`bare-view/${k}.webp`))), plowed = try_(() => ['road', 'clear'].map((f) => tex(`winter/${f}.webp`, 0, 1)))
    const whole = Promise.resolve(bareWinter).then((less) => { this.melts = !!less; return this.want(1, 0, 0) }); whole.catch(() => {})
    const [a, b, ...suns] = await Promise.all([tex('color-dark.png', 0, 1), tex('color-day.png', 0, 1), ...[0, 1, 2, 3, 4, 5].map((k) => tex(`${this.P.name}/s${k}.webp`))]), less = await bareWinter ?? [], cols = G.uCols.value = less.length ? 3 : 1; G.uDark.value = a; G.uDay.value = b
    // for the plow: the ground without its snow, and which spot clears when. Without them the streets stay white
    G.uRoad.value = G.uClear.value = this.white; const ground = await plowed; if (ground) [G.uRoad.value, G.uClear.value] = ground; else if (winter) G.uGround.value.set(0, 0, 1e-6, 1e-6)
    // sunlight that has bounced off something first, known for six places of the sun and mixed for where it stands now
    this.bounced = new T.WebGLRenderTarget(suns[0].image.width * cols, suns[0].image.height, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); G.uB.value = this.bounced.texture
    const [light, ...bare] = less, sum = (n) => suns.map((_, k) => `q=texture(${n}${k},p).rgb;c+=2.*q*q*uBounce[${k}];`).join(''); this.mixBounce = pass(`uniform sampler2D ${suns.map((_, k) => 's' + k)}${cols > 1 ? ',light,' + bare.map((_, k) => 'b' + k) : ''};uniform float uBounce[6];out vec4 o;void main(){float n=floor(v.x*${cols}.);vec2 p=vec2(v.x*${cols}.-n,v.y);vec3 c=vec3(0.),q;${cols > 1 ? `if(n>1.5)c=texture(light,p).rgb;else if(n>.5){${sum('b')}}else{${sum('s')}}` : sum('s')}o=vec4(c,1.);}`, { uBounce: G.uBounce, ...Object.fromEntries([...suns.map((t, k) => ['s' + k, { value: t }]), ...bare.map((t, k) => ['b' + k, { value: t }]), ...(light ? [['light', { value: light }]] : [])]) }); await whole
  }
  /** the six pictures of a piece: surface, sky, lamps, windows, and the two that hold numbers. They come one after another in one file, and each begins with RIFF and its own length */
  async whole(f) { const b = await this.file(f), v = new DataView(b), six = []; for (let at = 0; at < b.byteLength;) { const n = at + 12 <= b.byteLength && v.getUint32(at) === 0x52494646 ? 8 + v.getUint32(at + 4, true) : 1 / 0; if (at + n > b.byteLength) break; six.push(new Blob([new Uint8Array(b, at, n)], { type: 'image/webp' })); at += n } if (six.length !== 6) throw new Error(f + ' is damaged')
    const got = await Promise.allSettled(six.map((b, i) => this.make(b, i > 3))), lost = got.find((r) => r.reason); if (!lost) return got.map((r) => r.value); for (const { value: x } of got) if (x) free(x); throw lost.reason }
  /** a piece, and in winter its colors without snow as a seventh picture */
  async both(f, bare) { const get = [this.whole(f)]; if (bare) get.push(this.file(bare).then((b) => this.make(new Blob([b], { type: 'image/webp' }), false)).then((t) => [t])); const got = await Promise.allSettled(get), lost = got.find((r) => r.reason); if (!lost) return got.flatMap((r) => r.value); for (const { value } of got) for (const x of value ?? []) free(x); throw lost.reason }
  /** a piece that is not here yet. One that did not arrive is asked for again after five seconds, then ten, then twenty, up to two minutes */
  ask(k, now = performance.now()) { this.late ??= new Map(); if (this.tiles.has(k) || now < this.late.get(k)?.at) return; this.want(...k.split('-').map(Number), now) }
  async want(q, i, j, now = 0) { const k = [q, i, j].join('-'); if (this.tiles.has(k)) return; this.tiles.set(k, null); let own; try { own = await this.carry(await this.both(`${this.P.same?.[k] ?? this.P.name}/${k}.webp`, this.melts && `bare-view/${k}.webp`), q === 1) }
    catch (e) { this.tiles.delete(k); if (q === 1) throw e; const wait = Math.min(12e4, 2 * (this.late.get(k)?.wait ?? 2500)); this.late.set(k, { wait, at: now + wait }); return console.warn(String(e)) }
    this.late?.delete(k); this.tiles.set(k, { mesh: this.piece(own, [q, i, j]), q, i, j, used: 0, born: q === 1 || this.instant ? -1e9 : performance.now(), own }) }
  #lay(t, clear = 1) { t.mesh.material.uniforms.uIn.value = clear; this.gl.render(t.mesh, nobody) }
  /** which way it is painted: a name from styles.js. Another one shows as soon as the graphics card is ready for it */
  style = 'oil'
  get #way() { if (this.shown !== this.style) { const { paint, style } = this; if (style !== 'oil') this.press ??= new Press(this.gl, paint, this.G, this.S.textures[1]); if ((style === 'oil' ? this.strokes : [...Object.values(this.press), this.press.last[style], paint.pTen, paint.pBlur]).filter((m) => m.isMesh).map((m) => this.ok(m)).every(Boolean)) this.shown = style } return this.shown }
  /** what oil is painted with, also the strokes that travel */
  get strokes() { const { paint } = this; return [...Object.values(paint).filter((m) => m?.isMesh), ...paint.layers.flatMap((L) => [L.m, paint.apart(L).m])] }
  // let go of sharp pieces nobody has looked at for a while. spare: how many to keep all the same
  spare = 9
  tidy(most = this.spare) { const t = [...this.tiles].filter(([, t]) => t && t.q > 1).sort((a, b) => a[1].used - b[1].used); for (const [k, v] of t.slice(0, Math.max(0, t.length - most))) if (this.frame - v.used > 90) { for (const x of v.own) free(x); v.mesh.material.dispose(); this.tiles.delete(k) } }
  // light at street level, measured in the same parts; mixed for the moment into one small picture that people and cars are lit from
  light(parts, h) { const n = h.nx * 5 * h.ny, tex = parts.map((data) => { const four = new Uint16Array(n * 4).fill(15360); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) four[i * 4 + k] = data[i * 3 + k]; const g = new T.DataTexture(four, h.nx * 5, h.ny, T.RGBAFormat, T.HalfFloatType); g.minFilter = g.magFilter = T.NearestFilter; g.needsUpdate = true; return g })
    this.grid = new T.WebGLRenderTarget(h.nx * 5, h.ny, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.G.uGridAt.value.set(h.x0, h.y0, h.nx, h.ny); this.G.uGrid.value = this.grid.texture
    this.mixGrid = pass('uniform sampler2D a,b,w,s0,s1,s2,s3,s4,s5;uniform vec3 uC[4],uLamp,uShop,uSunlight;uniform float uBounce[6],uOwn;uniform vec4 uDim;out vec4 o;void main(){vec3 A=texture(a,v).rgb,B=texture(b,v).rgb;o=vec4(A.r*uC[0]*uDim.x+(A.g*uC[1]+A.b*uC[2]+B.r*uC[3])*uDim.y+(B.g*uLamp+B.b*uShop+texture(w,v).rgb*uOwn)*uDim.z+uSunlight*uDim.w*(' + [0, 1, 2, 3, 4, 5].map((k) => `texture(s${k},v).rgb*uBounce[${k}]`).join('+') + '),1.);}', { ...this.G, a: { value: tex[0] }, b: { value: tex[1] }, w: { value: tex[2] }, ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => ['s' + k, { value: tex[k + 3] }])) }) }
  /** how the snow lies on the ground now: thick, worn and wet, from season.js. Where the pictures without snow are missing it stays */
  snows({ thick, worn, wet }) { const { G } = this, lies = this.melts ? [.2, .42, .5, .55, .72, .8].reduce((a, s) => a + left(s, { thick, worn }) / 6, 0) : this.P.name === 'winter-view' ? 1 : 0; this.lies = lies; G.uSnow.value.set(thick, worn, wet, lies); G.uMelts.value = +(this.melts && (thick < .999 || worn > .001)); if (this.melts) G.uDim.value.set(...DIM.map((d) => d + (1 - d) * lies)) }
  lies = 0
  /** set the light: D from day.js, drift: how far the clouds have moved */
  moment(D, drift) { const { G } = this; D.sky.forEach((c, i) => { G.uC.value[i].set(...c); G.uO.value[i].set(...D.open[i]) }); const k = D.lamps; G.uLamp.value.set(k, .76 * k, .48 * k); G.uShop.value.set(D.shops, .75 * D.shops, .48 * D.shops); G.uBounce.value = D.bounce; G.uInside.value.set(...D.inside); G.uSunlight.value.set(...D.sunlight); G.uFog.value.set(...D.fog); G.uCloud.value.set(...D.cloudlight); G.uAir.value.set(D.skyDim, D.skyRich, drift, D.cloudy); G.uHeavy.value = D.heavy; G.uNight.value = D.dark; G.uMood.value = D.mood; G.uLevel.value = k; G.uOwn.value = D.on[0]; this.D = D
    if (!this.skyTex) { this.skyTex = new T.DataTexture(new Uint16Array(D.row.length / 3 * 4).fill(15360), 24, 24, T.RGBAFormat, T.HalfFloatType); this.skyTex.minFilter = this.skyTex.magFilter = T.LinearFilter; this.onTex = new T.DataTexture(Float32Array.from({ length: D.on.length * 2 }, (_, i) => D.room[i >> 1]), D.on.length, 1, T.RGFormat, T.FloatType); G.uSky.value = this.skyTex; G.uOn.value = this.onTex }
    const a = this.skyTex.image.data; for (let i = 0; i < D.row.length / 3; i++) for (let c = 0; c < 3; c++) a[i * 4 + c] = T.DataUtils.toHalfFloat(D.row[i * 3 + c]); this.skyTex.needsUpdate = true; const o = this.onTex.image.data; for (let i = 0; i < D.on.length; i++) o[i * 2] = D.on[i]; this.onTex.needsUpdate = true }
  /** fine: how many times the brush is halved; sun: how sharp the shadows are, which goes with how much the graphics card can hold. Nothing is built anew for a change of either */
  size(w, h, { fine = 4, sun } = {}) {
    if (sun) { this.shader.size(sun); this.roomy = sun > 2048; this.spare = Math.min(this.most ?? 9, sun > 2048 ? 9 : sun > 1024 ? 5 : 3) }
    this.painter().finest = fine
    this.w = w; this.h = h; this.A.setSize(w, h); this.S.setSize(w, h); this.shade.setSize(w >> 1, h >> 1); this.hot.setSize(w >> 2, h >> 2); this.glow.setSize(w >> 1, h >> 1); this.paint.size(w, h, 1); this.plain.material.uniforms.uScene.value = this.paint.scene.texture
  }
  painter() { if (!this.paint) { this.paint = new Painter(this.gl, { msaa: 0 }); const P = this.paint; P.finish = 'layered'; P.u.uFolk.value = P.u.uWho.value = this.S.textures[1]; P.u.uShop.value.set(9, 9, 9.1, 9.1) } return this.paint }
  whereabouts(p) { return whereabouts(this.P, p) }
  look(view) { this.view = view; const { V, near: n, farther: f, P } = this, sx = ASPECT / view.w, sy = 1 / view.h, k = 1 / P.tan
    // sideways: (x/-z/tan*.5+.5)*16/9 is the place in the whole picture; upward the same with the lens shift
    const m = new T.Matrix4().set(k * sx, 0, -((ASPECT / 2 - view.x) / view.w * 2 - 1), 0, 0, k * ASPECT * sy, 2 * P.shift * ASPECT * sy - ((.5 - view.y) / view.h * 2 - 1), 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0); this.vp.multiplyMatrices(m, V); this.G.uMetre.value = k * ASPECT * sy * (this.h ?? 1080) / 2; this.G.uView.value.set(view.x, view.y, view.w, view.h) }
  /** how high the ground is that marks are made on: 0 is the street */
  floor = 0
  /** marks made indoors stay there: 0 is out in the open, 1 and 2 are behind the garage's front wall and its back one. walls: each one's way out, and how far that way the floors go */
  behind = 0
  walls(list) { list.forEach(({ o, n }, i) => this.G.uWalls.value[i].set(...n, n[0] * o[0] + n[1] * o[1] - .97)) }
  /** a soft dark mark from (x0,y0) to (x1,y1), r0 and r1 wide */
  shadow(x0, y0, x1, y1, r0, r1, c, w = 1) { this.#mark(x0, y0, x1, y1, r0, r1, w, c) }
  beam(x0, y0, x1, y1, r0, r1, c) { this.#mark(x0, y0, x1, y1, r0, r1, -1, c) }
  #mark(x0, y0, x1, y1, r0, r1, w, c) { const f = (this.fade ?? 1) * (this.here ?? 1); if (f < 1) c = c.map((v) => v * f); const M = this.marks, i = 4 * M.n++; if (M.n > 899) { M.n--; return } M.a.set([x0, y0, r0, this.floor], i); M.b.set([x1, y1, r1, w], i); M.c.set([c[0], c[1], c[2], this.behind], i) }
  /** what moves, for the painter: cars and trains by their boxes, and people as soon as they are too big to be done in small dabs */
  #movers(live) {
    const out = [], put = (id, x, y, up, most, corners) => { const at = corners.map((p) => this.whereabouts(p)), X = at.map((p) => p[0]), Y = at.map((p) => p[1]), [ax, ay] = this.whereabouts([x, y, up + .6]); if (X.every((v) => v > -9 && v < 9)) out.push({ id, x: ax, y: ay, most, from: [Math.min(...X), Math.min(...Y)], to: [Math.max(...X), Math.max(...Y)] }) }
    for (const { mover: m } of live) if (m) { const c = Math.cos(m.d), s = Math.sin(m.d), { min: a, max: b } = m.box, q = []; for (const x of [a.x, b.x]) for (const y of [a.y, b.y]) for (const z of [a.z, b.z]) q.push([m.x + x * c - y * s, m.y + x * s + y * c, z + (m.z ?? 0)]); put(m.id, m.x, m.y, m.z ?? 0, .5, q) }
    for (const p of this.people ?? []) { const [, a] = this.whereabouts([p.x, p.y, p.z ?? 0]), [, b] = this.whereabouts([p.x, p.y, (p.z ?? 0) + 1.75]); if (Math.abs(b - a) / this.view.h * this.h > 45) put(CROWD, p.x, p.y, p.z ?? 0, .17, [[-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 1, 0], [-1, -1, 2.2], [1, -1, 2.2], [-1, 1, 2.2], [1, 1, 2.2]].map(([x, y, z]) => [p.x + x * .9, p.y + y * .9, (p.z ?? 0) + z])) }
    // the cat is a small thing, and wants a small brush
    if (this.puss) { const { x, y, z } = this.puss, [, a] = this.whereabouts([x, y, z]), [, b] = this.whereabouts([x, y, z + .45]); if (Math.abs(b - a) / this.view.h * this.h > 11) put(PUSS, x, y, z - .4, .035, [-1, 1].flatMap((u) => [-1, 1].flatMap((v) => [0, 1].map((w) => [x + u * .7, y + v * .7, z + w * .7])))) }
    return out
  }
  draw(time, things, painted = true) {
    const lit = this.grid && this.ok(this.mixGrid), way = this.#way; if (!this.instant) things = things.filter((m) => [m, m.twin].map((q) => this.ok(q)).every(Boolean) && (lit || m.hangs)) // whoever is not ready to be drawn comes in a moment
    const { gl, G, view } = this, go = (m, t) => { gl.setRenderTarget(t); gl.render(m, nobody) }; gl.autoClear = false; G.uTime.value = time; this.#unload()
    // sharper pieces as you come closer
    const has = this.has ??= new Set(this.P.tiles.map((t) => t.join('-'))), beat = performance.now(), show = [], done = new Set(); this.frame = (this.frame ?? 0) + 1; this.missing = false
    for (const k of pieces(view, this.h / view.h / 1440, has)) { const t = this.tiles.get(k); if (t) { t.used = this.frame; t.clear = Math.min(1, (beat - t.born) / 700); show.push([k, t]); if (t.clear === 1) done.add(k) } else { this.missing = true; if (t === undefined) this.ask(k, beat) } }
    if (this.frame % 60 === 0) this.tidy()
    this.shader.update(this.sunDir, G); G.uSun.value.set(...this.sunDir); this.shader.movers(things.map((m) => m.twin), G.uSunlight.value.x > 1e-4 && this.sunDir[2] > 0); if (lit) go(this.mixGrid, this.grid); go(this.mixBounce, this.bounced)
    const V0 = G.uView.value.clone(); G.uView.value.set(0, 0, ASPECT, 1); G.uTime.value = 0; G.uMeterOn.value = 1; const whole = this.tiles.get('1-0-0'); gl.setRenderTarget(this.meter); this.#lay(whole); G.uView.value.copy(V0); gl.setRenderTarget(this.meterIn); this.#lay(whole); G.uMeterOn.value = 0; G.uTime.value = time
    gl.setRenderTarget(this.A); for (const [k, t] of show) if (!hidden(k, view, done)) this.#lay(t, t.clear)
    G.uColor.value = this.A.textures[0]; G.uZ.value = this.A.textures[1]
    const M = this.marks; for (const k of 'abc') { const a = this.markMesh.geometry.getAttribute('m' + k); a.clearUpdateRanges(); a.addUpdateRange(0, M.n * 4); a.needsUpdate = true } this.markMesh.geometry.instanceCount = M.n; const cc = gl.getClearColor(new T.Color()), ca = gl.getClearAlpha(); gl.setRenderTarget(this.shade); gl.setClearColor(0xffffff, 1); gl.clear(true, false, false); if (M.n) gl.render(this.markMesh, nobody); gl.setClearColor(cc, ca); G.uShade.value = this.shade.texture
    const live = things.filter((m) => !m.hangs), movers = painted && way === 'oil' && things.length ? this.#movers(live) : null, street = () => { gl.setRenderTarget(this.S); gl.clear(true, true, false); gl.render(this.toScene, nobody); for (const m of things) if (m.hangs) gl.render(m, nobody) }
    // oil: the street without anybody, and without their shadows, is kept aside and painted first
    if (movers) { this.S0 ??= new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }); if (this.S0.width !== this.w || this.S0.height !== this.h) this.S0.setSize(this.w, this.h); G.uFell.value = G.uShade.value = this.white; street(); G.uScene.value = this.S.texture; go(this.copy, this.S0); G.uScene.value = null; G.uShade.value = this.shade.texture }
    G.uFell.value = this.A.textures[2]; street()
    for (const m of live) gl.render(m, nobody)
    G.uScene.value = this.S.texture; go(this.toHot, this.hot); G.uHot.value = this.hot.texture; go(this.toGlow, this.glow); go(this.develop, this.paint.scene); if (movers) { G.uScene.value = this.S0.texture; go(this.develop, this.paint.bare()) } G.uScene.value = null
    this.paint.u.uNight.value = G.uNight.value; this.paint.u.uZ.value = G.uZ.value; this.paint.u.uVeil.value = .8 * this.D.grey * (1 - this.D.snow); this.paint.folk = things.length > 0; if (painted && way !== 'oil') this.press.draw(way, this.paint, view, this.lies > .45); else if (painted) this.paint.draw(view, null, time, undefined, undefined, movers); else go(this.plain, null); if (this.D.snow > .001 && this.ok((this.snow ??= new Snow(gl, G, this.P.tan)).mesh)) this.snow.draw(this.D.snow, this.D.dark, this.h)
  }
}
