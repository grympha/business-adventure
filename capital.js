// Game-only financing, not a real lending or investment service.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),round=Math.round;
const num=(v,f,min,max)=>Number.isFinite(v)?clamp(round(v),min,max):f;
export const loanPlans=[
 {id:'working',name:'Working capital loan',amount:15000,months:6,rate:8},
 {id:'growth',name:'Growth loan',amount:50000,months:12,rate:10},
 {id:'expansion',name:'Expansion loan',amount:120000,months:24,rate:12}
];
export function newCapital(){return {v:1,loan:null,rounds:[],founder:10000,records:[],lastRound:0,advance:null,lastAdvance:0}}
export function normalizeCapital(o){
 const f=newCapital();if(!o||o.v!==1)return f;
 if(o.loan&&Number.isFinite(o.loan.balance)&&o.loan.balance>0){const p=loanPlans.find(x=>x.id===o.loan.id);if(p)f.loan={id:p.id,balance:num(o.loan.balance,p.amount,1,p.amount),remaining:num(o.loan.remaining,p.months,1,30),rate:num(o.loan.rate,p.rate,1,20),restructured:!!o.loan.restructured,opened:num(o.loan.opened,1,1,10000),paid:num(o.loan.paid,0,0,1e7),interestPaid:num(o.loan.interestPaid,0,0,1e7)}}
 f.rounds=Array.isArray(o.rounds)?o.rounds.filter(x=>x&&Number.isFinite(x.bps)&&Number.isFinite(x.amount)&&Number.isFinite(x.month)).slice(0,6).map(x=>({name:String(x.name||'Investor').slice(0,40),month:num(x.month,1,1,10000),amount:num(x.amount,0,0,1e7),bps:num(x.bps,0,0,4900),preMoney:x.preMoney})):[];
 if(f.rounds.some(x=>!Number.isSafeInteger(x.preMoney)||x.preMoney<1000))return null;
 if(o.advance!==undefined&&o.advance!==null){const a=o.advance;if(!Number.isSafeInteger(a.principal)||a.principal<0||a.principal>100000||!Number.isSafeInteger(a.fee)||a.fee<0||a.fee>3000||a.principal+a.fee<=0||!Number.isSafeInteger(o.lastAdvance)||o.lastAdvance<1)return null;f.advance={principal:a.principal,fee:a.fee}}
 if(o.lastAdvance!==undefined){if(!Number.isSafeInteger(o.lastAdvance)||o.lastAdvance<0)return null;f.lastAdvance=o.lastAdvance}
 const sum=f.rounds.reduce((a,x)=>a+x.bps,0);if(sum>4900){f.rounds=[]}f.founder=10000-f.rounds.reduce((a,x)=>a+x.bps,0);f.lastRound=f.rounds.at(-1)?.month||0;
 f.records=Array.isArray(o.records)?o.records.filter(x=>x&&typeof x.title==='string'&&typeof x.detail==='string'&&Number.isFinite(x.month)).slice(0,60):[];
 return f;
}
export function totalDebt(s){return s.debt+(s.capital.loan?.balance||0)+(s.capital.advance?.principal||0)+(s.capital.advance?.fee||0)}
export function loanPayment(loan){if(!loan)return {principal:0,interest:0,total:0};const principal=Math.min(loan.balance,Math.ceil(loan.balance/loan.remaining)),interest=round(loan.balance*loan.rate/1200);return {principal,interest,total:principal+interest}}
export function advanceOffer(s){
 const outstanding=s.economy?.receivables.reduce((n,x)=>n+x.amount,0)||0,amount=Math.min(100000,Math.floor(outstanding*.70)),fee=Math.ceil(amount*.03);
 const reason=s.closed?'Company closed':s.cash>=0?'Available only during a cash crisis':s.capital.advance?'Existing invoice advance must be repaid':s.capital.lastAdvance&&s.month-s.capital.lastAdvance<6?'Wait six months between advances':amount<500?'At least RM500 in eligible advance required':s.cash+amount<0?'Eligible invoices cannot cover the current shortfall':'';
 return {outstanding,amount,fee,eligible:!reason,reason};
}
export function financeForecast(s,profit,collected=0){const p=loanPayment(s.capital.loan),bridge=Math.min(s.debt,3000),a=s.capital.advance,advanceFee=Math.min(a?.fee||0,collected),advancePrincipal=Math.min(a?.principal||0,collected-advanceFee);
 return {bridge,principal:p.principal,interest:p.interest,advanceFee,advancePrincipal,total:bridge+p.total+advanceFee+advancePrincipal,netProfit:profit-p.interest-advanceFee,remainingDebt:totalDebt(s)-bridge-p.principal-advanceFee-advancePrincipal}}

