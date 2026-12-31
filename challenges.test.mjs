import test from 'node:test';
import * as E from './engine.js';
import {setCreditPolicy,validWorkingCapital} from './economy.js';
import {sectorSpec,setMaintenance} from './sector.js';
import {locations,branchOffer,branchProjection,changeBranchPlan,branchPrice} from './branches.js';
import {target,bidQuote} from './acquisitions.js';
import {eligibleExecutives,appointExecutive,chooseStrategy} from './governance.js';
import {catalog,dealScore} from './commerce.js';
import {setCampaign} from './market.js';
import {loanOffer,investorOffers} from './capital.js';
import {makeBackup,readBackup} from './backup.js';
import {ceoReport} from './ceo-report.js';
import assert from 'node:assert/strict';
import {legacyGoals,scenarios,settleChallenges} from './challenges.js';
import {scenarioPanel,sandboxPanel,scenarioPicker} from './challenges-view.js';
import {autoPauseReason} from './auto-simulation.js';
const C=x=>structuredClone(x),I=s=>E.industries[s.industry],rm=n=>Math.round(n);
const featureCounts={branch:0,acq:0,launch:0,contract:0,executive:0,loan:0,equity:0};
const score=(r)=>r.profit+Math.min(0,r.cash-25000)*.7+100*r.reputation+65*r.satisfaction+Math.min(r.hqSold,r.hqPotential)*.001;
function event(s){if(!s.pending)return;const e=E.events.find(e=>e.id===s.pending.id);let opts=e.choices.map((_,i)=>{const t=C(s);return E.resolveEvent(t,i)?{i,score:score(E.forecast(t))+(t.cash-s.cash)*.3}:null}).filter(Boolean).sort((a,b)=>b.score-a.score);if(opts.length)E.resolveEvent(s,opts[0].i)}
function staff(s,d){
 if(s.employees.length>=E.offices[s.office].seats){if(s.cash>125000&&E.offices[s.office+1])E.upgradeOffice(s);else return false}
 return !!E.hire(s,d);
}
function check(s,r){
 assert.equal(r.revenue,r.commerce.revenue+r.branches.revenue+r.acquisitions.revenue,'revenue composition');
 assert.equal(r.expenses,r.cogs+r.wages+r.rent+r.fixed+r.marketing+r.development+r.service,'expense composition');
 assert.equal(r.profit,r.revenue-r.expenses,'profit');
 assert.equal(r.cash,r.opening+r.profit-r.repay+r.workingCapital.adjustment,'cash bridge');assert(validWorkingCapital(r.workingCapital,r),'invoice ledger math');
 assert.equal(s.economy.receivables.reduce((n,x)=>n+x.amount,0),r.workingCapital.closing,'outstanding invoices');
 assert(r.hqSold<=r.hqCapacity&&r.sold<=r.potential&&r.sold<=r.capacity,'capacity');assert.equal(s.cash,r.cash,'state closing cash');
 assert(s.employees.length<=E.offices[s.office].seats,'office seats');
 for(const x of [...r.branches.rows,...r.acquisitions.rows])assert.equal(x.revenue-x.expenses,x.profit,'entity P&L');
 for(const x of ['reputation','satisfaction','quality','morale'])assert(r[x]>=0&&r[x]<=100,'metric range '+x);
 assert(r.staff===s.employees.length+s.expansion.branches.reduce((n,b)=>n+b.staff+1,0)+s.acquisitions.subs.reduce((n,b)=>n+b.staff,0),'group staffing');
 assert(s.history.length<=120);
 const report=ceoReport(s,r.month);assert(report);assert.equal(report.r.cash,r.cash);
 const n=E.normalize(C(s));assert(n,'normalize');assert.equal(n.cash,s.cash,'normalized cash');
 const f=E.forecast(s),fn=E.forecast(n);for(const k of ['revenue','expenses','profit','cash','sold','reputation','quality','satisfaction'])assert.equal(fn[k],f[k],'normalized forecast '+k);
}
function manage(s){
 const i=I(s),count=d=>s.employees.filter(e=>e.department===d).length;
 const challenge=s.challenges.scenario?.id;
 if(challenge==='cashflow'&&s.month<=3)setCreditPolicy(s,'extended');else if(s.cash<30000)setCreditPolicy(s,'prompt');else setCreditPolicy(s,'standard');
 if(s.month===1){setPlan(s,'price',rm(i.price*1.12));setCampaign(s,'balanced')}
 if(s.month===s.governance.plan.start)chooseStrategy(s,'people');
 for(const em of s.employees)if((em.morale<(s.journey.victory?87:69)||em.risk)&&s.cash>17000)E.coach(s,em.id);
 // Ensure HQ delivery; add capacity when actual bottleneck and sufficient liquidity.
 if(!count('ops')&&s.cash>6000)staff(s,'ops');
 for(let k=0;k<3;k++){
  const r=E.forecast(s);if(s.cash<30000)break;const b=r.hqBottleneck;
  if(b.kind==='assets'&&sectorSpec(s)&&s.cash>sectorSpec(s).purchase+30000&&r.hqPotential>r.hqCapacity*1.03){if(!E.buySectorAsset(s))break;continue;}
  if(b.kind==='staff'||b.kind==='both'||r.workload.ops>95&&r.profit>4000){if(r.profit<-3000||!staff(s,'ops'))break;continue}break;
 }
 if(s.sector?.condition<85&&s.cash>25000)setMaintenance(s,'premium');
 for(const d of ['support','product','finance','people','sales']){
  if(s.cash<45000)break;const r=E.forecast(s);
  const need=d==='support'?r.serviceRatio<.95:d==='product'?count(d)<2&&s.quality<85:d==='finance'?count(d)<2&&r.revenue>90000:d==='people'?count(d)<1&&s.employees.length>=7:d==='sales'?r.hqPotential<r.hqCapacity*.82&&count(d)<Math.max(2,Math.ceil(count('ops')/4)):false;
  if(need&&r.profit>3500)staff(s,d)
 }
 if(s.cash>65000)for(const role of ['cfo','coo','chro','cto','cmo'])if(!s.governance.executives[role]){
  const e=eligibleExecutives(s,role)[0];if(e&&E.forecast(s).profit>9000&&appointExecutive(s,role,e.id))featureCounts.executive++;
 }
 // Choose a plausible price from five nearby levels; reward customer trust as well as immediate margin.
 const options=[.95,1.05,1.15,1.25,1.35,1.45].map(k=>{const p=rm(i.price*k),t=C(s);E.setPlan(t,'price',p);return {p,sc:score(E.forecast(t))}})
 options.sort((a,b)=>b.sc-a.sc);E.setPlan(s,'price',options[0].p);
 let r=E.forecast(s);if(r.profit<0){E.setPlan(s,'marketing',Math.max(300,s.plan.marketing-500));E.setPlan(s,'development',Math.max(200,s.plan.development-200))}
 else if(r.hqPotential<r.hqCapacity*.9&&s.cash>50000){E.setPlan(s,'marketing',Math.min(i.marketing*6,s.plan.marketing+500))}
 if(s.quality<85&&r.profit>9000&&s.cash>40000)E.setPlan(s,'development',Math.min(i.development*3,s.plan.development+200));
 if(r.serviceRatio<.95&&r.profit>2500&&s.cash>30000)E.setPlan(s,'service',Math.min(5000,s.plan.service+300));
 if(challenge!=='bootstrap'&&!s.capital.loan&&s.cash<45000&&s.month>2){const o=loanOffer(s,'working');if(o.eligible&&E.takeLoan(s,'working'))featureCounts.loan++}
 if(challenge!=='bootstrap'&&s.cash<70000&&s.stage>=1){const o=investorOffers(s).find(o=>o.eligible&&o.id==='angel');if(o&&E.acceptInvestor(s,o.id))featureCounts.equity++}
 if(challenge&&challenge!=='expansion')return;
 // Diversify: currently available legal branch openings, then each branch grows using ordinary management controls.
 for(const l of locations.filter(x=>!challenge||x.region==='Domestic')){
  const o=branchOffer(s,i,l.id,'growth');if(o?.eligible&&s.cash>o.upfront+55000&&s.expansion.branches.length<6){
   if(E.openBranch(s,l.id,'growth')){featureCounts.branch++;break}
  }
 }
 for(const b of s.expansion.branches){
  if(b.morale<(s.journey.victory?86:70)&&s.cash>35000)E.coachBranch(s,b.id);
  for(let k=0;k<3;k++){const row=E.forecast(s).branches.rows.find(x=>x.id===b.id);if(row.demand>row.capacity*1.04&&s.cash>40000&&row.profit>=-2000&&(row.assetCapacity<=row.staffCapacity?E.buyLocalAsset(s,'branch',b.id):E.branchHire(s,b.id)))continue;break}
  const row=E.forecast(s).branches.rows.find(x=>x.id===b.id);if(row.demand<row.capacity*.8&&s.cash>40000&&row.profit>0)changeBranchPlan(s,i,b.id,'marketing',1);
  // Compare legal branch decisions; do not blindly add payroll into an asset bottleneck.
  for(const key of ['price','marketing']){const candidates=[-1,1].map(dir=>{const t=C(s);changeBranchPlan(t,i,b.id,key,dir);const f=E.forecast(t).branches.rows.find(x=>x.id===b.id);return {dir,score:f.profit+f.satisfaction*25}}).sort((a,b)=>b.score-a.score);const now=E.forecast(s).branches.rows.find(x=>x.id===b.id);if(candidates[0].score>now.profit+now.satisfaction*25)changeBranchPlan(s,i,b.id,key,candidates[0].dir);}
  for(let attempt=0;attempt<2;attempt++){const now=E.forecast(s).branches.rows.find(x=>x.id===b.id),t=C(s);const changed=now.assetCapacity<=now.staffCapacity?E.buyLocalAsset(t,'branch',b.id):E.branchHire(t,b.id);if(changed&&s.cash>45000&&E.forecast(t).branches.rows.find(x=>x.id===b.id).profit>now.profit+500){if(now.assetCapacity<=now.staffCapacity)E.buyLocalAsset(s,'branch',b.id);else E.branchHire(s,b.id)}}
 
 }
 if(!challenge&&s.cash>175000&&s.stage>=1&&s.acquisitions.subs.length<3){
  for(const id of ['studio','operator','turnaround']){const t=target(s,id);if(s.cash>t.ask+t.liability+t.dd+100000&&!s.acquisitions.subs.some(x=>x.id===id)){if(!s.acquisitions.reports[id])E.investigateTarget(s,id);if(bidQuote(s,id,100)?.eligible&&E.acquireCompany(s,id,100)==='acquired'){featureCounts.acq++;break}}}
 }
 if(s.cash>95000&&E.forecast(s).profit>8000&&s.commerce.projects.length<2&&s.commerce.lines.length<2){
  for(const p of catalog[s.industry]){const lead=s.employees.find(e=>e.department==='product'&&!s.commerce.projects.some(x=>x.lead===e.id));if(lead&&E.startProduct(s,p.id,'standard',lead.id))break;}
 }
 for(const p of [...s.commerce.projects])if(p.status==='ready'&&s.cash>50000&&E.launchProduct(s,p.id))featureCounts.launch++;
 if(!s.journey.victory&&s.cash>65000&&s.commerce.contracts.filter(x=>x.remaining>0).length<2){const p=E.forecast(s);if(p.hqCapacity>p.hqPotential+Math.round(i.demand*.12))for(const l of E.salesLeads(s).filter(l=>l.status==='lead'))if(dealScore(s,E.departmentPower(s,'sales'),5)>=l.threshold&&E.qualify(s,l.id)&&E.submitOffer(s,l.id,5)==='won'){featureCounts.contract++;break}}
}
function setPlan(s,k,v){E.setPlan(s,k,v)}


