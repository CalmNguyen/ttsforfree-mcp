// FXAA over the finished canvas (keeps alpha). Much cheaper than 4x MSAA on a software renderer.
import * as THREE from "three";
export function fxaa(w: number, h: number) {
  const tex = new THREE.FramebufferTexture(w, h); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, px: { value: new THREE.Vector2(1 / w, 1 / h) } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 px; float L(vec4 c){ return dot(c.rgb, vec3(.299,.587,.114)) + c.a*.6; }
void main(){ vec4 m = texture2D(t, v); float M=L(m), a=L(texture2D(t, v+vec2(-.5,-.5)*px)), b=L(texture2D(t, v+vec2(.5,-.5)*px)), c=L(texture2D(t, v+vec2(-.5,.5)*px)), d=L(texture2D(t, v+vec2(.5,.5)*px));
 float lo=min(M,min(min(a,b),min(c,d))), hi=max(M,max(max(a,b),max(c,d))); if(hi-lo < max(.03, hi*.07)){ gl_FragColor=m; return; }
 vec2 q=vec2(-((a+b)-(c+d)), (a+c)-(b+d)); float r=max((a+b+c+d)*.03,.0078); q=clamp(q/(min(abs(q.x),abs(q.y))+r), -8., 8.)*px;
 vec4 A=.5*(texture2D(t,v+q*(1./3.-.5))+texture2D(t,v+q*(2./3.-.5))), B=A*.5+.25*(texture2D(t,v-q*.5)+texture2D(t,v+q*.5)); float l=L(B); gl_FragColor=(l<lo||l>hi)?A:B; }` });
  const s = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; s.add(q);
  return (r: THREE.WebGLRenderer) => { r.copyFramebufferToTexture(tex); const a = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.render(s, cam); r.autoClear = a; r.shadowMap.autoUpdate = sh; };
}
