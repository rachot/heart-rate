// Run tab: sensors on both wrists, one wrist or the right thigh, each with its own calibration.
// Goes inside imu.js after beer.js and uses its storage helpers.
// Test mode beeps on every stride and forgets; a real run is written to this phone after every stride.
const WRIST={cal:'run:cal:wrist',swing:12,k:'swing',l:'แกว่งแขน',s:'แขน',limb:'แขน',good:'แกว่งแขนตามปกติ เริ่มนับหลังแกว่ง 3 รอบ จะมีเสียงทุก 2 ก้าว ยังไม่บันทึก',bad:'แขนยังเอียงไม่ต่างจากตอนห้อย งอศอกขึ้นแล้วค้างไว้',hold:'แนบศอกข้างตัว ค้างนิ่งๆ จนได้ยินเสียงติ๊ดสองครั้ง'};
const one=(s,n)=>({...WRIST,s1:[s],where:'ข้อมือ'+n+' เหมือนใส่นาฬิกา',one:`1. ยืนตรง ปล่อยแขน${n}ห้อยลง`,two:`2. งอศอก${n} 90° กำปั้นชี้ไปข้างหน้า`});
// s1: sides in use; the first one that has a signal does the counting (left is the direct link)
const AT={both:{...one('l','สองข้าง'),s1:['l','r'],where:'ข้อมือสองข้าง: uNR-Left ซ้าย, uNR-Right ขวา'},wrist:one('r','ขวา'),wristl:one('l','ซ้าย'),
leg:{cal:'run:cal',s1:['r'],swing:18,k:'lift',l:'ยกเข่า',s:'เข่า',limb:'ขา',where:'ต้นขาขวา ด้านหน้า เหนือเข่า',one:'1. ยืนตรง ขาขวาเหยียด',two:'2. ยกเข่าขวา วางเท้าบนเก้าอี้หรือขั้นบันได',hold:'จับอะไรไว้กันล้ม ค้างนิ่งๆ จนได้ยินเสียงติ๊ดสองครั้ง',bad:'ต้นขายังเอียงไม่ต่างจากตอนยืน ยกเข่าให้สูงขึ้นแล้วค้างไว้',good:'เริ่มนับหลังก้าวขาขวา 3 ครั้งติดกัน จะมีเสียงทุกก้าวขาขวา ยังไม่บันทึก'}};
const GS={l:new StrideTracker(),r:new StrideTracker()},RK={place:'run:place',now:'run:now',log:'run:log'},fresh=()=>({start:Date.now(),strides:0,ms:0,l:[0,0],r:[0,0]});
let rCal=false,rTest=fresh(),rKey='',rSaved=false,A=AT.both,rLog=bGet(RK.log),N=bGet(RK.now); // N: {start, strides, moving ms, l and r: [sum of angles, how many], place}
const rT={l:-1e9,r:-1e9};
if(!Array.isArray(rLog))rLog=[];if(!N||![N.start,N.strides,N.ms].every(Number.isFinite))N=null;if(N){N.l=vec(N.l,2)?N.l:[0,0];N.r=vec(N.r,2)?N.r:[+N.knee||0,N.knee?N.strides:0]}
const calKey=s=>A.cal+(s==='l'?':l':''),used=()=>A.s1.map(s=>GS[s]),lead=()=>A.s1.find(fresh1);
function rLoad(){const v=A.s1.map(s=>bGet(calKey(s)));rSaved=v.every(x=>vec(x?.rest,3)&&vec(x?.drink,3));A.s1.forEach((s,i)=>{const g=GS[s];g.swing=A.swing;if(rSaved)g.load(v[i]);else g.reset()});dirty=true}
function rPlace(id){A=AT[id]||AT.both;$('rn-place').value=AT[id]?id:'both';rTest=fresh();rKey='';rLoad()}
rPlace(N?N.place||'leg':bGet(RK.place));
$('rn-place').onchange=()=>{const id=$('rn-place').value;bPut(RK.place,id);rPlace(id)};
const rAwake=()=>rCal||!!N,pace=r=>r.ms?Math.round(120000*(r.strides-(r.rows||0))/r.ms):0,span=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},avg=a=>a[1]?Math.round(a[0]/a[1]):null;
const angles=r=>A.s1.map(s=>avg(r[s])??'--').join('/')+'°';
function runFeed(side,t,q,gyro){if(!A.s1.includes(side)||!rCal&&(!rSaved||!N&&$('run').hidden))return;const g=GS[side];if(t-rT[side]>1000)g.gap();rT[side]=t;dirty=true;
 if(rCal&&g.step==='run')return; // this side is done, the other one is not
 const e=g.update(t,q,gyro);
 if(e==='arm'){g.waitUntil=Infinity;if(used().every(x=>x.step==='press')){for(const x of used())x.waitUntil=t+5000;beep(660)}}
 else if(e==='press'){if(!used().every(x=>x.step==='run'))return;beep(880,2);rCal=false;rSaved=true;for(const s of A.s1){bPut(calKey(s),{...GS[s].save(),at:Date.now()});GS[s].gap()}rTest=fresh();if(!N)relax()}
 else if(e==='stride'){const r=N||rTest,p=g.peaks.slice(-g.added);r[side][0]+=p.reduce((s,x)=>s+x[A.k],0);r[side][1]+=g.added;
  if(side===lead()){r.strides+=g.added;r.ms+=g.ms;if(g.added>1)r.rows=(r.rows||0)+1;if(!N)beep(990)}if(N)bPut(RK.now,N)}}
