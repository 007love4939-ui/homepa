// Dựng cây, đồ trang trí và quà bằng hình khối 3D thật.
import * as T from 'three';
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const V=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2,GA=2.39996;
const C=c=>new T.Color(c);

export const TREES={
 noel:{name:'Thông cổ điển',H:6.5,R:2.45,p:.92,tiers:9,depth:.2,n:300,lift:.12,droop:.42,sprig:.62,base:'#0b2a17',tip:'#3f7d3c',snow:.1,bark:'#4a3222'},
 snow_silver:{name:'Phủ tuyết',H:6.5,R:2.4,p:.95,tiers:7,depth:.32,n:330,lift:.2,droop:.46,sprig:.62,base:'#1d3a34',tip:'#6f9488',snow:1,bark:'#5b4738'},
 ice_blue:{name:'Vân sam xanh băng',H:6.3,R:2.35,p:1.02,tiers:10,depth:.14,n:320,lift:.42,droop:.32,sprig:.54,base:'#1c4a5c',tip:'#8fc6d4',snow:.35,bark:'#4c4340'},
 deep_blue:{name:'Lam đêm',H:7,R:1.75,p:.86,tiers:12,depth:.16,n:320,lift:.05,droop:.5,sprig:.52,base:'#081c46',tip:'#3866b0',snow:.28,bark:'#352c33'},
 pink_dream:{name:'Mộng hồng',H:5.9,R:2.35,p:.74,tiers:7,depth:.2,n:320,lift:.3,droop:.38,sprig:.5,base:'#a8506c',tip:'#f7b9c6',snow:.3,bark:'#7a5148'},
 glow_white:{name:'Trắng champagne',H:6.5,R:2.2,p:.95,tiers:8,depth:.3,n:290,lift:.25,droop:.36,sprig:.58,base:'#d8cdb9',tip:'#fff8ea',snow:.7,bark:'#8a6e50'},
};
export const DECOR={
 classic:{name:'Đỏ vàng cổ điển',kinds:['ball','ball','ridge','bell','ball','drop','bow'],cols:['#b3101f','#d99a2b','#8d0b18','#e8c06a','#c21d2a'],bead:'#e0a83e',light:'#ffc069',rib:'#b3101f',wrap:['#a5121f','#efe3cd','#1f4a34'],top:'star'},
 ice:{name:'Thủy tinh băng',kinds:['ball','drop','flake','ridge','ball','flake','drop'],cols:['#cfe6f2','#6fa6c9','#f4f7fa','#2f6c9c','#b8c6d6'],bead:'#eef4fa',light:'#e6f0ff',rib:'#7fb0cf',wrap:['#eaf1f6','#5d93b8','#b9c9d8'],top:'star'},
 candy:{name:'Kẹo ngọt',kinds:['cane','ginger','ball','cane','ridge','ginger','ball'],cols:['#d5202f','#fff4ea','#ef8fa2','#fff4ea','#5fae83'],bead:'#fff1e4',light:'#ffd9a0',rib:'#d5202f',wrap:['#f7b7c2','#fff3e6','#cf2434'],top:'star'},
 rustic:{name:'Gỗ và quả thông',kinds:['cone','wood','bow','ball','cone','bell','wood'],cols:['#a2532f','#d9b98b','#7a2b20','#c9853f'],bead:'#8c2f22',light:'#ffb45e',rib:'#8c2f22',wrap:['#b98a57','#d8bd92','#6b2a1f'],top:'star'},
 viet:{name:'Đèn ông sao',kinds:['lantern','ball','lantern','drop','ball','bow'],cols:['#d8261c','#f2a51d','#1d8a6b','#e2573a'],bead:'#f0b030',light:'#ffb84d',rib:'#d8261c',wrap:['#d8261c','#f2b233','#1b7a60'],top:'lantern'},
};

