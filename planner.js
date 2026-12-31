'use strict'
const $=id=>document.getElementById(id),svg=document.querySelector('svg'),layer=document.createElementNS(svg.namespaceURI,'g')
svg.append(layer)
const names={tent:'เต็นท์',stage:'เวที',booth:'ซุ้ม',other:'พื้นที่อื่น',text:'ข้อความ',ban:'ห้ามวาง',poly5:'5 เหลี่ยม',poly6:'6 เหลี่ยม',led:'จอ LED',speaker:'ลำโพง',audio:'เครื่องเสียง',lamp:'ไฟส่องสว่าง',mainbox:'ตู้ไฟหลัก',subbox:'ตู้ไฟย่อย',gen:'เครื่องปั่นไฟ',socket:'ปลั๊กไฟ'}
const tech=['led','speaker','audio','lamp','mainbox','subbox','gen','socket']
const baseK=137/(72*.3048)
let indoor=false,referenceScale=baseK,s,stack=[],mode='move',sel=-1,pts=[],box,drag,relocate=false
let page='home',kind='round',step='specs',pending=null,remaining=0,drawForTables=false
const visible={base:true,tables:true,numbers:true,fixtures:true,clearance:true,av:true,screen:true,sound:true,power:true}
const key=()=>indoor?'shrineInside13':'bungV5'
function blank(){return {map:2,site:indoor?'in':'out',k:referenceScale,t:[],p:[],wires:[]}}
function storePlan(){
 try{localStorage.setItem(key(),JSON.stringify(s))}catch{warn('บันทึกในเครื่องไม่ได้ กรุณากดบันทึกไฟล์')}
}
function changeSite(insideSite){
 if(s&&insideSite===indoor)return
 indoor=insideSite;referenceScale=indoor?9:baseK
 s=blank()
 try{const raw=localStorage.getItem(key());if(raw)s=validate(JSON.parse(raw))}catch{warn('ไม่สามารถอ่านข้อมูลเดิมได้')}
 stack=[];pending=null;preview=null
 $('target').options[0].disabled=$('target').options[1].disabled=indoor
 $('target').value=indoor||s.p.length?'draw':'A'
 $('roadOptions').hidden=indoor
 $('in').classList.toggle('active',indoor);$('out').classList.toggle('active',!indoor)
 go('home');fit()
}
function commit(next){
 if(mode==='multi'&&next.t!==s.t)picked.clear()
 $('notice').hidden=true
 stack.push(s);if(stack.length>60)stack.shift()
 s=next;storePlan();draw()
}
function undo(){
 if(pending)return cancelPreview()
 if(pts.length){pts.pop();draw();return}
 if(mode==='area'||mode==='wire')return go('home')
 if(stack.length){s=stack.pop();storePlan();go('home')}else warn('ยังไม่มีรายการให้ย้อนกลับ')
}
function modeSet(m){
 mode=m;drag=null;pts=[];relocate=false;picked.clear();sel=-1
 if(m==='move'||m==='multi')page=m==='move'?'home':'bulk'
 draw()
}
function go(p){
 pending=null;page=p;mode=p==='bulk'||p==='multi'?'multi':'move'
 if(mode==='multi')page='bulk'
 sel=-1;pts=[];drag=null;relocate=false;picked.clear()
 draw();window.scrollTo(0,0)
}
const fixture=()=>Object.hasOwn(names,kind)
const layerKey=t=>!t.kind?'tables':tech.includes(t.kind)?tech.indexOf(t.kind)<3?'av':'power':'fixtures'
function defaultColor(k){return k==='stage'?'#60458a':k==='ban'?'#ac3429':tech.includes(k)?'#27599d':'#99552c'}
const icons={
 round:'M4 12a8 5 0 1 0 16 0a8 5 0 1 0 -16 0 M5 6l2-2m10 0 2 2M5 18l2 2m10 0 2-2',
 tent:'M2 19 12 4 22 19H2M8 19l4-8 4 8M10 2l4 5M14 2l-4 5',
 stage:'M2 5h20v11H2z M5 16v4m14-4v4M2 12h20',
 booth:'M4 11v10h16V11M2 10l3-7h14l3 7Q20 14 17 10Q14 14 12 10Q9 14 7 10Q4 14 2 10M8 21v-6h5v6',
 speaker:'M5 2h14v20H5z M12 6a1 1 0 1 0 .01 0M12 11a4 4 0 1 0 .01 0',
 equipment:'M14 2 4 14h7l-1 8 10-13h-7z',
 led:'M2 4h20v13H2z M12 17v3m-5 0h10',
 boundary:'M4 4h4v4H4zM17 3h4v4h-4zM15 16h4v4h-4zM3 17h4v4H3zM8 6l9-1m2 2-2 9m-2 2-8 1M5 17 6 8',
 wire:'M3 4h12a4 4 0 0 1 0 8H8a4 4 0 0 0 0 8h13'
}
function tiles(id,entries){
 for(const [icon,label,action] of entries){
  const b=document.createElement('button')
  const symbol=icons[action]?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[action]+'"/></svg>':icon
  b.innerHTML='<i aria-hidden="true">'+symbol+'</i><span>'+label+'</span>'
  if(tech.includes(action)||action==='wire')b.className='tech'
  b.onclick=()=>action==='boundary'?startBoundary(false):action==='wire'?startWire():action==='equipment'?go('equipment'):begin(action)
  $(id).append(b)
 }
}
tiles('catalog',[['◉','โต๊ะและเก้าอี้','round'],['△','เต็นท์','tent'],['▰','เวที','stage'],['⌂','ซุ้ม','booth'],['▭','พื้นที่อื่น','other'],['▣','จอ LED','led'],['◖','ลำโพง','speaker'],['ϟ','ไฟฟ้า / เสียง','equipment'],['⬡','วาดขอบเขต','boundary'],['T','ข้อความ','text'],['⊘','ห้ามวาง','ban'],['⬠','5 เหลี่ยม','poly5'],['⬡','6 เหลี่ยม','poly6']])
tiles('devices',[...tech.map((k,i)=>[['▣','◖','♫','☼','▤','▥','G','ϟ'][i],names[k],k]),['∿','แนวสายไฟ','wire']])
for(const [k,title] of Object.entries({base:'แผนผัง',tables:'โต๊ะและเก้าอี้',numbers:'เลขโต๊ะ',fixtures:'เวทีและวัตถุ',clearance:'ระยะเผื่อ',av:'จอและเครื่องเสียง',screen:'มุมรับชม',sound:'มุมเสียง',power:'ไฟฟ้าและสายไฟ'})){
 const label=document.createElement('label');label.className='check'
 label.innerHTML='<input type="checkbox" checked id="show_'+k+'">'+title
 label.onchange=e=>{visible[k]=e.target.checked;draw()};$('layers').append(label)
}
function reveal(k){visible[k]=true;$('show_'+k).checked=true}
function begin(k,index=-1){
 kind=k;page='form';step='specs';mode='move';picked.clear();sel=index;pts=[]
 const t=s.t[index],dims={stage:[8,4],tent:[3,3],booth:[3,3],round:[1.5,1.5],rect:[1.8,.8],led:[6,.4],speaker:[.8,.7],audio:[2,1],text:[5,1],lamp:[.5,.5],socket:[.5,.5],mainbox:[1,.6],subbox:[.6,.5],gen:[3,1.5]}[k]||[4,2]
 $('shape').value=k==='rect'?'rect':'round'
 $('w').value=t?.w??dims[0];$('h').value=t?.h??dims[1];$('color').value=t?.color||defaultColor(k)
 $('label').value=t?.label??names[k]??'';$('num').value=t?.n||nextNum();$('createTicketType').value=t?.ticketType||'';if(t?.ticketType)$('num').value=t.ticketNum
 if(t&&!fixture()){$('chairs').checked=!!t.seats;$('seats').value=t.seats||10;$('gap').value=t.gap??2}
 sideFields(t?.sides);deviceInputs(t||{});draw()
}
function setTableSize(){kind=$('shape').value;$('w').value=kind==='round'?1.5:1.8;$('h').value=.8;draw()}
function deviceInputs(t){
 $('deviceFields').replaceChildren()
 const input=(id,title,value,min=0,max=10000000)=>{
  const label=document.createElement('label');label.textContent=title
  const field=document.createElement('input')
  Object.assign(field,{type:'number',id,value:t[id]??value,min,max,step:'any'})
  label.append(field);$('deviceFields').append(label)
 }
 if(fixture()&&kind!=='text')input('buffer','เว้นรอบ (ม.)',kind==='stage'?10:0)
 if(kind==='led'){input('height','สูงจอ (ม.)',4,.01);input('pitch','พิกเซลพิทช์ (มม.)',3.91,.01);input('near','ใกล้สุด (ม.)',4)}
 if(['speaker','led'].includes(kind)){
  input('mount','สูงจากพื้น (ม.)',kind==='led'?2:4)
  input('spread','มุมกระจาย (°)',kind==='led'?140:90,1,360)
  input('reach','ไกลสุด (ม.)',kind==='led'?40:30,.1)
 }
 if(kind==='lamp')input('reach','รัศมีแสง (ม.)',5,.1)
 if(tech.includes(kind))input('watts','กำลังไฟที่ใช้ (วัตต์)',0)
 if(kind==='led'){
  const btn=document.createElement('button')
  btn.textContent='คำนวณระยะจากขนาดจอ'
  btn.onclick=()=>{
   const height=+$('height').value
   const near=Math.max(+$('w').value/2,+$('mount').value+height-1.2)/Math.tan(Math.PI/6)
   if(height<=0||near>=height*8)return warn('ตรวจความสูงหรือกรอกระยะตามสเปกจอ')
   $('near').value=near.toFixed(1);$('reach').value=(height*8).toFixed(1)
   warn('ประมาณที่ระดับสายตา 1.2 ม. • ปรับระยะเองได้')
  }
  $('deviceFields').append(btn)
 }
}
function options(){
 const o={color:$('color').value}
 for(const e of $('deviceFields').querySelectorAll('input')){
  if(!e.value||!e.checkValidity()){warn('ตรวจค่า '+e.parentNode.textContent);return}
  o[e.id]=Number(e.value)
 }
 if(kind==='led'&&o.near>=o.reach){warn('ระยะไกลสุดต้องมากกว่าระยะใกล้สุด');return}
 return o
}
function method(m){step=m;draw()}
function stepBack(){method(step==='choose'?'specs':'choose')}
function advance(){
 const v=values(sel)
 if(!v)return
 if(sel>=0){if(update(sel,v))go('home');return}
 reveal(layerKey(v))
 if(!fixture()&&step==='specs'){
  const n=+$('qty').value
  if(!Number.isInteger(n)||n<1||n>2000)return warn('กรอกจำนวนโต๊ะ 1–2000')
  return method('choose')
 }
 if(step==='auto'){
  if($('target').value==='draw'&&!s.p.length)return startBoundary(true)
  if($('target').value==='B'&&zone().hide)commit({...s,z:{...zone(),hide:false}})
  return autoPlace()
 }
 if(step==='grid')return place()
 remaining=fixture()?1:+$('qty').value
 page='placing';mode='add';draw();window.scrollTo(0,0)
}
function menu(){
 const active=mode==='ticket'?'ticketPanel':mode==='multi'?'bulk':mode==='wire'||mode==='area'?'trace':page
 for(const id of ['home','form','settings','equipment','review','bulk','trace','placing','ticketPanel'])$(id).hidden=id!==active
 $('create').classList.toggle('active',!['bulk','settings'].includes(active))
 $('tools').classList.toggle('active',active==='settings')
 $('multi').classList.toggle('active',active==='bulk')
 $('ticketCount').textContent='เลือก '+picked.size+' โต๊ะ'; $('ticketSummary').textContent=['VVIP','VIP','K'].map(z=>z+' '+s.t.filter(t=>!t.kind&&t.ticketType===z).length).join(' · '); $('ticketApply').disabled=!picked.size; $('ticketLock').disabled=!picked.size; $('ticketUnlock').disabled=!picked.size;
 $('selected').textContent='เลือกแล้ว '+picked.size+' รายการ'
 $('removeMany').disabled=$('moveMany').disabled=!picked.size
 $('removeMany').textContent='ลบที่เลือก ('+picked.size+')'
 $('moveMany').textContent=relocate?'ยกเลิกย้าย':'ย้ายที่เลือก'
 $('traceTitle').textContent=(mode==='wire'?'วาดสายไฟ':'วาดพื้นที่')+' · '+pts.length+' จุด'
 $('traceDetail').textContent=mode==='wire'?'แตะตามแนวสาย • '+lengthM(pts).toFixed(1)+' ม.':'แตะตามแนวขอบ แล้วแตะจุดแรกสีเขียวเพื่อบันทึก'
 $('closeArea').textContent=mode==='wire'?'บันทึกสายไฟ':'ปิดรูปและบันทึก'
 $('backPoint').disabled=!pts.length
 $('placingTitle').textContent='แตะบนผังเพื่อวาง'+(names[kind]||'โต๊ะ')
 $('remaining').textContent=fixture()?'หลังวาง แตะเพื่อย้ายหรือหมุนได้':'เหลือ '+remaining+' โต๊ะ'
 if(page!=='form')return
 const obj=fixture(),edit=sel>=0,poly=kind.startsWith('poly'),spec=step==='specs'
 $('specs').hidden=!spec;$('method').hidden=step!=='choose';$('layout').hidden=spec||step==='choose'
 $('actions').hidden=false
 $('formTitle').textContent=(edit?'แก้ไข':'สร้าง')+(names[kind]||'โต๊ะ')
 $('step').textContent=obj||edit?'':(spec?'1 รายละเอียด':step==='choose'?'2 วิธีวาง':'3 จัดวาง')+' / 3'
 $('tableKind').hidden=obj||edit;$('labelBox').hidden=$('paint').hidden=!obj
 $('numberBox').hidden=$('seatPanel').hidden=obj;$('createTicketBox').hidden=obj||edit;$('qtyBox').hidden=obj||edit
 $('numTitle').textContent=edit?'เลขโต๊ะ':'เลขเริ่ม'
 $('wideBox').hidden=poly;$('deep').hidden=poly||kind==='round'
 $('wide').textContent=kind==='round'?'เส้นผ่านศูนย์กลาง (ม.)':'กว้าง (ม.)'
 $('edgeHelp').hidden=$('edges').hidden=!poly
 $('explain').textContent=kind==='stage'?'เว้นจากขอบเวทีทุกด้านเท่ากัน ตั้ง 0 ได้ ไม่มีการบังคับทิศทาง':tech.includes(kind)?'ระยะและมุมเป็นค่าที่กำหนดเอง ใช้สเปกจริงก่อนจัดงาน ขนาดบนผังใช้กว้าง × ลึก':''
 $('delete').hidden=!edit;$('prev').hidden=spec
 $('continue').hidden=step==='choose'
 $('continue').textContent=edit?'ใช้ค่าที่แก้':obj?'ไปวางบนผัง':spec?'ถัดไป · เลือกวิธีวาง':step==='auto'?($('target').value==='draw'&&!s.p.length?'เริ่มวาดพื้นที่':'ดูตัวอย่าง'):step==='grid'?'จัดเป็นแถว':'เริ่มวาง'
 $('automatic').hidden=step!=='auto';$('grid').hidden=step!=='grid'
 $('roadBtn').hidden=indoor||$('target').value!=='B'
 $('resize').hidden=!s.last||!s.t.some(t=>t.group===s.last&&!t.zone)
 $('methodText').textContent={auto:'จัดอัตโนมัติ',grid:'จัดเป็นแถวกลางจอ',single:'แตะวางทีละโต๊ะ'}[step]||''
 $('planDetails').textContent=$('qty').value+' โต๊ะ · เริ่มเลข '+$('num').value+' · เว้น '+$('gap').value+' ม.'
 estimate()
}
function startBoundary(forTables){
 drawForTables=forTables;modeSet('area');window.scrollTo(0,0)
}
function startWire(){reveal('power');modeSet('wire');window.scrollTo(0,0)}
function lengthM(p){return p.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(x-p[i][0],y-p[i][1]),0)/s.k}
function finish(){
 if(mode==='wire'){
  if(pts.length<2)return warn('แตะอย่างน้อยสองจุด')
  commit({...s,wires:[...s.wires,pts]});return go('settings')
 }
 if(!validOutline(pts))return warn('ต้องมีอย่างน้อย 3 จุดและขอบไม่ตัดกัน')
 if(s.p.length&&!confirm('แทนที่ขอบเขตเดิมและเก็บวัตถุเดิมไว้?'))return
 $('target').value='draw';commit({...s,p:pts})
 go(drawForTables?'form':'home')
 warn('บันทึกพื้นที่แล้ว')
}
function resetPlan(){
 if(!confirm('ล้างทั้งหมดเฉพาะผัง'+(indoor?'ภายใน':'ภายนอก')+' รวมโต๊ะ อุปกรณ์ สายไฟและขอบเขต?'))return
 commit(blank());$('target').value=indoor?'draw':'A';go('home');fit()
}
function restoreScale(){if(scaleOK(referenceScale))commit({...s,k:referenceScale})}
function scaleOK(k){return s.t.every((t,i)=>allowed([t],s.t.slice(0,i),k))}
function printPlan(){modeSet('move');fit();window.print()}
function cancelPreview(){pending=null;go('form')}
function acceptPreview(){
 const {items,group}=pending;pending=null
 commit({...s,t:s.t.concat(items),last:group});modeSet('multi');pickAll(true)
}
const picked=new Set()
const plaza=[[48,392],[145,375],[185,394],[196,414],[222,411],[230,440],[260,437],[266,470],[293,465],[298,493],[361,487],[365,548],[344,590],[295,615],[235,628],[120,628],[51,604]]
function sideFields(sides){
 const n=Number(kind.slice(4))
 $('edges').replaceChildren()
 if(![5,6].includes(n))return
 for(let i=0;i<n;i++){
  const label=document.createElement('label'),input=document.createElement('input')
  label.textContent='ด้าน '+(i+1)+' '
  input.type='number';input.min='0.1';input.step='0.1';input.value=sides?.[i]??3
  label.append(input);$('edges').append(label)
 }
}
// Choose a convex cyclic polygon. The longest chord may span the major arc.
function polygon(sides){
 const max=Math.max(...sides),j=sides.indexOf(max)
 if(!sides.every(x=>Number.isFinite(x)&&x>0)||sides.reduce((a,b)=>a+b,0)<=2*max)return null
 const arcs=r=>sides.map(x=>2*Math.asin(Math.min(1,x/(2*r))))
 const sum=a=>a.reduce((x,y)=>x+y,0)
 const major=sum(arcs(max/2))<2*Math.PI
 function residual(r){
  const a=arcs(r)
  return major?2*a[j]-sum(a):sum(a)-2*Math.PI
 }
 let lo=max/2,hi=max
 while(residual(hi)>0&&hi<max*1e7)hi*=2
 for(let i=0;i<70;i++){
  const mid=(lo+hi)/2
  if(residual(mid)>0)lo=mid;else hi=mid
 }
 const a=arcs(hi)
 if(major)a[j]=2*Math.PI-a[j]
 let angle=-Math.PI/2-a[0]/2
 const points=a.map(step=>{const p=[hi*Math.cos(angle),hi*Math.sin(angle)];angle+=step;return p})
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys)
 return {w,h,vertices:points.map(([x,y])=>[x-Math.min(...xs)-w/2,y-Math.min(...ys)-h/2])}
}
function pickAll(last=false){relocate=false;
 picked.clear()
 s.t.forEach((t,i)=>{if(visible[layerKey(t)]&&(!last||(s.last&&t.group===s.last)))picked.add(i)})
 draw()
}
function deletePicked(){
 if([...picked].some(i=>s.t[i].ticketLocked))return warn('มีโต๊ะที่ล็อกเลขบัตรอยู่');
 if(picked.size&&confirm('ลบ '+picked.size+' รายการที่เลือกหรือไม่?')){
  const t=s.t.filter((_,i)=>!picked.has(i))
  picked.clear();commit({...s,t});modeSet('move')
 }
}
function dragMany(d,dx,dy){
 if(d.i>=0){
  if(!picked.has(d.i)){picked.clear();picked.add(d.i);draw()}
  d.delta=[dx/d.a,dy/d.a]
  for(const i of picked){
   const t=s.t[i]
   const tr='translate('+(t.x+d.delta[0])+' '+(t.y+d.delta[1])+') rotate('+t.r+')'
   layer.querySelector('[data-i="'+i+'"]').setAttribute('transform',tr)
   layer.querySelector('[data-guide="'+i+'"]')?.setAttribute('transform',tr)
  }
 }else{
  const [x,y]=d.origin
  d.bounds=[x+Math.min(dx/d.a,0),y+Math.min(dy/d.a,0),Math.abs(dx/d.a),Math.abs(dy/d.a)]
  $('marquee')?.remove()
  const [l,t,w,h]=d.bounds
  layer.insertAdjacentHTML('beforeend','<rect id="marquee" x="'+l+'" y="'+t+'" width="'+w+'" height="'+h+'" stroke="#1562c1" fill="#1562c122" stroke-dasharray="4 2"/>')
 }
}
function endMany(d){
 if(d.delta){
  const t=s.t.map((a,i)=>picked.has(i)?{...a,x:a.x+d.delta[0],y:a.y+d.delta[1]}:a)
  if(allowed(t.filter((_,i)=>picked.has(i)),t.filter((_,i)=>!picked.has(i)))){const ids=[...picked];commit({...s,t});ids.forEach(i=>picked.add(i))}
 }else if(d.bounds){
  const [x,y,w,h]=d.bounds
  s.t.forEach((a,i)=>{if(visible[layerKey(a)]&&a.x>=x&&a.x<=x+w&&a.y>=y&&a.y<=y+h)picked.add(i)})
 }else if(d.i>=0){
  if(picked.has(d.i))picked.delete(d.i);else picked.add(d.i)
 }else picked.clear()
 draw()
}
function inside(x,y,poly,r){
 let odd=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j],u=c-a,v=d-b
  if((b>y)!=(d>y)&&x<a+(y-b)*u/v)odd=!odd
  const t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
  if((x-a-t*u)**2+(y-b-t*v)**2<r*r-1e-6)return false
 }
 return odd
}
function handle(){
 $('turn')?.remove()
 const t=s.t[sel]
 if(!t||t.c||mode!=='move'||!visible[layerKey(t)])return
 const u=1/svg.getScreenCTM().a,b=t.h*s.k/2
 layer.insertAdjacentHTML('beforeend','<g id="turn" transform="translate('+t.x+' '+t.y+') rotate('+t.r+')"><path d="M0 '+(-b)+'v'+(-34*u)+'" stroke="#153c77" stroke-width="'+(2*u)+'"/><g transform="translate(0 '+(-b-34*u)+') scale('+u+')" style="cursor:grab"><circle r="20" fill="transparent"/><circle r="14" fill="#184fa6" stroke="white" stroke-width="2"/><text y="6" text-anchor="middle" font-size="20" fill="white">↻</text></g></g>')
}
function turnDrag(d,e){
 const t=s.t[d.i],[x,y]=point(e)
 d.angle=(Math.round(Math.atan2(x-t.x,t.y-y)*180/Math.PI)+360)%360
 const tr='translate('+t.x+' '+t.y+') rotate('+d.angle+')'
 layer.querySelector('[data-i="'+d.i+'"]').setAttribute('transform',tr)
 $('turn').setAttribute('transform',tr)
 $('tip').textContent='หมุน '+d.angle+'°'
 layer.querySelector('[data-guide="'+d.i+'"]')?.setAttribute('transform',tr)
}
// Fit complete, aligned rectangular blocks. Only the last row may be short.
function roadRows(rows,count,cols){
 let best=[],width=0,missing=Infinity
 for(let n=Math.min(cols,count);n>0;n--){
  for(const start of rows.keys()){
   const run=rows[start]
   for(const col of run.keys()){
    if(run.size<n||!run.has(col+n-1))continue
    const items=[]
    for(let i=start;i<rows.length&&items.length<count;i++){
     const take=Math.min(n,count-items.length)
     let j=0
     while(j<take&&rows[i].has(col+j))j++
     if(j<take)break
     for(let m=0;m<take;m++)items.push(rows[i].get(col+m))
    }
    const short=(n-items.length%n)%n
    if(items.length>best.length||items.length===best.length&&(short<missing||short===missing&&n>width)){
     best=items;width=n;missing=short
    }
    if(items.length===count&&!short)return {items,width,missing}
   }
  }
 }
 return {items:best,width,missing}
}

