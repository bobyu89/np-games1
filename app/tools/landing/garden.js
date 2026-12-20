import * as T from 'three';

const {sin,cos,PI}=Math;
// Bougainvillea in the courtyards. Each cluster starts under a painted
// balcony, drifts in the sea breeze and settles on the next tread.
const swags=[[-1.4,5.6,1.2],[2.7,5.2,-.9],[-1.26,6.3,-4.9],[1.83,8.38,-5.17],[-1.16,9.43,-10.85],[2.02,10.54,-13.36]];
const count=swags.length*7;
export function stairs(z){
 return -.19+T.MathUtils.clamp((2.46-z)/.39,0,20)*.181+T.MathUtils.clamp((-8-z)/.4,0,17)*.19;
}
export function garden(cove){
 const petal=new T.BufferGeometry();
 petal.setAttribute('position',new T.Float32BufferAttribute([
   0,-.019,.002,-.014,-.004,.006,-.012,.012,.005,.003,.022,.004,
   .015,.008,.004,.013,-.005,.005,0,.004,-.005],3));
 petal.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);petal.computeVertexNormals();
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.84,emissive:0x580824,emissiveIntensity:.13});
 const drift=new T.InstancedMesh(petal,material,count);
 drift.frustumCulled=false;drift.instanceMatrix.setUsage(T.DynamicDrawUsage);
 cove.add(drift);
 const frame=new T.Object3D(),blush=[0xe53964,0xeb4d86,0xff9b9a,0xd12b63,0xe36d86];
 for(let i=0;i<count;i++)drift.setColorAt(i,new T.Color(blush[i%5]));
 return (t,eye)=>{
  for(let i=0;i<count;i++){
   const [x0,y0,z0]=swags[Math.floor(i/7)];
   const phase=(37.16*i+1.95);
   const life=5.31+1.18*sin(phase);
   const age=(.43*i+.25*cos(i)+t/life)%1;
   const size=(1.2+.4*sin(i*3.1))*Math.min(1,age*8,(1-age)*7);
   const span=Math.min(age,.83),wind=t-(age-span)*life;
   const x=x0-Math.sign(x0)*span*2.2+.54*cos(phase+span*9.7)+.34*sin(i*3.72+wind*2.7);
   const z=z0-.94*span+.7*cos(.7*wind+phase);
   const floor=stairs(z)+.092;
   const y=floor+(y0-floor+.118*sin(age*9+phase))*(1-span/.83);
   frame.position.set(x,y,z);
   if(y<=floor+.03)frame.rotation.set(PI*.5,.04,phase);
   else frame.rotation.set(5*t+phase,.75*sin(t*3.15+i),1.3*t+i);
   const fade=eye?T.MathUtils.smoothstep(frame.position.distanceTo(eye),.68,1.74):1;
   frame.scale.setScalar(size*fade);frame.updateMatrix();drift.setMatrixAt(i,frame.matrix);
  }
  drift.instanceMatrix.needsUpdate=true;
 };
}
