import {autoMonthMs} from './auto-simulation.js';
// Presentation-only mobile command center. All simulation and financial state remain in engine.mjs.
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'RM '+Math.round(n||0).toLocaleString('en-MY');
export const SECTIONS=[
 ['journey','★','CEO journey','Journey'],
 ['hq','▦','Headquarters','HQ'],
 ['sector','▧','Industry operations','Ops'],
 ['finance','◉','Financials','Finance'],
 ['capital','▰','Capital & investment','Capital'],
 ['product','⚡','Product studio','Products'],
 ['sales','↗','Sales pipeline','Sales'],
 ['market','◈','Market intelligence','Market'],
 ['board','▤','Boardroom','Board'],
 ['hr','♟','People & HR','People'],
 ['expansion','⌖','Business expansion','Expansion'],
 ['acquisitions','◇','Mergers & acquisitions','M&A'],
 ['growth','◇','Growth roadmap','Growth'],
 ['settings','⚙','Data & install','Data']
];
export const entries=sector=>SECTIONS.filter(x=>x[0]!=='sector'||sector).map(x=>x[0]==='sector'?[x[0],sector,x[2],x[3]]:x);
export const sectionName=(id,sector)=>entries(sector).find(x=>x[0]===id)?.[2]||'Headquarters';
export function timeControls({running,speed,advance,mobile=false,month,remaining=0,progress=0}){
 const seconds=autoMonthMs(speed)/1000,wait=Number.isFinite(remaining)?Math.max(0,Math.ceil(remaining)):seconds,fill=Math.max(0,Math.min(100,Number(progress)||0));
 return '<div class="timebox '+(mobile?'mobile-timebox':'desktop-timebox')+'" aria-label="Month simulation controls">'+(!mobile?'<span class="month-chip">MONTH '+month+'</span>':'')+'<button type="button" data-act="play" class="auto-toggle '+(running?'running':'')+'" aria-label="'+(running?'Pause auto-simulation':'Start auto-simulation')+'" title="'+(running?'Pause before the next month closes':'Optional: automatically close months at the selected pace; pauses for decisions')+'" '+(!advance&&!running?'disabled':'')+'><span>'+(running?'Ⅱ Pause auto':'▶ Auto-simulate')+'</span>'+(running?'<small>Next in <b data-auto-remaining>'+wait+'</b>s</small><span class="auto-track" aria-hidden="true"><span data-auto-progress style="width:'+fill+'%"></span></span>':'')+'</button><button type="button" data-act="speed" class="speed-control auto-pace" aria-label="Change auto-simulation pace, currently '+seconds+' seconds per month" title="Toggle between 8 or 4 seconds per automatic month"><span>'+seconds+'s/mo</span><small>Pace</small></button><button type="button" class="primary manual-close" data-act="tick" title="Process the current business month immediately" '+(!advance?'disabled':'')+'>Close month</button></div>'
}
export function mobileStatus({month,cash,profit,running,speed,blocked}){
 return '<div class="mobile-company-status" aria-label="Company summary"><span><small>Month '+month+'</small><b>'+(blocked?(typeof blocked==='string'?esc(blocked):'Decision pending'):running?'Auto-simulating':'Manual')+'</b></span><span><small>Cash</small><b class="'+(cash<0?'negative':'gold')+'">'+money(cash)+'</b></span><span><small>Last profit</small><b class="'+(profit===null?'':profit<0?'negative':'positive')+'">'+(profit===null?'—':money(profit))+'</b></span></div>'
}
const groupOrder=[
 ['Manage',['hq','sector','finance','hr','journey']],
 ['Grow',['sales','product','market','expansion','acquisitions','growth']],
 ['Govern',['capital','board','settings']]
];
const navButton=(e,tab,short=false)=>'<button data-tab="'+e[0]+'" class="'+(tab===e[0]?'current':'')+'" aria-current="'+(tab===e[0]?'page':'false')+'" aria-pressed="'+(tab===e[0])+'"><span aria-hidden="true">'+esc(e[1])+'</span><span>'+esc(e[short?3:2])+'</span></button>';
export function navigation({tab,sector,menu=false}){
 const all=entries(sector),quick=['hq','finance','hr',sector?'sector':'journey'],showMore=!quick.includes(tab);
 const desktop='<nav class="nav desktop-nav" aria-label="Business sections">'+all.map(e=>navButton(e,tab)).join('')+'</nav>';
 const bottom='<nav class="mobile-bottom-nav" aria-label="Quick business sections">'+quick.map(id=>navButton(all.find(e=>e[0]===id),tab,true)).join('')+'<button data-act="menu" class="'+(showMore||menu?'current':'')+'" aria-expanded="'+menu+'" aria-controls="business-section-menu" aria-label="More sections"><span aria-hidden="true">☷</span><span>More</span></button></nav>';
 const sheet=menu?'<button class="mobile-menu-backdrop" data-act="menu-close" aria-label="Close section menu"></button><section class="mobile-section-sheet" id="business-section-menu" role="region" aria-label="All business sections"><div class="row"><div><div class="eyebrow">COMMAND CENTER</div><h2>Business sections</h2></div><button data-act="menu-close" aria-label="Close section menu">✕</button></div><p class="helper">Current: '+esc(sectionName(tab,sector))+'</p>'+groupOrder.map(([name,ids])=>'<h3>'+name+'</h3><div class="section-menu-grid">'+ids.map(id=>all.find(e=>e[0]===id)).filter(Boolean).map(e=>navButton(e,tab)).join('')+'</div>').join('')+'</section>':'<div id="business-section-menu" hidden></div>';
 return desktop+bottom+sheet
}
export function planInput({key,label,value,min,max,step,sliderStep=step,disabled=false}){
 const lower=disabled||value<=min,upper=disabled||value>=max;
 const title=esc(label),id=esc(key),stepText=money(step);
 return '<div class="budget-input-row"><button data-plan-adjust="'+id+':-1" class="budget-step" type="button" aria-label="Decrease '+title+' by '+stepText+'" '+(lower?'disabled':'')+'>−</button><input type="range" id="plan-'+id+'" data-plan="'+id+'" min="'+min+'" max="'+max+'" step="'+sliderStep+'" value="'+value+'" '+(disabled?'disabled':'')+' aria-label="'+title+'"><button data-plan-adjust="'+id+':1" class="budget-step" type="button" aria-label="Increase '+title+' by '+stepText+'" '+(upper?'disabled':'')+'>+</button></div><div class="budget-range-note"><span>'+money(min)+'</span><span>Tap +/−: '+stepText+'</span><span>'+money(max)+'</span></div>'
}

// Responsive disclosure wrapper. Open/closed state is presentation-only and never part of the company save.
// On desktop the original section heading and controls are rendered without disclosure.
export function compactPanel({id,title,summary='',heading='',content='',mobile=false,openPanels,defaultOpen=false,className='panel'}){
 const label=heading||'<h2>'+esc(title)+'</h2>';
 if(!mobile)return '<section class="'+className+'">'+label+content+'</section>';
 const opened=openPanels?.has(id)?openPanels.get(id):defaultOpen;
 return '<details class="'+className+' compact-panel" data-compact-panel="'+esc(id)+'"'+(opened?' open':'')+'><summary class="compact-summary"><h2><span class="compact-title">'+esc(title)+'</span>'+(summary?'<small class="compact-description">'+esc(summary)+'</small>':'')+'</h2></summary><div class="compact-content">'+content+'</div></details>';
}
