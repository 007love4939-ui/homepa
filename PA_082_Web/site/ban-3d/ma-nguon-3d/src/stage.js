// Cầu nối giữa cảnh 3D và phần lời chúc của trang. Toạ độ quà lưu trong cơ sở dữ liệu
// dùng cây cao 4,39 đơn vị; ở đây được quy về đầu cành gần nhất của cây đang xem.
import * as T from 'three';
import {TREES,DECOR,KIND,Q,buildTree,decorate,giftPile,giftObject,ornament,topper,dotTex,rng} from './tree.js';
import {SCENES,buildScene} from './scenes.js';
const OLD_H=4.39,V=(x,y,z)=>new T.Vector3(x,y,z);
export {TREES,DECOR,SCENES,KIND,T,Q,giftObject,topper};
export function create(canvas,{lite=false}={}){
  Q.needles=lite?54:92;
  let R=null;try{R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){console.warn('WebGL:',e.message)}
  if(R){R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false}
  const S=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.5,400),holder=new T.Group();S.add(holder);
  if(R){const e=new T.Scene(),r=rng(5);e.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:'#2a3350',side:T.BackSide})));const q=(c,k,x,y,z,w,h)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));o.position.set(x,y,z);o.lookAt(0,0,0);e.add(o)};q('#ffe2bd',7,-7,6,9,5,6);q('#a9c6ff',4,10,4,3,3,8);q('#ffb068',4,4,-3,10,8,2);q('#fff',3,0,14,0,10,10);q('#cdd8f5',.8,0,-12,0,26,26);for(let i=0;i<46;i++){const a=r()*6.3;q('#ffbe6b',10,Math.cos(a)*11,(r()-.4)*12,Math.sin(a)*11,.35,.35)}const P=new T.PMREMGenerator(R);S.environment=P.fromScene(e,.015).texture;P.dispose();S.environmentIntensity=.5}
  const key=new T.DirectionalLight(),rim=new T.DirectionalLight(),hemi=new T.HemisphereLight(),base=new T.PointLight('#ffb060',13,9,1.6);key.position.set(-6,10,11);key.castShadow=true;key.shadow.mapSize.setScalar(lite?1024:2048);Object.assign(key.shadow.camera,{left:-10,right:10,top:13,bottom:-7,near:1,far:40});key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=5;rim.position.set(7,7,-9);base.position.set(0,1.3,3.3);S.add(key,rim,hemi,base);
  // tuyết
  const N=1100,sp=new Float32Array(N*3),r=rng(3);for(let i=0;i<N;i++)sp.set([(r()-.5)*26,r()*14,(r()-.5)*24-2],i*3);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));const su={t:{value:0},x:{value:0}},sm=new T.PointsMaterial({map:dotTex(),color:'#fff',size:.32,transparent:true,opacity:.95,depthWrite:false});sm.onBeforeCompile=s=>{Object.assign(s.uniforms,su);s.vertexShader='uniform float t,x;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.y=mod(position.y-t*(.45+fract(position.x*3.7)*.4),14.)-.5;transformed.x=mod(position.x+13.+x*(.7+fract(position.z*2.3)*.6),26.)-13.+sin(t*.5+position.z*2.)*.35;')};const snow=new T.Points(sg,sm);snow.frustumCulled=false;S.add(snow);
  // bụi sáng quanh cây
  const MN=260,mp=new Float32Array(MN*3);for(let i=0;i<MN;i++){const h=r(),a=i*2.4,q=(.5+2.3*Math.pow(1-h,.85))*(.95+r()*.3);mp.set([Math.cos(a)*q,.4+h*6.4,Math.sin(a)*q],i*3)}const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(mp,3));const mu={t:{value:0}},mm=new T.PointsMaterial({map:dotTex(),color:'#ffdf9e',size:.13,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending});mm.onBeforeCompile=s=>{s.uniforms.t=mu.t;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.y+=sin(t*.42+position.x*9.)*.12;transformed.x+=sin(t*.3+position.z*7.)*.12;').replace('#include <fog_vertex>','#include <fog_vertex>\ngl_PointSize*=.35+.65*abs(sin(t*.7+position.y*13.));')};const motes=new T.Points(mg,mm);motes.frustumCulled=false;holder.add(motes);
  const st={tree:null,decor:null,scene:null,auto:true,seed:1,top:null,yaw:0};let tree,deco,pile,scn,top,gifts=new T.Group(),list=[],spots=new Map();holder.add(gifts);const cache={},pops=new Map();
  const drop=(p,o)=>{if(!o)return;p.remove(o);o.traverse(m=>{if(m.isInstancedMesh){m.geometry.dispose();m.dispose()}})};
  const near=(p,skip)=>{const s=tree.userData.H/OLD_H,a=Math.atan2(p[2],p[0]),y=p[1]*s;let b=null,bd=1e9;for(const q of tree.userData.tips){if(q.u>.9||q.u<.02||skip?.some(o=>o.distanceTo(q.p)<.62*(1-.4*q.u)))continue;const da=Math.atan2(Math.sin(q.a-a),Math.cos(q.a-a))*Math.max(.5,q.len),dy=q.p.y-y,e=da*da+dy*dy;if(e<bd)bd=e,b=q}return b};
  const toOld=q=>{const s=tree.userData.H/OLD_H;return[Math.cos(q.a)*Math.min(1.9,q.len/s),Math.min(4.4,Math.max(.25,q.p.y/s)),Math.sin(q.a)*Math.min(1.9,q.len/s)]};
  const hangPos=q=>[q.p.x*1.05,q.p.y-.24,q.p.z*1.05];
  function hang(){holder.remove(gifts);gifts=new T.Group();spots=new Map();const occ=[];for(const g of list){const q=near(g.p,occ)||near(g.p);if(!q)continue;occ.push(q.p);const o=giftObject(g.kind);o.position.set(q.p.x*1.05,q.p.y+.03,q.p.z*1.05);o.rotation.y=Math.PI/2-q.a;const s=1.32-.4*q.u;o.scale.setScalar(s);o.userData.s=s;o.userData.id=String(g.id);gifts.add(o);spots.set(String(g.id),{q,pos:hangPos(q),o})}holder.add(gifts);adorn(occ)}
  function adorn(occ=[...spots.values()].map(v=>v.q.p)){if(deco)holder.remove(deco);deco=st.auto?decorate(tree.userData.tips,st.decor,st.seed,occ,lite?70:104):new T.Group();holder.add(deco);touch()}
  function crown(){if(top)holder.remove(top);top=topper(st.top||'auto',DECOR[st.decor],st.decor);top.position.y=tree.userData.H+(top.userData.lift||.4);holder.add(top);touch()}
  let env={snow:35,wind:12,fog:8,bright:90,day:0},fx={brightness:45,particles:65,bloom:30,spark:true,trail:true,stars:true},tp={size:100,glow:45,twinkle:true},wx=0,lastT=0,W=1,Hh=1;
  const touch=()=>{if(R)R.shadowMap.needsUpdate=true};
  const day=new T.Color('#fff6e6'),dayH=new T.Color('#cfe0f2'),tmp=V(0,0,0);
  function relight(){const s=SCENES[st.scene];if(!s)return;const d=s.indoor?env.day*.25:env.day*(st.scene==='mountain'?.6:.92);key.color.set(s.key[0]).lerp(day,d);key.intensity=s.key[1]+d*1.1;rim.color.set(s.rim[0]);rim.intensity=s.rim[1]*(1-d*.5);hemi.color.set(s.hemi[0]).lerp(dayH,d);hemi.groundColor.set(s.hemi[1]).lerp(dayH,d*.6);hemi.intensity=s.hemi[2]+d*.7;
    S.fog.color.set(s.fog[0]).lerp(new T.Color('#c3d0dc'),d);S.fog.density=s.indoor?0:(s.fog[1]*(1+d*.2)+env.fog/100*.035*Math.min(1,env.fog/30))*17.5/Math.max(17.5,cam.position.z);const u=scn?.userData.sky?.material.uniforms;if(u){u.day.value=d;u.fg.value=Math.min(1,env.fog/100*1.15)}
    snow.visible=!s.indoor&&env.snow>1;sg.setDrawRange(0,Math.round(N*Math.min(1,env.snow/100*(lite?.7:1)+.02)));
    const b=fx.brightness/45,l=env.bright/90;base.intensity=13*Math.min(1.7,b)*l*(1-d*.6);if(tree){const u=tree.userData;u.fm.uniformsX.uG.value=u.g0*b*l*(fx.trail?1:.12);u.bm.visible=u.glow.visible=fx.trail&&l>.02;u.glow.material.size=.8*(.45+fx.bloom/30*.55);u.go=.6*Math.min(1.5,.25+b*.75)*l*(1-d*.35)*(fx.bloom>0?1:0)}
    motes.visible=fx.spark&&fx.particles>0;mg.setDrawRange(0,Math.round(MN*fx.particles/100));mm.opacity=.6*Math.min(1.4,b);if(top?.userData.glow){top.scale.setScalar(tp.size/100);top.userData.glow.material.opacity=tp.glow/45*.5}}
  const api={ok:!!R,R,S,cam,st,holder,
    get decorCount(){return deco?.userData.count||0},
    set(n){const c={...st,...n},ch=k=>c[k]!==st[k],sc=ch('scene'),tr=ch('tree'),de=ch('decor'),au=ch('auto')||ch('seed'),to=ch('top');Object.assign(st,c);
      if(sc){if(scn)S.remove(scn);scn=cache[st.scene]||=buildScene(st.scene);S.add(scn);S.background=new T.Color(SCENES[st.scene].sky[0]);S.fog=new T.FogExp2('#000',.01)}
      if(tr||de){drop(holder,tree);tree=buildTree(st.tree,st.decor,{bulbs:lite?190:250});tree.userData.g0=tree.userData.fm.uniformsX.uG.value;holder.add(tree);base.color.set(DECOR[st.decor].light)}
      if(de){if(pile)S.remove(pile);pile=giftPile(st.decor);S.add(pile)}
      if(tr||de)hang();else if(au)adorn();if(tr||de||to)crown();if(sc||tr||de||au||to){relight();touch()}},
    tune(e,f,t){Object.assign(env,e);Object.assign(fx,f);Object.assign(tp,t);relight()},
    setGifts(a){const k=a.map(o=>o.id+o.kind).join();if(k===api._k&&a.length===list.length)return;api._k=k;list=a;if(tree)hang()},
    giftPos(o){const s=o.id!=null&&spots.get(String(o.id));if(s)return s.pos;const q=near(o.p);return q?hangPos(q):[0,2,2]},
    project(p){tmp.set(p[0],p[1],p[2]).applyAxisAngle(V(0,1,0),-st.yaw);const z=cam.position.z-tmp.z;tmp.project(cam);return[(tmp.x+1)/2*W,(1-tmp.y)/2*Hh,z]},
    front(p){return tmp.set(p[0],0,p[2]).applyAxisAngle(V(0,1,0),-st.yaw).z>.12*Math.hypot(p[0],p[2])},
    pick(x,y,lim=52){let b=null,bd=1e9;for(const q of tree.userData.tips){if(q.u>.9||q.u<.02)continue;const h=hangPos(q);if(!api.front(h))continue;const p=api.project(h),d=Math.hypot(p[0]-x,p[1]-y);if(d<lim&&d+p[2]*3<bd)bd=d+p[2]*3,b=q}return b&&toOld(b)},
    autoSpot(taken){const occ=taken.map(o=>near(o.p)?.p).filter(Boolean),c=tree.userData.tips.filter(q=>q.u>.14&&q.u<.74&&api.front(hangPos(q))),f=c.filter(q=>occ.every(o=>o.distanceTo(q.p)>.75)),l=f.length?f:c;return l.length?toOld(l[Math.floor(Math.random()*l.length)]):null},
    hit(x,y,min=26){let b=null,bd=1e9;for(const[id,s]of spots){if(!api.front(s.pos))continue;const p=api.project(s.pos),rad=Math.max(min,.3*Hh/(2*Math.tan(cam.fov*Math.PI/360)*p[2])),d=Math.hypot(p[0]-x,p[1]-y);if(d<rad&&d<bd)bd=d,b=id}return b},
    pop(id){pops.set(String(id),1)},
    size(w,h,pr){W=w;Hh=h;if(R){R.setPixelRatio(pr);R.setSize(w,h,false)}},
    view({x=0,y=0,zoom=1,room=1}){cam.aspect=W/Hh;const tan=Math.tan(cam.fov*Math.PI/360),d=Math.max(17.5,6.2/(2*tan*Math.max(.1,room*W/Hh)))/zoom;cam.position.set(0,3.5,d);cam.lookAt(0,3.45,0);cam.setViewOffset(W,Hh,-x,-y,W,Hh);cam.updateProjectionMatrix();cam.updateMatrixWorld()},
    draw(t,still){const dt=Math.min(.1,Math.max(0,t-lastT));lastT=t;holder.rotation.y=-st.yaw;if(!still)wx+=dt*env.wind*.045;su.t.value=t*(.75+env.wind/90);su.x.value=wx;mu.t.value=t;const u=scn?.userData;if(u?.sky)u.sky.material.uniforms.t.value=t;if(u?.fire)u.fire.material.uniforms.t.value=t+1.3;
      if(tree)tree.userData.glow.material.opacity=tree.userData.go*(fx.stars&&!still?.9+.1*Math.sin(t*1.7):1);if(top){top.rotation.y=st.yaw+(still||!tp.twinkle?0:Math.sin(t*.5)*.25)}
      for(const[id,v]of pops){const o=spots.get(id)?.o,n=still?0:v-dt*.9;if(!o||n<=0){if(o)o.scale.setScalar(o.userData.s);pops.delete(id);touch()}else{pops.set(id,n);o.scale.setScalar(o.userData.s*(1+.55*Math.sin((1-n)*Math.PI*2.5)*n))}}
      if(R)R.render(S,cam)}};
  return api}
