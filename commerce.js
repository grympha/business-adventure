import {studioItem,studioBusy,activeProjects,activeDevelopment,validProductEmployee,projectWork,lineDemand,liveMetrics,pilotFeedback,launchStudio} from './product-studio.js';
// Fictional products and customer contracts. All prices/demand are simulation values.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),rnd=n=>Math.round(n);
const num=(v,f=0,a=0,b=1e9)=>Number.isFinite(v)?clamp(Math.round(v),a,b):f;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export const catalog={
 software:[
  {id:'analytics',name:'Analytics Add-on',icon:'📊',desc:'Performance and reporting dashboard subscription.',baseCost:6500,price:1.15,cost:.95,demand:.22},
  {id:'mobile',name:'Mobile Workspace',icon:'📱',desc:'Mobile access platform for new customers.',baseCost:8500,price:1.05,cost:.85,demand:.30},
  {id:'enterprise',name:'Enterprise Suite',icon:'🗄️',desc:'Higher-value automation and management subscription.',baseCost:12000,price:1.55,cost:1.35,demand:.18}],
 food:[
  {id:'seasonal',name:'Seasonal Menu',icon:'🍱',desc:'A limited seasonal meal offering.',baseCost:4200,price:1.12,cost:1.15,demand:.24},
  {id:'family',name:'Family Combo',icon:'🥘',desc:'Meal bundle for family customers.',baseCost:5500,price:1.38,cost:1.45,demand:.19},
  {id:'catering',name:'Catering Package',icon:'🍽️',desc:'Prepared meal orders for fictional events.',baseCost:7500,price:1.60,cost:1.45,demand:.16}],
 retail:[
  {id:'premium',name:'Premium Range',icon:'🛍️',desc:'Premium items with a higher selling price.',baseCost:6000,price:1.45,cost:1.45,demand:.18},
  {id:'bundle',name:'Curated Bundle',icon:'🎁',desc:'Bundled goods aimed at repeat buyers.',baseCost:4800,price:1.20,cost:1.10,demand:.26},
  {id:'online',name:'Online Exclusive',icon:'📦',desc:'An online-exclusive assortment.',baseCost:6800,price:1.10,cost:.96,demand:.30}],
 dooh:[
 {id:'programmatic',name:'Programmatic Campaign',icon:'📡',desc:'Automated digital ad inventory packages.',baseCost:7800,price:1.15,cost:.95,demand:.24},
 {id:'transit',name:'Transit Media Package',icon:'🚌',desc:'Campaign slots across fictional transit displays.',baseCost:9500,price:1.35,cost:1.15,demand:.23},
 {id:'retailmedia',name:'Retail Media Network',icon:'🖥️',desc:'Premium point-of-sale screen campaign packages.',baseCost:11000,price:1.55,cost:1.25,demand:.2}],
 delivery:[
 {id:'sameday',name:'Same-Day Delivery',icon:'⚡',desc:'Premium time-sensitive parcel deliveries.',baseCost:4500,price:1.45,cost:1.3,demand:.2},
 {id:'bulkroute',name:'Business Bulk Routes',icon:'🚚',desc:'Optimized repeat parcel delivery routes.',baseCost:6200,price:1.08,cost:.88,demand:.3},
 {id:'coldchain',name:'Temperature-Controlled Delivery',icon:'❄️',desc:'Fictional specialist delivery service.',baseCost:9000,price:1.7,cost:1.6,demand:.13}],
 mamak:[
 {id:'breakfast',name:'Roti & Teh Breakfast Set',icon:'🫓',desc:'Affordable breakfast combos.',baseCost:3000,price:1.10,cost:.94,demand:.29},
 {id:'nasi',name:'Nasi Kandar Set',icon:'🍚',desc:'Signature lunch and dinner meals.',baseCost:4300,price:1.45,cost:1.4,demand:.23},
 {id:'supper',name:'Late-Night Supper Menu',icon:'🌙',desc:'Group meals for late-night customers.',baseCost:5200,price:1.28,cost:1.2,demand:.25}],
 franchise:[
 {id:'signaturecombo',name:'Signature Brand Combo',icon:'🍔',desc:'Licensed combo menu with consistent standards.',baseCost:5500,price:1.23,cost:1.15,demand:.26},
 {id:'drive',name:'Express Takeaway',icon:'🥡',desc:'Quick-service meal orders for takeaway.',baseCost:7000,price:1.10,cost:.9,demand:.34},
 {id:'party',name:'Group Meal Package',icon:'🍗',desc:'Larger branded orders for fictional group events.',baseCost:8200,price:1.58,cost:1.5,demand:.16}]
};
export const buildPlans={lean:{name:'Lean',factor:.8,quality:-7,progress:0},standard:{name:'Standard',factor:1,quality:0,progress:5},premium:{name:'Premium',factor:1.4,quality:8,progress:9}};
const clients=['Orchard Group','Meridian Works','Cedar Collective','Northstar Studio','Harbour Partners','Atlas Network','Bayview Enterprise','Pioneer Collective','Juniper Group','Summit Partners','Silverline Ventures','Mosaic Works'];
export function newCommerce(seed){return {v:1,seed:seed>>>0,projects:[],lines:[],opps:[],contracts:[],records:[]}}
export function product(s,id){return catalog[s.industry]?.find(x=>x.id===id)}
export function normalizeCommerce(raw,s){const v=newCommerce(raw?.v===1?num(raw.seed,s.rng,0,0xffffffff):s.rng);if(raw?.v!==1)return v;const valid=new Set(catalog[s.industry].map(x=>x.id)),used=new Set();
 v.projects=Array.isArray(raw.projects)?raw.projects.filter(p=>p&&valid.has(p.id)&&!used.has(p.id)&&used.add(p.id)&&Object.hasOwn(buildPlans,p.plan)&&['building','ready','launched','cancelled'].includes(p.status)).slice(0,3).map(p=>({id:p.id,plan:p.plan,lead:num(p.lead,0,0,1e6),spent:num(p.spent),progress:num(p.progress,0,0,100),quality:num(p.quality,0,0,100),status:p.status,started:num(p.started,1),refines:num(p.refines,0,0,3)})):[];
 const lines=new Set();v.lines=Array.isArray(raw.lines)?raw.lines.filter(p=>p&&valid.has(p.id)&&!lines.has(p.id)&&lines.add(p.id)).slice(0,3).map(p=>({id:p.id,price:num(p.price,1,1,1e6),quality:num(p.quality,60,0,100),launched:num(p.launched,1)})):[];
 v.opps=Array.isArray(raw.opps)?raw.opps.filter(o=>o&&typeof o.id==='string'&&/^\d+:[01]$/.test(o.id)&&['qualified','won','lost'].includes(o.status)).slice(-80).map(o=>({id:o.id,status:o.status,discount:num(o.discount,0,0,10),score:num(o.score)})):[];
 v.contracts=Array.isArray(raw.contracts)?raw.contracts.filter(c=>c&&typeof c.id==='string'&&typeof c.client==='string'&&Number.isFinite(c.remaining)).slice(-80).map(c=>({id:c.id,client:c.client.slice(0,40),units:num(c.units,0,0,1e6),price:num(c.price,0,0,1e6),remaining:num(c.remaining,0,0,6),duration:num(c.duration,3,1,6),delivered:num(c.delivered,0),missed:num(c.missed,0),started:num(c.started,1)})):[];
 v.records=Array.isArray(raw.records)?raw.records.filter(r=>r&&Number.isFinite(r.month)&&typeof r.title==='string'&&typeof r.detail==='string').slice(0,90):[];return v;
}
export function isAssignable(s,id,exclude=null){return !!validProductEmployee(s,id)&&!studioBusy(s,id,exclude)}
export function projectCost(s,id,plan){const p=product(s,id);return p&&buildPlans[plan]?rnd(p.baseCost*buildPlans[plan].factor):0}
export function createProject(s,id,plan,lead){const prior=s.commerce.projects.find(p=>p.id===id);if(!product(s,id)||!Object.hasOwn(buildPlans,plan)||prior&&prior.status!=='cancelled'||!isAssignable(s,lead)||activeProjects(s)>=2)return false;return {id,plan,lead,spent:(prior?.spent||0)+projectCost(s,id,plan),progress:0,quality:0,status:'building',started:s.month,refines:0}}
export function projectPhase(p){return p.status==='cancelled'?'Cancelled':p.status==='launched'?'Launched':p.status==='ready'?'Ready for launch':p.progress<30?'Design':p.progress<75?'Development':'Quality testing'}
export function assignProject(s,id,lead){const p=s.commerce.projects.find(p=>p.id===id);if(!p||p.status!=='building'||!isAssignable(s,lead,id))return false;p.lead=lead;const x=studioItem(s,id);x.team=x.team.filter(e=>e!==lead);return true}
export function assignedToProject(s,eid){return studioBusy(s,eid)}
export function refineProject(s,id,lead){const p=s.commerce.projects.find(p=>p.id===id),x=studioItem(s,id);if(!p||p.status!=='ready'||x.pilot?.status==='running'||p.refines>=3||!isAssignable(s,lead,id)||activeProjects(s)>=2)return false;p.lead=lead;p.status='building';p.progress=78;p.spent+=800;p.refines++;x.paused=false;x.team=[];return true}
export function launchProject(s,id,I){
 const p=s.commerce.projects.find(p=>p.id===id),d=product(s,id),x=studioItem(s,id);if(!p||p.status!=='ready'||x.pilot?.status==='running'||s.commerce.lines.some(l=>l.id===id))return false;
 p.status='launched';const line={id,price:rnd(I.price*d.price),quality:p.quality,launched:s.month};s.commerce.lines.push(line);launchStudio(s,id);return line
}
export function listLeads(s,I){const out=[];
 for(let month=Math.max(1,s.month-1);month<=s.month;month++)for(let i=0;i<2;i++){const id=month+':'+i,h=hash(s.commerce.seed+':'+s.industry+':'+id),client=clients[h%clients.length]+' '+(i===0?'Co.':'Services'),units=Math.max(4,rnd(I.demand*(i===0?.16:.24)*(1+(h>>>8)%4*.12)*(1+Math.min(month,60)*.014))),ref=rnd(I.price*(i===0?1.12:1.05)),threshold=48+(h>>>16)%12+(i===1?7:0),duration=i===0?3:4;
 const rec=s.commerce.opps.find(o=>o.id===id);out.push({id,client,units,ref,threshold,duration,month,expires:month+1,status:rec?.status||'lead',discount:rec?.discount||0,score:rec?.score||0})}return out
}
export const dealPrice=(l,d)=>Math.round(l.ref*(1-d/100));
export function dealScore(s,salesPower,discount){return rnd(s.reputation*.28+s.quality*.25+Math.min(33,salesPower*15)+discount*1.4)}
export function recordCommerce(s,title,detail){s.commerce.records.unshift({month:s.month,title,detail});s.commerce.records=s.commerce.records.slice(0,90)}
export function qualifyLead(s,l){if(!l||l.status!=='lead'||!s.employees.some(e=>e.department==='sales'))return false;s.commerce.opps.push({id:l.id,status:'qualified',discount:0,score:0});return true}
export function offerLead(s,l,discount,salesPower){if(!l||l.status!=='qualified'||![0,5,10].includes(discount)||!s.employees.some(e=>e.department==='sales'))return false;const rec=s.commerce.opps.find(o=>o.id===l.id);if(!rec)return false;const score=dealScore(s,salesPower,discount);rec.discount=discount;rec.score=score;const accepted=score>=l.threshold;rec.status=accepted?'won':'lost';if(accepted)s.commerce.contracts.push({id:l.id,client:l.client,units:l.units,price:dealPrice(l,discount),remaining:l.duration,duration:l.duration,delivered:0,missed:0,started:s.month});return accepted?'won':'lost'}
export function productPrice(s,id,I,n){const line=s.commerce.lines.find(l=>l.id===id),d=product(s,id);if(!line||studioItem(s,id)?.retiredAt||!Number.isFinite(n))return false;const base=rnd(I.price*d.price);line.price=clamp(rnd(n),rnd(base*.7),rnd(base*1.5));return true}
export function allocateCommerce(s,I,basePotential,capacity,costFactor,economy={},ctx={}){
 let remaining=capacity;const lines=[],contracts=[],pilots=[],projects=[];
 for(const c of s.commerce?.contracts||[]){if(c.remaining<1)continue;const sold=Math.min(remaining,c.units);remaining-=sold;contracts.push({id:c.id,name:c.client,demand:c.units,sold,price:c.price,revenue:rnd(sold*c.price),cogs:rnd(sold*I.cost*costFactor)+rnd(sold*c.price*(I.royalty||0))})}
 for(const l of s.commerce?.lines||[]){const d=product(s,l.id),x=studioItem(s,l.id);if(!d||x.retiredAt)continue;const demand=lineDemand(s,I,d,l,economy,ctx),sold=Math.min(remaining,demand);remaining-=sold;lines.push({id:l.id,name:d.name,demand,sold,price:l.price,revenue:rnd(sold*l.price),cogs:rnd(sold*I.cost*d.cost*costFactor)+rnd(sold*l.price*(I.royalty||0))})}
 for(const p of s.commerce.projects){
  const d=product(s,p.id),x=studioItem(s,p.id);if(p.status==='building')projects.push(projectWork(s,d,p,buildPlans[p.plan]));if(x.upgrade&&!x.retiredAt)projects.push(projectWork(s,d,p,buildPlans.standard,'upgrade'));
  if(p.status==='ready'&&x.pilot?.status==='running'){const demand=x.pilot.sample,sold=Math.min(remaining,demand);remaining-=sold;pilots.push({id:p.id,name:d.name+' · pilot',demand,sold,price:0,revenue:0,cogs:rnd(sold*I.cost*d.cost*costFactor)})}
 }
 const baseSold=Math.min(remaining,basePotential),baseRevenue=rnd(baseSold*s.plan.price),baseCogs=rnd(baseSold*I.cost*costFactor)+rnd(baseRevenue*(I.royalty||0));
 const extra=[...contracts,...lines,...pilots],extraDemand=extra.reduce((a,x)=>a+x.demand,0),extraSold=extra.reduce((a,x)=>a+x.sold,0),potential=basePotential+extraDemand;
 const context={...ctx,totalDemand:potential,inflation:economy.inflation};
 for(const row of lines){const l=s.commerce.lines.find(l=>l.id===row.id),d=product(s,row.id);Object.assign(row,liveMetrics(s,d,l,row.demand,row.sold,row.revenue,row.cogs,context))}
 for(const row of pilots)row.feedback=pilotFeedback(s.commerce.projects.find(p=>p.id===row.id),row.demand,row.sold,context);
 const studio={marketing:lines.reduce((a,x)=>a+x.marketing,0),upkeep:lines.reduce((a,x)=>a+x.upkeep,0),development:projects.reduce((a,x)=>a+x.cost,0),pilotCosts:pilots.reduce((a,x)=>a+x.cogs,0)};
 return {basePotential,baseSold,baseRevenue,baseCogs,royalty:rnd(baseRevenue*(I.royalty||0))+extra.reduce((a,x)=>a+rnd(x.revenue*(I.royalty||0)),0),potential,sold:baseSold+extraSold,revenue:baseRevenue+extra.reduce((a,x)=>a+x.revenue,0),cogs:baseCogs+extra.reduce((a,x)=>a+x.cogs,0),contracts,lines,pilots,projects,studio,contractMissed:contracts.reduce((a,x)=>a+x.demand-x.sold,0),contractTotal:contracts.reduce((a,x)=>a+x.demand,0)}
}
export function settleCommerce(s,r,news){for(const item of r.commerce.contracts){const c=s.commerce.contracts.find(x=>x.id===item.id);if(!c||c.remaining<1)continue;c.delivered+=item.sold;c.missed+=item.demand-item.sold;c.remaining--;if(item.sold<item.demand)news(s,'Contract delivery shortfall',c.client+' received '+item.sold+' of '+item.demand+' committed units. Reputation affected.');if(c.remaining===0){news(s,'Contract completed',c.client+' delivered '+c.delivered+' of '+(c.units*c.duration)+' total promised units.');recordCommerce(s,'Contract ended',c.client+' · delivered '+c.delivered+' · missed '+c.missed)}}s.commerce.opps=s.commerce.opps.filter(o=>Number(o.id.split(':')[0])>=s.month-2).slice(-80);s.commerce.contracts=s.commerce.contracts.filter(c=>c.remaining>0||s.month-c.started<18).slice(-80)}
