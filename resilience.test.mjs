import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './engine.js';
import {makeBackup,readBackup} from './backup.js';
import {advanceOffer,totalDebt} from './capital.js';
import {branchOffer,changeBranchPlan} from './branches.js';
import {localAssetQuote,operatingRange} from './resilience.js';
import {setCreditPolicy,validWorkingCapital} from './economy.js';
import {branchesView} from './branches-view.js';
import {acquisitionsView} from './acquisitions-view.js';
import {capitalView} from './capital-view.js';
import {workingCapitalView} from './economy-view.js';
const clone=structuredClone;
function close(s){if(s.pending){const ev=E.events.find(x=>x.id===s.pending.id);for(let i=ev.choices.length-1;i>=0;i--)if(E.resolveEvent(s,i))break}const f=E.forecast(s),r=E.endMonth(s);assert(r);assert.equal(r.cash,r.opening+r.profit-r.repay+r.workingCapital.adjustment);assert.equal(r.cash,f.cash);assert(validWorkingCapital(r.workingCapital,r));return r}
function group(industry='dooh',difficulty='standard'){
 const s=E.createCompany({name:'Regional test',industry,capital:100000,seed:12,difficulty});for(let i=0;i<3;i++)close(s);
 s.cash=2e6;s.stage=4;s.reputation=95;s.governance.confidence=80;
 assert(E.openBranch(s,'penang','growth'));assert(E.openBranch(s,'london','director'));
 assert(E.investigateTarget(s,'studio'));assert.equal(E.acquireCompany(s,'studio',100),'acquired');return s;
}
test('billion-ringgit cash and lifetime contribution survive local, export and cloud adapter normalization',async()=>{
 const s=group();close(s);s.cash=1002066342;s.expansion.branches[0].cumulative=2200000001;s.acquisitions.subs[0].cumulative=-1100000001;
 s.capital.rounds=[{name:'Synthetic historic equity',month:2,amount:10000,bps:100,preMoney:1500000001}];s.capital.founder=9900;s.capital.lastRound=2;
 const n=E.normalize(clone(s));const restored=await readBackup(await makeBackup(s));
 for(const x of [n,restored]){assert.equal(x.cash,s.cash);assert.equal(x.expansion.branches[0].cumulative,2200000001);assert.equal(x.acquisitions.subs[0].cumulative,-1100000001);assert.equal(x.capital.rounds[0].preMoney,1500000001);assert.deepEqual(x.history,s.history)}
 const {pack,unpack}=await import('./game-adapter.js');const p=await pack({getItem:()=>JSON.stringify(s)});assert.equal((await unpack(p.text)).state.cash,s.cash);
});
test('unsafe cash is rejected instead of being rounded; month close stops before exceeding safe integer',async()=>{
 const s=E.createCompany({name:'Limit test',industry:'dooh',capital:100000});
 s.cash=Number.MAX_SAFE_INTEGER;assert.equal(E.normalize(s).cash,s.cash);assert.equal((await readBackup(await makeBackup(s))).cash,s.cash);
 assert(!operatingRange(s,E.forecast(s)));const before=JSON.stringify(s);assert.equal(E.endMonth(s),false);assert.equal(JSON.stringify(s),before);
 for(const cash of [Number.MAX_SAFE_INTEGER+1,Infinity,3.5,null]){const bad={...s,cash};assert.equal(E.normalize(bad),null);await assert.rejects(makeBackup(bad))}
});
test('legacy local operations migrate with no retroactive cash, history, staff or achievement changes',async()=>{
 const s=group();close(s);delete s.capital.advance;delete s.capital.lastAdvance;for(const b of s.expansion.branches){delete b.assets;delete b.morale;delete b.lastCoach}for(const b of s.acquisitions.subs)delete b.assets;
 const old=clone(s),n=E.normalize(s);assert(n);assert.equal(n.cash,old.cash);assert.deepEqual(n.history,old.history);assert.equal(n.stage,old.stage);assert.deepEqual(n.journey.victory,old.journey.victory);
 for(const b of [...n.expansion.branches,...n.acquisitions.subs])assert(b.assets>0);
 assert.deepEqual(E.normalize(n),n);assert.deepEqual((await readBackup(await makeBackup(n))).history,old.history);
});
test('every industry has local operating equipment, independent capacity and explicit costs',()=>{
 for(const industry of Object.keys(E.industries)){
  const s=group(industry);const b=s.expansion.branches[0],I=E.industries[industry];const quote=branchOffer(s,I,'johor');assert(quote.assetInvestment>0);
  let r=E.forecast(s),row=r.branches.rows[0];assert(row.upkeep>0);assert(row.capacity===Math.min(row.staffCapacity,row.assetCapacity));
  const cash=s.cash,oldAssets=b.assets,q=localAssetQuote(s,I,b,1.02);assert(E.buyLocalAsset(s,'branch',b.id));assert.equal(s.cash,cash-q.cost);assert.equal(b.assets,oldAssets+1);
  r=E.forecast(s);assert(r.branches.rows[0].assetCapacity>row.assetCapacity);assert(r.branches.rows[0].upkeep>row.upkeep);assert.equal(r.branches.rows[0].staffCapacity,row.staffCapacity);
  for(let j=0;j<16;j++)assert(E.branchHire(s,b.id));r=E.forecast(s);assert(r.branches.rows[0].assetCapacity<r.branches.rows[0].staffCapacity);assert(r.branches.rows[0].sold<=r.branches.rows[0].assetCapacity);
  const sub=s.acquisitions.subs[0];assert(E.buyLocalAsset(s,'subsidiary',sub.id));r=E.forecast(s);assert(r.acquisitions.rows[0].upkeep>0);assert(r.workingCapital.localCredit>0);assert(r.workingCapital.creditSales<=r.revenue);
  assert.match(branchesView(s,r),/Limited by/);assert.match(branchesView(s,r),/Coach local team/);assert.match(acquisitionsView(s,r),/Monthly asset upkeep|monthly asset upkeep/);
  setCreditPolicy(s,'prompt');assert.equal(E.forecast(s).workingCapital.localCredit,0);assert.equal(E.forecast(s).workingCapital.opening,r.workingCapital.opening);
 }
});
test('local overload reduces morale and coaching prevents predicted resignation; no repeat coaching',()=>{
 const s=group(),b=s.expansion.branches[0];b.morale=39;b.demand=200;const r=E.forecast(s);assert(r.branches.rows[0].resignation);
 const cash=s.cash;assert(E.coachBranch(s,b.id));assert.equal(s.cash,cash-1200);assert(!E.coachBranch(s,b.id));assert(!E.forecast(s).branches.rows[0].resignation);assert.equal(E.normalize(s).expansion.branches[0].lastCoach,s.month);
});
test('cash crisis recovery uses actual unpaid invoices; repayment from collections reconciles and cannot be duplicated',async()=>{
 const s=E.createCompany({name:'Credit recovery',industry:'software',capital:65000,seed:123});
 setCreditPolicy(s,'extended');s.cash=100;s.loanUsed=true;const r=close(s);assert(r.profit>0&&s.cash<0);const beforeCash=s.cash,opening=clone(s.economy.receivables),q=advanceOffer(s);assert(q.eligible);assert(!E.canAdvance(s));assert(!E.emergencyFunding(s));
 assert(E.drawInvoiceAdvance(s));assert.equal(s.cash,beforeCash+q.amount);assert.deepEqual(s.economy.receivables,opening);assert.equal(totalDebt(s),q.amount+q.fee);assert(!E.drawInvoiceAdvance(s));assert(E.canAdvance(s));assert.match(capitalView(s,E.forecast(s)),/Receivables-backed cash recovery/);
 const a=await readBackup(await makeBackup(s));assert.deepEqual(a.capital,s.capital);
 setCreditPolicy(s,'prompt');let paid=0,fees=0;
 for(let i=0;i<3&&s.capital.advance;i++){const f=close(s);paid+=f.financing.advancePrincipal;fees+=f.financing.advanceFee;assert(f.financing.advancePrincipal+f.financing.advanceFee<=f.workingCapital.collected);assert.equal(f.financing.total,f.financing.bridge+f.financing.principal+f.financing.interest+f.financing.advancePrincipal+f.financing.advanceFee)}
 assert.equal(paid,q.amount);assert.equal(fees,q.fee);assert.equal(s.capital.advance,null);assert.equal(totalDebt(s),0);assert.deepEqual((await readBackup(await makeBackup(s))).history,s.history);assert.match(workingCapitalView(s,E.forecast(s)),/forecast/i);
});
