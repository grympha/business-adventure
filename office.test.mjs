import test from 'node:test';import assert from 'node:assert/strict';
import {createCompany,forecast,hire,reassign,normalize,endMonth,offices,depts} from './engine.js';
import {officeFloor,roomArtwork,departmentState,departmentSummary,employeeStatus} from './office-view.js';
import {makeBackup,readBackup} from './backup.js';
const s0=(id='software')=>createCompany({name:'HQ QA',industry:id,seed:123,capital:100000});
test('six unique architectural scenes display actual assigned people and real tier limits',()=>{
 for(let tier=0;tier<offices.length;tier++){
  const s=s0();s.office=tier;const r=forecast(s),before=JSON.stringify(s),h=officeFloor(s,r,{room:'ops'});
  assert.equal((h.match(/class="room office-room /g)||[]).length,6);assert.equal((h.match(/data-occupied="true"/g)||[]).length,s.employees.length);assert(h.includes(offices[tier].name));assert(h.includes(s.employees.length+' / '+offices[tier].seats));assert(h.includes('TIER '+(tier+1)+' / 4'));assert.equal(JSON.stringify(s),before);
  assert.equal(new Set(depts.map(d=>roomArtwork(departmentState(s,r,d),tier))).size,6);
 }
});
test('large office preview is bounded and every employee is still individually manageable in roster',()=>{
 const s=s0();s.office=3;for(let n=0;n<50;n++)assert(hire(s,'ops'));
 const r=forecast(s),d=depts.find(d=>d.id==='ops'),x=departmentState(s,r,d),h=officeFloor(s,r,{room:'ops'});
 assert.equal(x.team.length,51);assert(h.includes('View all 51 Operations employees'));assert.equal((h.match(/data-occupied="true"/g)||[]).length,7);
 const roster=departmentSummary(s,r,d,x.team[0].id);for(const e of x.team)assert(roster.includes('data-employee="'+e.id+'"'));assert.equal((roster.match(/draggable="true"/g)||[]).length,x.team.length);
 assert.equal((officeFloor({...s,closed:true},r).match(/draggable="true"/g)||[]).length,0);
});
test('no-ops, asset constraints and retention warnings have honest, explicit indicators',()=>{
 const s=s0('mamak');s.demand=10000;for(let i=0;i<3;i++)hire(s,'ops');const r=forecast(s);assert.equal(r.hqBottleneck.kind,'assets');const d=depts.find(d=>d.id==='ops');assert.equal(departmentState(s,r,d).label,'Limited by tables');assert.match(officeFloor(s,r),/Review operating assets/);
 s.employees=s.employees.filter(e=>e.department!=='ops');const no=forecast(s);assert.equal(departmentState(s,no,d).tone,'critical');assert.equal(no.hqSold,0);assert.match(officeFloor(s,no),/No delivery capacity/);
 const e=s.employees[0];e.risk={reason:'pay',since:s.month,months:1};assert.equal(employeeStatus(e,40).label,'Retention warning');assert.match(officeFloor(s,forecast(s)),/1 retention warning/);
 assert.match(officeFloor(s,forecast(s),{running:true}),/office-scene scene-active/);assert.doesNotMatch(officeFloor(s,forecast(s),{running:false}),/office-scene scene-active/);
});
test('render-only HQ changes do not modify simulation or backup payload',async()=>{
 const s=s0();endMonth(s);const before=JSON.stringify(s),f=forecast(s);officeFloor(s,f,{room:'finance',selected:3,running:true});departmentSummary(s,f,depts[3],3);assert.equal(JSON.stringify(s),before);assert.deepEqual(forecast(s),f);const backup=await readBackup(await makeBackup(s));assert.deepEqual(backup.history,s.history);assert.deepEqual(backup.economy,s.economy);
});
test('actual app entry point: department selection and employee inspection are not save mutations; transfer updates real staffing',async()=>{
 const ids=new Map(),s=s0(),data=new Map([['business-adventure-v1',JSON.stringify(s)]]);
 function element(){return {dataset:{},style:{},attrs:{},events:{},classList:{toggle(){},add(){},remove(){}},addEventListener(k,f){this.events[k]=f},getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true},scrollIntoView(){this.scrolled=true},querySelectorAll(){return []}}}
 const look=id=>{if(!ids.has(id))ids.set(id,element());return ids.get(id)},app=look('#app');
 globalThis.document={events:{},documentElement:{lang:'en'},querySelector:look,querySelectorAll:()=>[],getElementById:id=>look('#'+id),body:{classList:{toggle(){}}},addEventListener(k,f){this.events[k]=f},hidden:false};
 globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};
 globalThis.window={addEventListener(){},dispatchEvent(){},matchMedia:()=>({matches:false})};Object.defineProperty(globalThis,'navigator',{value:{onLine:false},configurable:true});globalThis.matchMedia=()=>({matches:true,addEventListener(){}});globalThis.scrollTo=()=>{};globalThis.confirm=()=>true;
 await import('./app.js');const click=dataset=>document.events.click({target:{closest:q=>q==='#account-menu'?null:q==='button'?{disabled:false,dataset}:null}});const read=()=>data.get('business-adventure-v1');
 const before=read(),e=s.employees.find(e=>e.department==='ops');click({roomSelect:'ops'});assert.equal(read(),before);assert.match(app.innerHTML,/SELECTED DEPARTMENT<\/div><h2>Operations/);assert(look('#department-panel').focused);
 click({employee:String(e.id)});assert.equal(read(),before);assert.match(app.innerHTML,/Transfer to department/);assert(look('.employee-details').focused);
 app.events.change({target:{dataset:{transfer:String(e.id)},value:'finance',hasAttribute:()=>false}});let after=JSON.parse(read());assert.equal(after.employees.find(x=>x.id===e.id).department,'finance');assert.equal(after.month,1);assert.match(app.innerHTML,/No delivery capacity/);
 const token={dataset:{employee:String(e.id)}};const room={dataset:{room:'ops'}};app.events.dragstart({target:{closest:q=>q==='[data-employee][draggable]'?token:null},dataTransfer:{setData(){}}});app.events.drop({target:{closest:q=>q==='[data-room]'?room:null},preventDefault(){}});after=JSON.parse(read());assert.equal(after.employees.find(x=>x.id===e.id).department,'ops');assert.match(app.innerHTML,/Employee transferred to Operations/);
});
