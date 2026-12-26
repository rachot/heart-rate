
;(()=>{ // IMU tab: uNR boards over BLE. uNR-Left also passes on uNR-Right. Packet format: src/ble_imu.h
const $=i=>document.getElementById(i),SVC='95b2d622-a5ab-4c68-b4dc-0043c8845ce7',CHR='95b2d623-a5ab-4c68-b4dc-0043c8845ce7',CHR2='95b2d624-a5ab-4c68-b4dc-0043c8845ce7',SPAN=10000,D=180/Math.PI;
let dev=null,on=false,want=false,tries=0,rt=0,last=0,busy=false,rows=[],yaw0=0,az=-.6,el=.45,dirty=true;
/*PRESS*/
const state=t=>{$('im-state').textContent=$('br-state').textContent=$('rn-state').textContent=t},note=t=>{for(const i of['im-note','br-note','rn-note']){$(i).hidden=!t;$(i).textContent=t||''}};
// Two sensors: 'l' and 'r'. src: the one that the IMU and beer tabs use. A board that passes on a second sensor is the left one, whatever name the phone remembers; else the name tells, else right
const SIDE={l:'ซ้าย',r:'ขวา'},heard={l:-1e9,r:-1e9},fresh1=s=>performance.now()-heard[s]<1000,linkText=()=>'เชื่อมต่อแล้ว '+(dev?.name||'')+' · ซ้าย '+(fresh1('l')?'✓':'✗')+' · ขวา '+(fresh1('r')?'✓':'✗');
let src='r';try{if(localStorage.getItem('imu:src')==='l')src='l'}catch{}
const own=()=>src==='l'?':l':''; // each board has its own calibrations
const wrap=a=>((a+180)%360+360)%360-180;
// row: time, q wxyz, accel xyz, gyro xyz, roll, pitch, yaw
const fromL=ev=>onData(ev,'l'),fromR=ev=>onData(ev,'r');let since=0;
function onData(ev,side){const d=ev.target.value;if(d.byteLength<20)return;const v=i=>d.getInt16(i*2,true),q=[0,1,2,3].map(i=>v(i)/30000),[w,x,y,z]=q,now=performance.now(),g=[v(7)/50,v(8)/50,v(9)/50];
 heard[side]=now;runFeed(side,now,q,g);if(side!==src)return;
 rows.push([now,...q,v(4)/1000,v(5)/1000,v(6)/1000,v(7)/50,v(8)/50,v(9)/50,Math.atan2(2*(w*x+y*z),1-2*(x*x+y*y))*D,Math.asin(Math.max(-1,Math.min(1,2*(w*y-z*x))))*D,Math.atan2(2*(w*z+x*y),1-2*(y*y+z*z))*D]);
 feed(now,q,g);sipFeed(now,q,g);
 while(rows.length&&rows[0][0]<now-SPAN)rows.shift();last=now;dirty=true}
function ui(){for(const i of['im-conn','br-conn','rn-conn']){$(i).textContent=dev?'ยกเลิกการเชื่อมต่อ':'เชื่อมต่อบอร์ด IMU';$(i).className='btn'+(dev?' q':'')}dirty=true}
async function link(){const d=dev,g=await d.gatt.connect(),sv=await g.getPrimaryService(SVC),cs=[await sv.getCharacteristic(CHR)];try{cs.push(await sv.getCharacteristic(CHR2))}catch{} // only uNR-Left has the second one
 if(dev!==d){try{d.gatt.disconnect()}catch{}return} // cancelled meanwhile
 const own1=cs[1]||/left/i.test(d.name||'')?fromL:fromR,E='characteristicvaluechanged';
 for(const[i,c]of cs.entries()){c.removeEventListener(E,fromL);c.removeEventListener(E,fromR);c.addEventListener(E,i?fromR:own1);
  if(!i)await c.startNotifications();else try{await Promise.race([c.startNotifications(),new Promise(z=>setTimeout(z,4000))])}catch{}} // the left sensor must work even if this one does not
 if(dev!==d)return;since=performance.now();heard.l=heard.r=-1e9;on=want=true;tries=0;last=0;state('เชื่อมต่อแล้ว รอค่าแรก');ui()}
function retry(){clearTimeout(rt);if(!want||!dev)return;state('หลุดจากบอร์ด กำลังต่อใหม่…');rt=setTimeout(async()=>{if(!want||on)return;try{await link()}catch{tries++;retry()}},Math.min(15000,1000*2**tries))}
async function connect(){if(busy)return;
 if(!window.isSecureContext)return note('หน้านี้ต้องเปิดผ่าน https:// ถึงจะใช้บลูทูธได้');
 if(!navigator.bluetooth?.requestDevice)return note('เบราว์เซอร์นี้ต่อบลูทูธไม่ได้ เปิดหน้านี้ในแอป Bluefy (ฟรีใน App Store)');
 note('');busy=true;
 try{const d=await navigator.bluetooth.requestDevice({filters:[{services:[SVC]}]});
  if(!d._imu){d._imu=1;d.addEventListener('gattserverdisconnected',()=>{if(dev!==d)return;on=false;retry()})}
  dev=d;state('กำลังเชื่อมต่อ '+(d.name||'')+'…');ui();await link()}
 catch(e){if(!on){const d=dev;dev=null;want=false;try{d?.gatt?.disconnect()}catch{}state('ยังไม่ได้เชื่อมต่อบอร์ด');ui();note(e?.name==='NotFoundError'?'ไม่ได้เลือกบอร์ด เช็กว่าบอร์ดมีไฟ และไม่มีเครื่องอื่นต่ออยู่ แล้วลองใหม่':'ต่อไม่สำเร็จ ลองใหม่อีกครั้ง ('+(e?.name||'Error')+')')}}
 busy=false}
function disconnect(){stopCal();bStop();rStop();want=on=false;clearTimeout(rt);const d=dev;dev=null;try{d?.gatt?.disconnect()}catch{}rows=[];last=0;heard.l=heard.r=-1e9;dirty=true;state('ยกเลิกการเชื่อมต่อแล้ว');ui()}
$('im-conn').onclick=()=>!dev?connect():T.step==='run'&&cal?askFirst('ยกเลิกการเชื่อมต่อ และล้างผลที่นับไว้ใช่ไหม','ยกเลิกการเชื่อมต่อ',()=>{if(dev)disconnect()}):disconnect();

// Exercise calibration and tracking; the maths is in tools/press.js. GET, WAIT: ms to get ready for pose 1 and pose 2
let T=new PressTracker();const GET=()=>elbow()?5000:10000,WAIT=()=>elbow()?10000:3000;
function useSide(s){if(s===src)return;if(cal)stopCal();src=s;try{localStorage.setItem('imu:src',s)}catch{}rows=[];last=0;read();bLoad();dirty=true}
for(const i of['im-src','br-src'])$(i).onchange=()=>{const s=$(i).value;if(!cal||T.step!=='run')return useSide(s);$(i).value=src;askFirst('เปลี่ยนข้างเซ็นเซอร์ และล้างผลที่นับไว้ใช่ไหม','เปลี่ยนข้าง',()=>useSide(s))};
function sides(){for(const i of['im-src','br-src']){if(document.activeElement!==$(i)||$(i).value===src)$(i).value=src;$(i).disabled=bCal||!!B}}
let cal=false,tnow=0,gap=false,audio=null,lock=null;
const askFirst=(...detail)=>dispatchEvent(new CustomEvent('ask-first',{detail}));
const beep=(f,n=1)=>{if(audio?.state!=='running')return;for(let i=0;i<n;i++){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.2;o.frequency.value=f;g.gain.value=.2;o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.12)}};
const busyNow=()=>cal||bAwake()||rAwake();
async function awake(){if(!busyNow()||lock||document.hidden)return;try{const l=lock=await navigator.wakeLock.request('screen');l.addEventListener('release',()=>{if(lock===l)lock=null});if(!busyNow())l.release()}catch{lock=null}}
function relax(){if(!busyNow())lock?.release().catch(()=>{})}
function sound(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}}
// Saved calibration per exercise, on this phone only
const KEY='imu-cal:',vec=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);let saved=null,failed=false;
function read(){try{const s=JSON.parse(localStorage.getItem(KEY+ex+own()));saved=s&&vec(s.axis,3)&&vec(s.down,3)&&(elbow()||s.range>=12)?s:null}catch{saved=null}}
function store(){const s={...T.save(),at:Date.now()};try{localStorage.setItem(KEY+ex+own(),JSON.stringify(s));saved=s;failed=false}catch{failed=true}}
function startCal(quick){cal=true;gap=false;tnow=performance.now();if(quick)T.load(saved);else T.reset();T.waitUntil=tnow+(quick?10000:GET());sound();awake();dirty=true}
function stopCal(){cal=gap=false;T.reset();relax();dirty=true}
function feed(t,q,gyro){if(!cal)return;if(t-tnow>1000){T.gap();gap=T.step==='run'}tnow=t;const e=T.update(t,q,gyro);
 if(e==='arm'){T.waitUntil=t+WAIT();beep(660)}else if(e==='press'){beep(880,2);if(!T.saved)store()}else if(e==='rep')beep(T.reps[T.reps.length-1].deep?990:330)}