/* ---------- tiện ích hình khối ---------- */
export function merge(parts){ // [{g,c,m}] → một hình có màu theo đỉnh
  let n=0;const list=parts.map(({g,c,m})=>{g=g.index?g.toNonIndexed():g.clone();if(m)g.applyMatrix4(m);if(!g.attributes.normal)g.computeVertexNormals();n+=g.attributes.position.count;return{g,c:C(c||'#fff')}});
  const p=new Float32Array(n*3),q=new Float32Array(n*3),k=new Float32Array(n*3);let o=0;
  for(const{g,c}of list){p.set(g.attributes.position.array,o*3);q.set(g.attributes.normal.array,o*3);const m=g.attributes.position.count,own=g.attributes.color;for(let i=0;i<m;i++){k[(o+i)*3]=own?own.array[i*3]:c.r;k[(o+i)*3+1]=own?own.array[i*3+1]:c.g;k[(o+i)*3+2]=own?own.array[i*3+2]:c.b}o+=m}
  const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(p,3));r.setAttribute('normal',new T.BufferAttribute(q,3));r.setAttribute('color',new T.BufferAttribute(k,3));return r}
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),typeof s==='number'?V(s,s,s):V(...s));
export function rbox(w,h,d,r=.04){const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b-r);s.lineTo(a,-b-r);s.absarc(a,-b,r,-Math.PI/2,0);s.lineTo(a+r,b);s.absarc(a,b,r,0,Math.PI/2);s.lineTo(-a,b+r);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.lineTo(-a-r,-b);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r*.6,bevelEnabled:true,bevelSize:0.0001,bevelThickness:r*.6,bevelSegments:2,curveSegments:5});g.translate(0,0,-(d-2*r*.6)/2);return g}
function strip(pts,w,ax=V(0,0,1)){const p=[],n=pts.length;for(let i=0;i<n-1;i++){const a=pts[i],b=pts[i+1],h=ax.clone().multiplyScalar(w/2);const a1=a.clone().sub(h),a2=a.clone().add(h),b1=b.clone().sub(h),b2=b.clone().add(h);for(const v of[a1,b1,a2,a2,b1,b2])p.push(v.x,v.y,v.z)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}
export function bowGeo(s=1,col='#b3101f'){const parts=[];for(const d of[-1,1])for(const[k,rz]of[[1,.32],[.8,-.15]]){const pts=[];for(let i=0;i<=22;i++){const a=i/22*Math.PI*2,r=Math.sin(a/2);pts.push(V(d*k*.5*r*(1-.18*Math.cos(a)),.17*k*Math.sin(a)*(-1)*r+.02,0))}
    parts.push({g:strip(pts,.17),c:col,m:M(0,0,k<1?.05:0,0,0,d*rz)})}
  for(const d of[-1,1]){const pts=[];for(let i=0;i<=8;i++){const u=i/8;pts.push(V(d*(.08+.3*u),-.05-.42*u+.05*Math.sin(u*6),.03*Math.sin(u*5)))}parts.push({g:strip(pts,.14),c:col})}
  parts.push({g:new T.SphereGeometry(.085,12,8),c:col,m:M(0,0,0,0,0,0,[1,.9,1.2])});const g=merge(parts);g.scale(s,s,s);return g}
const lathe=(pts,n=28)=>new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),n);
function starShape(R,r,n=5){const s=new T.Shape();for(let i=0;i<n*2;i++){const a=i*Math.PI/n+Math.PI/2,q=i%2?r:R;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}s.closePath();return s}
export function starGeo(R,r,d,n=5){const p=[];for(let i=0;i<n*2;i++){const f=j=>{const a=j*Math.PI/n+Math.PI/2,q=j%2?r:R;return[Math.cos(a)*q,Math.sin(a)*q,0]};const a=f(i),b=f(i+1);p.push(0,0,d,...a,...b,0,0,-d,...b,...a)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}

/* ---------- vật liệu ---------- */
const mats={};
const mat=(k,o)=>mats[k]||=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,...o});
const glass=()=>mat('glass',{metalness:.55,roughness:.09,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.7});
const satin=()=>mat('satin',{metalness:.35,roughness:.42,envMapIntensity:1.1,sheen:.4});
const metal=()=>mat('metal',{metalness:1,roughness:.24,envMapIntensity:1.8});
const matte=()=>mat('matte',{roughness:.72});
const gloss=()=>mat('gloss',{roughness:.22,clearcoat:.9,clearcoatRoughness:.12});

