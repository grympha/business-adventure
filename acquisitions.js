// Entirely fictional company acquisitions; no real securities, business or payments.
import {localAssets,assetCount,localLimits,safeMoney} from './resilience.js';
import {economyFactors} from './economy.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),round=Math.round;
const i=(v,f,min,max)=>Number.isFinite(v)?clamp(round(v),min,max):f;
const names={software:['Pixel Harbor Labs','Cobalt Workflow','Redwood Cloud Services'],food:['Morning Hearth Cafe','Maple Kitchen Co.','Silver Orchid Catering'],retail:['Northline Boutique','Cedar Supply House','Mercury Online Store'],dooh:['Brightway Display Co.','Orbit Outdoor Media','Skyline Screen Services'],delivery:['Bluewheel Couriers','Cedar Route Logistics','Eastway Parcel Hub'],mamak:['Kedai Roti Damai','Warung Teh Bintang','Dapur Nasi Seroja'],franchise:['Oak Grill Outlet','Cedar Crunch Kitchen','Sunset Meal House']};
const archetypes=[
 {id:'studio',type:'Small complementary business',ask:32000,liability:3000,staff:2,demand:.58,price:1.02,cost:1.02,rent:1100,stage:0,threshold:90,dd:900,risk:'Customer concentration',riskChurn:.04},
 {id:'operator',type:'Established operator',ask:75000,liability:6000,staff:4,demand:1.3,price:1.05,cost:.94,rent:2400,stage:1,threshold:95,dd:1800,risk:'Systems integration',riskChurn:.02},
 {id:'turnaround',type:'Distressed business',ask:110000,liability:20000,staff:5,demand:1.65,price:.96,cost:1.15,rent:3800,stage:2,threshold:85,dd:2500,risk:'Cost leakage and customer churn',riskChurn:.09}
];
export const integrationModes={
 preserve:{name:'Independent subsidiary',description:'Preserve existing brand and operations. No integration fee, normal subsidiary economics.',months:0,fee:0,discount:0,acquisition:1},
 collaborative:{name:'Collaborative integration',description:'Three-month transition. Invest in shared systems, preserve staff and customer relationships; direct cost −8% and acquisition +20% afterwards.',months:3,fee:5000,discount:.08,acquisition:1.20},
 consolidate:{name:'Rapid consolidation',description:'Two-month transition. Reduce one overlapping role with fictional separation cost, lose 15% existing demand; direct cost −14% and acquisition +5% afterwards.',months:2,fee:3000,discount:.14,acquisition:1.05}
};
export const targets=s=>archetypes.map((t,k)=>({...t,name:names[s.industry][k]}));
export const target=(s,id)=>targets(s).find(t=>t.id===id);
export const subsidiaryWage=(I)=>round(2200*I.wage/50)*50;
export function newAcquisitions(){return {v:1,reports:{},rejected:{},subs:[],sold:[],records:[]}}
export function normalizeAcquisitions(o,s,I){
 const a=newAcquisitions();if(!o||o.v!==1)return a;if(Array.isArray(o.subs)&&o.subs.some(b=>b&&target(s,b.id)&&!safeMoney(b.cumulative)))return null;
 for(const t of targets(s)){if(o.reports?.[t.id]===true)a.reports[t.id]=true;const m=o.rejected?.[t.id];if(Number.isFinite(m))a.rejected[t.id]=i(m,s.month,1,s.month)}
 const seen=new Set();a.subs=(Array.isArray(o.subs)?o.subs:[]).filter(x=>x&&target(s,x.id)&&!seen.has(x.id)&&seen.add(x.id)).map(x=>{const t=target(s,x.id),mode=Object.hasOwn(integrationModes,x.mode)?x.mode:'preserve';return {id:x.id,staff:i(x.staff,t.staff,1,t.staff),demand:i(x.demand,round(I.demand*t.demand),0,round(I.demand*t.demand*4)),mode,remaining:i(x.remaining,0,0,integrationModes[mode].months),opened:i(x.opened,1,1,s.month),purchase:i(x.purchase,t.ask+t.liability,0,1e7),cumulative:x.cumulative,assets:assetCount(s,I,x.assets,round(I.capacity*(.45+i(x.staff,t.staff,1,t.staff)*.8))),invested:i(x.invested,0,0,1e7)}});
 a.sold=Array.isArray(o.sold)?o.sold.filter(x=>target(s,x)&&!seen.has(x)).slice(0,3):[];a.records=Array.isArray(o.records)?o.records.filter(x=>x&&Number.isFinite(x.month)&&typeof x.title==='string'&&typeof x.detail==='string').slice(0,60):[];return a;
}
export function trackDeal(s,title,detail){s.acquisitions.records.unshift({month:s.month,title,detail});s.acquisitions.records=s.acquisitions.records.slice(0,60)}
export function dealGate(s,t){return s.closed?'Company closed':s.acquisitions.subs.some(b=>b.id===t.id)?'Already acquired':s.acquisitions.sold.includes(t.id)?'Previously divested':s.history.length<3?'Close at least 3 business months':s.stage<t.stage?'Reach the required growth milestone':s.governance.confidence<45?'Board confidence must reach 45':s.reputation<30?'Reputation must reach 30':s.acquisitions.rejected[t.id]&&s.month-s.acquisitions.rejected[t.id]<2?'Seller declined; wait 2 months':''}
export function bidQuote(s,id,percent=95){
 const t=target(s,id);if(!t||![80,85,90,95,100,110].includes(percent))return null;
 const price=round(t.ask*percent/100),total=price+t.liability,gate=dealGate(s,t),reason=gate||(!s.acquisitions.reports[id]?'Complete due diligence first':s.cash<total?'Insufficient funds for purchase and liability settlement':'');
 return {t,percent,price,total,accepted:percent>=t.threshold,eligible:!reason,reason};
}
export function makeSubsidiary(s,I,t,price){return {id:t.id,staff:t.staff,assets:localAssets(s,I,I.capacity*(.45+t.staff*.8)),demand:round(I.demand*t.demand),mode:'preserve',remaining:0,opened:s.month,purchase:price+t.liability,cumulative:-(price+t.liability+t.dd),invested:t.dd}}
export function subsidiaryProjection(s,I,b,cf=1){
 const t=target(s,b.id),m=integrationModes[b.mode],ready=b.remaining===0,costRelief=ready?m.discount:0,acq=ready?m.acquisition:1;
 const e=economyFactors(s),pressure=s.journey?.difficulty==='challenge'?1.25:s.journey?.difficulty==='relaxed'?.85:1;
 const infrastructure=localLimits(s,I,b,round(I.capacity*(.35+b.staff*.68)));
 const overload=Math.max(0,1-infrastructure.capacity/Math.max(1,b.demand)),acquired=round(I.demand*t.demand*.09*(.55+s.reputation/100)*acq*e.season),churn=round(b.demand*clamp(.08+t.riskChurn+overload*.25*pressure+e.churn-(ready&&b.mode==='collaborative'?.025:0),.025,.35));
 const demand=clamp(b.demand+acquired-churn,0,round(I.demand*t.demand*4)),capacity=infrastructure.capacity,sold=Math.min(demand,capacity),price=Math.max(1,round(I.price*t.price));
 const revenue=sold*price,royalty=round(revenue*(I.royalty||0)),cogs=round(sold*I.cost*t.cost*cf*(1-costRelief))+royalty,wages=round(b.staff*subsidiaryWage(I)*e.salaryIndex),rent=round(t.rent*(1+Math.max(0,b.assets-localAssets(s,I,I.capacity*(.45+t.staff*.8)))*.04)*e.inflation),fixed=round((600+b.staff*150)*e.inflation)+infrastructure.upkeep+round(revenue*.075*pressure)+(b.remaining?500*(archetypes.findIndex(x=>x.id===b.id)+1):0),marketing=400,expenses=cogs+wages+rent+fixed+marketing,profit=revenue-expenses;
 return {...infrastructure,id:b.id,name:t.name,demand,sold,capacity,price,revenue,cogs,royalty,wages,rent,fixed,marketing,expenses,profit,staff:b.staff,mode:b.mode,remaining:b.remaining};
}
export function portfolio(s,I,cf){const rows=s.acquisitions.subs.map(b=>subsidiaryProjection(s,I,b,cf)),out={rows};for(const k of ['demand','sold','capacity','revenue','cogs','royalty','wages','rent','fixed','marketing','expenses','profit','staff'])out[k]=rows.reduce((a,x)=>a+x[k],0);return out}
export const acquiredStaff=s=>s.acquisitions.subs.reduce((a,b)=>a+b.staff,0);
export function acquiredFixed(s,I){const g=portfolio(s,I,1);return g.wages+g.rent+g.fixed+g.marketing}
export function integrationQuote(s,I,id,key){const b=s.acquisitions.subs.find(x=>x.id===id),m=integrationModes[key];if(!b||!m||key==='preserve')return null;const scale=archetypes.findIndex(x=>x.id===id)+1,separation=key==='consolidate'?subsidiaryWage(I):0,fee=m.fee*scale+separation;return {b,m,fee,separation,eligible:!s.closed&&b.mode==='preserve'&&s.cash>=fee&&(key!=='consolidate'||b.staff>1)}}
export function settleAcquisitions(s,r,news){for(const row of r.acquisitions.rows){const b=s.acquisitions.subs.find(x=>x.id===row.id);b.demand=row.demand;b.cumulative+=row.profit;if(b.remaining>0&&--b.remaining===0){trackDeal(s,'Integration completed',row.name+' · '+integrationModes[b.mode].name);news(s,'Integration completed: '+row.name,'The selected permanent integration benefits now apply.')}}}
export function divestQuote(s,I,id){const b=s.acquisitions.subs.find(x=>x.id===id);if(!b)return null;const t=target(s,id),rows=s.history.filter(h=>h.month>=b.opened).flatMap(h=>(h.acquisitions?.rows||[]).filter(x=>x.id===id)).slice(-3),avg=rows.length?rows.reduce((a,x)=>a+x.profit,0)/rows.length:0,price=Math.max(1000,round(Math.max(avg,0)*12+t.ask*.35-(b.remaining?b.remaining*1000:0)));return {b,price,eligible:!s.closed&&rows.length>=3,reason:rows.length<3?'Complete three subsidiary trading months before selling.':''}}
