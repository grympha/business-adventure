import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compactPanel} from './mobile-ui.js';
import {governanceView} from './governance-view.js';
import {branchesView} from './branches-view.js';
import {createCompany,forecast,SAVE,endMonth,events,resolveEvent,openBranch,hire} from './engine.js';

const btnAttrs=html=>[...html.matchAll(/<(?:button|select)\b[^>]*\b(data-[\w-]+="[^"]+")/g)].map(m=>m[1]).sort();
const details=html=>[...html.matchAll(/<details\b[^>]*data-compact-panel="([^"]+)"([^>]*)>/g)].map(([,id,attrs])=>({id,open:/\bopen\b/.test(attrs)}));
test('native details have bounded summaries, safe text, default and remembered state, with desktop unchanged',()=>{
 const input={id:'test',title:'<B>',summary:'status & count',heading:'<h2>Desktop</h2>',content:'<button data-action="a">Action</button>',mobile:true};
 const closed=compactPanel(input);assert(closed.includes('<summary class="compact-summary"><h2>'));assert(closed.includes('&lt;B&gt;'));assert(closed.includes('status &amp; count'));assert.deepEqual(details(closed),[{id:'test',open:false}]);
 assert(details(compactPanel({...input,defaultOpen:true}))[0].open);assert(!details(compactPanel({...input,defaultOpen:true,openPanels:new Map([['test',false]])}))[0].open);assert(details(compactPanel({...input,openPanels:new Map([['test',true]])}))[0].open);
 assert.equal(compactPanel({...input,mobile:false}),'<section class="panel"><h2>Desktop</h2><button data-action="a">Action</button></section>');
});
test('all Boardroom management, strategy and review controls survive mobile disclosure grouping, including active crisis',()=>{
 const s=createCompany({name:'Synthetic audit',industry:'dooh',seed:12,capital:100000});s.governance.crisis={name:'Synthetic crisis',remaining:2,acquisition:-5,cost:12,quality:-2};
 hire(s,'finance');for(const em of s.employees){em.tenure=2}const r=forecast(s),desktop=governanceView(s,r),mobile=governanceView(s,r,{}, {mobile:true,openPanels:new Map()});
 assert.deepEqual(btnAttrs(desktop),btnAttrs(mobile));assert(btnAttrs(mobile).some(x=>x.includes('data-exec-appoint')));assert(btnAttrs(mobile).some(x=>x.includes('data-board-strategy')));
 assert.equal(details(mobile).length,5);assert.deepEqual(details(mobile).filter(x=>x.open),[{id:'board-crisis',open:true}]);
 assert(mobile.includes('Synthetic crisis'));assert(mobile.includes('Active · 2 month(s) remaining'));assert(mobile.includes('Confidence 70/100'));assert(!desktop.includes('data-compact-panel'));
});
test('all region locations and active branch controls survive mobile expansion groups',()=>{
 const s=createCompany({name:'Synthetic branch audit',industry:'franchise',capital:100000,seed:12});for(let i=0;i<2;i++){if(s.pending)resolveEvent(s,events.find(e=>e.id===s.pending.id).choices.length-1);endMonth(s)}s.cash=1000000;s.stage=4;s.reputation=95;
 assert(openBranch(s,'penang','growth'));assert(openBranch(s,'singapore','local'));assert(openBranch(s,'tokyo','director'));
 const r=forecast(s),desktop=branchesView(s,r),mobile=branchesView(s,r,{}, {mobile:true,openPanels:new Map([['expansion-market-domestic',true]])});
 assert.deepEqual(btnAttrs(desktop),btnAttrs(mobile));assert.equal(details(mobile).length,7);assert.deepEqual(details(mobile).filter(x=>x.open),[{id:'expansion-market-domestic',open:true}]);
 for(const place of ['Penang','Johor Bahru','Singapore','Jakarta','Tokyo','London'])assert(mobile.includes(place));
 for(const action of ['data-branch-adjust','data-branch-hire','data-branch-reduce','data-branch-manager-select','data-branch-replace','data-branch-close','data-branch-open'])assert(mobile.includes(action));
 assert(!desktop.includes('data-compact-panel'));
});
function element(){return {dataset:{},style:{},attrs:{},events:{},classList:{toggle(){},add(){},remove(){}},addEventListener(k,f){this.events[k]=f},getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true},scrollIntoView(){}}}
test('actual app entry point uses collapsed groups on mobile, preserves user expansion after strategy and navigation, renders fully on desktop',async()=>{
 const ids=new Map(),data=new Map([[SAVE,JSON.stringify(createCompany({name:'Synthetic UI',industry:'franchise',seed:4,capital:100000}))]]),look=id=>{if(!ids.has(id))ids.set(id,element());return ids.get(id)};
 const app=look('#app'),account=look('#account-menu'),header=look('#header');header.innerHTML='stable header';account.innerHTML='stable cloud controls';
 let html='',panels=[];
 Object.defineProperty(app,'innerHTML',{get(){return html},set(next){html=next;panels=details(next).map(d=>({...element(),dataset:{compactPanel:d.id},open:d.open,matches:q=>q==='details[data-compact-panel]'}))}});
 app.querySelectorAll=q=>q==='details[data-compact-panel]'?panels:[];
 const doc={events:{},documentElement:{lang:'en'},querySelector:look,querySelectorAll:q=>app.querySelectorAll(q),getElementById:id=>look('#'+id),body:{classList:{toggle(){}}},addEventListener(k,f){this.events[k]=f},hidden:false};
 globalThis.document=doc;globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};
 globalThis.window={addEventListener(){},dispatchEvent(){},matchMedia:()=>({matches:false})};Object.defineProperty(globalThis,'navigator',{value:{onLine:false},configurable:true});
 let resize;const viewport={matches:true,addEventListener(k,fn){if(k==='change')resize=fn}};globalThis.matchMedia=()=>viewport;globalThis.scrollTo=()=>{};globalThis.confirm=()=>true;
 await import('./app.js');const click=dataset=>doc.events.click({target:{closest:s=>s==='#account-menu'?null:s==='button'?{disabled:false,dataset}:null}});
 click({tab:'board'});assert.equal(panels.length,7);assert(panels.every(p=>!p.open));
 const strategy=panels.find(p=>p.dataset.compactPanel==='board-strategy');strategy.open=true;app.events.toggle({target:strategy});
 click({boardStrategy:'customers'});assert(panels.find(p=>p.dataset.compactPanel==='board-strategy').open);assert.equal(JSON.parse(data.get(SAVE)).governance.plan.strategy,'customers');
 click({tab:'expansion'});assert.equal(panels.length,7);assert(panels.every(p=>!p.open));
 const regional=panels.find(p=>p.dataset.compactPanel==='expansion-market-regional');regional.open=true;app.events.toggle({target:regional});
 app.events.change({target:{dataset:{branchManagerSelect:'singapore'},value:'growth',hasAttribute:()=>false}});assert(panels.find(p=>p.dataset.compactPanel==='expansion-market-regional').open);assert(html.includes('value="growth" selected'));
 viewport.matches=false;resize();assert.equal(panels.length,0);assert(html.includes('Explore and manage markets'));
 viewport.matches=true;resize();assert(panels.find(p=>p.dataset.compactPanel==='expansion-market-regional').open);
 click({tab:'board'});assert(panels.find(p=>p.dataset.compactPanel==='board-strategy').open);assert.equal(header.innerHTML,'stable header');assert.equal(account.innerHTML,'stable cloud controls');
 assert.equal(JSON.parse(data.get(SAVE)).month,1,'responsive layout does not advance gameplay');
});
test('privacy, accurate download wording and utility touch targets',()=>{
 const settings=readFileSync('settings-view.js','utf8'),readme=readFileSync('README.md','utf8'),app=readFileSync('app.js','utf8'),cloud=readFileSync('cloud-ui.js','utf8');
 assert(settings.includes('Guest company progress stays'));assert(settings.includes('account’s gameplay can sync to Firebase'));assert(settings.includes('backup tool does not upload'));assert(!settings.includes('Game data is stored in this browser only'));
 assert(readme.includes('Optional Google account play'));assert(app.includes('Backup download requested. Check your browser’s Downloads'));assert(cloud.includes('Backup download requested. Check your browser’s Downloads'));
 assert(readFileSync('style.css','utf8').includes('.repair-link{display:inline-flex;align-items:center;min-height:44px'));
 assert(readFileSync('cloud-page.css','utf8').includes('.cloud-help summary,.cloud-manage summary{min-height:44px'));
 assert(readFileSync('feedback.css','utf8').includes('.fb-back,.fb-privacy a{display:inline-flex;align-items:center;min-height:44px'));
});
