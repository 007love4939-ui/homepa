/* Nhà của PA v0.9.2 — phần điều khiển trang: lời chúc, tuỳ chỉnh, nhạc nền, quản trị.
   Cảnh 3D nằm trong tree3d.js (mã nguồn ở ma-nguon-3d). */
(()=>{'use strict';const $=id=>document.getElementById(id),canvas=$('world');try{
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const coarse=matchMedia('(pointer:coarse), (any-pointer:coarse)'),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let qualityMode='auto';try{let q=localStorage.getItem('pa_quality_v1');if(['auto','low','balanced','high'].includes(q))qualityMode=q}catch(e){}
const world=TREE3D.create(canvas,{lite:qualityMode==='low'||qualityMode==='auto'&&coarse.matches&&Math.min(screen.width,screen.height)<700}),software=!world.ok;
document.body.classList.toggle('noWebgl',software);
const art=k=>'assets/orn/'+k+'.webp';
const treeLabels={noel:'Thông cổ điển',snow_silver:'Phủ tuyết',ice_blue:'Vân sam xanh băng',deep_blue:'Lam đêm',pink_dream:'Mộng hồng',glow_white:'Trắng champagne'};
let treeStyle='noel',treeStyleUnavailable=false;
const treeFxDefaults={spark:true,trail:true,stars:true,brightness:45,particles:65,bloom:30};
const fxKeys=['noel','glow_white','ice_blue','snow_silver','deep_blue','pink_dream'];const fxProfileKey='pa_tree_fx_profiles_v1';
function cleanTreeFx(src){const out={...treeFxDefaults};if(!src||typeof src!=='object')return out;for(const k of ['spark','trail','stars'])if(typeof src[k]==='boolean')out[k]=src[k];for(const k of ['brightness','particles','bloom'])if(typeof src[k]==='number'&&Number.isFinite(src[k]))out[k]=Math.max(0,Math.min(100,src[k]));return out}
let fxProfiles={};try{let saved=JSON.parse(localStorage.getItem(fxProfileKey)||'null');if(saved&&typeof saved==='object'){for(const k of fxKeys)fxProfiles[k]=cleanTreeFx(saved[k])}else{const legacy=cleanTreeFx(JSON.parse(localStorage.getItem('pa_tree_fx_v1')||'{}'));for(const k of fxKeys)fxProfiles[k]={...legacy}}}catch(e){}for(const k of fxKeys)if(!fxProfiles[k])fxProfiles[k]={...treeFxDefaults};
let treeFxSettings={...fxProfiles[treeStyle]},fxSaveTimer=0;
function flushTreeFx(){clearTimeout(fxSaveTimer);fxSaveTimer=0;try{localStorage.setItem(fxProfileKey,JSON.stringify(fxProfiles))}catch(e){}}
function saveTreeFx(){fxProfiles[treeStyle]={...treeFxSettings};clearTimeout(fxSaveTimer);fxSaveTimer=setTimeout(flushTreeFx,120)}
window.addEventListener('pagehide',flushTreeFx);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushTreeFx()});
function loadTreeFx(k){treeFxSettings={...fxProfiles[k]};refreshLightingUI();}
function refreshLightingUI(){for(const [id,k] of [['treeLightLevel','brightness'],['treeParticleLevel','particles'],['treeBloomLevel','bloom']]){$(id).value=treeFxSettings[k];$(id+'Out').textContent=Math.round(treeFxSettings[k])+'%';}for(const [id,k] of [['lightingSpark','spark'],['lightingTrail','trail'],['lightingStars','stars']])$(id).checked=treeFxSettings[k];}
let localTreeChoice=null;try{localTreeChoice=localStorage.getItem('pa_local_tree_v6')}catch(e){}let sharedTreeChoice='noel';
function refreshTreeChoices(){for(const b of document.querySelectorAll('[data-tree-choice]'))b.setAttribute('aria-pressed',String(b.dataset.treeChoice===treeStyle));const reset=$('followOwnerTree');if(reset)reset.hidden=!localTreeChoice;}
function localPickTree(k){if(!treeSelectionValid(k))return;localTreeChoice=k;try{localStorage.setItem('pa_local_tree_v6',k)}catch(e){}applyTreeStyle(k);refreshTreeChoices();}

function treeSelectionValid(k){return Object.prototype.hasOwnProperty.call(treeLabels,k)}
async function applyTreeStyle(k){if(!treeSelectionValid(k))return false;if(k!==treeStyle){saveTreeFx();treeStyle=k;loadTreeFx(k);look3D();markerViewKey='';} $('treeStyleSelect').value=k;updateTreePreview(k);refreshTreeChoices();for(const el of document.querySelectorAll('[data-live-tree]'))el.textContent=treeLabels[k];return true}
function updateTreePreview(k){$('treePreview').src='assets/thumb/tree-'+k+'.jpg'}
async function syncTreeStyle(){if(!online||treeStyleUnavailable||appearance076||appearanceLocal076)return;try{let k=await rpc('gs24_get_tree_style');if(treeSelectionValid(k)){sharedTreeChoice=k;if(!appearance076&&!appearanceLocal076&&!localTreeChoice&&k!==treeStyle)await applyTreeStyle(k)}}catch(e){if(/could not find|schema cache|PGRST|404/i.test(e.message))treeStyleUnavailable=true;console.warn('Tree style synchronization:',e.message)}}
function initTreeStyles(){const sel=$('treeStyleSelect');sel.replaceChildren(...Object.entries(treeLabels).map(([k,v])=>{let opt=document.createElement('option');opt.value=k;opt.textContent=v;return opt}));sel.value=treeStyle;sel.onchange=()=>updateTreePreview(sel.value);updateTreePreview(treeStyle);$('treeStyleStatus').textContent='Có 6 kiểu cây thông. Thay kiểu cây không xóa quà hay lời chúc.';$('applyTreeStyle').onclick=async()=>{const k=sel.value,btn=$('applyTreeStyle');if(!demoMode&&!ownerToken)return toast('Cần đăng nhập quản trị');btn.disabled=true;$('treeStyleStatus').textContent='Đang cập nhật cây…';try{if(online){await rpc('gs24_set_tree_style',{new_style:k},ownerToken);treeStyleUnavailable=false}else if(demoMode){localStorage.setItem('pa_tree_style_v1',k)}else throw Error('Website chưa kết nối máy chủ');sharedTreeChoice=k;localTreeChoice=null;try{localStorage.removeItem('pa_local_tree_v6')}catch(e){}if(!await applyTreeStyle(k))throw Error('Chưa thể hiển thị kiểu cây');$('treeStyleStatus').textContent='Đã áp dụng. Quà và lời chúc được giữ nguyên.'}catch(e){$('treeStyleStatus').textContent='Không lưu được: '+e.message+' (kiểm tra SQL v0.9.1)'}finally{btn.disabled=false}};let chosen='noel';if(demoMode){try{chosen=localStorage.getItem('pa_tree_style_v1')||'noel'}catch(e){}}else if(treeSelectionValid(CONFIG.treeStyle))chosen=CONFIG.treeStyle;sharedTreeChoice=treeSelectionValid(chosen)?chosen:'noel';if(!treeSelectionValid(localTreeChoice))localTreeChoice=null;try{if(localStorage.getItem('pa_appearance_local_v076')!=='1')localTreeChoice=null}catch(e){}applyTreeStyle(localTreeChoice||sharedTreeChoice);if(online){syncTreeStyle();setInterval(syncTreeStyle,5000)}}


function localHourDecimal(){const d=new Date();return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600}function randBetween(a,b){return a+Math.random()*(b-a)}function randomWeather(){const profiles=[()=>({snow:randBetween(0,7),wind:randBetween(0,12),fog:randBetween(0,8)}),()=>({snow:randBetween(18,42),wind:randBetween(5,23),fog:randBetween(0,16)}),()=>({snow:randBetween(38,64),wind:randBetween(18,43),fog:randBetween(4,22)}),()=>({snow:randBetween(3,16),wind:randBetween(0,14),fog:randBetween(28,48)}),()=>({snow:randBetween(20,36),wind:randBetween(4,19),fog:randBetween(10,29)})];return profiles[Math.floor(Math.random()*profiles.length)]()}const defaults={hour:localHourDecimal(),snow:35,wind:12,fog:8,brightness:90,lightMode:'twinkle',lightColor:'warm',lightDensity:78};let weather={...defaults,...randomWeather()},weatherAuto=true,timeMode='device',weatherTransition=null,nextWeatherAt=0,lastWeatherUi=0,items=[],history=[],selected='ball',lastLight=90;const kinds=[['ball','🔴','Bóng thủy tinh','#853a46'],['gold','🔔','Chuông vàng','#c5aa76'],['crystal','❄','Bông tuyết','#71899e'],['bow','🌿','Nhánh holly','#853a46'],['bell','🔔','Cặp chuông Noel','#c5aa76'],['candy','🍬','Kẹo gậy','#853a46'],['star','⭐','Ngôi sao','#c5aa76'],['gift','🎁','Hộp quà','#853a46'],['light','🏮','Đèn ông sao','#c5aa76'],['drop','♦','Giọt nước','#71899e'],['icicle','❅','Băng treo','#71899e'],['pinecone','✦','Quả thông phủ sương','#8b7157'],['pearl','●','Ngọc trai','#e5dfce'],['heart','♥','Trái tim','#ae8290'],['ribbon','🌿','Vòng nguyệt quế','#c5aa76']];const CONFIG=globalThis.GARDEN_CONFIG||{url:"",key:"",demo:false}; // Điền Project URL và Publishable key của Supabase tại đây.
function publicKey080(key){if(typeof key!=='string')return false;if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;try{const p=key.split('.');return p.length===3&&JSON.parse(atob(p[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}}
const online=Boolean(/^https:\/\/[a-z0-9.-]+\.supabase\.co\/?$/.test(CONFIG.url)&&publicKey080(CONFIG.key));let server080=null,statusAt080=0,request080=null;let shared=[],baseItems=[],pending=null,ownerToken=null,ownerRows=[],busy=false,refreshing=false;
// v0.8.2 — client-side convenience lock only; never used as server authorization.
const ADMIN_PASSWORD = "PA11118888";
const adminRememberKey082='pa_local_admin_v082';let localAdmin082=false,adminAttempt082=0;
try{localAdmin082=localStorage.getItem(adminRememberKey082)==='1'}catch(e){}
let pendingRead=null,reading=false,refreshQueued=false;const markerNodes=new Map();const demoMode=CONFIG.demo===true&&!online;const autoDecorKey='pa_auto_decor_v1';let autoEnabled=true,autoSeed=72591;try{const saved=JSON.parse(localStorage.getItem(autoDecorKey)||'{}');autoEnabled=saved.enabled!==false;if(Number.isInteger(saved.seed))autoSeed=saved.seed>>>0}catch(e){}let festScene=false,decorSet='classic';try{const k=localStorage.getItem('pa_decor_set_v090');if(Object.hasOwn(TREE3D.DECOR,k))decorSet=k}catch(e){}let markerRevision=0,markerViewKey='';
const GIFT_PAGE_SIZE=12,MAX_GIFTS=1200;let giftPage=0,hasLoadedGifts=false,giftMutation=0,showGiftNames=true;try{showGiftNames=localStorage.getItem('pa_gift_names_v072')!=='0'}catch(e){}document.body.classList.toggle('hideGiftNames',!showGiftNames);
function pageCount(){return Math.max(1,Math.ceil(shared.length/GIFT_PAGE_SIZE))}
function visibleGifts(){return shared.slice(giftPage*GIFT_PAGE_SIZE,(giftPage+1)*GIFT_PAGE_SIZE)}
function nextGiftOccupancy(){return shared.slice(Math.floor(shared.length/GIFT_PAGE_SIZE)*GIFT_PAGE_SIZE)}
function syncGiftPager(){for(const [id,prefix] of [['treePager','tree'],['bookPager','book']]){const el=$(id);el.hidden=pageCount()<=1;$(prefix+'Page').textContent=(giftPage+1)+' / '+pageCount();$(prefix+'Prev').disabled=giftPage<=0;$(prefix+'Next').disabled=giftPage>=pageCount()-1}const btn=$('giftNamesBtn');btn.setAttribute('aria-pressed',String(showGiftNames));btn.querySelector('span').textContent=showGiftNames?'Tên người gửi: Bật':'Tên người gửi: Tắt'}
function setGiftPage(n){giftPage=clamp(Math.trunc(n)||0,0,pageCount()-1);items=visibleGifts();rebuild();positionMarkers();if(!$('listDialog').classList.contains('hidden'))drawPublic()}
function revealGift(id){const i=shared.findIndex(o=>String(o.id)===String(id));if(i<0)return false;setGiftPage(Math.floor(i/GIFT_PAGE_SIZE));const p=giftPosition(shared[i]);turnTo=Math.atan2(p[0],p[2]);if(reducedMotion.matches){treeAngle=turnTo;turnTo=null}idleAt=performance.now()+7000;return true}
function flyGift(id){if(revealGift(id)&&!reducedMotion.matches)world.pop(id)}
function initGiftPages(){for(const prefix of ['tree','book']){$(prefix+'Prev').onclick=()=>setGiftPage(giftPage-1);$(prefix+'Next').onclick=()=>setGiftPage(giftPage+1)}$('giftNamesBtn').onclick=()=>{showGiftNames=!showGiftNames;document.body.classList.toggle('hideGiftNames',!showGiftNames);try{localStorage.setItem('pa_gift_names_v072',showGiftNames?'1':'0')}catch(e){}syncGiftPager()};syncGiftPager()}
function saveAutoDecor(){try{localStorage.setItem(autoDecorKey,JSON.stringify({enabled:autoEnabled,seed:autoSeed}))}catch(e){}}
function autoUi(){$('autoDecorEnabled').checked=autoEnabled;$('shuffleDecor').disabled=!autoEnabled;$('autoDecorStatus').textContent=autoEnabled?world.decorCount+' món trang trí. Không tính vào quà của khách.':'Đã tắt trang trí. Trên cây chỉ còn quà của khách.';for(const b of document.querySelectorAll('[data-decor-set]'))b.setAttribute('aria-pressed',String(b.dataset.decorSet===decorSet))}
function setDecorSet(k){if(!Object.hasOwn(TREE3D.DECOR,k))return;decorSet=k;try{localStorage.setItem('pa_decor_set_v090',k)}catch(e){}look3D()}
// Đưa mọi lựa chọn hiện tại sang cảnh 3D. Chỉ phần nào đổi mới phải dựng lại.
function look3D(){world.set({tree:treeStyle,decor:decorSet,scene:festScene&&document.body.dataset.landscape==='quiet'?'snow':document.body.dataset.landscape||'snow',auto:autoEnabled,seed:autoSeed,top:topper075.kind});autoUi()}
let sendingOpen=true;const readKey="giang-sinh-24-v056-read-v1";let readIds=new Set();try{readIds=new Set(JSON.parse(localStorage.getItem(readKey)||"[]"))}catch(e){}function isRead(o){return readIds.has(String(o.id))}function markRead(id){readIds.add(String(id));try{localStorage.setItem(readKey,JSON.stringify([...readIds]))}catch(e){}rebuild();updateUnread()}function updateUnread(){$("unreadCount").textContent=shared.filter(o=>!isRead(o)).length+" mới"}const demoKey='giang-sinh-24-v056-gifts-v1';const atmosphereKey='giang-sinh-24-v056-atmosphere-v2';function save(){try{const payload={autoWeather:weatherAuto,timeMode,weather:{brightness:weather.brightness,lightMode:weather.lightMode,lightColor:weather.lightColor,lightDensity:weather.lightDensity}};if(!weatherAuto)Object.assign(payload.weather,{snow:weather.snow,wind:weather.wind,fog:weather.fog});if(timeMode==='manual')payload.weather.hour=weather.hour;localStorage.setItem(atmosphereKey,JSON.stringify(payload))}catch(e){}}let savedAtmosphere={};try{savedAtmosphere=JSON.parse(localStorage.getItem(atmosphereKey)||'{}')||{};if(savedAtmosphere.weather)weather={...weather,...savedAtmosphere.weather};if(savedAtmosphere.autoWeather===false){weatherAuto=false}else{weatherAuto=true;Object.assign(weather,randomWeather())}if(savedAtmosphere.timeMode==='manual'){timeMode='manual'}else{timeMode='device';weather.hour=localHourDecimal()}}catch(e){weather={...defaults,...randomWeather()};weatherAuto=true;timeMode='device'}
const giftPosition=o=>world.giftPos(o),project=p=>world.project(p),frontFacing=p=>world.front(p);
function rebuild(){world.setGifts(items);markerViewKey='';if(hasLoadedGifts)updateWishCount();updateUnread();syncMarkers();syncGiftPager();save()}
// Bố cục: cây luôn nằm giữa phần màn hình còn trống, bên cạnh hoặc phía trên các bảng.
const compact=matchMedia('(max-width:820px)'),short=matchMedia('(max-height:560px)');
let shiftX=0,shiftY=0,zoom=1,room=1,goal={x:0,y:0,zoom:1,room:1},firstLayout=true,liveActive=null,treeAngle=0,turnTo=null,idleAt=0;
const liveTabs=[['lightingPanel','Ánh sáng'],['weatherPanel','Thời tiết'],['topperPanel','Đỉnh cây']];
function measureLive(){
 const w=innerWidth,h=innerHeight;if(document.body.classList.contains('welcoming')){goal={x:0,y:h*(w>h?.075:.05),zoom:w>h?.76:.86,room:1};return}const hidden=document.body.classList.contains('hideui'),dress=!$('dress').hidden&&!hidden,panelOpen=liveActive&&!hidden;
 if(short.matches&&w>560){const left=hidden?0:Math.min(300,w*.4),right=(dress||panelOpen)?Math.min(320,w*.38):0;goal={x:(left-right)/2,y:0,zoom:1.05,room:Math.max(.3,(w-left-right)/w)}}
 else if(compact.matches){const top=hidden?0:$('socialTitle').getBoundingClientRect().bottom,drawer=panelOpen?liveActive.getBoundingClientRect().height:dress?$('dress').getBoundingClientRect().height:0,foot=hidden?20:86,free=Math.max(150,h-top-foot-drawer),need=Math.min(1,free/(h*.80));goal={x:0,y:(top-foot-drawer)/2+free*.015,zoom:drawer?need:Math.min(1,need*1.06),room:1}}
 else{const left=hidden?0:Math.min(w*.40,470),right=panelOpen?360:0;goal={x:(left-right)/2*(panelOpen?1:.86),y:hidden?0:-6,zoom:1,room:Math.max(.3,(w-left-right)/w)}}
 if(firstLayout){shiftX=goal.x;shiftY=goal.y;zoom=goal.zoom;room=goal.room;firstLayout=false}
}
function stepLive(dt){const f=reducedMotion.matches?1:1-Math.exp(-Math.max(.016,dt)*9),go=(a,b)=>Math.abs(b-a)<.002?b:a+(b-a)*f;shiftX=go(shiftX,goal.x);shiftY=go(shiftY,goal.y);zoom=go(zoom,goal.zoom);room=go(room,goal.room);world.view({x:shiftX,y:shiftY,zoom,room})}
function setLivePanel(el){liveActive=liveTabs.some(([id])=>el?.id===id)?el:null;document.body.classList.toggle('liveMode',!!liveActive);if(liveActive)liveActive.scrollTop=0;$('reticle').style.display='none';measureLive()}
function setupLivePanels(){for(const [id] of liveTabs){const nav=$(id).querySelector('.liveNav');for(const [target,name] of liveTabs){const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-current',String(target===id));b.onclick=()=>{if(target!==id)panel(target)};nav.append(b)}}
 window.addEventListener('resize',measureLive);new MutationObserver(()=>{if(liveActive&&liveActive.classList.contains('hidden'))setLivePanel(null)}).observe($('hud'),{subtree:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>measureLive()).observe(document.body,{attributes:true,attributeFilter:['class']});const obs=new ResizeObserver(()=>measureLive());for(const id of ['socialTitle','dress',...liveTabs.map(t=>t[0])])obs.observe($(id));measureLive()}
// Bảng trang hoàng: cây, trang trí, cảnh nền.
let dressTab='tree';
function drawDress(){for(const b of document.querySelectorAll('[data-dress-tab]'))b.setAttribute('aria-selected',String(b.dataset.dressTab===dressTab));for(const p of document.querySelectorAll('[data-dress-pane]'))p.hidden=p.dataset.dressPane!==dressTab}
function openDress(tab,show=true){if(tab)dressTab=tab;$('dress').hidden=!show;$('dressBtn').setAttribute('aria-expanded',String(show));document.body.classList.toggle('dressing',show);if(show){document.querySelectorAll('.panel').forEach(p=>p.classList.add('hidden'));setLivePanel(null)}drawDress();measureLive()}
const wideDress=()=>!compact.matches&&!short.matches;
let keys={};function viewReset(){turnTo=0;idleAt=performance.now()+6000}
const qualityPresets=[{name:'Tiết kiệm',fps:30,dpr:1,area:600000,fx:.75,particles:.48,snow:.55,trail:.65},{name:'Cân bằng',fps:30,dpr:1.25,area:1100000,fx:1,particles:.78,snow:.80,trail:.85},{name:'Cao',fps:60,dpr:1.6,area:2200000,fx:1,particles:1,snow:1,trail:1}];
function activeQuality(){return qualityPresets[software?0:qualityLevel]}
function qualityStatus(){const el=$('qualityStatus');if(!el)return;const q=activeQuality(),v=(software?'Thiết bị không bật WebGL · đang dùng ảnh tĩnh':q.name+' · mục tiêu '+q.fps+' FPS')+(qualityMode==='auto'&&!software?' · tự điều chỉnh':'');if(v!==qualityStatusText){el.textContent=v;qualityStatusText=v}}
function resetQualitySample(){qualitySampleStart=0;qualityFrames=qualitySlow=qualityCost=qualityGood=0;qualityChangedAt=performance.now()}
function setQuality(mode){if(!['auto','low','balanced','high'].includes(mode))return;qualityMode=mode;qualityLevel=mode==='auto'?(coarse.matches?1:2):['low','balanced','high'].indexOf(mode);try{localStorage.setItem('pa_quality_v1',mode)}catch(e){}resetQualitySample();qualityStatus()}
function sampleQuality(now,elapsed,cost){if(qualityMode!=='auto'||software)return;if(!qualitySampleStart)qualitySampleStart=now;qualityFrames++;qualityCost+=cost;if(elapsed>1000/activeQuality().fps*1.35)qualitySlow++;if(now-qualitySampleStart<2600)return;const q=activeQuality(),slow=qualitySlow/Math.max(1,qualityFrames),mean=qualityCost/Math.max(1,qualityFrames);if(now-qualityChangedAt>3500&&(slow>.25||mean>1000/q.fps*.75)&&qualityLevel>0){qualityLevel--;qualityChangedAt=now;qualityGood=0;qualityStatus()}else if(slow<.08&&mean<1000/q.fps*.30){qualityGood++;if(qualityGood>=4&&now-qualityChangedAt>12000&&qualityLevel<(coarse.matches?1:2)){qualityLevel++;qualityChangedAt=now;qualityGood=0;qualityStatus()}}else qualityGood=0;qualitySampleStart=now;qualityFrames=qualitySlow=qualityCost=0}
let qualityLevel=coarse.matches?1:2,qualityChangedAt=performance.now(),qualitySampleStart=0,qualityFrames=0,qualitySlow=0,qualityCost=0,qualityGood=0,qualityStatusText='';
$('qualityMode').value=qualityMode;$('qualityMode').onchange=()=>setQuality($('qualityMode').value);setQuality(qualityMode);
const topperLabels075={"auto": "Theo bộ trang trí", "gold": "Sao hoàng kim", "ice": "Sao băng", "light": "Sao ánh sáng", "snow": "Bông tuyết", "rose": "Sao mộng hồng", "moon": "Trăng vàng", "none": "Không dùng"};
const topperDefaults075={kind:'auto',size:100,glow:45,twinkle:true},topperKey075='pa_topper_v075';
let topper075={...topperDefaults075};
try{const s=JSON.parse(localStorage.getItem(topperKey075)||'{}');if(Object.hasOwn(topperLabels075,s.kind))topper075.kind=s.kind;for(const [k,min,max] of [['size',60,145],['glow',0,100]])if(typeof s[k]==='number'&&Number.isFinite(s[k]))topper075[k]=clamp(s[k],min,max);if(typeof s.twinkle==='boolean')topper075.twinkle=s.twinkle}catch(e){}
function saveTopper075(){try{localStorage.setItem(topperKey075,JSON.stringify(topper075))}catch(e){}}
function updateTopperUI075(){for(const b of document.querySelectorAll('[data-topper075]'))b.setAttribute('aria-pressed',String(b.dataset.topper075===topper075.kind));for(const [id,k] of [['topperSize','size'],['topperGlow','glow']]){$(id).value=topper075[k];$(id+'Out').textContent=topper075[k]+'%';$(id).disabled=topper075.kind==='none'}$('topperTwinkle').checked=topper075.twinkle;$('topperTwinkle').disabled=topper075.kind==='none';}
function initTopper075(){for(const [k,label] of Object.entries(topperLabels075)){const b=document.createElement('button');b.type='button';b.dataset.topper075=k;if(k==='none'){const icon=document.createElement('span');icon.className='topper-symbol';icon.textContent=k==='auto'?'✧':'⊘';icon.setAttribute('aria-hidden','true');b.append(icon)}else{const im=new Image();im.src='assets/thumb/top-'+k+'.webp';im.alt='';b.append(im)}const n=document.createElement('span');n.textContent=label;b.append(n);b.onclick=()=>{topper075.kind=k;saveTopper075();updateTopperUI075();look3D()};$('topperGrid').append(b)}for(const [id,k] of [['topperSize','size'],['topperGlow','glow']])$(id).oninput=e=>{topper075[k]=Number(e.target.value);$(id+'Out').textContent=topper075[k]+'%';saveTopper075()};$('topperTwinkle').onchange=e=>{topper075.twinkle=e.target.checked;saveTopper075()};$('topperReset').onclick=()=>{topper075={...topperDefaults075};saveTopper075();updateTopperUI075();look3D()};$('topperBtn').onclick=()=>panel('topperPanel');updateTopperUI075();}
let last=performance.now(),renderDue=0,lastRender=0,frameRequest=0,sizeKey='',vel=0;
function scheduleFrame(){if(!document.hidden&&!frameRequest)frameRequest=requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(frameRequest)cancelAnimationFrame(frameRequest);frameRequest=0;keys={}}else{last=performance.now();lastRender=0;renderDue=0;resetQualitySample();scheduleFrame()}});
function frame(now){frameRequest=0;if(document.hidden)return;const q=activeQuality(),interval=software?120:1000/q.fps;if(now+1<renderDue){scheduleFrame();return}
 const elapsed=lastRender?now-lastRender:interval;lastRender=now;renderDue=now+interval-Math.min(interval*.25,Math.max(0,now-renderDue));const start=performance.now(),dt=Math.min(.12,(now-last)/1000);last=now;tickAutoWeather(now);
 const d=Math.min(devicePixelRatio||1,q.dpr,Math.sqrt(q.area/(innerWidth*innerHeight))),sk=[innerWidth,innerHeight,d].join();if(sk!==sizeKey){sizeKey=sk;world.size(innerWidth,innerHeight,d);markerViewKey=''}
 stepLive(dt);
 if(keys.arrowleft||keys.arrowright){treeAngle+=(Number(!!keys.arrowleft)-Number(!!keys.arrowright))*dt*1.35;turnTo=null;idleAt=now+4000}
 if(turnTo!=null){const g=Math.atan2(Math.sin(turnTo-treeAngle),Math.cos(turnTo-treeAngle));treeAngle+=g*Math.min(1,dt*5);if(Math.abs(g)<.004)turnTo=null}
 else if(!drag){treeAngle+=vel;vel*=Math.pow(.05,dt);if(Math.abs(vel)<1e-4)vel=0;if(!reducedMotion.matches&&now>idleAt&&!liveActive&&!wizardManualPicking&&!document.querySelector('.dialog:not(.hidden)'))treeAngle-=dt*.07}
 world.st.yaw=treeAngle;festFrame(now);$('festive').style.setProperty('--x',shiftX.toFixed(0)+'px');const day=festShow?0:timeMode==='manual'?clamp(Math.sin((weather.hour-6)*Math.PI/12)*1.25,0,1):0;
 world.tune({snow:weather.snow,wind:weather.wind,fog:weather.fog,bright:weather.brightness,day},treeFxSettings,topper075);
 world.draw(reducedMotion.matches?4:now/1000,reducedMotion.matches);positionMarkers();sampleQuality(now,elapsed,performance.now()-start);scheduleFrame()}
function pick(x,y){return world.pick(x,y,coarse.matches?60:48)}
let toastTimer;function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800)}function remove(){toast('Chỉ PA có thể xóa quà trong sổ lưu niệm')}
function place(x,y){if(!selected){let id=rayGift(x,y);if(id!==null)openReceivedGift(id);else if(world.hitPile(x,y))openDaily();return;}let p=pick(x,y);if(!p){toast('Hãy bấm vào một cành cây');return}openGift(p)}
function rayGift(x,y){return world.hit(x,y,coarse.matches?30:22)}
let drag=null,treeTap082=null;
canvas.addEventListener('pointerdown',e=>{treeTap082=null;if(e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(drag&&drag.id!==e.pointerId)return;if(drag){let dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;if(drag.moved){document.body.classList.add('turned');vel=-dx*.0065;treeAngle=(treeAngle+vel)%TAU;turnTo=null;idleAt=performance.now()+4000}drag.lastX=e.clientX;drag.lastY=e.clientY;$('reticle').style.display='none';return}if(selected&&selected!=='erase'){let p=pick(e.clientX,e.clientY),v=p&&project(giftPosition({p}));if(v&&Math.hypot(v[0]-e.clientX,v[1]-e.clientY)<65){$('reticle').style.display='block';$('reticle').style.left=v[0]+'px';$('reticle').style.top=v[1]+'px'}else $('reticle').style.display='none'}});canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;treeTap082=drag.moved?null:{x:e.clientX,y:e.clientY};drag=null});canvas.addEventListener('pointercancel',e=>{treeTap082=null;if(drag?.id===e.pointerId)drag=null});
// Wait for the native click before opening a dialog. Touch browsers can retarget a click after pointerup.
canvas.addEventListener('click',()=>{
 const tap=treeTap082;treeTap082=null;
 if(tap&&!drag)place(tap.x,tap.y);
});
canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null});canvas.addEventListener('pointerleave',()=>$('reticle').style.display='none');canvas.addEventListener('contextmenu',e=>{e.preventDefault();remove(e.clientX,e.clientY)});
function choose(k){selected=k;if(k)toast(k==='erase'?'Bấm vào món muốn gỡ':kinds.find(o=>o[0]===k)[2]+' · Bấm để đặt')}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{b.closest('.panel').classList.add('hidden');setLivePanel(null)});function panel(id){let el=$(id),show=el.classList.contains('hidden');$('musicPane').hidden=true;document.querySelectorAll('.panel').forEach(p=>p.classList.add('hidden'));if(show){el.classList.remove('hidden');if(!wideDress())openDress(null,false);}setLivePanel(show?el:null)}setupLivePanels();initTopper075();
// v0.7.0: visitor-focused navigation. Existing controls and data contracts are unchanged.
const socialMenu=$('socialMenu'),socialMenuBtn=$('socialMenuBtn');
function closeSocialMenu(){socialMenu.classList.add('hidden');socialMenuBtn.setAttribute('aria-expanded','false')}
socialMenuBtn.onclick=()=>{const opening=socialMenu.classList.contains('hidden');if(opening){$('musicPane').hidden=true;$('musicToggle').setAttribute('aria-expanded','false');}panel('socialMenu');socialMenuBtn.setAttribute('aria-expanded',String(opening));};
new MutationObserver(()=>socialMenuBtn.setAttribute('aria-expanded',String(!socialMenu.classList.contains('hidden')))).observe(socialMenu,{attributes:true,attributeFilter:['class']});
socialMenu.addEventListener('click',e=>{if(e.target.closest('button'))closeSocialMenu()});
document.addEventListener('pointerdown',e=>{if(!socialMenu.classList.contains('hidden')&&!e.target.closest('#socialMenu,#socialMenuBtn'))closeSocialMenu()},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!socialMenu.classList.contains('hidden')){closeSocialMenu();socialMenuBtn.focus();}},true);
$('musicToggle').addEventListener('click',()=>{document.querySelectorAll('.panel').forEach(p=>p.classList.add('hidden'));setLivePanel(null);if(!wideDress())openDress(null,false)});
for(const b of document.querySelectorAll('[data-dress-tab]'))b.onclick=()=>openDress(b.dataset.dressTab);$('dressBtn').onclick=()=>openDress(null,$('dress').hidden);$('treeBtn').onclick=()=>openDress('tree');openDress('tree',wideDress());for(const m of [compact,short])m.addEventListener('change',()=>openDress(null,wideDress()));for(const b of document.querySelectorAll('[data-tree-choice]'))b.onclick=()=>{localPickTree(b.dataset.treeChoice)};$('lightingBtn').onclick=()=>{refreshLightingUI();panel('lightingPanel')};refreshLightingUI();for(const [id,k] of [['lightingSpark','spark'],['lightingTrail','trail'],['lightingStars','stars']])$(id).onchange=e=>{treeFxSettings[k]=e.target.checked;refreshLightingUI();saveTreeFx()};for(const [id,k] of [['treeLightLevel','brightness'],['treeParticleLevel','particles'],['treeBloomLevel','bloom']])$(id).oninput=e=>{treeFxSettings[k]=Number(e.target.value);refreshLightingUI();saveTreeFx()};$('resetTreeLighting').onclick=()=>{Object.assign(treeFxSettings,treeFxDefaults);refreshLightingUI();saveTreeFx();toast('Đã khôi phục ánh sáng mặc định')};$('followOwnerTree').onclick=()=>{localTreeChoice=null;try{localStorage.removeItem('pa_local_tree_v6')}catch(e){}applyTreeStyle(sharedTreeChoice);refreshTreeChoices()};$('autoDecorBtn').onclick=()=>openDress('decor');for(const b of document.querySelectorAll('[data-decor-set]'))b.onclick=()=>setDecorSet(b.dataset.decorSet);$('autoDecorEnabled').onchange=e=>{autoEnabled=e.target.checked;saveAutoDecor();look3D()};$('shuffleDecor').onclick=()=>{autoSeed=(Math.random()*4294967296)>>>0;saveAutoDecor();look3D();toast('Đã đổi cách trang trí')};autoUi();$('weatherBtn').onclick=()=>panel('weatherPanel');const landscapeStorageKey='pa_landscape_v1';const landscapeNames={snow:'Làng tuyết',forest:'Rừng cực quang',mountain:'Núi tuyết hoàng hôn',quiet:'Phòng khách lò sưởi'};function setLandscape(k,persist=true){if(!Object.prototype.hasOwnProperty.call(landscapeNames,k))k='snow';document.body.dataset.landscape=k;for(const b of document.querySelectorAll('[data-landscape-choice]')){const active=b.dataset.landscapeChoice===k;b.setAttribute('aria-pressed',String(active))}look3D();if(persist){try{localStorage.setItem(landscapeStorageKey,k)}catch(e){}}}let chosenLandscape='snow';try{chosenLandscape=localStorage.getItem(landscapeStorageKey)||'snow'}catch(e){}setLandscape(chosenLandscape,false);$('landscapeBtn').onclick=()=>openDress('scene');for(const b of document.querySelectorAll('[data-landscape-choice]'))b.onclick=()=>{setLandscape(b.dataset.landscapeChoice)};$('viewBtn').onclick=()=>{viewReset();toast('Đã đưa cây về hướng ban đầu')};function hide(){document.body.classList.toggle('hideui');$('reticle').style.display='none';measureLive()}$('hideBtn').onclick=$('restore').onclick=hide;
function formatHour(){let total=Math.round(weather.hour*60),h=Math.floor(total/60)%24,m=total%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}function weatherDescription(){let parts=[];if(weather.snow>62)parts.push('Tuyết dày');else if(weather.snow>28)parts.push('Tuyết rơi');else if(weather.snow>3)parts.push('Tuyết lất phất');else parts.push('Trời quang');if(weather.wind>55)parts.push('gió mạnh');else if(weather.wind>24)parts.push('gió nhẹ');if(weather.fog>48)parts.push('sương mù');else if(weather.fog>22)parts.push('sương mỏng');return parts.join(' · ')}function updateWeatherUI(){for(let k of ['hour','snow','wind','fog','brightness']){$(k).value=weather[k];$(k+'Out').textContent=k==='hour'?formatHour():Math.round(weather[k])+'%'}const now=new Date(),displayHour=timeMode==='device'?now.getHours()+now.getMinutes()/60:weather.hour;$('clock').textContent=(displayHour>=6&&displayHour<18?'☀ ':'☾ ')+(timeMode==='device'?String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'):formatHour());$('timeModeText').textContent=timeMode==='device'?'Đang dùng ánh sáng đẹp nhất của từng cảnh':'Đang dùng thời gian tùy chỉnh';$('timeNowBtn').textContent=timeMode==='device'?'✓ Theo cảnh':'Về ánh sáng của cảnh';$('autoWeather').checked=weatherAuto;$('weatherAutoText').textContent=weatherAuto?'Tự đổi ngẫu nhiên, chuyển cảnh nhẹ sau khoảng 4–7 phút.':'Đang tùy chỉnh thủ công · kéo thanh để chỉnh theo ý bạn.';$('weatherStatus').textContent=weatherDescription()}function syncWeather(){updateWeatherUI();save()}function scheduleWeatherChange(now=performance.now()){nextWeatherAt=now+randBetween(240000,420000)}function beginWeatherTransition(now=performance.now()){const to=randomWeather();weatherTransition={from:{snow:weather.snow,wind:weather.wind,fog:weather.fog},to,start:now,duration:randBetween(18000,32000)};nextWeatherAt=now+weatherTransition.duration+randBetween(240000,420000)}function tickAutoWeather(now){if(!weatherAuto)return;if(!nextWeatherAt)scheduleWeatherChange(now);if(!weatherTransition&&now>=nextWeatherAt)beginWeatherTransition(now);if(weatherTransition){const tr=weatherTransition,t=clamp((now-tr.start)/tr.duration,0,1),e=t*t*(3-2*t);for(const k of ['snow','wind','fog'])weather[k]=tr.from[k]+(tr.to[k]-tr.from[k])*e;if(t>=1)weatherTransition=null;if(now-lastWeatherUi>900){updateWeatherUI();lastWeatherUi=now}}}function startWeatherAuto(){weatherAuto=true;weatherTransition=null;scheduleWeatherChange();updateWeatherUI();save()}function updateClockFromDevice(){if(timeMode!=='device')return;const d=new Date();weather.hour=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;updateWeatherUI()}for(let k of ['hour','snow','wind','fog','brightness'])$(k).oninput=()=>{if(k==='hour'){timeMode='manual'}else if(['snow','wind','fog'].includes(k)){weatherAuto=false;weatherTransition=null;nextWeatherAt=0}$('autoWeather').checked=weatherAuto;weather[k]=Number($(k).value);syncWeather()};$('autoWeather').onchange=()=>{if($('autoWeather').checked)startWeatherAuto();else{weatherAuto=false;weatherTransition=null;nextWeatherAt=0;updateWeatherUI();save()}};$('timeNowBtn').onclick=()=>{timeMode='device';updateClockFromDevice();save()};document.querySelectorAll('[data-hour]').forEach(b=>b.onclick=()=>{timeMode='manual';weather.hour=Number(b.dataset.hour);syncWeather()});document.querySelectorAll('[data-weather]').forEach(b=>b.onclick=()=>{weatherAuto=false;weatherTransition=null;nextWeatherAt=0;Object.assign(weather,{clear:{snow:0,fog:0,wind:5},snow:{snow:45,fog:8,wind:15},storm:{snow:100,fog:37,wind:90},mist:{snow:8,fog:75,wind:10}}[b.dataset.weather]);syncWeather()});$('resetWeather').onclick=()=>{timeMode='device';weather={...defaults,...randomWeather(),hour:localHourDecimal()};rebuild();startWeatherAuto();updateClockFromDevice();syncWeather()};function toggleLight(){if(weather.brightness>0){lastLight=weather.brightness;weather.brightness=0}else weather.brightness=lastLight;syncWeather()}
window.addEventListener('keydown',e=>{if(document.querySelector('.dialog:not(.hidden)')){if(e.key==='Escape')closeDialogs();return;}if(e.key==='Escape'&&liveActive){liveActive.classList.add('hidden');setLivePanel(null);return}if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement.tagName))return;let k=e.key.toLowerCase();keys[k]=true;if([' ','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();if(e.repeat)return;if(k==='t')panel('weatherPanel');if(k==='h')hide();if(k==='f')toggleLight();if(k==='escape'){choose(null);document.querySelectorAll('.panel').forEach(p=>p.classList.add('hidden'));setLivePanel(null)}});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);window.addEventListener('blur',()=>{keys={};drag=null});syncWeather();updateClockFromDevice();scheduleWeatherChange();setInterval(updateClockFromDevice,15000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)updateClockFromDevice()});
// v0.9.0: viết lời chúc trên một tấm thiệp. Mọi lời chúc mới đều công khai.
let wizardKind='gift',wizardManualPicking=false,wizardMode='auto';
function wizardPosition(p){const k=kinds.find(k=>k[0]===wizardKind);return {kind:wizardKind,p:p.map(n=>Math.round(n*10000)/10000),color:k[3],scale:.85,rot:0,finish:'satin'}}
function wizardPickAuto(){const p=world.autoSpot(nextGiftOccupancy());return p&&wizardPosition(p)}
function wizardCount(){$('wizardCount').textContent=$('wish').value.length+' / 1.000'}
function vnDay074(d=new Date()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
function dayPlus074(day,n){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function christmas074(){const today=vnDay074();const year=Number(today.slice(0,4));return (today<year+'-12-25'?year:year+1)+'-12-25'}
function privacyChoice074(){const mode=$('openMode074').value;return {visibility:'public',open_date:mode==='now'?null:mode==='christmas'?christmas074():$('openDate074').value}}
function updatePrivacy074(){const today=vnDay074(),d=$('openDate074');d.min=dayPlus074(today,1);d.max=dayPlus074(today,366);if(!d.value)d.value=christmas074();$('openDateWrap074').hidden=$('openMode074').value!=='custom';const p=privacyChoice074();$('privacyHint074').textContent=p.open_date?'Thiệp tự mở lúc 00:00 ngày '+p.open_date.split('-').reverse().join('/')+', PA cũng phải chờ đến lúc đó.':'Mọi người ghé trang đều đọc được lời chúc này.'}
function giftName074(o){return o.locked?'🔒 Quà hẹn mở':o.visibility==='private'?'🔒 Quà riêng tư':o.sender||'Ẩn danh'}
function lockedText074(o){return o.locked?'Thiệp sẽ mở lúc '+dateLabel(o.unlock_at)+' (giờ Việt Nam).':o.visibility==='private'?'Thiệp riêng tư · chỉ PA và người gửi đọc được.':o.wish}
function demoProjection074(o,owner=false){const locked=!!o.unlock_at&&Date.parse(o.unlock_at)>Date.now(), allowed=!locked&&(owner||o.visibility!=='private');return publicPart({...o,locked,sender:allowed?o.sender:'',wish:allowed?o.wish:''})}
function wizardValid(){const sender=$('anonymous').checked?'':$('sender').value.trim(),wish=$('wish').value.trim();if((!$('anonymous').checked&&!sender)||!wish){$('giftMessage').textContent='Hãy nhập tên và lời chúc.';return false}if(sender.length>60||wish.length>1000){$('giftMessage').textContent='Tên tối đa 60 ký tự, lời chúc tối đa 1.000 ký tự.';return false}const p=privacyChoice074(),mode=$('openMode074').value,today=vnDay074();if(mode!=='now'&&(!p.open_date||p.open_date<=today||p.open_date>dayPlus074(today,366))){$('giftMessage').textContent='Chọn ngày mở từ ngày mai đến 366 ngày tới.';return false}return true}
function wizardRefresh(){$('wizardAuto').setAttribute('aria-pressed',String(wizardMode==='auto'));$('wizardManual').setAttribute('aria-pressed',String(wizardMode==='manual'));$('wizardManual').textContent=wizardMode==='manual'&&pending?'Đã chọn cành, đổi lại':'Tự chọn cành';$('submitGift').disabled=busy;for(const b of $('wizardGrid').children)b.setAttribute('aria-pressed',String(b.dataset.kind===wizardKind));wizardCount()}
function wizardGo(){$('giftMessage').textContent=online?'':'Bản xem thử: lời chúc chỉ lưu trên thiết bị này.';wizardRefresh()}
function wizardCancelPick(){if(!wizardManualPicking)return;wizardManualPicking=false;document.body.classList.remove('manualGiftPicking');$('wizardPickBanner').classList.add('hidden');$('reticle').style.display='none';choose(null);showDialog('giftDialog');wizardGo()}
function wizardStart(){if(busy)return;request080=null;if(online&&server080?.sending_open===false){toast("PA đang tạm khóa gửi lời chúc.");return}if(!online&&!demoMode){toast('Website chưa kết nối máy chủ');return}wizardManualPicking=false;document.body.classList.remove('manualGiftPicking');$('wizardPickBanner').classList.add('hidden');choose(null);document.querySelectorAll('.panel').forEach(p=>p.classList.add('hidden'));setLivePanel(null);$('musicPane').hidden=true;$('musicToggle').setAttribute('aria-expanded','false');pending=null;wizardKind='gift';wizardMode='auto';$('giftForm').reset();updatePrivacy074();$('anonymous').onchange();showDialog('giftDialog');wizardGo();$('giftDialog').querySelector('section').scrollTop=0;if(!coarse.matches)$('wish').focus()}
function wizardInit(){let wizardInputInvalid=false; $('giftForm').addEventListener('input',()=>{if(wizardInputInvalid&&wizardValid()){wizardInputInvalid=false;$('giftMessage').textContent=online?'':'Bản xem thử: lời chúc chỉ lưu trên thiết bị này.'}});for(const e of document.querySelectorAll('#openMode074,#openDate074'))e.onchange=updatePrivacy074;updatePrivacy074();const grid=$('wizardGrid');for(const k of kinds){const b=document.createElement('button');b.type='button';b.className='wizardOrn';b.dataset.kind=k[0];const img=new Image();img.src=art(k[0]);img.alt='';const name=document.createElement('span');name.textContent=k[2];b.append(img,name);b.onclick=()=>{wizardKind=k[0];if(pending)pending=wizardPosition(pending.p);wizardRefresh()};grid.append(b)}$('wish').oninput=wizardCount;$('submitGift').addEventListener('click',()=>{wizardInputInvalid=!wizardValid()});$('wizardAuto').onclick=()=>{if(busy)return;wizardMode='auto';pending=null;wizardGo()};$('wizardManual').onclick=()=>{if(busy)return;wizardMode='manual';wizardManualPicking=true;setGiftPage(pageCount()-1);document.body.classList.add('manualGiftPicking');pending=null;$('giftDialog').classList.add('hidden');selected=wizardKind;$('wizardPickBanner').classList.remove('hidden');measureLive()};$('wizardPickCancel').onclick=wizardCancelPick;document.addEventListener('click',e=>{if(wizardManualPicking&&e.target.closest('#hud button')&&!e.target.closest('#sendGift')){e.preventDefault();e.stopImmediatePropagation();wizardCancelPick()}},true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&wizardManualPicking){e.stopImmediatePropagation();e.preventDefault();wizardCancelPick()}},true)}

look3D();choose(null);wizardInit();initGifts();initTreeStyles();scheduleFrame();
// v0.7.6 — published appearance, independent from gifts and visitor preferences.
var appearance076=null, appearanceRevision076='', appearanceApplied076='', appearanceBusy076=false, appearanceSaving076=false, appearanceLocal076=false;
const appearanceKey076='pa_published_appearance_v076', appearanceModeKey076='pa_appearance_local_v076';
try{appearanceLocal076=localStorage.getItem(appearanceModeKey076)==='1'}catch(e){}
const pick076=(v,values,d)=>values.includes(v)?v:d;
const num076=(v,lo,hi,d)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,lo,hi):d;
function cleanAppearance076(s){s=s&&typeof s==='object'?s:{};const a=s.atmosphere||{},w=a.weather||{},t=s.topper||{},d=s.decor||{};const profiles={};for(const k of fxKeys)profiles[k]=cleanTreeFx(s.profiles?.[k]);return {tree:pick076(s.tree,fxKeys,'noel'),landscape:pick076(s.landscape,Object.keys(landscapeNames),'snow'),profiles,topper:{kind:pick076(t.kind,Object.keys(topperLabels075),'auto'),size:num076(t.size,60,145,100),glow:num076(t.glow,0,100,45),twinkle:t.twinkle!==false},decor:{set:pick076(d.set,Object.keys(TREE3D.DECOR),'classic'),enabled:d.enabled!==false,seed:Math.round(num076(d.seed,0,4294967295,72591))},atmosphere:{auto:a.auto!==false,timeMode:pick076(a.timeMode,['device','manual'],'device'),weather:{snow:num076(w.snow,0,100,35),wind:num076(w.wind,0,100,12),fog:num076(w.fog,0,100,8),hour:num076(w.hour,0,23.99,19.5),brightness:num076(w.brightness,0,100,90),lightDensity:num076(w.lightDensity,0,100,78),lightMode:pick076(w.lightMode,['steady','twinkle','wave','breathe'],'twinkle'),lightColor:pick076(w.lightColor,['warm','white','blue','rose','rainbow'],'warm')}},names:s.names!==false,music:Math.round(num076(s.music,0,7,0))}}
function captureAppearance076(){return cleanAppearance076({tree:treeStyle,landscape:document.body.dataset.landscape,profiles:{...fxProfiles,[treeStyle]:treeFxSettings},topper:topper075,decor:{set:decorSet,enabled:autoEnabled,seed:autoSeed},atmosphere:{auto:weatherAuto,timeMode,weather},names:showGiftNames,music:Number($('ownerMusic076').value)})}
function appearanceUi076(){const status=$('appearanceMode076');status.textContent=appearanceLocal076?'Đang xem tùy chỉnh riêng trên máy này':appearance076?'Đang theo giao diện chính thức của PA':'Chưa có giao diện chung đã lưu';$('followAppearance076').textContent='↻ Về giao diện của PA';$('followAppearance076').disabled=!appearance076;$('appearancePublished076').textContent=appearance076?'Đã lưu giao diện chung'+(appearanceRevision076?' · '+dateLabel(appearanceRevision076):''):'Chưa lưu giao diện chính thức';}
function setAppearanceMode076(local){appearanceLocal076=local;try{localStorage.setItem(appearanceModeKey076,local?'1':'0')}catch(e){}appearanceUi076()}
async function applyAppearance076(s){const p=cleanAppearance076(s);sharedTreeChoice=p.tree;localTreeChoice=null;try{localStorage.removeItem('pa_local_tree_v6')}catch(e){};topper075=p.topper;await applyTreeStyle(p.tree);fxProfiles=p.profiles;loadTreeFx(p.tree);flushTreeFx();setLandscape(p.landscape);topper075=p.topper;updateTopperUI075();saveTopper075();autoEnabled=p.decor.enabled;autoSeed=p.decor.seed;saveAutoDecor();setDecorSet(p.decor.set);weatherAuto=p.atmosphere.auto;timeMode=p.atmosphere.timeMode;Object.assign(weather,p.atmosphere.weather);if(timeMode==='device')weather.hour=localHourDecimal();weatherTransition=null;nextWeatherAt=0;if(weatherAuto)scheduleWeatherChange();updateWeatherUI();save();showGiftNames=p.names;document.body.classList.toggle('hideGiftNames',!showGiftNames);try{localStorage.setItem('pa_gift_names_v072',showGiftNames?'1':'0')}catch(e){}rebuild();positionMarkers();refreshTreeChoices();$('ownerMusic076').value=String(p.music);document.body.dataset.defaultMusic076=String(p.music);window.dispatchEvent(new CustomEvent('pa-default-music076',{detail:p.music}));appearanceUi076()}
function canApplyAppearance076(){return !appearanceLocal076&&!busy&&!wizardManualPicking&&$('giftDialog').classList.contains('hidden')}
async function syncAppearance076(force=false){if(appearanceBusy076||appearanceSaving076||(!force&&document.hidden))return;appearanceBusy076=true;try{let row;if(online)row=await rpc('gs24_get_appearance_v076');else if(demoMode)row=JSON.parse(localStorage.getItem(appearanceKey076)||'null');if(row?.settings){appearance076=cleanAppearance076(row.settings);appearanceRevision076=String(row.updated_at||'');sharedTreeChoice=appearance076.tree;if(canApplyAppearance076()&&(force||appearanceApplied076!==appearanceRevision076)){await applyAppearance076(appearance076);appearanceApplied076=appearanceRevision076}}else if(!row?.settings){appearance076=null;appearanceApplied076=''}appearanceUi076();$('appearanceSyncError076').textContent='';}catch(e){$('appearanceSyncError076').textContent='Chưa đồng bộ được. '+(online?'Kiểm tra kết nối.':'Kiểm tra bộ nhớ trình duyệt.');console.warn('Appearance sync:',e.message)}finally{appearanceBusy076=false}}
async function publishAppearance076(){if(!localAdmin082)return toast('Cần mở khóa quản trị');if(appearanceSaving076||appearanceBusy076)return toast('Đang đồng bộ, hãy thử lại.');if(online&&!ownerToken)return toast('Cần đăng nhập quản trị');if(!online&&!demoMode)return toast('Chưa kết nối máy chủ');if(!confirm('Lưu giao diện hiện tại làm giao diện chính thức của PA? Lời chúc không thay đổi.'))return;const btn=$('publishAppearance076');btn.disabled=true;appearanceSaving076=true;$('appearanceOwnerStatus076').textContent='Đang lưu…';try{const settings=captureAppearance076();let result;if(online){result=await rpc('gs24_set_appearance_v076',{new_settings:settings},ownerToken)}else{result={settings,updated_at:new Date().toISOString()};localStorage.setItem(appearanceKey076,JSON.stringify(result))}if(!result?.settings)throw Error('Máy chủ không xác nhận cấu hình');appearance076=cleanAppearance076(result.settings);appearanceRevision076=String(result.updated_at);appearanceApplied076=appearanceRevision076;setAppearanceMode076(false);await applyAppearance076(appearance076);$('appearanceOwnerStatus076').textContent=online?'Đã lưu trên máy chủ. Khách theo giao diện PA sẽ tự cập nhật.':'Đã lưu bản xem thử trên thiết bị này.'}catch(e){$('appearanceOwnerStatus076').textContent='Không lưu được: '+e.message+(/không hợp lệ/.test(e.message)?' Hãy chạy update_public_v091.sql trong Supabase trước.':'')}finally{appearanceSaving076=false;btn.disabled=false}}
async function followAppearance076(){if(!appearance076)return toast('Chưa có giao diện chung đã lưu');setAppearanceMode076(false);appearanceApplied076='';await applyAppearance076(appearance076);appearanceApplied076=appearanceRevision076;toast('Đã trở về giao diện chính thức của PA');}
function initAppearance076(){const select=$('ownerMusic076');for(const [i,name] of ['Jingle Bells','Deck the Halls','We Wish You a Merry Christmas','Evening Snowfall','Christmas Night','Quiet Eve','Merry Xmas','Christmas Piano'].entries()){const opt=document.createElement('option');opt.value=String(i);opt.textContent=name;select.append(opt)}$('publishAppearance076').onclick=publishAppearance076;$('followAppearance076').onclick=followAppearance076;$('followOwnerTree').onclick=()=>appearance076?followAppearance076():(setAppearanceMode076(false),localTreeChoice=null,localStorage.removeItem('pa_local_tree_v6'),applyTreeStyle(sharedTreeChoice),refreshTreeChoices());$('previewAppearance076').onclick=()=>{closeDialogs();setAppearanceMode076(true);openDress('tree')};$('applyTreeStyle').textContent='Xem thử kiểu cây';$('applyTreeStyle').onclick=()=>{setAppearanceMode076(true);localPickTree($('treeStyleSelect').value);$('treeStyleStatus').textContent='Đang xem thử. Bấm Lưu giao diện chính thức để chia sẻ với khách.'};const controls='[data-decor-set],[data-tree-choice],[data-landscape-choice],[data-topper075],[data-hour],[data-weather],#lightingSpark,#lightingTrail,#lightingStars,#treeLightLevel,#treeParticleLevel,#treeBloomLevel,#resetTreeLighting,#autoDecorEnabled,#shuffleDecor,#topperSize,#topperGlow,#topperTwinkle,#topperReset,#hour,#snow,#wind,#fog,#brightness,#autoWeather,#timeNowBtn,#resetWeather,#giftNamesBtn';const mark=e=>{if(e.target.closest(controls)&&!appearanceLocal076)setAppearanceMode076(true)};document.addEventListener('click',mark,true);document.addEventListener('input',mark,true);document.addEventListener('change',mark,true);appearanceUi076();syncAppearance076(true);setInterval(syncAppearance076,5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncAppearance076()});window.addEventListener('storage',e=>{if(e.key===appearanceKey076)syncAppearance076()})}
initAppearance076();
const makeQR077=(()=>{const modules={"./QR8bitByte":function(module,exports,require){
var QRMode = require('./QRMode');

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function() {
		return this.data.length;
	},
	
	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {
			// not JIS ...
			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

module.exports = QR8bitByte;

},"./QRBitBuffer":function(module,exports,require){
function QRBitBuffer() {
	this.buffer = [];
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},
	
	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},
	
	getLengthInBits : function() {
		return this.length;
	},
	
	putBit : function(bit) {
	
		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}
	
		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}
	
		this.length++;
	}
};

module.exports = QRBitBuffer;

},"./QRErrorCorrectLevel":function(module,exports,require){
module.exports = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};


},"./QRMaskPattern":function(module,exports,require){
module.exports = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};

},"./QRMath":function(module,exports,require){
var QRMath = {

	glog : function(n) {
	
		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}
		
		return QRMath.LOG_TABLE[n];
	},
	
	gexp : function(n) {
	
		while (n < 0) {
			n += 255;
		}
	
		while (n >= 256) {
			n -= 255;
		}
	
		return QRMath.EXP_TABLE[n];
	},
	
	EXP_TABLE : new Array(256),
	
	LOG_TABLE : new Array(256)

};
	
