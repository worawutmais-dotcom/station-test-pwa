const STATIONS = ['West Entrance','Freedom (Inside)','Freedom (Outside)','Cashless Topup @Freedom','Moosebar','Cashless Topup @Moosebar','Crystal Garden','Cashless Topup @Muai Thai','Muai Thai','Core','Main Stage','Diamond Boxes (Inside)','Gold & Silver Boxes (Inside)','Cashless Topup @Main Stage','Comfort Garden','Papillon (Inside)','Papillon (Outside)','Cashless Topup @Papillon','Staff Area','Task Force','East Entrance (Car Park)'];
const STATION_PINS = [[25.0,16.2],[33.5,25.1],[32.4,34.2],[40.2,19.6],[44.8,23.7],[47.9,29.9],[47.9,34.8],[45.7,39.0],[47.5,45.9],[56.1,34.7],[73.7,43.5],[72.1,50.6],[78.4,57.3],[84.7,54.6],[81.8,39.7],[79.0,25.8],[79.4,19.0],[83.8,25.9],[91.8,32.6],[94.8,46.7],[91.5,86.7]];
// 26 installation sites (the photo job). Format: [SiteID, lon(E), lat(N), nameEng].
// 22 come from "Tomorrow LAND Config.xlsx"; TL06/07/17/18 are not in that file → coords null (รอพิกัด).
const SITES = [
  ['TL01M',101.02009726524,12.9527525910515,'Tomorrow Land 01'],
  ['TL02M',101.018754239852,12.9516854846884,'Tomorrow Land 02'],
  ['TL03M',101.02007734999,12.9518029406007,'Tomorrow Land 03'],
  ['TL04M',101.02056945521,12.9527920951612,'Tomorrow Land 04'],
  ['TL05M',101.019376744509,12.9510705579711,'Tomorrow Land 05'],
  ['TL06M',null,null,'Tomorrow Land 06'],
  ['TL07M',null,null,'Tomorrow Land 07'],
  ['TL08M',101.0207862294,12.9521156096607,'Tomorrow Land 08'],
  ['TL09M',101.01971009113,12.950800017362,'Tomorrow Land 09'],
  ['TL10M',101.020479980277,12.9511856935845,'Tomorrow Land 10'],
  ['TL11M',101.018503756502,12.9522041290163,'Tomorrow Land 11'],
  ['TL12M',101.02093837853,12.9534428234087,'Tomorrow Land 12'],
  ['TL13M',101.022124265561,12.9533883737508,'Tomorrow Land 13'],
  ['TL14M',101.021950784968,12.952123644723,'Tomorrow Land 14'],
  ['TL15M',101.016589894746,12.9529993958198,'Tomorrow Land 15'],
  ['TL16M',101.021895857871,12.9491958760756,'Tomorrow Land 16'],
  ['TL17M',null,null,'Tomorrow Land 17'],
  ['TL18M',null,null,'Tomorrow Land 18'],
  ['TL19M',101.015774042606,12.9532625500913,'Tomorrow Land 19'],
  ['TL20M',101.015832941548,12.9537719299129,'Tomorrow Land 20'],
  ['TL21M',101.017196,12.952446,'Tomorrow Land 21'],
  ['TL22M',101.015617134901,12.9521177494793,'Tomorrow Land 22'],
  ['TL23M',101.012797248463,12.9540335713199,'Tomorrow Land 23'],
  ['TL24M',101.020079603281,12.9544095192883,'Tomorrow Land 24'],
  ['TL25M',101.020960949762,12.9527317128068,'Tomorrow Land 25'],
  ['TMRLM',101.014169133227,12.9529367695373,'Tomorrow Land Hall']
];
const RATS = ['5G','4G','3G'];
const TESTS = ['VoL','VoNR','VoLTE','CSFB'];
const STATE_KEY = 'station-test-state-v1';
let activeView = 'dashboard';
let selectedStation = null;
let selectedSite = null;
const TEAM_URL = 'https://mjsegwkepoteyxsqnyds.supabase.co';
const TEAM_KEY = 'sb_publishable_KGgxy7-OukfhxPJxfnUMvw_hAw__HX8';
const teamDb = window.supabase?.createClient(TEAM_URL, TEAM_KEY);

const defaultState = () => ({
  settings:{scriptUrl:'https://script.google.com/macros/s/AKfycbwxeSe4CUN9jXkMJFlbfPqrwuqJ9f6Tu8m-mR9HH5P7DxjDBHeOEoEG2Wk3FCPX1xBd0A/exec',sheetId:'1yoJWwv9-KYJFLLilRZ9SkWh19TGvkt1jLfVci8IsyLE',driveFolderId:'1DtzDd3UBNFGFmbhv7f-EjJqkzTA9Yjhl'},
  rounds:[{id:'r1',name:'R1',date:new Date().toISOString().slice(0,10),notes:'Initial field collection'}],
  activeRound:'r1', records:{}, towers:{}, uploaded:{},
});
let state = JSON.parse(localStorage.getItem(STATE_KEY) || 'null') || defaultState();
// Backfill fields that may be missing from state saved by an older app version.
state.uploaded ??= {};
state.settings ??= {};
if(!state.settings.scriptUrl) state.settings.scriptUrl='https://script.google.com/macros/s/AKfycbwxeSe4CUN9jXkMJFlbfPqrwuqJ9f6Tu8m-mR9HH5P7DxjDBHeOEoEG2Wk3FCPX1xBd0A/exec';
if(!state.settings.sheetId) state.settings.sheetId='1yoJWwv9-KYJFLLilRZ9SkWh19TGvkt1jLfVci8IsyLE';
if(!state.settings.driveFolderId) state.settings.driveFolderId='1DtzDd3UBNFGFmbhv7f-EjJqkzTA9Yjhl';
function save(){localStorage.setItem(STATE_KEY,JSON.stringify(state)); refreshSync();}
function round(){return state.rounds.find(r=>r.id===state.activeRound);}
function key(type,id){return `${state.activeRound}:${type}:${id}`;}
function stationRecord(index){const k=key('station',index); if(!state.records[k]) state.records[k]={station:index,createdAt:new Date().toISOString(),results:{},photos:[],ookla:{}}; return state.records[k];}
function towerRecord(index){const k=key('tower',index); if(!state.towers[k]) state.towers[k]={site:index,photos:[]}; return state.towers[k];}