export function trackCapital(s,title,detail){s.capital.records.unshift({month:s.month,title,detail});s.capital.records=s.capital.records.slice(0,60)}
function avgHistory(s){const h=s.history.slice(-3);return {count:h.length,profit:h.length?h.reduce((a,x)=>a+x.profit,0)/h.length:0,revenue:h.length?h.reduce((a,x)=>a+x.revenue,0)/h.length:0}}
export function valuation(s){
 const h=avgHistory(s),enterprise=round(Math.max(0,h.profit*24,h.revenue*5,s.initial*.6)*(0.75+s.reputation/200)),equity=Math.max(1000,enterprise+s.cash-totalDebt(s));
 return {enterprise,equity,founderValue:round(equity*s.capital.founder/10000),avgProfit:round(h.profit),avgRevenue:round(h.revenue),months:h.count};
}
export function loanOffer(s,id){
 const p=loanPlans.find(x=>x.id===id);if(!p)return null;
 const h=avgHistory(s),payment=loanPayment({balance:p.amount,remaining:p.months,rate:p.rate});
 const reason=s.closed?'Company closed':s.cash<0?'Resolve the current cash crisis first':s.capital.loan?'Only one commercial loan at a time':s.debt>0?'Repay emergency bridge first':h.count<2?'Close at least 2 months':h.profit<payment.total*1.35?'Average operating profit must cover 1.35× first payment':s.reputation<45?'Reputation must reach 45':p.amount>h.revenue*3?'Loan exceeds 3× average monthly revenue':'';
 return {...p,payment,eligible:!reason,reason};
}
export function investorOffers(s){
 const v=valuation(s);
 return [{id:'angel',name:'Horizon Angel',target:.12,cap:75000},{id:'venture',name:'Summit Growth Fund',target:.22,cap:250000}].map(p=>{
  const amount=Math.max(1000,Math.min(p.cap,round(v.equity*p.target/(1-p.target)/1000)*1000));
  const bps=clamp(round(amount/(v.equity+amount)*10000),1,9999);
  const roundBps=s.capital.rounds.map(x=>Math.floor(x.bps*(10000-bps)/10000));const founder=10000-bps-roundBps.reduce((a,x)=>a+x,0);
  const reason=!Number.isSafeInteger(v.equity)||!Number.isSafeInteger(v.equity+amount)?'Valuation exceeds supported accounting range':s.closed?'Company closed':(s.governance?.confidence??70)<40?'Board confidence below 40; complete a successful quarterly review':v.months<2?'Close at least 2 months':s.reputation<55?'Reputation must reach 55':v.avgRevenue<10000?'Average monthly revenue must reach RM10,000':s.capital.rounds.length>=3?'Maximum 3 equity rounds':s.capital.lastRound&&s.month-s.capital.lastRound<3?'Wait 3 months between equity rounds':founder<5100?'Founder must retain at least 51%':'';
  return {...p,amount,bps,founder,roundBps,preMoney:v.equity,postMoney:v.equity+amount,eligible:!reason,reason};
 });
}
export function restructureOffer(s){
 const l=s.capital.loan;if(!l)return null;
 const before=loanPayment(l),after=loanPayment({...l,remaining:l.remaining+6,rate:l.rate+2}),eligible=!s.closed&&!l.restructured&&l.remaining+6<=30&&after.total<before.total&&(s.cash<before.total*3||avgHistory(s).profit<before.total);
 return {before,after,eligible,reason:eligible?'':l.restructured?'Already restructured':s.closed?'Company closed':after.total>=before.total?'No payment reduction':'Available only when cash or profit coverage is under pressure'};
}
export function settleCapital(s,r,news){
 const a=s.capital.advance;if(a){a.principal-=r.financing.advancePrincipal;a.fee-=r.financing.advanceFee;if(!a.principal&&!a.fee){s.capital.advance=null;trackCapital(s,'Invoice advance repaid','Collections covered principal and fee.');news(s,'Invoice advance repaid','No outstanding invoice advance.')}}
 const l=s.capital.loan;if(!l)return;
 l.balance-=r.financing.principal;l.remaining--;l.paid+=r.financing.principal;l.interestPaid+=r.financing.interest;
 if(l.balance<=0){trackCapital(s,'Loan fully repaid','Principal and interest settled. Total interest RM'+l.interestPaid+'.');news(s,'Commercial loan repaid','The outstanding commercial loan balance is now zero.');s.capital.loan=null}
}
