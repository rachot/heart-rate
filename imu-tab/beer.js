// Beer tab: counts sips. Goes inside imu.js, so it shares its connection, beeps and questions.
// Test mode forgets its count; real use is written to this phone after every sip.
const S=new SipTracker(),BK={cal:'beer:cal',now:'beer:now',log:'beer:log'};
const bGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},bPut=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch{note('บันทึกลงเครื่องไม่ได้ พื้นที่อาจเต็ม');return false}};
let bCal=false,bT=0,bTest=[],bKey='',bSaved=null,bLog=bGet(BK.log),B=bGet(BK.now); // B: {start, sips:[[time,seconds,glass]], glass}
if(!Array.isArray(bLog))bLog=[];if(!B||!Number.isFinite(B.start)||!Array.isArray(B.sips)||!(B.glass>=1))B=null;
function bLoad(){bSaved=bGet(BK.cal+own());if(!vec(bSaved?.rest,3)||!vec(bSaved?.drink,3))bSaved=null;bTest=[];bKey='';if(bSaved)S.load(bSaved);else S.reset()}
bLoad();
const inGlass=()=>B.sips.filter(s=>s[2]===B.glass).length,bAwake=()=>bCal||!!B;
function sipFeed(t,q,gyro){if(!bCal&&(!bSaved||N||!B&&$('beer').hidden))return;if(t-bT>1000)S.gap();bT=t;const e=S.update(t,q,gyro);
 if(e==='arm'){S.waitUntil=t+3000;beep(660)}
 else if(e==='press'){beep(880,2);bCal=false;bSaved={...S.save(),at:Date.now()};bPut(BK.cal+own(),bSaved);if(!B)relax()}
 else if(e==='sip'){if(B){B.sips.push([Date.now(),+S.last.toFixed(1),B.glass]);bPut(BK.now,B)}else{bTest.push(S.last);beep(990)}}}
function bStop(){if(!bCal)return;bCal=false;if(bSaved)S.load(bSaved);else S.reset();if(!B)relax();dirty=true}
$('br-conn').onclick=()=>$('im-conn').click();
$('br-cal').onclick=()=>{if(bCal)return bStop();if(!on)return note('เชื่อมต่อบอร์ด IMU ก่อน แล้วค่อยคาลิเบรต');const go=()=>{if(!on)return;note('');bCal=true;bT=performance.now();S.reset();S.waitUntil=bT+8000;sound();awake();dirty=true};bSaved?askFirst('คาลิเบรตใหม่แทนค่าที่บันทึกไว้ใช่ไหม','คาลิเบรตใหม่',go):go()};
$('br-main').onclick=()=>{if(!bSaved)return $('br-cal').click();
 if(!B&&N)return note('กำลังบันทึกการวิ่งอยู่ จบการวิ่งในแท็บวิ่งก่อน');note('');if(!B)return askFirst('เริ่มใช้จริง และบันทึกทุกจิบใช่ไหม','เริ่มใช้จริง',()=>{B={start:Date.now(),sips:[],glass:1};bPut(BK.now,B);bTest=[];awake();dirty=true});
 askFirst(`หมดแก้วที่ ${B.glass} แล้วเริ่มแก้วใหม่ใช่ไหม`,'แก้วใหม่',()=>{B.glass++;bPut(BK.now,B);dirty=true})};
$('br-undo').onclick=()=>askFirst('ลบจิบล่าสุดใช่ไหม','ลบ',()=>{if(B){const s=B.sips.pop();if(s)B.glass=Math.max(B.glass,s[2]);bPut(BK.now,B)}else bTest.pop();dirty=true});
$('br-end').onclick=()=>askFirst('จบการดื่มและบันทึกใช่ไหม','จบและบันทึก',()=>{if(!B)return;const glasses=B.glass-(inGlass()?0:1);
 if(B.sips.length||glasses){const log=[{start:B.start,end:Date.now(),sips:B.sips.length,glasses},...bLog].slice(0,100);if(!bPut(BK.log,log))return;bLog=log}
 B=null;bPut(BK.now,null);relax();dirty=true});
