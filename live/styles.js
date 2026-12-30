// Other ways to paint the same moment. Oil is laid on stroke by stroke in paint.js; these three work on the whole sheet at once: first flat shapes, then lines where forms end, then paper and pigment.
// Paper, dots and wobble belong to the canvas, not to the window, so they stay put while people walk and move along when you look around.
import * as T from 'three'
export const STYLES = { oil: 'Oil', ink: 'Ink and watercolor', print: 'Screenprint', gouache: 'Gouache' }
/** a style by its name, or oil */
export const styleNamed = (name) => Object.hasOwn(STYLES, name ?? '') ? name : 'oil'
/** how to paint: what the address asks for (?style=ink), else what was chosen here last time */
export const chosen = (search, last) => { const s = new URLSearchParams(search).get('style'); return styleNamed(Object.hasOwn(STYLES, s ?? '') ? s : last) }
/** the address with that style in it; oil needs no word */
export const withStyle = (search, name) => { const q = new URLSearchParams(search); if (name === 'oil') q.delete('style'); else q.set('style', name); const s = String(q); return s && '?' + s }
export const after = (name) => { const all = Object.keys(STYLES); return all[(all.indexOf(name) + 1) % all.length] }
/** The grain of the paper keeps its size on the screen while you lean in: it is drawn at two sizes, one twice the other, and near is how much of the finer one shows */
export const grainAt = (h) => { const z = Math.log2(1 / h), k = Math.floor(z + 1e-9); return { scale: 2 ** k, near: Math.max(0, Math.min(1, z - k)) } }

const TONE = 'vec3 tone(vec3 c){c=1.-exp(-max(c,0.)*1.32);float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.14);return pow(clamp(c,0.,1.),vec3(.4545));}'
const COMMON = `precision highp float;in vec2 v;uniform sampler2D uTone,uFlat,uLine,uTen,uFolk,uZ;uniform vec4 uView,uGrain;uniform vec2 uPx;uniform float uNight,uSize,uWhite;out vec4 o;
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
float hash(vec2 p){p=fract(p*vec2(.12334,.45621));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
// how far away the city is here, in metres; the sky is beyond 3500
float away(vec2 at){return textureLod(uZ,at,0.).r;}
vec2 sheet(){return uView.xy+v*uView.zw;}
// noise with n grains to the height of the window, whatever part of the canvas that is
float grain(float n){vec2 p=sheet()*n*uGrain.x;return mix(soft(p),soft(p*2.+17.3),uGrain.y);}
float cloudy(float n){return .55*grain(n)+.3*grain(n*2.1)+.15*grain(n*4.3);}
vec2 along(vec2 at){vec3 t=texture(uTen,at).xyz;float a=.5*atan(-2.*t.z,-(t.x-t.y)+1e-9);return vec2(cos(a),sin(a));}
vec3 rich(vec3 c,float k){float l=lum(c);return clamp(mix(vec3(l),c,k),0.,1.);}`
const VS = 'out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', quad = new T.PlaneGeometry(2, 2), nobody = new T.Camera()

// Flat shapes. Around every spot eight wedges are looked at, and the calmest ones give the color: so areas go even and edges stay sharp. Small people, signs and windows are looked at closely, bare walls broadly
const FLAT = `uniform float uBroad;void main(){vec4 t=texture(uTen,v);float folk=max(max(texture(uFolk,v).r,texture(uFolk,v+vec2(3.,0.)/uPx).r),max(texture(uFolk,v-vec2(3.,0.)/uPx).r,texture(uFolk,v+vec2(0.,3.)/uPx).r));
float R=uSize*mix(uBroad,2.2,max(smoothstep(.04,.34,t.a),step(.5,folk)));vec2 d=along(v),n=vec2(-d.y,d.x),k=R/uPx;float lod=max(0.,log2(R*.34));vec3 mid=textureLod(uTone,v,lod*.6).rgb,sum=vec3(0.);float all=0.;
for(int i=0;i<8;i++){float a=float(i)*.785398;vec3 m=mid*.5,q=mid*mid*.5;float w=.5;for(int j=0;j<6;j++){float r=j<1?.34:j<3?.66:1.,b=a+(j==1?.24:j==2?-.24:j==3?.3:j==4?-.3:0.);vec2 e=vec2(cos(b)*1.25,sin(b)*.8)*r;vec3 c=textureLod(uTone,v+(d*e.x+n*e.y)*k,lod).rgb;float g=1.2-.5*r;m+=c*g;q+=c*c*g;w+=g;}
 m/=w;q=abs(q/w-m*m);float s=1./(1e-5+pow(dot(q,vec3(1.)),2.));sum+=m*s;all+=s;}
 // what went missing on the way, like the small letters of a sign, is put back by hand
 vec3 c=sum/all,own=textureLod(uTone,v,.4).rgb;float lost=abs(lum(own)-lum(c))/(.25+lum(c));o=vec4(mix(c,own,.9*smoothstep(.06,.18,lost)),1.);}`
