// Falling snow, laid over the finished painting: soft dabs of white at true distances, hidden by whatever stands in front of them. Seen from afar a painter makes the flakes that can be seen at all larger than life. Leaning in shows the ones farther down; those right before the eye blur away. From Capitol Park.
import * as T from 'three'
import { dice } from './people.js'
const N = 40000, FAR = 135, nobody = new T.Camera()
export class Snow {
  /** G: the stage's numbers for its shaders. tan: how wide the painting looks */
  constructor(gl, G, tan) {
    this.gl = gl; const a = new Float32Array(N * 4), b = new Float32Array(N * 4), r = dice('snow'), quad = new T.PlaneGeometry(2, 2)
    // whole trips in two hours, so that nothing jumps when the walking clock starts over
    for (let i = 0; i < N; i++) { const z = FAR * Math.cbrt(.0001 + .9999 * r(i, 'z')), tall = 2 * tan * z * 9 / 16; a.set([r(i, 'x'), r(i, 'y'), z, i / N], i * 4); b.set([Math.round(7200 * (.95 + .5 * r(i, 'v')) / (tall * 1.1)), Math.round(7200 * (.35 + .5 * r(i, 'w')) / (tall * 1.95)), r(i, 'size'), r(i, 'turn')], i * 4) }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', quad.attributes.position); g.setIndex(quad.index); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new T.InstancedBufferAttribute(b, 4)); this.u = { ...G, uTall: { value: 1 }, uWhite: { value: new T.Vector4() } }
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, transparent: true, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: `in vec4 a,b;uniform vec4 uView;uniform vec2 uTan;uniform float uTime,uTall;out vec2 q;flat out vec3 k;void main(){float day=uTime/7200.,tall=2.*uTan.x*a.z*9./16.,s=6.2832*b.w;vec2 p=vec2(fract(a.x-day*b.y)*1.95-.09,fract(a.y-day*b.x)*1.1-.05);p.x+=.32*sin(6.2832*day*floor(900.+700.*b.z)+s)/tall;
float w=mix(1.,2.,smoothstep(.2,.9,uView.w)),r=mix(.02,.066,b.z*b.z)*w,px=r/tall/uView.w*uTall;k=vec3(a.z,smoothstep(.55,1.5,px/w/mix(1.,1.15,w-1.))*(1.-smoothstep(11.,32.,px))*mix(1.,.82,w-1.),b.w);q=position.xy*1.25;float c=cos(s),n=sin(s);vec2 o=mat2(c,n,-n,c)*(q*vec2(1.25,.85))*max(r,.9/uTall*uView.w*tall)/tall;gl_Position=k.y<.004?vec4(2.,2.,0.,1.):vec4(((p+o)-uView.xy)/uView.zw*2.-1.,0.,1.);}`,
      fragmentShader: `precision highp float;in vec2 q;flat in vec3 k;uniform sampler2D uZ;uniform vec4 uWhite;out vec4 o;void main(){float d=length(q)+.05*sin(atan(q.y,q.x)*3.+k.z*40.),a=1.-smoothstep(.25,1.12,d);if(a<.01||texelFetch(uZ,ivec2(gl_FragCoord.xy),0).r<k.x)discard;o=vec4(uWhite.rgb,a*k.y*uWhite.a);}` })); this.mesh.frustumCulled = false
  }
  /** snow: how hard it falls, 0 to 1. dark: how much it is night. tall: the picture's height in dots */
  draw(snow, dark, tall) { const { gl, u } = this; u.uTall.value = tall; u.uWhite.value.set(...[.97, .97, .98].map((v, c) => v + ([.86, .87, .95][c] - v) * dark), .92 - .12 * dark); this.mesh.geometry.instanceCount = Math.round(N * snow); gl.autoClear = false; gl.setRenderTarget(null); gl.render(this.mesh, nobody) }
}