$('cp-cal').onclick=()=>{if(!on)return note('เชื่อมต่อบอร์ด IMU ก่อน แล้วค่อยคาลิเบรต');note('');if(!cal)startCal();else if(T.step!=='run')stopCal();else askFirst('คาลิเบรตใหม่ และล้างผลที่นับไว้ใช่ไหม','คาลิเบรตใหม่',()=>{if(on)startCal()})};
$('cp-quick').onclick=()=>{if(!on)return note('เชื่อมต่อบอร์ด IMU ก่อน แล้วค่อยเริ่ม');note('');if(!saved)return;if(cal&&T.reps.length)askFirst('ตั้งท่าใหม่ และล้างผลที่นับไว้ใช่ไหม','ตั้งท่าใหม่',()=>{if(on&&saved)startCal(true)});else startCal(true)};
$('cp-clear').onclick=()=>{const go=()=>{T.clearSet();dirty=true};T.reps.length?askFirst(`ล้าง ${T.reps.length} ครั้งที่นับไว้ใช่ไหม`,'เริ่มเซ็ตใหม่',go):go()};
$('cp-target').onchange=e=>{T.target=+e.target.value;dirty=true};
// id: where the sensor goes, start pose, end pose. Poses match the pictures of the page.
const ARM='ต้นแขน ระหว่างไหล่กับศอก',FORE='ปลายแขน ใกล้ข้อมือ',THIGH='ต้นขา เหนือเข่า',SHIN='หน้าแข้ง ใกล้ข้อเท้า',CHEST='กลางอก ใช้สายรัดรอบอก';
const MOVES={
'chest-press':[ARM],'cable-chest-press':[ARM], // elbow angle: PressTracker
'lat-pulldown':[ARM,'จับบาร์ แขนเหยียดขึ้น','ดึงบาร์ลงถึงอกบน'],
'seated-row':[ARM,'จับมือจับ แขนเหยียดไปข้างหน้า','ดึงศอกไปข้างหลังจนสุด'],
'shoulder-press':[ARM,'มือจับอยู่ระดับไหล่','ดันขึ้นจนแขนเกือบเหยียด'],
'rear-delt-fly':[ARM,'มือจับอยู่ข้างหน้า แขนเกือบชิดกัน','กางแขนออกจนแนวเดียวกับไหล่'],
'biceps-curl':[FORE,'แขนเกือบเหยียด','งอศอกขึ้นจนสุด'],
'triceps-press':[FORE,'ศอกงอราวมุมฉาก','กดลงจนแขนเหยียด'],
'leg-press':[THIGH,'เข่างอ เท้าอยู่บนแผ่น','ดันจนขาเกือบเหยียด'],
'smith-rdl':[CHEST,'ยืนตรง ถือบาร์','พับสะโพกลงจนตึงหลังขา หลังตรง'],
'leg-curl':[SHIN,'ขาเกือบเหยียด','งอเข่าลงใต้เบาะจนสุด'],
'hip-abduction':[THIGH,'เข่าชิดกัน','กางเข่าออกจนสุดช่วงที่คุมได้'],
'calf-raise':['หลังเท้า บนรองเท้า','ผ่อนส้นเท้าจนตึงน่อง','เขย่งปลายเท้าจนสุด'],
'ab-crunch':[CHEST,'นั่งตรง จับมือจับ','ม้วนลำตัวลงจนสุด'],
'back-extension':[CHEST,'พับสะโพกลง หลังตรง','ยกตัวจนแนวเดียวกับขา'],
'split-squat':['ต้นขาหน้า เหนือเข่า','ยืนขึ้น เท้าหน้าหลัง','ย่อลงจนเข่าหลังเกือบแตะพื้น'],
'assisted-pullup':[ARM,'แขนเหยียด ตัวอยู่ล่างสุด','ดึงจนคางถึงระดับบาร์'],
'single-arm-row':[ARM,'แขนเหยียดไปข้างหน้า','ดึงศอกไปข้างหลังจนสุด'],
'pull-through':[CHEST,'พับสะโพก ก้นไปข้างหลัง','ยืนตรง บีบก้น'],
'pallof-press':[ARM,'มือชิดกลางอก','ดันมือออกจนแขนเหยียด']};
const SIDES=['split-squat','single-arm-row','pallof-press'];
let EX=[],FIG=null,ex='chest-press',shown='';const elbow=()=>!MOVES[ex][1];
function choose(id){if(cal)stopCal();ex=id;$('cp-ex').value=id;T=elbow()?new PressTracker():new PoseTracker();if(elbow())T.target=+$('cp-target').value;failed=false;read();dirty=true}
addEventListener('tab-shown',ev=>{const d=ev.detail;if(!d?.ex)return;
 if(!FIG){FIG=d.fig;EX=d.ex.filter(e=>MOVES[e.id]);const s=$('cp-ex');for(const k in d.days){const g=document.createElement('optgroup');g.label='วัน'+d.days[k].name;for(const e of EX)if(e.day===k)g.append(new Option(e.n,e.id));s.append(g)}}
 if(!cal)choose(MOVES[d.from]?d.from:ex)});
