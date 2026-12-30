import test from 'node:test';
import assert from 'node:assert/strict';
import {createCompany,industries,endMonth,forecast,hire,setPlan,normalize} from './engine.js';
import {ceoReport} from './ceo-report.js';
import {ceoReportView,ceoReportBanner} from './ceo-report-view.js';
import {makeBackup,readBackup} from './backup.js';
import {pack,unpack} from './game-adapter.js';
const create=(industry='software')=>createCompany({name:'Briefing QA',industry,seed:123});
test('all industries reconcile profit drivers and cash bridge across actual closes',()=>{
 for(const industry of Object.keys(industries)){
  const s=create(industry),a=endMonth(s);
  const first=ceoReport(s,1);assert.equal(first.prior,undefined);assert.equal(first.cashBridge.start,65000);assert.equal(first.cashBridge.transactions,0);assert.equal(first.drivers.length,0);assert.equal(first.cashBridge.closing,a.cash);assert(first.snapshot);
  assert(hire(s,'ops'));setPlan(s,'price',s.plan.price+1);setPlan(s,'marketing',s.plan.marketing+500);
  const b=endMonth(s),r=ceoReport(s,2);assert.equal(r.prior,a);
  assert.equal(r.cashBridge.transactions,-700);assert.equal(r.cashBridge.start+r.cashBridge.transactions+r.cashBridge.profit+r.cashBridge.repayment+r.cashBridge.invoiceAdjustment,b.cash);
  assert.equal(r.drivers.reduce((n,v)=>n+v.amount,0),b.profit-a.profit);assert.equal(r.delta,b.profit-a.profit);
  assert.equal(r.snapshot.hqStaff,s.employees.length);assert.equal(r.snapshot.price,s.plan.price);
  assert.match(ceoReportView(s,2),/Month 2 CEO report/);assert.match(ceoReportView(s,2),/Largest operating expenses/);assert.match(ceoReportView(s,2),/Month 1/);assert.match(ceoReportView(s,2),/Net profit change/);
 }
});
test('report is a pure historic view even after current price, staffing and cash change',()=>{
 const s=create();endMonth(s);const report=JSON.stringify(ceoReport(s,1)),html=ceoReportView(s,1);
 setPlan(s,'price',700);hire(s,'ops');s.cash=444444;s.satisfaction=99;s.employees[0].risk={reason:'pay',since:s.month};assert.equal(JSON.stringify(ceoReport(s,1)),report);assert.equal(ceoReportView(s,1),html);
});
test('no-staff loss and asset bottleneck recommend appropriate sections',()=>{
 const s=create();s.employees=[];const r=endMonth(s),x=ceoReport(s,1);assert.equal(r.hqSold,0);assert.equal(x.status,'Action required');assert(x.issues.some(i=>i.title==='No HQ delivery capacity'&&i.tab==='hr'));assert(x.issues.some(i=>i.title==='Operating loss'));assert.match(ceoReportBanner(s),/operating loss/);
 const m=create('mamak');m.demand=22000;for(let i=0;i<3;i++)hire(m,'ops');assert.equal(forecast(m).hqBottleneck.kind,'assets');endMonth(m);const a=ceoReport(m,1);assert(a.issues.some(i=>i.tab==='sector'&&i.title.includes('assets')));
});
test('legacy and discontinuous records retain data and never infer missing historic details',()=>{
 const s=create();endMonth(s);endMonth(s);delete s.history[0].ceo;delete s.history[1].ceo;const h=JSON.stringify(s.history);const n=normalize(s);assert.equal(JSON.stringify(n.history),h);assert.equal(ceoReport(n,1).snapshot,null);assert.match(ceoReportView(n,1),/Older ledger/);
 n.history.shift();const r=ceoReport(n,2);assert.equal(r.cashBridge.start,null);assert.equal(r.cashBridge.transactions,null);assert.equal(r.drivers.length,0);assert.match(ceoReportView(n,2),/No previous closed month/);assert.doesNotMatch(ceoReportView(n,2),/NaN|undefined/);
});
test('new report metadata and old ledger survive backup and cloud round-trip',async()=>{
 const s=create();endMonth(s);delete s.history[0].ceo;endMonth(s);
 const restored=await readBackup(await makeBackup(s));assert.deepEqual(restored.history,s.history);
 const wire=await pack({getItem:()=>JSON.stringify(s)});const unpacked=await unpack(wire.text);assert.deepEqual(unpacked.state.history,s.history);assert.equal(wire.hash,unpacked.hash);
});
test('new report is optional, forecast unchanged, selects historical actual statements',()=>{
 const s=create();assert.equal(ceoReportBanner(s),'');assert.match(ceoReportView(s,null),/First report awaits/);const f=forecast(s),r=endMonth(s);for(const key of ['revenue','profit','cash','expenses','sold'])assert.equal(f[key],r[key]);
});
test('real app entry point: close, open briefing, select older month, recommendation navigation, no mutation',async()=>{
 const ids=new Map(),s=create('mamak');s.demand=10000;
 const data=new Map([['business-adventure-v1',JSON.stringify(s)]]);
 function element(){return {dataset:{},style:{},attrs:{},events:{},classList:{toggle(){},add(){},remove(){}},addEventListener(k,f){this.events[k]=f},getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true},scrollIntoView(){},querySelectorAll(){return []}}}
 const look=id=>{if(!ids.has(id))ids.set(id,element());return ids.get(id)},app=look('#app');
 globalThis.document={events:{},documentElement:{lang:'en'},querySelector:look,querySelectorAll:()=>[],getElementById:id=>look('#'+id),body:{classList:{toggle(){}}},addEventListener(k,f){this.events[k]=f},hidden:false};
 globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};
 globalThis.window={addEventListener(){},dispatchEvent(){},matchMedia:()=>({matches:false})};Object.defineProperty(globalThis,'navigator',{value:{onLine:false},configurable:true});
 const viewport={matches:true,addEventListener(){}};globalThis.matchMedia=()=>viewport;globalThis.scrollTo=()=>{};globalThis.confirm=()=>true;
 await import('./app.js');
 const click=dataset=>document.events.click({target:{closest:q=>q==='#account-menu'?null:q==='button'?{disabled:false,dataset}:null}});
 const read=()=>data.get('business-adventure-v1'),state=()=>JSON.parse(read());
 click({act:'tick'});assert.equal(state().month,2);assert.match(app.innerHTML,/MONTH 1 · CEO BRIEFING/);assert.match(app.innerHTML,/data-ceo-report="1"/);
 const old=read();click({ceoReport:'1'});assert.equal(read(),old);assert.match(app.innerHTML,/Month 1 CEO report/);assert.match(app.innerHTML,/Month 1 financial statement/);
 assert.match(app.innerHTML,/data-tab="hq"/);assert(look('#ceo-month-report').focused);
 click({tab:'hq'});assert.equal(read(),old);assert.match(app.innerHTML,/INTERACTIVE OFFICE/);
 click({act:'tick'});assert.equal(state().month,3);const after=read();click({ceoReport:'2'});assert.match(app.innerHTML,/Month 2 CEO report/);assert.match(app.innerHTML,/Net profit change/);assert.match(app.innerHTML,/Month 2 financial statement/);
 click({ceoReport:'1'});assert.match(app.innerHTML,/Month 1 CEO report/);assert.match(app.innerHTML,/Month 1 financial statement/);assert.doesNotMatch(app.innerHTML,/Month 2 financial statement/);assert.equal(read(),after);
 viewport.matches=false;click({ceoReport:'2'});assert.match(app.innerHTML,/Month 2 CEO report/);assert.equal(read(),after);
 click({ceoReport:'999'});assert.equal(read(),after);assert.match(app.innerHTML,/Month 2 CEO report/);
});
test('financing payment and group results reconcile, including negative-cash coverage',()=>{
 const s=create();s.debt=9000;s.cash+=9000;
 const r=endMonth(s),x=ceoReport(s,1);assert.equal(x.cashBridge.transactions,9000);assert.equal(x.cashBridge.repayment,-3000);assert.equal(x.cashBridge.start+x.cashBridge.transactions+x.cashBridge.profit+x.cashBridge.repayment+x.cashBridge.invoiceAdjustment,r.cash);assert.equal(x.snapshot.debt,6000);
});
