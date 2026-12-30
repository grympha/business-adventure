import test from 'node:test';
import {createCompany,industries,forecast,endMonth,canAdvance,resolveEvent,hire,coach,setPlan,buySectorAsset,emergencyFunding,normalize} from './engine.js';
import {setCreditPolicy,validWorkingCapital} from './economy.js';
import assert from 'node:assert/strict';
function scenario(id,difficulty,seed,managed){
 const s=createCompany({name:'Synthetic economy QA',industry:id,difficulty,seed});let count=0,positiveCashLoss=0,late=0,balance=0;
 for(let i=0;i<17;i++){
  if(s.pending)for(let j=0;j<4;j++)if(resolveEvent(s,j))break;
  if(!canAdvance(s)){if(s.cash<0&&!emergencyFunding(s))break;if(!canAdvance(s))break}
  if(managed){const f=forecast(s);
   if(!s.employees.some(e=>e.department==='ops')&&s.cash>3000)hire(s,'ops');
   const r=forecast(s);
   if(r.hqBottleneck.kind==='assets'&&s.cash>25000&&r.profit>0)buySectorAsset(s);
   else if(r.hqBottleneck.kind==='staff'&&s.employees.length<8&&s.cash>18000&&r.profit>2000)hire(s,'ops');
   for(const e of s.employees)if(e.morale<68&&s.cash>10000)coach(s,e.id);
   if(f.profit<0&&s.cash>0){setPlan(s,'marketing',Math.max(300,s.plan.marketing-500));setPlan(s,'development',Math.max(200,s.plan.development-200))}
   if(f.cash<35000)setCreditPolicy(s,'prompt');else setCreditPolicy(s,'standard');
  }
  const r=endMonth(s);assert(r);count++;assert.equal(r.revenue-r.expenses,r.profit);assert.equal(r.opening+r.profit-r.repay+r.workingCapital.adjustment,r.cash);assert(validWorkingCapital(r.workingCapital,r));assert.equal(s.economy.receivables.reduce((n,x)=>n+x.amount,0),r.workingCapital.closing);assert(normalize(s));if(r.profit>0&&r.cash<r.opening)positiveCashLoss++;late+=r.workingCapital.late;balance=r.workingCapital.closing;
 }
 return {cash:s.cash,rep:s.reputation,satisfaction:s.satisfaction,staff:s.employees.length,count,positiveCashLoss,late,balance,stage:s.stage};
}
test('840 seeded 17-month paths: active management wins; modes differ in survival and cash pressure',()=>{
 let wins=0,harder=0,comparisons=0,positiveCashLoss=0;const survival={relaxed:0,standard:0,challenge:0},managedSurvival={relaxed:0,standard:0,challenge:0};
 const cash={relaxed:[],standard:[],challenge:[]};
 for(const id of Object.keys(industries))for(let seed=1;seed<=20;seed++){
  const modes={};for(const diff of ['relaxed','standard','challenge']){
   const passive=scenario(id,diff,seed,false),managed=scenario(id,diff,seed,true);
   wins+=managed.cash>passive.cash;comparisons++;modes[diff]=managed;survival[diff]+=passive.count===17;managedSurvival[diff]+=managed.count===17;cash[diff].push(managed.cash);positiveCashLoss+=managed.positiveCashLoss;
  }harder+=modes.challenge.cash<modes.standard.cash;
 }
 assert.equal(comparisons,420);assert.equal(wins,420);assert.equal(harder,140);assert(positiveCashLoss>0);
 assert.deepEqual(managedSurvival,{relaxed:140,standard:140,challenge:140});
 assert(survival.relaxed>survival.standard&&survival.standard>survival.challenge);
 const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];const m=Object.fromEntries(Object.entries(cash).map(([k,a])=>[k,median(a)]));assert(m.relaxed>m.standard&&m.standard>m.challenge);
 console.log('Matched cash win:',wins+'/'+comparisons,'passive survival:',survival,'managed median cash:',m);
});
