// Optional onboarding. Only bounded progress metadata is stored, never money or new simulation rules.
export const GUIDE_STEPS=Object.freeze([
 {id:'plan',chapter:1,title:'Plan your first month',tab:'finance',jump:'plan',why:'Price, marketing and quality change the forecast. More demand is useful only if your team can deliver.',instruction:'Open Financials and change any price or budget. Compare the projected revenue, operating profit and closing cash.',cta:'Explore pricing & budgets'},
 {id:'month1',chapter:1,title:'Close Month 1',why:'A forecast is an estimate until the company operates. A month-end records actual income, expenses and cash.',instruction:'Check your plan, then close your first month. Profit is not required to complete this step.',cta:'Close month'},
 {id:'review1',chapter:1,title:'Read the financial statement',tab:'finance',jump:'report',why:'Revenue is not profit. Cost of sales, payroll and other expenses reduce it, while invoice collection timing and financing payments change closing cash.',instruction:'Review the actual statement and compare operating profit with closing cash.',cta:'Review financial statement'},
 {id:'workload',chapter:2,title:'Find the busiest department',tab:'hq',jump:'office',why:'When a team is overloaded, delivery quality and morale may suffer. Hiring is not the only solution.',instruction:'Review workload in Headquarters. Compare capacity and demand before adding recurring payroll.',cta:'Review the office'},
 {id:'hire',chapter:2,title:'Interview and build your team',tab:'hr',jump:'recruit',why:'A recruitment fee is paid once, but salary recurs monthly. Compare work samples, skill and reliability before hiring.',instruction:'Interview a candidate, review the salary and hire one employee if your budget and office capacity allow.',cta:'Open Recruitment'},
 {id:'month2',chapter:2,title:'Close Month 2',why:'Check whether your new workforce can serve more customers without creating unmanageable costs.',instruction:'Review the forecast, resolve any board decision, then close your second month.',cta:'Close month'},
 {id:'sales',chapter:3,title:'Win a customer contract',tab:'sales',jump:'sales',why:'Large contracts add demand, not guaranteed profit. Discounting can improve acceptance but reduces unit margin.',instruction:'Qualify a lead, compare proposal score and required score, then submit an offer. If declined, learn from the result and try another lead, or skip this step.',cta:'Open Sales pipeline'},
 {id:'product',chapter:3,title:'Start developing a product',tab:'product',jump:'product',why:'Development ties up cash and part of your Product team’s capacity. Launch only after quality testing is complete.',instruction:'Choose an investment plan, assign an available Product lead and fund a project. Development progresses when months close.',cta:'Open Product studio'},
 {id:'month3',chapter:3,title:'Close Month 3',why:'Growth is sustainable when cash, quality, employees and customer trust are healthy together.',instruction:'Resolve any board event, check your forecast and close your third month. Then continue your normal CEO journey.',cta:'Complete month'}
]);
export const GUIDE_CHAPTERS=['Plan & operate','Build your team','Grow smarter'];
const ids=GUIDE_STEPS.map(s=>s.id),has=id=>ids.includes(id);
const ordered=list=>ids.filter(id=>list.includes(id));
export function newGuide(){return {v:1,mode:'active',done:[],skipped:[]}}
export function normalizeGuide(value){
 if(!value||typeof value!=='object'||value.v!==1)return undefined;
 const done=ordered(Array.isArray(value.done)?value.done:[]),skipped=ordered(Array.isArray(value.skipped)?value.skipped:[]).filter(id=>!done.includes(id));
 const finished=done.length+skipped.length===ids.length;
 const mode=finished?(value.mode==='dismissed'?'dismissed':'complete'):(value.mode==='paused'?'paused':'active');
 return {v:1,mode,done,skipped}
}
export function guideProgress(s){
 const g=s?.journey?.guide;if(!g)return null;
 const current=GUIDE_STEPS.find(step=>!g.done.includes(step.id)&&!g.skipped.includes(step.id))||null;
 return {g,current,completed:g.done.length,skipped:g.skipped.length,total:ids.length,resolved:g.done.length+g.skipped.length}
}
const mutable=s=>s?.journey?.guide&&['active','paused'].includes(s.journey.guide.mode);
function finishIfReady(s){
 const p=guideProgress(s);if(p&&!p.current&&['active','paused'].includes(p.g.mode))p.g.mode=p.g.mode==='paused'?'dismissed':'complete'
}
export function guideMark(s,id){
 if(!mutable(s)||!has(id))return false;
 const g=s.journey.guide;if(g.done.includes(id))return false;
 g.done=ordered([...g.done,id]);g.skipped=g.skipped.filter(k=>k!==id);finishIfReady(s);return true
}
export function guideSkip(s){
 const p=guideProgress(s);if(p?.g.mode!=='active'||!p.current)return false;
 p.g.skipped=ordered([...p.g.skipped,p.current.id]);finishIfReady(s);return true
}
export function refreshGuide(s){
 if(!mutable(s))return;
 // History is capped in long careers; month numbers remain a reliable record of completed monthly closes.
 for(let n=1;n<=3;n++)if(s.month>n||s.history?.some(h=>h.month>=n))guideMark(s,'month'+n);
 if(s.hr?.records?.some(x=>x.type==='Hired'&&String(x.detail).includes('Interview work sample')))guideMark(s,'hire');
 if(s.commerce?.contracts?.length||s.commerce?.records?.some(x=>x.title==='Contract won'))guideMark(s,'sales');
 if(s.commerce?.projects?.length||s.commerce?.lines?.length||s.commerce?.records?.some(x=>x.title==='Project funded'))guideMark(s,'product');
 finishIfReady(s)
}
export function guideControl(s,action){
 if(!s?.journey||s.closed)return false;
 const g=s.journey.guide;
 if(action==='start'&&!g){s.journey.guide=newGuide();refreshGuide(s);return true}
 if(action==='resume'&&g?.mode==='paused'){g.mode='active';refreshGuide(s);return true}
 if(action==='pause'&&g?.mode==='active'){g.mode='paused';return true}
 if(action==='dismiss'&&g?.mode==='complete'){g.mode='dismissed';return true}
 if(action==='skip')return guideSkip(s);
 return false
}
export function busiestDepartment(s,r){
 const active=['sales','ops','product','support','finance','people'].filter(id=>s.employees?.some(e=>e.department===id)&&Number.isFinite(r?.workload?.[id]));
 return active.reduce((best,id)=>best&&r.workload[best]>=r.workload[id]?best:id,null)
}
