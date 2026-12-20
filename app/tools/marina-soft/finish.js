import * as T from 'three';
// Use view-space distances so the shadows soften naturally across the harbour.
export function finish(renderer){
 const depth=new T.DepthTexture(1,1);
 const surface=new T.WebGLRenderTarget(1,1,{depthTexture:depth,type:T.HalfFloatType,samples:2});
 const scene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const weather={value:0},clock={value:0},beacon={value:new T.Vector3()};
 const uniforms={weather,clock,picture:{value:surface.texture},zbuf:{value:depth},px:{value:new T.Vector2()}};
 const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D picture,zbuf;uniform float weather;
 uniform vec2 px;
 varying vec2 coord;
 float depthAt(vec2 q){return 27.6/(460.-texture2D(zbuf,q).r*459.94);}
 float hash(vec2 p){vec3 f=fract(p.xyx*.1031);f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
 void main(){
  vec2 st=coord;
  float d=depthAt(st);
  vec2 brush=vec2(hash(floor(gl_FragCoord.xy*vec2(.59,.89))),hash(floor(gl_FragCoord.xy*.74)))-.5;
  vec3 c=texture2D(picture,st+px*brush*.19).rgb;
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
  c*=1.-min(.34,occlusion*.039);
  c+=glow*.011*vec3(1.,.82,.66);
  c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.065);
  c=pow(max(vec3(.0),c),vec3(1.088,1.13,1.18))*vec3(1.086,1.026,.978);
  c+=vec3(.005,.012,.022);
  if(weather>0.){
    float rain=weather-1.;
    float dusk=.31+.44*rain;
    float l=dot(c,vec3(.23,.65,.12));
    c=mix(c,l*vec3(.69,.86,1.07),dusk*.62);
    c*=mix(vec3(1.),vec3(.48,.65,.78),dusk);
    c=mix(c,mix(vec3(.42,.57,.66),vec3(.22,.32,.41),rain),
      (1.-exp(-.017*d))*(.36+.42*rain));
  }
  c*=1.026-.212*dot(st-.5,st-.5);
  c*=1.+.018*brush.x;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 // Composite the launch and the harbour before applying the same diffusion to both.
 const plate=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2});
 const print=new T.Scene();
 const soft=new T.ShaderMaterial({depthTest:false,depthWrite:false,
  uniforms:{weather,clock,beacon,plate:{value:plate.texture},px:uniforms.px},vertexShader:mat.vertexShader,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D plate;
   uniform float clock,weather;
   uniform vec3 beacon;
   float key(vec2 p){return fract(sin(dot(p,vec2(42.51,7.27)))*4731.29);}
   float drops(vec2 p,float rate){
    p.x-=p.y*.26;
    p*=vec2(73.,8.)*rate;
    p.y+=clock*17.*rate;
    vec2 id=floor(p);
    float a=key(id);
    vec2 q=fract(p)-vec2(a,.5);
    return (1.-smoothstep(.0,.089,abs(q.x)))*(1.-smoothstep(.03,.22,abs(q.y)))*step(.66,a);
   }
   uniform vec2 px;
   void main(){
    vec2 d=px*clamp(.00088/min(px.x,px.y),.67,1.28);
    vec3 base=texture2D(plate,coord).rgb;
    vec3 around=texture2D(plate,coord+d).rgb+texture2D(plate,coord-d).rgb+
                texture2D(plate,coord+vec2(d.x,-d.y)).rgb+texture2D(plate,coord+vec2(-d.x,d.y)).rgb;
    vec3 c=mix(base,.25*around,.37);
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,.965);
    c=c*.961+vec3(.010,.009,.009);
    vec3 excess=max(c-.63,vec3(0.));
    c=min(c,vec3(.63))+excess/(1.+excess*.68);
    if(weather>1.5){
     vec2 p=coord*vec2(px.y/px.x,1.);
     c+=vec3(.72,.83,.95)*(.09*drops(p,.83)+.064*drops(p+.42,1.39));
    }
    if(beacon.z>0.){
     // Light at the actual lens of the west tower. A faint sweep crosses
     // the mist before the sun fills the harbour. UVs are height-normalised.
     float rise=smoothstep(.15,9.7,clock);
     c=mix(c*vec3(.39,.46,.61)+vec3(.009,.018,.044),c*vec3(1.15,1.01,.87),rise);
     c+=vec3(.14,.06,.023)*smoothstep(.4,.95,coord.y)*sin(rise*3.14159);
     vec2 q=(coord-beacon.xy)*vec2(px.y/px.x,1.);
     float r=length(q)*beacon.z;
     float flare=.6+.4*pow(max(0.,cos(2.22*clock-4.4)),7.);
     float core=1.1*exp(-r*r*1.33)+.49*exp(-r*.34)+.087*exp(-r*.08);
     float beam=(1.-smoothstep(.0,.01+.115*abs(q.x),abs(q.y+q.x*.046)));
     float trail=.13*beam*exp(-abs(q.x)*5.4)*smoothstep(-.2,.06,q.x*sin(clock*2.22));
     float lit=smoothstep(.9,1.84,clock);
     c+=vec3(1.,.623,.194)*(core*flare+trail)*lit;
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`});
 print.add(new T.Mesh(new T.PlaneGeometry(2,2),soft));
 return {
  light(x,y,distance){beacon.value.set(x,y,distance)},
  begin(w,h,t=0,leg=0){weather.value=leg;clock.value=t;surface.setSize(w,h);plate.setSize(w,h);uniforms.px.value.set(1/w,1/h);renderer.setRenderTarget(surface)},
  end(){renderer.setRenderTarget(plate);renderer.render(scene,lens)},
  present(){renderer.setRenderTarget(null);renderer.render(print,lens)}
 };
}
