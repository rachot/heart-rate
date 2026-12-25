// Run tab: sensor on the right thigh. Goes inside imu.js after beer.js and uses its storage helpers.
// Test mode beeps on every right step and forgets; a real run is written to this phone after every stride.
const G=new StrideTracker(),RK={cal:'run:cal',now:'run:now',log:'run:log'},fresh=()=>({start:Date.now(),strides:0,ms:0,knee:0});
let rCal=false,rT=0,rTest=fresh(),rKey='',rSaved=bGet(RK.cal),rLog=bGet(RK.log),N=bGet(RK.now); // N: {start, right strides, moving ms, sum of knee angles}
if(!vec(rSaved?.rest,3)||!vec(rSaved?.drink,3))rSaved=null;if(!Array.isArray(rLog))rLog=[];if(!N||![N.start,N.strides,N.ms,N.knee].every(Number.isFinite))N=null;
if(rSaved)G.load(rSaved);
const rAwake=()=>rCal||!!N,pace=r=>r.ms?Math.round(120000*(r.strides-(r.rows||0))/r.ms):0,span=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function runFeed(t,q,gyro){if(!rCal&&(!rSaved||!N&&$('run').hidden))return;if(t-rT>1000)G.gap();rT=t;const e=G.update(t,q,gyro);
 if(e==='arm'){G.waitUntil=t+5000;beep(660)}
 else if(e==='press'){beep(880,2);rCal=false;rSaved={...G.save(),at:Date.now()};bPut(RK.cal,rSaved);rTest=fresh();if(!N)relax()}
 else if(e==='stride'){const r=N||rTest,p=G.peaks.slice(-G.added);r.strides+=G.added;r.ms+=G.ms;r.knee+=p.reduce((s,x)=>s+x.lift,0);if(G.added>1)r.rows=(r.rows||0)+1;if(N)bPut(RK.now,N);else beep(990)}}
function rStop(){if(!rCal)return;rCal=false;if(rSaved)G.load(rSaved);else G.reset();if(!N)relax();dirty=true}
$('rn-conn').onclick=()=>$('im-conn').click();
$('rn-cal').onclick=()=>{if(rCal)return rStop();if(!on)return note('เชื่อมต่อบอร์ด IMU ก่อน แล้วค่อยคาลิเบรต');const go=()=>{if(!on)return;note('');rCal=true;rT=performance.now();G.reset();G.waitUntil=rT+10000;sound();awake();dirty=true};rSaved?askFirst('คาลิเบรตใหม่แทนค่าที่บันทึกไว้ใช่ไหม','คาลิเบรตใหม่',go):go()};
$('rn-main').onclick=()=>{if(!rSaved)return $('rn-cal').click();
 if(!N){if(B)return note('กำลังนับเบียร์อยู่ จบการดื่มในแท็บเบียร์ก่อน');if(!on)return note('เชื่อมต่อบอร์ด IMU ก่อน แล้วค่อยเริ่มวิ่ง');note('');
  return askFirst('เริ่มวิ่งจริง และบันทึกใช่ไหม','เริ่มวิ่ง',()=>{G.gap();N=fresh();bPut(RK.now,N);sound();awake();dirty=true})}
 askFirst('จบการวิ่งและบันทึกใช่ไหม','จบและบันทึก',()=>{if(!N)return;
  if(N.strides){const log=[{start:N.start,ms:N.ms,steps:N.strides*2,pace:pace(N),knee:Math.round(N.knee/N.strides)},...rLog].slice(0,100);if(!bPut(RK.log,log))return;rLog=log}
  N=null;bPut(RK.now,null);rTest=fresh();G.gap();relax();dirty=true})};
$('rn-zero').onclick=()=>{rTest=fresh();G.gap();dirty=true};
$('rn-wipe').onclick=()=>askFirst(`ลบประวัติทั้ง ${rLog.length} ครั้งใช่ไหม`,'ลบประวัติ',()=>{rLog=[];bPut(RK.log,null);dirty=true});
setInterval(()=>{if(!$('run').hidden)dirty=true},1000);
// a = right thigh in degrees, forward positive; step: foot resting on a chair or stair
function runner(a,step){const at=(p,d,l)=>[p[0]+l*Math.sin(d/D),p[1]+l*Math.cos(d/D)],l=(pts,w)=>`<path class="k" stroke-width="${w}" d="M${pts.map(v=>v.map(z=>z.toFixed(1)).join(' ')).join('L')}"/>`,hip=[100,86],k=at(hip,a,35),f=at(k,step?0:a-8-Math.max(0,a)*1.2,35),b=step?0:-a*.6,lk=at(hip,b,35),lf=at(lk,b-Math.max(0,b)*1.2-Math.abs(b)*.3,35),sh=[104,48],e=at(sh,-a*.7,22),h=at(e,-a*.7+(step?10:70),20);
 return`<path class="g" stroke-width="4" d="M20 162H200${step?`M${f[0]-14} ${f[1]+7}H${f[0]+28}V162`:''}"/>${l([hip,lk,lf,[lf[0]+10,lf[1]+1]],10)}${l([hip,sh],15)}<circle class="h" cx="108" cy="24" r="14"/>${l([sh,e,h],7)}<g class="w">${l([hip,k,f,[f[0]+11,f[1]+1]],11)}</g>`}