for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

module.exports = QRMath;

},"./QRMode":function(module,exports,require){
module.exports = {
    MODE_NUMBER :       1 << 0,
    MODE_ALPHA_NUM :    1 << 1,
    MODE_8BIT_BYTE :    1 << 2,
    MODE_KANJI :        1 << 3
};

},"./QRPolynomial":function(module,exports,require){
var QRMath = require('./QRMath');

function QRPolynomial(num, shift) {
	if (num.length === undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] === 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},
	
	getLength : function() {
		return this.num.length;
	},
	
	multiply : function(e) {
	
		var num = new Array(this.getLength() + e.getLength() - 1);
	
		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}
	
		return new QRPolynomial(num, 0);
	},
	
	mod : function(e) {
	
		if (this.getLength() - e.getLength() < 0) {
			return this;
		}
	
		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );
	
		var num = new Array(this.getLength() );
		
		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}
		
		for (var x = 0; x < e.getLength(); x++) {
			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
		}
	
		// recursive call
		return new QRPolynomial(num, 0).mod(e);
	}
};

module.exports = QRPolynomial;

},"./QRRSBlock":function(module,exports,require){
var QRErrorCorrectLevel = require('./QRErrorCorrectLevel');

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [

	// L
	// M
	// Q
	// H

	// 1
	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],
	
	// 2
	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	// 3
	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	// 4		
	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],
	
	// 5
	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],
	
	// 6
	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],
	
	// 7		
	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],
	
	// 8
	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],
	
	// 9
	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],
	
	// 10		
	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	// 11
	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	// 12
	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	// 13
	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	// 14
	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	// 15
	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	// 16
	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	// 17
	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	// 18
	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	// 19
	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	// 20
	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	// 21
	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	// 22
	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	// 23
	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	// 24
	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	// 25
	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	// 26
	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	// 27
	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	// 28
	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	// 29
	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	// 30
	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	// 31
	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	// 32
	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	// 33
	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	// 34
	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	// 35
	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	// 36
	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	// 37
	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	// 38
	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	// 39
	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	// 40
	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {
	
	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);
	
	if (rsBlock === undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;
	
	var list = [];
	
	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );	
		}
	}
	
	return list;
};

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
};

