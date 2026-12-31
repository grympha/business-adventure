// Fictional working capital and market cycle. Forecasts are deterministic and never mutate state.
const round=Math.round,clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),int=n=>Number.isSafeInteger(n)&&n>=0;
export const creditPolicies={
 prompt:{name:'Prompt payment',description:'Fewer new credit customers. Eligible non-contract sales are collected at delivery.',days:0,acquire:.94},
 standard:{name:'Standard terms',description:'Eligible non-contract invoices due next month (30 days).',days:30,acquire:1},
 extended:{name:'Extended terms',description:'Win more new credit customers, but eligible non-contract invoices are due in two months (60 days).',days:60,acquire:1.07}
};
const profiles={
 software:{credit:.22,cycle:[1,1.02,1.08,1.02,.96,.92,1,1.03,1.08,1.06,1.02,.94],shock:'Subscription renewal pressure',detail:'Higher cancellation pressure and fewer new subscriptions.',acquire:.90,churn:.025},
 food:{credit:.06,cycle:[1,.96,1.05,1.10,1,.98,.95,1,1.03,1.06,1.13,1.1],shock:'Ingredient spoilage',detail:'Food wastage raises effective ingredient cost per order.',cost:1.09},
 retail:{credit:.10,cycle:[1,.92,.98,1.02,1.05,1,.98,.96,1.04,1.09,1.16,1.12],shock:'Supplier price increase',detail:'More expensive inventory raises effective unit cost.',cost:1.08},
 dooh:{credit:.25,cycle:[1,.92,1.01,1.05,.98,.96,1,1.04,1.08,1.1,1.12,1.05],shock:'Screen downtime',detail:'Reduced usable screen inventory limits campaign delivery.',capacity:.87},
 delivery:{credit:.16,cycle:[1,.96,1.03,1.06,.98,1.01,.97,1,1.06,1.1,1.12,1.07],shock:'Fuel price increase',detail:'Higher fuel cost increases the cost per delivery.',cost:1.10},
 mamak:{credit:.04,cycle:[1,.97,1.04,1.10,1.02,.98,.96,1,1.02,1.07,1.12,1.08],shock:'Ingredient spoilage',detail:'Food wastage raises effective ingredient cost per meal.',cost:1.09},
 franchise:{credit:.06,cycle:[1,.97,1.06,1.09,1,.99,.97,1,1.04,1.07,1.12,1.08],shock:'Compliance supply costs',detail:'Required supplies increase direct operating cost per meal.',cost:1.07}
};
const modes={relaxed:{shock:.12,strength:.6,inflation:.018,wage:.02,credit:.6,late:0,contract:.30},standard:{shock:.26,strength:1,inflation:.035,wage:.035,credit:1,late:.08,contract:.50},challenge:{shock:.42,strength:1.35,inflation:.055,wage:.055,credit:1.2,late:.18,contract:.65}};
const mode=s=>modes[s.journey?.difficulty]||modes.standard;
const h=(seed,m)=>{let x=(seed^Math.imul(m+17,0x9e3779b1))>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296};
export const newEconomy=s=>({v:1,start:s.month,seed:(s.market?.seed??s.rng)>>>0,policy:'standard',receivables:[]});
export function normalizeEconomy(raw,s){
 if(raw===undefined)return s.history.some(r=>r.workingCapital)?null:newEconomy(s);
 if(!raw||raw.v!==1||!int(raw.start)||raw.start<1||raw.start>s.month||!int(raw.seed)||raw.seed>0xffffffff||!Object.hasOwn(creditPolicies,raw.policy)||!Array.isArray(raw.receivables)||raw.receivables.length>12)return null;
 const rows=raw.receivables;
 if(!rows.every(x=>x&&int(x.issued)&&x.issued>=raw.start&&x.issued<s.month&&int(x.due)&&x.due>x.issued&&x.due<=x.issued+2&&x.due>=s.month-1&&int(x.amount)&&x.amount>0&&typeof x.late==='boolean'&&(!x.late||x.due===s.month-1)))return null;
 const total=rows.reduce((n,x)=>n+x.amount,0),last=s.history.at(-1)?.workingCapital;
 if(!Number.isSafeInteger(total)||last&&last.closing!==total||!last&&total!==0)return null;
 return {v:1,start:raw.start,seed:raw.seed,policy:raw.policy,receivables:rows.map(x=>({issued:x.issued,due:x.due,amount:x.amount,late:x.late}))};
}
export function setCreditPolicy(s,key){if(s.closed||!s.economy||!Object.hasOwn(creditPolicies,key))return false;s.economy.policy=key;return true}
export function economyFactors(s){
 const e=s.economy||newEconomy(s),p=profiles[s.industry],m=mode(s),elapsed=Math.max(0,s.month-e.start),year=Math.floor(elapsed/12);
 const policy=creditPolicies[e.policy],active=elapsed>0&&h(e.seed,s.month)<m.shock;
 const inflation=Math.min(1.4,Math.pow(1+m.inflation,elapsed/12)),salaryIndex=Math.min(1.45,Math.pow(1+m.wage,year));
 // Original-business credit policy influences only acquisition, not delivered contract quantities.
 const season=1+(p.cycle[elapsed%12]-1)*m.strength,acquire=season*(1+(policy.acquire-1)*p.credit*3)*(active?1+((p.acquire??1)-1)*m.strength:1);
 return {v:1,season,acquire,inflation,salaryIndex,wageReview:(elapsed+1)%12===0&&salaryIndex<1.45?Math.min(m.wage,1.45/salaryIndex-1):0,creditShare:clamp(p.credit*m.credit,0,.45),contractCredit:m.contract,lateRate:m.late,policy:e.policy,days:policy.days,shock:active?p.shock:'No exceptional industry pressure',detail:active?p.detail:'Normal industry conditions for this month.',cost:active?1+((p.cost??1)-1)*m.strength:1,capacity:active?1+((p.capacity??1)-1)*m.strength:1,churn:active?(p.churn??0)*m.strength:0};
}
export const salaryIndex=s=>economyFactors(s).salaryIndex;
// All HQ contracts have agreed invoice terms: a fixed share is paid in 30/60 days.
// The original business and launched products use the current policy; local entities also invoice a location-independent share of sales.
export function projectReceivables(s,commerce,revenue,financePower,f=economyFactors(s),localRevenue=0){
 const month=s.month,rows=s.economy?.receivables||[],opening=rows.reduce((n,x)=>n+x.amount,0),next=[];
 let collected=0,late=0,dueNow=0;
 const lateRate=clamp(f.lateRate-Math.min(.10,Math.max(0,financePower)*.035),0,.25);
 for(const x of rows){
  if(x.due>month){next.push({...x});continue}
  dueNow+=x.amount;
  const delayed=x.late?0:round(x.amount*lateRate);
  collected+=x.amount-delayed;late+=delayed;
  if(delayed)next.push({...x,amount:delayed,late:true});
 }
 const contractRevenue=commerce.contracts.reduce((n,x)=>n+x.revenue,0),nonContract=commerce.revenue-contractRevenue;
 const localCredit=f.days?round(localRevenue*f.creditShare*.8):0,directCredit=f.days?round(nonContract*f.creditShare)+localCredit:0,contractCredit=round(contractRevenue*f.contractCredit);
 const by60=round(contractCredit*.30),by30=contractCredit-by60;const d30=by30+(f.days===30?directCredit:0),d60=by60+(f.days===60?directCredit:0);
 if(d30)next.push({issued:month,due:month+1,amount:d30,late:false});if(d60)next.push({issued:month,due:month+2,amount:d60,late:false});
 const creditSales=directCredit+contractCredit,closing=opening+creditSales-collected,received=revenue-creditSales+collected,adjustment=collected-creditSales;
 return {v:1,opening,creditSales,collected,dueNow,late,closing,received,adjustment,dueNext:next.filter(x=>x.due<=month+1).reduce((n,x)=>n+x.amount,0),dueLater:next.filter(x=>x.due>month+1).reduce((n,x)=>n+x.amount,0),policy:f.policy,directCredit,contractCredit,localCredit,next};
}
export function settleReceivables(s,r,news){
 const {next,...record}=r.workingCapital;s.economy.receivables=next;r.workingCapital=record;
 if(record.late)news(s,'Late customer payments','RM'+record.late+' was not collected on time; scheduled for next month. Review Financials and payment terms.');
 if(r.profit>0&&record.adjustment<0&&r.cash<r.opening)news(s,'Profit is not cash','Credit invoices delayed cash collection even though the business earned an operating profit.');
}
export function validWorkingCapital(w,r){
 if(!w||w.v!==1||!Object.hasOwn(creditPolicies,w.policy))return false;
 for(const k of ['opening','creditSales','collected','dueNow','late','closing','received','dueNext','dueLater','directCredit','contractCredit'])if(!int(w[k]))return false;
 return (w.localCredit===undefined||int(w.localCredit)&&w.localCredit<=w.directCredit)&&Number.isSafeInteger(w.adjustment)&&w.creditSales<=r.revenue&&w.collected<=w.opening&&w.dueNow<=w.opening&&w.dueNow===w.collected+w.late&&w.creditSales===w.directCredit+w.contractCredit&&w.closing===w.opening+w.creditSales-w.collected&&w.received===r.revenue-w.creditSales+w.collected&&w.adjustment===w.collected-w.creditSales&&w.dueNext+w.dueLater===w.closing;
}
export const cashAdjustment=r=>r.workingCapital?.adjustment??0;
