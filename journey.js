import {newGuide,normalizeGuide,refreshGuide} from './ceo-guide.js';
// Local single-player CEO career, achievements and victory conditions.
export const difficulties={
 standard:{name:'Standard CEO',description:'Balanced market cycles, 30-day customer invoices, moderate costs and occasional late payments.',cost:1.04,acquire:.96,morale:0,pressure:1},
 relaxed:{name:'Learning CEO',description:'Lower costs, smaller credit exposure, no additional late-payment delays and gentler trust penalties.',cost:.88,acquire:.98,morale:1,pressure:.65},
 challenge:{name:'Turnaround CEO',description:'Higher costs, inflation, more frequent industry shocks, stronger morale pressure and slower cash collection. Demands active working-capital management.',cost:1.23,acquire:1.00,morale:-2,pressure:1.35}
};
export const difficultyOf=s=>difficulties[s.journey?.difficulty]||difficulties.standard;
export function newJourney(difficulty='standard',guided=false){return {v:1,difficulty:Object.hasOwn(difficulties,difficulty)?difficulty:'standard',earned:{},legacy:[],victory:null,...(guided?{guide:newGuide()}:{})}}
export const missions=[
 {id:'firstClose',icon:'📋',title:'Open for business',desc:'Close the first month and review your actual financial statement.',tab:'finance',test:s=>s.history.length>0},
 {id:'firstProfit',icon:'💵',title:'First profitable month',desc:'Close a month with positive operating profit. Review price, demand and expenses.',tab:'finance',test:s=>s.flags.firstProfit||s.history.some(h=>h.profit>0)},
 {id:'hire',icon:'👥',title:'Build a team',desc:'Interview and hire a candidate. Monitor capacity, recurring payroll and morale.',tab:'hr',test:s=>s.hr.records.some(x=>x.type==='Hired'||x.type==='Hire')||s.employees.some(e=>e.id>4)},
 {id:'product',icon:'⚗️',title:'Create something new',desc:'Fund a product, assign a lead and launch after testing.',tab:'product',test:s=>s.commerce.lines.length>0},
 {id:'contract',icon:'🤝',title:'Win a customer contract',desc:'Qualify a lead and submit a successful proposal.',tab:'sales',test:s=>s.commerce.contracts.length>0||s.commerce.records.some(x=>x.title==='Contract won')},
 {id:'marketing',icon:'📣',title:'Choose your campaign',desc:'Close a month using a campaign other than the balanced marketing mix.',tab:'market',test:s=>s.market.records.some(x=>x.campaign!=='balanced')},
 {id:'small',icon:'🏢',title:'Small Business',desc:'Meet the first growth milestone by growing profit, cash, team and reputation.',tab:'growth',test:s=>s.stage>=1},
 {id:'executive',icon:'♟️',title:'Build executive leadership',desc:'Appoint one eligible executive. Review the monthly allowance and business benefit.',tab:'board',test:s=>Object.keys(s.governance.executives).length>0||s.governance.records.some(x=>x.title==='Executive appointed')},
 {id:'board',icon:'🎯',title:'Keep the board confident',desc:'Complete a quarterly review with all three strategic targets met.',tab:'board',test:s=>s.governance.reviews.some(x=>x.met===3)},
 {id:'branch',icon:'📍',title:'Open a domestic branch',desc:'Open Penang or Johor Bahru and close one operating month.',tab:'expansion',test:s=>s.history.some(h=>h.branches?.rows?.some(x=>x.region==='Domestic'))},
 {id:'acquisition',icon:'🔗',title:'Acquire a business',desc:'Investigate, acquire and close one subsidiary operating month.',tab:'acquisitions',test:s=>s.history.some(h=>h.acquisitions?.rows?.length)},
 {id:'national',icon:'🇲🇾',title:'National Brand',desc:'Unlock the National Brand milestone. Domestic branch operations are required.',tab:'growth',test:s=>s.stage>=3},
 {id:'regional',icon:'🌏',title:'Regional Leader',desc:'Establish an operating regional branch and reach Regional Leader.',tab:'growth',test:s=>s.stage>=4},
 {id:'global',icon:'🏆',title:'Global Corporation',desc:'Meet the final growth milestone with international operations.',tab:'growth',test:s=>s.stage>=5}
];
export function victoryCriteria(s){
 const last=s.history.at(-1),branches=s.expansion.branches;
 return [{label:'Global Corporation stage',actual:s.stage,target:5},{label:'Domestic branch profitable 3 months',actual:branches.filter(b=>['penang','johor'].includes(b.id)&&b.profitStreak>=3).length,target:1},{label:'Regional branch profitable 3 months',actual:branches.filter(b=>['singapore','jakarta'].includes(b.id)&&b.profitStreak>=3).length,target:1},{label:'Global branch profitable 3 months',actual:branches.filter(b=>['tokyo','london'].includes(b.id)&&b.profitStreak>=3).length,target:1},{label:'Consecutive profitable months',actual:s.profitable,target:6},{label:'Board confidence',actual:s.governance.confidence,target:60},{label:'HQ customer satisfaction',actual:s.satisfaction,target:80},{label:'Group cash reserve',actual:s.cash,target:1000000},{label:'Last closed group revenue',actual:last?.revenue||0,target:650000},{label:'Last closed group staff',actual:last?.staff||0,target:48},{label:'HQ reputation',actual:s.reputation,target:90},{label:'Last closed operating profit',actual:last?.profit||0,target:1}];
}
export function refreshJourney(s,completedMonth=s.month,allowVictory=false){
 if(!s.journey)s.journey=newJourney();
 refreshGuide(s);
 for(const m of missions)if(!Object.hasOwn(s.journey.earned,m.id)&&m.test(s))s.journey.earned[m.id]=completedMonth;
 if(allowVictory&&!s.journey.victory&&!s.closed&&s.history.length&&victoryCriteria(s).every(x=>x.actual>=x.target)){const r=s.history.at(-1);s.journey.victory={month:r.month,cash:s.cash,revenue:r.revenue,profit:r.profit,staff:r.staff??s.employees.length,confidence:s.governance.confidence,difficulty:s.journey.difficulty};return true}
 return false;
}
export function normalizeJourney(o,s){const j=newJourney(o?.difficulty),g=normalizeGuide(o?.guide);if(g)j.guide=g;for(const m of missions)if(Number.isSafeInteger(o?.earned?.[m.id])&&o.earned[m.id]>0)j.earned[m.id]=Math.min(o.earned[m.id],s.month);j.legacy=Array.isArray(o?.legacy)?o.legacy.filter(id=>Object.hasOwn(j.earned,id)):[];const v=o?.victory;if(v&&Number.isSafeInteger(v.month)&&v.month>=1&&v.month<=s.month&&['cash','revenue','profit','staff','confidence'].every(k=>Number.isFinite(v[k])))j.victory={...v,difficulty:j.difficulty};return j}