// All campaigns below use ordinary engine actions. No artificial cash, staff,
// customer demand, victory or objective injection is used for successful paths.
function begin(id){return E.createCompany({name:'QA '+id,scenario:id})}
function scenarioMonth(s,id){
 event(s);manage(s);
 if(id==='people'){
  if(!s.employees.some(e=>e.department==='ops'))E.hire(s,'ops');
  for(const e of s.employees)if(e.morale<78)E.coach(s,e.id);
  if(s.employees.length<E.offices[s.office].seats&&!s.employees.some(e=>e.department==='people')&&s.cash>20000)E.hire(s,'people');
 }
 if(id==='trust'&&s.cash>15000){if(s.satisfaction<80)E.setPlan(s,'service',Math.min(2000,s.plan.service+500));if(s.quality<90)E.setPlan(s,'development',Math.min(2000,s.plan.development+400));}
 const r=E.endMonth(s);assert(r);check(s,r);return r;
}
for(const [id,cfg] of Object.entries(scenarios))test('legal player decisions can complete '+cfg.title,async()=>{
 const s=begin(id);assert.equal(s.industry,cfg.industry);assert.equal(s.journey.difficulty,cfg.difficulty);assert.equal(s.initial,cfg.capital);
 const first=JSON.stringify(s);assert.match(scenarioPicker(id),/MISSION|STARTING STORY/);assert.match(scenarioPanel(s),/Not assessed yet/);E.forecast(s);assert.equal(JSON.stringify(s),first);
 while(s.challenges.scenario.status==='active'&&s.month<=cfg.deadline){
  if(s.cash<0)assert(id!=='bootstrap'&&(E.drawInvoiceAdvance(s)||E.emergencyFunding(s)));
  scenarioMonth(s,id);const n=await readBackup(await makeBackup(s));assert.deepEqual(n.challenges,s.challenges);
 }
 const p=s.challenges.scenario;assert.equal(p.status,'won');assert(p.settledAt<=cfg.deadline);assert(cfg.goals.every(g=>p.values[g.id]>=g.target));assert.match(scenarioPanel(s),/COMPLETED/);
 assert(s.history.at(-1).challengeEvents.includes('CEO scenario completed'));
 const frozen=C(p);if(s.cash>=0){event(s);const r=E.endMonth(s);assert(r);assert.deepEqual(s.challenges.scenario,frozen);}
});
test('cash-flow scenario expires if no invoices are collected; career continues and outcome stays frozen',async()=>{
 const s=begin('cashflow');assert.equal(s.cash,15000);assert.equal(s.transactions[0].amount,-30000);assert.equal(s.economy.policy,'extended');
 setCreditPolicy(s,'prompt');
 for(let i=0;i<scenarios.cashflow.deadline;i++){event(s);if(s.cash<0)assert(E.emergencyFunding(s));for(const e of s.employees)if(e.morale<73&&s.cash>2000)E.coach(s,e.id);if(!s.employees.some(e=>e.department==='ops'))E.hire(s,'ops');E.setPlan(s,'price',Math.round(I(s).price*1.2));assert(E.endMonth(s));}
 const p=C(s.challenges.scenario);assert.equal(p.status,'failed');assert.equal(p.reason,'deadline missed');assert.equal(p.values.collections,0);assert.equal(p.settledAt,scenarios.cashflow.deadline);assert.equal(s.closed,false);assert.match(scenarioPanel(s),/ENDED/);assert.deepEqual((await readBackup(await makeBackup(s))).challenges.scenario,p);
 event(s);if(s.cash<0)assert(E.emergencyFunding(s));assert(E.endMonth(s));assert.deepEqual(s.challenges.scenario,p);
});
test('outside financing ends Bootstrapped Founder immediately, even if the loan is repaid',async()=>{
 const s=begin('bootstrap');for(let i=0;i<2;i++)scenarioMonth(s,'bootstrap');
 assert(loanOffer(s,'working').eligible);assert(E.takeLoan(s,'working'));const p=C(s.challenges.scenario);assert.equal(p.status,'failed');assert.equal(p.reason,'outside financing accepted');assert.equal(p.externalFunding,true);assert(E.prepayLoan(s,15000));assert.deepEqual(s.challenges.scenario,p);assert.equal(s.closed,false);assert.deepEqual((await readBackup(await makeBackup(s))).challenges.scenario,p);
});
test('scenario result is recorded for company closure, malformed challenge objects are rejected',async()=>{
 const s=begin('people');assert(!s.employees.some(x=>x.department==='ops'));
 // Isolate the early-crisis endpoint using a deliberately distressed test fixture.
 s.cash=-1;assert(E.closeCompany(s));assert.equal(s.challenges.scenario.status,'failed');assert.equal(s.challenges.scenario.reason,'company closed');assert.equal(E.normalize(s).closed,true);
 const corrupt=C(s);corrupt.challenges.scenario.id='unknown';assert.equal(E.normalize(corrupt),null);await assert.rejects(makeBackup(corrupt));
});
for(const id of ['dooh','mamak'])test('actual '+id+' global career earns the five durable sandbox goals',async()=>{
 const s=E.createCompany({name:'QA legacy '+id,industry:id,difficulty:'standard',seed:2901,capital:100000});
 let won=null;
 for(let m=0;m<66&&Object.keys(s.challenges.sandbox.earned).length<5;m++){
  if(s.cash<0)assert(E.drawInvoiceAdvance(s)||E.emergencyFunding(s));
  event(s);manage(s);
  if(s.journey.victory){
   if(s.capital.loan&&s.cash>120000)E.prepayLoan(s,s.capital.loan.balance);
   for(const x of s.acquisitions.subs)if(x.mode==='preserve'&&s.cash>150000)E.integrateCompany(s,x.id,'collaborative');
   for(let j=0;j<4;j++){const r=E.forecast(s);if(r.hqBottleneck.kind==='assets'&&sectorSpec(s))E.buySectorAsset(s);else if(r.hqBottleneck.kind==='staff'&&r.hqSold<r.hqPotential*.95)staff(s,'ops');else break;}
   for(const b of s.expansion.branches){const f=E.forecast(s).branches.rows.find(x=>x.id===b.id);if(f.sold<f.demand*.95){if(f.assetCapacity<=f.staffCapacity)E.buyLocalAsset(s,'branch',b.id);else if(b.staff<24)E.branchHire(s,b.id);else changeBranchPlan(s,I(s),b.id,'price',1);}}
  }
  const r=E.endMonth(s);assert(r);check(s,r);
  if(s.journey.victory&&!won){
   won=C(s.journey.victory);assert.equal(s.challenges.sandbox.start,s.month);assert.equal(Object.keys(s.challenges.sandbox.earned).length,0);
   const old=C(s);delete old.challenges;const migrated=E.normalize(old);assert.deepEqual(migrated.history,old.history);assert.deepEqual(migrated.journey.victory,won);assert.equal(migrated.cash,old.cash);assert.equal(migrated.challenges.sandbox.start,s.month);assert.deepEqual(migrated.challenges.sandbox.earned,{});
  }
  if(won)assert.deepEqual(s.journey.victory,won);
  const checkpoint=C(s.challenges);assert.deepEqual(settleChallenges(s,r,()=>{}),[]);assert.deepEqual(s.challenges,checkpoint);
  if(r.month%6===0||r.challengeEvents){const n=await readBackup(await makeBackup(s));assert.deepEqual(n.challenges,s.challenges);}
 }
 assert.equal(Object.keys(s.challenges.sandbox.earned).length,legacyGoals.length);assert.match(sandboxPanel(s),/5 \/ 5 EARNED/);
 const earned=C(s.challenges.sandbox.earned);const r={...s.history.at(-1),month:s.month,profit:-1,cash:0};settleChallenges(s,r);assert.deepEqual(s.challenges.sandbox.earned,earned,'earned goals are permanent');
});
test('isolated sandbox streak resets on a nonqualifying month and duplicate closes do not advance it',()=>{
 const s=E.createCompany({industry:'software'});s.journey.victory={month:1};s.month=2;
 const report={month:2,profit:1000,cash:1100000,branches:{rows:[]},acquisitions:{rows:[]},financing:{remainingDebt:0},potential:1,sold:1,morale:80,resignations:0};
 // Stub only close snapshots to exercise the counter, not to claim legal victory.
 s.challenges.sandbox.start=2;s.challenges.sandbox.lastClose=1;
 settleChallenges(s,report);assert.equal(s.challenges.sandbox.streaks.sustainable,1);settleChallenges(s,report);assert.equal(s.challenges.sandbox.streaks.sustainable,1);
 settleChallenges(s,{...report,month:3,cash:100});assert.equal(s.challenges.sandbox.streaks.sustainable,0);
 settleChallenges(s,{...report,month:4});assert.equal(s.challenges.sandbox.streaks.sustainable,1);
});
test('playing a new active scenario in a cached older client never destroys its company or awards untracked results',async()=>{
 const s=begin('cashflow'),prior=structuredClone(s.challenges);assert(E.endMonth(s));s.challenges=prior; // older app preserved unknown fields but did not evaluate the close
 const restored=E.normalize(s);assert(restored);assert.equal(restored.challenges.scenario.status,'interrupted');assert.equal(restored.cash,s.cash);assert.deepEqual(restored.history,s.history);
 assert.deepEqual((await readBackup(await makeBackup(restored))).challenges,restored.challenges);
});
test('challenge completion requests review before unattended next close',()=>{
 const s=begin('cashflow');const r={...E.forecast(s),month:1,challengeEvents:['CEO scenario completed']};
 assert.match(autoPauseReason(s,r),/challenge result/);
});
