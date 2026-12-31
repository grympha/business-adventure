import {totalDebt} from './capital.js';
// Closed-month briefing. Never use the live forecast or today's staffing to explain a past month.
const finite=Number.isFinite;
const sum=(...xs)=>xs.every(finite)?xs.reduce((a,b)=>a+b,0):null;
const diff=(a,b)=>finite(a)&&finite(b)?a-b:null;
const ratio=(a,b)=>finite(a)&&finite(b)&&b>0?a/b:null;
export const money=n=>finite(n)?(n<0?'−':'')+'RM '+Math.abs(n).toLocaleString('en-MY',{maximumFractionDigits:0}):'—';
export const number=n=>finite(n)?Math.round(n).toLocaleString('en-MY'):'—';
export const signed=(n,fmt=money)=>finite(n)?(n>0?'+':n<0?'−':'')+fmt(Math.abs(n)):'—';
export const percent=n=>finite(n)?(n*100).toFixed(1).replace(/\.0$/,'')+'%':'—';
const costs=[['cogs','Direct costs'],['wages','Payroll'],['rent','Rent / HQ overhead'],['fixed','Other fixed costs'],['marketing','Marketing'],['development','Product / quality'],['service','Customer service']];
const issue=(severity,title,detail,action,tab)=>({severity,title,detail,action,tab});
export function closeSnapshot(s){
 return {v:1,hqStaff:s.employees.length,operations:s.employees.filter(e=>e.department==='ops').length,retention:s.employees.filter(e=>e.risk).length,stage:s.stage,debt:totalDebt(s),price:s.plan.price};
}
function validSnapshot(v){return v?.v===1&&['hqStaff','operations','retention','stage','debt','price'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0)}
export function ceoReport(s,month){
 const rows=s.history||[],r=rows.find(x=>x.month===month);if(!r)return null;
 const prior=rows.find(x=>x.month===r.month-1),snapshot=validSnapshot(r.ceo)?r.ceo:null;
 const start=prior?.cash??(r.month===1&&finite(s.initial)?s.initial:null);
 const changes=[['Revenue','revenue'],['Operating profit','profit'],['Closing cash','cash'],['HQ satisfaction','satisfaction'],['HQ reputation','reputation'],['HQ morale','morale'],['Group headcount','staff']].map(([label,key])=>({label,key,value:finite(r[key])?r[key]:null,change:prior?diff(r[key],prior[key]):null}));
 const drivers=prior?[{label:'Revenue',amount:diff(r.revenue,prior.revenue)},...costs.map(([key,label])=>({label,amount:diff(prior[key],r[key])}))]:[];
 const driverTotal=drivers.length?sum(...drivers.map(x=>x.amount)):null;
 const delta=prior?diff(r.profit,prior.profit):null;
 const reconciled=finite(driverTotal)&&driverTotal===delta;
 const cashBridge={start,transactions:diff(r.opening,start),opening:r.opening,profit:r.profit,repayment:finite(r.repay)?-r.repay:null,invoiceAdjustment:r.workingCapital?.adjustment??0,closing:r.cash,change:diff(r.cash,start)};
 const fulfilled=ratio(r.hqSold,r.hqPotential),groupFulfilled=ratio(r.sold,r.potential),margin=ratio(r.profit,r.revenue);
 const coverage=ratio(r.cash,diff(r.expenses,r.cogs)),issues=[],wins=[];
 const costMix=costs.filter(([key])=>finite(r[key])).map(([key,label])=>({label,amount:r[key],share:ratio(r[key],r.expenses)})).sort((a,b)=>b.amount-a.amount);
 if(r.cash<0)issues.push(issue('critical','Cash crisis','Closing cash was '+money(r.cash)+'. Operations cannot continue with a negative cash balance.','Review available funding and obligations','capital'));
 else if(finite(coverage)&&coverage<1)issues.push(issue('critical','Thin cash reserve','Closing cash covers '+coverage.toFixed(1)+' months of this month’s non-unit operating expenses, before financing and new investments.','Review cash and defer nonessential spending','finance'));
 if(r.workingCapital){
  const w=r.workingCapital;
  if(w.late>0)issues.push(issue('watch','Late customer invoices',money(w.late)+' of scheduled collections were delayed to the next month. Review Finance staffing and payment policy.','Review working capital','finance'));
  if(r.profit>0&&r.cash<r.opening&&w.adjustment<0)issues.push(issue('critical','Profit without positive cash movement',money(r.profit)+' operating profit, but '+money(Math.abs(w.adjustment))+' net cash deferred by invoices. Closing cash declined after financing and collection timing.','Review working capital','finance'));
 }
 if(r.economy&&typeof r.economy.shock==='string'&&!r.economy.shock.startsWith('No exceptional'))issues.push(issue('watch',r.economy.shock,r.economy.detail,'Review market conditions','market'));
 if(r.profit<0)issues.push(issue('critical','Operating loss',money(Math.abs(r.profit))+' of operating loss before payments and one-time transactions.','Review price, expenses and capacity together','finance'));
 else if(r.profit>0)wins.push('Positive operating profit of '+money(r.profit)+'.');
 else issues.push(issue('watch','Break-even month','Operating profit was zero; financing and one-time spending can still reduce cash.','Review margin and costs','finance'));
 if(r.challengeEvents?.length)for(const title of r.challengeEvents){if(title==='CEO scenario ended')issues.push(issue('watch',title,'The deadline or a scenario condition was not met. Your regular career can continue.','Review challenge result','journey'));else wins.push(title+'. Review your CEO journey for the saved result.');}
 const projectIssues=(r.commerce?.projects||[]).filter(p=>p.overrun>0||p.vacant),productLosses=(r.commerce?.lines||[]).filter(l=>Number.isFinite(l.contribution)&&l.contribution<0),pilotResults=r.commerce?.pilots||[];
 if(projectIssues.length)issues.push(issue('watch','Product development needs attention',projectIssues.length+' project(s) had a delay, extra cost or vacant lead.','Review Product Studio','product'));
 if(productLosses.length)issues.push(issue('watch','Live product contribution negative',productLosses.map(x=>x.name+' ('+money(x.contribution)+')').join(', ')+'. Review demand, price and dedicated costs.','Review product performance','product'));
 if(pilotResults.length){const weak=pilotResults.filter(p=>p.feedback===null||p.feedback<60||p.sold<p.demand);if(weak.length)issues.push(issue('watch','Pilot results need review',weak.map(p=>p.name).join(', ')+' did not fully validate customer response or delivery.','Review pilot feedback','product'));else wins.push('Product pilot feedback collected. Review the launch decision in Product Studio.')}
 const bottleneck=r.hqBottleneck;
 if(bottleneck?.kind==='no-ops')issues.push(issue('critical','No HQ delivery capacity','No Operations capacity was available when this month was processed. Independent branches and subsidiaries may still earn revenue.','Review Operations staffing','hr'));
 else if(finite(fulfilled)&&fulfilled<.9){
  const assets=bottleneck?.kind==='assets'||bottleneck?.kind==='both';
  const label=assets?'Operating assets constrained HQ':bottleneck?.kind==='staff'?'Operations staffing constrained HQ':'HQ demand exceeded deliveries';
  issues.push(issue('watch',label,number(r.hqPotential-r.hqSold)+' HQ units unserved ('+percent(fulfilled)+' fulfilled). '+(assets?(typeof bottleneck.label==='string'?bottleneck.label+'. ':'')+'Review operating assets before increasing demand.':bottleneck?.kind==='staff'?'Extra demand alone will not resolve a staffing bottleneck.':'Review staffing and delivery capacity.'),assets&&r.sector?'Review industry operations':'Review Operations staffing',assets&&r.sector?'sector':'hq'));
 }else if(finite(fulfilled)&&fulfilled>=.95&&r.hqSold>0)wins.push('HQ fulfilled '+percent(fulfilled)+' of demand.');
 const localRows=[...(r.branches?.rows||[]),...(r.acquisitions?.rows||[])];
 const localLosses=localRows.filter(x=>x.profit<0),localAssetGaps=localRows.filter(x=>Number.isFinite(x.assetCapacity)&&x.assetCapacity<x.staffCapacity&&x.demand>x.assetCapacity),localDepartures=(r.branches?.rows||[]).filter(x=>x.resignation);
 if(localLosses.length)issues.push(issue('watch','Local operations losing money',localLosses.map(x=>x.name+' ('+money(x.profit)+')').join(', ')+'. Review local operating costs and demand.','Review regional profit and loss','expansion'));
 if(localAssetGaps.length)issues.push(issue('watch','Local equipment limited deliveries',localAssetGaps.map(x=>x.name+' · '+x.assetLabel).join(', ')+'. Additional staff alone would not fix these bottlenecks.','Review local operating assets','expansion'));
 if(localDepartures.length)issues.push(issue('critical','Local staff resigned',localDepartures.map(x=>x.name).join(', ')+'. Review local workload, staffing and team coaching.','Review branch teams','expansion'));
 if(r.commerce?.contractMissed>0)issues.push(issue('critical','Contract delivery shortfall',number(r.commerce.contractMissed)+' committed units missed. Contract delivery affects reputation.','Review commitments in Sales pipeline','sales'));
 if(r.resignations>0||snapshot?.retention>0||r.morale<60){
  const counts=[finite(r.resignations)?number(r.resignations)+' resigned this month':null,snapshot?number(snapshot.retention)+' remaining staff at risk at close':null].filter(Boolean).join(' · ');
  issues.push(issue(r.resignations>0||snapshot?.retention>0?'critical':'watch','People and retention',counts+(counts?'. ':'')+'HQ morale '+number(r.morale)+'/100.','Review workload, morale and pay before closing again','hr'));
 }else if(r.morale>=75&&snapshot?.hqStaff>0)wins.push('HQ morale remained at '+number(r.morale)+'/100.');
 if(r.satisfaction<65||prior&&r.satisfaction<prior.satisfaction-4)issues.push(issue('watch','Customer satisfaction needs attention','HQ satisfaction '+number(r.satisfaction)+'/100'+(prior&&finite(prior.satisfaction)?' ('+signed(r.satisfaction-prior.satisfaction,number)+' pts vs prior month)':'')+'. Delivery, service capacity and quality influence customer satisfaction.','Check support capacity and service budget','hq'));
 else if(r.satisfaction>=80)wins.push('HQ customer satisfaction reached '+number(r.satisfaction)+'/100.');
 if(prior&&finite(r.reputation)&&finite(prior.reputation)&&r.reputation<prior.reputation-3)issues.push(issue('watch','Reputation declining','HQ reputation fell '+number(prior.reputation-r.reputation)+' points. Reputation and trust influence future acquisition.','Review market and customer delivery','market'));
 if(finite(r.repay)&&r.repay>0&&r.profit-r.repay<0)issues.push(issue('watch','Profit does not cover financing payments','Financing payments '+money(r.repay)+' exceed operating profit; operating profit alone did not cover repayments; collections may change cash.','Review repayment schedule','capital'));
 if(finite(cashBridge.transactions)&&cashBridge.transactions<0&&cashBridge.change<0)issues.push(issue('watch','Cash spent before month close','Net pre-close outflow '+money(Math.abs(cashBridge.transactions))+'. Even profitable months can consume cash when investing or paying one-time costs.','Review one-time transactions','finance'));
 if(prior&&finite(delta)&&delta<0&&reconciled){const adverse=drivers.filter(x=>x.amount<0).sort((a,b)=>a.amount-b.amount)[0];if(adverse)issues.push(issue('watch','Operating profit fell',money(Math.abs(delta))+' lower than last month. Largest negative accounting contribution: '+adverse.label+' ('+signed(adverse.amount)+').','Review financial controls','finance'))}
 if(prior&&finite(delta)&&delta>0)wins.push('Operating profit improved by '+money(delta)+' from the previous month.');
 issues.sort((a,b)=>Number(b.severity==='critical')-Number(a.severity==='critical'));
 const status=issues.some(x=>x.severity==='critical')?'Action required':issues.length?'Monitor closely':'Stable month';
 return {r,prior,snapshot,changes,drivers:reconciled?drivers.sort((a,b)=>Math.abs(b.amount)-Math.abs(a.amount)):[],delta,cashBridge,fulfilled,groupFulfilled,margin,coverage,costMix,issues,wins,status};
}
