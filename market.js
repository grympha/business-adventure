// Fictional competitor model. Original-business unit sales only; products and contracts excluded.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),round=Math.round;
const n=(v,f,min,max)=>Number.isFinite(v)?clamp(round(v),min,max):f;
const rand=(seed,m,i)=>{let x=(seed^Math.imul(m+11,0x9e3779b1)^Math.imul(i+17,0x85ebca6b))>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296};
const names={software:['Vector Byte','Nimbus Stack','Kinetic Systems'],food:['Copper Spoon','Urban Bowl','Juniper Kitchen'],retail:['Harbor Goods','Amber Cart','Orbit Supply'],dooh:['Beacon Screens','Metro Vista Media','Luma Display Network'],delivery:['Swift Parcel','Wayline Dispatch','Everroute Logistics'],mamak:['Bintang Roti House','Kedai Teh Sore','Dapur Seri Mamak'],franchise:['Crisp Lane Kitchen','Golden Hearth Express','Urban Bite Grill']};
const roles=['Value challenger','Quality specialist','Established brand'];
export const campaigns={
 balanced:{name:'Balanced mix',desc:'General outreach and relationship maintenance.',acq:1,churn:1,brand:0},
 acquisition:{name:'Digital acquisition',desc:'More new leads; fewer resources for existing customers.',acq:1.38,churn:1.08,brand:0},
 loyalty:{name:'Customer loyalty',desc:'Fewer new leads, stronger retention.',acq:.68,churn:.68,brand:0},
 brand:{name:'Brand awareness',desc:'Modest lead generation with a reputation-building effect.',acq:.85,churn:.96,brand:1.8}
};
export function newMarket(s,I,seed=s.rng){return {v:1,seed:seed>>>0,campaign:'balanced',peers:names[s.industry].map((name,i)=>({id:i,name,role:roles[i],price:Math.max(1,round(I.price*[.89,1.12,1.02][i])),quality:[54,76,67][i],reputation:[48,65,79][i],volume:round(I.demand*[1.05,1.5,2.4][i]),move:'Established position'})),records:[]}}
export function normalizeMarket(o,s,I){
 const base=newMarket(s,I);if(!o||o.v!==1)return base;
 base.seed=n(o.seed,base.seed,0,0xffffffff)>>>0;
 base.campaign=Object.hasOwn(campaigns,o.campaign)?o.campaign:'balanced';
 base.peers=base.peers.map((p,i)=>{const q=o.peers?.find?.(x=>x?.id===i);return {...p,price:n(q?.price,p.price,Math.max(1,round(I.price*.65)),round(I.price*1.55)),quality:n(q?.quality,p.quality,0,100),reputation:n(q?.reputation,p.reputation,0,100),volume:n(q?.volume,p.volume,1,1e7),move:typeof q?.move==='string'?q.move.slice(0,80):p.move}});
 base.records=Array.isArray(o.records)?o.records.filter(r=>r&&Number.isFinite(r.month)&&Number.isFinite(r.share)&&Number.isFinite(r.total)&&r.total>=0).slice(-36):[];
 return base;
}
export function setCampaign(s,key){if(s.closed||!Object.hasOwn(campaigns,key))return false;s.market.campaign=key;return true}
export function marketFactors(s,I){
 const peers=s.market.peers,avg=peers.reduce((a,p)=>a+p.price,0)/peers.length,quality=peers.reduce((a,p)=>a+p.quality,0)/peers.length,rep=peers.reduce((a,p)=>a+p.reputation,0)/peers.length;
 // Center on startup position; changing rival prices and quality affects both acquisition and churn.
 const competitive=s.journey?.difficulty==='challenge'?1.2:s.journey?.difficulty==='relaxed'?.8:1;const pressure=clamp(((s.plan.price/avg-1)*.32+(quality-s.quality-7)*.003+(rep-s.reputation-14)*.002)*competitive,-.28,.32);
 const campaign=campaigns[s.market.campaign],strength=clamp(s.plan.marketing/I.marketing,0,1);
 return {averagePrice:round(avg),pressure,acquisition:clamp(1-pressure,.68,1.28),churn:clamp(1+pressure,.72,1.32)*(1+(campaign.churn-1)*strength),marketing:1+(campaign.acq-1)*strength,brand:campaign.brand*strength};
}
export function marketReport(s,I,baseSold,f){
 const peers=s.market.peers.map(p=>({...p,sold:p.volume})),total=baseSold+peers.reduce((a,p)=>a+p.sold,0);
 const share=total?baseSold/total*100:0;
 return {...f,month:s.month,campaign:s.market.campaign,playerSold:baseSold,playerPrice:s.plan.price,playerQuality:s.quality,playerReputation:s.reputation,peers,total,share,rank:1+peers.filter(p=>p.sold>baseSold).length};
}
export function settleMarket(s,I,r,news){
 const m=s.market;m.records.push(r.market);m.records=m.records.slice(-36);
 for(const p of m.peers){
  const roll=rand(m.seed,s.month,p.id),jitter=rand(m.seed,s.month,p.id+10),old=p.price;
  let move='Maintained current strategy';
  if(roll<.28 || (r.market.share>25&&roll<(s.journey?.difficulty==='challenge'?.72:.60)) || (p.price>r.market.playerPrice*1.15&&roll<.42)){
   p.price=clamp(round(p.price*(.91+jitter*.04)),Math.max(1,round(I.price*.65)),round(I.price*1.55));move='Price promotion';
  }else if(roll<.47){p.price=clamp(round(p.price*1.06),Math.max(1,round(I.price*.65)),round(I.price*1.55));move='Price increase';
  }else if(roll<.68){p.quality=clamp(p.quality+3,0,100);move='Improved product quality';
  }else if(roll<.85){p.reputation=clamp(p.reputation+3,0,100);move='Brand campaign'}
  p.move=move;
  const response=clamp((old-p.price)/I.price*.42+(p.quality-r.market.playerQuality)*.0009+(p.reputation-r.market.playerReputation)*.0005+(jitter-.5)*.075+((r.economy?.season??1)-1)*.15+(move==='Brand campaign'?.035:0),-.12,.13);
  p.volume=clamp(round(p.volume*(1+response)),Math.max(1,round(I.demand*.35)),round(I.demand*18));
  if(move!=='Maintained current strategy')news(s,'Market update: '+p.name,move+(old!==p.price?' · RM'+old+' → RM'+p.price:'')+'. Effective next month.');
 }
 if(r.market.share>=25)s.flags.marketChallenger=true;
 return m;
}