function autoPlace(){
 const count=+$('qty').value,kind=$('target').value
 if(!Number.isInteger(count)||count<1||count>2000)return warn('กรอกจำนวน 1–2000 โต๊ะ')
 const v=values(-1);if(!v||v.kind)return
 if(kind==='draw'&&mode==='area')return warn('ปิดรูปและบันทึกก่อนจัดโต๊ะ')
 if(kind==='B'&&!$('roadZone'))return warn('เปิดแสดงโซน B ก่อน')
 const poly=kind==='A'?plaza:kind==='B'?Array.from($('roadZone').points,p=>[p.x,p.y]):s.p
 if(poly.length<3)return warn('วาดขอบเขตแล้วกดปิดรูปก่อน')
 const k=s.k,rad=((v.c?v.w:Math.hypot(v.w,v.h))+v.gap)*k/2


 const group=Date.now()
 function solve(objects,extraAngle=0){
 const rejected={back:0,width:0,buffer:0,object:0,table:0}
 const fixed=objects.filter(t=>t.kind!=='text').map(t=>({...geom(t,k),kind:t.kind,buffer:buffer(t)}))

 const angle=kind==='B'?Math.atan2(poly[80][1]-poly[0][1],poly[80][0]-poly[0][0])-Math.PI/2:extraAngle*Math.PI/180
 const cos=Math.cos(angle),sin=Math.sin(angle)
 const xs=poly.map(([x,y])=>x*cos+y*sin),ys=poly.map(([x,y])=>y*cos-x*sin)
 const l=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys)
 const dx=(v.w+v.gap)*k,dy=(v.h+v.gap)*k
 if(!(dx>0&&dy>0)||(right-l)/dx>30000||(bottom-top)/dy>30000||(right-l)*(bottom-top)/(dx*dy)>30000)return warn('ตรวจขนาดโต๊ะหรือมาตราส่วนก่อนจัด')
 let best=[],rowWidth=0,missing=Infinity
 const base=geom({...v,x:0,y:0,r:angle*180/Math.PI},k)
 for(const stagger of (v.c&&kind!=='B'?[true,false]:[false])){
  const step=dy*(stagger?Math.sqrt(.75):1)
  for(const off of [0,.25,.5,.75])for(const shift of [0,.5]){
   const items=[],rows=[]
   let row=0
   for(let b=top+rad+shift*step;b<=bottom-rad+.001;b+=step,row++){
    rows.push(new Map())
    const start=l+rad+((off+(stagger && row%2 ? .5 : 0))%1)*dx
    for(let a=start;a<=right-rad+.001;a+=dx){
     const x=a*cos-b*sin,y=a*sin+b*cos
     if(!inside(x,y,poly,rad))continue
     const g={...base,x:x/k,y:y/k}
     let reason=''
     for(const o of fixed){
      if(distance(g,o)<(o.kind?clearance(o,v.gap):Math.max(o.gap,v.gap))-1e-7)reason=o.kind?'object':'table'
      if(reason)break
     }
     if(reason){rejected[reason]++;continue}
     const item={...v,x,y,r:angle*180/Math.PI,group,zone:kind}
     items.push(item)
     rows[row].set(Math.round((a-start)/dx),item)
    }
   }
   if(kind==='B'){
    const plan=roadRows(rows,count,Math.min(40,Math.floor((right-l)/dx)+1))
    if(plan.items.length>best.length||plan.items.length===best.length&&(plan.missing<missing||plan.missing===missing&&plan.width>rowWidth)){
     best=plan.items;rowWidth=plan.width;missing=plan.missing
    }
   }else if(items.length>best.length)best=items
  }
 }
 const centerX=(l+right)/2,centerY=(top+bottom)/2
 const score=t=>Math.hypot(t.x*cos+t.y*sin-centerX,t.y*cos-t.x*sin-centerY)
 const chosen=new Set([...best].sort((a,b)=>score(a)-score(b)).slice(0,count))
 return {items:best.filter(t=>chosen.has(t)),rowWidth,missing,rejected,objects}
 }
 let result=solve(s.t)
 if(!result)return
 // Try the dominant edge for long, oblique hand-drawn footprints.
 if(kind==='draw'&&result.items.length<count){
  let longest=0,angle=0
  poly.forEach(([x,y],i)=>{
   const [u,w]=poly[(i+1)%poly.length],len=Math.hypot(u-x,w-y)
   if(len>longest){longest=len;angle=Math.atan2(w-y,u-x)*180/Math.PI}
  })
  for(const offset of [angle,angle+90]){
   const trial=solve(s.t,offset)
   if(trial&&trial.items.length>result.items.length)result=trial
  }
 }
 const {items,rowWidth,missing,objects}=result
 const used=new Set(s.t.map(t=>t.n))
 let n=v.n
 for(const [j,t] of items.entries()){while(used.has(n))n++;t.n=n++;if(v.ticketType)t.ticketNum=v.ticketNum+j}
 if(v.ticketType&&!ticketRangeOK(v.ticketType,v.ticketNum,items.length,s.t))return
 const message='ขอ '+count+' โต๊ะ • จัดได้ '+items.length+' โต๊ะ ('+items.length*v.seats+' ที่นั่ง)'+(count>items.length?' • ขาด '+(count-items.length)+' โต๊ะ':' • ครบตามจำนวน')

 if(!items.length)return alert(message+' ตรวจขนาดพื้นที่ ระยะเว้นรอบวัตถุ และรายการที่วางไว้')
 pending={items,group};page='review';mode='move';reveal('tables')
 $('reviewMsg').textContent=message+(rowWidth?' • แถวละ '+rowWidth+' โต๊ะ':'')+' • ตรวจทางเดินและสิ่งกีดขวางก่อนยืนยัน'
 draw()
 const X=poly.map(p=>p[0]),Y=poly.map(p=>p[1])
 box=[Math.min(...X)-25,Math.min(...Y)-25,Math.max(...X)-Math.min(...X)+50,Math.max(...Y)-Math.min(...Y)+50];view();window.scrollTo(0,0)
}
function estimate(){
 $('seats').disabled=!$('chairs').checked
 const g=+$('gap').value,w=+$('w').value,h=$('shape').value==='round'?w:+$('h').value
 $('estimate').textContent='เผื่อข้างละ '+(g/2).toFixed(2)+' ม. • พื้นที่จัดแถว '+((w+g)*(h+g)).toFixed(2)+' ตร.ม./โต๊ะ รวมระยะเผื่อ'
}
$('seatPanel').oninput=estimate
$('w').oninput=$('h').oninput=estimate
let timer
function warn(msg){
 $('notice').hidden=false;$('notice').textContent=msg
 clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,4100)
}
// Geometry in metres. Each rectangle uses two orthogonal local axes.
function geom(t,k){
 const a=t.r*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
 return {seats:t.seats,x:t.x/k,y:t.y/k,w:t.w/2,h:t.c?t.w/2:t.h/2,c:t.c,axes:[[u,v],[-v,u]],gap:t.gap??2,n:t.n}
}
function distance(a,b){
 const dx=b.x-a.x,dy=b.y-a.y
 if(a.c&&b.c)return Math.hypot(dx,dy)-a.w-b.w
 function point(x,y,r){
  const [u,v]=r.axes[0]
  return Math.hypot(Math.max(0,Math.abs(x*u+y*v)-r.w),Math.max(0,Math.abs(y*u-x*v)-r.h))
 }
 if(a.c)return point(dx,dy,b)-a.w
 if(b.c)return point(dx,dy,a)-b.w
 function extent(r,x,y){const [u,v]=r.axes[0];return r.w*Math.abs(x*u+y*v)+r.h*Math.abs(y*u-x*v)}
 const separation=Math.max(...a.axes.concat(b.axes).map(([x,y])=>Math.abs(x*dx+y*dy)-extent(a,x,y)-extent(b,x,y)))
 if(separation<=0)return separation
 let best=Infinity
 for(const [r,t] of [[a,b],[b,a]]){
  const [u,v]=r.axes[0]
  for(const x of [-r.w,r.w])for(const y of [-r.h,r.h])
   best=Math.min(best,point(r.x-t.x+x*u-y*v,r.y-t.y+x*v+y*u,t))
 }
 return best
}
function seating(t,k){
 if(t.kind)return ''
 const w=t.w*k,h=t.c?w:t.h*k,g=(t.gap??2)*k/2,n=t.seats||0
 let out='<rect pointer-events="none" x="'+(-w/2-g)+'" y="'+(-h/2-g)+'" width="'+(w+2*g)+'" height="'+(h+2*g)+'" rx="'+(t.c?w/2+g:g)+'" fill="#2875640c" stroke="#377e7666" stroke-dasharray="1 .8" stroke-width=".24"/>'
 if(!visible.clearance)out=''
 const size=Math.min(.4*k,(t.c?Math.PI*w:2*(w+h))*.76/n)
 for(let i=0;i<n;i++){
  let x,y,r=0
  if(t.c){
   r=i*360/n;const a=r*Math.PI/180
   x=(w/2+size*.65)*Math.sin(a);y=-(w/2+size*.65)*Math.cos(a)
  }else{
   let d=(i+.5)*2*(w+h)/n
   const sign=d<w+h?1:-1;d%=w+h
   x=sign*(d<w?d-w/2:w/2+size*.65)
   y=sign*(d<w?-h/2-size*.65:d-w-h/2)
  }
  out+='<rect class="seat" transform="translate('+x+' '+y+') rotate('+r+')" x="'+(-size/2)+'" y="'+(-size/2)+'" width="'+size+'" height="'+size+'" rx=".3" fill="#b47435" stroke="#fff" stroke-width=".16"/>'
 }
 return out
}
function place(replace=false){
 const old=replace?s.t.filter(t=>t.group===s.last):[]
 const rest=s.t.filter(t=>!old.includes(t))
 const count=+$('qty').value,cols=Math.min(count,+$('cols').value),gap=+$('gap').value
 if(!Number.isInteger(count)||count<1||count>2000||!Number.isInteger(+$('cols').value)||!Number.isInteger(cols)||cols<1||gap<0||!$('gap').value)return alert('กรอกจำนวน 1–2000 และจำนวนต่อแถวเป็นจำนวนเต็ม ระยะเว้นต้องไม่ติดลบ')
 const first=old.length?old[0].n:+$('num').value
 const v=values(-1,first,rest);if(!v)return
 if(!v.ticketType&&rest.some(t=>!t.kind&&t.n>=first&&t.n<first+count))return alert('ช่วงเลขซ้ำกับโต๊ะที่มีอยู่')
 const dx=(v.w+gap)*s.k,dy=((v.c?v.w:v.h)+gap)*s.k,rows=Math.ceil(count/cols)
 const width=cols*dx,height=rows*dy
 let x=old.length?old[0].x:box[0]+box[2]/2-(cols-1)*dx/2
 let y=old.length?old[0].y:box[1]+box[3]/2-(rows-1)*dy/2
 if(!indoor&&!old.length&&!rest.length&&box[2]===659){x=215-(cols-1)*dx/2;y=538-(rows-1)*dy/2}
 if(old.some(t=>t.ticketType))return warn('ชุดนี้มีเลขบัตรแล้ว ไม่สามารถจัดชุดใหม่ได้');
 if(old.length&&!confirm('จัดชุดล่าสุดใหม่ '+count+' โต๊ะ ตำแหน่งและขนาดที่แก้แยกไว้ในชุดนี้จะถูกจัดใหม่'))return
 const group=Date.now()
 if(v.ticketType&&!ticketRangeOK(v.ticketType,v.ticketNum,count,rest))return
 const items=Array.from({length:count},(_,i)=>({...v,n:(v.ticketType?v.n:first)+i,...(v.ticketType?{ticketNum:v.ticketNum+i}:{}),x:x+i%cols*dx,y:y+Math.floor(i/cols)*dy,r:0,group}))
 if(!allowed(items,rest))return
 reveal('tables')
 commit({...s,t:rest.concat(items),last:group})
 modeSet('move')
 box=[x-dx,y-dy,width+dx,height+dy];view();window.scrollTo(0,0)
}
function ruler(){
 const px=svg.getScreenCTM().a*s.k
 const m=[.1,.2,.5,1,2,5,10,20,50,100].filter(v=>v*px<=105).pop()
 $('scaleBar').hidden=!m
 if(m){$('scaleBar').style.width=m*px+'px';$('scaleBar').textContent=m+' ม.'}
}
window.addEventListener('resize',()=>{ruler();handle();if(mode==='area'||mode==='wire')draw()})
function fit(){box=indoor?[-15,-15,1230,1297]:[-12,-35,659,980];view()}
function view(){svg.setAttribute('viewBox',box.join(' '));ruler();handle();if(mode==='area'||mode==='wire')draw()}
function zoom(f){if(box[2]*f<45||box[2]*f>2400)return;box=box.map((v,i)=>i<2?v+box[i+2]*(1-f)/2:v*f);view()}
function nextNum(){return Math.max(0,...s.t.filter(t=>!t.kind).map(a=>a.n))+1}
const initialZone={loc:43,len:186,spanRoad:80,side:0,hide:false}
function zone(){return s.z||initialZone}
let preview
for(const input of document.querySelectorAll('#controls input')){
 input.oninput=()=>{preview={...zone(),[input.id]:+input.value,hide:false};draw()}
 input.onchange=()=>{if(preview){const z=preview;preview=null;commit({...s,z})}}
}
function roadZone(k){
 const z=preview||zone(),path=$('road2')
 for(const input of document.querySelectorAll('#controls input'))input.value=z[input.id]
 $('toggleZone').textContent=z.hide?'แสดงโซน':'ซ่อนโซน'
 $('zoneInfo').textContent=z.hide?'ซ่อนขอบเขตอยู่':('ยาว '+(z.len/k).toFixed(1)+' × กว้าง '+(z.spanRoad/k).toFixed(1)+' ม. ≈ '+Math.round(z.len*z.spanRoad/k/k)+' ตร.ม.')
 if(z.hide)return ''
 const start=145+(830-z.len)*z.loc/100,offset=(106-z.spanRoad)*z.side/200
 let left=[],right=[]
 for(let i=0;i<=80;i++){
  let d=start+z.len*i/80,p=path.getPointAtLength(d),q=path.getPointAtLength(d+1)
  let angle=Math.atan2(q.y-p.y,q.x-p.x)
  const edge=r=>[p.x+Math.sin(angle)*r,p.y-Math.cos(angle)*r]
  left.push(edge(offset-z.spanRoad/2));right.push(edge(offset+z.spanRoad/2))
 }
 return '<polygon id="roadZone" points="'+left.concat(right.reverse()).join(' ')+'" fill="#ffa63255" stroke="#b95212" stroke-width="2"/>'
}
function values(i,start=+$('num').value,list=s.t){
let n=start,w=+$('w').value,h=+$('h').value,c=$('shape').value=='round'
if(fixture()){
 const opts=options();if(!opts)return
 if(kind.startsWith('poly')){
  const sides=Array.from($('edges').querySelectorAll('input'),e=>+e.value)
  const result=polygon(sides)
  if(!result)return warn('ด้านต้องยาวกว่า 0 และด้านยาวสุดต้องสั้นกว่าผลรวมด้านอื่น')
  return {...opts,kind,sides,...result,label:$('label').value.trim()||names[kind],c:false,n:0,group:null}
 }
 if(w<=0||h<=0)return alert('กรอกขนาดเป็นเมตรมากกว่า 0')
 return {...opts,kind,label:$('label').value.trim()||names[kind],w,h,c:false,n:0,group:null}
}
const ticketType=i>=0?s.t[i]?.ticketType:$('createTicketType').value
 const ticketNum=n
 if(ticketType&&i>=0){if(s.t[i].ticketLocked&&ticketNum!==s.t[i].ticketNum)return warn('เลขบัตรถูกล็อก');if(!ticketRangeOK(ticketType,ticketNum,1,list.filter((_,j)=>j!==i)))return;n=s.t[i].n}
 else if(ticketType){if(!ticketRangeOK(ticketType,ticketNum,1,list))return;n=Math.max(0,...list.filter(t=>!t.kind).map(t=>t.n))+1}
 if(!Number.isSafeInteger(n)||n<1||list.some((a,j)=>i!=j&&a.n==n)||w<=0||(!c&&h<=0)){alert('ตรวจเลขโต๊ะซ้ำและขนาด ต้องเป็นค่าบวก');return}
const seats=$('chairs').checked?+$('seats').value:0,gap=+$('gap').value
if($('chairs').checked&&(!Number.isInteger(seats)||seats<1||seats>100))return warn('ระบุเก้าอี้ 1–100 ตัวต่อโต๊ะ')
if(!$('gap').value||gap<0)return warn('กรอกระยะขั้นต่ำเป็นเมตร')
return {n,w,h:c?w:h,c,seats,gap,kind:null,label:'',...(ticketType?{ticketType,ticketNum}:{})}}
function update(i,v){
 const old=s.t[i],item={...old,...v}
 const changed=['x','y','w','h','r','c','kind','buffer'].some(key=>old[key]!=item[key])||(old.gap??2)!==(item.gap??2)
 if(changed&&!allowed([item],s.t.filter((_,j)=>i!==j))){draw();return}commit({...s,t:s.t.map((a,j)=>i==j?{...a,...v}:a)});return true}
