// Fictional, deterministic scenario starts and close-only achievement tracking.
// Keep the existing career and accounting rules intact; no rewards affect cash.
const round=Math.round;
const goal=(id,label,target,unit,tab)=>({id,label,target,unit,tab});
export const scenarios={
 cashflow:{title:'Cash Flow Rescue',icon:'💳',tag:'WORKING CAPITAL',industry:'software',capital:45000,difficulty:'standard',deadline:8,seed:17201,
  brief:'A software company spent RM30,000 preparing its launch. Only RM15,000 remains, and customers expect 60-day payment terms.',
  lesson:'Learn how cash collection, credit terms and spending affect a profitable business.',
  goals:[goal('collections','Collect customer invoices',15000,'rm','finance'),goal('cash','Closing cash reserve',30000,'rm','finance'),goal('profitStreak','Consecutive profitable closes',2,'months','finance')]},
 people:{title:'People Turnaround',icon:'👥',tag:'TEAM RECOVERY',industry:'mamak',capital:65000,difficulty:'standard',deadline:7,seed:17202,
  brief:'Your restaurant has lost its Operations employee. The three remaining team members have morale of 55%, and customers are dissatisfied.',
  lesson:'Rebuild the team, coach employees and match table capacity to demand.',
  goals:[goal('deliveryStreak','Months in a row fulfilling ≥90% of HQ demand',3,'months','sector'),goal('morale','HQ morale at close',80,'pct','hr'),goal('staff','HQ employees at close',4,'people','hr'),goal('profitStreak','Consecutive profitable closes',3,'months','finance'),goal('cash','Closing cash reserve',35000,'rm','finance')]},
 trust:{title:'Win Back Customers',icon:'🎯',tag:'BRAND RECOVERY',industry:'retail',capital:65000,difficulty:'standard',deadline:12,seed:17203,
  brief:'An online retailer starts with reputation 30%, satisfaction 42%, quality 45% and a reduced customer base.',
  lesson:'Improve service and quality, deliver consistently and earn repeat business.',
  goals:[goal('satisfaction','HQ customer satisfaction',80,'pct','hq'),goal('reputation','HQ reputation',65,'pct','market'),goal('profitStreak','Consecutive profitable closes',2,'months','finance'),goal('cash','Closing cash reserve',30000,'rm','finance')]},
 bootstrap:{title:'Bootstrapped Founder',icon:'📈',tag:'CAPITAL DISCIPLINE',industry:'dooh',capital:45000,difficulty:'challenge',deadline:12,seed:17204,
  brief:'Start a DOOH network in Turnaround difficulty with RM45,000. Build the company using earned cash only.',
  lesson:'Make disciplined investments and use operating profit instead of loans or equity.',
  noFunding:true,goals:[goal('revenue','Monthly group revenue',100000,'rm','finance'),goal('cash','Closing cash reserve',100000,'rm','finance'),goal('profitStreak','Consecutive profitable closes',4,'months','finance'),goal('noFunding','No loan, equity, bridge or invoice advance',1,'yes','capital')]},
 expansion:{title:'National Expansion',icon:'🌏',tag:'REGIONAL STRATEGY',industry:'franchise',capital:100000,difficulty:'standard',deadline:16,seed:17205,
  brief:'Build a restaurant franchise network. Open Penang and Johor Bahru, then make both locations consistently profitable.',
  lesson:'Balance setup investment, local equipment, staffing and working capital across multiple sites.',
  goals:[goal('domestic','Domestic branches with ≥2 profitable months',2,'branches','expansion'),goal('cash','Closing cash reserve',65000,'rm','finance'),goal('profitStreak','Consecutive group profitable closes',3,'months','finance')]}
};
export const scenarioFor=id=>Object.hasOwn(scenarios,id)?scenarios[id]:null;
export const legacyGoals=[
 {id:'sustainable',title:'Sustainable Empire',icon:'🏆',desc:'12 consecutive months with operating profit and at least RM1 million closing cash.',target:12,tab:'finance',qualifies:(s,r)=>r.profit>0&&r.cash>=1000000},
 {id:'global',title:'Global Operations Excellence',icon:'🌍',desc:'6 consecutive months with profitable branches in all three regions and at least 90% group delivery.',target:6,tab:'expansion',qualifies:(s,r)=>regionsProfitable(r)&&r.potential>0&&r.sold/r.potential>=.90},
 {id:'people',title:'People-first Employer',icon:'🤝',desc:'6 consecutive months with HQ morale ≥80%, all local branch morale ≥70%, at least one staffed branch in each region, and zero resignations.',target:6,tab:'hr',qualifies:(s,r)=>s.employees.length>=4&&r.morale>=80&&r.resignations===0&&['Domestic','Regional','Global'].every(z=>r.branches.rows.some(b=>b.region===z))&&r.branches.rows.every(b=>b.localMorale>=70&&!b.resignation)},
 {id:'fortress',title:'Fortress Balance Sheet',icon:'🛡️',desc:'3 consecutive months with RM5 million closing cash, operating profit and no remaining debt or invoice advance.',target:3,tab:'capital',qualifies:(s,r)=>r.profit>0&&r.cash>=5000000&&r.financing.remainingDebt===0},
 {id:'portfolio',title:'Diversified Portfolio',icon:'🔗',desc:'3 consecutive months with all three subsidiaries profitable and at least one completed integration.',target:3,tab:'acquisitions',qualifies:(s,r)=>r.acquisitions.rows.length===3&&r.acquisitions.rows.every(b=>b.profit>0)&&s.acquisitions.subs.some(b=>b.mode!=='preserve'&&b.remaining===0)}
];
const regionsProfitable=r=>['Domestic','Regional','Global'].every(z=>r.branches.rows.some(b=>b.region===z&&b.profit>0));
const emptySandbox=start=>({start,lastClose:start===null?0:start-1,streaks:Object.fromEntries(legacyGoals.map(g=>[g.id,0])),earned:{}});
export function newChallenges(s,id){
 const cfg=scenarioFor(id);
 return {v:1,scenario:cfg?{id,status:'active',settledAt:null,reason:null,externalFunding:false,values:Object.fromEntries(cfg.goals.map(g=>[g.id,0])),lastClose:0}:null,sandbox:emptySandbox(s.journey?.victory?s.month:null)};
}
// Configure only a freshly founded company. Do not call on migration or restore.
export function applyScenarioStart(s,I){
 const p=s.challenges.scenario;if(!p)return;
 if(p.id==='cashflow'){
  s.cash-=30000;s.transactions.unshift({month:1,label:'Scenario pre-launch setup (game)',amount:-30000});s.economy.policy='extended';
 }else if(p.id==='people'){
  s.employees=s.employees.filter(e=>e.department!=='ops');for(const e of s.employees)e.morale=55;s.satisfaction=50;
 }else if(p.id==='trust'){
  s.satisfaction=42;s.reputation=30;s.quality=45;s.demand=round(I.demand*.7);
 }
 s.news.unshift({month:1,title:'CEO scenario: '+scenarios[p.id].title,body:scenarios[p.id].brief});
}
const isInt=n=>Number.isSafeInteger(n)&&n>=0;
const allowedReasons=['goals achieved','deadline missed','outside financing accepted','company closed','tracking gap from an older app version'];
export function normalizeChallenges(raw,s){
 if(raw===undefined)return newChallenges(s,null);
 if(!raw||raw.v!==1||!raw.sandbox||typeof raw.sandbox!=='object')return null;
 const n=newChallenges(s,null),p=raw.scenario,b=raw.sandbox;
 if(p!==null){
  const cfg=scenarioFor(p?.id);
  if(!cfg||cfg.industry!==s.industry||cfg.capital!==s.initial||cfg.difficulty!==s.journey.difficulty||!['active','won','failed','interrupted'].includes(p.status)||typeof p.externalFunding!=='boolean'||!isInt(p.lastClose)||p.lastClose>=s.month||p.lastClose>cfg.deadline)return null;
  if(!p.values||!cfg.goals.every(g=>Number.isSafeInteger(p.values[g.id])&&(g.id==='cash'||p.values[g.id]>=0)))return null;
  if(p.status==='active'){if(p.settledAt!==null||p.reason!==null||p.lastClose>=cfg.deadline||cfg.noFunding&&p.externalFunding)return null;}
  else if(!isInt(p.settledAt)||p.settledAt<1||p.settledAt>s.month||p.settledAt>cfg.deadline||!allowedReasons.includes(p.reason)||p.status==='won'&&(p.reason!=='goals achieved'||p.settledAt!==p.lastClose||cfg.noFunding&&p.externalFunding||!cfg.goals.every(g=>p.values[g.id]>=g.target))||p.status==='interrupted'&&p.reason!=='tracking gap from an older app version'||p.status==='failed'&&(!['deadline missed','outside financing accepted','company closed'].includes(p.reason)||p.reason==='deadline missed'&&(p.settledAt!==cfg.deadline||p.lastClose!==cfg.deadline)||p.reason==='outside financing accepted'&&(!cfg.noFunding||!p.externalFunding||p.settledAt!==p.lastClose+1)||p.reason==='company closed'&&p.settledAt!==p.lastClose+1))return null;
  n.scenario={id:p.id,status:p.status,settledAt:p.settledAt,reason:p.reason,externalFunding:p.externalFunding,lastClose:p.lastClose,values:Object.fromEntries(cfg.goals.map(g=>[g.id,p.values[g.id]]))};
  // A cached prior app can trade without recording v1.7 criteria. Preserve the
  // entire company, never infer a result from untracked closes or reject valid cash.
  if(p.status==='active'&&p.lastClose<s.month-1){n.scenario.status='interrupted';n.scenario.settledAt=Math.min(cfg.deadline,s.month-1);n.scenario.reason='tracking gap from an older app version';}else if(p.status==='active'&&s.closed){n.scenario.status='failed';n.scenario.settledAt=s.month;n.scenario.reason='company closed';}
 }
 if(s.journey.victory){
  if(b.start===null){if(b.lastClose!==0||!b.streaks||!b.earned||Object.keys(b.earned).length||legacyGoals.some(g=>b.streaks[g.id]!==0))return null;n.sandbox=emptySandbox(s.month);}
  else {
   if(!isInt(b.start)||b.start<=s.journey.victory.month||b.start>s.month||!isInt(b.lastClose)||b.lastClose<b.start-1||b.lastClose>s.month-1||!b.streaks||!b.earned)return null;
   n.sandbox=emptySandbox(b.start);n.sandbox.lastClose=b.lastClose;
   for(const g of legacyGoals){
    const v=b.streaks[g.id],earned=b.earned[g.id];
    if(!isInt(v)||v>g.target||v>b.lastClose-b.start+1)return null;
    if(earned!==undefined){if(v!==g.target||!isInt(earned)||earned<b.start+g.target-1||earned>b.lastClose)return null;n.sandbox.earned[g.id]=earned;}
    else if(v===g.target)return null;
    n.sandbox.streaks[g.id]=b.lastClose<s.month-1&&!earned?0:v;
   }
   if(b.lastClose<s.month-1)n.sandbox.lastClose=s.month-1;
  }
 }else if(b.start!==null||b.lastClose!==0||!b.streaks||!b.earned||Object.keys(b.earned).length||legacyGoals.some(g=>b.streaks[g.id]!==0))return null;
 return n;
}
function settleScenario(p,status,month,reason,announce){
 p.status=status;p.settledAt=month;p.reason=reason;
 announce?.(status==='won'?'CEO scenario completed':'CEO scenario ended',scenarios[p.id].title+' · '+reason+'. Your company can continue its normal career.');
}
export const fundingEndsScenario=s=>!!(s.challenges?.scenario?.status==='active'&&scenarioFor(s.challenges.scenario.id)?.noFunding);
export function noteOutsideFunding(s,announce){
 const p=s.challenges?.scenario;if(!p||p.status!=='active')return;
 p.externalFunding=true;
 if(scenarios[p.id].noFunding){p.values.noFunding=0;settleScenario(p,'failed',s.month,'outside financing accepted',announce);}
}
export function closeScenario(s,announce){const p=s.challenges?.scenario;if(p?.status==='active')settleScenario(p,'failed',s.month,'company closed',announce);}
const streak=(rows,pred)=>{let n=0;for(let i=rows.length-1;i>=0;i--){if(!pred(rows[i]))break;n++;}return n};
export function scenarioValues(s,r){
 const rows=s.history.filter(h=>h.month<=r.month),p=s.challenges.scenario;
 const values={collections:rows.reduce((a,h)=>a+(h.workingCapital?.collected||0),0),cash:r.cash,
  profitStreak:streak(rows,h=>h.profit>0),deliveryStreak:streak(rows,h=>h.hqPotential>0&&h.hqSold/h.hqPotential>=.9),morale:r.morale,staff:s.employees.length,
  satisfaction:r.satisfaction,reputation:r.reputation,revenue:r.revenue,noFunding:p.externalFunding?0:1,domestic:s.expansion.branches.filter(b=>['penang','johor'].includes(b.id)&&b.profitStreak>=2).length};
 return Object.fromEntries(scenarios[p.id].goals.map(g=>[g.id,values[g.id]]));
}
export function settleChallenges(s,r,announce){
 const c=s.challenges,p=c.scenario,events=[];
 const notify=(title,body)=>{events.push(title);announce?.(title,body)};
 if(p?.status==='active'&&r.month>p.lastClose){
  const cfg=scenarios[p.id];p.lastClose=r.month;p.values=scenarioValues(s,r);
  if(cfg.goals.every(g=>p.values[g.id]>=g.target))settleScenario(p,'won',r.month,'goals achieved',notify);
  else if(r.month>=cfg.deadline)settleScenario(p,'failed',r.month,'deadline missed',notify);
 }
 if(s.journey.victory){
  const b=c.sandbox;if(b.start===null){b.start=r.month+1;b.lastClose=r.month;}
  if(r.month>=b.start&&r.month>b.lastClose){if(r.month!==b.lastClose+1)for(const g of legacyGoals)if(!b.earned[g.id])b.streaks[g.id]=0;b.lastClose=r.month;for(const g of legacyGoals){
   if(b.earned[g.id])continue;
   b.streaks[g.id]=g.qualifies(s,r)?Math.min(g.target,b.streaks[g.id]+1):0;
   if(b.streaks[g.id]===g.target){b.earned[g.id]=r.month;notify('Sandbox achievement: '+g.title,'Completed through actual trading months. Your original Global Corporation victory remains unchanged.');}
  }}
 }
 return events;
}
