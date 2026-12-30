// Interactive, code-native architectural scenes. Only actual staff and forecast state drive the visual indicators.
import {depts,offices} from './engine.js';
import {riskReason,riskText} from './hr.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>'RM '+Math.round(n).toLocaleString('en-MY'),nn=n=>Math.round(n).toLocaleString('en-MY');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const roomThemes={sales:{short:'SALES',station:'Campaign studio',glyph:'<path d="M-9 5 L-4 0 0 2 8 -6 M4 -6 H8 V-2" fill="none" stroke="#c3e8d0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'},ops:{short:'OPS',station:'Operations control',glyph:'<path d="M-8 -5 H8 M-8 0 H3 M-8 5 H6" stroke="#f1c17c" stroke-width="1.5"/><circle cx="8" cy="5" r="1.5" fill="#7fd4a8"/>'},product:{short:'R&D',station:'Prototype lab',glyph:'<path d="M-2 -6 L-7 0 -2 6 M3 -6 L8 0 3 6" fill="none" stroke="#d4bdff" stroke-width="1.5"/>'},support:{short:'CARE',station:'Customer care desk',glyph:'<path d="M-9 1 Q-9 -7 0 -7 Q9 -7 9 1 V4 H5 V-1 H9 M-9 1 V4 H-5 V-1 H-9 M5 4 Q4 7 -1 7" fill="none" stroke="#9ddbe8" stroke-width="1.5"/>'},finance:{short:'FIN',station:'Finance office',glyph:'<path d="M-8 5 V0 M-3 5 V-5 M2 5 V-2 M7 5 V-7" stroke="#e8d093" stroke-width="2.8"/>'},people:{short:'HR',station:'People hub',glyph:'<circle cx="-4" cy="-3" r="3" fill="#efb9cc"/><circle cx="5" cy="-3" r="3" fill="#efb9cc"/><path d="M-9 6 Q-9 0 -4 0 Q1 0 1 6 M0 6 Q0 0 5 0 Q10 0 10 6" fill="#efb9cc"/>'}};
const palette=['#d9a887','#b97956','#e7c5a0','#95644d','#c38b6c','#e6b69c'];
const shirts=['#375b77','#557f76','#74668e','#b18a57','#527b8a','#9e6673'];
const coord=(u,v,z=0)=>[120+(u-v)*1.04,39+(u+v)*.51-z];
const pts=(points)=>points.map(p=>coord(...p).map(n=>n.toFixed(1)).join(',')).join(' ');
const poly=(points,fill,stroke='#0c151f',extra='')=>'<polygon points="'+pts(points)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".75" '+extra+'/>';
const line=(a,b,stroke='#81959d',width=.7)=>{const [x,y]=coord(...a),[x2,y2]=coord(...b);return '<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'L'+x2.toFixed(1)+' '+y2.toFixed(1)+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'};
export function employeeStatus(e,load){
 const reason=e.risk?.reason||riskReason(e,load);
 if(e.risk)return {kind:'critical',label:'Retention warning',detail:riskText[reason]||'Active retention warning'};
 if(reason)return {kind:'watch',label:'Retention concern',detail:riskText[reason]||'Review morale and workload'};
 if(e.performance<55)return {kind:'watch',label:'Performance review',detail:'Performance '+e.performance+'/100'};
 if(e.morale<65)return {kind:'watch',label:'Low morale',detail:'Morale '+e.morale+'/100'};
 return {kind:'stable',label:'Ready',detail:'Morale '+e.morale+'/100'};
}
export function departmentState(s,r,d){
 const team=s.employees.filter(e=>e.department===d.id),load=r.workload[d.id]??0,alerts=team.filter(e=>e.risk).length,concerns=team.filter(e=>employeeStatus(e,load).kind!=='stable').length,ops=d.id==='ops',b=r.hqBottleneck;
 let label='Ready',tone='stable',detail='Within the projected workload range.';
 if(ops&&b?.kind==='no-ops'){label='No delivery capacity';tone='critical';detail=b.detail}
 else if(!team.length){label='Vacant';tone='vacant';detail='No employees in this department.'}
 else if(ops&&b?.kind!=='covered'){label=b.label;tone=alerts||b.kind==='no-ops'?'critical':'watch';detail=b.detail}
 else if(load>110){label='Overload';tone='critical';detail='Projected workload exceeds 110%. Review capacity and staffing.'}
 else if(alerts){label='Retention warning';tone='critical';detail=alerts+' employee'+(alerts===1?' has':'s have')+' an active warning.'}
 else if(concerns){label='Needs attention';tone='watch';detail='Review morale, pay or workload.'}
 else if(load>85){label='Busy';tone='watch';detail='Projected workload is above 85%.'}
 if(alerts&&tone==='watch')tone='critical';
 return {d,team,load,alerts,concerns,label,tone,detail,payroll:team.reduce((n,e)=>n+e.salary,0),avgMorale:team.length?Math.round(team.reduce((n,e)=>n+e.morale,0)/team.length):null};
}
function desk(u,v,e,accent,theme,tier,load,i){
 const z=11,tierTop=['#52616a','#738087','#826f5b','#87999e'][tier],front=['#35434e','#40515b','#564b3e','#435964'][tier];
 const top=[[u,v,z],[u+24,v,z],[u+24,v+18,z],[u,v+18,z]];
 const [cx,cy]=coord(u+12,v+7,z+7),[px,py]=coord(u+12,v+22,4),[sx,sy]=coord(u+12,v+22,0);
 const status=e?employeeStatus(e,load):null,mark=status?.kind==='critical'?'#ff918c':status?.kind==='watch'?'#f1c06c':'#85d8b0';
 return '<g class="office-station '+(e?'occupied':'unoccupied')+'" data-occupied="'+!!e+'">'+poly([[u,v+18,0],[u+24,v+18,0],[u+24,v+18,z],[u,v+18,z]],front)+poly([[u+24,v,0],[u+24,v+18,0],[u+24,v+18,z],[u+24,v,z]],'#24323b')+poly(top,tierTop)+
 '<g transform="translate('+cx.toFixed(1)+' '+cy.toFixed(1)+')"><path d="M-11 5 L10 2 10 -9 -11 -6Z" fill="#121c25" stroke="'+(e?accent:'#63717b')+'" stroke-width="1.2"/><path d="M-8 1 L7 -1 7 -6 -8 -4Z" class="office-screen" fill="'+(e?accent:'#46505b')+'" opacity="'+(e ? .85 : .45)+'"/><path d="M-1 5v3 M-6 8h12" stroke="#99aab0" stroke-width="1.4"/></g>'+
 '<ellipse cx="'+sx.toFixed(1)+'" cy="'+sy.toFixed(1)+'" rx="9" ry="4" fill="#101820" opacity=".55"/>'+
 '<g transform="translate('+px.toFixed(1)+' '+py.toFixed(1)+')">'+(e?'<g class="office-person" style="--delay:'+i*.18+'s"><rect x="-6" y="-6" width="12" height="12" rx="4" fill="#17232d"/><path d="M-8 4V0Q-6 -7 0 -7Q6 -7 8 0V4Z" fill="'+shirts[e.id%shirts.length]+'" stroke="#0c151e" stroke-width=".9"/><circle cy="-10" r="5.1" fill="'+palette[e.id%palette.length]+'" stroke="#19212a" stroke-width=".8"/><path d="M-5 -11 Q-5 -17 0 -16 Q5 -16 5 -11L2 -12 -1 -12 -4 -10Z" fill="'+(e.id%3===0?'#72513f':'#2c3038')+'"/><circle cx="6.6" cy="-15" r="3" fill="'+mark+'" stroke="#111b25" stroke-width="1"/></g>':'<rect x="-6" y="-6" width="12" height="12" rx="4" fill="#202a32" stroke="#7a8a93"/><path d="M-3 0H3" stroke="#929ca3" stroke-width="1.2"/>')+'</g></g>';
}
export function roomArtwork(state,tier,running=false){
 const {d,team,load}=state,t=roomThemes[d.id],accent=d.color,wall=['#34454f','#3b4e59','#48535c','#53616c'][tier],glass=['#253844','#263d49','#304955','#365461'][tier];
 // Isometric floor, glass wall panels and four illustrative stations; never imply four total seats.
 let tiles='';for(let i=20;i<100;i+=20){tiles+=line([i,0,0],[i,100,0],'#465966',.55)+line([0,i,0],[100,i,0],'#465966',.55)}
 let windows='';for(let i=5;i<95;i+=23)windows+=poly([[i,0,5],[i+18,0,5],[i+18,0,25],[i,0,25]],glass,'#728a93');
 const stations=[[21,18],[60,18],[21,58],[60,58]].map(([u,v],i)=>desk(u,v,team[i],accent,t,tier,load,i)).join('');
 return '<svg class="office-scene'+(running&&team.length?' scene-active':'')+'" viewBox="0 0 240 151" aria-hidden="true" focusable="false"><path d="M8 91L119 145 232 91 120 37Z" fill="#060d14" opacity=".45"/>'+poly([[0,0,-5],[100,0,-5],[100,100,-5],[0,100,-5]],'#111f2b')+poly([[0,100,-5],[100,100,-5],[100,100,0],[0,100,0]],'#253643')+poly([[100,0,-5],[100,100,-5],[100,100,0],[100,0,0]],'#1a2936')+poly([[0,0,0],[100,0,0],[100,100,0],[0,100,0]],'#34434c','#6a7b82')+tiles+
 poly([[0,0,0],[0,100,0],[0,100,29],[0,0,29]],wall,'#73818a')+poly([[0,0,0],[100,0,0],[100,0,29],[0,0,29]],'#344650','#73818a')+windows+
 line([0,0,30],[0,100,30],accent,1.6)+line([0,0,30],[100,0,30],accent,1.6)+
 '<g transform="translate(78 43) skewY(-25)"><rect x="-17" y="-11" width="34" height="22" rx="2" fill="#15232d" stroke="'+accent+'" stroke-width="1.2"/>'+t.glyph+'</g>'+
 '<g transform="translate(196 72)"><path d="M-6 -2h12L4 8h-8Z" fill="#9c8c70" stroke="#253139"/><path d="M0 0v-15M0 -8q-8 1 -8 -7M0 -11q7 -1 6 -8" stroke="#7cb5a0" stroke-width="2" fill="none"/></g>'+stations+
 '<path d="M113 140L120 144 127 140" fill="none" stroke="'+accent+'" stroke-width="1.5"/></svg>';
}
function chip(e,load,selected,closed){
 const st=employeeStatus(e,load);
 return '<button class="staff-token office-person-chip '+(e.id===selected?'staff-selected':'')+'" data-employee="'+e.id+'" '+(closed?'':'draggable="true"')+' aria-pressed="'+(e.id===selected)+'" aria-label="Manage '+esc(e.name)+' · '+st.label+'"><span class="office-initial '+st.kind+'" aria-hidden="true">'+esc(e.name[0])+'</span><span class="office-person-name">'+esc(e.name)+'</span><span class="office-indicator '+st.kind+'" aria-hidden="true"></span></button>';
}
function loadMeter(x){
 if(!x.team.length)return '<span class="office-no-load">No staff assigned</span>';
 return '<div class="office-load"><div><span>Workload</span><strong>'+nn(x.load)+'%</strong></div><div class="office-load-track" role="meter" aria-label="Projected department workload" aria-valuemin="0" aria-valuemax="200" aria-valuenow="'+clamp(x.load,0,200)+'"><span class="'+(x.load>110?'critical':x.load>85?'watch':'stable')+'" style="width:'+clamp(x.load/2,0,100)+'%"></span><i aria-hidden="true"></i></div></div>';
}
const badge=x=>'<span class="office-state '+x.tone+'"><i aria-hidden="true"></i>'+esc(x.label)+'</span>';
export function officeFloor(s,r,{room='sales',selected=null,running=false}={}){
 const states=depts.map(d=>departmentState(s,r,d)),active=states.filter(x=>x.team.length).length,alerts=states.reduce((n,x)=>n+x.alerts,0),overload=states.filter(x=>x.team.length&&x.load>110).length,office=offices[s.office],next=offices[s.office+1];
 const priority=states.find(x=>x.d.id==='ops'&&r.hqBottleneck?.kind==='no-ops')||states.find(x=>x.alerts>0)||states.find(x=>x.tone==='critical')||states.find(x=>x.d.id==='ops'&&r.hqBottleneck?.kind!=='covered')||states.find(x=>x.tone==='watch');
 const capacity=s.employees.length/office.seats*100;
 const rooms=states.map(x=>{const {d,team}=x;return '<section class="room office-room '+(d.id===room?'active-room':'')+'" data-room="'+d.id+'" style="--accent:'+d.color+'"><button class="room-head office-room-head" data-room-select="'+d.id+'" aria-pressed="'+(d.id===room)+'" aria-controls="department-panel"><span>'+esc(d.name)+'</span><small>'+team.length+' staff</small></button><button class="office-scene-button" data-room-select="'+d.id+'" aria-label="Open '+esc(d.name)+' department" aria-controls="department-panel" aria-pressed="'+(d.id===room)+'">'+roomArtwork(x,s.office,running)+'</button><div class="office-room-status">'+badge(x)+'</div>'+loadMeter(x)+'<div class="employee-list office-people">'+(team.length?team.slice(0,4).map(e=>chip(e,x.load,selected,s.closed)).join(''):'<button class="office-vacant-button" data-recruit="'+d.id+'" '+(s.closed?'disabled':'')+'>+ Recruit</button>')+(team.length>4?'<button class="office-more" data-room-select="'+d.id+'" aria-label="View all '+team.length+' '+esc(d.name)+' employees">+'+(team.length-4)+' more</button>':'')+'</div>'+(x.alerts?'<span class="office-risk-count">'+x.alerts+' retention warning'+(x.alerts===1?'':'s')+'</span>':'')+'</section>'}).join('');
 const b=r.hqBottleneck;
 return '<section class="panel hq office-hq" id="guide-office"><div class="office-top"><div><div class="eyebrow">INTERACTIVE OFFICE · TIER '+(s.office+1)+' / '+offices.length+'</div><h2>'+office.name+'</h2><p class="helper">Your HQ floor plan · Month '+s.month+' forecast</p></div><div class="office-mode"><span class="office-mode-dot '+(running?'animating':'')+'"></span>'+ (s.closed?'Company closed':running?'Auto-simulating':'Planning mode')+'</div></div><div class="office-summary"><div><small>HQ seats</small><strong>'+s.employees.length+' / '+office.seats+'</strong></div><div><small>Staffed rooms</small><strong>'+active+' / 6</strong></div><div><small>Overloaded</small><strong class="'+(overload?'negative':'positive')+'">'+overload+'</strong></div><div><small>Retention alerts</small><strong class="'+(alerts?'negative':'positive')+'">'+alerts+'</strong></div></div>'+
 (priority?'<div class="office-priority '+priority.tone+'"><div><small>CEO ATTENTION</small><strong>'+esc(priority.d.name)+' · '+esc(priority.label)+'</strong></div><button data-room-select="'+priority.d.id+'">Review →</button></div>':'<div class="office-priority stable"><div><small>CEO ATTENTION</small><strong>No active capacity or people warnings in staffed rooms</strong></div></div>')+
 '<div class="office-map-title"><span>HQ FLOOR PLAN</span><small>Select room or employee</small></div><div class="floor office-floor">'+rooms+'</div><p class="helper office-legend">Illustrated desks show up to four real employees per room; select a room to see everyone. Drag an employee chip between rooms on desktop, or use Transfer in the employee panel. Workload and retention concern estimates reflect the current forecast.</p>'+
 (b.kind!=='covered'?'<div class="capacity-alert"><strong>'+esc(b.label)+'</strong><p>'+esc(b.detail)+'</p><span>HQ demand '+nn(r.hqPotential)+' · staff capacity '+nn(b.staff)+(b.asset===null?'':' · asset capacity '+nn(b.asset))+'</span><div class="actions">'+(['assets','both'].includes(b.kind)&&s.sector?'<button data-tab="sector">Review operating assets</button>':'')+(['no-ops','staff','both'].includes(b.kind)?'<button data-recruit="ops">Review Operations candidates</button>':'')+'</div></div>':'')+
 '<div class="office-upgrade"><div><small>HQ CAPACITY</small><strong>'+s.employees.length+'/'+office.seats+' seats</strong><div class="bar cap-bar"><span style="width:'+clamp(capacity,0,100)+'%"></span></div></div>'+(next?'<button data-act="office" '+(s.cash<next.cost||s.closed?'disabled':'')+'>Expand to '+next.name+' · '+fmt(next.cost)+'</button>':'<span class="badge">Maximum office tier</span>')+'</div>'+(next&&s.cash<next.cost?'<p class="helper">Expansion needs '+fmt(next.cost)+'.</p>':'')+'</section>';
}
export function staffRosterButton(e,{selected,load,closed}){
 const st=employeeStatus(e,load);
 return '<button class="staff-card office-roster '+(selected===e.id?'selected':'')+'" data-employee="'+e.id+'" '+(closed?'':'draggable="true"')+' aria-pressed="'+(selected===e.id)+'"><span class="avatar office-initial '+st.kind+'">'+esc(e.name[0])+'</span><span class="worker"><strong>'+esc(e.name)+'</strong><small>Skill '+e.skill+' · Morale '+e.morale+'%</small><small>'+esc(st.label)+'</small></span><span class="office-chevron" aria-hidden="true">›</span></button>';
}
export function departmentSummary(s,r,d,selected){
 const x=departmentState(s,r,d),quick={sales:['sales','Sales pipeline'],ops:s.sector?['sector','Industry operations']:['hr','People & HR'],product:['product','Product studio'],support:['finance','Service budget'],finance:['finance','Working capital'],people:['hr','People & HR']}[d.id];
 return '<div class="department-overview office-dept-overview" style="--accent:'+d.color+'"><div class="circle" aria-hidden="true">'+d.icon+'</div><div><div class="eyebrow">SELECTED DEPARTMENT</div><h2>'+esc(d.name)+'</h2></div></div><div class="office-dept-status">'+badge(x)+'<p>'+esc(x.detail)+'</p></div><div class="stats3 office-dept-stats"><div class="mini"><strong>'+x.team.length+'</strong>Employees</div><div class="mini"><strong>'+(x.team.length?nn(x.load)+'%':'—')+'</strong>Forecast load</div><div class="mini"><strong>'+fmt(x.payroll)+'</strong>Base payroll</div><div class="mini"><strong>'+(x.avgMorale===null?'—':x.avgMorale+'%')+'</strong>Team morale</div><div class="mini"><strong>'+x.alerts+'</strong>Active alerts</div><div class="mini"><strong>'+x.concerns+'</strong>Needs review</div></div><div class="actions"><button class="primary" data-recruit="'+d.id+'" '+(s.closed?'disabled':'')+'>Recruit candidates</button><button data-tab="'+quick[0]+'">'+quick[1]+' →</button></div><h3 class="office-roster-title">Department roster <span>'+x.team.length+'</span></h3><div class="team-table office-roster-list">'+(x.team.length?x.team.map(e=>staffRosterButton(e,{selected,load:x.load,closed:s.closed})).join(''):'<p class="helper">Recruit a candidate or transfer an employee to activate this team.</p>')+'</div>';
}