module.exports = QRRSBlock;

},"./QRUtil":function(module,exports,require){
var QRMode = require('./QRMode');
var QRPolynomial = require('./QRPolynomial');
var QRMath = require('./QRMath');
var QRMaskPattern = require('./QRMaskPattern');

var QRUtil = {

    PATTERN_POSITION_TABLE : [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],        
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
        var d = data << 10;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
            d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );    
        }
        return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
        var d = data << 12;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
            d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );    
        }
        return (data << 12) | d;
    },

    getBCHDigit : function(data) {

        var digit = 0;

        while (data !== 0) {
            digit++;
            data >>>= 1;
        }

        return digit;
    },

    getPatternPosition : function(typeNumber) {
        return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {
        
        switch (maskPattern) {
            
        case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
        case QRMaskPattern.PATTERN001 : return i % 2 === 0;
        case QRMaskPattern.PATTERN010 : return j % 3 === 0;
        case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
        case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
        case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
        case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
        case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;

        default :
            throw new Error("bad maskPattern:" + maskPattern);
        }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

        var a = new QRPolynomial([1], 0);

        for (var i = 0; i < errorCorrectLength; i++) {
            a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
        }

        return a;
    },

    getLengthInBits : function(mode, type) {

        if (1 <= type && type < 10) {

            // 1 - 9

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 10;
            case QRMode.MODE_ALPHA_NUM  : return 9;
            case QRMode.MODE_8BIT_BYTE  : return 8;
            case QRMode.MODE_KANJI      : return 8;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 27) {

            // 10 - 26

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 12;
            case QRMode.MODE_ALPHA_NUM  : return 11;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 10;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 41) {

            // 27 - 40

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 14;
            case QRMode.MODE_ALPHA_NUM  : return 13;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 12;
            default :
                throw new Error("mode:" + mode);
            }

        } else {
            throw new Error("type:" + type);
        }
    },

    getLostPoint : function(qrCode) {
        
        var moduleCount = qrCode.getModuleCount();
        var lostPoint = 0;
        var row = 0; 
        var col = 0;

        
        // LEVEL1
        
        for (row = 0; row < moduleCount; row++) {

            for (col = 0; col < moduleCount; col++) {

                var sameCount = 0;
                var dark = qrCode.isDark(row, col);

                for (var r = -1; r <= 1; r++) {

                    if (row + r < 0 || moduleCount <= row + r) {
                        continue;
                    }

                    for (var c = -1; c <= 1; c++) {

                        if (col + c < 0 || moduleCount <= col + c) {
                            continue;
                        }

                        if (r === 0 && c === 0) {
                            continue;
                        }

                        if (dark === qrCode.isDark(row + r, col + c) ) {
                            sameCount++;
                        }
                    }
                }

                if (sameCount > 5) {
                    lostPoint += (3 + sameCount - 5);
                }
            }
        }

        // LEVEL2

        for (row = 0; row < moduleCount - 1; row++) {
            for (col = 0; col < moduleCount - 1; col++) {
                var count = 0;
                if (qrCode.isDark(row,     col    ) ) count++;
                if (qrCode.isDark(row + 1, col    ) ) count++;
                if (qrCode.isDark(row,     col + 1) ) count++;
                if (qrCode.isDark(row + 1, col + 1) ) count++;
                if (count === 0 || count === 4) {
                    lostPoint += 3;
                }
            }
        }

        // LEVEL3

        for (row = 0; row < moduleCount; row++) {
            for (col = 0; col < moduleCount - 6; col++) {
                if (qrCode.isDark(row, col) && 
                        !qrCode.isDark(row, col + 1) && 
                         qrCode.isDark(row, col + 2) && 
                         qrCode.isDark(row, col + 3) && 
                         qrCode.isDark(row, col + 4) && 
                        !qrCode.isDark(row, col + 5) && 
                         qrCode.isDark(row, col + 6) ) {
                    lostPoint += 40;
                }
            }
        }

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount - 6; row++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row + 1, col) &&
                         qrCode.isDark(row + 2, col) &&
                         qrCode.isDark(row + 3, col) &&
                         qrCode.isDark(row + 4, col) &&
                        !qrCode.isDark(row + 5, col) &&
                         qrCode.isDark(row + 6, col) ) {
                    lostPoint += 40;
                }
            }
        }

        // LEVEL4
        
        var darkCount = 0;

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount; row++) {
                if (qrCode.isDark(row, col) ) {
                    darkCount++;
                }
            }
        }
        
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;

        return lostPoint;       
    }

};

