import {T,group,mesh,box,rock,cyl,pole,put,seed,glowMat,bake,crystal,crate,lamp,stall,anvil,portal,training,pickaxe,bricks,rifle,frog,setModel,pine,cave,crane} from './objects.js';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {zones} from './rules.js';
const anchors={mine:[-5.8,2.86,-3.25],haul:[6.9,3.35,.55],portal:[4.6,3.7,-6.45],shop:[-6.25,2.48,3.1],hero:[-.6,2.56,1.0]};
const sites={mine:[-5.24,0,-.4],haul:[5.4,0,1.8],shop:[-4.8,0,2.75],portal:[4.4,0,-4.32],train:[2.1,0,-1.05],forge:[-2.65,0,-1.80]};
const palettes=[0x305d50,0x426f58,0x4b765c,0x285751,0x567960];
function shaded(scene,shadows=false){scene.add(new T.HemisphereLight(0xd6f3fa,0x8b8766,1.32));const l=new T.DirectionalLight(0xffe2a9,2.65);l.position.set(-12,19,6);l.castShadow=shadows;
 if(shadows){Object.assign(l.shadow.camera,{left:-19,right:19,top:17,bottom:-17,near:.5,far:60});l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.00035;l.shadow.normalBias=.035;}
 scene.add(l);const rim=new T.DirectionalLight(0x7cdcd5,1.23);rim.position.set(2,5,-8);scene.add(rim);}