// Lines: across the direction a form runs, is this spot darker than what lies around it? And does the ground fall away behind it?
const EDGE = `float L(vec2 p){return sqrt(lum(textureLod(uTone,p,0.).rgb)+.004);}float D(vec2 p){return 1./max(1.,textureLod(uZ,p,0.).r);}
void main(){vec2 d=along(v),n=vec2(-d.y,d.x)/uPx*uSize;float a=0.,b=0.,wa=0.,wb=0.;for(int i=-5;i<=5;i++){float x=float(i)*.9,ga=exp(-x*x/(2.*.85)),gb=exp(-x*x/(2.*3.6)),l=L(v+n*x);a+=l*ga;b+=l*gb;wa+=ga;wb+=gb;}
 float dog=b/wb-a/wa,z=D(v),far=0.;for(int i=1;i<=2;i++){vec2 e=n*float(i)*1.3;far=max(far,abs(D(v+e)+D(v-e)-2.*z)/z);}o=vec4(clamp(dog*4.+.5,0.,1.),smoothstep(.05,.3,far),0.,1.);}`
// ... and drawn along that direction, so that they come out as strokes of a pen and not as pepper
const DRAWN = `void main(){vec2 s=texture(uLine,v).rg*1.;float w=1.;for(int k=0;k<2;k++){vec2 p=v,d=along(v)*(k==0?1.:-1.);for(int i=1;i<=7;i++){vec2 e=along(p);if(dot(e,d)<0.)e=-e;d=e;p+=d/uPx*uSize*1.1;float g=exp(-float(i*i)/22.);s+=texture(uLine,p).rg*g;w+=g;}}s/=w;o=vec4(s.x,s.y,0.,1.);}`

const INK = `void main(){vec2 at=sheet();float big=cloudy(5.)-.5,mid=cloudy(26.)-.5,tooth=grain(620.)-.5,fine=grain(330.)-.5,z=away(v),sky=step(3500.,z);
 // the brush goes over a drawing that is already there, and not quite inside its lines
 vec2 slip=vec2(cloudy(13.)-.5,cloudy(14.7)-.5)*9.*uSize/uPx;vec3 c=texture(uFlat,v+slip).rgb,wide=textureLod(uTone,v+slip,4.5).rgb;float l=lum(c);
 // night is thinned with water too, or the paper could not shine through: dark tones are lifted, light ones keep their color
 c=rich(c,1.38);c=1.-pow(1.-c*.985,vec3(mix(1.42,1.75,uNight)));c=mix(c,vec3(lum(c)),-.12);
 // pigment gathers at the edge of a wash and in the hollows of the paper, and thins where the water stood
 float rim=clamp((lum(wide)-l)*1.5,0.,.3),thin=1.+.62*big+.46*mid+rim+.34*fine*smoothstep(.98,.35,l)+.16*tooth;vec3 wash=exp(log(clamp(c,.03,1.))*clamp(thin,.3,2.));
 vec3 paper=vec3(.972,.948,.895)*(1.+.035*tooth+.02*fine);vec3 q=paper*mix(vec3(1.),wash,.96);
 vec2 e=texture(uLine,v+(vec2(soft(at*90.*uGrain.x),soft(at*90.*uGrain.x+9.))-.5)*1.6*uSize/uPx).rg;
 // the pen presses less on what is far away
 float press=(.66+.55*cloudy(22.))*mix(1.,.30,smoothstep(150.,900.,z)),line=max(smoothstep(.525,.60,e.x)*.95,smoothstep(.12,.5,e.y)*.85)*press*(1.-.35*smoothstep(.1,.4,tooth))*(1.-sky*.6);
 q=mix(q,mix(vec3(.105,.125,.175),vec3(.16,.13,.24),uNight),clamp(line,0.,.94));o=vec4(q,1.);}`