function rStop(){if(!rCal)return;rCal=false;rLoad();if(!N)relax()}
const missing=()=>A.s1.filter(s=>!fresh1(s)).map(s=>SIDE[s]).join('และ');
$('rn-conn').onclick=()=>$('im-conn').click();
$('rn-cal').onclick=()=>{if(rCal)return rStop();if(!on)return note('เชื่อมต่อบอร์ด IMU ก่อน แล้วค่อยคาลิเบรต');if(missing())return note(`ไม่มีสัญญาณจากเซ็นเซอร์ข้าง${missing()} เปิดบอร์ดนั้น หรือเลือกตำแหน่งอื่น`);const go=()=>{if(!on)return;note('');rCal=true;for(const g of used()){g.reset();g.waitUntil=performance.now()+10000}sound();awake();dirty=true};rSaved?askFirst('คาลิเบรตใหม่แทนค่าที่บันทึกไว้ใช่ไหม','คาลิเบรตใหม่',go):go()};
$('rn-main').onclick=()=>{if(!rSaved)return $('rn-cal').click();
 if(!N){if(B)return note('กำลังนับเบียร์อยู่ จบการดื่มในแท็บเบียร์ก่อน');if(!on)return note('เชื่อมต่อบอร์ด IMU ก่อน แล้วค่อยเริ่มวิ่ง');note('');
  return askFirst('เริ่มวิ่งจริง และบันทึกใช่ไหม','เริ่มวิ่ง',()=>{used().forEach(g=>g.gap());N={...fresh(),place:$('rn-place').value};bPut(RK.now,N);sound();awake();dirty=true})}
 askFirst('จบการวิ่งและบันทึกใช่ไหม','จบและบันทึก',()=>{if(!N)return;
  if(N.strides){const log=[{start:N.start,ms:N.ms,steps:N.strides*2,place:N.place,pace:pace(N),l:avg(N.l),r:avg(N.r)},...rLog].slice(0,100);if(!bPut(RK.log,log))return;rLog=log}
  N=null;bPut(RK.now,null);rTest=fresh();used().forEach(g=>g.gap());relax();dirty=true})};
