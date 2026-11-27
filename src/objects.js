import * as T from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
export {T};
export const group=()=>new T.Group();
const materials=new Map(), cubes=new T.BoxGeometry(1,1,1), rocks=new T.IcosahedronGeometry(1,0);
function mat(color){if(color?.isMaterial)return color; if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.91,flatShading:true}));return materials.get(color);}
export function mesh(p,geo,c,x,y,z,sx=1,sy=1,sz=1){
  const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m;
}
export const box=(p,x,y,z,w,h,d,c)=>mesh(p,cubes,c,x,y,z,w,h,d);
export const rock=(p,x,y,z,w,h,d,c)=>mesh(p,rocks,c,x,y,z,w,h,d);
const cylinders=new Map();
export function cyl(p,x,y,z,r1,r2,h,c,n=8){
  const key=[r1,r2,h,n].join();if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(r1,r2,h,n));
  return mesh(p,cylinders.get(key),c,x,y,z);
}
export function pole(p,a,b,w,c,square=false){
  const v=new T.Vector3(...a),end=new T.Vector3(...b),mid=v.clone().lerp(end,.5);
  const m=square?box(p,mid.x,mid.y,mid.z,w,v.distanceTo(end),w,c):cyl(p,mid.x,mid.y,mid.z,w,w,v.distanceTo(end),c,7);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(v).normalize());return m;
}
export function put(p,obj,x,y,z,s=1,r=0){obj.position.set(x,y,z);obj.scale.setScalar(s);obj.rotation.y=r;p.add(obj);return obj;}
export function seed(a=7261){return ()=>{a=(Math.imul(1664525,a)+1013904223)>>>0;return a/4294967296;};}
export const glowMat=(color,power=.55)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:power,roughness:.45,flatShading:true});
export function bake(g){
  g.updateMatrixWorld(true);const groups=new Map(),inv=g.matrixWorld.clone().invert();
  g.traverse(m=>{if(!m.isMesh)return;const geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();for(const k of Object.keys(geom.attributes))if(!['position','normal'].includes(k)&&!(k==='color'&&m.material.vertexColors))geom.deleteAttribute(k);
    geom.applyMatrix4(inv.clone().multiply(m.matrixWorld));if(!groups.has(m.material))groups.set(m.material,[]);groups.get(m.material).push(geom);});
  g.clear();for(const [material,geos] of groups){const geo=mergeGeometries(geos);const m=new T.Mesh(geo,material);m.receiveShadow=true;g.add(m);for(const v of geos)v.dispose();}return g;
}
export function crystal(color=0x46e6d8){
  const g=group(),rng=seed(711),base=new T.Color(color);
  for(const [x,z,h,r,rx,rz] of [[0,0,1.85,.43,-.08,.13],[-.49,.04,1.24,.31,-.11,.41],[.48,.02,1.03,.3,.12,-.39],[.07,.36,.77,.24,.44,.19],[-.27,-.28,.86,.23,-.35,.2]]){
    const pos=[],cols=[],n=5,point=(i,y,size)=>[Math.sin(i/n*Math.PI*2+.33)*r*size,y,Math.cos(i/n*Math.PI*2+.33)*r*size];
    function tri(a,b,c,v){pos.push(...a,...b,...c);const shade=base.clone().multiplyScalar(v);for(let j=0;j<3;j++)cols.push(shade.r,shade.g,shade.b);}
    for(let i=0;i<n;i++){const j=(i+1)%n,v=.45+rng()*.5;const a=point(i,0,.7),b=point(j,0,.7),c=point(i,h*.72,1),d=point(j,h*.72,1);
      tri(a,b,c,v);tri(b,d,c,v);tri(c,d,[.04,h,0],v+.3);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,emissive:base,emissiveIntensity:.2,side:T.DoubleSide,metalness:.1,roughness:.32}));m.rotation.set(rx,0,rz);m.position.set(x,0,z);g.add(m);
  }return g;
}
const darkWood=0x583d30,wood=0x956848,cut=0xb58a57,iron=0x3a484b;
export function crate(){
  const g=group();box(g,0,.48,0,1,.93,1,wood);
  for(const z of [-.52,.52]){for(const y of [.12,.82])box(g,0,y,z,1.07,.13,.09,cut);for(const x of [-.44,.44])box(g,x,.46,z,.13,.73,.09,cut);box(g,0,.46,z,.13,1.02,.07,cut).rotation.z=-.8;}
  for(const x of [-.5,.5])for(const y of [.1,.82])box(g,x,y,0,.09,.12,1,cut);return g;
}
export function lamp(p,x,y,z){
  cyl(p,x,y+.63,z,.055,.09,1.26,darkWood,6);box(p,x,y+1.35,z,.36,.13,.36,iron);
  box(p,x,y+1.57,z,.24,.36,.25,glowMat(0xffbd54,1.5));cyl(p,x,y+1.84,z,.04,.27,.22,iron,4);
  for(const dx of [-.13,.13])for(const dz of [-.13,.13])box(p,x+dx,y+1.57,z+dz,.028,.35,.028,iron);
}
export function stall(){
  const g=group();for(const x of [-1.14,1.14])for(const z of [-.62,.68]){box(g,x,1.05,z,.13,2.1,.14,cut);}
  box(g,0,.57,0,2.46,.93,1.28,darkWood);for(let i=0;i<9;i++)box(g,-1.08+i*.27,.57,.67,.245,.8,.08,i%2?wood:cut);
  box(g,0,1.03,.1,2.62,.15,1.53,cut);
  for(let i=0;i<7;i++){const c=i%2?0xe4bd84:0xbb5d39;box(g,-1.23+i*.41,2.14,.05,.41,.1,1.95,c).rotation.x=.15;box(g,-1.23+i*.41,1.87,.99,.41,.33,.09,c);}
  for(let i=0;i<5;i++)rock(g,-.87+i*.16,1.2,.25,.15,.14,.15,i%2?0xce893e:0xd49d4f);put(g,crate(),1.6,0,-.1,.71,-.21);return g;
}
export function anvil(){
  const g=group();cyl(g,0,.35,0,.62,.77,.7,wood,8);cyl(g,0,.68,0,.64,.64,.11,iron,8);
  box(g,0,.81,0,1.1,.16,.65,0x596670);box(g,0,1,0,.62,.35,.49,0x536275);box(g,0,1.24,0,1.2,.22,.69,0x96aab0);
  const horn=cyl(g,-.75,1.23,0,.01,.29,.7,0x879fa7,5);horn.rotation.z=Math.PI/2;
  pole(g,[-.05,1.32,.07],[.93,1.72,.07],.08,cut);box(g,.86,1.72,.07,.41,.37,.55,0x596673).rotation.z=.45;return g;
}
export function portal(){
  const g=group();cyl(g,0,.19,0,1.45,1.66,.38,0x5e586e,8);cyl(g,0,.42,0,1.28,1.42,.17,0x898096,8);
  const core=glowMat(0x9455ed,1),dark=0x464053;
  for(let i=0;i<14;i++){const a=i*Math.PI/7,m=box(g,Math.sin(a)*1.04,1.88+Math.cos(a)*1.31,0,.45,.48,.61,i%2?0x5e546c:dark);m.rotation.z=a*-1;
   if(i%2===0){const r=box(g,Math.sin(a)*1.05,1.89+Math.cos(a)*1.31,.323,.1,.25,.045,core);r.rotation.z=-a;}}
  const ring=mesh(g,new T.TorusGeometry(1,.075,5,32),core,0,1.88,.12,1,1.24,1);
  const disk=mesh(g,new T.CircleGeometry(.96,32),new T.MeshBasicMaterial({color:0x382c60,side:T.DoubleSide}),0,1.88,.04,1,1.24,1);
  for(let i=0;i<3;i++){const m=mesh(g,new T.TorusGeometry(.32+i*.22,.014,4,32,Math.PI*1.52),core,0,1.88,.115,1,1.2,1);m.rotation.z=i*2.12;}
  for(let i=0;i<8;i++)rock(g,Math.sin(i*9)*.63,1.87+Math.cos(i*8)*.82,.142,.035,.052,.02,core);return g;
}
export function training(){
  const g=group(),leather=0xa36740;for(const x of [-.46,.46])pole(g,[x,0,.4],[x,1.65,0],.08,wood);
  const target=cyl(g,0,1.38,0,.82,.82,.23,leather,12);target.rotation.x=Math.PI/2;
  for(const [r,c,z] of [[.64,0xe8c894,.14],[.47,0x9d543a,.17],[.31,0xe8c894,.2],[.14,0xa45839,.23]]){const m=cyl(g,0,1.38,z,r,r,.05,c,14);m.rotation.x=Math.PI/2;}
  put(g,crate(),.96,0,.2,.62,.12);return g;
}
export function pickaxe(){const g=group();pole(g,[0,.05,0],[0,1.65,0],.096,cut);pole(g,[-.08,1.63,0],[.51,1.48,0],.105,0x92bbbb);pole(g,[.51,1.48,0],[.72,1.18,0],.066,0x698c90);pole(g,[-.55,1.47,0],[-.08,1.63,0],.12,0x9cbabc);g.rotation.z=-.45;return g;}
export function bricks(){
  const g=group(),cols=[0xc17852,0xaf6246,0xd48b60];for(let y=0;y<3;y++)for(let x=0;x<3-y;x++)for(let z=0;z<2;z++)box(g,(x-(2-y)/2)*.84,y*.34+.18,z*.45-.24,.80,.32,.41,cols[(x+z+y)%3]);return g;
}
export function rifle(){
  const g=group();box(g,0,0,.05,.16,.19,.78,0x354448);box(g,0,-.04,-.49,.20,.27,.44,0x986a44);box(g,0,-.18,-.12,.13,.24,.15,iron);
  const b=cyl(g,0,0,.75,.052,.069,.88,0x596b74);b.rotation.x=Math.PI/2;
  const tip=cyl(g,0,0,1.17,.081,.081,.18,iron);tip.rotation.x=Math.PI/2;
  box(g,0,.125,.04,.08,.11,.25,iron);const scope=cyl(g,0,.21,.065,.084,.084,.39,0x242e34);scope.rotation.x=Math.PI/2;
  return g;
}
let model;const uniformBodies=new Map();
export function setModel(g){model=g;model.children[0]?.rotation.set(0,0,0);}
const outfits=[0x377065,0xb75f46,0x477b9e,0x74558d,0xb19053];
export function frog(style=0,gear='scout'){
  const g=group();if(model){
    const styleKey=style+'-'+gear;
    if(!uniformBodies.has(styleKey)){
      const mannequin=model.clone(true),dye=new T.Color(outfits[style%outfits.length]);
      mannequin.traverse(m=>{if(!m.isMesh||!m.material.name.includes('golden skin'))return;
        const geom=m.geometry.clone(),pos=geom.attributes.position,col=geom.attributes.color;
        for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
          const leg=y>.56&&y<1.58, back=z<-.17&&y>=1.58&&y<3.1,
            bib=z>.15&&Math.abs(x)<.68&&y>1.45&&y<2.45,
            strap=Math.abs(Math.abs(x)-.48)<.12&&y>=2.4&&y<3.17&&z>0;
          if(leg||back||bib||strap){const f=leg?.70:strap?1.2:1;col.setXYZ(i,dye.r*f,dye.g*f,dye.b*f);}}
        m.geometry=geom;});uniformBodies.set(styleKey,mannequin);}
    const body=uniformBodies.get(styleKey).clone(true);body.scale.setScalar(.38);g.add(body);}
  else {rock(g,0,.78,0,.55,.79,.46,0xf3c34b);rock(g,0,1.54,0,.42,.38,.38,0xf5cc4a);for(const x of [-.15,.15])rock(g,x,1.65,.29,.11,.13,.07,0x485d36);}
  // Raised olive eyes preserve the model's expression at the overhead camera angle.
  for(const sign of [-1,1]){const eye=mesh(g,new T.SphereGeometry(1,14,10),0xa6ae64,sign*.105,1.805,.234,.071,.077,.065);
    mesh(g,new T.SphereGeometry(1,12,8),0x233722,sign*.105+.008,1.824,.285,.042,.048,.031);
    mesh(g,new T.SphereGeometry(1,7,6),0xe6ebcb,sign*.105+.016,1.848,.305,.012,.014,.009);}
  const col=outfits[style%outfits.length];
  const jacket=cyl(g,0,.67,.035,.42,.53,.59,col,12);jacket.scale.z=.91;
  const belt=cyl(g,0,.49,.035,.52,.52,.09,0x493f37,12);belt.scale.z=.92;
  box(g,0,.5,.52,.105,.08,.035,0xc69f67);
  const scarf=cyl(g,0,1.43,.005,.27,.30,.095,col,14);scarf.scale.z=1.04;box(g,-.14,1.32,.26,.135,.21,.06,col).rotation.z=-.18;
  if(gear==='worker'){cyl(g,0,1.99,-.082,.17,.28,.16,0xec9c3f,12);cyl(g,0,1.92,-.09,.295,.29,.042,0xe3a443,12);box(g,0,2.015,.13,.105,.105,.065,0xffd58b);}
  else if(gear==='merchant'||gear==='trainer'){cyl(g,0,2.01,-.1,.065,.25,.25,col,9);const brim=cyl(g,0,1.925,-.12,.34,.35,.045,0xb59262,12);brim.rotation.x=-.16;}
  else {const cap=mesh(g,new T.SphereGeometry(1,14,8),col,-.016,1.919,-.074,.241,.109,.214);cap.rotation.z=.12;box(g,.08,1.915,-.23,.27,.039,.20,col).rotation.z=.1;}
  box(g,-.4,.63,.19,.22,.23,.18,0x805d3c);box(g,-.40,.72,.27,.24,.07,.06,0xc7985c);
  if(gear==='scout'||gear==='enemy'){const gun=rifle();put(g,gun,.02,.92,.45,.95,1.34);gun.rotation.order='YXZ';gun.rotation.x=-.23;}
  else if(gear==='worker')put(g,pickaxe(),.42,.42,.12,.72);
  return g;
}
export function pine(p,x,z,h,c,rng,y=0){
  cyl(p,x,y+h*.19,z,h*.042,h*.063,h*.38,0x604c3f,6);const shades=[.76,.91,1.06];
  for(let i=0;i<3;i++){const m=cyl(p,x,y+h*(.42+i*.205),z,0,h*(.278-i*.057),h*(.57-i*.055),new T.Color(c).multiplyScalar(shades[i]).getHex(),6);m.rotation.y=rng()*.5;}
}
export function cave(color,stone){
  const g=group(),r=seed(88);for(const [x,y,z,w,h,d] of [[-1.6,.86,-.6,1.35,1.5,1.6],[1.67,1,-.7,1.34,1.73,1.7],[-.72,2.02,-1.1,1.7,1.45,1.63],[1,2,-1.34,1.42,1.48,1.6],[.1,1,-2.07,2.3,1.7,1.5]]){
    rock(g,x,y,z,w,h,d,stone).rotation.y=r()*2;}
  const hole=mesh(g,new T.CircleGeometry(1,10),new T.MeshBasicMaterial({color:0x0b2226}),0,1,.38,1.26,1.34,1);
  for(const x of [-1.08,1.09]){box(g,x,1.05,.57,.28,2.12,.41,wood).rotation.z=x*.08;box(g,x,.35,.57,.3,.15,.44,iron);}
  box(g,0,2.11,.57,2.63,.32,.51,cut).rotation.z=.035;
  for(const x of [-.45,.45])pole(g,[x,.07,.1],[x*1.35,.07,3.35],.045,0x6d7473);
  for(let i=0;i<8;i++)box(g,0,.055,.36+i*.41,1.54,.09,.13,wood);
  put(g,crystal(color),-1.85,.1,.95,.79);put(g,crystal(color),1.8,.08,1,.59,.5);lamp(g,1.32,0,.98);return g;
}
export function crane(){
  const g=group();box(g,0,.22,0,1.7,.42,1.5,0x66625b);box(g,0,1.94,0,.31,3.51,.32,cut);
  pole(g,[-.65,.35,.04],[0,2.24,.04],.15,wood,true);pole(g,[.69,.34,-.04],[0,2.2,-.04],.15,wood,true);
  pole(g,[-.82,3.16,0],[2.08,4.37,0],.22,cut,true);pole(g,[0,2.44,0],[1.48,4.12,0],.14,wood,true);
  pole(g,[1.92,4.21,0],[1.92,1.39,0],.034,iron);put(g,crate(),1.92,.66,0,.76);put(g,bricks(),-.97,0,1.13,.72);put(g,bricks(),.47,0,1.48,.64);return g;
}