$('cp-ex').onchange=()=>{const id=$('cp-ex').value;if(!cal||T.step!=='run')return choose(id);$('cp-ex').value=ex;askFirst('เปลี่ยนท่า และล้างผลที่นับไว้ใช่ไหม','เปลี่ยนท่า',()=>choose(id))};
const MOVED='เซ็นเซอร์ไม่ได้อยู่แบบเดิม หรือท่าไม่เหมือนเดิม จัดใหม่แล้วค้างไว้ หรือกดยกเลิกแล้วคาลิเบรตใหม่';
function press(){const s=cal?T.step:'',w=Math.ceil((T.waitUntil-tnow)/1000),r=T.reps[T.reps.length-1],run=s==='run',m=MOVES[ex],E=elbow(),pct=v=>Math.round(v/.9)+'%';let a,b;
 if(!s){a='ติดเซ็นเซอร์ที่'+m[0];b='รัดให้แน่น '+(saved?'ตำแหน่งเดิม หันด้านเดิม':'หันด้านไหนก็ได้ แต่จำไว้ใช้ครั้งหน้า')+' ใช้น้ำหนักเบาหรือไม่ใส่น้ำหนักตอนคาลิเบรต แล้วกดเริ่ม'+(SIDES.includes(ex)?' สลับข้างแล้วต้องย้ายเซ็นเซอร์และคาลิเบรตใหม่':'')}
 else if(s==='arm'){a=(T.saved?'':'1. ')+(E?'ปล่อยแขนห้อยลงตรงๆ':'ท่าเริ่ม: '+m[1]);b=w>0?`เริ่มวัดใน ${w} วินาที`:T.problem?MOVED:T.saved?'อยู่นิ่งๆ จนได้ยินเสียงติ๊ดสองครั้ง':'อยู่นิ่งๆ จนได้ยินเสียงติ๊ด'}
 else if(s==='press'){a=(T.saved?'':'2. ')+(E?'เข้าท่า ดันออกจนแขนเกือบตรง':'ท่าสุด: '+m[2]);b=w>0?`เริ่มวัดใน ${w} วินาที`:T.problem==='Sensor moved'?MOVED:T.problem?(E?'แขนยังห้อยอยู่ ดันแขนออกไปข้างหน้าแล้วค้างไว้':'ยังอยู่ใกล้ท่าเริ่ม ขยับไปท่าสุดแล้วค้างไว้ ถ้าขยับแล้วยังไม่ผ่าน ให้เช็กตำแหน่งเซ็นเซอร์'):'ค้างไว้นิ่งๆ จนได้ยินเสียงติ๊ดสองครั้ง'}
 else{a='คาลิเบรตแล้ว เริ่มเล่นได้';b=gap?'สัญญาณขาดไปช่วงหนึ่ง ถ้าบอร์ดดับหรือถูกปิด ให้คาลิเบรตใหม่':!r?(E?'ลดลงแล้วดันขึ้น':'กลับไปท่าเริ่ม แล้วเริ่มนับครั้งแรก'):E?(r.deep?`ครั้งที่ ${r.n}: ลึกพอดี`:`ครั้งที่ ${r.n}: ตื้นไปนิด เป้าหมาย ${180-T.target}°`):r.deep?`ครั้งที่ ${r.n}: สุดระยะ`:`ครั้งที่ ${r.n}: ยังไม่สุด ได้ ${pct(r.depth)}`}
 const set=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t};set('cp-title',a);set('cp-text',b);$('cp-bar').hidden=!s||run||w>0;$('cp-bar').firstChild.style.width=T.hold*100+'%';
 set('cp-cal',!s?saved?'คาลิเบรตใหม่ทั้งสองท่า':'เริ่มคาลิเบรต':run?'คาลิเบรตใหม่ทั้งสองท่า':'ยกเลิก');$('cp-cal').className='btn'+(s||saved?' q':'');
 $('cp-quick').hidden=!saved||(!!s&&!run);$('cp-quick').className='btn'+(run?' q':'');set('cp-quick',run?'ตั้งท่าใหม่ ใช้ค่าที่บันทึกไว้':'เริ่มด้วยค่าที่บันทึกไว้ (ค้างท่าเดียว)');
 $('cp-saved').hidden=!failed&&(!saved||(!!s&&!run));if(failed)set('cp-saved','บันทึกค่าคาลิเบรตลงเครื่องไม่ได้ ครั้งหน้าต้องคาลิเบรตใหม่');else if(saved)set('cp-saved','✓ บันทึกค่าคาลิเบรตท่านี้แล้ว '+new Date(saved.at).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' ใช้ซ้ำได้ถ้าติดเซ็นเซอร์ตำแหน่งเดิม หันด้านเดิม');$('cp-run').hidden=!run;
 // picture: the pose to hold now; after calibration it follows the movement, with the end pose behind it
 const p=run?Math.max(0,Math.min(1,T.progress??0)):s==='press'?1:0,hide=!FIG||(E&&(run||s==='arm')),key=ex+s+Math.round(p*100);$('cp-pose').toggleAttribute('hidden',hide);
 if(!hide&&key!==shown){shown=key;$('cp-pose').innerHTML=FIG.draw(ex,p,run||!s?'b':'')}if(!run)return;
 set('cp-reps',''+T.reps.length);set('cp-elbow',T.theta===null?'--':E?Math.round(180-T.theta)+'°':pct(Math.max(0,T.theta)));set('cp-depth',!r?'--':E?Math.round(r.elbow)+'°':pct(r.depth));$('cp-tab').hidden=!r;
 set('cp-l1',E?'มุมศอก':'ระยะตอนนี้');set('cp-l2',E?'ลึกสุดล่าสุด':'สุดล่าสุด');set('cp-h1',E?'มุมศอก':'ไปได้');set('cp-h2',E?'ลง':'ไป');set('cp-h3',E?'ดัน':'กลับ');$('cp-tl').hidden=$('cp-fig').hidden=!E;$('cp-fig').style.display=E?'':'none';
 $('cp-rows').innerHTML=T.reps.slice(-6).reverse().map(r=>`<tr><td>${r.n}</td><td>${E?r.elbow.toFixed(0)+'°':pct(r.depth)}</td><td>${r.down.toFixed(1)} วิ</td><td>${r.pause.toFixed(1)} วิ</td><td>${r.up.toFixed(1)} วิ</td><td>${r.deep?'✓ ดี':E?'△ ตื้น':'△ ไม่สุด'}</td></tr>`).join('');
 if(E)drawFigure(...ctx($('cp-fig')),T,{body:C.soft,hot:C.s1,ink:C.ink,soft:C.soft},'สีฟ้า: แขนที่วัดจริง  สีเทา: ภาพจำลอง')}