$('br-wipe').onclick=()=>askFirst(`ลบประวัติทั้ง ${bLog.length} ครั้งใช่ไหม`,'ลบประวัติ',()=>{bLog=[];bPut(BK.log,null);dirty=true});
setInterval(()=>{if(!$('beer').hidden)dirty=true},5000);
const mins=ms=>{const m=Math.floor(ms/60000);return m<1?'ไม่ถึง 1 นาที':m<60?m+' นาที':Math.floor(m/60)+' ชม. '+m%60+' นาที'},clock=t=>new Date(t).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});
// p: 0 = glass on the table, 1 = at the mouth. Elbow found from the two equal arm parts.
function drinker(p){const k=Math.max(0,Math.min(1.25,p)),h=[138-37*k,97-40*k],s=[78,76],dx=h[0]-s[0],dy=h[1]-s[1],d=Math.hypot(dx,dy),n=Math.sqrt(Math.max(0,34*34-d*d/4)),e=[(s[0]+h[0])/2-dy/d*n,(s[1]+h[1])/2+dx/d*n],l=(a,w)=>`<path class="k" stroke-width="${w}" d="M${a.map(v=>v.map(z=>z.toFixed(1)).join(' ')).join('L')}"/>`;
 return`<path class="g" stroke-width="4" d="M10 162H210M112 112H196M154 112V162M56 124H96M76 124V162"/>${l([[76,120],[78,76]],15)}${l([[76,120],[112,124],[116,157],[128,159]],10)}<circle class="h" cx="82" cy="46" r="15"/><g transform="translate(${h[0].toFixed(1)} ${h[1].toFixed(1)}) rotate(${(-62*k).toFixed(0)})"><path d="M0-13H18V13H0Z" fill="#f0a500"/><path d="M-1-18H19V-11H-1Z" fill="#fff" stroke="#a9a9a9"/><path d="M0-13V13H18V-13" fill="none" stroke="#808080" stroke-width="2"/></g><g class="w">${l([s,e,h],8)}</g>`}
function beer(){const s=bCal?S.step:bSaved?'run':'',w=Math.ceil((S.waitUntil-bT)/1000),live=s==='run'&&on,set=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t},show=(i,v)=>$(i).toggleAttribute('hidden',!v);let a,b;
 if(!s){a='ติดเซ็นเซอร์ที่ปลายแขน ใกล้ข้อมือ';b='ใช้แขนข้างที่ถือแก้ว รัดให้แน่น ใช้แก้วเปล่าตอนคาลิเบรต แล้วกดเริ่ม'}
 else if(s==='arm'){a='1. จับแก้ว วางบนโต๊ะ';b=w>0?`เริ่มวัดใน ${w} วินาที`:'อยู่นิ่งๆ จนได้ยินเสียงติ๊ด'}
 else if(s==='press'){a='2. ยกแก้วแตะปาก เหมือนกำลังจิบ';b=w>0?`เริ่มวัดใน ${w} วินาที`:S.problem?'แขนยังเอียงไม่ต่างจากตอนวางแก้ว ยกขึ้นแตะปากแล้วค้างไว้':'ค้างไว้นิ่งๆ จนได้ยินเสียงติ๊ดสองครั้ง'}
 else if(!on){a=B?'ใช้จริงอยู่ แต่ยังไม่ได้ต่อบอร์ด':'มีค่าคาลิเบรตแล้ว';b=B?'ช่วงที่ไม่ได้ต่อจะไม่ถูกนับ':'ต่อบอร์ดแล้วเริ่มได้เลย ถ้าติดเซ็นเซอร์ตำแหน่งเดิม หันด้านเดิม'}
 else{a=S.sip?'กำลังดื่ม':B?'ใช้จริง: กำลังนับ':'ทดลอง: ลองยกแก้วดื่ม';b=B?'บันทึกทุกจิบ เปิดหน้าจอค้างไว้':'ยังไม่บันทึก ถ้าภาพไม่ขยับตามแขน ให้คาลิเบรตใหม่'}
 set('br-title',a);set('br-text',b);show('br-bar',bCal&&w<=0);$('br-bar').firstChild.style.width=S.hold*100+'%';
 const p=live?S.progress:s==='press'?1:0,key=p.toFixed(2);if(key!==bKey){bKey=key;$('br-pose').innerHTML=drinker(p)}
 const L=B?['แก้วที่','จิบแก้วนี้','จิบทั้งหมด']:['จิบ','ยกแขน','จิบล่าสุดนาน'],V=B?[B.glass,inGlass(),B.sips.length]:[bTest.length,live?Math.round(Math.max(0,S.progress)*100)+'%':'--',bTest.length?bTest[bTest.length-1].toFixed(1)+' วิ':'--'];
 L.forEach((t,i)=>{set('br-l'+i,t);set('br-v'+i,''+V[i])});show('br-tiles',s==='run');show('br-time',B);
 if(B){const l=B.sips[B.sips.length-1];set('br-time',`เริ่ม ${clock(B.start)} · ผ่านไป ${mins(Date.now()-B.start)}`+(l?` · จิบล่าสุด ${mins(Date.now()-l[0])}ที่แล้ว`:''))}
 show('br-main',!bCal);set('br-main',!bSaved?'เริ่มคาลิเบรต':B?'หมดแก้ว เริ่มแก้วใหม่':'เริ่มใช้จริง');
 show('br-cal',bCal||bSaved);set('br-cal',bCal?'ยกเลิก':'คาลิเบรตใหม่');show('br-undo',!bCal&&(B?B.sips.length:bTest.length));show('br-end',B&&!bCal);
 show('br-hist',bLog.length);const h=bLog.slice(0,20).map(r=>`<tr><td>${new Date(r.start).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td>${+r.glasses}</td><td>${+r.sips}</td><td>${mins(r.end-r.start)}</td></tr>`).join('');if($('br-rows').dataset.h!==h){$('br-rows').dataset.h=h;$('br-rows').innerHTML=h}}
