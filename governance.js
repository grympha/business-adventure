// Fictional executive appointments, quarterly accountability and multi-month crisis response.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),round=Math.round;
const int=(v,f,a,b)=>Number.isFinite(v)?clamp(round(v),a,b):f;
export const roles=[
 {id:'cfo',name:'CFO · Chief Financial Officer',department:'finance',allowance:900,benefit:'Additional 4% reduction in direct unit costs'},
 {id:'coo',name:'COO · Chief Operating Officer',department:'ops',allowance:1000,benefit:'HQ delivery capacity +15%'},
 {id:'cmo',name:'CMO · Chief Marketing Officer',department:'sales',allowance:900,benefit:'HQ new-customer acquisition +15%'},
 {id:'cto',name:'CTO · Chief Technology Officer',department:'product',allowance:1000,benefit:'HQ monthly product quality +2 points'},
 {id:'chro',name:'CHRO · Chief People Officer',department:'people',allowance:800,benefit:'HQ employees gain +2 morale per month'}
];
export const strategies={
 balanced:{name:'Balanced recovery',description:'Protect earnings, customer trust and people.'},
 profitability:{name:'Profitable growth',description:'Prioritize operating profit, cash and revenue.'},
 customers:{name:'Customer-first',description:'Prioritize satisfaction, reputation and sustainable profit.'},
 people:{name:'People-first',description:'Prioritize morale, retention and sustainable profit.'}
};
export const eligibleExecutives=(s,id)=>{const role=roles.find(x=>x.id===id);return role?s.employees.filter(e=>e.department===role.department&&e.skill>=55&&e.performance>=60&&e.tenure>=1):[]};
export function activeExecutive(s,id){const role=roles.find(x=>x.id===id),person=s.employees.find(e=>e.id===s.governance?.executives[id]);return role&&person?.department===role.department?person:null}
export const executivePayroll=s=>roles.reduce((a,x)=>a+(activeExecutive(s,x.id)?x.allowance:0),0);
export const executiveEffects=s=>({cost:activeExecutive(s,'cfo')?0.96:1,capacity:activeExecutive(s,'coo')?1.15:1,acquisition:activeExecutive(s,'cmo')?1.15:1,quality:activeExecutive(s,'cto')?2:0,morale:activeExecutive(s,'chro')?2:0});
export function makeTargets(s,strategy='balanced',start=s.month){
 const recent=s.history.slice(-3),avg=(key)=>recent.length?recent.reduce((a,r)=>a+(r[key]||0),0)/recent.length:0;
 const profit=Math.max(0,round(avg('profit')*3)),rev=Math.max(0,round(avg('revenue')*3)),morale=s.employees.length?round(s.employees.reduce((a,e)=>a+e.morale,0)/s.employees.length):0;
 const t={profit:Math.max(0,round(profit*.85)),cash:Math.max(0,round(s.cash*.9)),revenue:round(rev*1.06),reputation:Math.min(100,s.reputation+3),satisfaction:Math.min(100,Math.max(60,s.satisfaction+3)),morale:Math.min(100,Math.max(60,morale)),resignations:0};
 const keys=strategy==='profitability'?['profit','cash','revenue']:strategy==='customers'?['satisfaction','reputation','profit']:strategy==='people'?['morale','resignations','profit']:['profit','reputation','morale'];
 if(strategy==='profitability')t.profit=Math.max(0,round(profit*1.12));
 return {strategy,start,due:start+2,targets:keys.map(key=>({key,target:t[key]}))};
}
export function newGovernance(s){return {v:1,executives:{},confidence:70,plan:makeTargets(s),reviews:[],records:[],crisis:null}}
export function normalizeGovernance(o,s){
 const g=newGovernance(s);if(!o||o.v!==1)return g;
 for(const r of roles){const e=s.employees.find(e=>e.id===o.executives?.[r.id]&&e.department===r.department);if(e)g.executives[r.id]=e.id}
 g.confidence=int(o.confidence,70,0,100);
 const p=o.plan;if(p&&Object.hasOwn(strategies,p.strategy)&&Number.isSafeInteger(p.start)&&p.start<=s.month&&p.due===p.start+2&&p.due>=s.month&&Array.isArray(p.targets)&&p.targets.length===3&&p.targets.every(x=>x&&['profit','cash','revenue','reputation','satisfaction','morale','resignations'].includes(x.key)&&Number.isFinite(x.target)))g.plan=p;
 g.reviews=Array.isArray(o.reviews)?o.reviews.filter(x=>x&&Number.isFinite(x.month)&&Array.isArray(x.results)).slice(0,36):[];
 g.records=Array.isArray(o.records)?o.records.filter(x=>x&&Number.isFinite(x.month)&&typeof x.title==='string'&&typeof x.detail==='string').slice(0,60):[];
 if(o.crisis&&Number.isFinite(o.crisis.remaining)&&o.crisis.remaining>0)g.crisis={name:String(o.crisis.name||'Major crisis').slice(0,80),remaining:int(o.crisis.remaining,1,1,3),acquisition:int(o.crisis.acquisition,0,-50,0),cost:int(o.crisis.cost,0,0,40),quality:int(o.crisis.quality,0,-10,0)};
 return g;
}
export function recordBoard(s,title,detail){s.governance.records.unshift({month:s.month,title,detail});s.governance.records=s.governance.records.slice(0,60)}
export function appointExecutive(s,roleId,employeeId){const role=roles.find(r=>r.id===roleId),e=eligibleExecutives(s,roleId).find(x=>x.id===employeeId);if(!role||!e||s.closed||s.governance.executives[roleId]===employeeId)return false;s.governance.executives[roleId]=employeeId;recordBoard(s,'Executive appointed',e.name+' · '+role.name+' · monthly leadership allowance RM'+role.allowance+'.');return true}
export function removeExecutive(s,id){if(s.closed||!s.governance.executives[id])return false;delete s.governance.executives[id];recordBoard(s,'Executive role vacated',roles.find(x=>x.id===id)?.name+' · employee retains their regular job and salary.');return true}
export function reconcileExecutives(s){for(const role of roles)if(s.governance.executives[role.id]&&!activeExecutive(s,role.id)){delete s.governance.executives[role.id];recordBoard(s,'Executive vacancy',role.name+' · previous appointee left the department or company.')}}
export function chooseStrategy(s,key){if(s.closed||!Object.hasOwn(strategies,key)||s.month!==s.governance.plan.start)return false;s.governance.plan=makeTargets(s,key);return true}
export function targetProgress(s,r=null){
 const p=s.governance.plan,months=s.history.filter(x=>x.month>=p.start&&x.month<=p.due),last=months.at(-1),sum=k=>months.reduce((a,x)=>a+(x[k]||0),0);
 const values={profit:sum('profit'),revenue:sum('revenue'),cash:last?.cash??s.cash,reputation:last?.reputation??s.reputation,satisfaction:last?.satisfaction??s.satisfaction,morale:last?.morale??(s.employees.length?round(s.employees.reduce((a,e)=>a+e.morale,0)/s.employees.length):0),resignations:sum('resignations')};
 return p.targets.map(t=>({...t,value:values[t.key],met:t.key==='resignations'?values[t.key]<=t.target:values[t.key]>=t.target}));
}
export function settleBoard(s,r,news){
 reconcileExecutives(s);
 const g=s.governance;
 if(g.crisis&&--g.crisis.remaining<=0){news(s,'Major crisis effects ended',g.crisis.name+' no longer affects upcoming months.');g.crisis=null}
 if(s.month!==g.plan.due)return;
 const results=targetProgress(s),met=results.filter(x=>x.met).length,delta=[-16,-8,5,12][met],before=g.confidence;g.confidence=clamp(before+delta,0,100);
 g.reviews.unshift({month:s.month,strategy:g.plan.strategy,results,met,confidence:g.confidence,delta:g.confidence-before});g.reviews=g.reviews.slice(0,36);
 recordBoard(s,'Quarterly board review',strategies[g.plan.strategy].name+' · '+met+'/3 targets met · confidence '+g.confidence+'/100.');
 news(s,'Quarterly board review',met+'/3 strategic targets met. Board confidence '+g.confidence+'/100.'+(g.confidence<40?' New equity investment is suspended until confidence recovers.':''));
 g.plan=makeTargets(s,g.plan.strategy,s.month+1);
}
export const majorCrises=[
 {major:true,id:'major-supply',title:'Major supply disruption',body:'A fictional supply partner fails to meet its obligations. Your direct unit costs will remain elevated until the disruption is resolved.',choices:[
 {label:'Secure alternative supply',desc:'RM4,000 now · direct costs +5% for 1 month',cost:4000,crisis:{remaining:1,cost:5}},
 {label:'Negotiate a temporary agreement',desc:'RM1,500 now · direct costs +12% for 2 months',cost:1500,crisis:{remaining:2,cost:12}},
 {label:'Absorb the disruption',desc:'No upfront cost · direct costs +25% for 3 months',cost:0,crisis:{remaining:3,cost:25}}]},
 {major:true,id:'major-trust',title:'Major customer trust crisis',body:'A service failure has damaged confidence in your fictional company. Decide how to communicate and fund recovery.',choices:[
 {label:'Transparent recovery program',desc:'RM5,000 now · reputation +4 · HQ acquisition −5% for 1 month',cost:5000,reputation:4,crisis:{remaining:1,acquisition:-5}},
 {label:'Targeted customer support',desc:'RM1,800 now · HQ acquisition −12% for 2 months',cost:1800,crisis:{remaining:2,acquisition:-12}},
 {label:'Conserve cash and defer',desc:'No upfront cost · reputation −6 · HQ acquisition −25% for 3 months',cost:0,reputation:-6,crisis:{remaining:3,acquisition:-25}}]},
 {major:true,id:'major-quality',title:'Product reliability crisis',body:'Fictional QA failures require a response. Short-term savings can create longer product-quality problems.',choices:[
 {label:'Fund a full quality review',desc:'RM4,500 now · quality +5 · HQ quality −1 per month for 1 month',cost:4500,quality:5,crisis:{remaining:1,quality:-1}},
 {label:'Prioritize critical repairs',desc:'RM1,500 now · HQ quality −3 per month for 2 months',cost:1500,crisis:{remaining:2,quality:-3}},
 {label:'Delay improvements',desc:'No upfront cost · HQ quality −5 per month for 3 months',cost:0,crisis:{remaining:3,quality:-5}}]}
];
export function activateCrisis(s,e,c){if(!c.crisis)return;s.governance.crisis={name:e.title,remaining:c.crisis.remaining,acquisition:c.crisis.acquisition||0,cost:c.crisis.cost||0,quality:c.crisis.quality||0};recordBoard(s,'Major crisis response',e.title+' · '+c.label+' · '+c.desc)}