// Photo blobs live in IndexedDB, not localStorage, so field photos survive reloads.
const mediaDb = new Promise((resolve,reject)=>{const r=indexedDB.open('station-test-media',1);r.onupgradeneeded=()=>r.result.createObjectStore('media');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
async function putMedia(file){const id=crypto.randomUUID(); const db=await mediaDb; await new Promise((resolve,reject)=>{const tx=db.transaction('media','readwrite');tx.objectStore('media').put({blob:file,name:file.name,type:file.type,createdAt:new Date().toISOString()},id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});return id;}
async function getMedia(id){const db=await mediaDb;return new Promise((resolve,reject)=>{const r=db.transaction('media').objectStore('media').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function deleteMedia(id){const db=await mediaDb;return new Promise((resolve,reject)=>{const tx=db.transaction('media','readwrite');tx.objectStore('media').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}

const app = document.querySelector('#app');
const esc=s=>String(s||'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
function setTitle(t){document.querySelector('#pageTitle').textContent=t;}
function refreshRoundSelect(){const el=document.querySelector('#roundSelect');el.innerHTML=state.rounds.map(r=>`<option value="${r.id}" ${r.id===state.activeRound?'selected':''}>${esc(r.name)} · ${r.date}</option>`).join('');}
function refreshSync(){const online=Boolean(state.teamSignedIn);document.querySelector('#syncText').textContent=online?'ทีมออนไลน์':'ยังไม่ได้เข้าสู่ระบบทีม';document.querySelector('#syncDot').style.background=online?'#15803d':'#b45309';const button=document.querySelector('#syncBtn');if(button)button.textContent=online?'อัปเดตข้อมูลทีม':'เข้าสู่ระบบทีม';}
function notify(message,tone='info'){const el=document.querySelector('#notice');if(!el)return;el.textContent=message;el.dataset.tone=tone;el.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.remove('show'),4200);}
function go(view){activeView=view;selectedStation=null;selectedSite=null;document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===view));render();}

function resultStats(roundId=state.activeRound){const recs=Object.entries(state.records).filter(([k])=>k.startsWith(`${roundId}:`)).map(([,v])=>v);let pass=0,fail=0,na=0,total=0;recs.forEach(r=>Object.values(r.results).forEach(row=>Object.values(row).forEach(v=>{if(v){total++; if(v==='Pass')pass++;else if(v==='No Pass')fail++;else na++;}})));return {pass,fail,na,total,stations:recs.length,complete:recs.filter(r=>r.photos?.length).length};}
function dashboard(){setTitle('หน้าหลัก');const s=resultStats();const completed=s.complete;return `<div class="mobile-start card"><div><span class="eyebrow">เก็บข้อมูลหน้างาน</span><h2>พร้อมทดสอบรอบ ${esc(round().name)}</h2><p>เลือก Station ถ่ายรูปยืนยันตำแหน่ง แล้วบันทึกผลทดสอบแต่ละ RAT</p></div><button data-view="stations">เริ่มทดสอบ →</button></div><div class="grid kpis"><div class="card"><div class="metric-label">รูป Station</div><div class="metric-value">${completed}<span class="small"> / 21</span></div><div class="small">หลักฐานตำแหน่ง</div></div><div class="card"><div class="metric-label">อัตรา Pass</div><div class="metric-value">${s.total?Math.round(s.pass/(s.pass+s.fail||1)*100):'—'}${s.total?'%':''}</div><div class="small">ไม่รวม N/A</div></div><div class="card desktop-kpi"><div class="metric-label">รูปเสา</div><div class="metric-value">${Object.values(state.towers).filter(r=>r.photos?.length).length}<span class="small"> / 26</span></div><div class="small">ทะเบียน Site.kml</div></div><div class="card desktop-kpi"><div class="metric-label">รอบปัจจุบัน</div><div class="metric-value">${esc(round().name)}</div><div class="small">${round().date}</div></div></div><div class="section-head"><div><h2>Station ถัดไป</h2><p>เริ่มต่อจากจุดที่ยังบันทึกไม่ครบ</p></div><button data-view="stations">เลือก Station</button></div>${stationCards(6)}<div class="card report-callout desktop-only"><h2>เปรียบเทียบรอบทดสอบ</h2><p>ตรวจสอบผลที่ดีขึ้นหรือแย่ลงระหว่าง R1, R2 และ R3</p><button data-view="compare">ดูผลเปรียบเทียบ</button></div>`;}
function stationCards(limit){const list=typeof limit==='number'?STATIONS.slice(0,limit):STATIONS;return `<div class="station-grid">${list.map((name,i)=>{const p=fieldState.stationProgress(state.records[key('station',i)]);const done=p.complete;return `<article class="station-card" data-station="${i}"><span class="station-no">STATION ${String(i+1).padStart(2,'0')}</span><h3>${esc(name)}</h3><p>${p.locationPhotos}/1 รูปยืนยัน · ${p.resultCount}/12 ผล</p><span class="tag ${done?'complete':'pending'}">${done?'ครบพร้อมส่ง':p.ooklaPhotos+'/9 Ookla'}</span></article>`}).join('')}</div>`;}
function stationMap(){return `<section class="card station-map-card"><div class="section-head"><div><h2>แผนที่จุดทดสอบ</h2><p>แตะหมายเลขเพื่อเปิด Station · ใช้ + / − เพื่อซูม</p></div><span class="tag">21 จุดสำคัญ</span></div><details class="map-disclosure" open><summary>ซ่อน / แสดงแผนที่</summary><div class="map-toolbar"><button type="button" data-map-zoom="in" aria-label="ซูมเข้า">＋</button><button type="button" data-map-zoom="out" aria-label="ซูมออก">−</button><button type="button" data-map-zoom="reset">100%</button></div><div class="station-map-viewport"><div class="station-map" id="stationMap"><img src="assets/station-test-map-21.png" alt="แผนที่งาน Tomorrowland Thailand แสดงจุดทดสอบสถานีทั้ง 21 จุด" />${STATION_PINS.map(([x,y],i)=>`<button class="map-pin" title="สถานี ${i+1}: ${esc(STATIONS[i])}" aria-label="เปิดสถานี ${i+1}: ${esc(STATIONS[i])}" data-station="${i}" style="left:${x}%;top:${y}%">${i+1}</button>`).join('')}</div></div></details><div class="station-quick-picker" aria-label="เลือกสถานีด่วน">${STATIONS.map((name,i)=>`<button class="quick-station" data-station="${i}" aria-label="เปิดสถานี ${i+1}: ${esc(name)}"><strong>${i+1}</strong><span>${esc(name)}</span></button>`).join('')}</div></section>`;}
function stations(){setTitle('สถานีทดสอบ 21 จุด');return `<div class="section-head"><div><h2>จุดทดสอบสถานี</h2><p>เริ่มด้วยการเลือกสถานี ถ่ายรูปตำแหน่งจริง แล้วกรอกผลทดสอบของแต่ละ RAT</p></div><span class="tag">${esc(round().name)}</span></div>${stationMap()}<div class="section-head station-directory-head"><div><h2>รายชื่อสถานี</h2><p>ใช้รายการนี้เมื่อรู้ชื่อสถานี หรือต้องการตรวจความครบถ้วน</p></div></div>${stationCards()}`;}
function fileBox(id,label,mediaId=''){const remote=mediaId&&typeof mediaId==='object';const image=remote?`<img class="thumb" src="${esc(mediaId.url||'')}" alt="${esc(label)}"/>`:`<img class="thumb" data-media="${esc(mediaId)}" alt="${esc(label)}"/>`;return `<div class="upload-box">${mediaId?`${image}<button type="button" class="clear-photo" data-clear-photo="${id}" aria-label="ลบ ${esc(label)}">ลบรูป</button>`:''}<label for="${id}">${mediaId?'ถ่ายใหม่':'เพิ่ม'} ${esc(label)}<input id="${id}" type="file" accept="image/*" capture="environment" data-upload="${id}" /></label></div>`;}
function stationDetail(i){const r=stationRecord(i);setTitle(`สถานี ${String(i+1).padStart(2,'0')}`);const photoBox=fileBox(`station-${i}-photo-0`,'รูปตำแหน่งจริง',r.photos[0]);return `<div class="test-form"><div class="test-header"><button class="back" data-view="stations">← สถานี</button><div><p class="eyebrow">สถานี ${String(i+1).padStart(2,'0')} · ${esc(round().name)}</p><h2>${esc(STATIONS[i])}</h2><p class="small">ถ่ายรูปยืนยันตำแหน่ง 1 รูป แล้วบันทึกผลทดสอบเข้าสู่ทีม</p></div></div><div class="card location-proof"><div class="form-card-head"><div><h3>หลักฐานตำแหน่ง</h3><p class="small">รูปถ่ายบริเวณสถานีจริง ไม่ต้องใช้ GPS</p></div><span class="tag ${r.photos.filter(Boolean).length?'complete':'pending'}">${r.photos.filter(Boolean).length?'บันทึกแล้ว':'ต้องถ่าย'}</span></div><div class="upload-grid one-photo">${photoBox}</div></div>${RATS.map(rat=>ratSection(i,r,rat)).join('')}<div class="finish-station"><span class="small">กดบันทึกเพื่อส่งผลและรูปเข้าทีม</span><button data-save-station="${i}">บันทึกเข้าทีม</button></div></div>`;}
function ratSection(i,r,rat){const LBL={'Pass':'ผ่าน','No Pass':'ไม่ผ่าน','N/A':'N/A'};return `<section class="card rat-section"><div class="section-head"><div><h2>ตรวจสอบ ${rat}</h2><p>เลือกผล 1 ค่าต่อบริการ ใช้ N/A เฉพาะเมื่อทดสอบไม่ได้</p></div></div><div class="rat-row"><div class="rat-label">${rat}</div>${TESTS.map(t=>{const v=r.results[rat]?.[t]||'';return `<div class="test-card"><h4>${t}</h4><div class="result-options">${['Pass','No Pass','N/A'].map(x=>`<button class="choice ${v===x?'selected '+(x==='Pass'?'pass':x==='No Pass'?'fail':'na'):''}" data-result="${i}" data-rat="${rat}" data-test="${t}" data-value="${x}">${LBL[x]}</button>`).join('')}</div></div>`}).join('')}</div><div class="section-head evidence-head"><div><h3>หลักฐาน Ookla</h3><p>ถ่ายผลหน้าจอ ${rat} สามรูป</p></div></div><div class="upload-grid">${[0,1,2].map(n=>fileBox(`ookla-${i}-${rat}-${n}`,`${rat} รูปที่ ${n+1}`,r.ookla[rat]?.[n])).join('')}</div></section>`;}
function sites(){setTitle('ไซต์เสา 26 จุด');return `<div class="section-head"><div><h2>ทะเบียนรูปเสา Site.kml</h2><p>แยกต่างหากจากจุดทดสอบสถานี 21 จุด อัปโหลดรูปเสา 1 รูปต่อไซต์ KML</p></div><span class="tag">26 ไซต์</span></div><table class="table"><thead><tr><th>ไซต์</th><th>ชื่อ</th><th>พิกัด</th><th>รูปเสา</th></tr></thead><tbody>${SITES.map(([id,lon,lat,nm],i)=>{const r=towerRecord(i);const coord=(lat!=null&&lon!=null)?`${lat.toFixed(6)}, ${lon.toFixed(6)}`:'<span class="small">รอพิกัด</span>';return `<tr><td><span class="site-badge">${esc(id)}</span></td><td>${esc(nm||'')}</td><td>${coord}</td><td>${fileBox(`tower-${i}-0`,'รูปเสา',r.photos[0])}</td></tr>`}).join('')}</tbody></table>`;}
function compare(){setTitle('เปรียบเทียบ R1 / R2 / R3');const picks=fieldState.comparisonRounds(state.rounds);const opts=id=>state.rounds.map(r=>`<option value="${r.id}" ${r.id===id?'selected':''}>${esc(r.name)} · ${r.date}</option>`).join('');const a=picks.baseId,b=picks.followUpId;const sa=resultStats(a),sb=resultStats(b);const rate=x=>x.total?Math.round(x.pass/(x.pass+x.fail||1)*100):0;const delta=rate(sb)-rate(sa);return `<div class="card"><h2>สรุปก่อน / หลัง</h2><p class="small">เปรียบเทียบสถานะผลทดสอบตามสถานี RAT และบริการ โดยไม่นับ N/A ในการคำนวณอัตราผ่าน</p><div class="compare-controls"><label>รอบตั้งต้น <select id="compareA">${opts(a)}</select></label><label>รอบติดตาม <select id="compareB">${opts(b)}</select></label><button id="applyCompare">เปรียบเทียบ</button></div></div><div class="grid kpis"><div class="card"><div class="metric-label">อัตราผ่าน รอบตั้งต้น</div><div class="metric-value">${rate(sa)}%</div></div><div class="card"><div class="metric-label">อัตราผ่าน รอบติดตาม</div><div class="metric-value">${rate(sb)}%</div></div><div class="card"><div class="metric-label">เปลี่ยนแปลง</div><div class="metric-value ${delta>=0?'delta-up':'delta-down'}">${delta>=0?'+':''}${delta} จุด</div></div><div class="card"><div class="metric-label">ไม่ผ่าน รอบติดตาม</div><div class="metric-value">${sb.fail}</div></div></div><div class="section-head"><div><h2>เปรียบเทียบรายสถานี</h2><p>ดูการเปลี่ยนแปลงผลได้ในรายงานที่ส่งออก</p></div></div>${compareTable(a,b)}`;}
function compareTable(a,b){return `<table class="table"><thead><tr><th>สถานี</th><th>${esc(state.rounds.find(r=>r.id===a)?.name||'รอบตั้งต้น')}</th><th>${esc(state.rounds.find(r=>r.id===b)?.name||'รอบติดตาม')}</th><th>เปลี่ยนแปลง</th></tr></thead><tbody>${STATIONS.map((name,i)=>{const count=id=>{const r=state.records[`${id}:station:${i}`];let p=0,f=0;Object.values(r?.results||{}).forEach(x=>Object.values(x).forEach(v=>{if(v==='Pass')p++;if(v==='No Pass')f++;}));return p+f?`ผ่าน ${p} / ไม่ผ่าน ${f}`:'ยังไม่ทดสอบ';};return `<tr><td>${String(i+1).padStart(2,'0')} · ${esc(name)}</td><td>${count(a)}</td><td>${count(b)}</td><td>ดูใน PPTX</td></tr>`}).join('')}</tbody></table>`;}
function report(){setTitle('ส่งออก PPTX');return `<div class="card report-callout"><h2>รายงานฉบับมืออาชีพ (เนื้อหาในสไลด์เป็นภาษาอังกฤษ)</h2><p>สร้างสไลด์ PowerPoint พร้อมบทสรุปผู้บริหาร เปรียบเทียบ R1/R2/R3 ตารางสถานะ 21 สถานี ความครบของรูปเสา และหลักฐานการทดสอบ</p><button id="exportPptx">ส่งออกรายงาน PPTX</button></div><div class="section-head"><div><h2>เนื้อหารายงาน</h2></div></div><div class="grid kpis"><div class="card"><div class="metric-label">01</div><h3>บทสรุปผู้บริหาร</h3><p class="small">ตัวชี้วัดรอบและการเปลี่ยนแปลงสำคัญ</p></div><div class="card"><div class="metric-label">02</div><h3>ก่อน / หลัง</h3><p class="small">เปรียบเทียบอัตราผ่าน R1, R2, R3</p></div><div class="card"><div class="metric-label">03</div><h3>หลักฐานสถานี</h3><p class="small">ตารางสถานี รายการยกเว้น และสถานะหลักฐาน</p></div><div class="card"><div class="metric-label">04</div><h3>หลักฐานไซต์</h3><p class="small">ความครบรูปเสา 26 ไซต์ Site.kml</p></div></div>`;}
function render(){refreshRoundSelect();if(selectedStation!==null)app.innerHTML=stationDetail(selectedStation);else if(selectedSite!==null)app.innerHTML=sites();else app.innerHTML=({dashboard,stations,sites,compare,report}[activeView]||dashboard)();hydrateImages();bindDynamic();}
async function hydrateImages(){for(const img of document.querySelectorAll('[data-media]')){try{const x=await getMedia(img.dataset.media);if(x)img.src=URL.createObjectURL(x.blob);}catch(e){console.warn(e)}}}
async function deleteRemoteEvidence(evidence){if(!evidence?.remoteId)return;const {error:rowError}=await teamDb.from('evidence').delete().eq('id', evidence.remoteId);if(rowError)throw rowError;const {error:storageError}=await teamDb.storage.from('station-evidence').remove([evidence.path]);if(storageError)throw storageError;}
async function clearPhoto(mediaId){const slot=parseMediaSlot(mediaId);if(!slot)return;let record,old='';if(slot.kind==='station'){record=stationRecord(slot.station);old=record.photos[slot.slot];}else if(slot.kind==='tower'){record=towerRecord(slot.site);old=record.photos[slot.slot];}else if(slot.kind==='ookla'){record=stationRecord(slot.station);old=record.ookla[slot.rat]?.[slot.slot];}if(!old)return;try{if(typeof old==='object')await deleteRemoteEvidence(old);else await deleteMedia(old);}catch(error){console.error(error);notify(`ลบรูปจากทีมไม่สำเร็จ: ${error.message}`,'error');return;}if(slot.kind==='station'||slot.kind==='tower')record.photos[slot.slot]=undefined;else record.ookla[slot.rat][slot.slot]=undefined;save();render();notify('ลบรูปแล้ว','success');}
function bindDynamic(){document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.view)));document.querySelectorAll('[data-station]').forEach(b=>b.addEventListener('click',()=>{selectedStation=Number(b.dataset.station);render();}));document.querySelectorAll('[data-map-zoom]').forEach(b=>b.addEventListener('click',()=>{const map=document.querySelector('#stationMap');let scale=Number(map?.dataset.scale||1);scale=b.dataset.mapZoom==='in'?Math.min(2.4,scale+.25):b.dataset.mapZoom==='out'?Math.max(1,scale-.25):1;if(map){map.dataset.scale=scale;map.style.transform=`scale(${scale})`;map.style.marginBottom=`${(scale-1)*map.offsetHeight}px`;}}));document.querySelectorAll('[data-result]').forEach(b=>b.addEventListener('click',()=>{const r=stationRecord(Number(b.dataset.result));r.results[b.dataset.rat]??={};r.results[b.dataset.rat][b.dataset.test]=b.dataset.value;save();b.closest('.result-options').querySelectorAll('.choice').forEach(x=>x.className=`choice ${x===b?'selected '+(x.dataset.value==='Pass'?'pass':x.dataset.value==='No Pass'?'fail':'na'):''}`);}));document.querySelectorAll('[data-upload]').forEach(el=>el.addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;const id=await putMedia(file);const [kind,a,b,c]=e.target.id.split('-');let r,previous;if(kind==='station'){r=stationRecord(Number(a));previous=r.photos[Number(c)];}else if(kind==='tower'){r=towerRecord(Number(a));previous=r.photos[Number(c)];}else if(kind==='ookla'){r=stationRecord(Number(a));r.ookla[b]??=[];previous=r.ookla[b][Number(c)];}try{if(typeof previous==='object')await deleteRemoteEvidence(previous);}catch(error){console.error(error);notify(`แทนรูปจากทีมไม่สำเร็จ: ${error.message}`,'error');return;}if(kind==='station'||kind==='tower')r.photos[Number(c)]=id;else r.ookla[b][Number(c)]=id;save();render();}));document.querySelectorAll('[data-clear-photo]').forEach(b=>b.addEventListener('click',()=>clearPhoto(b.dataset.clearPhoto)));document.querySelector('[data-save-station]')?.addEventListener('click',()=>saveStationFromForm(selectedStation));document.querySelector('#applyCompare')?.addEventListener('click',()=>{const a=document.querySelector('#compareA').value,b=document.querySelector('#compareB').value;app.querySelector('table').outerHTML=compareTable(a,b);});document.querySelector('#exportPptx')?.addEventListener('click',exportPptx);}

function addText(slide,text,x,y,w,h,size=18,color='172B3A',bold=false){slide.addText(text,{x,y,w,h,fontFace:'Tahoma',fontSize:size,color,bold,margin:0,breakLine:false,fit:'shrink'});}
function exportPptx(){if(!window.PptxGenJS){alert('ไม่พบไลบรารี PPTX กรุณาเชื่อมต่ออินเทอร์เน็ตครั้งแรกแล้วลองใหม่');return;}const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Station Test PWA';pptx.subject='ผลทดสอบสถานี Tomorrowland Thailand';pptx.title='รายงานเปรียบเทียบผลทดสอบสถานี';pptx.company='Tomorrowland Thailand';const blue='102A43',teal='007C91',lime='8BC34A';let s=pptx.addSlide();s.background={color:blue};addText(s,'รายงานผลทดสอบสถานี',0.7,0.9,10.8,0.6,32,'FFFFFF',true);addText(s,'Tomorrowland Thailand 2026',0.7,1.6,10.5,0.35,20,'B8E986',true);addText(s,`เปรียบเทียบรอบ: ${state.rounds.map(x=>x.name).join(' / ')}`,0.7,2.15,10.5,0.3,16,'D5E3E9');addText(s,'เก็บข้อมูลหน้างาน · 21 สถานี · 26 ไซต์รูปเสา',0.7,6.7,10.5,0.25,13,'D5E3E9');s=pptx.addSlide();addText(s,'บทสรุปผู้บริหาร',0.55,0.4,6.5,0.4,25,blue,true);const stats=resultStats();[['สถานี',`${stats.stations} / 21`],['อัตราผ่าน',stats.total?`${Math.round(stats.pass/(stats.pass+stats.fail||1)*100)}%`:'ยังไม่ทดสอบ'],['ไม่ผ่าน',String(stats.fail)],['รูปเสา',`${Object.values(state.towers).filter(x=>x.photos?.length).length} / 26`]].forEach(([l,v],i)=>{const x=.65+i*3; s.addShape(pptx.ShapeType.roundRect,{x,y:1.2,w:2.55,h:1.35,rectRadius:.08,fill:{color:'EAF2F5'},line:{color:'D4E1E6'}});addText(s,v,x+.18,1.45,2.2,.4,27,teal,true);addText(s,l,x+.18,2.05,2.2,.2,12,'45606D',true);});addText(s,'นิยามสถานะ',.7,3.2,3,.3,18,blue,true);addText(s,'Pass = ทดสอบผ่าน\nNo Pass = ทดสอบไม่ผ่าน\nN/A = ไม่รองรับหรือทดสอบไม่ได้ (ไม่นับในอัตราผ่าน)',.7,3.7,6.5,1.1,16,'405866');s=pptx.addSlide();addText(s,'เปรียบเทียบรอบทดสอบ',.55,.4,7,.4,25,blue,true);const comparison=state.rounds.map(r=>{const x=resultStats(r.id);return [r.name,r.date,`${x.pass}`,`${x.fail}`,x.total?`${Math.round(x.pass/(x.pass+x.fail||1)*100)}%`:'—'];});s.addTable([['รอบ','วันที่','ผ่าน','ไม่ผ่าน','อัตราผ่าน'],...comparison],{x:.65,y:1.2,w:7.6,border:{type:'solid',color:'CAD9DF',pt:1},fill:'FFFFFF',color:blue,fontFace:'Tahoma',fontSize:15,bold:false,rowH:.38,autoFit:false});addText(s,'การตีความ',8.65,1.25,2.8,.3,18,blue,true);addText(s,'ใช้ R1 เป็นรอบตั้งต้น แล้วเทียบ R2/R3 เพื่อดูจุดที่ดีขึ้น แย่ลง และที่ยังไม่ผ่าน แยกตามสถานี/RAT/บริการ',8.65,1.75,2.8,1.4,15,'405866');s=pptx.addSlide();addText(s,'สถานะผลทดสอบสถานี',.55,.4,7,.4,25,blue,true);const rows=STATIONS.map((name,i)=>{const r=state.records[key('station',i)];let p=0,f=0;Object.values(r?.results||{}).forEach(x=>Object.values(x).forEach(v=>{if(v==='Pass')p++;if(v==='No Pass')f++;}));return [String(i+1),name,r?.photos?.length?'มีรูปแล้ว':'ยังไม่มีรูป',String(p),String(f)];});s.addTable([['ลำดับ','สถานี','หลักฐานตำแหน่งจริง','ผ่าน','ไม่ผ่าน'],...rows],{x:.4,y:.95,w:11.5,border:{type:'solid',color:'D8E2E6',pt:.5},fontFace:'Tahoma',fontSize:9,color:blue,rowH:.23,fill:'FFFFFF'});s=pptx.addSlide();addText(s,'ทะเบียนรูปไซต์เสา',.55,.4,7,.4,25,blue,true);const towerRows=SITES.map(([id,lon,lat,nm],i)=>[id,nm||'',(lat!=null&&lon!=null)?`${lat.toFixed(6)}, ${lon.toFixed(6)}`:'รอพิกัด',state.towers[key('tower',i)]?.photos?.length?'มีแล้ว':'ยังไม่มี']);s.addTable([['ไซต์','ชื่อ','พิกัด','รูปเสา'],...towerRows],{x:.5,y:1,w:9,border:{type:'solid',color:'D8E2E6',pt:.5},fontFace:'Tahoma',fontSize:10,color:blue,rowH:.22,fill:'FFFFFF'});addText(s,'แหล่งข้อมูล',9.85,1.05,1.9,.25,16,blue,true);addText(s,'ไซต์ติดตั้ง 26 จุด (งานถ่ายรูปเสา) จดทะเบียนแยกจากจุด Stationary 21 จุด',9.85,1.5,1.9,1.1,13,'405866');pptx.writeFile({fileName:`Tomorrowland_Station_Test_${round().name}.pptx`});}

async function blobData(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});}
async function localImage(id){const x=id&&await getMedia(id);return x?blobData(x.blob):null;}
async function assetImage(path){const res=await fetch(path);return blobData(await res.blob());}
async function exportPptx(){const btn=document.querySelector('#exportPptx');const {data:{session}}=await teamDb.auth.getSession();if(!session){alert('กรุณาเข้าสู่ระบบทีมก่อนสร้างรายงานกลาง');return;}if(btn){btn.disabled=true;btn.textContent='Generating shared report…';}try{const response=await fetch(`${TEAM_URL}/functions/v1/generate-pptx-report?round=${encodeURIComponent(round().name)}`,{headers:{Authorization:`Bearer ${session.access_token}`}});if(!response.ok)throw new Error(await response.text()||`HTTP ${response.status}`);const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`Tomorrowland_Station_Test_${round().name}.pptx`;a.click();URL.revokeObjectURL(url);}catch(e){console.error(e);alert(`Report export failed: ${e.message}`);}finally{if(btn){btn.disabled=false;btn.textContent='ส่งออกรายงาน PPTX';}}}
document.querySelector('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)go(b.dataset.view);});
document.querySelector('#roundSelect').addEventListener('change',e=>{state.activeRound=e.target.value;save();render();});
document.querySelector('#settingsBtn').addEventListener('click',()=>document.querySelector('#settingsDialog').showModal());
document.querySelector('#newRoundBtn').addEventListener('click',()=>{document.querySelector('#roundName').value=`R${state.rounds.length+1}`;document.querySelector('#roundDate').value=new Date().toISOString().slice(0,10);document.querySelector('#roundDialog').showModal();});
document.querySelector('#saveRoundBtn').addEventListener('click',e=>{e.preventDefault();const name=document.querySelector('#roundName').value.trim(),date=document.querySelector('#roundDate').value;if(!name||!date)return;const id=`${name.toLowerCase().replace(/\W/g,'')}-${Date.now()}`;state.rounds.push({id,name,date,notes:document.querySelector('#roundNotes').value.trim()});state.activeRound=id;save();document.querySelector('#roundDialog').close();render();});
async function postGoogle(action,payload){if(!state.settings.scriptUrl||!state.settings.sheetId)throw new Error('กรุณาตั้งค่า Apps Script URL และ Google Sheet ID ก่อน');await fetch(state.settings.scriptUrl,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action,payload:{...payload,sheetId:state.settings.sheetId,driveFolderId:state.settings.driveFolderId}})});}
async function uploadMedia(mediaId,meta){if(state.uploaded[mediaId])return;const media=await getMedia(mediaId);if(!media)return;const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(media.blob);});await postGoogle('uploadPhoto',{...meta,mediaId,name:media.name,mimeType:media.type,base64:data});state.uploaded[mediaId]=new Date().toISOString();save();}
async function syncGoogle(){try{const btn=document.querySelector('#syncBtn');btn.disabled=true;btn.textContent='กำลังซิงก์…';const r=round();const stationRows=Object.entries(state.records).filter(([k])=>k.startsWith(`${state.activeRound}:station:`));for(const [,record] of stationRows){const stationName=STATIONS[record.station];await postGoogle('upsertStation',{round:r,stationNo:record.station+1,stationName,results:record.results,photoCount:record.photos.filter(Boolean).length,ooklaCount:Object.values(record.ookla).flat().filter(Boolean).length});for(const id of record.photos.filter(Boolean))await uploadMedia(id,{round:r.name,entityType:'Station',entityName:stationName,category:'Real location photo'});for(const [rat,ids] of Object.entries(record.ookla))for(const [n,id] of ids.entries())if(id)await uploadMedia(id,{round:r.name,entityType:'Station',entityName:stationName,category:`Ookla ${rat} sample ${n+1}`});}const towerRows=Object.entries(state.towers).filter(([k])=>k.startsWith(`${state.activeRound}:tower:`));for(const [,record] of towerRows){const [siteName,lon,lat,siteNameEng]=SITES[record.site];await postGoogle('upsertTower',{round:r,siteName,siteNameEng,latitude:lat,longitude:lon,photoCount:record.photos.filter(Boolean).length});for(const id of record.photos.filter(Boolean))await uploadMedia(id,{round:r.name,entityType:'Tower Site',entityName:siteName,category:'Tower photo'});}btn.textContent='ส่งซิงก์แล้ว';setTimeout(()=>{btn.textContent='ซิงก์ Google';btn.disabled=false;},1600);}catch(e){alert(e.message);const btn=document.querySelector('#syncBtn');btn.textContent='ซิงก์ Google';btn.disabled=false;}}
async function loadTeamRound(){
  if(!teamDb)return;
  const {data: rounds,error:roundError}=await teamDb.from('rounds').select('id,code,test_date,notes').order('test_date');
  if(roundError)throw roundError;
  state.rounds=rounds.map(r=>({id:r.id,name:r.code,date:r.test_date,notes:r.notes||''}));
  if(!state.rounds.some(r=>r.id===state.activeRound))state.activeRound=state.rounds[0]?.id||state.activeRound;
  const {data: rows,error:recordError}=await teamDb.from('station_round_status').select('*').eq('round_id',state.activeRound);
  if(recordError)throw recordError;
  const recordIds=rows.map(row=>row.id);
  const {data:evidenceRows,error:evidenceError}=recordIds.length?await teamDb.from('evidence').select('id,station_record_id,category,rat,sample_no,storage_path,original_filename,captured_at').in('station_record_id',recordIds):{data:[],error:null};
  if(evidenceError)throw evidenceError;
  const evidenceByRecord={};
  for(const evidence of evidenceRows){
    const {data:signed,error:signedError}=await teamDb.storage.from('station-evidence').createSignedUrl(evidence.storage_path,3600);
    if(signedError)console.warn('Unable to sign evidence',signedError);
    (evidenceByRecord[evidence.station_record_id]??=[]).push({...evidence,url:signed?.signedUrl||''});
  }
  rows.forEach(row=>{
    const evidence=evidenceByRecord[row.id]||[];
    const location=evidence.find(item=>item.category==='location');
    const ookla={'5G':[],'4G':[],'3G':[]};
    evidence.filter(item=>item.category==='ookla'&&item.rat).forEach(item=>{ookla[item.rat]??=[];ookla[item.rat][Math.max(0,(item.sample_no||1)-1)]=item;});
    const local={station:row.station_no-1,cloudId:row.id,revision:row.revision,results:row.test_results||{},photos:location?[location]:[],ookla,updatedAt:row.updated_at};
    state.records[`${state.activeRound}:station:${row.station_no-1}`]=local;
  });
  save();render();
}
async function uploadEvidence(mediaId,recordId,category,rat=null,sampleNo=null){
  if(!mediaId||mediaId==='cloud')return;
  const media=await getMedia(mediaId);if(!media)return;
  const ext=(media.name||'photo.jpg').split('.').pop()||'jpg';
  const path=`${state.activeRound}/station-${recordId}/${category}${rat?'-'+rat:''}${sampleNo?'-'+sampleNo:''}-${mediaId}.${ext}`;
  const {error:uploadError}=await teamDb.storage.from('station-evidence').upload(path,media.blob,{contentType:media.type||'image/jpeg',upsert:true});
  if(uploadError)throw uploadError;
  const {error:rowError}=await teamDb.from('evidence').upsert({station_record_id:recordId,category,rat,sample_no:sampleNo,storage_path:path,original_filename:media.name,captured_at:media.createdAt||new Date().toISOString()},{onConflict:'storage_path'});
  if(rowError)throw rowError;
}
async function syncStationToTeam(index){
  if(!state.teamSignedIn){await loginAndSyncTeam();return;}
  const record=stationRecord(index);if(!record.cloudId){await loadTeamRound();}
  const fresh=stationRecord(index);if(!fresh.cloudId)throw new Error('ไม่พบข้อมูลสถานีในรอบทีม');
  const {error}=await teamDb.from('station_records').update({test_results:fresh.results||{}}).eq('id',fresh.cloudId).eq('revision',fresh.revision||1);
  if(error)throw error;
  for(const id of fresh.photos||[])await uploadEvidence(id,fresh.cloudId,'location');
  for(const rat of RATS)for(const [n,id] of (fresh.ookla[rat]||[]).entries())await uploadEvidence(id,fresh.cloudId,'ookla',rat,n+1);
  await loadTeamRound();
}
async function loginAndSyncTeam(){
  if(!teamDb){notify('ไม่สามารถเชื่อมต่อระบบทีมได้','error');return;}
  const {data:{session}}=await teamDb.auth.getSession();
  if(!session){
    document.querySelector('#settingsDialog').showModal();
    return;
  }
  state.teamSignedIn=true;save();
  const button=document.querySelector('#syncBtn');button.disabled=true;button.textContent='กำลังโหลดทีม…';
  try{await loadTeamRound();notify('อัปเดตข้อมูลทีมแล้ว','success');}catch(error){console.error(error);notify(`โหลดข้อมูลทีมไม่สำเร็จ: ${error.message}`,'error');}finally{button.disabled=false;refreshSync();}
}
document.querySelector('#syncBtn').addEventListener('click',loginAndSyncTeam);
document.querySelector('#teamLoginForm').addEventListener('submit',async event=>{event.preventDefault();const email=document.querySelector('#teamEmail').value.trim();const message=document.querySelector('#teamLoginMessage');const button=document.querySelector('#sendTeamLoginBtn');if(!email)return;button.disabled=true;message.textContent='กำลังส่งลิงก์เข้าสู่ระบบ…';const {error}=await teamDb.auth.signInWithOtp({email,options:{emailRedirectTo:location.href}});button.disabled=false;if(error){message.textContent=`ส่งลิงก์ไม่สำเร็จ: ${error.message}`;return;}message.textContent='ส่งลิงก์แล้ว เปิดอีเมล กดลิงก์ แล้วกลับมาที่แอปนี้';});
async function saveStationFromForm(index){
  if(index===null||index===undefined)return;
  save();
  if(!state.teamSignedIn){notify('บันทึกฉบับร่างในเครื่องแล้ว เข้าสู่ระบบทีมเพื่อส่งข้อมูลส่วนกลาง','info');document.querySelector('#settingsDialog').showModal();return;}
  const button=document.querySelector('[data-save-station]');if(button){button.disabled=true;button.textContent='กำลังบันทึกเข้าทีม…';}
  try{await syncStationToTeam(index);notify('บันทึกผลและรูปเข้าทีมแล้ว','success');}
  catch(error){console.error(error);notify(`บันทึกทีมไม่สำเร็จ: ${error.message}`,'error');}
  finally{if(button){button.disabled=false;button.textContent='บันทึกเข้าทีม';}}
}
if('serviceWorker' in navigator){
  let updateReloaded=false;
  navigator.serviceWorker.register('./sw.js').then(registration=>{
    registration.update();
    setInterval(()=>registration.update(),60*60*1000);
  });
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!updateReloaded){updateReloaded=true;window.location.reload();}
  });
}
refreshSync();render();
teamDb?.auth.getSession().then(({data:{session}})=>{if(session){state.teamSignedIn=true;loadTeamRound().catch(console.error);}});