$('rn-zero').onclick=()=>{rTest=fresh();used().forEach(g=>g.gap());dirty=true};
$('rn-wipe').onclick=()=>askFirst(`ลบประวัติทั้ง ${rLog.length} ครั้งใช่ไหม`,'ลบประวัติ',()=>{rLog=[];bPut(RK.log,null);dirty=true});
setInterval(()=>{if(!$('run').hidden)dirty=true},500);
// a = right thigh in degrees, forward positive; step: foot resting on a chair or stair
function runner(a,step){const at=(p,d,l)=>[p[0]+l*Math.sin(d/D),p[1]+l*Math.cos(d/D)],l=(pts,w)=>`<path class="k" stroke-width="${w}" d="M${pts.map(v=>v.map(z=>z.toFixed(1)).join(' ')).join('L')}"/>`,hip=[100,86],k=at(hip,a,35),f=at(k,step?0:a-8-Math.max(0,a)*1.2,35),b=step?0:-a*.6,lk=at(hip,b,35),lf=at(lk,b-Math.max(0,b)*1.2-Math.abs(b)*.3,35),sh=[104,48],e=at(sh,-a*.7,22),h=at(e,-a*.7+(step?10:70),20);
 return`<path class="g" stroke-width="4" d="M20 162H200${step?`M${f[0]-14} ${f[1]+7}H${f[0]+28}V162`:''}"/>${l([hip,lk,lf,[lf[0]+10,lf[1]+1]],10)}${l([hip,sh],15)}<circle class="h" cx="108" cy="24" r="14"/>${l([sh,e,h],7)}<g class="w">${l([hip,k,f,[f[0]+11,f[1]+1]],11)}</g>`}
// a = near forearm in degrees from hanging, o = the other one when it is measured too; bend: standing still, elbow at 90 degrees
function swinger(a,bend,o){const at=(p,d,l)=>[p[0]+l*Math.sin(d/D),p[1]+l*Math.cos(d/D)],l=(pts,w)=>`<path class="k" stroke-width="${w}" d="M${pts.map(v=>v.map(z=>z.toFixed(1)).join(' ')).join('L')}"/>`,up=v=>bend?0:Math.max(-45,Math.min(35,(v-90)*.8))*Math.max(0,Math.min(1,v/60)),u=up(a),hip=[100,86],sh=[104,48],leg=d=>{const k=at(hip,d,35),f=at(k,d-Math.max(0,d)*1.2-Math.abs(d)*.3,35);return l([hip,k,f,[f[0]+10,f[1]+1]],10)},e=at(sh,u,24),h=at(e,a,24),two=o!==undefined,u2=two?up(o):-u,e2=at(sh,u2,24),h2=at(e2,two?o:bend?0:a>45?90-u:-a,22);
 return`<path class="g" stroke-width="4" d="M20 162H200"/>${two?'<g class="w" opacity=".6">'+l([sh,e2,h2],7)+'</g>':l([sh,e2,h2],6)}${leg(-u)}${leg(u)}${l([hip,sh],15)}<circle class="h" cx="108" cy="24" r="14"/><g class="w">${l([sh,e,h],9)}</g>`}