function removeTable(){if(s.t[sel]?.ticketLocked)return warn('โต๊ะนี้ล็อกเลขบัตรอยู่');if(!confirm('ลบรายการนี้หรือไม่?'))return;commit({...s,t:s.t.filter((a,i)=>i!=sel)});modeSet('move')}
function validOutline(p){
 const cross=([x,y],[a,b],[c,d])=>(a-x)*(d-y)-(b-y)*(c-x)
 const hit=(a,b,c,d)=>Math.max(a,b)>=Math.min(c,d)&&Math.max(c,d)>=Math.min(a,b)
 const n=p.length
 if(n<3||Math.abs(p.reduce((s,a,i)=>s+cross([0,0],a,p[(i+1)%n]),0))<.001)return false
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n]
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<.001)return false
  for(let j=i+2;j<n;j++){
   if(i===0&&j===n-1)continue
   const c=p[j],d=p[(j+1)%n]
   if(hit(a[0],b[0],c[0],d[0])&&hit(a[1],b[1],c[1],d[1])&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return false
  }
 }
 return true
}
function boundaryTap(x,y){
 const close=pts.length&&Math.hypot(x-pts[0][0],y-pts[0][1])*svg.getScreenCTM().a<=15
 if(close&&pts.length>=3)return finish()
 if(close&&pts.length===1)return
 pts.push([x,y])
}
function pickTables(){
 reveal('tables');picked.clear();relocate=false
 s.t.forEach((t,i)=>{if(!t.kind&&visible.tables)picked.add(i)})
 draw()
}
function selectNumbers(){
 reveal('tables')
 const start=+$('pickStart').value,count=+$('pickCount').value
 if(!Number.isSafeInteger(start)||start<1||!Number.isSafeInteger(count)||count<1)return warn('กรอกเลขเริ่มและจำนวนเต็มบวก')
 const list=s.t.map((t,i)=>({t,i})).filter(({t})=>!t.kind&&t.n>=start).sort((a,b)=>a.t.n-b.t.n).slice(0,count)
 if(list.length<count)return warn('มีเพียง '+list.length+' โต๊ะตั้งแต่เลข '+start+' ขึ้นไป')
 picked.clear();relocate=false
 list.forEach(({i})=>picked.add(i))
 draw()
}
function moveCenter(e){
 const [x,y]=point(e)
 let cx=0,cy=0
 for(const i of picked){cx+=s.t[i].x;cy+=s.t[i].y}
 relocate=false
 if(picked.size)endMany({delta:[x-cx/picked.size,y-cy/picked.size]})
 else draw()
}
function point(e){let {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [x,y]}
svg.onpointerdown=e=>{
if(drag)return
let i=!pending&&(mode=='move'||mode=='multi'||mode=='ticket')?Number(e.target.closest('[data-i]')?.dataset.i??-1):-1
if(e.target.closest('#turn')){
 svg.setPointerCapture(e.pointerId);drag={id:e.pointerId,i:sel,turn:true};return
}
svg.setPointerCapture(e.pointerId)
drag={origin:point(e),id:e.pointerId,i,x:e.clientX,y:e.clientY,b:box.slice(),a:svg.getScreenCTM().a}}
svg.onpointermove=e=>{
let d=drag;if(!d||d.id!=e.pointerId)return
if(d.turn)return turnDrag(d,e)
let dx=e.clientX-d.x,dy=e.clientY-d.y
if(!d.moved&&Math.hypot(dx,dy)<4)return
d.moved=true
if(mode==="ticket"){box[0]=d.b[0]-dx/d.a;box[1]=d.b[1]-dy/d.a;view();return}
if(mode==="multi"&&relocate)return
if(mode==="multi")return dragMany(d,dx,dy)
if(d.i>=0){
 const t=s.t[d.i]
 d.pos={x:t.x+dx/d.a,y:t.y+dy/d.a}
 const tr='translate('+d.pos.x+' '+d.pos.y+') rotate('+t.r+')'
 layer.querySelector('[data-i="'+d.i+'"]').setAttribute('transform',tr)
 if(sel===d.i)$('turn')?.setAttribute('transform',tr)
 layer.querySelector('[data-guide="'+d.i+'"]')?.setAttribute('transform',tr)
}
else{box[0]=d.b[0]-dx/d.a;box[1]=d.b[1]-dy/d.a;view()}}
svg.onpointercancel=()=>{drag=null;draw()}
svg.onpointerup=e=>{
if(!drag||drag.id!=e.pointerId)return
if(drag.turn){const d=drag;drag=null;if(d.angle!=null)update(d.i,{r:d.angle});else draw();return}
if(mode==="ticket"){const d=drag;drag=null;if(!d.moved&&d.i>=0&&!s.t[d.i].kind){if(picked.has(d.i))picked.delete(d.i);else picked.add(d.i)}draw();return}
if(mode==="multi"&&relocate){drag=null;return moveCenter(e)}
if(mode==="multi"){let d=drag;drag=null;return endMany(d)}
let {i,pos,moved}=drag;drag=null
let [x,y]=point(e)

if(i>=0){
 if(pos)update(i,pos)
 const t=s.t[i];begin(t.kind||(t.c?'round':'rect'),i);return
}
if(moved)return
if(pending)return
if(mode==='add'){
 const v=values(-1);if(!v)return
 const item={...v,x,y,r:0}
 if(!allowed([item],s.t))return
 commit({...s,t:[...s.t,item]})
 if(v.kind){begin(v.kind,s.t.length-1);return}
 remaining--
 if(!remaining)return go('home')
 $('num').value=(v.ticketType?v.ticketNum:v.n)+1
 while(s.t.some(t=>v.ticketType?t.ticketType===v.ticketType&&t.ticketNum===+$('num').value:t.n===+$('num').value))$('num').stepUp()
}
else if(mode==='wire')pts.push([x,y])
else if(mode=='measure'){if(pts.length===2)pts=[];pts.push([x,y])}
else if(mode=='area')boundaryTap(x,y)
else if(mode=='scale'){if(!pts.length)pts.push([x,y]);else{let dist=Math.hypot(x-pts[0][0],y-pts[0][1]),m=+prompt('ระยะจริงระหว่างสองจุด (เมตร)');if(m>0&&dist>0&&isFinite(m)&&s.t.every((t,i)=>allowed([t],s.t.slice(0,i),dist/m)))commit({...s,k:dist/m});modeSet('move')}}
else modeSet('move')
draw()}
function buffer(t){return t.buffer??(t.kind==='stage'?10:0)}
function clearance(t,g){return t.kind==='stage'?buffer(t):buffer(t)+g/2}
function allowed(items,rest,k=s.k){
 const fixed=rest.filter(t=>t.kind!=='text').map(t=>[t,geom(t,k)])
 for(const t of items){
  if(t.kind==='text')continue
  const a=geom(t,k)
  for(const [o,b] of fixed){
   if(o.kind&&t.kind)continue
   const min=t.kind?clearance(t,b.gap):o.kind?clearance(o,a.gap):Math.max(a.gap,b.gap)
   if(distance(a,b)<min-1e-7){
    warn((t.kind?t.label:'โต๊ะ '+t.n)+' ใกล้ '+(o.kind?o.label:'โต๊ะ '+o.n)+' เกินไป • ต้องเว้น '+min+' ม.');return false
   }
  }
 }
 return true
}
function covers(t,p){
 const r=t.r*Math.PI/180,x=p.x-t.x,y=p.y-t.y,d=Math.hypot(x,y)/s.k
 return d>=(t.near||0)&&d<=t.reach&&Math.abs(Math.atan2(x*Math.cos(r)+y*Math.sin(r),y*Math.cos(r)-x*Math.sin(r)))<=t.spread*Math.PI/360
}
function decor(t,i){
 const k=s.k,a=t.w*k/2,b=t.h*k/2,d=buffer(t)*k
 let path=''
 if(visible.clearance&&d)path+='<rect x="'+(-a-d)+'" y="'+(-b-d)+'" width="'+(2*a+2*d)+'" height="'+(2*b+2*d)+'" rx="'+d+'" stroke="#b24a29" stroke-dasharray="4 3" stroke-width="1" fill="#dc471311"/>'
 if(t.kind==='lamp'&&t.reach)path+='<circle r="'+t.reach*k+'" fill="#f9ce4b44" stroke="#c08d21"/>'
 if(t.spread&&visible[t.kind==='led'?'screen':'sound']){
  const arc=radius=>Array.from({length:73},(_,j)=>{
   const r=(j/72-.5)*t.spread*Math.PI/180
   return [Math.sin(r)*radius*k,Math.cos(r)*radius*k]
  })
  const color=t.kind==='led'?'#2563eb':'#9333ea'
  path+='<polygon points="'+arc(t.reach).concat(arc(t.near||0).reverse()).join(' ')+'" fill="'+color+'29" stroke="'+color+'" stroke-width=".9"/>'
 }
 return path?'<g data-guide="'+i+'" pointer-events="none" transform="translate('+t.x+' '+t.y+') rotate('+t.r+')">'+path+'</g>':''
}
function renderItem(t,i,k){
 if(!visible[layerKey(t)])return ''
 const a=t.w*k/2,b=t.c?a:t.h*k/2
 const text=t.kind?t.label||names[t.kind]:visible.numbers?(t.ticketType?t.ticketType+t.ticketNum:t.n):''
 const label=String(text).replace(/[&<>]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[ch]))
 const color=picked.has(i)||sel===i?'#cb5423':i>=s.t.length?'#176bca':t.kind?t.color||defaultColor(t.kind):(ticketColors[t.ticketType]||'#13685f')
 const shape=t.vertices?'<polygon points="'+t.vertices.map(([x,y])=>[x*k,y*k]).join(' ')+'" fill="'+color+'"/>':'<rect x="'+(-a)+'" y="'+(-b)+'" width="'+2*a+'" height="'+2*b+'" rx="'+(t.c?a:.25)+'" fill="'+(t.kind==='text'?'transparent':color)+'"/>'
 const f=t.spread?Math.max(3.5,Math.min(7,a)):Math.min(b*1.2,a*2/(String(text).length*.7||1))
 const arrow=t.spread?'<path d="M-2 '+(b+1)+'h4l-2 4Z" fill="'+color+'"/>':''
 const hit=t.kind?'<circle r="'+Math.min(12/svg.getScreenCTM().a,Math.max(a,b)+6/svg.getScreenCTM().a)+'" fill="transparent"/>':''
 return '<g data-i="'+i+'" transform="translate('+t.x+' '+t.y+') rotate('+t.r+')">'+hit+seating(t,k)+shape+arrow+'<text text-anchor="middle" dominant-baseline="central" fill="'+(t.spread||t.kind==='text'?color:color===ticketColors.VIP?'#292929':'white')+'" font-size="'+f+'" transform="'+(t.spread?'translate(0 '+(-b-f)+') ':'')+'rotate('+(t.kind==='text'?0:-t.r)+')">'+label+'</text></g>'
}
function draw(){
 menu();ruler()
 $('outdoor').style.display=!indoor&&visible.base?'':'none'
 $('indoor').style.display=indoor&&visible.base?'':'none'
 const k=s.k,p=mode==='area'?pts:s.p
 const area=Math.abs(p.reduce((sum,[x,y],i)=>{const [a,b]=p[(i+1)%p.length];return sum+x*b-y*a},0))/2/k/k
 const all=pending?s.t.concat(pending.items):s.t
 const tables=all.filter(t=>!t.kind)
 const lines=visible.power?s.wires.map(w=>'<polyline points="'+w.join(' ')+'" fill="none" stroke="#c02547" stroke-width="2"/>').join(''):''
 const boundary=p.length?'<polygon points="'+p.join(' ')+'" fill="#20b49618" stroke="#198779" stroke-width="1.6"/>':''
 const trace=pts.length?'<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+(mode==='wire'?'#c02547':'#138879')+'" stroke-width="2"/>':''
 const radius=5/svg.getScreenCTM().a
 if(page==='form'&&step==='auto'&&$('target').value==='draw'&&area)$('planDetails').textContent+=' · พื้นที่ '+area.toFixed(1)+' ตร.ม.'
 layer.innerHTML=(indoor?'':roadZone(k))+(!indoor&&page==='form'&&step==='auto'&&$('target').value==='A'?'<polygon points="'+plaza.join(' ')+'" fill="#0989760a" stroke="#398679" stroke-dasharray="6 4"/>':'')+boundary+lines+
 all.map((t,i)=>t.kind&&visible[layerKey(t)]?decor(t,i):'').join('')+
 all.map((t,i)=>renderItem(t,i,k)).join('')+trace+pts.map(([x,y],i)=>'<circle fill="'+(i?'#dc5922':'#137569')+'" cx="'+x+'" cy="'+y+'" r="'+(i?radius:radius*1.45)+'"/>').join('')
 handle()
 const totals=tables.length+' โต๊ะ · '+tables.reduce((a,t)=>a+(t.seats||0),0)+' ที่นั่ง'
 $('totals').textContent=totals
 $('stats').textContent=totals+' · '+(all.length-tables.length)+' วัตถุ\nหน้าโต๊ะ '+tables.reduce((a,t)=>a+(t.c?Math.PI*t.w*t.w/4:t.w*t.h),0).toFixed(1)+' ตร.ม. · รวมช่องจัดแถว '+tables.reduce((a,t)=>a+(t.w+(t.gap??2))*((t.c?t.w:t.h)+(t.gap??2)),0).toFixed(1)+' ตร.ม.\nพื้นที่วาด '+area.toFixed(1)+' ตร.ม.'
 const length=s.wires.reduce((a,w)=>a+lengthM(w),0)
 $('avStats').textContent='กำลังไฟที่ระบุ '+s.t.reduce((a,t)=>a+(t.watts||0),0).toLocaleString('th-TH')+' วัตต์ · สายไฟ '+length.toFixed(1)+' ม.\n'+s.t.filter(t=>t.spread).map(t=>t.label+' · '+tables.filter(p=>covers(t,p)).length+' โต๊ะในมุมโดยประมาณ').join('\n')
 $('wires').innerHTML=s.wires.map((w,i)=>'<p>สาย '+(i+1)+' · '+lengthM(w).toFixed(1)+' ม. <button onclick="deleteWire('+i+')">ลบ</button></p>').join('')
 $('tip').textContent={multi:relocate?'แตะตำแหน่งกลางกลุ่มใหม่':'เลือก '+picked.size+' ชิ้น · ลากเพื่อย้าย',move:pending?'ตัวอย่างสีฟ้า · ยังไม่บันทึก':sel>=0?'ลากเพื่อย้าย · ลาก ↻ เพื่อหมุน':'แตะเพื่อแก้ไข · ลากเพื่อย้าย',measure:pts.length===2?'ระยะ '+lengthM(pts).toFixed(2)+' ม.':'แตะสองจุดเพื่อวัดระยะ',area:'แตะเพิ่มจุด · แตะจุดแรกเพื่อปิดรูป',wire:'แตะแนวสายไฟทีละจุด',add:'แตะเพื่อวาง'+(names[kind]||'โต๊ะ '+$('num').value),scale:'แตะจุดต้นและปลายของระยะที่ทราบ' ,ticket:'แตะเลือกโต๊ะ · ลากเพื่อเลื่อนผัง'}[mode]
 $('scaleInfo').textContent=(k===referenceScale?indoor?'ใช้สเกลจากเว็บผังเดิม 9 หน่วยต่อเมตร':'อิงลายวงกลม 72 ฟุต':'ตั้งระยะเอง')+' · ควรวัดจริงก่อนใช้งาน'
}
function deleteWire(i){if(confirm('ลบสายนี้หรือไม่?'))commit({...s,wires:s.wires.filter((_,j)=>j!==i)})}
function validate(v){
 const valid=p=>Array.isArray(p)&&p.every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite))
 if(v.map!==2||!(v.k>0)||!Number.isFinite(v.k)||!valid(v.p)||!Array.isArray(v.t))throw Error()
 v.wires??=[]
 if(!Array.isArray(v.wires)||!v.wires.every(valid))throw Error()
 for(const t of v.t){
  if(![t.x,t.y,t.w,t.h,t.n,t.r].every(Number.isFinite)||t.w<=0||t.h<=0||typeof t.c!=='boolean'||(t.kind!=null&&!Object.hasOwn(names,t.kind)))throw Error()
  for(const f of ['buffer','reach','near','spread','watts','gap','mount','height','pitch'])if(t[f]!=null&&(!Number.isFinite(t[f])||t[f]<0))throw Error()
  if(t.seats!=null&&(!Number.isInteger(t.seats)||t.seats<0||t.seats>100))throw Error()
  if(t.color&&(typeof t.color!=='string'||!/^#[0-9a-f]{6}$/i.test(t.color)))throw Error()
  if(t.ticketType!=null&&(!Object.hasOwn(ticketColors,t.ticketType)||!Number.isSafeInteger(t.ticketNum)||t.ticketNum<1||t.kind))throw Error();
  if(t.ticketLocked!=null&&typeof t.ticketLocked!=='boolean')throw Error();
  delete t.vertices
  if(t.kind?.startsWith('poly')){
   if(!Array.isArray(t.sides)||t.sides.length!==+t.kind.slice(4)||!polygon(t.sides))throw Error()
   Object.assign(t,polygon(t.sides))
  }
 }
 if(v.z&&(![v.z.loc,v.z.len,v.z.spanRoad,v.z.side].every(Number.isFinite)||v.z.len<10||v.z.len>830||v.z.spanRoad<5||v.z.spanRoad>106||v.z.loc<0||v.z.loc>100||Math.abs(v.z.side)>100))throw Error()
 return v
}
function saveFile(){
 if(pending)return warn('กดยืนยันวางก่อนบันทึกไฟล์')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...s,site:indoor?'in':'out'})],{type:'application/json'}))
 a.download=indoor?'shrine-inside.json':'shrine-outside.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('file').onchange=async e=>{
 try{
  const plan=validate(JSON.parse(await e.target.files[0].text()))
  if(!confirm('แทนที่ผัง'+(plan.site==='in'?'ภายใน':'ภายนอก')+' ด้วยไฟล์นี้หรือไม่?'))return
  changeSite(plan.site==='in');commit(plan);$('target').value=indoor||s.p.length?'draw':'A';go('home');fit()
 }catch{alert('เปิดไฟล์ไม่ได้ โปรดเลือกไฟล์ผัง JSON ของแอปนี้')}finally{e.target.value=''}
}