/* ---------- đồ trang trí: gốc toạ độ là điểm treo ---------- */
const cap=y=>[{g:new T.CylinderGeometry(.045,.05,.055,14),c:'#d9ab4e',m:M(0,y,0)},{g:new T.TorusGeometry(.03,.008,6,14),c:'#d9ab4e',m:M(0,y+.05,0)}];
const cache={};
export const ORN={
 ball:{name:'Bóng thủy tinh',f:c=>[[glass(),[{g:new T.SphereGeometry(.21,36,24),c,m:M(0,-.27,0)}]],[metal(),cap(-.05)]]},
 ridge:{name:'Bóng khía vàng',f:c=>{const g=new T.SphereGeometry(.21,72,40),p=g.attributes.position,k=new Float32Array(p.count*3),a=C(c),b=C('#e9bd63');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=1+.045*Math.cos(Math.atan2(z,x)*12)*(1-Math.abs(y/.21));p.setXYZ(i,x*w,y*1.06,z*w);const q=Math.abs(y)<.045?b:a;k.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new T.BufferAttribute(k,3));g.computeVertexNormals();return[[satin(),[{g,c,m:M(0,-.28,0)}]],[metal(),cap(-.05)]]}},
 drop:{name:'Giọt nước',f:c=>[[glass(),[{g:lathe([[0,-.62],[.012,-.56],[.02,-.5],[.05,-.44],[.12,-.38],[.165,-.3],[.17,-.25],[.14,-.18],[.075,-.13],[.05,-.1],[.045,-.06],[0,-.05]]),c}]],[metal(),cap(-.04)]]},
 bell:{name:'Chuông vàng',f:()=>[[metal(),[{g:lathe([[.0,-.08],[.07,-.09],[.12,-.14],[.14,-.22],[.155,-.31],[.2,-.39],[.225,-.42],[.21,-.425],[.15,-.36],[.12,-.2],[0,-.12]]),c:'#e3ad43'},{g:new T.SphereGeometry(.05,14,10),c:'#c98d2c',m:M(0,-.42,0)}]],[satin(),[{g:bowGeo(.42,'#b3101f'),m:M(0,-.07,.09)}]]]},
 bow:{name:'Nơ lụa',f:c=>[[satin(),[{g:bowGeo(.72,c),m:M(0,-.1,.05)}]]]},
 flake:{name:'Bông tuyết',f:()=>{const q=[];for(let i=0;i<6;i++){const a=i*Math.PI/3,add=(x,y,l,r)=>q.push({g:new T.BoxGeometry(.026,l,.026),c:'#eef6ff',m:M(0,-.3,0,0,0,a).multiply(M(x,y,0,0,0,r))});add(0,.13,.26,0);for(const[y,l]of[[.12,.12],[.19,.09]])for(const s of[-1,1])add(s*l*.35,y+l*.35,l,-s*.8)}q.push({g:new T.SphereGeometry(.03,10,8),c:'#fff',m:M(0,-.3,0)});return[[mat('flake',{roughness:.15,metalness:.25,clearcoat:1,envMapIntensity:1.6}),q]]}},
 cane:{name:'Kẹo gậy',f:()=>{const P=[];for(let i=0;i<=10;i++)P.push(V(.1,-.56+.036*i,0));for(let i=1;i<=10;i++){const a=i/10*Math.PI*1.05;P.push(V(Math.cos(a)*.1,-.2+Math.sin(a)*.1,0))}const g=new T.TubeGeometry(new T.CatmullRomCurve3(P),110,.036,12),n=g.attributes.position.count,k=new Float32Array(n*3),r=C('#c81426'),w=C('#fff6ee');for(let i=0;i<n;i++){const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i),q=((u*9+v)%1)<.45?r:w;k.set([q.r,q.g,q.b],i*3)}g.setAttribute('color',new T.BufferAttribute(k,3));return[[gloss(),[{g}]],[satin(),[{g:bowGeo(.34,'#1f7a4a'),m:M(.1,-.33,.05)}]]]}},
 ginger:{name:'Bánh gừng',f:()=>{const s=new T.Shape();const pts=[[0,.27],[.09,.23],[.1,.13],[.06,.07],[.2,.07],[.22,-.0],[.1,-.03],[.1,-.1],[.17,-.25],[.09,-.29],[0,-.14]];const all=[...pts,...pts.slice(1,-1).reverse().map(([x,y])=>[-x,y])];const cv=new T.CatmullRomCurve3(all.map(([x,y])=>V(x,y,0)),true,'centripetal').getPoints(70);cv.forEach((v,i)=>s[i?'lineTo':'moveTo'](v.x,v.y));
   const q=[{g:new T.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:3}),c:'#a65f2a'}],ic=(x,y,r=.013)=>q.push({g:new T.SphereGeometry(r,8,6),c:'#fff6e8',m:M(x,y,.063)});ic(-.035,.185);ic(.035,.185);for(let i=-3;i<=3;i++)ic(i*.014,.137+Math.abs(i)*.004,.008);const line=(x,y,l,r)=>q.push({g:new T.CapsuleGeometry(.008,l,3,6),c:'#fff6e8',m:M(x,y,.062,0,0,r)});for(const d of[-1,1]){line(d*.165,.032,.05,d*.15);line(d*.115,-.21,.07,d*1.2)}for(const y of[.03,-.03,-.09])q.push({g:new T.SphereGeometry(.016,8,6),c:'#c81426',m:M(0,y,.063)});return[[matte(),q.map(o=>({...o,m:M(0,-.32,0).multiply(o.m||M())}))]]}},
 cone:{name:'Quả thông',f:()=>{const q=[{g:new T.SphereGeometry(.09,10,8),c:'#4a2d1a',m:M(0,-.26,0,0,0,0,[1,2,1])}];for(let i=0;i<90;i++){const u=i/90,a=i*GA,r=.15*Math.sin(Math.PI*(.12+.8*u))*(1.05-.35*(1-u)),y=-.48+.42*u;q.push({g:new T.SphereGeometry(.043,7,5),c:i%3?'#7d5230':'#94663d',m:M(Math.cos(a)*r,y,Math.sin(a)*r,0,-a,.75,[1.1,.32,.85])});if(i%2)q.push({g:new T.SphereGeometry(.018,5,4),c:'#f3eee6',m:M(Math.cos(a)*(r+.036),y+.03,Math.sin(a)*(r+.036))})}return[[matte(),q],[satin(),[{g:bowGeo(.36,'#8c2f22'),m:M(0,-.05,.05)}]]]}},
 wood:{name:'Sao gỗ',f:()=>[[matte(),[{g:new T.ExtrudeGeometry(starShape(.25,.115),{depth:.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.012}),c:'#c99a62',m:M(0,-.3,0)},{g:new T.ExtrudeGeometry(starShape(.13,.06),{depth:.02,bevelEnabled:false}),c:'#8c2f22',m:M(0,-.3,.036)}]]]},
 lantern:{name:'Đèn ông sao',f:()=>{const g=starGeo(.29,.115,.09),q=[],tube=(a,b,r=.011)=>{const d=b.clone().sub(a),m=new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),V(1,1,1));q.push({g:new T.CylinderGeometry(r,r,d.length(),6),c:'#f0b030',m:M(0,-.36,0).multiply(m)})};
   for(let i=0;i<10;i++){const f=j=>{const a=j*Math.PI/5+Math.PI/2,R=j%2?.115:.29;return V(Math.cos(a)*R,Math.sin(a)*R,0)};tube(f(i),f(i+1));tube(f(i),V(0,0,.09),.006)}q.push({g:new T.TorusGeometry(.31,.012,8,44),c:'#f0b030',m:M(0,-.36,0)});for(let i=0;i<7;i++)q.push({g:new T.CylinderGeometry(.006,.006,.2,4),c:'#f0b030',m:M((i-3)*.012,-.76,0,0,0,(i-3)*.05)});
   return[[mat('lan',{roughness:.3,emissive:'#ff2a10',emissiveIntensity:.3,clearcoat:.6}),[{g,c:'#e0241a',m:M(0,-.36,0)}]],[metal(),q]]}},
 holly:{name:'Nhánh holly',f:()=>{const s=new T.Shape(),P=[[0,-.3],[.05,-.2],[.13,-.2],[.09,-.1],[.17,-.05],[.1,.04],[.14,.13],[.05,.15],[0,.28]];s.moveTo(...P[0]);for(let i=1;i<P.length;i++)s.quadraticCurveTo((P[i-1][0]+P[i][0])/2-.025,(P[i-1][1]+P[i][1])/2,...P[i]);for(let i=P.length-2;i>=0;i--)s.quadraticCurveTo(-((P[i+1][0]+P[i][0])/2-.025),(P[i+1][1]+P[i][1])/2,-P[i][0],P[i][1]);const g=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.008,bevelThickness:.01}),q=[];for(const[x,y,z,c]of[[-.17,-.24,.95,'#1f6b3a'],[.17,-.24,-.95,'#2a7d46'],[0,-.42,Math.PI,'#185a30']])q.push({g,c,m:M(x,y,0,.15,0,z)});for(const[x,y]of[[-.05,-.2],[.06,-.21],[0,-.29]])q.push({g:new T.SphereGeometry(.058,16,12),c:'#cf1528',m:M(x,y,.07)});return[[gloss(),q]]}},
 bells:{name:'Cặp chuông',f:()=>{const b=ORN.bell.f()[0][1],q=[];for(const d of[-1,1])for(const o of b)q.push({...o,m:M(d*.13,-.04,d*.03,0,0,d*.38,.8).multiply(o.m||M())});return[[metal(),q],[satin(),[{g:bowGeo(.6,'#b3101f'),m:M(0,-.07,.12)}]]]}},
 star:{name:'Ngôi sao vàng',f:()=>[[mat('gstar',{metalness:1,roughness:.22,envMapIntensity:1.8,flatShading:true}),[{g:starGeo(.29,.12,.085),c:'#f0b845',m:M(0,-.3,0)}]],[metal(),cap(-.01)]]},
 icicle:{name:'Băng treo',f:()=>[[mat('ice',{roughness:.08,metalness:.2,clearcoat:1,envMapIntensity:2,transparent:true,opacity:.88}),[{g:lathe([[0,-.72],[.02,-.6],[.035,-.5],[.03,-.45],[.055,-.36],[.05,-.31],[.08,-.2],[.07,-.12],[.03,-.06],[0,-.05]],9),c:'#d3ecfb'}]],[metal(),cap(-.04)]]},
 pearl:{name:'Ngọc trai',f:()=>[[mat('pearl',{roughness:.2,metalness:.15,clearcoat:1,iridescence:1,iridescenceIOR:1.6,envMapIntensity:1.2}),[{g:new T.SphereGeometry(.2,36,24),c:'#fbf1e2',m:M(0,-.26,0)}]],[metal(),[...cap(-.05),{g:new T.TorusGeometry(.2,.012,8,40),c:'#e0ae4c',m:M(0,-.26,0,Math.PI/2,0,0)}]]]},
 heart:{name:'Trái tim',f:c=>{const s=new T.Shape();s.moveTo(0,-.2);s.bezierCurveTo(-.32,.02,-.22,.24,0,.1);s.bezierCurveTo(.22,.24,.32,.02,0,-.2);return[[glass(),[{g:new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.045,bevelThickness:.06,bevelSegments:8,curveSegments:20}),c,m:M(0,-.32,-.025)}]],[metal(),cap(-.13).concat(cap(-.13))]]}},
 wreath:{name:'Vòng nguyệt quế',f:()=>{const q=[],r=rng(4),g=new T.ConeGeometry(.018,.15,4);for(let i=0;i<150;i++){const a=i/150*TAU*3,R=.2+(r()-.5)*.05;q.push({g,c:i%3?'#2c6b3a':'#1b4d2a',m:M(Math.cos(a)*R,-.32+Math.sin(a)*R,(r()-.5)*.07,(r()-.5)*1.2,0,a+(r()-.5)*1.5)})}for(let i=0;i<9;i++){const a=i/9*TAU;q.push({g:new T.SphereGeometry(.028,10,8),c:i%2?'#cf1528':'#e8b650',m:M(Math.cos(a)*.2,-.32+Math.sin(a)*.2,.07)})}return[[matte(),q],[satin(),[{g:bowGeo(.42,'#b3101f'),m:M(0,-.5,.09)}]]]}},
 gift:{name:'Hộp quà lời chúc',f:(c,rib)=>giftParts(.36,.32,.36,c,rib,-.36)},
};
function giftParts(w,h,d,c,rib,y=0){return[[mat('paper',{roughness:.5,clearcoat:.25,clearcoatRoughness:.4}),[{g:rbox(w,h,d),c,m:M(0,y,0)},{g:rbox(w*1.05,h*.2,d*1.05,.02),c,m:M(0,y+h*.45,0)}]],[satin(),[{g:rbox(w*.17,h*1.1,d*1.075,.01),c:rib,m:M(0,y+.018*h/.3,0)},{g:rbox(w*1.075,h*1.1,d*.17,.01),c:rib,m:M(0,y+.018*h/.3,0)},{g:bowGeo(w*1.05,rib),m:M(0,y+h*.66,.02)},{g:bowGeo(w*.9,rib),m:M(0,y+h*.65,0,0,1.5,0)}]]]}
export function ornament(kind,c='#b3101f',rib='#f0d9a8'){const key=kind+c+rib,L=cache[key]||=ORN[kind].f(c,rib).map(([m,p])=>[m,merge(p)]);const g=new T.Group();for(const[m,geo]of L){const o=new T.Mesh(geo,m);o.castShadow=true;g.add(o)}return g}
export function giftBox(w,h,d,c,rib){const g=new T.Group();for(const[m,p]of giftParts(w,h,d,c,rib,h/2)){const o=new T.Mesh(merge(p),m);o.castShadow=o.receiveShadow=true;g.add(o)}return g}