/*BEER*/
/*RUN*/
document.addEventListener('visibilitychange',()=>{awake();if(!document.hidden&&want&&dev&&!on){tries=0;retry()}});

function ctx(c){const k=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*k)||c.height!==Math.round(h*k)){c.width=Math.round(w*k);c.height=Math.round(h*k)}
 const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);g.font='12px system-ui';return[g,w,h]}
let C={};const probe=document.createElement('i');probe.hidden=true;$('imu').append(probe);
function colors(){for(const n of['s1','s2','s3','pcb','chip','line','ink','soft']){probe.style.color=`var(--${n})`;C[n]=getComputedStyle(probe).color}}
function plot(c,i,min,t1){const[g,w,h]=ctx(c),L=40,R=w-4,T=7,B=h-7,val=(r,k)=>i===11&&k===2?wrap(r[13]-yaw0):r[i+k];let m=min;
 for(const r of rows)for(let k=0;k<3;k++)m=Math.max(m,Math.abs(val(r,k)));if(i!==11)m=[1.5,2,4,10,20,50,100,200,500,1000].find(v=>v>=m*.999)||m;
 const X=t=>R+(t-t1)/SPAN*(R-L),Y=v=>(T+B)/2-v/m*(B-T)/2;g.textAlign='right';g.textBaseline='middle';
 for(const f of[-1,0,1]){g.strokeStyle=C.line;g.lineWidth=1;g.beginPath();g.moveTo(L,Y(f*m));g.lineTo(R,Y(f*m));g.stroke();g.fillStyle=C.soft;g.fillText(+(f*m).toFixed(2),L-6,Y(f*m))}
 g.lineWidth=2;g.lineJoin='round';for(let k=0;k<3;k++){g.strokeStyle=C['s'+(k+1)];g.beginPath();let pv=null,pt=0;
  for(const r of rows){const v=val(r,k);pv===null||r[0]-pt>500||(i===11&&Math.abs(v-pv)>180)?g.moveTo(X(r[0]),Y(v)):g.lineTo(X(r[0]),Y(v));pv=v;pt=r[0]}g.stroke()}}
