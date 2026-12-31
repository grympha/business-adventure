import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './engine.js';
import {catalog,assignedToProject,isAssignable,projectCost} from './commerce.js';
import {studioItem,studioInvestment,activeProjects,lifecyclePhase,researchFee,pilotFee,upgradeFee} from './product-studio.js';
import {studioView} from './product-studio-view.js';
import {makeBackup,readBackup} from './backup.js';
import {validWorkingCapital,setCreditPolicy} from './economy.js';
import {sectorSpec} from './sector.js';
import {autoPauseReason} from './auto-simulation.js';
const clone=structuredClone;
const I=s=>E.industries[s.industry];
function clear(s){if(s.pending){const e=E.events.find(z=>z.id===s.pending.id);for(let i=e.choices.length-1;i>=0;i--)if(E.resolveEvent(s,i))break}}
function close(s){
 clear(s);
 const before=JSON.stringify(s),f=E.forecast(s);assert.deepEqual(E.forecast(s),f);assert.equal(JSON.stringify(s),before);
 const r=E.endMonth(s);assert(r,'month close');assert.equal(r.cash,f.cash);assert.equal(r.revenue-r.expenses,r.profit);assert.equal(r.cash,r.opening+r.profit-r.repay+r.workingCapital.adjustment);assert(validWorkingCapital(r.workingCapital,r));
 assert.equal(r.expenses,r.cogs+r.wages+r.rent+r.fixed+r.marketing+r.development+r.service);
 const c=r.commerce,rows=[...c.lines,...c.contracts,...c.pilots];assert.equal(c.revenue,c.baseRevenue+rows.reduce((a,x)=>a+x.revenue,0));assert.equal(c.cogs,c.baseCogs+rows.reduce((a,x)=>a+x.cogs,0));assert.equal(c.sold,c.baseSold+rows.reduce((a,x)=>a+x.sold,0));assert(c.sold<=r.hqCapacity);
 assert.equal(c.studio.development,c.projects.reduce((a,x)=>a+x.cost,0));assert.equal(c.studio.upkeep,c.lines.reduce((a,x)=>a+x.upkeep,0));assert.equal(c.studio.marketing,c.lines.reduce((a,x)=>a+x.marketing,0));assert.equal(c.studio.pilotCosts,c.pilots.reduce((a,x)=>a+x.cogs,0));
 for(const l of c.lines)assert.equal(l.contribution,l.revenue-l.cogs-l.marketing-l.upkeep);
 for(const x of Object.values(s.studio.items))assert.equal(x.contribution,x.revenue-x.direct-x.marketingPaid-x.upkeepPaid-x.developmentPaid-x.pilotCosts);
 assert.deepEqual(E.normalize(clone(s)).studio,s.studio);return r;
}
function company(industry='dooh',seed=120){const s=E.createCompany({name:'QA product '+industry,industry,capital:100000,seed});E.setPlan(s,'price',Math.round(I(s).price*1.18));setCreditPolicy(s,'prompt');return s}
async function backup(s){const a=await readBackup(await makeBackup(s));assert.deepEqual(a.studio,s.studio);assert.deepEqual(a.commerce,s.commerce);assert.deepEqual(a.history,s.history);assert.equal(a.cash,s.cash)}
function prepare(s,id,plan='standard'){
 const lead=s.employees.find(e=>e.department==='product');assert(E.startProduct(s,id,plan,lead.id));let p=s.commerce.projects.find(p=>p.id===id);
 for(let m=0;m<12&&p.status==='building';m++){if(s.cash<0)assert(E.emergencyFunding(s));close(s)}
 assert.equal(p.status,'ready');return {p,lead};
}
for(const industry of Object.keys(E.industries))test('full real product lifecycle in '+industry,async()=>{
 const s=company(industry),d=catalog[industry][0],x=studioItem(s,d.id),lead=s.employees.find(e=>e.department==='product');
 const cash=s.cash;assert(E.researchProduct(s,d.id,'standard'));assert.equal(s.cash,cash-researchFee(d));assert(!E.researchProduct(s,d.id));assert(x.research.low<=x.research.marketDemand&&x.research.marketDemand<=x.research.high);assert(x.research.peerLow>0);assert.match(studioView(s,E.forecast(s)),/RESEARCHED/);
 const assistant=E.hire(s,'product');assert(assistant);const afterResearch=s.cash;
 assert(E.startProduct(s,d.id,'standard',lead.id));assert.equal(s.cash,afterResearch-projectCost(s,d.id,'standard'));assert(E.setProjectTeam(s,d.id,assistant.id,true));assert(assignedToProject(s,assistant.id));assert(!isAssignable(s,assistant.id));assert(E.setProjectPace(s,d.id,'fast'));
 const p=s.commerce.projects.find(p=>p.id===d.id);let f=E.forecast(s).commerce.projects[0];assert.equal(f.staff,2);assert(f.cost>0&&f.step>0);assert(E.pauseProduct(s,d.id,true));assert(!assignedToProject(s,assistant.id));assert.equal(E.forecast(s).commerce.projects[0].cost,0);close(s);assert.equal(p.progress,0);assert(E.pauseProduct(s,d.id,false));
 for(let i=0;i<10&&p.status==='building';i++){if(s.cash<0)assert(E.emergencyFunding(s));close(s)}
 assert.equal(p.status,'ready');assert.equal(x.team.length,0);assert(!assignedToProject(s,lead.id));
 const priorCash=s.cash;assert(E.runProductPilot(s,d.id));assert.equal(s.cash,priorCash-pilotFee(d));assert(!E.launchProduct(s,d.id));f=E.forecast(s);assert.equal(f.commerce.pilots.length,1);assert.equal(f.commerce.pilots[0].revenue,0);assert(f.commerce.pilots[0].cogs>0);
 const r=close(s);assert.equal(x.pilot.status,'complete');assert(x.pilot.served>0&&x.pilot.feedback!==null);assert.equal(x.pilotCosts,r.commerce.pilots[0].cogs);assert.match(autoPauseReason(s,r),/pilot|board decision|cash crisis/);await backup(s);
 assert(E.launchProduct(s,d.id));const l=s.commerce.lines.find(l=>l.id===d.id),oldPrice=l.price;assert(E.changeProductPrice(s,d.id,Math.round(oldPrice*1.05)));assert(E.setProductMarketing(s,d.id,1));assert(E.setProductCare(s,d.id,'premium'));
 f=E.forecast(s);assert(f.commerce.lines[0].marketing===500);assert(f.commerce.lines[0].upkeep>0);const oldQuality=l.quality;close(s);assert(l.quality>=oldQuality);assert(x.months===1);assert(x.revenue>0);
 const cash2=s.cash;if(s.cash<upgradeFee(d))throw Error('test needs viable upgrade cash for '+industry);
 assert(E.upgradeProduct(s,d.id,lead.id));assert.equal(s.cash,cash2-upgradeFee(d));assert(assignedToProject(s,lead.id));assert(E.cancelUpgrade(s,d.id));assert(!assignedToProject(s,lead.id));assert(E.upgradeProduct(s,d.id,lead.id));
 for(let i=0;i<12&&x.upgrade;i++){if(s.cash<0)assert(E.emergencyFunding(s));close(s)}
 assert.equal(x.upgrade,null);assert(l.quality>=oldQuality);assert.equal(lifecyclePhase(s,x),'Launch');assert.match(studioView(s,E.forecast(s)),/Investment recovery/);await backup(s);
 const priorContribution=x.contribution,priorRevenue=x.revenue,receivables=clone(s.economy.receivables);assert(E.discontinueProduct(s,d.id));assert.deepEqual(s.economy.receivables,receivables);assert.equal(E.forecast(s).commerce.lines.length,0);assert.equal(E.forecast(s).commerce.studio.marketing,0);assert.equal(E.forecast(s).commerce.studio.upkeep,0);assert(!E.changeProductPrice(s,d.id,oldPrice));close(s);assert.equal(x.contribution,priorContribution);assert.equal(x.revenue,priorRevenue);assert.equal(lifecyclePhase(s,x),'Discontinued');await backup(s);
 assert(studioInvestment(s,d.id)>=projectCost(s,d.id,'standard')+researchFee(d)+pilotFee(d)+2*upgradeFee(d));
});
test('paused project releases employees; cannot resume until conflicting assignments are cleared; cancellation and restart preserve sunk spend',async()=>{
 const s=company('software'),[a,b]=catalog.software,lead=s.employees.find(e=>e.department==='product');assert(E.startProduct(s,a.id,'lean',lead.id));assert(E.pauseProduct(s,a.id,true));assert(E.startProduct(s,b.id,'standard',lead.id));assert(!E.pauseProduct(s,a.id,false));assert(E.cancelProduct(s,b.id));assert(E.pauseProduct(s,a.id,false));assert(E.cancelProduct(s,a.id));const spent=s.commerce.projects.find(p=>p.id===a.id).spent,cash=s.cash;assert(E.startProduct(s,a.id,'standard',lead.id));assert.equal(s.cash,cash-projectCost(s,a.id,'standard'));assert.equal(s.commerce.projects.find(p=>p.id===a.id).spent,spent+projectCost(s,a.id,'standard'));await backup(s);
});
test('pilot without operations produces no feedback and no sample cost; retry is available after capacity recovers',async()=>{
 const s=company(),d=catalog.dooh[0];prepare(s,d.id);const ops=s.employees.find(e=>e.department==='ops');assert(E.reassign(s,ops.id,'finance'));assert(E.runProductPilot(s,d.id));const r=close(s);assert.equal(r.commerce.pilots[0].sold,0);assert.equal(r.commerce.pilots[0].cogs,0);assert.equal(studioItem(s,d.id).pilot.feedback,null);assert(E.hire(s,'ops'));assert(E.runProductPilot(s,d.id));const next=close(s);assert(next.commerce.pilots[0].sold>0);await backup(s);
});
test('research exposes displaced original-business sales and may show negative incremental return',()=>{
 const s=company('software'),d=catalog.software[0];E.setPlan(s,'price',Math.round(I(s).price*1.65));E.setPlan(s,'marketing',10000);for(let i=0;i<4;i++)assert(E.hire(s,'sales'));
 assert(E.researchProduct(s,d.id));const q=studioItem(s,d.id).research;assert(q.displaced>0);assert(q.incremental<0);assert.match(studioView(s,E.forecast(s)),/Not projected to recover/);
});
test('development risk is deterministic, extra cost is actually included once, and pausing removes it',()=>{
 let chosen=null;
 for(let seed=1;seed<250;seed++){const s=company('dooh',seed),d=catalog.dooh[0],lead=s.employees.find(e=>e.department==='product');E.startProduct(s,d.id,'lean',lead.id);if(E.forecast(s).commerce.projects[0].overrun){chosen=s;break}}
 assert(chosen);const s=chosen,d=catalog.dooh[0],f=E.forecast(s),j=f.commerce.projects[0];assert(j.overrun>0);assert.equal(f.development,s.plan.development+j.cost);const paused=clone(s);E.pauseProduct(paused,d.id,true);const g=E.forecast(paused);assert.equal(g.development,s.plan.development);const r=close(s);assert.equal(r.commerce.projects[0].overrun,j.overrun);assert.equal(studioItem(s,d.id).developmentPaid,j.cost);
});
test('legacy ready and live products preserve cash, tested quality, project spending and statements',async()=>{
 const s=company('software'),d=catalog.software[0],{p}=prepare(s,d.id);assert(E.launchProduct(s,d.id));close(s);const old=clone(s);delete old.studio;
 const n=E.normalize(old);assert(n);assert.equal(n.cash,old.cash);assert.deepEqual(n.commerce,old.commerce);assert.deepEqual(n.history,old.history);assert(studioItem(n,d.id).legacy);assert.equal(studioItem(n,d.id).contribution,0);assert.equal(studioInvestment(n,d.id),p.spent);await backup(n);
});
test('invalid product P&L record is rejected instead of silently rewriting accounting',async()=>{
 const s=company();const d=catalog.dooh[0];prepare(s,d.id);E.launchProduct(s,d.id);close(s);const bad=clone(s);bad.history.at(-1).commerce.lines[0].contribution++;await assert.rejects(makeBackup(bad),/product/i);const bad2=clone(s);bad2.studio.items[d.id].contribution++;assert.equal(E.normalize(bad2),null);
});
test('lifecycle matures and declines after age thresholds; upgrade resets freshness',()=>{
 const s=company(),d=catalog.dooh[0],{p}=prepare(s,d.id);E.launchProduct(s,d.id);const x=studioItem(s,d.id);const start=s.month;assert.equal(lifecyclePhase(s,x),'Launch');
 // Isolated phase boundary test; other tests trade through actual upgrades.
 for(const [delta,phase] of [[3,'Growth'],[9,'Maturity'],[16,'Decline']]){const probe=clone(s);probe.month=start+delta;assert.equal(lifecyclePhase(probe,studioItem(probe,d.id)),phase)}
});
test('all 21 catalog products can progress from a funded idea through pilot to commercial launch at appropriate investment plans',async()=>{
 let completed=0,roundTrips=0;
 for(const [industry,products] of Object.entries(catalog))for(const [i,d] of products.entries()){
  const s=company(industry,222+i),lead=s.employees.find(e=>e.department==='product');
  E.hire(s,'product');const assistant=s.employees.filter(e=>e.department==='product').at(-1);
  assert(E.researchProduct(s,d.id,['lean','standard','premium'][i]));
  assert(E.startProduct(s,d.id,['lean','standard','premium'][i],lead.id));assert(E.setProjectTeam(s,d.id,assistant.id,true));
  const p=s.commerce.projects.find(p=>p.id===d.id);for(let n=0;n<10&&p.status==='building';n++){if(s.cash<0)assert(E.emergencyFunding(s));close(s)}assert.equal(p.status,'ready');
  assert(E.runProductPilot(s,d.id));const pilot=close(s);assert(pilot.commerce.pilots[0].sold>0);assert(E.launchProduct(s,d.id));const r=close(s);assert(r.commerce.lines.some(l=>l.id===d.id&&l.sold>0));await backup(s);completed++;roundTrips++;
 }
 assert.equal(completed,21);assert.equal(roundTrips,21);
});
test('new product lifecycle data travels through existing cloud adapter envelope without network',async()=>{
 const s=company('software'),d=catalog.software[0];prepare(s,d.id);assert(E.runProductPilot(s,d.id));close(s);assert(E.launchProduct(s,d.id));assert(E.setProductMarketing(s,d.id,1));close(s);
 const {pack,unpack}=await import('./game-adapter.js');const result=await pack({getItem:()=>JSON.stringify(s)}),restored=await unpack(result.text);
 assert.deepEqual(restored.state.studio,s.studio);assert.equal(restored.state.cash,s.cash);assert.deepEqual(restored.state.history,s.history);
});