const PRINT = `
const vec3 PAPER=vec3(.955,.912,.815);
float cut(float x,float at,float w){return smoothstep(at-w,at+w,x);}
// how much of a dot is ink at this spot of the screen, for a tone from 0 to 1
float dots(float t,float n,float turn){vec2 p=sheet()*n*uGrain.x;float c=cos(turn),s=sin(turn);p=mat2(c,-s,s,c)*p;vec2 a=fract(p)-.5,b=fract(p*2.)-.5;float ra=length(a),rb=length(b),r=sqrt(clamp(t,0.,1.))*.72,w=uPx.y>0.?n/uPx.y*.9:.1;return mix(1.-smoothstep(r-w,r+w,ra),1.-smoothstep(r-w*2.,r+w*2.,rb),smoothstep(.35,.65,uGrain.y));}
float step2(float x,float at,float band,float n,float turn){float t=clamp((at-x)/band+.5,0.,1.);return t<=0.?0.:t>=1.?1.:dots(t,n,turn);}
vec3 look(vec2 off){return texture(uFlat,v+off*uSize/uPx).rgb;}
// how strongly a color leans: to red, to yellow, to green, beside how bright it is
vec3 lean(vec3 c){float l=lum(c);vec3 d=(c-l)/(l+.08);return vec3(d.r-max(d.g,d.b),min(d.r,d.g)-d.b,d.g-max(d.r,.35*d.b));}
// where between red and green a warm color lies: brick is near 0, gold past a half, leaves past 1
float turn(vec3 c){return c.r-c.b>.02?(c.g-c.b)/(c.r-c.b):c.g>c.b?2.:0.;}
void main(){float n=uNight,g=grain(520.)-.5,worn=cloudy(60.),sky=step(3500.,away(v));vec3 A=look(vec2(0.)),B=look(vec2(1.6,-1.1)),C=look(vec2(-1.3,1.4)),K=look(vec2(.6,.8)),b=lean(mix(B,textureLod(uTone,v+vec2(1.6,-1.1)*uSize/uPx,2.8).rgb,.5)),c=lean(C);
 float lift=mix(.92,.62,n),la=pow(lum(A),lift),lb=pow(lum(B),lift),lc=pow(lum(C),lift),lk=pow(lum(K),lift),cool=clamp((A.b-A.r)/(lum(A)+.08),0.,.6),round_=lum(textureLod(uTone,v,5.5).rgb);
 // a printer cuts his screens by eye: what is darker than the wall around it goes a step darker, or a window in the shade would be lost
 float near_=lum(textureLod(uTone,v,4.5).rgb),bold=(1.-sky)*mix(1.,.45,n);la+=bold*.9*(lum(A)-near_);lk+=bold*1.1*(lum(K)-near_);
 vec3 light=mix(vec3(.64,.765,.785),vec3(.37,.475,.635),n),blue=mix(vec3(.225,.395,.52),vec3(.155,.235,.41),n),brick=mix(vec3(.775,.315,.20),vec3(.66,.265,.22),n),gold=vec3(.935,.675,.235),green=mix(vec3(.40,.585,.47),vec3(.19,.37,.36),n),key=mix(vec3(.085,.12,.175),vec3(.055,.075,.15),n),blush=vec3(.905,.63,.545);
 // six screens, one ink each, light ones first. Where two inks meet the lower one shows through
 vec3 q=PAPER;float shade=step2(la-cool*mix(.34,.10,n)*(1.-sky*.35),mix(.60,mix(.77,.62,uWhite*(1.-sky)),n),mix(.13,.16,n),150.,.35);shade=mix(shade,step2(-cool,mix(-.13,-.02,n),.20,150.,.35),sky*(1.-n));q=mix(q,light,shade);
 float dusk=sky*n,rose=step2((A.b-A.r)/(lum(A)+.08),-.03,.16,150.,.35);q=mix(q,mix(light,blush,rose),dusk);
 float hb=turn(B),hc=turn(C),sun=cut(lc,mix(.44,.60,n),.03);
 float br=cut(b.r,mix(.19,.38,n),.03)*(1.-cut(lb,.88,.02))*(1.-cut(hb,.48,.04)*sun)*(1.-sky);q=mix(q,brick,br);
 float gr=max(cut(c.z,.055,.012),cut(hc,1.02,.03)*cut(c.y,.30,.03))*(1.-cut(lc,.90,.02))*(1.-sky)*(1.-br);q=mix(q,green,gr);
 float ye=cut(c.y,mix(.40,.42,n),.04)*cut(hc,.48,.04)*sun*(1.-br)*(1.-gr)*(1.-sky);q=mix(q,gold,ye);
 float deep=step2(la,mix(.40,.50,n),mix(.13,.14,n),150.,.35)*(1.-ye);q=mix(q,mix(blue,q*blue*mix(1.75,2.2,n),max(br,gr)),deep);
 // lamps and lit windows are the bare paper, warmed
 float lit=n*cut(lum(A),.70,.02)*cut(lum(A)-round_,.10,.02)*(1.-sky);q=mix(q,vec3(1.,.93,.73),lit);
 vec2 e=texture(uLine,v+vec2(.7,.5)*uSize/uPx).rg;float far=smoothstep(200.,1100.,away(v)),k=step2(lk,mix(.185,.165,n),.05,300.,.35);k=max(k,smoothstep(.55,.60,e.x)*(1.-.6*far));k=max(k,smoothstep(.25,.45,e.y)*.9*(1.-.65*far)*(1.-n*.4));k*=1.-.10*smoothstep(.66,.74,worn);q=mix(q,key,k*(1.-sky*.7));
 q*=1.+.045*g;o=vec4(q,1.);}`

