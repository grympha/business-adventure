import {validWorkingCapital,cashAdjustment} from './economy.js';
// Backups are local files; no upload or external storage. Import accepts only this game's versioned format.
import {normalize,forecast,industries} from './engine.js';
export const BACKUP_FORMAT='business-adventure-save',BACKUP_SCHEMA=1,MAX_BACKUP_BYTES=6*1024*1024,SAFETY_KEY='business-adventure-restore-safety-v1';
const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x),finite=x=>typeof x==='number'&&Number.isFinite(x),array=(x,max=120)=>Array.isArray(x)&&x.length<=max;
const requiredNums=(o,keys)=>isObj(o)&&keys.every(k=>finite(o[k]));
const require=(ok,msg)=>{if(!ok)throw new Error(msg)};
async function sha256(txt){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
function tree(v,path=[],depth=0){
 if(depth>24)throw new Error('Backup contents are too deeply nested.');
 if(v===null||typeof v==='boolean'||finite(v))return;
 if(typeof v==='string'){require(v.length<=5000&&!/\u0000/.test(v)&&(path.length===1&&path[0]==='name'||!/[<>]/.test(v)),'Unsafe or oversized backup text.');return}
 if(Array.isArray(v)){require(v.length<=1000,'A backup list exceeds the supported size.');for(let k=0;k<v.length;k++)tree(v[k],[...path,k],depth+1);return}
 require(isObj(v),'Invalid backup value.');
 const keys=Object.keys(v);require(keys.length<=200,'Invalid backup object.');
 for(const k of keys){require(!['__proto__','prototype','constructor'].includes(k)&&!/[<>\u0000]/.test(k),'Unsafe backup property.');tree(v[k],[...path,k],depth+1)}
}
function validateRows(h,field,keys){
 if(h[field]===undefined||h[field]===null)return;
 const o=h[field];require(isObj(o)&&array(o.rows,64)&&o.rows.every(x=>requiredNums(x,keys)&&typeof x.name==='string'),'Damaged '+field+' history.');
}
function validateHistory(h){
 require(requiredNums(h,['month','opening','potential','sold','capacity','revenue','cogs','wages','rent','fixed','marketing','development','service','expenses','profit','repay','cash','quality','satisfaction','reputation','deliveryRatio','serviceRatio','morale','staff']),'A monthly financial record is invalid.');
 require(['opening','cash','revenue','expenses','profit','repay'].every(k=>Number.isSafeInteger(h[k])),'Historical money exceeds the exact accounting range.');
 require(h.revenue-h.expenses===h.profit&&h.opening+h.profit-h.repay+cashAdjustment(h)===h.cash,'A historical cash balance does not reconcile.');
 if(h.workingCapital!==undefined)require(validWorkingCapital(h.workingCapital,h),'Invalid historical invoice balance.');
 if(h.commerce){require(requiredNums(h.commerce,['basePotential','baseSold','baseRevenue','baseCogs','revenue','cogs','sold','potential'])&&array(h.commerce.lines,8)&&array(h.commerce.contracts,80)&&[...h.commerce.lines,...h.commerce.contracts].every(x=>requiredNums(x,['demand','sold','revenue','cogs'])&&typeof x.name==='string'),'Damaged commercial history.')}
 if(h.commerce?.studio!==undefined){
  const c=h.commerce,t=c.studio,int=n=>Number.isSafeInteger(n)&&n>=0,tot=(rows,k)=>rows.reduce((a,x)=>a+x[k],0);
  require(array(c.pilots,3)&&array(c.projects,4)&&requiredNums(t,['marketing','upkeep','development','pilotCosts']),'Invalid product lifecycle history.');
  require(c.lines.every(x=>['marketing','upkeep','revenue','cogs','demand','sold'].every(k=>int(x[k]))&&x.sold<=x.demand&&Number.isSafeInteger(x.contribution)&&x.contribution===x.revenue-x.cogs-x.marketing-x.upkeep&&int(x.satisfaction)&&x.satisfaction<=100&&int(x.nextQuality)&&x.nextQuality<=100&&int(x.nextDemand)),'Invalid live-product accounting.');
  require(c.pilots.every(x=>typeof x.name==='string'&&['demand','sold','cogs'].every(k=>int(x[k]))&&x.sold<=x.demand&&x.revenue===0&&(x.sold===0?x.feedback===null:int(x.feedback)&&x.feedback<=100)),'Invalid pilot sample accounting.');
  require(c.projects.every(x=>['build','upgrade'].includes(x.kind)&&['cost','overrun','next','step'].every(k=>int(x[k]))&&x.cost>=x.overrun&&x.next<=100),'Invalid development costs.');
  const extra=[...c.contracts,...c.lines,...c.pilots];require(t.marketing===tot(c.lines,'marketing')&&t.upkeep===tot(c.lines,'upkeep')&&t.development===tot(c.projects,'cost')&&t.pilotCosts===tot(c.pilots,'cogs')&&c.revenue===c.baseRevenue+tot(extra,'revenue')&&c.cogs===c.baseCogs+tot(extra,'cogs')&&c.sold===c.baseSold+tot(extra,'sold')&&c.potential===c.basePotential+tot(extra,'demand'),'Product and commercial history does not reconcile.');
 }
 validateRows(h,'branches',['demand','sold','capacity','revenue','expenses','profit','staff']);
 validateRows(h,'acquisitions',['demand','sold','capacity','revenue','expenses','profit','staff']);
 if(h.sector)require(requiredNums(h.sector,['count','condition','nextCondition','upkeep']),'Damaged industry history.');
 if(h.financing){require(requiredNums(h.financing,['bridge','principal','interest','total']),'Damaged financing history.');if(h.financing.advancePrincipal!==undefined){const f=h.financing;require(['advancePrincipal','advanceFee'].every(k=>Number.isSafeInteger(f[k])&&f[k]>=0)&&f.advancePrincipal+f.advanceFee<=(h.workingCapital?.collected??0)&&f.total===f.bridge+f.principal+f.interest+f.advancePrincipal+f.advanceFee&&f.total===h.repay,'Damaged advance repayment record.')}}
}
function validateState(raw){
 require(isObj(raw)&&raw.v===1&&Object.hasOwn(industries,raw.industry)&&typeof raw.name==='string'&&raw.name.length>0&&raw.name.length<=36,'Not a supported company save.');
 require(requiredNums(raw,['month','cash','initial','demand','quality','satisfaction','reputation','office','stage','profitable','rng','nextId','debt'])&&Number.isSafeInteger(raw.month)&&raw.month>=1&&raw.month<=10000,'Required company fields are invalid.');
 require(array(raw.employees,64)&&array(raw.history,120)&&array(raw.news,60)&&array(raw.transactions,120),'Required save lists are invalid.');
 require(isObj(raw.plan)&&requiredNums(raw.plan,['price','marketing','development','service']),'Missing business plan.');
 tree(raw);
 for(const h of raw.history)validateHistory(h);
 for(let i=1;i<raw.history.length;i++){const a=raw.history[i-1],b=raw.history[i];if(b.workingCapital&&a.month+1===b.month)require((a.workingCapital?.closing??0)===b.workingCapital.opening,'Invoice ledger continuity is invalid.');}
 require(raw.history.every((h,k)=>Number.isSafeInteger(h.month)&&h.month<raw.month&&(!k||h.month>raw.history[k-1].month)),'Monthly records are out of order.');
 require(Number.isSafeInteger(raw.cash),'Cash balance exceeds the exact accounting range.');
 const n=normalize(raw);require(n&&n.employees.length===raw.employees.length&&n.history.length===raw.history.length&&n.cash===raw.cash&&n.month===raw.month&&n.name===raw.name,'Save failed validation or would lose information.');
 // These imported history collections are read by charts and reports; require their exact expected shapes.
 require(n.market.records.every(x=>requiredNums(x,['month','share','total','playerSold','rank'])),'Damaged market records.');
 require(n.governance.reviews.every(x=>requiredNums(x,['month','met','confidence','delta'])&&array(x.results,3)&&x.results.every(k=>requiredNums(k,['value','target'])&&typeof k.key==='string'&&['profit','cash','revenue','reputation','satisfaction','morale','resignations'].includes(k.key))),'Damaged board reviews.');
 const r=forecast(n);require(requiredNums(r,['profit','revenue','cash','expenses','sold','capacity'])&&r.revenue-r.expenses===r.profit&&r.opening+r.profit-r.repay+cashAdjustment(r)===r.cash&&validWorkingCapital(r.workingCapital,r),'Simulation could not load this backup.');
 return n;
}
export async function makeBackup(state,now=new Date()){
 const raw=JSON.parse(JSON.stringify(state));require(Number.isSafeInteger(raw?.cash),'Cash balance is invalid or exceeds the exact accounting range.');
 const n=normalize(raw);require(n,'No valid company is available to back up.');validateState(n);
 // Validate first so every exported file can be restored.
 validateState(n);
 const payload=JSON.stringify(n),checksum=await sha256(payload);
 return JSON.stringify({format:BACKUP_FORMAT,schema:BACKUP_SCHEMA,created:now.toISOString(),checksum,payload},null,2);
}
export async function readBackup(text){
 require(typeof text==='string'&&new TextEncoder().encode(text).byteLength<=MAX_BACKUP_BYTES,'Backup exceeds the 6 MB limit.');
 let x;try{x=JSON.parse(text)}catch{throw new Error('This is not a valid JSON backup.')}
 require(isObj(x)&&x.format===BACKUP_FORMAT&&x.schema===BACKUP_SCHEMA&&typeof x.payload==='string'&&/^[a-f0-9]{64}$/.test(x.checksum),'This is not a supported Business Adventure backup.');
 require(await sha256(x.payload)===x.checksum,'Backup checksum mismatch. The file is damaged or has been edited.');
 let raw;try{raw=JSON.parse(x.payload)}catch{throw new Error('Backup game data is unreadable.')}
 return validateState(raw);
}
export function backupFilename(s){return 'BusinessAdventure-'+s.name.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,36)+'-M'+s.month+'.json'}
export function downloadBackup(text,name){const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
