import * as T from 'three';
// Use view-space distances so the shadows soften naturally across the harbour.
export function finish(renderer){
 const depth=new T.DepthTexture(1,1);
 const surface=new T.WebGLRenderTarget(1,1,{depthTexture:depth,type:T.HalfFloatType,samples:2});
 const scene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const uniforms={picture:{value:surface.texture},zbuf:{value:depth},px:{value:new T.Vector2()}};
 const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D picture,zbuf;
 uniform vec2 px;
 varying vec2 coord;
 float depthAt(vec2 q){return 27.6/(460.-texture2D(zbuf,q).r*459.94);}
 float hash(vec2 p){vec3 f=fract(p.xyx*.1031);f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
 void main(){
  vec2 st=coord;
  float d=depthAt(st);
  vec2 brush=vec2(hash(floor(gl_FragCoord.xy*vec2(.59,.89))),hash(floor(gl_FragCoord.xy*.74)))-.5;
  vec3 c=texture2D(picture,st+px*brush*.49).rgb;
  vec3 glow=vec3(0.);
  float occlusion=0.;
  float radius=clamp(.68/d,px.y*4.,px.y*24.);
  vec2 delta=vec2(.953,.303);
  for(int i=0;i<12;i++){
   delta=mat2(-.737,.676,-.676,-.737)*delta;
   float k=(float(i)+.61)/12.;
   vec2 dv=k*delta;
   float dz=d-depthAt(st+radius*dv);
   occlusion+=smoothstep(.014,.16,dz)*(1.-smoothstep(.29,1.28,dz));
   vec3 n=texture2D(picture,st+px*dv*12.).rgb;
   glow+=max(n-.46,vec3(0.));
  }
  c*=1.-min(.46,occlusion*.053);
  c+=glow*.018*vec3(1.,.82,.66);
  c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.184);
  c=pow(max(vec3(.0),c),vec3(1.088,1.13,1.18))*vec3(1.107,1.025,.965);
  c+=vec3(.005,.012,.022);
  c*=1.04-.29*dot(st-.5,st-.5);
  c*=1.+.047*brush.x;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 return {
  begin(w,h){surface.setSize(w,h);uniforms.px.value.set(1/w,1/h);renderer.setRenderTarget(surface)},
  end(){renderer.setRenderTarget(null);renderer.render(scene,lens)}
 };
}