module.exports = QRUtil;

},"./index":function(module,exports,require){
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of 
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------
// Modified to work in node for this project (and some refactoring)
//---------------------------------------------------------------------

var QR8bitByte = require('./QR8bitByte');
var QRUtil = require('./QRUtil');
var QRPolynomial = require('./QRPolynomial');
var QRRSBlock = require('./QRRSBlock');
var QRBitBuffer = require('./QRBitBuffer');

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = [];
}

QRCode.prototype = {
	
	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},
	
	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},
	
	make : function() {
		// Calculate automatically typeNumber if provided is < 1
		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var x = 0; x < this.dataList.length; x++) {
					var data = this.dataList[x];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},
	
	makeImpl : function(test, maskPattern) {
		
		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);
		
		for (var row = 0; row < this.moduleCount; row++) {
			
			this.modules[row] = new Array(this.moduleCount);
			
			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}
	
		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);
		
		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}
	
		if (this.dataCache === null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}
	
		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {
		
		for (var r = -1; r <= 7; r++) {
			
			if (row + r <= -1 || this.moduleCount <= row + r) continue;
			
			for (var c = -1; c <= 7; c++) {
				
				if (col + c <= -1 || this.moduleCount <= col + c) continue;
				
				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) || 
                     (0 <= c && c <= 6 && (r === 0 || r === 6) ) || 
                     (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}		
		}		
	},
	
	getBestMaskPattern : function() {
	
		var minLostPoint = 0;
		var pattern = 0;
	
		for (var i = 0; i < 8; i++) {
			
			this.makeImpl(true, i);
	
			var lostPoint = QRUtil.getLostPoint(this);
	
			if (i === 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}
	
		return pattern;
	},
	
	createMovieClip : function(target_mc, instance_name, depth) {
	
		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;
	
		this.make();

		for (var row = 0; row < this.modules.length; row++) {
			
			var y = row * cs;
			
			for (var col = 0; col < this.modules[row].length; col++) {
	
				var x = col * cs;
				var dark = this.modules[row][col];
			
				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}
		
		return qr_mc;
	},

	setupTimingPattern : function() {
		
		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] !== null) {
				continue;
			}
			this.modules[r][6] = (r % 2 === 0);
		}
	
		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] !== null) {
				continue;
			}
			this.modules[6][c] = (c % 2 === 0);
		}
	},
	
	setupPositionAdjustPattern : function() {
	
		var pos = QRUtil.getPatternPosition(this.typeNumber);
		
		for (var i = 0; i < pos.length; i++) {
		
			for (var j = 0; j < pos.length; j++) {
			
				var row = pos[i];
				var col = pos[j];
				
				if (this.modules[row][col] !== null) {
					continue;
				}
				
				for (var r = -2; r <= 2; r++) {
				
					for (var c = -2; c <= 2; c++) {
					
						if (Math.abs(r) === 2 || 
                            Math.abs(c) === 2 ||
                            (r === 0 && c === 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},
	
	setupTypeNumber : function(test) {
	
		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
        var mod;
	
		for (var i = 0; i < 18; i++) {
			mod = (!test && ( (bits >> i) & 1) === 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}
	
		for (var x = 0; x < 18; x++) {
			mod = (!test && ( (bits >> x) & 1) === 1);
			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
		}
	},
	
	setupTypeInfo : function(test, maskPattern) {
	
		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);
        var mod;
	
		// vertical		
		for (var v = 0; v < 15; v++) {
	
			mod = (!test && ( (bits >> v) & 1) === 1);
	
			if (v < 6) {
				this.modules[v][8] = mod;
			} else if (v < 8) {
				this.modules[v + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + v][8] = mod;
			}
		}
	
		// horizontal
		for (var h = 0; h < 15; h++) {
	
			mod = (!test && ( (bits >> h) & 1) === 1);
			
			if (h < 8) {
				this.modules[8][this.moduleCount - h - 1] = mod;
			} else if (h < 9) {
				this.modules[8][15 - h - 1 + 1] = mod;
			} else {
				this.modules[8][15 - h - 1] = mod;
			}
		}
	
		// fixed module
		this.modules[this.moduleCount - 8][8] = (!test);
	
	},
	
	mapData : function(data, maskPattern) {
		
		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;
		
		for (var col = this.moduleCount - 1; col > 0; col -= 2) {
	
			if (col === 6) col--;
	
			while (true) {
	
				for (var c = 0; c < 2; c++) {
					
					if (this.modules[row][col - c] === null) {
						
						var dark = false;
	
						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
						}
	
						var mask = QRUtil.getMask(maskPattern, row, col - c);
	
						if (mask) {
							dark = !dark;
						}
						
						this.modules[row][col - c] = dark;
						bitIndex--;
	
						if (bitIndex === -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}
								
				row += inc;
	
				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}
		
	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {
	
	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);
	
	var buffer = new QRBitBuffer();
	
	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	// calc num max data.
	var totalDataCount = 0;
	for (var x = 0; x < rsBlocks.length; x++) {
		totalDataCount += rsBlocks[x].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. (" + 
            buffer.getLengthInBits() + 
            ">" +  
            totalDataCount * 8 + 
            ")");
	}

	// end code
	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	// padding
	while (buffer.getLengthInBits() % 8 !== 0) {
		buffer.putBit(false);
	}

	// padding
	while (true) {
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
};

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;
	
	var maxDcCount = 0;
	var maxEcCount = 0;
	
	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);
	
	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);
		
		dcdata[r] = new Array(dcCount);
		
		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;
		
		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var x = 0; x < ecdata[r].length; x++) {
            var modIndex = x + modPoly.getLength() - ecdata[r].length;
			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}
	
	var totalCodeCount = 0;
	for (var y = 0; y < rsBlocks.length; y++) {
		totalCodeCount += rsBlocks[y].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var z = 0; z < maxDcCount; z++) {
		for (var s = 0; s < rsBlocks.length; s++) {
			if (z < dcdata[s].length) {
				data[index++] = dcdata[s][z];
			}
		}
	}

	for (var xx = 0; xx < maxEcCount; xx++) {
		for (var t = 0; t < rsBlocks.length; t++) {
			if (xx < ecdata[t].length) {
				data[index++] = ecdata[t][xx];
			}
		}
	}

	return data;

};

module.exports = QRCode;

}},cache={};function require(id){if(cache[id])return cache[id].exports;const m={exports:{}};cache[id]=m;modules[id](m,m.exports,require);return m.exports;}const QR=require("./index"),level=require("./QRErrorCorrectLevel");return url=>{const q=new QR(-1,level.M);q.addData(url);q.make();return q;};})();
// v0.7.7 — share dialog and owner-only archival export
function download077(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function publicUrl077(raw){const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Hãy nhập đường dẫn website HTTP hoặc HTTPS.');u.search='';u.hash='';return u.href}
let currentShare077='';
function drawShare077(){const box=$('shareUrl077'),status=$('shareStatus077'),canvas=$('shareQR077');currentShare077='';canvas.hidden=true;for(const id of ['copy077','native077','qrDownload077'])$(id).disabled=true;try{const url=publicUrl077(box.value.trim());const qr=makeQR077(url);const n=qr.getModuleCount(),scale=Math.max(3,Math.floor(360/(n+8)));canvas.width=canvas.height=(n+8)*scale;const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#15232b';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))c.fillRect((x+4)*scale,(y+4)*scale,scale,scale);currentShare077=url;canvas.hidden=false;$('copy077').disabled=$('qrDownload077').disabled=false;$('native077').disabled=!navigator.share;status.textContent='Mã QR dẫn tới trang khách, không chứa tham số quản trị.'}catch(e){status.textContent=box.value.trim()?'Không tạo được mã QR. Kiểm tra đường dẫn (không quá dài).':'Nhập link website đã triển khai để tạo mã QR.'}}
function openShare077(){if(busy)return;closeSocialMenu();const b=$('shareUrl077');const web=/^https?:$/.test(location.protocol)&&!demoMode;b.readOnly=web;b.value=web?publicUrl077(location.href):'';$('shareHint077').textContent=web?'Gửi link hoặc mã QR để bạn bè ghé thăm cây thông.':'Bản xem thử không có link công khai. Nhập đường dẫn website đã deploy để tạo mã QR.';showDialog('shareDialog077');drawShare077()}
async function copyShare077(){if(!currentShare077)return;const b=$('shareUrl077');try{await navigator.clipboard.writeText(currentShare077);$('shareStatus077').textContent='Đã sao chép đường dẫn.'}catch(e){b.value=currentShare077;b.focus();b.select();b.setSelectionRange(0,b.value.length);let ok=false;try{ok=document.execCommand('copy')}catch{}$('shareStatus077').textContent=ok?'Đã sao chép đường dẫn.':'Hãy nhấn giữ hoặc Ctrl+C để sao chép đường dẫn.'}}
function archiveDemo077(){const rows=getDemo().map(o=>{const g=demoProjection074(o,true),card=g.locked?null:demoCard(o.id);return {...g,counts:card?.counts||null,reply:card?.reply||null,replied_at:card?.replied_at||null}});return {format:'pa-wishes-archive-v077',source:'offline-demo',exported_at:new Date().toISOString(),appearance:appearance076?cleanAppearance076(appearance076):null,appearance_updated_at:appearanceRevision076||null,sending_open:sendingOpen,gifts:rows}}
async function backup077(){if(!localAdmin082)return;const btn=$('exportWishes'),s=$('backupStatus077');if(btn.disabled)return;if(!demoMode&&!ownerToken){s.textContent='Cần đăng nhập quản trị.';return}if(!confirm('Tải bản lưu niệm JSON? File có thể chứa lời chúc riêng tư đã mở. Hãy cất giữ an toàn, không chia sẻ công khai.'))return;const token=ownerToken;btn.disabled=true;s.textContent='Đang tạo bản sao lưu…';try{const data=online?await rpc('gs24_archive_v077',{},token):demoMode?archiveDemo077():null;if(online&&(!ownerToken||ownerToken!==token))throw Error('Phiên quản trị đã thay đổi.');if(!data||!Array.isArray(data.gifts)||data.format!=='pa-wishes-archive-v077')throw Error('Không nhận được bản sao lưu hợp lệ.');const locked=data.gifts.filter(g=>g.locked).length;download077(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}),'Nha_PA_Luu_Niem_'+new Date().toISOString().slice(0,10)+'.json');s.textContent=`Đã tạo bản lưu niệm: ${data.gifts.length} quà, ${locked} thiệp còn niêm phong.`}catch(e){s.textContent='Không sao lưu được: '+e.message}finally{btn.disabled=false}}
function init077(){ $('shareTree').onclick=openShare077;$('menuShare077').onclick=openShare077;$('shareClose077').onclick=$('shareDone077').onclick=closeDialogs;$('shareUrl077').oninput=drawShare077;$('copy077').onclick=copyShare077;$('native077').onclick=async()=>{if(!currentShare077||!navigator.share)return;try{await navigator.share({title:'Nhà của PA – Giáng Sinh Vui Vẻ',url:currentShare077})}catch(e){if(e.name!=='AbortError')$('shareStatus077').textContent='Không chia sẻ được. Hãy dùng nút Sao chép link.'}};$('qrDownload077').onclick=()=>{if(!currentShare077)return;$('shareQR077').toBlob(b=>{if(b)download077(b,'Nha_PA_QR.png')},'image/png')};$('exportWishes').onclick=backup077;}
init077();

// v0.7.8 — private guest feedback, independent from gifts.
var suggestionRows078=[],suggestionEpoch078=0;
const suggestLocalKey078='pa_guest_suggestions_v078';
const suggestCategories078={feature:'Chức năng mới',bug:'Báo lỗi',visual:'Đồ họa & giao diện',other:'Khác'};
const suggestStates078={new:'Mới',review:'Đang xem xét',done:'Đã thực hiện',closed:'Đã đóng'};
function readSuggestions078(){try{const rows=JSON.parse(localStorage.getItem(suggestLocalKey078)||'[]');return Array.isArray(rows)?rows:[]}catch{return []}}
function saveSuggestions078(rows){localStorage.setItem(suggestLocalKey078,JSON.stringify(rows))}
function clearSuggestions078(){suggestionEpoch078++;suggestionRows078=[];$('suggestList078').replaceChildren();$('suggestAdminStatus078').textContent='Bấm tải để xem đề xuất.'}
function drawSuggestions078(){const box=$('suggestList078');box.replaceChildren();const f=$('suggestFilter078').value,rows=suggestionRows078.filter(o=>f==='all'||o.status===f);$('suggestAdminStatus078').textContent=suggestionRows078.length+' đề xuất · '+suggestionRows078.filter(o=>o.status==='new').length+' mới';if(!rows.length)box.append(el('p','Không có đề xuất trong mục này.'));for(const o of rows){const card=el('div',null,'letter');card.append(el('div',(o.sender||'Ẩn danh')+' · '+(suggestCategories078[o.category]||'Khác')),el('p',dateLabel(o.created_at)),el('p',o.message));const sel=el('select');sel.setAttribute('aria-label','Trạng thái đề xuất');for(const [k,v] of Object.entries(suggestStates078)){const opt=el('option',v);opt.value=k;sel.append(opt)}sel.value=o.status;const del=el('button','Xóa đề xuất');del.type='button';sel.onchange=()=>manageSuggestion078(o,sel.value,sel,del);del.onclick=()=>{if(confirm('Xóa đề xuất này?'))manageSuggestion078(o,'delete',sel,del)};card.append(sel,del);box.append(card)}}
async function loadSuggestions078(){if(!localAdmin082||(!demoMode&&!ownerToken))return;const epoch=++suggestionEpoch078,token=ownerToken,btn=$('suggestLoad078');btn.disabled=true;$('suggestAdminStatus078').textContent='Đang tải…';try{let rows=online?await rpc('gs24_list_suggestions_v078',{},token):demoMode?readSuggestions078():[];if(epoch!==suggestionEpoch078||token!==ownerToken)return;if(!Array.isArray(rows))throw Error('Dữ liệu không hợp lệ');suggestionRows078=rows;drawSuggestions078()}catch(e){if(epoch===suggestionEpoch078){suggestionRows078=[];$('suggestList078').replaceChildren();$('suggestAdminStatus078').textContent='Không tải được: '+e.message}}finally{btn.disabled=false}}
async function manageSuggestion078(o,status,sel,del){if(!localAdmin082||(!demoMode&&!ownerToken))return;const token=ownerToken,epoch=suggestionEpoch078;sel.disabled=del.disabled=true;try{if(online){const ok=await rpc('gs24_manage_suggestion_v078',{p_id:o.id,p_status:status},token);if(!ok)throw Error('Đề xuất không còn tồn tại')}else if(demoMode){let rows=readSuggestions078();rows=status==='delete'?rows.filter(r=>r.id!==o.id):rows.map(r=>r.id===o.id?{...r,status}:r);saveSuggestions078(rows)}else throw Error('Chưa kết nối máy chủ');if(epoch===suggestionEpoch078&&token===ownerToken)await loadSuggestions078()}catch(e){if(epoch===suggestionEpoch078&&token===ownerToken){sel.value=o.status;$('suggestAdminStatus078').textContent=e.message}}finally{sel.disabled=del.disabled=false}}
function initSuggestions078(){const form=$('suggestForm078'),msg=$('suggestMessage078'),stat=$('suggestStatus078'),btn=$('suggestSend078');$('suggestBtn078').onclick=()=>{if(busy)return;closeSocialMenu();stat.textContent=demoMode?'Bản xem thử: đề xuất chỉ lưu trên thiết bị này.':'';showDialog('suggestDialog078')};$('suggestClose078').onclick=closeDialogs;msg.oninput=()=>{$('suggestCount078').textContent=msg.value.length+' / 1000'};form.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;const sender=$('suggestName078').value.trim(),category=$('suggestCategory078').value,message=msg.value.trim();if(message.length<5||message.length>1000||sender.length>60||!Object.hasOwn(suggestCategories078,category)){stat.textContent='Nội dung cần từ 5 đến 1.000 ký tự.';return}btn.disabled=true;stat.textContent='Đang gửi…';try{if(online){await rpc('gs24_submit_suggestion_v078',{p_sender:sender,p_category:category,p_message:message,p_device:reactionDevice()})}else if(demoMode){const rows=readSuggestions078();if(rows.filter(r=>Date.now()-Date.parse(r.created_at)<3600000).length>=3)throw Error('Bạn đã gửi 3 đề xuất trong một giờ.');if(rows.length>=2000)throw Error('Hộp thư đã đầy.');rows.unshift({id:Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''),created_at:new Date().toISOString(),sender,category,message,status:'new'});saveSuggestions078(rows)}else throw Error('Website chưa kết nối máy chủ.');form.reset();msg.oninput();stat.textContent=demoMode?'Đã lưu đề xuất thử nghiệm trên máy này.':'Đã gửi đề xuất cho PA. Cảm ơn bạn!'}catch(e){stat.textContent='Chưa gửi được: '+e.message}finally{btn.disabled=false}};$('suggestLoad078').onclick=loadSuggestions078;$('suggestFilter078').onchange=drawSuggestions078;$('logout').addEventListener('click',clearSuggestions078);}
initSuggestions078();



function closeDialogs(){if(busy)return;if(!$('receivedDialog').classList.contains('hidden')){cardEpoch++;cardData=null;$('receivedWish').textContent='';$('receivedSender').textContent='';$('replyText').textContent='';$('replyInput').value='';}if(wizardManualPicking){wizardManualPicking=false;document.body.classList.remove('manualGiftPicking');$('wizardPickBanner').classList.add('hidden');$('reticle').style.display='none';choose(null)}for(let id of ['giftDialog','listDialog','ownerDialog','receivedDialog','shareDialog077','suggestDialog078','dailyDialog'])$(id).classList.add('hidden');keys={}}
function showDialog(id){closeDialogs();$(id).classList.remove('hidden');keys={}}
function updateWishCount(){
 const label=shared.length?shared.length+' lời chúc đang treo trên cây. Chạm một món quà để mở.':server080?.sending_open===false?'PA đang tạm khóa gửi lời chúc.':'Cây đang chờ lời chúc đầu tiên của bạn.';
 if($('count').textContent!==label)$('count').textContent=label;
}
function setStatus(t,error=false){if(error&&!hasLoadedGifts)$('count').textContent='Chưa tải được lời chúc';$('network').textContent=t;$('network').hidden=!error}
function getDemo(){try{return JSON.parse(localStorage.getItem(demoKey)||'[]')}catch(e){return []}}
function saveDemo(rows){localStorage.setItem(demoKey,JSON.stringify(rows))}
function publicPart(row){return {id:row.id,kind:row.kind,p:row.p,color:row.color,scale:row.scale,rot:row.rot,finish:row.finish,created_at:row.created_at,sender:row.sender||'',wish:row.wish||'',visibility:row.visibility==='private'?'private':'public',unlock_at:row.unlock_at||null,locked:row.locked===true}}
function syncMarkers(){markerRevision++;const layer=$('modelLayer'),wanted=new Set();for(const o of visibleGifts()){const id=String(o.id);wanted.add(id);let node=markerNodes.get(id);if(!node){node=document.createElement('span');node.className='giftSender';layer.append(node);markerNodes.set(id,node)}node.textContent=giftName074(o);node.classList.toggle('unread',!isRead(o));node.classList.toggle('privacyTag074',o.locked||o.visibility==='private')}for(const [id,node] of markerNodes)if(!wanted.has(id)){node.remove();markerNodes.delete(id)}}
function positionMarkers(){const key=[markerRevision,treeAngle.toFixed(4),innerWidth,innerHeight,shiftX.toFixed(1),shiftY.toFixed(1),zoom.toFixed(3),room.toFixed(3)].join('|');if(key===markerViewKey)return;markerViewKey=key;for(const o of visibleGifts()){const node=markerNodes.get(String(o.id));if(!node)continue;const p=giftPosition(o);if(!frontFacing(p)){node.style.visibility='hidden';continue}const s=project([p[0],p[1]-.34,p[2]]);node.style.visibility='visible';node.style.transform=`translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,0)`;node.style.zIndex=String(Math.round(900-s[2]*20))}}

let cardGiftId=null,cardEpoch=0,cardData=null,cardBusy=false,cardOwner=false;
const reactionKinds=['heart','snow','star'],reactionKey='pa_v073_device_reaction';
function reactionDevice(){let key='';try{key=localStorage.getItem(reactionKey)||''}catch(e){}if(!/^[a-f0-9]{64}$/.test(key)){key=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');try{localStorage.setItem(reactionKey,key);if(localStorage.getItem(reactionKey)!==key)throw Error()}catch(e){throw Error('Cần cho phép bộ nhớ trình duyệt để thả cảm xúc.')}}return key}
function demoCard(id){const o=getDemo().find(g=>String(g.id)===String(id));if(!o)throw Error('Lời chúc không còn tồn tại.');const mine=reactionKinds.includes(o.reaction073)?o.reaction073:null;return {counts:Object.fromEntries(reactionKinds.map(k=>[k,k===mine?1:0])),mine,reply:o.reply073||'',replied_at:o.replied_at073||null}}
function changeDemoCard(id,patch){let rows=getDemo(),o=rows.find(g=>String(g.id)===String(id));if(!o)throw Error('Lời chúc không còn tồn tại.');Object.assign(o,patch);saveDemo(rows);return demoCard(id)}
function demoRead074(id,owner=false){const o=getDemo().find(g=>String(g.id)===String(id));if(!o)throw Error('Lời chúc không còn tồn tại.');const locked=!!o.unlock_at&&Date.parse(o.unlock_at)>Date.now(),allowed=!locked&&(owner||o.visibility!=='private'||o.sender_device074===reactionDevice());return {...(allowed?demoCard(id):{}),allowed,locked,visibility:o.visibility||'public',unlock_at:o.unlock_at||null,...(allowed?{sender:o.sender,wish:o.wish}:{})}}
function currentCard(epoch){return epoch===cardEpoch&&!$('receivedDialog').classList.contains('hidden')}
function drawCardSocial(resetInput=false){const ready=!!cardData;for(const b of document.querySelectorAll('[data-react]')){const k=b.dataset.react;b.disabled=!ready||cardBusy;b.setAttribute('aria-pressed',String(ready&&cardData.mine===k));b.querySelector('span').textContent=String(ready?Number(cardData.counts?.[k])||0:0)}const reply=cardData?.reply||'';$('replyBox').hidden=!reply;$('replyText').textContent=reply;$('replyDate').textContent=cardData?.replied_at?dateLabel(cardData.replied_at):'';$('replyForm').hidden=!(cardOwner&&ready&&(demoMode||ownerToken));$('replySave').disabled=!ready||cardBusy;$('replyRemove').disabled=!ready||cardBusy||!reply;if(resetInput)$('replyInput').value=reply;}
async function loadCardSocial(epoch){try{let data=online?await rpc('gs24_card_details',{gift_id:cardGiftId,device_key:reactionDevice()},cardOwner?ownerToken:undefined):demoRead074(cardGiftId,cardOwner);if(!currentCard(epoch))return;if(data.allowed!==true){cardData=null;drawCardSocial(true);$('receivedSender').textContent='';$('receivedWish').textContent=lockedText074(data);$('receivedStatus').textContent=data.locked?'Chưa đến ngày mở quà.':'Chỉ PA và người gửi trên trình duyệt đã gửi quà có thể đọc.';$('socialStatus').textContent='';return}markRead(cardGiftId);cardData=data;$('receivedSender').textContent='Từ: '+(data.sender||'Người gửi ẩn danh');$('receivedWish').textContent=data.wish||'';$('receivedStatus').textContent=(data.visibility==='private'?'Thiệp riêng tư · phản hồi cũng chỉ dành cho người có quyền đọc.':'');drawCardSocial(true);$('socialStatus').textContent=demoMode?'Bản xem thử: dữ liệu chỉ lưu trên thiết bị này.':'Mỗi thiết bị chọn một cảm xúc; bấm lại để bỏ.'}catch(e){if(currentCard(epoch)){$('receivedWish').textContent='Chưa thể mở thiệp.';$('receivedStatus').textContent='Không xác nhận được quyền đọc.';$('socialStatus').textContent='Hãy thử lại: '+e.message}}}
async function openReceivedGift(id,asOwner=false){if(busy)return;let o=(asOwner?ownerRows.find(g=>String(g.id)===String(id)):null)||shared.find(g=>String(g.id)===String(id));if(!o)return toast('Không tìm thấy lời chúc.');closeDialogs();cardGiftId=String(id);cardEpoch++;const epoch=cardEpoch;cardData=null;cardBusy=false;cardOwner=!!asOwner&&localAdmin082&&(demoMode||!!ownerToken);$('receivedArt').src=art(o.kind);$('receivedTitle').textContent='Lời chúc dành cho PA';$('receivedSender').textContent='';$('receivedDate').textContent=dateLabel(o.created_at);$('receivedWish').textContent='Đang kiểm tra quyền đọc…';$('receivedStatus').textContent='';$('receivedBack').hidden=!cardOwner;$('socialStatus').textContent='Đang tải cảm xúc…';drawCardSocial(true);showDialog('receivedDialog');await loadCardSocial(epoch)}
async function reactCard(kind){if(!cardData||cardBusy||!reactionKinds.includes(kind))return;const epoch=cardEpoch,id=cardGiftId;const next=cardData.mine===kind?null:kind;cardBusy=true;drawCardSocial();$('socialStatus').textContent='Đang lưu cảm xúc…';try{const data=online?await rpc('gs24_set_reaction',{gift_id:id,device_key:reactionDevice(),new_reaction:next},cardOwner?ownerToken:undefined):changeDemoCard(id,{reaction073:next});if(currentCard(epoch)){cardData=data;$('socialStatus').textContent=next?'Đã lưu cảm xúc.':'Đã bỏ cảm xúc.'}}catch(e){if(currentCard(epoch))$('socialStatus').textContent='Không lưu được: '+e.message}finally{if(currentCard(epoch)){cardBusy=false;drawCardSocial()}}}
async function saveCardReply(remove=false){if(!localAdmin082||!cardOwner||(!demoMode&&!ownerToken)||!cardData||cardBusy)return;const value=remove?'':$('replyInput').value.trim();if(!remove&&!value){$('socialStatus').textContent='Hãy nhập lời cảm ơn.';return}if(value.length>500)return;if(remove&&!confirm('Xóa lời cảm ơn này?'))return;const epoch=cardEpoch,id=cardGiftId;cardBusy=true;drawCardSocial();$('socialStatus').textContent='Đang lưu phản hồi…';try{if(online){await rpc('gs24_set_reply',{gift_id:id,new_reply:value},ownerToken);const data=await rpc('gs24_card_details',{gift_id:id,device_key:reactionDevice()},ownerToken);if(currentCard(epoch))cardData=data}else{const data=changeDemoCard(id,{reply073:value,replied_at073:value?new Date().toISOString():null});if(currentCard(epoch))cardData=data}if(currentCard(epoch)){$('socialStatus').textContent=remove?'Đã xóa lời cảm ơn.':'Đã lưu lời cảm ơn.';drawCardSocial(true)}}catch(e){if(currentCard(epoch))$('socialStatus').textContent='Chưa xác nhận lưu: '+e.message}finally{if(currentCard(epoch)){cardBusy=false;drawCardSocial()}}}
function initCardSocial(){for(const b of document.querySelectorAll('[data-react]'))b.onclick=()=>reactCard(b.dataset.react);$('replyForm').onsubmit=e=>{e.preventDefault();saveCardReply()};$('replyRemove').onclick=()=>saveCardReply(true);$('receivedBack').onclick=()=>$('ownerBtn').click()}
function validGift(o){return o&&kinds.some(k=>k[0]===o.kind)&&Array.isArray(o.p)&&o.p.length===3&&o.p.every(Number.isFinite)&&/^#[a-f0-9]{6}$/i.test(o.color)&&Number.isFinite(o.scale)&&Number.isFinite(o.rot)}
function normalizeGifts(rows){return (Array.isArray(rows)?rows:[]).filter(validGift).map(publicPart).sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at))||String(a.id).localeCompare(String(b.id)))}function renderShared(rows){shared=normalizeGifts(rows);if(!hasLoadedGifts){hasLoadedGifts=true;giftPage=pageCount()-1}setGiftPage(giftPage)}
function uuid080(){const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const h=Array.from(a,v=>v.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
async function api(path,body,token){if(!online)throw Error('Website chưa có cấu hình Supabase hợp lệ');const headers={'apikey':CONFIG.key,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;else if(CONFIG.key.startsWith('eyJ'))headers.Authorization='Bearer '+CONFIG.key;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const res=await fetch(CONFIG.url.replace(/\/$/,'')+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:controller.signal});const data=await res.json().catch(()=>null);if(!res.ok){const err=Error(res.status===401?'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.':res.status===404?'Thiếu API máy chủ. Hãy kiểm tra SQL v0.8.0.':data?.message||data?.msg||data?.error_description||'Lỗi kết nối ('+res.status+')');err.status=res.status;throw err}return data}catch(e){if(e.name==='AbortError')throw Error('Máy chủ phản hồi quá lâu. Hãy thử lại.');if(e instanceof TypeError)throw Error('Không kết nối được máy chủ. Kiểm tra mạng.');throw e}finally{clearTimeout(timer)}}
function releaseStatus080(text){$('releaseStatus080').textContent='v0.9.2 · '+text}
async function checkServer080(force=false){if(demoMode){releaseStatus080('Bản xem thử — dữ liệu chỉ trên máy này');return}if(!online){releaseStatus080('Chưa cấu hình máy chủ');throw Error('Website chưa cấu hình Supabase')}if(!force&&server080&&Date.now()-statusAt080<30000)return;const result=await rpc('gs24_status_v080');if(result?.version!=='0.8.0'||typeof result.sending_open!=='boolean')throw Error('Máy chủ chưa cập nhật SQL v0.8.0');server080=result;statusAt080=Date.now();releaseStatus080('Đã kết nối · '+(result.sending_open?'Đang nhận lời chúc':'Tạm khóa gửi lời chúc')+' · '+result.gift_count+'/'+result.capacity)}
function rpc(name,body={},token){return api('/rest/v1/rpc/'+name,body,token)}
async function refresh(){if(refreshing){refreshQueued=true;return}refreshing=true;try{if(!online&&!demoMode)throw Error('Website chưa cấu hình máy chủ');await checkServer080();const revision=giftMutation;let rows=online?await rpc('gs24_list_gifts'):getDemo().map(o=>demoProjection074(o));if(revision!==giftMutation){refreshQueued=true;return}const normalized=normalizeGifts(rows);if(!hasLoadedGifts||JSON.stringify(normalized)!==JSON.stringify(shared))renderShared(normalized);else if(!shared.length)updateWishCount();setStatus('');if(!$('listDialog').classList.contains('hidden'))drawPublic()}catch(e){server080=null;releaseStatus080(e.message);setStatus(e.message+' · Kiểm tra kết nối và thử lại.',true);console.warn(e)}finally{refreshing=false;if(refreshQueued){refreshQueued=false;refresh()}}}
function openGift(p){if(!wizardManualPicking||busy)return;pending=wizardPosition(p);wizardManualPicking=false;document.body.classList.remove('manualGiftPicking');wizardMode='manual';$('wizardPickBanner').classList.add('hidden');$('reticle').style.display='none';choose(null);showDialog('giftDialog');wizardGo()}
function el(tag,text,cls){let node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node}
function dateLabel(t){return new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'})}
function drawPublic(){let box=$('publicList');box.replaceChildren();$('listIntro').textContent=shared.length+' lời chúc'+(shared.some(o=>o.visibility==='private')?'. Vài thiệp cũ được gửi riêng cho PA nên vẫn khóa.':', ai ghé trang cũng đọc được.');if(!shared.length)box.append(el('p','Cây thông đang chờ lời chúc đầu tiên.'));for(let o of visibleGifts().slice().reverse()){let card=el('div',null,'letter'),k=kinds.find(k=>k[0]===o.kind);card.append(el('div',giftName074(o)+(isRead(o)?'':' · mới')),el('p',dateLabel(o.created_at)),el('p',lockedText074(o)));let b=el('button','Xem thiệp');b.onclick=()=>openReceivedGift(o.id);let locate=el('button','Tìm trên cây','locateGift');locate.onclick=()=>{closeDialogs();if(revealGift(o.id)){if(!reducedMotion.matches)world.pop(o.id)}};card.append(b,locate);box.append(card);}}
function drawOwner(){let box=$('privateList');box.replaceChildren();if(!ownerRows.length)box.append(el('p','Chưa có lời chúc nào.'));for(let o of ownerRows.slice().reverse()){let card=el('div',null,'letter');card.append(el('div', (o.locked?giftName074(o):(o.sender||'Ẩn danh')+(o.visibility==='private'?' · Riêng tư':''))),el('p',dateLabel(o.created_at)),el('p',o.locked?lockedText074(o):o.wish));let b=el('button','Gỡ quà');b.onclick=async()=>{if(!localAdmin082||(!demoMode&&!ownerToken))return;if(!confirm('Gỡ món quà và lời chúc này?'))return;b.disabled=true;try{if(online)await rpc('gs24_delete_gift',{gift_id:o.id},ownerToken);else if(demoMode)saveDemo(getDemo().filter(g=>g.id!==o.id));await refresh();await loadOwner()}catch(e){$('ownerMessage').textContent=e.message;b.disabled=false}};let reply=el('button','Viết lời cảm ơn');reply.onclick=()=>openReceivedGift(o.id,true);card.append(reply,b);box.append(card)}}
async function showAdmin082(){const gate=$('localAdminForm082'),localPanel=$('localAdminOnline082');$('ownerMessage').textContent='';gate.classList.toggle('hidden',localAdmin082);localPanel.classList.add('hidden');$('ownerTools').classList.add('hidden');$('ownerIntro').textContent=localAdmin082?(demoMode?'Quản trị dữ liệu trên thiết bị này.':'Đã mở khóa quản trị trên thiết bị.'):'Nhập mật khẩu dành riêng cho chủ nhà.';if(!localAdmin082)return;if(demoMode||ownerToken){try{await loadOwner();return}catch(e){ownerToken=null;ownerRows=[];$('privateList').replaceChildren();$('ownerMessage').textContent='Chưa tải được quản trị: '+e.message;if(demoMode)return}}localPanel.classList.remove('hidden');$('serverAdminDetails082').hidden=!online;$('ownerLogin').classList.remove('hidden');if(!online)$('ownerMessage').textContent='Website chưa kết nối Supabase.'}
async function loadOwner(){if(!localAdmin082)throw Error('Cần mở khóa quản trị');if(online){const token=ownerToken;let data=await rpc('gs24_owner_gifts',{},token);if(!ownerToken||token!==ownerToken)return;ownerRows=data.gifts;sendingOpen=data.sending_open;}else if(demoMode){ownerRows=getDemo().map(o=>demoProjection074(o,true));}else throw Error('Website chưa cấu hình máy chủ');$('ownerTools').classList.remove('hidden');$('localAdminOnline082').classList.add('hidden');$('ownerLogin').classList.add('hidden');$('ownerMessage').textContent=ownerRows.length+' lời chúc';$('toggleSending').textContent=sendingOpen?'Khóa gửi quà':'Mở gửi quà';$('toggleSending').disabled=!online;drawOwner()}
function initGifts(){$("retry080").onclick=()=>{statusAt080=0;refresh();toast("Đang kiểm tra kết nối…")};initGiftPages();initCardSocial();$('receivedClose').onclick=$('receivedDone').onclick=closeDialogs;for(let id of ['giftClose','listClose','ownerClose'])$(id).onclick=closeDialogs;$('sendGift').onclick=wizardStart;$('readGifts').onclick=()=>{drawPublic();showDialog('listDialog');refresh()};$('ownerBtn').onclick=async()=>{if(busy)return;closeSocialMenu();showDialog('ownerDialog');await showAdmin082()};
$('localAdminForm082').onsubmit=async e=>{e.preventDefault();const input=$('localAdminPass082');if(input.value!==ADMIN_PASSWORD){input.value='';$('ownerMessage').textContent='Mật khẩu không đúng.';input.focus();return}input.value='';localAdmin082=true;try{if($('localAdminRemember082').checked)localStorage.setItem(adminRememberKey082,'1');else localStorage.removeItem(adminRememberKey082)}catch(e){}await showAdmin082()};
$('localAdminPreview082').onclick=()=>{if(!localAdmin082)return;closeDialogs();setAppearanceMode076(true);openDress('tree')};$('localAdminLogout082').onclick=()=>$('logout').click();
$('anonymous').onchange=()=>{$('sender').disabled=$('anonymous').checked;$('sender').required=!$('anonymous').checked};$('giftForm').onsubmit=async e=>{e.preventDefault();if(busy||!wizardValid())return;if(wizardMode==='auto')pending=wizardPickAuto();if(!pending){$('giftMessage').textContent='Chưa tìm được vị trí. Hãy tự chọn cành.';return}let sender=$('anonymous').checked?'':$('sender').value.trim(),wish=$('wish').value.trim();busy=true;$('wizardAuto').disabled=$('wizardManual').disabled=$('giftClose').disabled=true;$('submitGift').disabled=true;$('giftMessage').textContent='Đang gửi…';try{const privacy=privacyChoice074(),device= reactionDevice();let row={...pending,sender,wish,...privacy};if(!online&&!demoMode)throw Error('Website chưa kết nối máy chủ');if(online){const signature=JSON.stringify([row.sender,row.wish,row.visibility,row.open_date,row.kind,wizardMode,wizardMode==='manual'?row.p:null]);if(!request080||request080.signature!==signature)request080={signature,id:uuid080(),row:{...row}};row={...request080.row};row.id=await rpc('gs24_send_gift_v080',{gift:row,device_key:device,request_id:request080.id});request080=null;giftMutation++;row.created_at=new Date().toISOString();row.unlock_at=privacy.open_date?privacy.open_date+'T00:00:00+07:00':null;row.locked=!!privacy.open_date;const hide=row.locked||row.visibility==='private';if(!shared.some(o=>String(o.id)===String(row.id)))renderShared(shared.concat(publicPart({...row,sender:hide?'':sender,wish:hide?'':wish})))}else{let all=getDemo();if(all.length>=MAX_GIFTS)throw Error('Cây đã đạt giới hạn 1.200 lời chúc.');row.id=globalThis.crypto?.randomUUID?.()||'demo-'+Date.now()+'-'+Math.random();row.created_at=new Date().toISOString();row.unlock_at=privacy.open_date?privacy.open_date+'T00:00:00+07:00':null;row.sender_device074=device;saveDemo(all.concat(row));giftMutation++;renderShared(getDemo().map(o=>demoProjection074(o)))}pending=null;$('giftForm').reset();$('anonymous').onchange();busy=false;closeDialogs();choose(null);toast('Đã treo quà cho PA!');try{flyGift(row.id);await refresh()}catch(e){console.warn('Gift sent; visual refresh failed',e)}}catch(e){$('giftMessage').textContent='Chưa xác nhận gửi: '+e.message+' — kiểm tra danh sách trước khi gửi lại.'}finally{busy=false;$('submitGift').disabled=false;$('wizardAuto').disabled=$('wizardManual').disabled=$('giftClose').disabled=false}};
$('ownerLogin').onsubmit=async e=>{e.preventDefault();if(!localAdmin082||!online)return;const attempt=++adminAttempt082;let btn=$('ownerLogin').querySelector('button');btn.disabled=true;$('ownerMessage').textContent='Đang đăng nhập…';try{let auth=await api('/auth/v1/token?grant_type=password',{email:$('ownerEmail').value.trim(),password:$('ownerPassword').value});if(!localAdmin082||attempt!==adminAttempt082)return;ownerToken=auth.access_token;$('ownerPassword').value='';await loadOwner()}catch(e){ownerToken=null;$('ownerMessage').textContent='Không thể vào sổ lưu niệm: '+e.message}finally{btn.disabled=false}};$('toggleSending').onclick=async()=>{try{await rpc('gs24_set_sending',{enabled:!sendingOpen},ownerToken);await loadOwner()}catch(e){$('ownerMessage').textContent=e.message}};$('logout').onclick=()=>{adminAttempt082++;localAdmin082=false;try{localStorage.removeItem(adminRememberKey082)}catch(e){}pendingRead=null;ownerToken=null;ownerRows=[];$('privateList').replaceChildren();$('ownerTools').classList.add('hidden');$('localAdminOnline082').classList.add('hidden');$('localAdminForm082').classList.remove('hidden');$('ownerLogin').classList.remove('hidden');$('ownerPassword').value='';$('localAdminPass082').value='';$('serverAdminDetails082').open=false;closeDialogs()};$('exportWishes').onclick=()=>{let blob=new Blob([JSON.stringify(ownerRows,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='Loi_Chuc_PA.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('ownerBtn').hidden=false;if(new URLSearchParams(location.search).has('admin'))$('ownerBtn').click();refresh();if(online){setInterval(()=>{if(!document.hidden)refresh()},5000);window.addEventListener("online",()=>{statusAt080=0;refresh()});document.addEventListener("visibilitychange",()=>{if(!document.hidden){statusAt080=0;refresh()}})}else {window.addEventListener('storage',e=>{if(e.key===demoKey)refresh()});setInterval(()=>{if(!document.hidden)refresh()},15000)}}

// v0.9.2: đón năm mới. Giờ tính theo Việt Nam, lấy giờ máy chủ nếu đồng hồ của khách bị lệch.
const vnMidnight=y=>Date.parse(y+'-01-01T00:00:00+07:00'),festTest=new URLSearchParams(location.search).get('xem')==='nammoi';
let festShift=0,festShow=0,festNext=0,festYear=0,festTimer=0;
function festClock(){const s=server080?.server_time?Date.parse(server080.server_time)-statusAt080:0;return Date.now()+(Math.abs(s)>5000?s:0)+festShift}
function festText(big,small){$('festBig').textContent=big;$('festSmall').textContent=small;$('festive').classList.toggle('number',!small);$('festive').classList.add('show')}
function festStart(){clearTimeout(festTimer);festText('Chúc mừng năm mới',String(festYear));festTimer=setTimeout(()=>$('festive').classList.remove('show'),9000);try{sessionStorage.setItem('pa_newyear_seen',String(festYear))}catch(e){}if(reducedMotion.matches||software)return;festShow=performance.now()+60000;festNext=0;festScene=true;look3D()}
function festTick(){
 if(document.body.classList.contains('welcoming'))return;
 let now=festClock(),y=Number(vnDay074(new Date(now)).slice(0,4));
 if(festTest&&!festShift){festShift=vnMidnight(y+1)-now-12000;now=festClock();y=Number(vnDay074(new Date(now)).slice(0,4))}
 const left=vnMidnight(y+1)-now,since=now-vnMidnight(y),pill=$('newYear'),b=$('newYearBtn');
 if(since<5*864e5){festYear=y;pill.hidden=true;b.hidden=software||reducedMotion.matches;b.textContent=festShow?'Đang bắn pháo hoa':'Bắn pháo hoa';b.disabled=!!festShow;let seen='';try{seen=sessionStorage.getItem('pa_newyear_seen')}catch(e){}if((festTest?!festStart.done:seen!==String(y)&&!festStart.done)){festStart.done=true;festStart()}return}
 b.hidden=true;pill.hidden=left>31*864e5;if(pill.hidden)return;
 const s=Math.ceil(left/1000),two=n=>String(n).padStart(2,'0'),d=Math.floor(s/86400);
 $('newYearLeft').textContent=(d?d+' ngày ':'')+two(Math.floor(s/3600)%24)+':'+two(Math.floor(s/60)%60)+':'+two(s%60);$('newYearName').textContent='Đến năm '+(y+1);
 festYear=y+1;if(s<=10&&s>0)festText(String(s),'')}
function festFrame(now){if(!festShow)return;if(now>festShow){festShow=0;festScene=false;look3D();festTick();return}
 if(now>=festNext){const early=festShow-now>52000;for(let i=early?2:1;i--;){const x=Math.random()*1.7-.85,wide=innerWidth>innerHeight;world.firework(x,wide?.35+Math.random()*.5:.3+Math.random()*.38)}festNext=now+(early?550:750+Math.random()*700)}}
$('newYearBtn').onclick=()=>{festStart();festTick()};
festTick();setInterval(festTick,250);

// v0.9.2: hái quà mỗi ngày. Mỗi thiết bị một món mỗi ngày, nội dung ở qua-moi-ngay.js.
const dailyKey='pa_daily_gift_v092',dailyNames={chuc:'Lời chúc hôm nay',do:'Câu đố hôm nay',may:'Điều may mắn hôm nay'};
const dailyList=(Array.isArray(window.PA_QUA)?window.PA_QUA:[]).filter(q=>Array.isArray(q)&&dailyNames[q[0]]&&typeof q[1]==='string');
let daily=[];try{const v=JSON.parse(localStorage.getItem(dailyKey)||'[]');if(Array.isArray(v))daily=v.filter(o=>o&&typeof o.d==='string'&&Array.isArray(o.q)&&dailyNames[o.q[0]]).slice(-60)}catch(e){}
const dailyToday=()=>daily.find(o=>o.d===vnDay074());
function dailyButton(){const got=!!dailyToday();$('dailyBtn').hidden=!dailyList.length;$('dailyBtn').classList.toggle('fresh',!got);$('dailyBtn').replaceChildren(got?'Quà':'Hái quà',el('span',' hôm nay'))}
function dailyDraw(){const o=dailyToday(),q=o?.q;$('dailyPick').hidden=!!q;$('dailyResult').hidden=!q;
 $('dailyTitle').textContent=q?dailyNames[q[0]]:'Hái quà hôm nay';
 if(q){$('dailyText').textContent=q[1];$('dailyAnswer').textContent=q[2]?'Đáp án: '+q[2]:'';$('dailyAnswer').hidden=!o.open;$('dailyReveal').hidden=!q[2]||!!o.open}
 const old=daily.filter(p=>p!==o).reverse();$('dailyOld').hidden=!old.length;$('dailyOldCount').textContent='Quà đã hái ('+old.length+')';$('dailyOldList').replaceChildren(...old.map(p=>{const li=el('li');li.append(el('b',p.d.split('-').reverse().join('/')),el('span',p.q[1]+(p.q[2]?' '+p.q[2]:'')));return li}));dailyButton()}
function dailySave(){try{localStorage.setItem(dailyKey,JSON.stringify(daily))}catch(e){}}
function openDaily(){if(busy||!dailyList.length)return;document.querySelectorAll('.panel').forEach(p=>p.classList.add('hidden'));setLivePanel(null);dailyDraw();showDialog('dailyDialog')}
for(const b of $('dailyPick').querySelectorAll('button'))b.onclick=()=>{if(dailyToday())return dailyDraw();const got=new Set(daily.map(o=>o.q[1])),left=dailyList.filter(q=>!got.has(q[1])),from=left.length?left:dailyList;daily.push({d:vnDay074(),q:from[Math.floor(Math.random()*from.length)]});daily=daily.slice(-60);dailySave();dailyDraw();$('dailyDone').focus({preventScroll:true})};
$('dailyReveal').onclick=()=>{const o=dailyToday();if(o){o.open=1;dailySave();dailyDraw()}};
$('dailyBtn').onclick=$('dailyMenuBtn').onclick=openDaily;$('dailyClose').onclick=$('dailyDone').onclick=closeDialogs;dailyButton();setInterval(dailyButton,30000);

}catch(e){console.error(e);$('error').style.display='grid';$('errText').textContent=e.message}})();