$('target').onchange=draw
function ticketRangeOK(type,start,count,list){if(!Number.isSafeInteger(start)||start<1||!Number.isSafeInteger(start+count-1)||list.some(t=>t.ticketType===type&&t.ticketNum>=start&&t.ticketNum<start+count)){warn('ตรวจช่วงเลขบัตร: ต้องเป็นเลขบวกและไม่ซ้ำในประเภทเดียวกัน');return false}return true}
const createTicketBox=document.createElement('label');createTicketBox.id='createTicketBox';createTicketBox.innerHTML='ประเภทโต๊ะ<select id="createTicketType"><option value="">ทั่วไป</option><option>VVIP</option><option>VIP</option><option>K</option></select>';$('numberBox').before(createTicketBox);$('createTicketType').onchange=()=>{const z=$('createTicketType').value;$('num').value=z?Math.max(0,...s.t.filter(t=>t.ticketType===z).map(t=>t.ticketNum))+1:nextNum();draw()}
const ticketColors={VVIP:'#c62828',VIP:'#f4cf35',K:'#164b85'}
const ticketPanel=document.createElement('div')
ticketPanel.id='ticketPanel';ticketPanel.hidden=true
ticketPanel.innerHTML='<h2>โหมดเปลี่ยนประเภทโต๊ะ</h2><p id="ticketSummary"></p><p id="ticketCount"></p><small>แตะเลือกโต๊ะบนผังโดยตรง ลากเพื่อเลื่อนผัง เลขบัตรแยกจากเลขโต๊ะเดิม</small><div class="line"><label>ประเภท<select id="ticketType"><option>VVIP</option><option>VIP</option><option>K</option></select></label><label>เลขเริ่ม (เว้นว่าง = ต่อท้าย)<input id="ticketStart" type="number" min="1" placeholder="อัตโนมัติ"></label></div><div class="line"><button class="primary" id="ticketApply">เปลี่ยนประเภท / เลขบัตร</button><button id="ticketLock">ล็อกเลขบัตร</button><button id="ticketUnlock">ปลดล็อก</button><button onclick="picked.clear();draw()">ล้างที่เลือก</button><button onclick="go(\'home\')">ออกจากโหมด</button></div>'
$('desk').append(ticketPanel)
const ticketButton=document.createElement('button');ticketButton.textContent='ประเภท / เลขบัตรโต๊ะ';ticketButton.onclick=()=>{go('home');mode='ticket';reveal('tables');reveal('numbers');draw()}
document.querySelector('nav').append(ticketButton)
$('ticketApply').onclick=()=>{
 const ids=[...picked];if(!ids.length)return
 if(ids.some(i=>s.t[i].ticketLocked))return warn('มีโต๊ะที่ล็อกเลขบัตรอยู่ กรุณายกเลิกการเลือก')
 const type=$('ticketType').value,raw=$('ticketStart').value
 const used=new Set(s.t.filter((t,i)=>!ids.includes(i)&&t.ticketType===type).map(t=>t.ticketNum))
 let n=raw===''?Math.max(0,...used)+1:Number(raw)
 if(!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(n+ids.length))return warn('ตรวจเลขเริ่ม')
 if(ids.some((_,j)=>used.has(n+j)))return warn('ช่วงเลขบัตรซ้ำ กรุณาเปลี่ยนเลขเริ่ม')
 if(!confirm('กำหนด '+type+n+' ถึง '+type+(n+ids.length-1)+' จำนวน '+ids.length+' โต๊ะ ตามลำดับที่เลือก?'))return
 const nums=new Map(ids.map((i,j)=>[i,n+j]))
 picked.clear();commit({...s,t:s.t.map((t,i)=>nums.has(i)?{...t,ticketType:type,ticketNum:nums.get(i)}:t)})
}
function ticketLock(value){
 if(!picked.size)return
 if(value&&[...picked].some(i=>!s.t[i].ticketType))return warn('กำหนดเลขบัตรก่อนล็อก')
 if(!confirm(value?'ล็อกเลขบัตรที่เลือก?':'ปลดล็อกเลขบัตรที่เลือก?'))return
 const t=s.t.map((t,i)=>picked.has(i)?{...t,ticketLocked:value}:t);picked.clear();commit({...s,t})
}
$('ticketLock').onclick=()=>ticketLock(true)
$('ticketUnlock').onclick=()=>ticketLock(false)
changeSite(false)
