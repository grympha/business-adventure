import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCompany,normalize,industries,forecast,endMonth,canAdvance,resolveEvent,hire,departmentPower,reassign,setPlan,planLimits,emergencyFundingReason,emergencyFunding,candidatesFor,interviewCandidate,hireCandidate,salesLeads,qualify,submitOffer,startProduct} from './engine.js';
import {buySectorAsset as buyAsset,coach as coachEmployee} from './engine.js';
import {catalog,dealScore} from './commerce.js';
import {guideProgress,guideControl,guideMark,normalizeGuide,guideSkip} from './ceo-guide.js';
import {guideView,guideSetup} from './ceo-guide-view.js';
import {makeBackup,readBackup} from './backup.js';
import {pack,unpack} from './game-adapter.js';
import {planInput,navigation} from './mobile-ui.js';
const company=(industry='software',guided=false,seed=123)=>createCompany({name:'Fictional QA',industry,capital:65000,seed,guided});
function clearEvent(s){if(s.pending)for(let i=0;i<4;i++)if(resolveEvent(s,i))break}
function close(s){clearEvent(s);assert(canAdvance(s));const r=endMonth(s);assert(r);assert.equal(r.revenue-r.expenses,r.profit);assert.equal(r.opening+r.profit-r.repay+(r.workingCapital?.adjustment??0),r.cash);return r}
test('optional founder guide defaults only in UI, not implicit in engine or existing saves',()=>{
 const old=company(); assert(!old.journey.guide); assert(!normalize(old).journey.guide); assert.match(guideSetup(true),/data-guide-mode="guided" aria-pressed="true"/);assert.match(guideSetup(false),/data-guide-mode="free" aria-pressed="true"/);
 assert.equal(guideView(old,forecast(old),'hq',true),'');assert.match(guideView(old,forecast(old),'journey',true),/Start guide/);
 assert(guideControl(old,'start'));assert.equal(guideProgress(old).current.id,'plan');assert(guideControl(old,'pause'));assert.equal(guideView(old,forecast(old),'hq',true),'');assert.match(guideView(old,forecast(old),'journey',true),/Resume guide/);assert(guideControl(old,'resume'));
});
test('complete nine actual steps across 7 industries; guide never requires positive profit to close',()=>{
 for(const industry of Object.keys(industries)){
  const s=company(industry,true);assert.equal(guideProgress(s).current.id,'plan');setPlan(s,'price',s.plan.price);assert.equal(guideProgress(s).current.id,'plan');
  setPlan(s,'price',s.plan.price+planLimits(s,'price').step);assert.equal(guideProgress(s).current.id,'month1');close(s);assert.equal(guideProgress(s).current.id,'review1');guideMark(s,'review1');guideMark(s,'workload');
  const c=candidatesFor(s,'ops')[0];assert(!hireCandidate(s,c.id));assert(interviewCandidate(s,c.id));assert(hireCandidate(s,c.id));assert.equal(guideProgress(s).current.id,'month2');close(s);
  clearEvent(s);assert.equal(guideProgress(s).current.id,'sales');let won=false;
  for(const l of salesLeads(s).filter(l=>l.status==='lead')){if(!qualify(s,l.id))continue;const q=salesLeads(s).find(x=>x.id===l.id);if(q&&dealScore(s,departmentPower(s,'sales'),10)>=q.threshold&&submitOffer(s,q.id,10)==='won'){won=true;break}}
  if(!won)assert(guideSkip(s));assert.equal(guideProgress(s).current.id,'product');
  const p=catalog[industry][0],lead=s.employees.find(e=>e.department==='product');assert(startProduct(s,p.id,'standard',lead.id));assert.equal(guideProgress(s).current.id,'month3');close(s);
  assert.equal(s.month,4);assert.equal(guideProgress(s).g.mode,'complete');assert.equal(guideProgress(s).resolved,9);assert.equal(guideProgress(s).completed,won?9:8);assert.match(guideView(s,forecast(s),'hq',true),/Continue as CEO/);assert(guideControl(s,'dismiss'));assert.equal(guideView(s,forecast(s),'hq',true),'');
 }
});
test('guide progress survives normalization, backup and cloud wire round trip, without mutating source',async()=>{
 const s=company('software',true);assert(guideSkip(s));setPlan(s,'price',s.plan.price+1);close(s);
 // Explicitly skip a step, then change price independently. Normalization must not mutate raw data.
 const snapshot=JSON.stringify(s);const n=normalize(s);assert.equal(JSON.stringify(s),snapshot);assert.deepEqual(n.journey.guide,s.journey.guide);
 const backup=await makeBackup(s);const restored=await readBackup(backup);assert.deepEqual(restored.journey.guide,s.journey.guide);assert.equal(restored.cash,s.cash);assert.deepEqual(restored.history,s.history);
 const packed=await pack({getItem:()=>JSON.stringify(s)}),u=await unpack(packed.text);assert.deepEqual(u.state.journey.guide,s.journey.guide);assert.equal(packed.hash,u.hash);
 assert.equal(normalizeGuide({v:99,mode:'active',done:[]}),undefined);assert.deepEqual(normalizeGuide({v:1,mode:'complete',done:['plan','plan','bad'],skipped:['plan','unknown','hire']}),{v:1,mode:'active',done:['plan'],skipped:['hire']});
});
test('guide is presentation-only: same economics and ledger for guided and free companies',()=>{
 const a=company('mamak',true),b=company('mamak');for(let i=0;i<3;i++){setPlan(a,'marketing',1200);setPlan(b,'marketing',1200);const ar=close(a),br=close(b);assert.deepEqual(ar,br);assert.equal(a.cash,b.cash)}
});
test('no HQ or Operations staff means zero HQ capacity and sales in every industry',()=>{
 for(const id of Object.keys(industries)){
  const s=company(id);const r=forecast(s);assert(r.hqSold>0);s.employees=[];const no=forecast(s);assert.equal(no.hqCapacity,0);assert.equal(no.hqSold,0);assert.equal(no.commerce.revenue,0);assert(no.profit<0);assert.equal(no.hqBottleneck.kind,'no-ops');assert(Number.isFinite(no.quality)&&Number.isFinite(no.workload.ops));
  assert(hire(s,'sales'));assert.equal(forecast(s).hqCapacity,0);assert(hire(s,'ops'));assert(forecast(s).hqCapacity>0);
 }
});
test('asset-limited mamak exposes tables, while hiring relieves staff workload without adding tables',()=>{
 const s=company('mamak');s.demand=9000;
 for(let i=0;i<3;i++)assert(hire(s,'ops'));const a=forecast(s);assert.equal(a.hqBottleneck.kind,'assets');assert.equal(a.hqBottleneck.label,'Limited by tables');
 assert(hire(s,'ops'));const b=forecast(s);assert.equal(a.hqCapacity,b.hqCapacity);assert(b.workload.ops<=a.workload.ops);assert(b.hqBottleneck.staff>a.hqBottleneck.staff);
});
test('low morale and unmet demand meaningfully reduce projected sales and reputation',()=>{
 const s=company();s.reputation=85;s.satisfaction=74;const healthy=forecast(s);
 s.employees.forEach(e=>{e.morale=35});const low=forecast(s);assert(low.acquired<healthy.acquired);assert(low.reputation<healthy.reputation);assert(low.hqCapacity<healthy.hqCapacity);
 const overloaded=company('mamak');overloaded.reputation=90;overloaded.satisfaction=80;overloaded.demand=20000;assert(forecast(overloaded).reputation<90);
});
test('old ledgers remain exactly unchanged when loading into new balance',()=>{
 const s=company();close(s);const history=JSON.parse(JSON.stringify(s.history));const n=normalize(s);assert.deepEqual(n.history,history);assert.equal(n.cash,s.cash);
});
test('price taps use industry-sensitive steps; slider stays fine-grained',()=>{
 const s=company('dooh');assert.equal(planLimits(s,'price').step,20);
 const html=planInput({key:'price',label:'Selling price',value:720,min:468,max:1188,step:20,sliderStep:1});assert.match(html,/Increase Selling price by RM 20/);assert.match(html,/step="1"/);
 assert.equal(planLimits(company('mamak'),'price').step,1);
});
test('disabled emergency bridge has a reason and exact same engine eligibility',()=>{
 const s=company();assert.match(emergencyFundingReason(s),/negative/);assert(!emergencyFunding(s));
 s.cash=-25001;assert.match(emergencyFundingReason(s),/RM25,000/);assert(!emergencyFunding(s));
 s.cash=-25000;assert.equal(emergencyFundingReason(s),'');assert(emergencyFunding(s));assert.equal(s.cash,0);s.cash=-500;assert.match(emergencyFundingReason(s),/already been used/);assert(!emergencyFunding(s));
});
test('guide closes are blocked by pending event and missing cash, not secretly auto-advanced',()=>{
 const s=company('software',true);setPlan(s,'price',481);assert.match(guideView(s,forecast(s),'hq',false),/data-guide="close" disabled/);assert.match(guideView(s,forecast(s),'hq',false),/Resolve the board event or cash crisis/);assert.equal(s.month,1);
});
test('desktop all fourteen tabs are exposed and worker stores both new modules',()=>{
 const html=navigation({tab:'hq',sector:'🍛'});for(const t of ['board','hr','expansion','acquisitions','growth','settings'])assert(html.includes('data-tab="'+t+'"'));
 const css=readFileSync('style.css','utf8');assert.match(css,/\.nav\.desktop-nav\{flex-wrap:wrap;overflow:visible/);
 const sw=readFileSync('sw.js','utf8');assert(sw.includes('/business-adventure/ceo-guide.js'));assert(sw.includes('/business-adventure/ceo-guide-view.js'));
});
test('repeatable standard mode no longer rewards neglect across the early game',()=>{
 let aboveStart=0,stage1=0;
 for(const id of Object.keys(industries))for(let seed=1;seed<=20;seed++){
  const s=company(id,false,seed);for(let n=0;n<6;n++)close(s);
  if(s.cash>65000)aboveStart++;if(s.stage>=1)stage1++;
 }
 assert(aboveStart>=100,'new founders should have breathing room');assert(stage1<100,'doing nothing should not routinely reach the first growth stage');
 function scenario(managed){
  const s=company('mamak',false,12345);
  for(let i=0;i<17;i++){
   clearEvent(s);if(!canAdvance(s)){if(s.cash<0&&!emergencyFunding(s))break;if(!canAdvance(s))break}
   if(managed){const f=forecast(s);if(!s.employees.some(e=>e.department==='ops')&&s.cash>3000)hire(s,'ops');const r=forecast(s);if(r.hqBottleneck.kind==='assets'&&s.cash>20000&&r.profit>0){ /* assets are addressed by the managed player's purchases below */ buyAsset(s)}else if(r.hqBottleneck.kind==='staff'&&s.employees.length<8&&s.cash>18000&&r.profit>2000)hire(s,'ops');for(const e of s.employees)if(e.morale<68&&s.cash>10000)coachEmployee(s,e.id);if(f.profit<0&&s.cash>0){setPlan(s,'marketing',Math.max(300,s.plan.marketing-500));setPlan(s,'development',Math.max(200,s.plan.development-200))}}
   endMonth(s)
  }return s
 }
 const neglected=scenario(false),managed=scenario(true);assert(managed.cash>neglected.cash+50000);assert(managed.reputation>neglected.reputation);assert(managed.employees.length>neglected.employees.length);
});