function running(){const gs=used(),now=performance.now(),s=rCal?['arm','press','run'].find(k=>gs.some(g=>g.step===k)):rSaved?'run':'',wt=Math.min(...gs.filter(g=>g.step===s).map(g=>g.waitUntil)),w=Number.isFinite(wt)?Math.ceil((wt-now)/1000):0,ld=lead(),live=s==='run'&&on&&!!ld,r=N||rTest,c=live?Math.round(GS[ld].cadence(now)):0,two=A.s1.length>1,miss=on?missing():'',lost=`ไม่มีสัญญาณจากเซ็นเซอร์ข้าง${miss}`,set=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t},show=(i,v)=>$(i).toggleAttribute('hidden',!v);let a,b;
 if(!s){a='ติดเซ็นเซอร์ที่'+A.where;b='รัดให้แน่นไม่ให้แกว่ง หันด้านไหนก็ได้ แต่จำไว้ใช้ครั้งหน้า แล้วกดเริ่ม'}
 else if(s==='arm'){a=A.one;b=miss?lost:w>0?`เริ่มวัดใน ${w} วินาที`:'อยู่นิ่งๆ จนได้ยินเสียงติ๊ด'}
 else if(s==='press'){a=A.two;b=miss?lost:w>0?`เริ่มวัดใน ${w} วินาที`:gs.some(g=>g.problem)?A.bad:A.hold}
 else if(!on){a=N?'บันทึกการวิ่งอยู่ แต่ยังไม่ได้ต่อบอร์ด':'มีค่าคาลิเบรตแล้ว';b=N?'ช่วงที่ไม่ได้ต่อจะไม่ถูกนับ':'ต่อบอร์ดแล้วเริ่มได้เลย ถ้าติดเซ็นเซอร์ตำแหน่งเดิม หันด้านเดิม'}
 else if(!live){a=lost;b='เช็กว่าบอร์ดมีไฟ และเอามือถือไว้ใกล้ตัว ช่วงนี้จะไม่ถูกนับ'}
 else{a=(N?'บันทึกจริง: ':'ทดลอง: ')+(c>=140?'กำลังวิ่ง':c?'กำลังเดิน หรือวิ่งช้า':N?'พร้อมนับ':'ลองเดินหรือวิ่ง');b=miss?lost+' กำลังนับจากอีกข้าง':N?'เปิดหน้านี้และหน้าจอค้างไว้ตลอดการวิ่ง':A.good}
 set('rn-title',a);set('rn-text',b);show('rn-bar',rCal&&w<=0&&!miss);$('rn-bar').firstChild.style.width=Math.min(...gs.map(g=>g.step===s?g.hold:1))*100+'%';
 const pos=k=>live?Math.max(-45,Math.min(150,GS[k].lift??0)):s==='press'?A===AT.leg?80:90:0,near=A.s1[A.s1.length-1],p=pos(near),o=two?pos('l'):undefined,key=A.where+s+Math.round(p)+'/'+Math.round(o);if(key!==rKey){rKey=key;$('rn-pose').innerHTML=(A===AT.leg?runner:swinger)(p,s==='press',o)}
 show('rn-tiles',s==='run');set('rn-v0',c?''+c:'--');set('rn-v1',''+r.strides*2);set('rn-v2',c?A.s1.map(k=>fresh1(k)&&GS[k].cadence(now)?Math.round(GS[k].mean(A.k)):'--').join('/')+'°':'--');$('rn-v2').className=two&&c?'two':'';
 set('rn-l2',two?'แกว่ง ซ้าย/ขวา':A.l);$('rn-place').disabled=rCal||!!N;
 show('rn-time',s==='run'&&(N||r.strides));set('rn-time',`${A.limb}แกว่ง ${r.strides} รอบ · เวลาที่ขยับ ${span(r.ms)}`+(r.strides?` · เฉลี่ย ${pace(r)} ก้าว/นาที ${A.l}${two?'ซ้าย/ขวา':''} ${angles(r)}`:''));
 show('rn-main',!rCal);set('rn-main',!rSaved?'เริ่มคาลิเบรต':N?'จบการวิ่งและบันทึก':'เริ่มวิ่งจริง');show('rn-zero',!rCal&&!N&&r.strides);show('rn-cal',rCal||rSaved&&!N);set('rn-cal',rCal?'ยกเลิก':'คาลิเบรตใหม่');
 const deg1=r=>{const p=AT[r.place]||AT.leg;return p.s+' '+('knee'in r?+r.knee:p.s1.map(k=>r[k]===null?'--':+r[k]).join('/'))+'°'};
 show('rn-hist',rLog.length);const h=rLog.slice(0,20).map(r=>`<tr><td>${new Date(r.start).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td>${span(+r.ms)}</td><td>${+r.steps}</td><td>${+r.pace}</td><td>${deg1(r)}</td></tr>`).join('');if($('rn-rows').dataset.h!==h){$('rn-rows').dataset.h=h;$('rn-rows').innerHTML=h}}