const rot=(q,v)=>{const[w,x,y,z]=q,[a,b,c]=v,tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return[a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]};
const FACES=[[[1,0,0],[[1,-1,0],[1,1,0],[1,1,1],[1,-1,1]]],[[-1,0,0],[[-1,-1,0],[-1,1,0],[-1,1,1],[-1,-1,1]]],[[0,1,0],[[-1,1,0],[1,1,0],[1,1,1],[-1,1,1]]],[[0,-1,0],[[-1,-1,0],[1,-1,0],[1,-1,1],[-1,-1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]]]];
function view(r){const[g,w,h]=ctx($('im-3d')),S=Math.min(w,h)*.28,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el),F=[ce*ca,ce*sa,se],Rt=[-sa,ca,0],U=[-se*ca,-se*sa,ce];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],P=v=>[w/2+S*dot(v,Rt),h/2-S*dot(v,U)],line=(a,b)=>{g.beginPath();g.moveTo(...P(a));g.lineTo(...P(b));g.stroke()};
 g.strokeStyle=C.line;g.lineWidth=1;for(let i=-2;i<=2;i++){line([i*.7,-1.4,-1],[i*.7,1.4,-1]);line([-1.4,i*.7,-1],[1.4,i*.7,-1])}if(!r)return;
 const c=Math.cos(-yaw0/D/2),s=Math.sin(-yaw0/D/2),[a,b,d,e]=r.slice(1,5),q=[c*a-s*e,c*b-s*d,c*d+s*b,c*e+s*a];
 const box=(x,y,z0,z1,col)=>{for(const[n,f]of FACES){const N=rot(q,n);if(dot(N,F)<=0)continue;g.beginPath();f.forEach((t,i)=>{const p=P(rot(q,[t[0]*x,t[1]*y,t[2]?z1:z0]));i?g.lineTo(...p):g.moveTo(...p)});g.closePath();g.fillStyle=col;g.fill();g.fillStyle=`rgba(0,0,0,${(.2*(1-N[2])).toFixed(3)})`;g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;g.stroke()}};
 const axes=[[1.35,0,0],[0,1.35,0],[0,0,1.1]].map((v,k)=>({v:rot(q,v),k})),o=P([0,0,0]),arrow=({v,k})=>{const p=P(v),l=Math.hypot(p[0]-o[0],p[1]-o[1])||1;g.strokeStyle=C['s'+(k+1)];g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(...o);g.lineTo(...p);g.stroke();
  g.fillStyle=C.ink;g.textAlign='center';g.textBaseline='middle';g.font='600 14px system-ui';g.fillText('XYZ'[k],p[0]+(p[0]-o[0])/l*13,p[1]+(p[1]-o[1])/l*13)};
 const top=dot(rot(q,[0,0,1]),F)>0,chip=()=>box(.28,.28,.06,.18,C.chip);axes.filter(x=>dot(x.v,F)<0).forEach(arrow);if(!top)chip();box(1,.7,-.06,.06,C.pcb);if(top)chip();axes.filter(x=>dot(x.v,F)>=0).forEach(arrow)}