/* ---------- cành lá ---------- */
export const Q={needles:92};
function sprigGeo(fat){const r=rng(7),p=[],n=[],k=[],N=Q.needles,W=.0125*Math.sqrt(92/N)*(1+fat);const tri=(a,b,c,nn,ka,kc)=>{for(const v of[a,b,c])p.push(v.x,v.y,v.z);for(let i=0;i<3;i++)n.push(nn.x,nn.y,nn.z);k.push(ka,ka,ka,ka,ka,ka,kc,kc,kc)};
  for(let i=0;i<N;i++){const u=i/N,a=i*GA,z=.02+.95*u,rad=V(Math.cos(a),Math.sin(a)*.8,0),L=(.27-.1*u)*(.8+.4*r()),dir=rad.clone().multiplyScalar(.85).add(V(0,.08,.5+.55*u)).normalize(),o=V(0,0,z),side=dir.clone().cross(rad).normalize().multiplyScalar(W);tri(o.clone().add(side),o.clone().sub(side),o.clone().addScaledVector(dir,L),rad.clone().add(V(0,.35,.25)).normalize(),.45,1)}
  for(let i=0;i<4;i++){const a=i*Math.PI/2,b=a+Math.PI/2,q=x=>V(Math.cos(x)*.014,Math.sin(x)*.014,0);tri(q(a),q(b),V(0,0,1),V(Math.cos(a),Math.sin(a),0),.3,.4)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('shade',new T.Float32BufferAttribute(k.filter((_,i)=>i%3==0),1));return g}
const SG={};
export function foliageMat(t,light='#ffc069'){const m=new T.MeshStandardMaterial({roughness:.68,side:T.DoubleSide,envMapIntensity:.55});m.fat=t.snow===1?1.3:t.snow>.6?.5:0;m.uniformsX={uB:{value:C(t.base)},uT:{value:C(t.tip)},uS:{value:t.snow},uL:{value:C(light)},uG:{value:.95-.62*C(t.tip).getHSL({}).l-.58*t.snow**4}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.uniformsX);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float shade;attribute vec3 ext;varying float vSh,vUp;varying vec3 vE;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSh=shade;vE=ext;vUp=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal).y;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSh,vUp;varying vec3 vE;uniform vec3 uB,uT,uL;uniform float uS,uG;')
    .replace('#include <color_fragment>',`vec3 fc=mix(uB,uT,clamp(vSh*vSh*.8*vE.x+vE.z,0.,1.));float sn=smoothstep(.62-uS*.75,1.05-uS*.35,vUp+vE.z*.6)*smoothstep(.0,.55,uS)*smoothstep(.35,.8,vE.x);sn=max(sn,uS*.55*smoothstep(.75,1.,vSh)*vE.x);sn=max(sn,smoothstep(.75,1.,uS)*smoothstep(.12,.5,vE.x)*smoothstep(-.95,-.1,vUp+vE.z)*.96);fc=mix(fc,mix(vec3(.9,.93,.98),vec3(.8,.94,1.14),step(.99,uS)),sn);diffuseColor.rgb=fc*mix(.16,1.,vE.x);`)
    .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=uL*(diffuseColor.rgb*2.6+.02)*vE.y*uG;')};return m}
export function sprigs(list,m){const fat=m.fat||0,g=(SG[fat]||=sprigGeo(fat)).clone(),e=new Float32Array(list.length*3);list.forEach((s,i)=>e.set([s.ao,s.glow||0,s.v||0],i*3));g.setAttribute('ext',new T.InstancedBufferAttribute(e,3));const o=new T.InstancedMesh(g,m,list.length);const q=new T.Object3D();list.forEach((s,i)=>{q.position.copy(s.p);q.lookAt(s.p.clone().add(s.d));q.rotateZ(s.r||0);q.scale.set(s.l*(s.w||1),s.l*(s.w||1),s.l);q.updateMatrix();o.setMatrixAt(i,q.matrix)});o.castShadow=o.receiveShadow=true;o.frustumCulled=false;return o}

let dot;export function dotTex(){if(dot)return dot;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.65)');g.addColorStop(.35,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return dot=new T.CanvasTexture(c)}

/* mã quà trong cơ sở dữ liệu → vật 3D */
export const KIND={ball:['ball','#b3101f'],gold:['bell'],crystal:['flake'],bow:['holly'],bell:['bells'],candy:['cane'],star:['star'],gift:['gift','#b3101f','#f3d793'],light:['lantern'],drop:['drop','#2f6c9c'],icicle:['icicle'],pinecone:['cone'],pearl:['pearl'],heart:['heart','#c2203a'],ribbon:['wreath']};
export function giftObject(kind){const[k,c,r]=KIND[kind]||KIND.gift;return ornament(k,c,r)}

export function topper(kind,d,decorId){const G=new T.Group(),k=kind==='auto'?(d.top==='lantern'?'lantern':decorId==='ice'?'ice':decorId==='rustic'?'wood':'gold'):kind;G.userData.kind=k;if(k==='none')return G;
  const star=(col,R=.46,r=.19,n=5)=>{const o=new T.Mesh(starGeo(R,r,.15,n),new T.MeshPhysicalMaterial({color:col,metalness:.85,roughness:.24,emissive:col,emissiveIntensity:.32,envMapIntensity:1.8,flatShading:true}));o.castShadow=true;return o};let o,glow=d.light;
  if(k==='lantern'){o=ornament('lantern');o.position.y=.36*1.9;o.scale.setScalar(1.9);G.userData.lift=.42}
  else if(k==='snow'){o=ornament('flake');o.scale.setScalar(1.75);o.position.y=.3*1.75;glow='#dceeff'}
  else if(k==='moon'){const s=new T.Shape();s.absarc(0,0,.44,.62,TAU-.62,false);s.absarc(.24,0,.31,TAU-.98,.98,true);o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.08,bevelEnabled:true,bevelSize:.03,bevelThickness:.04,bevelSegments:3,curveSegments:32}),new T.MeshPhysicalMaterial({color:'#f3c25a',metalness:.8,roughness:.25,emissive:'#f3c25a',emissiveIntensity:.35,envMapIntensity:1.6}));o.rotation.z=.35;o.castShadow=true;glow='#ffd98a'}
  else{o=star({gold:'#f3b843',ice:'#e8f1fa',wood:'#c98b45',light:'#fff6dc',rose:'#f39bb8'}[k]||'#f3b843',k==='light'?.52:.46,k==='light'?.13:.19,k==='light'?8:5);glow={ice:'#dceeff',rose:'#ffb4d2',light:'#fff3d0'}[k]||d.light}
  G.add(o);const gs=new T.Sprite(new T.SpriteMaterial({map:dotTex(),color:glow,opacity:.5,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));gs.scale.setScalar(3.2);G.add(gs);G.userData.glow=gs;return G}

