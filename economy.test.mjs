import test from 'node:test';
import assert from 'node:assert/strict';
import {createCompany,industries,forecast,endMonth,normalize,canAdvance,resolveEvent,hire,coach,setPlan,buySectorAsset,emergencyFunding,openBranch,acquireCompany,investigateTarget} from './engine.js';
import {economyFactors,setCreditPolicy,projectReceivables,validWorkingCapital} from './economy.js';
import {workingCapitalView,economyBrief} from './economy-view.js';
import {ceoReport,} from './ceo-report.js';
import {makeBackup,readBackup} from './backup.js';
import {pack,unpack} from './game-adapter.js';
const create=(industry='software',difficulty='standard',seed=123)=>createCompany({name:'Economy QA',industry,difficulty,seed});
function close(s){if(s.pending)for(let i=0;i<4;i++)if(resolveEvent(s,i))break;assert(canAdvance(s));const f=forecast(s),before=JSON.stringify(s);assert.deepEqual(forecast(s),f);assert.equal(JSON.stringify(s),before);const r=endMonth(s);assert(r);assert.equal(r.revenue-r.expenses,r.profit);assert.equal(r.opening+r.profit-r.repay+r.workingCapital.adjustment,r.cash);assert(validWorkingCapital(r.workingCapital,r));assert.equal(s.economy.receivables.reduce((a,x)=>a+x.amount,0),r.workingCapital.closing);assert(normalize(s));return r}
test('payment policy changes only future non-contract invoices; dates remain fixed and late balances settle once',()=>{
 const s=create();setCreditPolicy(s,'extended');const r=close(s);assert(r.workingCapital.creditSales>0);assert.equal(s.economy.receivables[0].due,3);const first=structuredClone(s.economy.receivables);assert(setCreditPolicy(s,'prompt'));assert.deepEqual(s.economy.receivables,first);
 const r2=close(s);assert.equal(r2.workingCapital.creditSales,0);assert.equal(r2.workingCapital.collected,0);
 const r3=close(s);assert.equal(r3.workingCapital.collected+r3.workingCapital.late,r.workingCapital.creditSales);assert(r3.workingCapital.late>0);
 const r4=close(s);assert.equal(r4.workingCapital.collected,r3.workingCapital.late);assert.equal(r4.workingCapital.closing,0);
 const m=ceoReport(s,3);assert.equal(m.cashBridge.start+m.cashBridge.transactions+m.cashBridge.profit+m.cashBridge.repayment+m.cashBridge.invoiceAdjustment,r3.cash);
});
test('fixed contract terms, credit share and finance staffing change timing, never earned revenue',()=>{
 const s=create();const c={revenue:10000,contracts:[{revenue:6000}]};const r=projectReceivables(s,c,15000,0);
 assert.equal(r.contractCredit,3000);assert.equal(r.directCredit,880);assert.equal(r.received+r.creditSales,15000);assert(r.next.some(x=>x.due===3));
 const q=structuredClone(s);setCreditPolicy(q,'prompt');const p=projectReceivables(q,c,15000,0);assert.equal(p.contractCredit,r.contractCredit);assert.equal(p.directCredit,0);
 s.month=2;s.economy.receivables=[{issued:1,due:2,amount:10000,late:false}];const unstaffed=projectReceivables(s,c,15000,0),staffed=projectReceivables(s,c,15000,3);
 assert(staffed.late<unstaffed.late);assert.equal(staffed.collected+staffed.late,10000);
});
test('positive profit can coincide with cash decline and creates actionable actual report',()=>{
 const s=create(),r=close(s);assert(r.profit>0);assert(r.cash<r.opening);const x=ceoReport(s,1);assert(x.issues.some(i=>i.title==='Profit without positive cash movement'));assert.match(workingCapitalView(s,forecast(s)),/Payment policy for future HQ non-contract sales/);
});
test('all seven industries have a specific deterministic shock and all modes have distinct pressure',()=>{
 for(const id of Object.keys(industries)){
  const s=create(id,'challenge',123);let found=false;
  for(let m=2;m<30;m++){s.month=m;const f=economyFactors(s);if(f.shock.startsWith('No exceptional'))continue;found=true;assert(f.cost>1||f.capacity<1||f.churn>0);assert.equal(economyFactors(s).shock,f.shock);assert(economyBrief(s,forecast(s)).includes(f.shock));break}assert(found,id);
  const a=create(id,'relaxed'),b=create(id,'standard'),c=create(id,'challenge');for(const x of [a,b,c])x.month=13;
  assert(economyFactors(a).inflation<economyFactors(b).inflation);assert(economyFactors(b).inflation<economyFactors(c).inflation);assert.equal(economyFactors(a).lateRate,0);assert(economyFactors(c).lateRate>economyFactors(b).lateRate);
 }
});
test('annual salary changes begin next month, previous payroll is immutable and indexed new hire pay applies',()=>{
 const s=create('software','relaxed');s.month=12;const old=s.employees[0].salary;const initial=forecast(s),r=close(s);assert.equal(r.wages,initial.wages);assert(s.employees[0].salary>old);assert.equal(s.month,13);assert(economyFactors(s).salaryIndex>1);assert.equal(s.history[0].wages,r.wages);
});
test('legacy ledger activates new economy prospectively with no unexplained invoices or inflation',async()=>{
 const s=create();const a=close(s);
 delete s.economy;delete a.economy;delete a.workingCapital;
 a.cash=a.opening+a.profit-a.repay;s.cash=a.cash;const old=JSON.stringify(s.history),n=normalize(s);assert(n);assert.equal(JSON.stringify(n.history),old);assert.equal(n.cash,s.cash);assert.equal(n.economy.start,n.month);assert.equal(economyFactors(n).inflation,1);assert.equal(n.economy.receivables.length,0);
 const b=close(n);assert.equal(b.workingCapital.opening,0);const restored=await readBackup(await makeBackup(n));assert.deepEqual(restored.history,n.history);assert.deepEqual(restored.economy,n.economy);
 const wire=await pack({getItem:()=>JSON.stringify(n)});const unpacked=await unpack(wire.text);assert.deepEqual(unpacked.state.economy,n.economy);assert.equal(wire.hash,unpacked.hash);
 const bad=structuredClone(n);bad.economy.receivables[0].amount++;assert.equal(normalize(bad),null);
 const badMath=structuredClone(n);badMath.history.at(-1).workingCapital.adjustment++;await assert.rejects(makeBackup(badMath),/reconcile|invoice/);
});
test('all group sales and costs reconcile while branch and subsidiary revenue settles immediately',()=>{
 const s=create('food');for(let i=0;i<3;i++)close(s);s.stage=4;s.cash=1e6;s.reputation=92;s.governance.confidence=80;assert(openBranch(s,'penang','growth'));assert(investigateTarget(s,'studio'));assert.equal(acquireCompany(s,'studio',100),'acquired');
 const r=close(s);assert(r.branches.revenue>0);assert(r.acquisitions.revenue>0);assert.equal(r.revenue,r.commerce.revenue+r.branches.revenue+r.acquisitions.revenue);assert(r.workingCapital.creditSales<=r.commerce.revenue);assert.equal(r.workingCapital.received,r.revenue-r.workingCapital.creditSales+r.workingCapital.collected);
});
test('cash bridge model and treasury controls persist through actual game entry-point click handlers',async()=>{
 const ids=new Map(),s=create(),data=new Map([['business-adventure-v1',JSON.stringify(s)]]);
 function element(){return {dataset:{},style:{},attrs:{},events:{},classList:{toggle(){},add(){},remove(){}},addEventListener(k,f){this.events[k]=f},getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=v},focus(){},scrollIntoView(){},querySelectorAll(){return []}}}
 const look=id=>{if(!ids.has(id))ids.set(id,element());return ids.get(id)},app=look('#app');
 globalThis.document={events:{},documentElement:{lang:'en'},querySelector:look,querySelectorAll:()=>[],getElementById:id=>look('#'+id),body:{classList:{toggle(){}}},addEventListener(k,f){this.events[k]=f},hidden:false};
 globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};
 globalThis.window={addEventListener(){},dispatchEvent(){},matchMedia:()=>({matches:false})};Object.defineProperty(globalThis,'navigator',{value:{onLine:false},configurable:true});globalThis.matchMedia=()=>({matches:true,addEventListener(){}});globalThis.scrollTo=()=>{};globalThis.confirm=()=>true;
 await import('./app.js');const click=dataset=>document.events.click({target:{closest:q=>q==='#account-menu'?null:q==='button'?{disabled:false,dataset}:null}});const read=()=>JSON.parse(data.get('business-adventure-v1'));
 click({tab:'finance'});assert.match(app.innerHTML,/Working capital &amp; customer payments/);click({credit:'extended'});assert.equal(read().economy.policy,'extended');assert.match(app.innerHTML,/data-credit="extended" aria-pressed="true"/);click({act:'tick'});assert.equal(read().month,2);assert(read().history[0].workingCapital.closing>0);
 click({ceoReport:'1'});assert.match(app.innerHTML,/Collected prior invoices/);assert.match(app.innerHTML,/New unpaid credit invoices/);click({tab:'capital'});assert.match(app.innerHTML,/New customer credit invoices/);click({tab:'market'});assert.match(app.innerHTML,/Economy &amp; industry outlook/);assert.equal(read().month,2);
});