let blurTex;
function halo(p,x,y,z,color,size,opacity=.35){
  if(!blurTex){const c=document.createElement('canvas');c.width=c.height=96;const a=c.getContext('2d'),gr=a.createRadialGradient(48,48,1,48,48,48);gr.addColorStop(0,'white');gr.addColorStop(.2,'rgba(255,255,255,.64)');gr.addColorStop(.62,'rgba(255,255,255,.13)');gr.addColorStop(1,'transparent');a.fillStyle=gr;a.fillRect(0,0,96,96);blurTex=new T.CanvasTexture(c);}
  const s=new T.Sprite(new T.SpriteMaterial({map:blurTex,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.setScalar(size);p.add(s);return s;
}

function strip(p,points,width,color,y=.04){
  const vertices=[],indices=[];for(let i=0;i<points.length;i++){const [x,z]=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;
    vertices.push(x-dz/len*width/2,y,z+dx/len*width/2,x+dz/len*width/2,y,z-dx/len*width/2);if(i){const k=i*2;indices.push(k-2,k,k-1,k-1,k,k+1);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();return mesh(p,geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,flatShading:true}),0,0,0);
}
function shadow(p,x,z,r){const m=cyl(p,x,.065,z,r,r,.02,0x31483d,16);m.scale.z=.61;}
function fence(p,x,z,angle,count){const g=group();for(let i=0;i<=count;i++){box(g,i*.87,.45,0,.13,.9,.15,0x8b7354);if(i<count){for(const y of [.32,.64])box(g,i*.87+.45,y,0,.91,.092,.092,0xac8962);}}put(p,g,x,0,z,1,angle);}
function streamZ(x){return 6.8+Math.sin(x*.31)*1.25;}
function disposeWorld(g){if(!g)return;const geos=new Set(),mats=new Set();g.traverse(o=>{if(o.userData.baked){geos.add(o.geometry);}if(o.isSprite)mats.add(o.material);});geos.forEach(g=>g?.dispose());mats.forEach(m=>m.dispose());}
function flatten(g){bake(g);g.children.forEach(m=>{m.userData.baked=true;m.castShadow=true;});return g;}
function land(zid){
 const zone=zones[zid],rng=seed(51+zid*103),p=group(),fx=group(),actors=group(),trees=group(),hues=palettes.map(c=>zid===0?c:new T.Color(c).lerp(new T.Color(zone.color),.57).getHex());
 const ground=mesh(p,new T.PlaneGeometry(85,77),zone.color,0,-.07,0);ground.rotation.x=-Math.PI/2;
 // Faceted moss patches and gravel break up the forest floor.
 for(let i=0;i<285;i++){const x=rng()*52-26,z=rng()*37-20,sz=.35+rng()*2.5;const c=new T.Color(zone.color).multiplyScalar(.82+rng()*.42).getHex();const m=cyl(p,x,-.038+rng()*.025,z,sz,sz,.028,c,5);m.scale.z=.46+rng()*.6;m.rotation.y=rng()*6;}
 const river=[];for(let x=-28;x<=28;x+=.65)river.push([x,streamZ(x)]);
 strip(p,river,2.47,0x61776a,.012);strip(p,river,2.05,zid===2?0x699aab:0x357c78,.033);
 for(let i=0;i<107;i++){const x=rng()*42-21,z=streamZ(x)+(rng()-.5)*1.7;box(p,x,.055,z,.11+rng()*.61,.012,.023+rng()*.025,i%3?0x69a69b:0x9bc2ad).rotation.y=-.12;}
 const path=zid===2?0xacaa95:0xaa8b66;
 strip(p,[[-10,2],[-6,2.1],[-3.4,1.65],[-1.4,1.25],[.6,.7],[3,.5],[5.2,1.4],[10.4,1.7]],1.64,path);
 strip(p,[[-5.7,-3.3],[-5.4,-1.65],[-4.75,.2],[-3.4,1.65]],1.3,path,.048);
 strip(p,[[.2,.9],[1.25,-1.5],[2.65,-3.4],[4.6,-5.8]],1.37,path,.047);
 strip(p,[[.4,.9],[1.9,2.65],[2.15,4.54],[2.15,9],[3.6,11]],1.48,path,.049);
 for(let i=0;i<75;i++){const x=rng()*16-8;rock(p,x,.065,1.25+Math.sin(x*.75)*.48+(rng()-.5)*1.2,.07+rng()*.12,.022,.06,0xbba582);}
 const bz=streamZ(2.15);for(const x of [1.41,2.89]){box(p,x,.13,bz,.14,.21,3.45,0x624a36);for(const d of [-1.5,0,1.52])box(p,x,.54,bz+d,.13,1,.15,0x856244);pole(p,[x,.78,bz-1.54],[x,.78,bz+1.54],.055,0xba9162);}
 for(let i=0;i<13;i++)box(p,2.15,.21,bz-1.52+i*.25,1.67,.12,.21,i%3?0xad885e:0xc19769).rotation.y=(rng()-.5)*.042;
 // Stepped outcrops carry denser pines around the clearing.
 for(let i=0;i<78;i++){
   const x=rng()*40-20,z=-10.3-rng()*13,h=.8+rng()*4.8;rock(p,x,h*.23,z,1.1+rng()*2.1,h,1.5+rng()*1.5,new T.Color(zone.stone).multiplyScalar(.72+rng()*.47).getHex()).rotation.y=rng()*5;
   if(i%2===0)pine(trees,x,z,2.4+rng()*3.1,hues[i%5],rng,h*.72);}
 for(let i=0;i<170;i++){const x=rng()*43-21.5,z=rng()*33-18;
   if(Math.abs(z-streamZ(x))<1.75 || (x>-9.6&&x<9.4&&z>-7.9&&z<9.8))continue;
   pine(trees,x,z,1.65+rng()*4.0,hues[i%5],rng);}
 for(const [x,z,h] of [[-9,-3,3.8],[-8.7,.2,3.1],[-8,-7,4.3],[-3,-6,3.4],[-1.4,-7,4.1],[1.4,-7.1,3.5],[8.6,-3.8,3.8],[9.5,.2,3.4],[-9,5.1,2.1],[7.9,5.2,1.9],[-4.2,9,2.1]])pine(trees,x,z,h,hues[Math.floor(rng()*5)],rng);
 for(let i=0;i<170;i++){const x=rng()*28-14,z=rng()*18-8;if(Math.abs(z-streamZ(x))<1.35||Math.abs(z-1)<1.4||Math.abs(x-2.1)<1.0)continue;const s=.05+rng()*.22;rock(p,x,s*.46,z,s*1.5,s,s,zone.stone);if(i%3===0){for(let n=0;n<3;n++){const a=rng()*6;const b=cyl(p,x+Math.cos(a)*.12,.14,z+Math.sin(a)*.12,0,.075,.29,0x84a36d,3);b.rotation.z=(rng()-.5)*.7;}}}
 put(p,cave(zone.gem,zone.stone),-6.05,0,-3.45,1.14,.1);put(p,crane(),6.2,0,.32,1.02,-.43);
 put(p,stall(),-6.55,0,3.6,.84,.28);put(p,anvil(),-2.7,0,-2.45,.81,.22);
 put(p,training(),2.5,0,-2.68,.73,-.28);
 put(p,portal(),4.6,0,-6.5,1.08,.20);
 put(p,crate(),6.7,0,2.95,.76,.27);put(p,crate(),7.44,0,2.75,.6,-.12);
 put(p,crystal(zone.gem),-8.15,0,-.93,.72,-.4);
 fence(p,-8.7,1.7,-.13,3);fence(p,4.2,2.95,-.18,3);fence(p,-3.2,-4.35,-.02,3);fence(p,3.15,-6.95,.12,2);
 for(const [x,z] of [[-4.2,-1.9],[-5.26,3.44],[4.25,2.8],[3.65,-4.8],[1.13,bz-1.5]]){
   lamp(p,x,0,z);halo(fx,x,1.53,z,0xffb64d,1.8,.41);}
 // A string of lit pennants hangs between the market and the central clearing.
 for(const x of [-4.72,-.74])cyl(p,x,1.32,3.42,.057,.08,2.64,0xa08057,6);
 for(let i=0;i<10;i++){const x=-4.72+i*.442,y=2.57-Math.sin(i/9*Math.PI)*.38;
   if(i<9)pole(p,[x,y,3.42],[x+.442,2.57-Math.sin((i+1)/9*Math.PI)*.38,3.42],.018,0x705d46);
   if(i%2){mesh(p,new T.ConeGeometry(.14,.34,3),[0xc77c4f,0xd3ad66,0x639d92][i%3],x,y-.16,3.42).rotation.z=Math.PI;}
   else {rock(p,x,y-.06,3.42,.065,.08,.065,glowMat(0xffc368));halo(fx,x,y-.07,3.42,0xffbc65,.61,.33);}}
 for(const [x,z,style,gear] of [[-5.64,3.15,4,'merchant'],[5.6,.19,1,'worker'],[2.95,-2.53,2,'trainer'],[-3.52,-2.52,3,'worker']]){
   shadow(p,x,z,.71);const f=put(actors,frog(style,gear),x,0,z,.83,.14+rng()*.5);f.userData.phase=rng()*5;}
 halo(fx,4.6,2.05,-6.36,0xb16aff,4.7,.27);halo(fx,-7.8,1,-2.36,zone.gem,2.8,.31);
 // Canvas field tent, stacked logs and a stone-ringed fire at the workers' rest stop.
 const tent=group(),cloth=0x99714d;
 for(const side of [-1,1]){const m=box(tent,side*.53,.75,0,.09,1.76,2.48,cloth);m.rotation.z=side*.65;}
 for(const depth of [-1.19,1.19]){pole(tent,[0,1.48,depth],[-1.12,.04,depth],.045,0xc1a477);pole(tent,[0,1.48,depth],[1.12,.04,depth],.045,0xc1a477);}
 box(tent,0,.06,0,1.95,.1,2.31,0x624f39);pole(tent,[0,1.49,-1.35],[0,1.49,1.35],.065,0x9a7555);put(p,tent,-.8,0,-4.62,.95,-.32);
 for(let i=0;i<6;i++){const x=-1.6+(i%3)*.27,y=.15+Math.floor(i/3)*.21;pole(p,[x,y,-3.49],[x+.25,y,-2.72],.135,0xa77c50);}
 const fireX=.93,fireZ=2.86;
 for(let i=0;i<9;i++){const a=i*2*Math.PI/9;rock(p,fireX+Math.cos(a)*.51,.17,fireZ+Math.sin(a)*.46,.22,.17,.18,0x696e60);}
 for(let i=0;i<6;i++){const a=i*1.57+.34;pole(p,[fireX+Math.cos(a)*.43,.14,fireZ+Math.sin(a)*.4],[fireX-Math.cos(a)*.4,.23,fireZ-Math.sin(a)*.4],.09,0x795036);}
 const flame=group();for(let i=0;i<6;i++){const x=(rng()-.5)*.43,z=(rng()-.5)*.32,h=.42+rng()*.57;const tip=cyl(flame,x,h*.45,z,.02,.19,h,glowMat(i%2?0xffbb3f:0xff7636,1.12),5);tip.rotation.z=(rng()-.5)*.5;}
 put(fx,flame,fireX,.16,fireZ);flame.userData.flame=true;halo(fx,fireX,.6,fireZ,0xff912f,2.12,.43);
 for(let i=0;i<70;i++){const x=rng()*34-17,z=streamZ(x)+(i%2?-1:1)*(1.10+rng()*.18),s=.16+rng()*.39;
 if(Math.abs(x-2.15)>1.1)rock(p,x,.11,z,s,.15+rng()*.19,s*.64,[0x849182,0x687969,0x859087][i%3]).rotation.y=rng()*6;}
 for(let i=0;i<36;i++){const x=rng()*19-9.5,z=rng()*10-4.4;if(Math.abs(z-1)<1.6||Math.abs(x-2.1)<.9)continue;
 const c=i%4?0xb6bd70:0xe2ab72;for(let j=0;j<4;j++){let dx=x+(rng()-.5)*.5,dz=z+(rng()-.5)*.52;rock(p,dx,.18,dz,.065,.07,.055,c);}}
 p.add(trees);flatten(p);return {p,fx,actors};
}
function cavern(zid){
 const g=group(),fx=group(),actors=group(),rng=seed(886+zid),zone=zones[zid],bed=0x34434a;
 const floor=mesh(g,new T.PlaneGeometry(95,95),0x27363c,0,-.07,0);floor.rotation.x=-Math.PI/2;
 for(let i=0;i<115;i++){const x=rng()*35-17,z=rng()*24-12;
  if(z< -4.1||Math.abs(x)>10.2){const h=1.9+rng()*4;rock(g,x,h*.31,z,1.2+rng()*1.8,h,1.45+rng(),[0x37474c,0x43585e,0x3c4d58,0x465b5d][i%4]).rotation.y=rng()*5;}
  else rock(g,x,.01,z,.11+rng()*.42,.06+rng()*.13,.19+rng()*.38,bed);}
 strip(g,[[-8,4.5],[-4.7,2.9],[0,1.5],[4,1.7],[9,-.2]],2.2,0x6a6660);
 for(const x of [-.5,.5])pole(g,[-8+x,.09,6],[-3+x,.09,-3],.047,0x98a0a0);
 for(let i=0;i<20;i++){const x=-8+i*5/19,z=6-i*9/19;const sl=box(g,x,.06,z,1.5,.09,.18,0x705745);sl.rotation.y=-.5;}
 for(const [x,z,c,s] of [[-6,-1.2,0xd88a5f,1.72],[0,-2.2,zone.gem,1.65],[5.8,-1.5,0xc08fee,1.77]]){
  rock(g,x,.32,z,1.7,.65,1.28,bed);put(g,crystal(c),x,.36,z,s,.31);halo(fx,x,1.32,z,c,5,.52);
  for(let i=0;i<3;i++)put(g,crystal(c),x+(rng()-.5)*3.25,.04,z+(rng()-.5)*1.9,.29+rng()*.44,rng()*4);}
 for(const x of [-8.2,8.4]){box(g,x,2.1,-4,.36,4.4,.55,0x937457);box(g,x,4.2,-4,2.76,.35,.57,0x9e825d);lamp(g,x+.51,0,-2.87);halo(fx,x+.51,1.54,-2.87,0xffb95c,2.5,.55);}
 put(g,crate(),-6.8,0,3.6,.95,.28);put(g,crate(),-7.62,0,3.35,.66,-.19);
 return {p:flatten(g),fx,actors};
}
function arena(zid){
 const g=group(),fx=group(),actors=group(),r=seed(63),z=zones[zid];
 const plane=mesh(g,new T.PlaneGeometry(95,95),0x253b3e,0,-.4,0);plane.rotation.x=-Math.PI/2;
 for(let i=0;i<45;i++){let a=r()*6.28,rad=8+r()*12;pine(g,Math.cos(a)*rad,Math.sin(a)*rad,2+r()*5,0x345d52,r);}
 cyl(g,0,-.2,0,7.45,8.05,.61,z.stone,12);cyl(g,0,.07,0,7.04,7.38,.22,0x706b5f,12);
 for(const rad of [3,5.9]){const ring=mesh(g,new T.TorusGeometry(rad,.035,4,64),0xbda982,0,.194,0);ring.rotation.x=-Math.PI/2;}
 for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.sin(a)*6.8,q=Math.cos(a)*6.8;rock(g,x,.38,q,.75,.55,.76,z.stone);if(i%3===0){put(g,crystal(z.gem),x,.42,q,.85);halo(fx,x,.8,q,z.gem,2,.3);}}
 return {p:flatten(g),fx,actors};
}
export class World{
  constructor(canvas,overlay,hit){this.canvas=canvas;this.overlay=overlay;this.hit=hit;this.scene=new T.Scene();this.scene.background=new T.Color(0x294340);this.scene.fog=new T.FogExp2(0x406361,.013);
   this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));this.renderer.outputColorSpace=T.SRGBColorSpace;
   this.cam=new T.OrthographicCamera(-12,12,9,-9,.1,145);shaded(this.scene,true);this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.root=group();this.scene.add(this.root);this.zoom=1;this.target=new T.Vector3();this.keys=new Set();this.last=performance.now();
   this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.keysDown=e=>{if(!document.querySelector('dialog[open]')&&!this.battle&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){this.keys.add(e.code);this.walkTo=null;}};
   window.addEventListener('keydown',this.keysDown);window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>this.keys.clear());
   canvas.addEventListener('pointerup',e=>{if(this.battle||document.querySelector('dialog[open]'))return;const b=canvas.getBoundingClientRect(),uv=new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);const ray=new T.Raycaster();ray.setFromCamera(uv,this.cam);const dest=new T.Vector3();if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),dest)){for(const [id,v] of Object.entries(this.cavern?{}:sites)){if(Math.hypot(dest.x-v[0],dest.z-v[2])<1.4){hit(id);return;}}this.move(dest.x,dest.z);}});
  }
  async init(s){try{const gltf=await new GLTFLoader().loadAsync(new URL('../assets/scout.glb',import.meta.url).href);setModel(gltf.scene);this.canvas.dataset.model='glb';}catch{this.canvas.dataset.model='fallback';}
    this.switch(s);this.animate();return this;
  }
  clear(){this.root.clear();disposeWorld(this.parts?.p);disposeWorld(this.parts?.fx);this.foe=null;this.beam=null;this.effect=0;this.keys.clear();this.walkTo=null;}
  switch(s,battle=null){this.clear();this.cavern=battle==='cave';this.battle=this.cavern?null:battle;this.zone=s.zone;
    this.parts=this.cavern?cavern(s.zone):battle?arena(s.zone):land(s.zone);battle=this.battle;this.root.add(this.parts.p,this.parts.fx,this.parts.actors);
    this.hero=put(this.root,frog(s.skin,'scout'),battle?-3.5:-.6,battle?.18:.02,battle?1.1:1,battle?1.55:1.16,battle?1.77:.41);
    if(battle)this.foe=put(this.root,frog(battle==='pvp'?1:(s.zone+(Number(battle)||0)+1)%4,'enemy'),3.5,.18,-1.1,1.55,-1.25);
    this.root.traverse(o=>{if(o.isMesh&&!o.isSprite)o.castShadow=true;});this.renderer.shadowMap.needsUpdate=true;this.ring=mesh(this.root,new T.TorusGeometry(.76,.035,5,50),glowMat(0x81edaf,.9),0,.11,0);
    this.ring.rotation.x=-Math.PI/2;this.ring.visible=!battle;this.overlay.hidden=!!battle;this.zoom=1;this.resize();
  }
  move(x,z){this.walkTo=new T.Vector3(T.MathUtils.clamp(x,-8.2,8.3),this.hero.position.y,T.MathUtils.clamp(z,-5.1,5.65));}
  visit(id){if(this.cavern&&id.startsWith('vein')){const v=[[-5.1,.04],[.13,-.2],[5.5,.05]][Number(id.slice(-1))];if(v)this.move(...v);return;}
    if(sites[id]&&this.hero&&!this.battle&&!this.cavern)this.move(sites[id][0],sites[id][2]);}
  resize(){const w=this.canvas.clientWidth||800,h=this.canvas.clientHeight||400;this.renderer.setSize(w,h,false);let size=(this.battle?19.0:26.4)/this.zoom;
    const aspect=w/h;if(aspect>2.5)size*=aspect/2.5;
    this.cam.left=-size/2;this.cam.right=size/2;this.cam.top=size/(2*aspect);this.cam.bottom=-this.cam.top;
    const target=this.battle?new T.Vector3(0,.68,0):new T.Vector3(0,.85,-1.55);
    this.cam.position.copy(target).add(this.battle?new T.Vector3(3,11,23):new T.Vector3(7.6,18,25));this.cam.lookAt(target);this.cam.updateProjectionMatrix();this.cam.updateMatrixWorld();this.labels();
  }
  magnify(v){this.zoom=T.MathUtils.clamp(this.zoom+v,.82,1.55);this.resize();}
  labels(){if(!this.hero||this.battle)return;const places=this.cavern?{vein0:[-6,3.5,-1.2],vein1:[0,3.7,-2.2],vein2:[5.8,3.6,-1.5],hero:anchors.hero}:anchors;
    for(const el of this.overlay.children){const id=el.dataset.site;el.hidden=!places[id];if(!places[id])continue;const a=id==='hero'?this.hero.position.clone().add(new T.Vector3(0,2.53,0)):new T.Vector3(...places[id]);a.project(this.cam);el.style.left=(a.x*.5+.5)*100+'%';el.style.top=(-a.y*.5+.5)*100+'%';}}
  shoot(side,quality){if(!this.foe)return;const a=(side===0?this.hero:this.foe).position.clone(),b=(side===0?this.foe:this.hero).position.clone();a.y+=1.7;b.y+=1.5;
    if(this.beam){this.root.remove(this.beam);this.beam.geometry.dispose();}this.beam=pole(this.root,a.toArray(),b.toArray(),quality>.8?.069:.042,quality>.8?0xffe397:0xffb971);this.effect=.27;this.hitSide=side===0?1:0;}
  animate(){const now=performance.now(),dt=Math.min(.08,(now-this.last)/1000);this.last=now;requestAnimationFrame(()=>this.animate());if(document.hidden||!this.hero||this.canvas.clientWidth===0)return;
    const p=this.hero.position,t=now/1000;
    if(!this.battle){let dx=0,dz=0;const k=this.keys;if(k.size){dx=(+k.has('KeyD')-k.has('KeyA'))*.958+(+k.has('KeyS')-k.has('KeyW'))*.29;dz=(+k.has('KeyS')-k.has('KeyW'))*.958-(+k.has('KeyD')-k.has('KeyA'))*.29;}
      else if(this.walkTo){dx=this.walkTo.x-p.x;dz=this.walkTo.z-p.z;if(Math.hypot(dx,dz)<.13){this.walkTo=null;dx=dz=0;}}
      if(dx||dz){const n=Math.hypot(dx,dz),step=Math.min(k.size?10:n,dt*4.45);p.x=T.MathUtils.clamp(p.x+dx/n*step,-8.2,8.3);p.z=T.MathUtils.clamp(p.z+dz/n*step,-5.1,5.65);
        this.hero.rotation.y=Math.atan2(dx,dz);p.y=.03+Math.abs(Math.sin(t*12))*.135;}else p.y=.026+Math.sin(t*2)*.022;
      this.ring.position.set(p.x,.11,p.z);this.ring.scale.setScalar(.99+.04*Math.sin(t*2.4));this.labels();
      this.parts.actors.children.forEach(o=>o.position.y=.02+Math.sin(t*2+o.userData.phase)*.025);this.parts.fx.children.forEach(o=>{if(o.userData.flame)o.scale.y=1+Math.sin(t*9.5)*.12+Math.sin(t*15)*.048;});
    }else{this.effect=Math.max(0,this.effect-dt);if(this.beam)this.beam.visible=this.effect>.13;
      for(const [i,o] of [this.hero,this.foe].entries()){o.rotation.z=i===this.hitSide?Math.sin(this.effect*28)*this.effect*.75:0;o.position.y=.19+Math.sin(t*2+i)*.036;}}
    this.renderer.render(this.scene,this.cam);
  }
}
export async function makeArt(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setSize(320,214);renderer.setClearColor(0,0);const sc=new T.Scene();shaded(sc);const cam=new T.OrthographicCamera(-2,2,1.34,-1.34,.1,50);const result={};
 const mineArt=group();put(mineArt,crystal(0x49e6d5),.11,0,0,1.0);put(mineArt,pickaxe(),-1.02,.03,.12,.88);const models={mine:mineArt,haul:bricks(),shop:stall(),forge:anvil(),train:training(),portal:portal(),avatar:frog(0,'scout'),gun:rifle()};
 for(const [key,g] of Object.entries(models)){sc.add(g);const b=new T.Box3().setFromObject(g),center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());const a=key==='avatar'?new T.Vector3(.9,1.3,5):new T.Vector3(3,2.2,4.6);
  if(key==='avatar'){center.y=1.38;cam.zoom=1.55;}else cam.zoom=Math.min(2.23/(size.y+.25),3.01/(Math.max(size.x,size.z)+.15));cam.position.copy(center).add(a);cam.lookAt(center);cam.updateProjectionMatrix();renderer.render(sc,cam);result[key]=renderer.domElement.toDataURL('image/png');sc.remove(g);}
 renderer.dispose();renderer.forceContextLoss();return result;
}