export function buildTree(id,decorId,opt={}){
  const t=TREES[id],d=DECOR[decorId],r=rng(opt.seed||21),G=new T.Group(),y0=.62,L=[],tips=[];
  const rad=u=>(t.R*Math.pow(1-u,t.p)+.07)*(1-t.depth*((u*t.tiers)%1));
  for(let i=0;i<t.n;i++){const u=Math.pow(i/t.n,1.22)*.985,a=i*GA+r()*.35,len=rad(u)*(.9+.2*r()),dir=V(Math.cos(a),0,Math.sin(a)),side=V(-dir.z,0,dir.x),yy=y0+u*(t.H-y0),steep=t.lift+u*u*.9,at=s=>dir.clone().multiplyScalar(len*s).setY(yy+steep*len*s-t.droop*len*s*s+.12);
    const S=t.sprig*(.34+.66*Math.pow(1-u,.8)),n=Math.max(2,Math.round(len/(S*.36)));
    for(let j=0;j<n;j++){const s=.22+.78*(j/n),p=at(s),f=at(Math.min(1.05,s+.12)).sub(p).normalize(),ao=T.MathUtils.clamp((s-.1)*1.1,0,1),v=(r()-.5)*.22;
      if(j===n-1||j%2===0)L.push({p,d:f,l:S*(.85+.3*r()),ao,v,r:r()*6});
      const spread=S*(1.02-.3*s);for(const q of[-1,1]){const dd=f.clone().multiplyScalar(.75).addScaledVector(side,q*(.75+.3*r())).add(V(0,(r()-.4)*.25,0)).normalize();L.push({p:p.clone(),d:dd,l:spread*(.8+.35*r()),ao:ao*.94,v:v+(r()-.5)*.1,r:r()*6})}}
    tips.push({p:at(.93),a,u,len})}
  for(let i=0;i<9;i++){const a=i*GA;L.push({p:V(0,t.H-.5+i*.05,0),d:V(Math.cos(a)*.5,1,Math.sin(a)*.5).normalize(),l:.34,ao:1,v:.1,r:i})}
  // dây đèn xoắn quanh cây
  const bulbs=[],NB=opt.bulbs||250;for(let i=0;i<NB;i++){const u=.015+.95*(1-Math.pow(1-i/NB*.99,.66)),a=i*.245+r()*.08;let best,bd=9;for(const q of tips){const du=(q.u-u)*t.H,da=Math.atan2(Math.sin(q.a-a),Math.cos(q.a-a))*q.len,e=du*du+da*da;if(e<bd)bd=e,best=q}bulbs.push(best.p.clone().multiply(V(.97,1,.97)).add(V((r()-.5)*.16,(r()-.3)*.14,(r()-.5)*.16)))}
  for(const s of L){let g=0;const c=s.p.clone().addScaledVector(s.d,s.l*.5);for(const b of bulbs){const q=b.distanceToSquared(c);if(q<.6)g+=Math.exp(-q*11)}s.glow=Math.min(g,2.2)*.95}
  const fm=foliageMat(t,d.light),fol=sprigs(L,fm);G.add(fol);
  const core=new T.Mesh(new T.ConeGeometry(t.R*.5,t.H*.86,20,1),new T.MeshStandardMaterial({color:C(t.base).multiplyScalar(.3),roughness:1}));core.position.y=y0+t.H*.4;G.add(core);
  const trunk=new T.Mesh(new T.CylinderGeometry(.13,.2,1.5,12),new T.MeshStandardMaterial({color:t.bark,roughness:.95}));trunk.position.y=.6;trunk.castShadow=true;G.add(trunk);
  const bm=new T.InstancedMesh(new T.SphereGeometry(.032,8,6),new T.MeshBasicMaterial({color:C(d.light).lerp(C('#fff'),.25).multiplyScalar(2.6)}),bulbs.length);bulbs.forEach((b,i)=>bm.setMatrixAt(i,new T.Matrix4().setPosition(b)));bm.frustumCulled=false;G.add(bm);
  const pg=new T.BufferGeometry().setFromPoints(bulbs),glow=new T.Points(pg,new T.PointsMaterial({map:dotTex(),color:C(d.light),size:.8,transparent:true,opacity:.62,depthWrite:false,fog:false,blending:T.AdditiveBlending}));glow.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 q4=projectionMatrix*(mvPosition+vec4(0.,0.,.38,0.));gl_Position.z=q4.z/q4.w*gl_Position.w;')};glow.renderOrder=3;G.add(glow);
  // chuỗi hạt
  let beads;{const N=560,bd=beads=new T.InstancedMesh(new T.SphereGeometry(.03,10,8),new T.MeshPhysicalMaterial({color:d.bead,metalness:.7,roughness:.22,envMapIntensity:1.6}),N);for(let i=0;i<N;i++){const u=.02+.9*(1-Math.sqrt(1-i/N)),a=-i*.082-1,sw=.09*Math.abs(Math.sin(a*2.5)),R=(t.R*Math.pow(1-u,t.p)+.07)*(1-t.depth*.4)*.99+.05;bd.setMatrixAt(i,new T.Matrix4().setPosition(Math.cos(a)*R,y0+u*(t.H-y0)+(t.lift-t.droop)*R*.9+.2+sw,Math.sin(a)*R))}bd.castShadow=true;bd.frustumCulled=false;G.add(bd)}
  G.userData={tips,rad,glow,fm,bm,beads,y0,H:t.H,sprigs:L.length};return G}