const deg=v=>(Math.abs(v)<.05?0:v).toFixed(1)+'°';
function legend(id,r,i,n){$(id).innerHTML=['X','Y','Z'].map((a,k)=>`<span><i class="key" style="background:var(--s${k+1})"></i>${a} <b>${r?r[i+k].toFixed(n):'--'}</b></span>`).join('')}
(function draw(){requestAnimationFrame(draw);if(!dirty)return;sides();if(!$('beer').hidden){dirty=false;return beer()}if(!$('run').hidden){dirty=false;return running()}if($('imu').hidden)return;dirty=false;colors();press();const r=rows[rows.length-1],t1=r?r[0]:0;view(r);
 $('im-r').textContent=r?deg(r[11]):'--';$('im-p').textContent=r?deg(r[12]):'--';$('im-y').textContent=r?deg(wrap(r[13]-yaw0)):'--';
 legend('im-l1',r,5,2);legend('im-l2',r,8,1);plot($('im-c0'),11,180,t1);plot($('im-c1'),5,1.5,t1);plot($('im-c2'),8,10,t1)})();
// The chosen side is silent but the other one is not: say so where the choice is made
function hint(){const o=src==='l'?'r':'l',m=on&&!fresh1(src)&&fresh1(o);for(const i of['im-hint','br-hint']){$(i).hidden=!m;if(m)$(i).textContent=`เซ็นเซอร์${SIDE[src]}ไม่มีสัญญาณ แต่${SIDE[o]}มี เปิดบอร์ด${SIDE[src]} หรือเลือก${SIDE[o]}ด้านบน`}}
setInterval(()=>{hint();if(on&&heard.l<0&&heard.r<0&&performance.now()-since>4000)state('ต่อ '+(dev?.name||'บอร์ด')+' แล้ว แต่ไม่มีค่าเข้ามา กดยกเลิกการเชื่อมต่อ ปิดเปิดบลูทูธของ iPhone แล้วต่อใหม่');const s=last?performance.now()-last:0,old=s>2000;$('im-live').classList.toggle('old',old);if(on&&(heard.l>0||heard.r>0))state(fresh1('l')||fresh1('r')?linkText():'ไม่ได้รับค่าจากบอร์ดมา '+Math.round((performance.now()-Math.max(heard.l,heard.r))/1000)+' วินาที')},500);
let drag=null;const v3=$('im-3d');v3.onpointerdown=e=>{drag=[e.clientX,e.clientY];v3.setPointerCapture(e.pointerId)};
v3.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.01;el=Math.max(-1.5,Math.min(1.5,el+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];dirty=true};v3.onpointerup=v3.onpointercancel=()=>{drag=null};
const redraw=()=>{dirty=true};addEventListener('resize',redraw);addEventListener('tab-shown',redraw);matchMedia('(prefers-color-scheme:dark)').addEventListener('change',redraw);ui()})();
