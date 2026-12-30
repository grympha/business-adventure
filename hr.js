import {salaryIndex} from './economy.js';
// Fictional personnel model; decisions and values are game mechanics, not employment guidance.
const candidateNames=['Iris','Haikal','Mira','Kenji','Nabil','Alia','Sanjay','Elena','Zafran','Mina','Kai','Amira','Darshan','Maya','Asher','Rania','Vikram','Lily','Idris','Nora','Afiq','Hui','Ruben','Tasha','Rehan','Suri','Kiran','Amani','Owen','Yuna','Rizal','Haris'];
const bandNames=['Junior','Experienced','Senior'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=(n,def=0,a=0,b=10000)=>Number.isFinite(n)?clamp(Math.round(n),a,b):def;
const hash=s=>{let h=2166136261;for(const c of s){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0};
export function newHR(seed){return {v:1,seed:seed>>>0,interviews:[],hired:[],records:[],resignations:0}}
export function employeeHR(e,raw={}){return {...e,experience:num(raw.experience,Math.max(1,e.level*2-1),0,40),adaptability:num(raw.adaptability,65,40,95),reliability:num(raw.reliability,70,40,95),benchmark:num(raw.benchmark,e.salary,500,50000),reviewMonth:num(raw.reviewMonth,0),reviewScore:num(raw.reviewScore,e.performance,0,100),lastCoach:num(raw.lastCoach,0),lastRaise:num(raw.lastRaise,0),warnings:num(raw.warnings,0,0,5),lastWarning:num(raw.lastWarning,0),plan:raw.plan&&['active','passed','failed'].includes(raw.plan.status)?{status:raw.plan.status,due:num(raw.plan.due,0),start:num(raw.plan.start,0),target:60}:null,risk:raw.risk&&Number.isSafeInteger(raw.risk.since)?{since:num(raw.risk.since,0),months:num(raw.risk.months,1,1,2),reason:['morale','workload','pay'].includes(raw.risk.reason)?raw.risk.reason:'morale'}:null}}
export function normalizeHR(raw,seed,month){const h=newHR(raw?.v===1?num(raw.seed,seed,0,0xffffffff):seed);
 if(raw?.v===1){for(const k of ['interviews','hired'])h[k]=Array.isArray(raw[k])?raw[k].filter(v=>typeof v==='string'&&v.startsWith(month+':')).slice(0,18):[];h.records=Array.isArray(raw.records)?raw.records.filter(r=>r&&Number.isFinite(r.month)&&typeof r.type==='string'&&typeof r.name==='string'&&typeof r.detail==='string').slice(0,120):[];h.resignations=num(raw.resignations,0,0,10000)}return h}
export function careerTitle(e,department){const titles=['Junior','Specialist','Senior','Team Lead','Manager'];return titles[clamp(e.level-1,0,4)]+' · '+department}
export function candidatePool(s,d,industry){return [0,1,2].map((i)=>{
 const id=s.month+':'+d.id+':'+i,h=hash(s.hr.seed+':'+id),j=(shift,range)=>(h>>>shift)%range;
 const experience=[0,3,6][i]+j(3,2),skill=[52,68,82][i]+j(7,9),salary=Math.round(d.salary*industry.wage*salaryIndex(s)*([.82,1.12,1.46][i]+j(14,5)*.015)/50)*50;
 const reliability=clamp([62,75,82][i]+j(19,9),45,95),adaptability=clamp([78,67,58][i]+j(24,10),40,95);
 const workSample=clamp(Math.round(skill*.65+reliability*.35),0,100);
 const name=candidateNames[(h+7*i)%candidateNames.length]+' '+String.fromCharCode(65+(h>>>12)%26)+'.';
 return {id,department:d.id,name,band:bandNames[i],experience,skill,salary,reliability,adaptability,workSample,fee:700,interviewed:s.hr.interviews.includes(id),hired:s.hr.hired.includes(id)};
 })}
export function interview(s,c){if(s.closed||!c||c.hired||s.hr.interviews.includes(c.id))return false;s.hr.interviews.push(c.id);return true}
export function riskReason(e,workload){if(e.morale<=42)return 'morale';if(e.morale<62&&workload>135)return 'workload';if(e.salary<e.benchmark*.83&&e.morale<65)return 'pay';return null}
export const riskText={morale:'Low morale',workload:'Sustained workload pressure',pay:'Pay below fictional benchmark'};
export function record(s,type,e,detail){s.hr.records.unshift({month:s.month,type,name:e.name,detail});s.hr.records=s.hr.records.slice(0,120)}
export function reviewEmployee(s,e){if(!e||s.closed||e.reviewMonth===s.month)return false;e.reviewMonth=s.month;e.reviewScore=e.performance;record(s,'Performance review',e,'Score '+e.performance+'/100 · morale '+e.morale+'/100. '+(e.performance<55?'Improvement needed.':e.performance>=75?'Strong performance.':'Meeting expectations.'));return true}
export function canWarn(s,e){return !!e&&e.reviewMonth===s.month&&e.reviewScore<55&&e.lastWarning!==s.month&&e.warnings<5}
export function warning(s,e){if(s.closed||!canWarn(s,e))return false;e.warnings++;e.lastWarning=s.month;record(s,'Performance warning',e,'Documented low review score. Warnings: '+e.warnings+'. Plan and coaching available.');return true}
export function canPlan(s,e){return !!e&&e.reviewMonth===s.month&&e.reviewScore<60&&e.plan?.status!=='active'}
export function improvementPlan(s,e){if(s.closed||!canPlan(s,e))return false;e.plan={status:'active',start:s.month,due:s.month+1,target:60};record(s,'Improvement plan',e,'Two month-ends to improve performance to 60. Coaching and workload support recommended.');return true}
export function coachResult(s,e){e.performance=clamp(e.performance+6,0,100);e.morale=clamp(e.morale+7,0,100);e.lastCoach=s.month;record(s,'Coaching',e,'Performance +6 · morale +7.');return true}
export function raiseResult(s,e,amount){e.salary+=amount;e.morale=clamp(e.morale+12,0,100);e.lastRaise=s.month;record(s,'Pay review',e,'Monthly salary increased RM'+amount+'; morale +12.');return true}
export function canPerformanceRelease(e){return e.warnings>=2&&e.plan?.status==='failed'&&e.performance<60}
export function hrMonthEnd(s,r,news){
 let departures=[];
 for(const e of s.employees){
  const w=r.workload[e.department]||0;
  // Improvement plans assist recovery, but continued overload still matters.
  if(e.plan?.status==='active'){
   if(w<=110)e.performance=clamp(e.performance+3,0,100);
   if(s.month>=e.plan.due){e.plan.status=e.performance>=e.plan.target?'passed':'failed';if(e.plan.status==='passed')e.warnings=0;record(s,'Improvement plan '+e.plan.status,e,'Final performance '+e.performance+'/100. '+(e.plan.status==='passed'?'Warnings cleared.':'Review workload and decide a next step.'));news(s,'Performance plan '+e.plan.status,e.name+' ended the plan with performance '+e.performance+'/100.')}
  }
  if(e.performance<55&&e.tenure%3===0)news(s,'Performance concern',e.name+' is below 55 performance. Conduct a documented review and consider coaching.');
  const reason=riskReason(e,w);
  if(!reason){if(e.risk){record(s,'Retention restored',e,'Risk cleared after conditions improved.');news(s,'Retention improved',e.name+' no longer has an active resignation warning.')}e.risk=null;continue}
  if(!e.risk){e.risk={since:s.month,months:1,reason};record(s,'Retention warning',e,riskText[reason]+'. Address before the next monthly close.');news(s,'Retention warning',e.name+' may resign: '+riskText[reason]+'. Review morale, pay or workload before closing next month.')}
  else{e.risk.months++;e.risk.reason=reason;if(e.risk.months>=2)departures.push(e)}
 }
 for(const e of departures){s.employees=s.employees.filter(x=>x.id!==e.id);s.hr.resignations++;record(s,'Resigned',e,'Unresolved '+riskText[e.risk.reason].toLowerCase()+' after a warning. Last month payroll already paid.');news(s,'Employee resigned',e.name+' resigned after an unresolved retention warning. Review staffing, workload and succession.')}
 return departures.length;
}