/* Treo đồ trang trí vào đầu cành, chừa chỗ cho quà của khách. */
export function decorate(tips,decorId,seed,occupied=[],count=104){const d=DECOR[decorId],r=rng(seed),G=new T.Group(),used=occupied.map(p=>({p,g:.62}));
  const list=tips.map(q=>({q,k:r()})).sort((a,b)=>a.k-b.k);let n=0;
  for(const{q}of list){if(n>=count)break;if(q.u>.92||q.u<.01)continue;const g=.54*(1-.42*q.u);if(used.some(o=>o.p.distanceTo(q.p)<Math.max(g,o.g||0)))continue;used.push({p:q.p});
    const o=ornament(d.kinds[n%d.kinds.length],d.cols[n%d.cols.length],d.rib);o.position.copy(q.p).multiply(V(1.03,1,1.03)).add(V(0,.03,0));o.rotation.y=Math.PI/2-q.a+(r()-.5)*.5;o.scale.setScalar((1.06-.42*q.u)*(.86+.24*r()));G.add(o);n++}
  G.userData.count=n;return G}
export function giftPile(decorId){const d=DECOR[decorId],g=new T.Group();[[-1.5,1.35,.95,.72,.95,0,.3],[-.55,1.95,.7,.5,.7,1,-.25],[.62,1.75,.82,.95,.82,2,.18],[1.62,1.2,.75,.55,.75,0,-.5],[-2.25,.55,.7,1,.7,2,.5],[2.35,.35,.95,.42,.7,1,.35],[1.25,2.3,.46,.36,.46,0,.7]].forEach(([x,z,w,h,b,c,ry])=>{const o=giftBox(w,h,b,d.wrap[c],c==1?d.rib:'#f3dca6');o.position.set(x,0,z);o.rotation.y=ry;g.add(o)});return g}
