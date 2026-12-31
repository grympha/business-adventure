import {studioRange} from './product-studio.js';
// Fictional local operating infrastructure. Existing sites receive already-owned assets,
// never a retroactive purchase or rewrite of previous income.
import {sectorSpecs} from './sector.js';
import {economyFactors} from './economy.js';
export const safeMoney=x=>Number.isSafeInteger(x);
const round=Math.round, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function localAssetSpec(s,I){
 const d=sectorSpecs[s.industry];
 return d?{label:d.asset,singular:d.singular,throughput:d.throughput,cost:d.purchase,upkeep:d.monthly+d.maintenance,max:d.max}:
 {label:'operating units',singular:'operating unit',throughput:Math.max(1,round(I.capacity*.65)),cost:3200,upkeep:180,max:140};
}
export function localAssets(s,I,capacity){
 const d=localAssetSpec(s,I);return clamp(Math.ceil(capacity/d.throughput),1,d.max);
}
export function assetCount(s,I,raw,legacyCapacity){
 const d=localAssetSpec(s,I);
 return Number.isSafeInteger(raw)&&raw>=1&&raw<=d.max?raw:localAssets(s,I,legacyCapacity);
}
export function localLimits(s,I,b,staffCapacity,regionCost=1){
 const d=localAssetSpec(s,I),e=economyFactors(s),assetCapacity=Math.max(1,Math.floor(b.assets*d.throughput*e.capacity));
 return {assetLabel:d.label,assets:b.assets,staffCapacity,assetCapacity,capacity:Math.min(staffCapacity,assetCapacity),upkeep:round(b.assets*d.upkeep*regionCost*e.inflation)};
}
export function localAssetQuote(s,I,b,regionCost=1){
 if(!b)return null;const d=localAssetSpec(s,I),cost=round(d.cost*regionCost*economyFactors(s).inflation);
 return {cost,d,eligible:!s.closed&&b.assets<d.max&&s.cash>=cost,reason:s.closed?'Company closed':b.assets>=d.max?'Maximum operating assets reached':s.cash<cost?'Insufficient cash':''};
}
export function operatingRange(s,r){
 return s.month<10000&&studioRange(s,r)&&[s.cash+r.profit,s.cash+r.profit-r.repay,r.cash,...r.branches.rows.map(row=>s.expansion.branches.find(b=>b.id===row.id).cumulative+row.profit),...r.acquisitions.rows.map(row=>s.acquisitions.subs.find(b=>b.id===row.id).cumulative+row.profit)].every(safeMoney);
}