function running(){const s=rCal?G.step:rSaved?'run':'',w=Math.ceil((G.waitUntil-rT)/1000),live=s==='run'&&on&&performance.now()-last<2000,r=N||rTest,c=live?Math.round(G.cadence(rT)):0,set=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t},show=(i,v)=>$(i).toggleAttribute('hidden',!v);let a,b;
 if(!s){a='ติดเซ็นเซอร์ที่ต้นขาขวา ด้านหน้า เหนือเข่า';b='รัดให้แน่นไม่ให้แกว่ง หันด้านไหนก็ได้ แต่จำไว้ใช้ครั้งหน้า แล้วกดเริ่ม'}
 else if(s==='arm'){a='1. ยืนตรง ขาขวาเหยียด';b=w>0?`เริ่มวัดใน ${w} วินาที`:'อยู่นิ่งๆ จนได้ยินเสียงติ๊ด'}
 else if(s==='press'){a='2. ยกเข่าขวา วางเท้าบนเก้าอี้หรือขั้นบันได';b=w>0?`เริ่มวัดใน ${w} วินาที`:G.problem?'ต้นขายังเอียงไม่ต่างจากตอนยืน ยกเข่าให้สูงขึ้นแล้วค้างไว้':'จับอะไรไว้กันล้ม ค้างนิ่งๆ จนได้ยินเสียงติ๊ดสองครั้ง'}
 else if(!on){a=N?'บันทึกการวิ่งอยู่ แต่ยังไม่ได้ต่อบอร์ด':'มีค่าคาลิเบรตแล้ว';b=N?'ช่วงที่ไม่ได้ต่อจะไม่ถูกนับ':'ต่อบอร์ดแล้วเริ่มได้เลย ถ้าติดเซ็นเซอร์ตำแหน่งเดิม หันด้านเดิม'}
 else if(!live){a='ไม่ได้รับค่าจากบอร์ด';b='เอามือถือไว้ใกล้ตัว ช่วงนี้จะไม่ถูกนับ'}
 else{a=(N?'บันทึกจริง: ':'ทดลอง: ')+(c>=140?'กำลังวิ่ง':c?'กำลังเดิน หรือวิ่งช้า':N?'พร้อมนับ':'ลองเดินหรือวิ่ง');b=N?'เปิดหน้านี้และหน้าจอค้างไว้ตลอดการวิ่ง':'เริ่มนับหลังก้าวขาขวา 3 ครั้งติดกัน จะมีเสียงทุกก้าวขาขวา ยังไม่บันทึก'}
 set('rn-title',a);set('rn-text',b);show('rn-bar',rCal&&w<=0);$('rn-bar').firstChild.style.width=G.hold*100+'%';
 const p=live?Math.max(-45,Math.min(110,G.lift??0)):s==='press'?80:0,key=s+Math.round(p);if(key!==rKey){rKey=key;$('rn-pose').innerHTML=runner(p,s==='press')}
 show('rn-tiles',s==='run');set('rn-v0',c?''+c:'--');set('rn-v1',''+r.strides*2);set('rn-v2',c?Math.round(G.knee)+'°':'--');
 show('rn-time',s==='run'&&(N||r.strides));set('rn-time',`ก้าวขาขวา ${r.strides} · เวลาที่ขยับ ${span(r.ms)}`+(r.strides?` · เฉลี่ย ${pace(r)} ก้าว/นาที ยกเข่า ${Math.round(r.knee/r.strides)}°`:''));
 show('rn-main',!rCal);set('rn-main',!rSaved?'เริ่มคาลิเบรต':N?'จบการวิ่งและบันทึก':'เริ่มวิ่งจริง');show('rn-zero',!rCal&&!N&&r.strides);show('rn-cal',rCal||rSaved&&!N);set('rn-cal',rCal?'ยกเลิก':'คาลิเบรตใหม่');
 show('rn-hist',rLog.length);const h=rLog.slice(0,20).map(r=>`<tr><td>${new Date(r.start).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td>${span(+r.ms)}</td><td>${+r.steps}</td><td>${+r.pace}</td><td>${+r.knee}°</td></tr>`).join('');if($('rn-rows').dataset.h!==h){$('rn-rows').dataset.h=h;$('rn-rows').innerHTML=h}}
