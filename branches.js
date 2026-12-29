// Fictional regional expansion economics. Geographic names only; no real-market data.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=Math.round;
const n=(v,f,a,b)=>Number.isFinite(v)?clamp(round(v),a,b):f;
export const locations=[
 {id:'penang',city:'Penang',country:'Malaysia',region:'Domestic',setup:18000,rent:1400,wage:.90,price:.96,cost:1.02,market:.95,stage:0,reputation:50,position:[74,53]},
 {id:'johor',city:'Johor Bahru',country:'Malaysia',region:'Domestic',setup:25000,rent:1900,wage:.98,price:1.04,cost:1.04,market:1.15,stage:0,reputation:55,position:[78,65]},
 {id:'singapore',city:'Singapore',country:'Singapore',region:'Regional',setup:75000,rent:4500,wage:1.65,price:1.55,cost:1.30,market:1.5,stage:2,reputation:65,position:[80,70]},
 {id:'jakarta',city:'Jakarta',country:'Indonesia',region:'Regional',setup:55000,rent:2800,wage:.85,price:.92,cost:1.15,market:2.3,stage:2,reputation:65,position:[80,82]},
 {id:'tokyo',city:'Tokyo',country:'Japan',region:'Global',setup:145000,rent:7000,wage:2.0,price:1.9,cost:1.45,market:2.7,stage:3,reputation:75,position:[93,39]},
 {id:'london',city:'London',country:'United Kingdom',region:'Global',setup:165000,rent:8500,wage:2.2,price:2.1,cost:1.5,market:3,stage:3,reputation:75,position:[47,25]}
];
export const location=id=>locations.find(x=>x.id===id);
const managers=[{id:'local',name:'Local specialist',skill:65,salary:2600,focus:'Lower cost, reliable operations'},{id:'growth',name:'Growth manager',skill:79,salary:3500,focus:'Stronger customer acquisition'},{id:'director',name:'Regional director',skill:92,salary:4800,focus:'Best execution, higher payroll'}];
export const managerPool=l=>managers.map(m=>({...m,salary:round(m.salary*l.wage/50)*50}));
const manager=(l,id)=>managerPool(l).find(x=>x.id===id);
export const staffWage=(l,I)=>round(1900*l.wage*I.wage/50)*50;
export const branchPrice=(l,I)=>Math.max(1,round(I.price*l.price));
export const branchStaff=s=>s.expansion.branches.reduce((a,b)=>a+1+b.staff,0);
export const branchFixed=(s,I)=>s.expansion.branches.reduce((sum,b)=>{const l=location(b.id);return sum+l.rent+b.marketing+staffWage(l,I)*b.staff+manager(l,b.manager).salary},0);
export function newExpansion(){return {v:1,branches:[],records:[],closed:[]}}
export function normalizeExpansion(o,s,I){
 const v=newExpansion();if(!o||o.v!==1)return v;
 const seen=new Set();v.branches=(Array.isArray(o.branches)?o.branches:[]).filter(b=>b&&location(b.id)&&!seen.has(b.id)&&seen.add(b.id)).map(b=>{const l=location(b.id);return {id:b.id,manager:manager(l,b.manager)?.id||'local',staff:n(b.staff,2,1,24),price:n(b.price,branchPrice(l,I),Math.max(1,round(branchPrice(l,I)*.65)),round(branchPrice(l,I)*1.65)),marketing:n(b.marketing,800,0,10000),demand:n(b.demand,round(I.demand*l.market*.5),0,round(I.demand*l.market*6)),satisfaction:n(b.satisfaction,60,0,100),opened:n(b.opened,1,1,s.month),profitStreak:n(b.profitStreak,0,0,10000),cumulative:n(b.cumulative,0,-1e9,1e9),setupPaid:n(b.setupPaid,l.setup,0,1e6)}});
 v.records=Array.isArray(o.records)?o.records.filter(x=>x&&Number.isFinite(x.month)&&typeof x.title==='string'&&typeof x.detail==='string').slice(0,60):[];
 v.closed=Array.isArray(o.closed)?o.closed.filter(x=>x&&location(x.id)&&Number.isFinite(x.month)).slice(0,40):[];
 return v;
}
export function branchOffer(s,I,id,mid='local'){
 const l=location(id),m=l&&manager(l,mid);if(!l||!m)return null;
 const upfront=l.setup+1200+(I.license||0),reason=s.closed?'Company closed':s.expansion.branches.some(b=>b.id===id)?'Branch already open':s.history.length<2?'Close at least 2 business months':s.stage<l.stage?'Reach the required growth milestone':s.reputation<l.reputation?'Reputation must reach '+l.reputation:s.cash<upfront?'Insufficient setup capital':s.expansion.closed.some(x=>x.id===id&&s.month-x.month<2)?'Wait 2 months before reopening':'';
 return {l,m,upfront,eligible:!reason,reason,start:{id,manager:mid,staff:2,price:branchPrice(l,I),marketing:800,demand:round(I.demand*l.market*.5),satisfaction:60,opened:s.month,profitStreak:0,cumulative:-upfront,setupPaid:upfront}};
}
export function branchProjection(s,I,b,costFactor=1){
 const l=location(b.id),m=manager(l,b.manager),ref=branchPrice(l,I),priceFactor=clamp(1-(b.price/ref-1)*.8,.46,1.28);
 const churn=Math.min(b.demand,round(b.demand*clamp(.09+(65-b.satisfaction)/250+(b.price/ref-1)*.12,.035,.35)));
 const acquired=round((I.demand*l.market*.14*(.55+s.reputation/100)*(m.skill/75)+b.marketing*I.market*.7)*priceFactor);
 const demand=clamp(b.demand-churn+acquired,0,round(I.demand*l.market*6)),capacity=round(I.capacity*(.38+b.staff*.75)*(m.skill/75)),sold=Math.min(demand,capacity);
 const satisfaction=clamp(round(.6*b.satisfaction+.4*(s.quality*.45+(demand?sold/demand:1)*32+m.skill*.24)),0,100);
 const revenue=sold*b.price,royalty=round(revenue*(I.royalty||0)),cogs=round(sold*I.cost*l.cost*costFactor)+royalty,wages=b.staff*staffWage(l,I)+m.salary,rent=l.rent,fixed=300+b.staff*100,marketing=b.marketing,expenses=cogs+wages+rent+fixed+marketing,profit=revenue-expenses;
 return {id:b.id,name:l.city,country:l.country,region:l.region,demand,sold,capacity,churn,acquired,satisfaction,revenue,cogs,royalty,wages,rent,fixed,marketing,expenses,profit,staff:b.staff+1,manager:m.name};
}
export function groupBranches(s,I,costFactor){const rows=s.expansion.branches.map(b=>branchProjection(s,I,b,costFactor)),totals={rows};for(const k of ['demand','sold','capacity','revenue','cogs','royalty','wages','rent','fixed','marketing','expenses','profit','staff'])totals[k]=rows.reduce((a,x)=>a+x[k],0);return totals}
export function trackBranch(s,title,detail){s.expansion.records.unshift({month:s.month,title,detail});s.expansion.records=s.expansion.records.slice(0,60)}
export function settleBranches(s,r,news){for(const row of r.branches.rows){const b=s.expansion.branches.find(x=>x.id===row.id);b.demand=row.demand;b.satisfaction=row.satisfaction;b.cumulative+=row.profit;b.profitStreak=row.profit>0?b.profitStreak+1:0;if(row.profit<0&&b.opened<s.month)news(s,'Branch operating loss: '+row.name,'RM'+Math.abs(row.profit)+' loss. Review staffing, pricing and marketing.');if(b.cumulative>=0&&!s.flags['breakEven:'+row.id]){s.flags['breakEven:'+row.id]=true;news(s,'Branch investment recovered: '+row.name,'Cumulative branch operating profit has recovered recorded branch investments.')}}}
export function branchCloseCost(s,I,b){const l=location(b.id);return l.rent+b.staff*staffWage(l,I)+manager(l,b.manager).salary}
export function branchHireCost(){return 600}
export function changeBranchPlan(s,I,id,key,delta){const b=s.expansion.branches.find(x=>x.id===id),l=location(id);if(!b||s.closed||![-1,1].includes(delta))return false;if(key==='price'){const p=branchPrice(l,I);b.price=clamp(b.price+delta*Math.max(1,round(p*.05)),Math.max(1,round(p*.65)),round(p*1.65));return true}if(key==='marketing'){b.marketing=clamp(b.marketing+delta*500,0,10000);return true}return false}
