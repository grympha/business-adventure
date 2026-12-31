// Fictional product economics. Forecasts are pure; all trading outcomes settle once per actual month.
const round=Math.round,clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),integer=n=>Number.isSafeInteger(n),nonneg=n=>integer(n)&&n>=0;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const pct=n=>clamp(round(n),0,100);
export const carePlans={lean:{label:'Lean upkeep',factor:.45,wear:2},standard:{label:'Standard upkeep',factor:1,wear:0},premium:{label:'Premium upkeep',factor:1.7,wear:-1}};
export const projectPaces={normal:{label:'Normal pace',factor:1,boost:0},fast:{label:'Accelerated pace',factor:2,boost:9}};
const empty=(s,p,l)=>({from:s.month,legacy:!!(p||l),research:null,extraSpend:0,team:[],paused:false,pace:'normal',cancelledAt:0,pilot:null,marketing:0,care:'standard',marketDemand:null,satisfaction:l?75:65,freshness:l?s.month:0,launchEffect:l?1:.9,retiredAt:0,upgrade:null,contribution:0,served:0,revenue:0,direct:0,marketingPaid:0,upkeepPaid:0,developmentPaid:0,pilotCosts:0,months:0});
export function newStudio(s,products){
 return {v:1,lastClose:s.month-1,items:Object.fromEntries(products.map(d=>[d.id,empty(s,s.commerce.projects.find(p=>p.id===d.id),s.commerce.lines.find(l=>l.id===d.id))]))};
}
export const studioItem=(s,id)=>s.studio?.items?.[id];
const safeMoneyKeys=['extraSpend','contribution','served','revenue','direct','marketingPaid','upkeepPaid','developmentPaid','pilotCosts','months'];
export function normalizeStudio(raw,s,products){
 const n=newStudio(s,products);
 if(raw===undefined)return n;
 if(!raw||raw.v!==1||!raw.items||!nonneg(raw.lastClose)||raw.lastClose>=s.month)return null;
 n.lastClose=raw.lastClose;
 for(const d of products){
  const o=raw.items[d.id],x=n.items[d.id];if(!o)continue;
  if(!safeMoneyKeys.every(k=>integer(o[k])&&(k==='contribution'||o[k]>=0))||!integer(o.from)||o.from<1||o.from>s.month)return null;
  for(const k of safeMoneyKeys)x[k]=o[k];
  if(x.contribution!==x.revenue-x.direct-x.marketingPaid-x.upkeepPaid-x.developmentPaid-x.pilotCosts)return null;
  x.from=o.from;x.legacy=!!o.legacy;
  x.team=Array.isArray(o.team)?[...new Set(o.team.filter(id=>nonneg(id)&&id>0))].slice(0,2):[];
  x.paused=!!o.paused;x.pace=Object.hasOwn(projectPaces,o.pace)?o.pace:'normal';
  x.cancelledAt=nonneg(o.cancelledAt)&&o.cancelledAt<=s.month?o.cancelledAt:0;
  x.marketing=integer(o.marketing)?clamp(o.marketing,0,5000):0;x.care=Object.hasOwn(carePlans,o.care)?o.care:'standard';
  x.marketDemand=o.marketDemand===null?null:nonneg(o.marketDemand)?Math.min(o.marketDemand,10000000):null;x.satisfaction=integer(o.satisfaction)?pct(o.satisfaction):65;
  x.freshness=nonneg(o.freshness)&&o.freshness<=s.month?o.freshness:x.freshness;
  x.launchEffect=[.78,.9,1,1.08].includes(o.launchEffect)?o.launchEffect:x.launchEffect;
  x.retiredAt=nonneg(o.retiredAt)&&o.retiredAt<=s.month?o.retiredAt:0;
  if(o.research){
   const q=o.research,keys=['month','fee','marketDemand','low','high','price','unitCost','capacity','units','displaced','incremental','investment','upkeep','peerLow','peerHigh'];
   if(!keys.every(k=>integer(q[k])&&(k==='incremental'||q[k]>=0))||q.month<1||q.month>s.month||q.low>q.marketDemand||q.high<q.marketDemand||q.units>q.capacity||q.displaced>q.units)return null;
   x.research=Object.fromEntries(keys.map(k=>[k,q[k]]));
  }
  if(o.pilot){
   const p=o.pilot;if(!['running','complete'].includes(p.status)||!integer(p.started)||p.started<1||p.started>s.month||!nonneg(p.refines)||!nonneg(p.sample)||!nonneg(p.served)||p.served>p.sample||!(p.feedback===null||integer(p.feedback)&&p.feedback>=0&&p.feedback<=100))return null;
   x.pilot={status:p.status,started:p.started,refines:p.refines,sample:p.sample,served:p.served,feedback:p.feedback};
  }
  if(o.upgrade){
   const u=o.upgrade;if(!nonneg(u.lead)||u.lead<1||!nonneg(u.started)||u.started<1||u.started>s.month||!nonneg(u.progress)||u.progress>=100)return null;x.upgrade={lead:u.lead,started:u.started,progress:u.progress};
  }
  const p=s.commerce.projects.find(z=>z.id===d.id),l=s.commerce.lines.find(z=>z.id===d.id);
  if(!p||p.status!=='building'){x.paused=false;x.team=[]}
  if(!p||p.status!=='ready'||l){if(x.pilot?.status==='running')x.pilot=null}
  if(!l||x.retiredAt)x.upgrade=null;
  if(l&&!x.freshness)x.freshness=s.month;
  // A cached older client can trade without these records. Keep the company
  // and known spending, don't fabricate the missing product economics.
  if(raw.lastClose<s.month-1){x.legacy=true;if(l)x.marketDemand=null;}
 }
 n.lastClose=s.month-1;return n;
}
export function activeDevelopment(s,p){return p.status==='building'&&!studioItem(s,p.id)?.paused}
export function activeProjects(s){return s.commerce.projects.filter(p=>activeDevelopment(s,p)).length+Object.values(s.studio?.items||{}).filter(x=>!!x.upgrade&&!x.retiredAt).length}
export function studioBusy(s,id,exclude=null){
 return s.commerce.projects.some(p=>p.id!==exclude&&activeDevelopment(s,p)&&(p.lead===id||studioItem(s,p.id)?.team.includes(id)))||Object.entries(s.studio?.items||{}).some(([k,x])=>k!==exclude&&x.upgrade?.lead===id&&!x.retiredAt);
}
export function validProductEmployee(s,id){return s.employees.find(e=>e.id===id&&e.department==='product')}
export function researchFee(d){return Math.max(350,round(d.baseCost*.07/50)*50)}
export function pilotFee(d){return Math.max(450,round(d.baseCost*.09/50)*50)}
export function upgradeFee(d){return Math.max(900,round(d.baseCost*.32/50)*50)}
export function upkeepBase(d){return Math.max(100,round(d.baseCost*.025/25)*25)}
const demandReference=(s,I,d,quality,price)=>I.demand*d.demand*(.4+quality/100)*(.55+s.reputation/100)*(1+s.stage*.28)*clamp(1.4-price/(I.price*d.price)*.4,.55,1.3);
export function researchCase(s,I,d,r,investment){
 const price=round(I.price*d.price),unitCost=round(I.cost*d.cost*(r.studioCostFactor||1)+price*(I.royalty||0)),marketDemand=Math.max(1,round(demandReference(s,I,d,72,price)*(r.economy?.season||1)));
 const low=Math.max(1,round(marketDemand*.78)),high=round(marketDemand*1.22),capacity=Math.max(0,r.hqCapacity-r.commerce.contracts.reduce((a,v)=>a+v.sold,0)-r.commerce.lines.reduce((a,v)=>a+v.sold,0)-(r.commerce.pilots||[]).reduce((a,v)=>a+v.sold,0));
 const units=Math.min(capacity,marketDemand),displaced=Math.max(0,units-Math.max(0,capacity-r.commerce.baseSold)),baseMargin=r.commerce.baseSold?(r.commerce.baseRevenue-r.commerce.baseCogs)/r.commerce.baseSold:Math.max(0,s.plan.price-I.cost),upkeep=upkeepBase(d),incremental=round(units*(price-unitCost)-displaced*baseMargin-upkeep);
 const peers=s.market.peers.map(p=>p.price);return {month:s.month,fee:researchFee(d),marketDemand,low,high,price,unitCost,capacity,units,displaced,incremental,investment,upkeep,peerLow:Math.min(...peers),peerHigh:Math.max(...peers)};
}
export function projectWork(s,d,p,plan,kind='build'){
 const x=studioItem(s,d.id),u=kind==='upgrade'?x.upgrade:p;
 const lead=validProductEmployee(s,u.lead),extras=kind==='upgrade'?[]:(x?.team||[]).map(id=>validProductEmployee(s,id)).filter(e=>e&&e.id!==u.lead);
 const staff=lead?[lead,...extras]:[],paused=kind==='build'&&x?.paused;
 if(paused||!lead)return {id:d.id,kind,paused:!!paused,vacant:!lead,staff:staff.length,step:0,cost:0,overrun:0,next:u.progress,quality:0,complete:false};
 const pace=projectPaces[kind==='upgrade'?'normal':x.pace],power=staff.reduce((sum,e,i)=>sum+(e.skill*.31+e.performance*.14+e.morale*.07)/(i===0?1.15:3.7),0);
 const avgMorale=staff.reduce((a,e)=>a+e.morale,0)/staff.length,avgSkill=staff.reduce((a,e)=>a+e.skill,0)/staff.length,avgPerf=staff.reduce((a,e)=>a+e.performance,0)/staff.length;
 const risk=clamp(.14+(70-avgMorale)*.006+(65-avgSkill)*.003+(kind==='build'&&p.plan==='lean'?.09:0)+(pace.boost?.07:0),.05,.42),shock=(hash(s.commerce.seed+':'+d.id+':'+kind+':'+s.month)%1000)/1000<risk;
 const step=clamp(round(power+plan.progress+pace.boost-(shock?10:0)),8,58),next=Math.min(100,u.progress+step),base=round(Math.max(100,d.baseCost*.016)*pace.factor),overrun=shock?round(d.baseCost*.055):0,cost=base+overrun;
 const quality=clamp(round(25+avgSkill*.42+avgPerf*.18+s.quality*.13+plan.quality+(p?.refines||0)*6+Math.min(5,extras.length*2)),35,97);
 return {id:d.id,kind,paused:false,vacant:false,staff:staff.length,step,cost,overrun,next,quality,complete:next===100};
}
export function lifecyclePhase(s,x){
 if(x.retiredAt)return 'Discontinued';
 const age=Math.max(0,s.month-x.freshness);
 return age<3?'Launch':age<9?'Growth':age<16?'Maturity':'Decline';
}
export function lineDemand(s,I,d,l,e,ctx={}){
 const x=studioItem(s,l.id),age=Math.max(0,s.month-x.freshness);
 const lifecycle=age<3?.88+age*.07:age<9?1.05:age<16?1.02:Math.max(.58,1.02-(age-15)*.035);
 const marketing=1+Math.min(.36,Math.sqrt(x.marketing/500)*.12),retention=clamp(.76+x.satisfaction/250,.75,1.17),sales=1+Math.min(.14,(ctx.sales||0)*.035);
 const peers=s.market.peers,peerPrice=peers.reduce((a,p)=>a+p.price,0)/peers.length,peerQuality=peers.reduce((a,p)=>a+p.quality,0)/peers.length,competition=clamp(1+(peerPrice/I.price-1)*.22+(l.quality-peerQuality)*.004,.82,1.18);
 const target=Math.max(1,round(demandReference(s,I,d,l.quality,l.price)*competition*lifecycle*x.launchEffect*marketing*retention*sales*(e?.season||1)));
 return x.marketDemand===null?target:Math.max(1,round(x.marketDemand*.35+target*.65));
}
export function liveMetrics(s,d,l,demand,sold,revenue,cogs,ctx={}){
 const x=studioItem(s,d.id),care=carePlans[x.care],upkeep=round(upkeepBase(d)*care.factor*(ctx.inflation||1)),marketing=x.marketing;
 const service=sold?Math.min(1,(ctx.supportCapacity||0)/Math.max(1,ctx.totalDemand||sold)):0,delivery=demand?sold/demand:1;
 const satisfaction=pct(x.satisfaction*.6+(l.quality*.50+delivery*34+service*16)*.4-Math.max(0,1-delivery)*8);
 const nextQuality=clamp(l.quality-care.wear,35,97),nextDemand=Math.max(1,round(demand*(.74+.26*delivery)));
 return {marketing,upkeep,contribution:revenue-cogs-marketing-upkeep,satisfaction,nextQuality,nextDemand,phase:lifecyclePhase(s,x),quality:l.quality};
}
export function launchStudio(s,id){
 const x=studioItem(s,id),p=s.commerce.projects.find(p=>p.id===id);if(!x)return;
 const tested=x.pilot?.status==='complete'&&x.pilot.refines===p.refines&&x.pilot.served>0;
 x.launchEffect=tested?(x.pilot.feedback>=72?1.08:x.pilot.feedback>=60?1:.78):.9;
 x.satisfaction=tested?clamp(x.pilot.feedback,45,90):65;x.freshness=s.month;x.marketDemand=null;x.team=[];x.paused=false;
}
export function pilotFeedback(p,sample,served,ctx){if(!served)return null;return pct(p.quality*.64+served/Math.max(1,sample)*24+Math.min(1,(ctx.supportCapacity||0)/Math.max(1,ctx.totalDemand||sample))*12)}
export function studioRange(s,r){
 const c=r.commerce;
 for(const [id,x] of Object.entries(s.studio.items)){
  const l=c.lines.find(z=>z.id===id),pilot=c.pilots.find(z=>z.id===id),job=c.projects.filter(z=>z.id===id).reduce((a,z)=>a+z.cost,0);
  if(![x.contribution+(l?.contribution||0)-(pilot?.cogs||0)-job,x.served+(l?.sold||0),x.revenue+(l?.revenue||0),x.direct+(l?.cogs||0),x.marketingPaid+(l?.marketing||0),x.upkeepPaid+(l?.upkeep||0),x.developmentPaid+job,x.pilotCosts+(pilot?.cogs||0)].every(Number.isSafeInteger))return false;
 }
 return true;
}
export function studioInvestment(s,id){const x=studioItem(s,id),p=s.commerce.projects.find(p=>p.id===id);return (p?.spent||0)+(x?.extraSpend||0)}
export function settleStudio(s,r,news,product){
 const c=r.commerce;if(!s.studio||r.month<=s.studio.lastClose)return;
 for(const job of c.projects||[]){
  const x=studioItem(s,job.id),p=s.commerce.projects.find(z=>z.id===job.id),d=product(s,job.id);
  x.developmentPaid+=job.cost;x.contribution-=job.cost;
  if(job.overrun)news(s,'Product development issue',d.name+' · '+(job.kind==='upgrade'?'upgrade':'development')+' slowed; RM'+job.overrun+' additional project cost included in this close.');
  if(job.kind==='upgrade'&&x.upgrade){
   if(job.complete){const l=s.commerce.lines.find(l=>l.id===job.id);l.quality=clamp(l.quality+9,35,97);x.freshness=s.month+1;x.launchEffect=1.08;x.satisfaction=pct(x.satisfaction+4);x.upgrade=null;news(s,'Product upgrade released',d.name+' improved quality and renewed market lifecycle.');}
   else x.upgrade.progress=job.next;
  }else if(p?.status==='building'){
   const previous=p.progress;p.progress=job.next;
   if(job.complete){p.status='ready';p.quality=job.quality;x.team=[];news(s,'Product ready',d.name+' completed testing with quality '+p.quality+'/100. Choose a pilot, refine or launch.');}
   else if(job.vacant&&s.month%2===0)news(s,'Project paused',d.name+' needs an available Product employee.');
   else if(previous<30&&p.progress>=30||previous<75&&p.progress>=75)news(s,'Project advanced',d.name+' moved to the next development stage.');
  }
 }
 for(const row of c.pilots||[]){
  const x=studioItem(s,row.id),p=s.commerce.projects.find(p=>p.id===row.id);
  if(x.pilot?.status!=='running'||!p)continue;
  x.pilot={...x.pilot,status:'complete',served:row.sold,feedback:row.feedback};
  x.pilotCosts+=row.cogs;x.contribution-=row.cogs;
  news(s,'Pilot completed',row.name+' · '+row.sold+'/'+row.demand+' samples delivered · '+(row.feedback===null?'no customer feedback':row.feedback+'/100 feedback')+'. Review commercial launch readiness.');
 }
 for(const row of c.lines||[]){
  const x=studioItem(s,row.id),l=s.commerce.lines.find(z=>z.id===row.id);if(!x||!l)continue;
  x.contribution+=row.contribution;x.revenue+=row.revenue;x.direct+=row.cogs;x.marketingPaid+=row.marketing;x.upkeepPaid+=row.upkeep;x.served+=row.sold;x.months++;
  // Upgrades complete after the current month. Preserve their improvement
  // when applying this month's old-quality performance.
  if((c.projects||[]).some(j=>j.id===row.id&&j.kind==='upgrade'&&j.complete)){l.quality=clamp(row.nextQuality+9,35,97);x.satisfaction=pct(row.satisfaction+4);}else{l.quality=row.nextQuality;x.satisfaction=row.satisfaction;}
  x.marketDemand=row.nextDemand;
 }
 s.studio.lastClose=r.month;
}
