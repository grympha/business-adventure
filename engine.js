import {newStudio,normalizeStudio,studioItem,activeProjects,activeDevelopment,validProductEmployee,carePlans,projectPaces,researchCase,researchFee,pilotFee,upgradeFee,settleStudio} from './product-studio.js';
import {scenarioFor,newChallenges,applyScenarioStart,normalizeChallenges,settleChallenges,noteOutsideFunding,closeScenario} from './challenges.js';
import {safeMoney,operatingRange,localAssetQuote} from './resilience.js';
import {newEconomy,normalizeEconomy,economyFactors,projectReceivables,settleReceivables,salaryIndex} from './economy.js';
import {closeSnapshot} from './ceo-report.js';
import {guideMark} from './ceo-guide.js';
import {newSector,normalizeSector,sectorSpec,sectorLimit,sectorUpkeep,sectorForecast,settleSector,trackSector,sectorEvents} from './sector.js';
import {newJourney,normalizeJourney,difficultyOf,refreshJourney} from './journey.js';
import {newAcquisitions,normalizeAcquisitions,target,dealGate,bidQuote,makeSubsidiary,portfolio,acquiredStaff,acquiredFixed,integrationQuote,settleAcquisitions,divestQuote,trackDeal} from './acquisitions.js';
import {newGovernance,normalizeGovernance,executivePayroll,executiveEffects,reconcileExecutives,settleBoard,majorCrises,activateCrisis} from './governance.js';
import {newExpansion,normalizeExpansion,branchStaff,branchFixed,branchOffer,groupBranches,settleBranches,trackBranch,branchCloseCost,staffWage,location,managerPool,branchHireCost} from './branches.js';
import {newCapital,normalizeCapital,totalDebt,loanOffer,investorOffers,restructureOffer,financeForecast,settleCapital,trackCapital,advanceOffer} from './capital.js';
import {newMarket,normalizeMarket,marketFactors,marketReport,settleMarket} from './market.js';
import {newCommerce,normalizeCommerce,catalog,product,projectCost,createProject,assignProject,isAssignable,assignedToProject,refineProject,launchProject,listLeads,qualifyLead,offerLead,dealScore,dealPrice,productPrice,allocateCommerce,settleCommerce,recordCommerce} from './commerce.js';
import {newHR,employeeHR,normalizeHR,candidatePool,interview,record,reviewEmployee,warning,improvementPlan,coachResult,raiseResult,canPerformanceRelease,hrMonthEnd} from './hr.js';
// Fictional educational business simulation. All figures are illustrative game values.
export const SAVE='business-adventure-v1';
export const money=n=>Math.round(n);
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const industries={
 software:{name:'Software & Technology',icon:'💻',desc:'Build subscription products. Product quality, monthly renewals and service reliability drive growth.',unit:'subscriptions',unitSing:'subscription',price:480,cost:75,demand:42,organic:4,sales:8,market:1/240,capacity:21,service:38,product:10,rent:2200,wage:1.08,marketing:1600,development:1000,support:500},
 food:{name:'Food & Beverage',icon:'🍜',desc:'Run a food outlet. Repeated orders, consistency, staffing and ingredient costs shape results.',unit:'orders',unitSing:'order',price:17,cost:6,demand:1280,organic:85,sales:160,market:1/12,capacity:700,service:900,product:9,rent:2400,wage:.88,marketing:1400,development:500,support:400},
 retail:{name:'Retail & E-commerce',icon:'📦',desc:'Sell products. Balance fulfilment capacity, price, repeat customers and inventory expense.',unit:'orders',unitSing:'order',price:78,cost:36,demand:340,organic:26,sales:48,market:1/35,capacity:180,service:250,product:8,rent:2000,wage:1,marketing:1600,development:700,support:400},
 dooh:{name:'DOOH Advertising',icon:'📺',desc:'Operate digital advertising screens, sell campaign slots and maintain network uptime.',unit:'campaign slots',unitSing:'campaign slot',price:720,cost:185,demand:48,organic:4,sales:7,market:1/320,capacity:21,service:50,product:10,rent:2600,wage:1.08,marketing:1600,development:1100,support:600},
 delivery:{name:'Delivery & Logistics',icon:'🛵',desc:'Build a parcel delivery network. Buy vehicles, manage dispatch and fleet readiness.',unit:'deliveries',unitSing:'delivery',price:12,cost:4.1,demand:2550,organic:145,sales:300,market:1/7,capacity:1120,service:1750,product:8,rent:1900,wage:.9,marketing:1400,development:600,support:450},
 mamak:{name:'Mamak Restaurant',icon:'🍛',desc:'Run a Malaysian-style eatery. Increase table capacity and kitchen readiness while controlling food costs.',unit:'meal orders',unitSing:'meal order',price:10,cost:3.25,demand:2800,organic:180,sales:350,market:1/8,capacity:1280,service:2100,product:8,rent:2100,wage:.85,marketing:1000,development:450,support:350},
 franchise:{name:'Restaurant Franchise',icon:'🍔',desc:'Operate a fictional licensed restaurant. Pay sales royalties, maintain brand standards and expand licensed outlets.',unit:'meal orders',unitSing:'meal order',price:24,cost:8,demand:1420,organic:90,sales:170,market:1/13,capacity:680,service:950,product:9,rent:3100,wage:1.02,marketing:1600,development:600,support:500,royalty:.05,license:8000}
};
export const depts=[
 {id:'sales',name:'Sales & Marketing',short:'Sales',icon:'📈',role:'Sales Executive',desc:'Wins customers and manages acquisition.',salary:2800,skill:63,color:'#4eb396'},
 {id:'ops',name:'Operations',short:'Operations',icon:'⚙️',role:'Operations Specialist',desc:'Delivers orders and handles capacity.',salary:2700,skill:68,color:'#e6a559'},
 {id:'product',name:'Product & R&D',short:'Product',icon:'⚡',role:'Product Specialist',desc:'Improves quality and develops products.',salary:3200,skill:65,color:'#a99be0'},
 {id:'support',name:'Customer Success',short:'Support',icon:'🎧',role:'Support Specialist',desc:'Resolves issues and retains customers.',salary:2600,skill:64,color:'#70b7e5'},
 {id:'finance',name:'Finance',short:'Finance',icon:'▤',role:'Finance Executive',desc:'Controls cost leakage and improves operating discipline.',salary:2800,skill:60,color:'#d9c27a'},
 {id:'people',name:'People & HR',short:'People',icon:'👥',role:'People Executive',desc:'Supports morale, retention and staff development.',salary:2700,skill:62,color:'#d38ca2'}
];
export const stages=[
 {name:'Startup',rev:0,cash:0,staff:0,rep:0,profit:0,desc:'Survive and find repeatable sales.'},
 {name:'Small Business',rev:23000,cash:25000,staff:4,rep:55,profit:2,desc:'Establish customers and profitable operations.'},
 {name:'Growth Company',rev:60000,cash:65000,staff:7,rep:65,profit:3,desc:'Scale with dedicated teams.'},
 {name:'National Brand',rev:130000,cash:140000,staff:14,rep:75,profit:4,desc:'Build a respected national company.'},
 {name:'Regional Leader',rev:265000,cash:300000,staff:26,rep:82,profit:5,desc:'Manage profitable regional operations.'},
 {name:'Global Corporation',rev:650000,cash:1000000,staff:48,rep:90,profit:6,desc:'Operate international branches and build a globally scaled company.'}
];
export const offices=[
 {name:'Startup Studio',seats:8,cost:0,overhead:0},
 {name:'Business Hub',seats:16,cost:18000,overhead:3000},
 {name:'City HQ',seats:32,cost:50000,overhead:7500},
 {name:'Corporate Tower',seats:64,cost:125000,overhead:18000}
];
const names=['Aina','Daniel','Mei','Farhan','Sofia','Amir','Ravi','Leena','Harith','Nadia','Jules','Iman','Sarah','Wei','Arif','Kavita','Lina','Noah','Fikri','Maya','Adam','Putri','Rina','Ari','Hana','Ben','Zara','Jia','Faris','Eli'];
const dept=id=>depts.find(d=>d.id===id);
const getI=s=>industries[s.industry];
const int=(v,f=0,min=0,max=1e9)=>Number.isFinite(v)?clamp(Math.round(v),min,max):f;
function rand(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function freshId(s){return s.nextId++}
function employee(s,id,skill){
 const d=dept(id),i=freshId(s);
 return employeeHR({id:i,name:names[(i-1)%names.length]+(i>names.length?' '+Math.ceil(i/names.length):''),department:id,specialty:id,salary:money(d.salary*getI(s).wage*salaryIndex(s)/50)*50,skill:skill??d.skill,performance:70,morale:76,level:1,tenure:0,lastTraining:0,lastPromotion:0});
}
export function createCompany({name,industry,capital=65000,seed=Date.now(),difficulty='standard',guided=false,scenario=null}){
 const cfg=scenarioFor(scenario);if(cfg){industry=cfg.industry;capital=cfg.capital;difficulty=cfg.difficulty;seed=cfg.seed;}
 if(!industries[industry])throw Error('Unknown industry');
 const I=industries[industry],capitalOk=[45000,65000,100000].includes(capital)?capital:65000;
 const s={v:1,name:String(name||'New Venture').trim().slice(0,36)||'New Venture',industry,month:1,cash:capitalOk,initial:capitalOk,demand:I.demand,quality:58,satisfaction:65,reputation:50,office:0,stage:0,profitable:0,rng:(Number.isFinite(seed)?(Math.floor(seed)>>>0):1)||1,nextId:1,employees:[],plan:{price:I.price,marketing:I.marketing,development:I.development,service:I.support},effects:{revenueBoost:0,costShock:0,qualityShock:0},pending:null,history:[],transactions:[],news:[],debt:0,loanUsed:false,closed:false,flags:{},};
 s.hr=newHR(s.rng);s.commerce=newCommerce(s.rng);s.studio=newStudio(s,catalog[industry]);s.market=newMarket(s,I);s.capital=newCapital();s.expansion=newExpansion();s.acquisitions=newAcquisitions();
 for(const k of ['sales','ops','product','support'])s.employees.push(employee(s,k));
 s.governance=newGovernance(s);s.journey=newJourney(difficulty,guided);s.sector=newSector(s);s.economy=newEconomy(s);
 s.challenges=newChallenges(s,scenario);
 s.news.push({month:1,title:'Company founded',body:'You have a small team, a starter customer base and the first office. Set a plan and close Month 1.'});applyScenarioStart(s,I);if(cfg)s.governance=newGovernance(s);
 return s;
}
export function normalize(o){
 if(!o||o.v!==1||!industries[o.industry]||typeof o.name!=='string'||!Array.isArray(o.employees))return null;
 const base=createCompany({name:o.name,industry:o.industry,capital:o.initial,seed:o.rng});const s={...base,...o};
 s.name=String(o.name).slice(0,36);s.month=int(o.month,1,1,10000);if(!safeMoney(o.cash))return null;s.cash=o.cash;s.initial=int(o.initial,65000,0,1e6);s.demand=int(o.demand,getI(s).demand,0,1e7);
 for(const k of ['quality','satisfaction','reputation'])s[k]=int(o[k],50,0,100);
 s.office=int(o.office,0,0,offices.length-1);s.stage=int(o.stage,0,0,stages.length-1);s.profitable=int(o.profitable,0,0,9999);
 s.rng=int(o.rng,1,0,0xffffffff)>>>0;s.nextId=int(o.nextId,5,1,1e6);const used=new Set();
 s.employees=o.employees.filter(e=>e&&dept(e.department)&&dept(e.specialty)&&Number.isSafeInteger(e.id)&&e.id>0&&!used.has(e.id)&&used.add(e.id)).slice(0,64).map(e=>employeeHR({id:e.id,name:String(e.name||'Team member').slice(0,30),department:e.department,specialty:e.specialty,salary:int(e.salary,2800,500,50000),skill:int(e.skill,50,0,100),performance:int(e.performance,65,0,100),morale:int(e.morale,70,0,100),level:int(e.level,1,1,5),tenure:int(e.tenure,0,0,10000),lastTraining:int(e.lastTraining,0,0,s.month),lastPromotion:int(e.lastPromotion,0,0,s.month)},e));
 s.nextId=Math.max(s.nextId,...s.employees.map(e=>e.id+1),1);s.plan={...base.plan};s.journey=base.journey;s.closed=false;for(const k of Object.keys(s.plan))setPlan(s,k,o.plan?.[k]??s.plan[k]);
 s.effects={revenueBoost:int(o.effects?.revenueBoost,0,0,100),costShock:int(o.effects?.costShock,0,0,100),qualityShock:int(o.effects?.qualityShock,0,-30,30)};
 s.history=Array.isArray(o.history)?o.history.filter(h=>h&&Number.isFinite(h.month)&&Number.isFinite(h.profit)&&Number.isFinite(h.cash)).slice(-120):[];
 s.transactions=Array.isArray(o.transactions)?o.transactions.filter(x=>x&&Number.isSafeInteger(x.month)&&Number.isFinite(x.amount)&&typeof x.label==='string').slice(-120):[];
 s.news=Array.isArray(o.news)?o.news.filter(x=>x&&Number.isFinite(x.month)&&typeof x.title==='string'&&typeof x.body==='string').slice(-60):base.news;
 s.pending=o.pending&&events.some(e=>e.id===o.pending.id)&&o.pending.month===s.month?{id:o.pending.id,month:s.month}:null;
 s.debt=int(o.debt,0,0,30000);s.loanUsed=!!o.loanUsed;s.hr=normalizeHR(o.hr,s.rng,s.month);s.commerce=normalizeCommerce(o.commerce,s);s.studio=normalizeStudio(o.studio,s,catalog[s.industry]);if(!s.studio)return null;s.market=normalizeMarket(o.market,s,getI(s));s.capital=normalizeCapital(o.capital);s.expansion=normalizeExpansion(o.expansion,s,getI(s));s.acquisitions=normalizeAcquisitions(o.acquisitions,s,getI(s));s.governance=normalizeGovernance(o.governance,s);if(!s.capital||!s.expansion||!s.acquisitions)return null;s.closed=!!o.closed;s.flags=o.flags&&typeof o.flags==='object'?o.flags:{};s.journey=normalizeJourney(o.journey,s);s.sector=normalizeSector(o.sector,s);s.economy=normalizeEconomy(o.economy,s);if(!s.economy||s.capital.lastAdvance>s.month||s.capital.advance&&(s.capital.advance.principal+s.capital.advance.fee>s.economy.receivables.reduce((n,x)=>n+x.amount,0)))return null;refreshJourney(s,s.history.at(-1)?.month||s.month);if(!o.journey)s.journey.legacy=Object.keys(s.journey.earned);s.challenges=normalizeChallenges(o.challenges,s);if(!s.challenges)return null;return s;
}
export function planLimits(s,key){const I=getI(s);if(key==='price')return {min:money(I.price*.65),max:money(I.price*1.65),step:I.price>=500?20:I.price>=100?10:I.price>=50?2:1};let factor=offices[s.office].seats/8;return {min:0,max:money(({marketing:10000,development:8000,service:5000}[key]||0)*factor),step:500}}
export function setPlan(s,key,v){if(s.closed||!Object.hasOwn(s.plan,key)||!Number.isFinite(Number(v)))return false;const {min,max}=planLimits(s,key);const before=s.plan[key];s.plan[key]=int(Number(v),s.plan[key],min,max);if(s.plan[key]!==before)guideMark(s,'plan');return true}
export const payroll=s=>s.employees.reduce((a,e)=>a+e.salary,0)+executivePayroll(s);
export const morale=s=>s.employees.length?money(s.employees.reduce((a,e)=>a+e.morale,0)/s.employees.length):0;
export function departmentPower(s,id){return s.employees.filter(e=>e.department===id).reduce((sum,e)=>sum+(id==='product'&&assignedToProject(s,e.id)?0.55:1)*(e.specialty===id?1:clamp(.5+(e.adaptability??65)/250,.65,.88))*(e.skill/65)*(.65+e.morale/200)*(.75+e.performance/280),0)}
// HQ has no independent fulfilment capacity without an Operations team. Product support is useful only when Operations exists.
export function rawStaffCapacity(s){const I=getI(s),ops=departmentPower(s,'ops');if(ops<=0)return 0;const baseline=Math.min(1,ops);return Math.max(0,money(I.capacity*(1.3*baseline+ops*1.22+departmentPower(s,'product')*.28*baseline)*executiveEffects(s).capacity))}
export function capacityDiagnosis(s,demand,staff,asset){
 const effective=Math.min(staff,asset),hasOps=s.employees.some(e=>e.department==='ops'),assetName=sectorSpec(s)?.asset||'assets',assetLabel=s.industry==='mamak'?'tables':assetName;
 let kind='covered',label='Capacity covers demand',detail='The current HQ team and operating assets can meet projected demand.';
 if(!hasOps||staff===0){kind='no-ops';label='No Operations staff';detail='HQ cannot deliver orders or contracts without Operations staff. Recruit or transfer an employee. Branches and subsidiaries operate independently.'}
 else if(demand>effective){
  if(asset<staff){kind='assets';label='Limited by '+assetLabel;detail='HQ operating assets are the bottleneck. Add or maintain '+assetName+'; more staff alone will not increase delivery capacity.'}
  else if(staff<asset){kind='staff';label='Limited by staff';detail='HQ staff capacity is the bottleneck. Recruit, reassign or train Operations staff, or adjust demand.'}
  else {kind='both';label='Limited by staff and '+assetLabel;detail='Both staff and operating assets have reached the same limit. Increase both or adjust demand.'}
 }
 return {kind,label,detail,staff,asset:Number.isFinite(asset)?asset:null,effective,demand}
}
export function directCostFactor(s){return (1+(s.effects.costShock+(s.governance.crisis?.cost||0))/100)*(1-Math.min(.14,departmentPower(s,'finance')*.035))*executiveEffects(s).cost*difficultyOf(s).cost*economyFactors(s).inflation}
export function staffCapacity(s){return Math.min(rawStaffCapacity(s),sectorLimit(s))}
const round100=x=>Math.round(x*100)/100;
export function forecast(s){
 const I=getI(s),p=s.plan,marketing=p.marketing,dev=p.development,service=p.service;
 const sales=departmentPower(s,'sales'),ops=departmentPower(s,'ops'),prod=departmentPower(s,'product'),support=departmentPower(s,'support'),fin=departmentPower(s,'finance'),people=departmentPower(s,'people');
 const mf=marketFactors(s,I),exec=executiveEffects(s),crisis=s.governance.crisis,difficulty=difficultyOf(s),economy=economyFactors(s);
 const priceFactor=clamp(1.18-(p.price/I.price-.9)*.85,.42,1.42);
 const costFactor=directCostFactor(s);
 const rawCapacity=rawStaffCapacity(s),assetCapacity=sectorLimit(s),capacity=Math.min(rawCapacity,assetCapacity),supportCapacity=I.service*(.45+support*1.3+Math.sqrt(service/500)*.65),teamMorale=morale(s),pressure=difficulty.pressure;
 const prior=s.history.at(-1)?.commerce,backlog=prior?.basePotential?1-prior.baseSold/prior.basePotential:0;
 const previousDelivery=clamp(s.history.at(-1)?.deliveryRatio??1,0,1),moraleGap=Math.max(0,70-teamMorale),trustGap=Math.max(0,72-s.satisfaction);
 const baseChurn=clamp(.065+(70-s.satisfaction)/240+(p.price/I.price-1)*.13+Math.max(0,backlog)*.30*pressure+(1-previousDelivery)*.14*pressure+moraleGap*.0018*pressure+(ops<=0?.20:0)+economy.churn,.025,.55);
 const churn=Math.min(s.demand,money(s.demand*clamp(baseChurn*mf.churn,.015,.60)));
 const trustFactor=clamp(1-trustGap*.009*pressure-moraleGap*.009*pressure-(1-previousDelivery)*.55*pressure,.18,1);
 const acquired=Math.max(0,money((I.organic+I.sales*sales+marketing*I.market*mf.marketing)*trustFactor*priceFactor*mf.acquisition*(.55+s.reputation/100)*(1+s.effects.revenueBoost/100)*exec.acquisition*difficulty.acquire*economy.acquire*(1+(crisis?.acquisition||0)/100)));
 const basePotential=Math.max(0,s.demand-churn+acquired);
 const commerce=allocateCommerce(s,I,basePotential,capacity,costFactor*economy.cost,economy,{sales,supportCapacity});const {potential,sold}=commerce;
 const sector=sectorForecast(s,sold,rawCapacity),hqBottleneck=capacityDiagnosis(s,potential,rawCapacity,assetCapacity);
 const deliveryRatio=potential? sold/potential:1,serviceRatio=sold?Math.min(1,supportCapacity/sold):potential>0?0:1;
 const deliveryLoad=capacity>0?potential/capacity:potential>0?3:0,staffLoad=rawCapacity>0?potential/rawCapacity:potential>0?2:0;
 const quality=int(s.quality + (prod>0?Math.min(6,prod*1.6+Math.sqrt(dev/600)):dev>0?.3:-1.5)-1.2 - Math.min(6,Math.max(0,(deliveryLoad-1))*3)+s.effects.qualityShock+exec.quality+(crisis?.quality||0)+(sector?.qualityDelta||0),0,0,100);
 const satisfaction=int(s.satisfaction*.6+(quality*.48+deliveryRatio*30+serviceRatio*22)*.4-Math.max(0,65-teamMorale)*.12*pressure-(ops<=0&&potential>0?5:0),50,0,100);
 const earnedTrust=sold>0&&deliveryRatio>=.90&&teamMorale>=65?1:0;
 const reputation=int(s.reputation+Math.max(0,satisfaction-65)*.12+earnedTrust-Math.max(0,65-satisfaction)*.16*pressure-(1-deliveryRatio)*12*pressure-moraleGap*.10*pressure-(commerce.contractTotal?6*commerce.contractMissed/commerce.contractTotal:0)+(deliveryRatio>=.9&&sold>0?mf.brand:Math.min(0,mf.brand))-(ops<=0&&potential>0?5:0),0,0,100);
 const branches=groupBranches(s,I,costFactor*economy.cost),acquisitions=portfolio(s,I,costFactor*economy.cost),revenue=commerce.revenue+branches.revenue+acquisitions.revenue,cogs=commerce.cogs+branches.cogs+acquisitions.cogs;
 const wages=payroll(s)+branches.wages+acquisitions.wages,rent=money((I.rent+offices[s.office].overhead)*economy.inflation)+branches.rent+acquisitions.rent,fixed=money((450+s.employees.length*100)*economy.inflation)+branches.fixed+acquisitions.fixed+(sector?.upkeep||0)+commerce.studio.upkeep,groupMarketing=marketing+branches.marketing+acquisitions.marketing+commerce.studio.marketing,groupDevelopment=dev+commerce.studio.development;
 const expenses=cogs+wages+rent+fixed+groupMarketing+groupDevelopment+service,profit=revenue-expenses,workingCapital=projectReceivables(s,commerce,revenue,fin,economy,branches.revenue+acquisitions.revenue),financing=financeForecast(s,profit,workingCapital.collected),repay=financing.total,closing=s.cash+profit-repay+workingCapital.adjustment;
 const workload={sales:clamp(money(acquired/(I.sales*Math.max(.5,sales)*1.4+I.organic+marketing*I.market*.8)*100),0,200),ops:clamp(money(staffLoad*100),0,200),product:clamp(money(60+staffLoad*25+dev/2000*8),0,200),support:clamp(money(sold/Math.max(1,supportCapacity)*100),0,200),finance:clamp(money(45+s.employees.length/Math.max(1,fin)*4),0,200),people:clamp(money(45+s.employees.length/Math.max(1,people)*4),0,200)};
 return {month:s.month,opening:s.cash,economy,workingCapital,potential:potential+branches.demand+acquisitions.demand,sold:sold+branches.sold+acquisitions.sold,capacity:capacity+branches.capacity+acquisitions.capacity,hqCapacity:capacity,hqPotential:potential,hqSold:sold,hqBottleneck,churn,acquired,commerce,branches,acquisitions,sector,market:marketReport(s,I,commerce.baseSold,mf),revenue,cogs,wages,rent,fixed,marketing:groupMarketing,development:groupDevelopment,studioCostFactor:costFactor*economy.cost,service,expenses,profit,repay,financing,cash:closing,quality,satisfaction,reputation,deliveryRatio:round100(deliveryRatio),serviceRatio:round100(serviceRatio),workload};
}
function news(s,title,body){s.news.unshift({month:s.month,title,body});s.news=s.news.slice(0,60)}
function transact(s,label,amount){if(!safeMoney(s.cash+amount))return false;s.cash+=amount;s.transactions.unshift({month:s.month,label,amount});s.transactions=s.transactions.slice(0,120);return true}
function spend(s,amount,label){if(s.closed||s.cash<amount)return false;transact(s,label,-amount);return true}
export function hire(s,id){if(!dept(id)||s.employees.length>=offices[s.office].seats||!spend(s,700,'Recruitment: '+dept(id).short))return false;const e=employee(s,id,clamp(dept(id).skill+money(rand(s)*12)-6,45,85));s.employees.push(e);news(s,'New hire',e.name+' joined '+dept(id).name+'.');return e}
export function reassign(s,eid,id){const e=s.employees.find(e=>e.id===eid);if(s.closed||!e||!dept(id)||e.department===id)return false;const old=e.department;e.department=id;reconcileExecutives(s);e.morale=clamp(e.morale-2,0,100);record(s,'Transfer',e,dept(old).short+' to '+dept(id).short);news(s,'Internal transfer',e.name+' moved from '+dept(old).short+' to '+dept(id).short+'. Specialty remains '+dept(e.specialty).short+'.');return true}
export function train(s,eid){const e=s.employees.find(e=>e.id===eid);if(!e||e.lastTraining===s.month||e.skill>=100||!spend(s,600,'Training: '+e.name))return false;e.skill=clamp(e.skill+8,0,100);e.morale=clamp(e.morale+4,0,100);e.performance=clamp(e.performance+4,0,100);e.lastTraining=s.month;record(s,'Training',e,'Skill +8 · performance +4 · morale +4.');news(s,'Skills improved',e.name+' completed training.');return true}
export function promote(s,eid){const e=s.employees.find(e=>e.id===eid);if(s.closed||!e||e.performance<75||e.level>=5||e.lastPromotion===s.month)return false;e.level++;e.salary+=350;e.morale=clamp(e.morale+8,0,100);e.lastPromotion=s.month;record(s,'Promotion',e,'Level '+e.level+'; salary +RM350.');news(s,'Promotion',e.name+' promoted to level '+e.level+'. Monthly salary increased RM350.');return true}
export function release(s,eid){const i=s.employees.findIndex(e=>e.id===eid);if(i<0||s.closed)return false;const e=s.employees[i];if(!spend(s,e.salary,'Simulated separation cost: '+e.name))return false;s.employees.splice(i,1);reconcileExecutives(s);for(const a of s.employees)a.morale=clamp(a.morale-6,0,100);s.reputation=clamp(s.reputation-2,0,100);news(s,'Workforce reduction',e.name+' left. Payroll is lower, but remaining morale and capacity may be affected.');return true}
export function upgradeOffice(s){const next=offices[s.office+1];if(!next||!spend(s,next.cost,'Office expansion: '+next.name))return false;s.office++;news(s,'HQ expanded',next.name+' unlocked; capacity '+next.seats+' seats, higher monthly overhead.');return true}
export function runway(s){return Math.floor(Math.max(0,s.cash)/Math.max(1,(()=>{const r=forecast(s);return r.expenses-r.cogs})()))}
export function stageStatus(s,report=s.history.at(-1)){const t=stages[s.stage+1];if(!t)return [];return [{name:'Monthly revenue',value:report?.revenue||0,target:t.rev},{name:'Cash reserve',value:s.cash,target:t.cash},{name:'Team capacity',value:s.employees.length+branchStaff(s)+acquiredStaff(s),target:t.staff},{name:'Reputation',value:s.reputation,target:t.rep},{name:'Consecutive profitable months',value:s.profitable,target:t.profit},...(s.stage===2?[{name:'Domestic branches',value:s.expansion.branches.filter(b=>location(b.id).region==='Domestic').length,target:1}]:s.stage===3?[{name:'Regional branches',value:s.expansion.branches.filter(b=>location(b.id).region==='Regional').length,target:1}]:s.stage===4?[{name:'Global branches',value:s.expansion.branches.filter(b=>location(b.id).region==='Global').length,target:1}]:[])]}
export function canAdvance(s){return !s.closed&&s.cash>=0&&!s.pending&&operatingRange(s,forecast(s))}
export function endMonth(s){
 if(!canAdvance(s))return false;
 const r=forecast(s);if(!operatingRange(s,r))return false;s.cash=r.cash;settleReceivables(s,r,news);s.debt-=r.financing.bridge;settleCapital(s,r,news);s.demand=r.commerce.basePotential;s.quality=r.quality;s.satisfaction=r.satisfaction;s.reputation=r.reputation;
 s.profitable=r.profit>0?s.profitable+1:0;
 for(const e of s.employees){const w=r.workload[e.department];e.tenure++;e.morale=int(e.morale + (w>110?-5:w>85?-1:1.5)+Math.min(3,departmentPower(s,'people')*.8)+executiveEffects(s).morale+difficultyOf(s).morale,70,0,100);e.performance=int(e.performance+(e.skill-60)/14+(e.morale-65)/18+((e.reliability??70)-70)/18-(w>120?3:0),70,0,100)}
 settleSector(s,r,news);settleAcquisitions(s,r,news);settleBranches(s,r,news);settleMarket(s,getI(s),r,news);settleCommerce(s,r,news);settleStudio(s,r,news,product);r.resignations=hrMonthEnd(s,r,news);r.morale=morale(s);r.staff=s.employees.length+branchStaff(s)+acquiredStaff(s);s.history.push(r);s.history=s.history.slice(-120);settleBoard(s,r,news);
 news(s,'Month '+s.month+' closed',(r.profit>=0?'Profit RM':'Loss RM')+Math.abs(r.profit).toLocaleString('en-MY')+' · served '+r.sold.toLocaleString('en-MY')+' '+getI(s).unit+'.');
 let t=stageStatus(s,r);if(t.length&&t.every(x=>x.value>=x.target)){s.stage++;news(s,'Growth milestone',stages[s.stage].name+' achieved!');s.flags['stage'+s.stage]=true}
 if(r.profit>0)s.flags.firstProfit=true;if(r.satisfaction>=85)s.flags.trustedBrand=true;if(r.morale>=85&&s.employees.length>=4)s.flags.peopleFirst=true;
 if(refreshJourney(s,s.month,true)){news(s,'CEO journey completed','Global Corporation victory! Continue managing your company in sandbox mode.');}
 r.ceo=closeSnapshot(s);const challengeEvents=settleChallenges(s,r,(title,body)=>news(s,title,body));if(challengeEvents.length)r.challengeEvents=challengeEvents;
 if(r.economy.wageReview>0){for(const e of s.employees){e.salary=Math.min(50000,money(e.salary*(1+r.economy.wageReview)));e.benchmark=Math.min(50000,money(e.benchmark*(1+r.economy.wageReview)))}news(s,'Annual salary adjustment','HQ base salaries and benchmarks increased for next month by '+(r.economy.wageReview*100).toFixed(1)+'% to reflect simulated labour costs.')}
 s.effects={revenueBoost:0,costShock:0,qualityShock:0};s.month++;s.hr.interviews=[];s.hr.hired=[];
 if(s.cash>=0&&s.month%3===0){const choices=events.filter(e=>e.id!==s.flags.lastEvent&&!!e.major===(s.month%6===0)&&(!e.sector||e.sector===s.industry));const e=choices[Math.floor(rand(s)*choices.length)];s.pending={id:e.id,month:s.month};s.flags.lastEvent=e.id}
 if(s.cash<0)news(s,'Cash crisis','Operations are paused. Review emergency funding and receivables-backed recovery before ending this company journey.');
 return r;
}
export function buySectorAsset(s){const d=sectorSpec(s);if(!d||!s.sector||s.sector.count>=d.max||!spend(s,d.purchase,'Install '+d.singular))return false;s.sector.count++;s.sector.invested+=d.purchase;trackSector(s,'Installed '+d.singular+' · RM'+d.purchase);news(s,'Operating asset installed','New '+d.singular+' increases maximum HQ capacity. Monthly upkeep applies.');return true}
export function investigateTarget(s,id){const t=target(s,id);if(!t||dealGate(s,t)||s.acquisitions.reports[id]||!spend(s,t.dd,'Due diligence: '+t.name))return false;s.acquisitions.reports[id]=true;trackDeal(s,'Due diligence completed',t.name+' · liabilities RM'+t.liability+' · risk '+t.risk+'.');return true}
export function acquireCompany(s,id,percent){const q=bidQuote(s,id,percent);if(!q?.eligible)return false;const t=q.t;if(!q.accepted){s.acquisitions.rejected[id]=s.month;trackDeal(s,'Acquisition offer declined',t.name+' declined the '+percent+'% offer. Wait two months.');return 'declined'}if(!spend(s,q.total,'Acquire '+t.name+' (includes liability settlement)'))return false;s.acquisitions.subs.push(makeSubsidiary(s,getI(s),t,q.price));trackDeal(s,'Acquisition completed',t.name+' · purchase RM'+q.price+' · liabilities RM'+t.liability+' settled · '+t.staff+' existing staff retained.');news(s,'Company acquired: '+t.name,'Subsidiary starts contributing its own revenue and costs this month.');return 'acquired'}
export function integrateCompany(s,id,key){const o=integrationQuote(s,getI(s),id,key);if(!o?.eligible||!safeMoney(o.b.cumulative-o.fee)||!spend(s,o.fee,'Integration: '+target(s,id).name))return false;const b=o.b;b.mode=key;b.remaining=o.m.months;b.invested+=o.fee;b.cumulative-=o.fee;if(key==='consolidate'){b.staff--;b.demand=Math.floor(b.demand*.85)}trackDeal(s,'Integration launched',target(s,id).name+' · '+o.m.name+' · RM'+o.fee+'.');news(s,'Integration started: '+target(s,id).name,o.m.description);return true}
export function divestCompany(s,id){const o=divestQuote(s,getI(s),id);if(!o?.eligible)return false;const t=target(s,id);if(!transact(s,'Divestment: '+t.name,o.price))return false;s.acquisitions.subs=s.acquisitions.subs.filter(x=>x.id!==id);s.acquisitions.sold.push(id);trackDeal(s,'Subsidiary sold',t.name+' · sale proceeds RM'+o.price+' · lifetime net contribution RM'+(o.b.cumulative+o.price)+'.');news(s,'Subsidiary sold: '+t.name,'Its recurring revenue and costs end. Historic results remain in reports.');return true}
export function openBranch(s,id,mid='local'){const o=branchOffer(s,getI(s),id,mid);if(!o?.eligible||!spend(s,o.upfront,'Branch setup: '+o.l.city))return false;s.expansion.branches.push(o.start);delete s.flags['breakEven:'+id];trackBranch(s,'Branch opened',o.l.city+' · '+o.m.name+' · 2 local employees · investment RM'+o.upfront+'.');news(s,'Branch opened: '+o.l.city,'New location operates from this month with dedicated manager, staff, costs and local revenue.');return true}
export function buyLocalAsset(s,kind,id){
 const b=kind==='branch'?s.expansion.branches.find(x=>x.id===id):kind==='subsidiary'?s.acquisitions.subs.find(x=>x.id===id):null;
 const q=localAssetQuote(s,getI(s),b,kind==='branch'?location(id)?.cost:1);
 if(!q?.eligible||!safeMoney(b.cumulative-q.cost)||!spend(s,q.cost,'Local asset: '+id+' · '+q.d.singular))return false;
 b.assets++;b.cumulative-=q.cost;
 news(s,'Local capacity investment',id+' · installed '+q.d.singular+' for RM'+q.cost+'. Local upkeep increases.');return true;
}
export function drawInvoiceAdvance(s){
 const q=advanceOffer(s);if(!q.eligible||!transact(s,'Receivables-backed advance (game)',q.amount))return false;
 s.capital.advance={principal:q.amount,fee:q.fee};s.capital.lastAdvance=s.month;noteOutsideFunding(s,(title,body)=>news(s,title,body));
 trackCapital(s,'Invoice advance received','RM'+q.amount+' cash, RM'+q.fee+' financing fee. Collections repay the advance; invoices remain outstanding.');
 news(s,'Cash recovery funded','Customer invoice advance received. Cash recovery is not revenue. Review collections and spending.');return true;
}
export function coachBranch(s,id){
 const b=s.expansion.branches.find(x=>x.id===id);if(!b||b.morale>=95||b.lastCoach===s.month||!safeMoney(b.cumulative-1200)||!spend(s,1200,'Local team coaching: '+location(id).city))return false;
 b.morale=Math.min(100,b.morale+16);b.lastCoach=s.month;b.cumulative-=1200;news(s,'Local team coached',location(id).city+' · morale improved.');return true;
}
export function branchHire(s,id){const b=s.expansion.branches.find(x=>x.id===id);if(!b||b.staff>=24||!safeMoney(b.cumulative-branchHireCost())||!spend(s,branchHireCost(),'Branch recruitment: '+location(id).city))return false;b.staff++;b.cumulative-=branchHireCost();trackBranch(s,'Local employee hired',location(id).city+' now has '+b.staff+' local staff plus manager.');return true}
export function branchReduce(s,id){const b=s.expansion.branches.find(x=>x.id===id),l=location(id);if(!b||b.staff<=1||!safeMoney(b.cumulative-staffWage(l,getI(s)))||!spend(s,staffWage(l,getI(s)),'Branch separation: '+l.city))return false;b.staff--;b.cumulative-=staffWage(l,getI(s));b.satisfaction=clamp(b.satisfaction-3,0,100);trackBranch(s,'Local staffing reduced',l.city+' · fictional one-month separation cost and local satisfaction −3.');return true}
export function changeBranchManager(s,id,mid){const b=s.expansion.branches.find(x=>x.id===id),l=location(id);if(!b||!managerPool(l).some(x=>x.id===mid)||mid===b.manager)return false;const fee=managerPool(l).find(x=>x.id===b.manager).salary+600;if(!safeMoney(b.cumulative-fee)||!spend(s,fee,'Branch manager replacement: '+l.city))return false;b.manager=mid;b.cumulative-=fee;trackBranch(s,'Branch manager changed',l.city+' · replacement cost RM'+fee+'.');return true}
export function closeBranch(s,id){const i=s.expansion.branches.findIndex(x=>x.id===id);if(i<0)return false;const b=s.expansion.branches[i],l=location(id),cost=branchCloseCost(s,getI(s),b);if(!spend(s,cost,'Branch closure: '+l.city))return false;s.expansion.branches.splice(i,1);s.expansion.closed.unshift({id,month:s.month});s.expansion.closed=s.expansion.closed.slice(0,40);trackBranch(s,'Branch closed',l.city+' · closure cost RM'+cost+' · lifetime net contribution RM'+(b.cumulative-cost)+'.');news(s,'Branch closed: '+l.city,'Local revenue and recurring costs stop. Setup investment is not refunded.');return true}
export function takeLoan(s,id){const p=loanOffer(s,id);if(!p?.eligible||!safeMoney(s.cash+p.amount))return false;s.capital.loan={id:p.id,balance:p.amount,remaining:p.months,rate:p.rate,restructured:false,opened:s.month,paid:0,interestPaid:0};transact(s,'Commercial loan: '+p.name,p.amount);noteOutsideFunding(s,(title,body)=>news(s,title,body));trackCapital(s,'Loan received',p.name+' · RM'+p.amount+' · '+p.months+' months · '+p.rate+'% annual game rate.');news(s,'Commercial loan received',p.name+' funded: RM'+p.amount+'. Monthly principal and interest now apply.');return true}
export function acceptInvestor(s,id){const o=investorOffers(s).find(x=>x.id===id);if(!o?.eligible||!safeMoney(s.cash+o.amount))return false;for(let i=0;i<s.capital.rounds.length;i++)s.capital.rounds[i].bps=o.roundBps[i];s.capital.rounds.push({name:o.name,month:s.month,amount:o.amount,bps:o.bps,preMoney:o.preMoney});s.capital.founder=o.founder;s.capital.lastRound=s.month;transact(s,'Equity investment: '+o.name,o.amount);noteOutsideFunding(s,(title,body)=>news(s,title,body));trackCapital(s,'Equity round closed',o.name+' invested RM'+o.amount+' for '+(o.bps/100).toFixed(2)+'% ownership.');news(s,'Investment secured',o.name+' invested RM'+o.amount+'. Founder ownership '+(o.founder/100).toFixed(2)+'%.');return true}
export function restructure(s){const o=restructureOffer(s);if(!o?.eligible)return false;const l=s.capital.loan;l.remaining+=6;l.rate+=2;l.restructured=true;trackCapital(s,'Loan restructured','Monthly payment reduced from RM'+o.before.total+' to RM'+o.after.total+'. Term +6 months; annual rate +2 points.');news(s,'Debt restructured','Lower immediate payments but higher interest rate and longer debt term.');return true}
export function prepayLoan(s,amount){const l=s.capital.loan;if(!l||s.closed||!Number.isFinite(amount)||amount<=0)return false;const p=Math.min(l.balance,Math.floor(amount));if(p<=0||!spend(s,p,'Commercial loan principal prepayment'))return false;l.balance-=p;l.paid+=p;trackCapital(s,'Principal prepaid','RM'+p+' prepaid; remaining principal RM'+l.balance+'.');if(!l.balance){trackCapital(s,'Loan fully repaid','Total interest RM'+l.interestPaid+'.');s.capital.loan=null}return true}
export function emergencyFundingReason(s){if(s.closed)return 'The company has already closed.';if(s.loanUsed)return 'The one-time emergency bridge has already been used.';if(s.cash>=0)return 'Emergency funding is only available when cash is negative.';if(s.cash+25000<0)return 'RM25,000 would not restore a non-negative cash balance. Review financing options or close the company.';return ''}
export function emergencyFunding(s){if(emergencyFundingReason(s))return false;s.loanUsed=true;s.debt=27000;transact(s,'Emergency funding (game)',25000);noteOutsideFunding(s,(title,body)=>news(s,title,body));news(s,'Emergency bridge','RM25,000 received; total fictional repayment RM27,000, up to RM3,000 per month.');return true}
export function closeCompany(s){if(s.closed||s.cash>=0)return false;s.closed=true;closeScenario(s,(title,body)=>news(s,title,body));news(s,'Company closed','Your journey has ended. Review the financial history and start another company when ready.');return true}
export const events=[...majorCrises,...sectorEvents,
 {id:'quality',title:'Customer complaints rising',body:'A quality issue is slowing customer satisfaction. How will you respond?',choices:[{label:'Fund a fix',desc:'RM2,000 now · quality +8',cost:2000,quality:8},{label:'Coach the team',desc:'RM700 now · quality +3, morale +4',cost:700,quality:3,morale:4},{label:'Defer the issue',desc:'No expense now · quality −7',cost:0,quality:-7}]},
 {id:'supplier',title:'Supplier costs increasing',body:'Your usual supplier raises rates for the next month. Decide how to absorb the shock.',choices:[{label:'Negotiate alternative',desc:'RM900 now · unit costs +4% next month',cost:900,costShock:4},{label:'Accept new rates',desc:'No fee · unit costs +15% next month',cost:0,costShock:15},{label:'Switch immediately',desc:'RM300 now · unit costs +5%, quality −3',cost:300,costShock:5,quality:-3}]},
 {id:'referral',title:'Referral opportunity',body:'A fictional partner offers a short campaign to reach new customers.',choices:[{label:'Invest in campaign',desc:'RM2,500 now · acquisition +45% next month',cost:2500,revenueBoost:45},{label:'Try a smaller pilot',desc:'RM700 now · acquisition +18% next month',cost:700,revenueBoost:18},{label:'Decline',desc:'No cost · no boost',cost:0}]},
 {id:'morale',title:'Team workload is a concern',body:'Employees ask for support. Your decision affects the people who deliver the business.',choices:[{label:'Team development day',desc:'RM1,500 now · team morale +10',cost:1500,morale:10},{label:'Review workload',desc:'RM400 now · team morale +4',cost:400,morale:4},{label:'Ignore concerns',desc:'No immediate expense · morale −8',cost:0,morale:-8}]},
 {id:'competition',title:'A new competitor enters',body:'A competitor is competing for your market. Defend your customer relationships or conserve cash.',choices:[{label:'Improve customer experience',desc:'RM1,400 now · satisfaction +10, reputation +3',cost:1400,satisfaction:10,reputation:3},{label:'Refresh your offer',desc:'RM1,000 now · acquisition +18%',cost:1000,revenueBoost:18},{label:'Hold current plan',desc:'No cost · reputation −3',cost:0,reputation:-3}]}
];
export function resolveEvent(s,index){const e=events.find(e=>e.id===s.pending?.id),c=e?.choices[index];if(!c||!spend(s,c.cost,'Decision: '+c.label))return false;if(c.cost===0){/* recorded zero cost for audit */}s.effects.revenueBoost+=c.revenueBoost||0;s.effects.costShock+=c.costShock||0;s.effects.qualityShock+=c.quality||0;s.satisfaction=clamp(s.satisfaction+(c.satisfaction||0),0,100);s.reputation=clamp(s.reputation+(c.reputation||0),0,100);for(const em of s.employees)em.morale=clamp(em.morale+(c.morale||0),0,100);if(s.sector&&c.assetDelta){s.sector.condition=clamp(s.sector.condition+c.assetDelta,40,100);trackSector(s,e.title+' · '+c.label)}activateCrisis(s,e,c);news(s,e.title,c.label+' · '+c.desc);s.pending=null;return true}

export function candidatesFor(s,id){const d=dept(id);return d?candidatePool(s,d,getI(s)):[]}
function findCandidate(s,cid){for(const d of depts){const c=candidatesFor(s,d.id).find(c=>c.id===cid);if(c)return c}return null}
export function interviewCandidate(s,cid){return interview(s,findCandidate(s,cid))}
export function hireCandidate(s,cid){
 const c=findCandidate(s,cid);if(!c||!c.interviewed||c.hired||s.employees.length>=offices[s.office].seats||!spend(s,c.fee,'Recruitment: '+c.name))return false;
 const e=employeeHR({id:freshId(s),name:c.name,department:c.department,specialty:c.department,salary:c.salary,skill:c.skill,performance:c.workSample,morale:78,level:c.band==='Senior'?3:c.band==='Experienced'?2:1,tenure:0,lastTraining:0,lastPromotion:0},{experience:c.experience,reliability:c.reliability,adaptability:c.adaptability,benchmark:c.salary});s.employees.push(e);s.hr.hired.push(c.id);record(s,'Hired',e,c.band+' · salary RM'+c.salary+'. Interview work sample '+c.workSample+'/100.');news(s,'New hire',e.name+' joined '+dept(c.department).name+' at RM'+c.salary+'/month.');guideMark(s,'hire');return e;
}
const emp=(s,id)=>s.employees.find(e=>e.id===id);
export function review(s,id){return reviewEmployee(s,emp(s,id))}
export function warnEmployee(s,id){return warning(s,emp(s,id))}
export function startPlan(s,id){return improvementPlan(s,emp(s,id))}
export function coach(s,id){const e=emp(s,id);if(!e||e.lastCoach===s.month||!spend(s,400,'Coaching: '+e.name))return false;return coachResult(s,e)}
export function raisePay(s,id,amount=300){const e=emp(s,id);if(!e||s.closed||e.lastRaise===s.month||![300,600].includes(amount))return false;return raiseResult(s,e,amount)}
export function releaseReason(s,id,reason){const e=emp(s,id);if(!e||!['performance','redundancy'].includes(reason)||reason==='performance'&&!canPerformanceRelease(e))return false;if(!release(s,id))return false;record(s,reason==='performance'?'Performance separation':'Redundancy',e,reason==='performance'?'Two documented warnings and unsuccessful improvement plan.':'Role removed for simulated business reasons; not a performance finding.');return true}

export function researchProduct(s,id,plan='standard'){
 const d=product(s,id),x=studioItem(s,id);if(!d||!x||s.closed||s.commerce.lines.some(l=>l.id===id)||x.retiredAt||x.research&&s.month-x.research.month<3)return false;
 const q=researchCase(s,getI(s),d,forecast(s),projectCost(s,id,plan)+researchFee(d));if(!spend(s,q.fee,'Product research: '+d.name))return false;
 if(!x.extraSpend&&!s.commerce.projects.some(p=>p.id===id)&&!x.legacy)x.from=s.month;x.research=q;x.extraSpend+=q.fee;recordCommerce(s,'Product research complete',d.name+' · market assessment RM'+q.fee+' · estimated demand '+q.marketDemand+'.');return true;
}
export function startProduct(s,id,plan,lead){const p=createProject(s,id,plan,lead),cost=projectCost(s,id,plan);if(!p||!spend(s,cost,'Product development: '+product(s,id).name))return false;
 const prior=s.commerce.projects.findIndex(x=>x.id===id);if(prior>=0)s.commerce.projects[prior]=p;else s.commerce.projects.push(p);
 const x=studioItem(s,id);if(!x.extraSpend&&prior<0&&!x.legacy)x.from=s.month;x.paused=false;x.team=[];x.pilot=null;x.pace='normal';x.cancelledAt=0;recordCommerce(s,'Project funded',product(s,id).name+' · '+plan+' · RM'+cost);news(s,'Development project',product(s,id).name+' started. Product team capacity is shared with ordinary R&D.');guideMark(s,'product');return true}
export function changeProjectLead(s,id,lead){if(s.closed||!assignProject(s,id,lead))return false;news(s,'Project reassigned',product(s,id).name+' has a new development lead.');return true}
export function setProjectTeam(s,id,eid,add){
 const x=studioItem(s,id),p=s.commerce.projects.find(p=>p.id===id);if(!p||p.status!=='building'||s.closed||!Number.isSafeInteger(eid))return false;
 if(!add){if(!x.team.includes(eid))return false;x.team=x.team.filter(v=>v!==eid);return true}
 if(eid===p.lead||x.team.includes(eid)||x.team.length>=2||!isAssignable(s,eid,id))return false;x.team.push(eid);return true;
}
export function setProjectPace(s,id,key){const p=s.commerce.projects.find(p=>p.id===id);if(s.closed||!p||p.status!=='building'||!Object.hasOwn(projectPaces,key))return false;studioItem(s,id).pace=key;return true}
export function pauseProduct(s,id,paused){
 const p=s.commerce.projects.find(p=>p.id===id),x=studioItem(s,id);if(s.closed||!p||p.status!=='building'||x.paused===paused)return false;
 if(!paused&&(activeProjects(s)>=2||!isAssignable(s,p.lead,id)||x.team.some(e=>!isAssignable(s,e,id))))return false;
 x.paused=paused;recordCommerce(s,paused?'Project paused':'Project resumed',product(s,id).name);return true
}
export function cancelProduct(s,id){
 const p=s.commerce.projects.find(p=>p.id===id),x=studioItem(s,id);if(s.closed||!p||!['building','ready'].includes(p.status))return false;
 p.status='cancelled';x.cancelledAt=s.month;x.paused=false;x.team=[];x.pilot=null;recordCommerce(s,'Project cancelled',product(s,id).name+' · prior investment is not refunded.');return true
}
export function runProductPilot(s,id){
 const p=s.commerce.projects.find(p=>p.id===id),x=studioItem(s,id),d=product(s,id);if(s.closed||!p||p.status!=='ready'||x.pilot?.status==='running'||x.pilot?.status==='complete'&&x.pilot.refines===p.refines&&x.pilot.served===x.pilot.sample)return false;
 const fee=pilotFee(d);if(!spend(s,fee,'Product pilot setup: '+d.name))return false;
 x.extraSpend+=fee;x.pilot={status:'running',started:s.month,refines:p.refines,sample:Math.max(1,Math.round(getI(s).demand*d.demand*.18)),served:0,feedback:null};recordCommerce(s,'Pilot scheduled',d.name+' · samples consume real HQ operating capacity and direct unit costs; no revenue.');return true
}
export function improveProduct(s,id,lead){const p=s.commerce.projects.find(p=>p.id===id);if(!p||s.cash<800||s.closed||!refineProject(s,id,lead))return false;spend(s,800,'Product refinement: '+product(s,id).name);recordCommerce(s,'Product refinement',product(s,id).name+' returned to testing.');return true}
export function launchProduct(s,id){if(s.closed)return false;const l=launchProject(s,id,getI(s));if(!l)return false;recordCommerce(s,'Product launched',product(s,id).name+' · quality '+l.quality+'/100 · RM'+l.price+' per unit.');news(s,'Product launch',product(s,id).name+' now receives its own demand; delivery capacity is shared.');return true}
export function setProductMarketing(s,id,delta){
 const x=studioItem(s,id);if(s.closed||!x||x.retiredAt||!s.commerce.lines.some(l=>l.id===id)||![-1,1].includes(delta))return false;x.marketing=clamp(x.marketing+delta*500,0,5000);return true
}
export function setProductCare(s,id,key){const x=studioItem(s,id);if(s.closed||!x||x.retiredAt||!s.commerce.lines.some(l=>l.id===id)||!Object.hasOwn(carePlans,key))return false;x.care=key;return true}
export function upgradeProduct(s,id,lead){
 const x=studioItem(s,id),d=product(s,id);if(s.closed||!x||x.retiredAt||x.upgrade||!s.commerce.lines.some(l=>l.id===id)||activeProjects(s)>=2||!isAssignable(s,lead))return false;
 const fee=upgradeFee(d);if(!spend(s,fee,'Product upgrade: '+d.name))return false;x.extraSpend+=fee;x.upgrade={lead,started:s.month,progress:0};recordCommerce(s,'Product upgrade funded',d.name+' · live product remains available during development.');return true
}
export function cancelUpgrade(s,id){const x=studioItem(s,id);if(s.closed||!x?.upgrade)return false;x.upgrade=null;recordCommerce(s,'Product upgrade cancelled',product(s,id).name+' · one-time investment is not refunded.');return true}
export function reassignUpgrade(s,id,lead){const x=studioItem(s,id);if(s.closed||!x?.upgrade||!isAssignable(s,lead,id))return false;x.upgrade.lead=lead;return true}
export function discontinueProduct(s,id){
 const x=studioItem(s,id),d=product(s,id);if(s.closed||!x||x.retiredAt||!s.commerce.lines.some(l=>l.id===id))return false;
 x.retiredAt=s.month;x.upgrade=null;x.marketing=0;recordCommerce(s,'Product discontinued',d.name+' · existing results and unpaid invoices remain; future sales and upkeep stop.');news(s,'Product discontinued',d.name+' no longer trades.');return true
}
export function changeProductPrice(s,id,n){if(s.closed)return false;return productPrice(s,id,getI(s),n)}
export const salesLeads=s=>listLeads(s,getI(s));
export function qualify(s,id){const l=salesLeads(s).find(l=>l.id===id);if(!l||l.status!=='lead'||s.closed||!s.employees.some(e=>e.department==='sales')||!spend(s,250,'Lead qualification: '+l.client))return false;qualifyLead(s,l);recordCommerce(s,'Lead qualified',l.client+' · '+l.units+' units/month for '+l.duration+' months.');return true}
export function submitOffer(s,id,discount){const l=salesLeads(s).find(l=>l.id===id);if(!l||l.status!=='qualified'||s.closed||![0,5,10].includes(discount)||!s.employees.some(e=>e.department==='sales')||!spend(s,500,'Sales proposal: '+l.client))return false;const status=offerLead(s,l,discount,departmentPower(s,'sales'));recordCommerce(s,status==='won'?'Contract won':'Proposal lost',l.client+' · score '+dealScore(s,departmentPower(s,'sales'),discount)+' vs '+l.threshold+' · RM'+dealPrice(l,discount)+'/unit.');news(s,status==='won'?'Contract won':'Proposal declined',l.client+' · '+(status==='won'?'delivery commitment starts this month.':'review reputation, sales capacity or price.'));if(status==='won')guideMark(s,'sales');return status}