const GOUACHE = `void main(){float a=cloudy(30.)-.5,b=cloudy(33.)-.5,tooth=grain(560.)-.5,sky=step(3500.,away(v));vec2 slip=vec2(a,b)*7.*uSize/uPx;vec3 c=texture(uFlat,v+slip).rgb;
 // a tin of paint holds only so many mixtures: the light goes in steps, soft at their borders
 float l=lum(c),N=mix(7.,8.,uNight),x=l*N,f=fract(x),st=(floor(x)+smoothstep(.36,.64,f))/N;c*=(mix(l,st,.88)+.012)/(l+.012);l=lum(c);c=rich(c,mix(1.55,1.45,uNight));
 // light is mixed warm and shade cool, with white in everything: nothing is black and nothing shines
 float s=1.-smoothstep(.18,.62,l);c*=mix(vec3(1.045,1.,.93),vec3(.95,.99,1.15),s*(1.-.4*uNight));c=mix(vec3(.12,.125,.20),vec3(.99,.968,.915),pow(clamp(c,0.,1.),vec3(mix(.80,.74,uNight))));
 // the flat brush leaves a few dry streaks, all one way, a little more where the paint is thin
 vec2 p=sheet()*uGrain.x,dir=vec2(.94,.34);float u=dot(p,dir),w=dot(p,vec2(-dir.y,dir.x)),streak=mix(soft(vec2(u*11.,w*150.)),soft(vec2(u*22.,w*300.)),uGrain.y)-.5,patch_=cloudy(11.);
 c*=1.+mix(.085,.035,sky)*streak*smoothstep(.35,.75,patch_)+.05*a+.03*tooth;o=vec4(c,1.);}`

export class Press {
  /** painter: the oil painter, whose scene and sense of direction are shared. G: the stage's numbers. folk: where people and cars are */
  constructor(gl, painter, G, folk) {
    this.gl = gl; const rt = (o) => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o })
    this.toned = rt({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.flat = rt(); this.edge = rt(); this.line = rt()
    this.u = { uScene: { value: null }, uTone: { value: this.toned.texture }, uFlat: { value: this.flat.texture }, uLine: { value: null }, uTen: { value: null }, uFolk: { value: folk }, uZ: G.uZ, uView: { value: new T.Vector4() }, uGrain: { value: new T.Vector4() }, uPx: { value: new T.Vector2() }, uNight: G.uNight, uSize: { value: 1 }, uWhite: { value: 0 }, uBroad: { value: 6 } }
    const pass = (body, head = COMMON) => { const m = new T.Mesh(quad, new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: VS, fragmentShader: head + body, uniforms: this.u })); m.frustumCulled = false; return m }
    this.first = pass(`precision highp float;in vec2 v;uniform sampler2D uScene;out vec4 o;${TONE}void main(){o=vec4(tone(textureLod(uScene,v,0.).rgb),1.);}`, ''); this.shapes = pass(FLAT); this.edges = pass(EDGE); this.drawn = pass(DRAWN); this.last = { ink: pass(INK), print: pass(PRINT), gouache: pass(GOUACHE) }
  }
  /** snowy: whether snow lies on the ground, which is bare paper in a print */
  draw(style, painter, view, snowy, to = null) {
    const { gl, u } = this, { w, h } = painter, go = (m, t) => { gl.setRenderTarget(t); gl.render(m, nobody) }; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; for (const t of [this.toned, this.flat, this.edge, this.line]) t.setSize(w, h) }
    const { scale, near } = grainAt(view.h); u.uScene.value = painter.scene.texture; u.uView.value.set(view.x, view.y, view.w, view.h); u.uGrain.value.set(scale, near, 0, 0); u.uPx.value.set(w, h); u.uSize.value = h / 1440; u.uWhite.value = +snowy; u.uBroad.value = { ink: 7, print: 6, gouache: 13 }[style]; gl.autoClear = false
    // which way forms run: the oil painter's own sense of it
    const p = painter.u; p.uTexel.value.set(1 / painter.sw, 1 / painter.sh); go(painter.pTen, painter.ten[0]); p.uSrc.value = painter.ten[0].texture; p.uDir.value.set(2 / painter.sw, 0); go(painter.pBlur, painter.ten[1]); p.uSrc.value = painter.ten[1].texture; p.uDir.value.set(0, 2 / painter.sh); go(painter.pBlur, painter.ten[0]); u.uTen.value = painter.ten[0].texture
    go(this.first, this.toned); go(this.shapes, this.flat); if (style !== 'gouache') { u.uLine.value = null; go(this.edges, this.edge); u.uLine.value = this.edge.texture; go(this.drawn, this.line); u.uLine.value = this.line.texture }
    go(this.last[style], to); gl.autoClear = true
  }
}
