import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountAccountDisclosure} from './cloud-status.js';
import {SAVE} from './engine.js';

function el(id){return {id,innerHTML:'',textContent:'',dataset:{},attrs:{},events:{},focused:false,setAttribute(k,v){this.attrs[k]=String(v)},addEventListener(k,f){this.events[k]=f},focus(){this.focused=true}}}
test('persistent native details menu starts closed, localizes status, and closes on click-away / Escape / keyboard focus away',()=>{
 const ids=new Map(['account-menu','account-toggle','account-label','beyond-cloud-controls'].map(k=>[k,el(k)]));
 const menu=ids.get('account-menu'),toggle=ids.get('account-toggle'),label=ids.get('account-label'),panel=ids.get('beyond-cloud-controls'),root={lang:'en'},outside={};
 menu.open=false;menu.contains=x=>[menu,toggle,label,panel].includes(x);
 const doc={events:{},documentElement:root,getElementById:id=>ids.get(id),addEventListener(k,f){this.events[k]=f}};
 const observers=[];globalThis.MutationObserver=class {constructor(fn){this.fn=fn;observers.push(this)}observe(node){this.node=node}};
 mountAccountDisclosure(doc);assert.equal(label.textContent,'Account');assert.equal(toggle.attrs['aria-expanded'],'false');
 // Native details/summary toggles on pointer, Enter or Space; the toggle event updates accessibility state.
 menu.open=true;menu.events.toggle();assert.equal(toggle.attrs['aria-expanded'],'true');
 doc.events.click({target:panel});assert(menu.open);
 doc.events.click({target:outside});assert(!menu.open);assert.equal(toggle.attrs['aria-expanded'],'false');
 menu.open=true;menu.events.toggle();doc.events.keydown({key:'Escape'});assert(!menu.open);assert(toggle.focused);
 menu.open=true;menu.events.toggle();doc.events.focusin({target:outside});assert(!menu.open);
 root.lang='ms';panel.dataset.tone='success';observers.forEach(o=>o.fn());assert.equal(label.textContent,'Akaun');assert.equal(menu.dataset.tone,'success');
});
test('closed/default native summary lives in stable header with feedback and account actions; styles keep it outside normal flow',()=>{
 const html=readFileSync('index.html','utf8'),css=readFileSync('cloud-status.css','utf8'),source=readFileSync('app.js','utf8');
 assert.match(html,/<header id="header">[\s\S]*?<details class="account-menu" id="account-menu">[\s\S]*?<summary[\s\S]*?aria-expanded="false"/);
 assert(!/<details[^>]*id="account-menu"[^>]*\sopen/.test(html));
 assert(html.indexOf('id="beyond-cloud-controls"')<html.indexOf('</header>'));
 assert(html.includes('href="./feedback.html?lang=en"'));assert(html.includes('href="./cloud.html"'));assert(html.includes('data-sync-now hidden'));
 assert(css.includes('#header .account-menu:not([open]) #beyond-cloud-controls{display:none!important}'));
 assert(css.includes('position:absolute;top:calc(100% + 8px);right:0;'));
 assert(css.includes('width:min(340px,calc(100vw - 42px))'));
 assert(css.includes('grid-template-columns:minmax(0,1fr) auto'));
 assert(css.includes('min-height:44px'));
 assert(source.includes("hd=$('#header-dynamic')"));assert(!source.includes("hd=$('#header')"));assert(source.includes("if(e.target.closest('#account-menu'))return"));
});
test('production game entry point founder screen, company creation and navigation only refresh simulation controls, preserving account element and save',async()=>{
 const ids=new Map(),data=new Map();let writes=0;
 const lookup=id=>{if(!ids.has(id)){const item=el(id);item.classList={toggle(){},add(){},remove(){}};item.scrollIntoView=()=>{};ids.set(id,item)}return ids.get(id)};
 const hdr=lookup('#header'),account=lookup('#account-menu'),dynamic=lookup('#header-dynamic'),app=lookup('#app');
 hdr.innerHTML='STATIC HEADER';account.innerHTML='ACCOUNT WITH CLOUD STATUS AND ACTIONS';account.open=true;
 globalThis.document={events:{},querySelector:lookup,querySelectorAll:()=>[],getElementById:id=>lookup('#'+id),body:{classList:{toggle(){}}},addEventListener(k,f){this.events[k]=f},hidden:false};
 globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>{writes++;data.set(key,value)},removeItem:key=>data.delete(key)};
 globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};
 globalThis.window={addEventListener(){},dispatchEvent(){},matchMedia:()=>({matches:false})};Object.defineProperty(globalThis,'navigator',{value:{onLine:false},configurable:true});
 globalThis.matchMedia=()=>({matches:true});globalThis.scrollTo=()=>{};globalThis.confirm=()=>true;
 await import('./app.js');
 assert(dynamic.innerHTML.includes('START YOUR JOURNEY'));assert(app.innerHTML.includes('Found your company'));assert.equal(hdr.innerHTML,'STATIC HEADER');assert.equal(account.innerHTML,'ACCOUNT WITH CLOUD STATUS AND ACTIONS');
 function click(dataset,inMenu=false){document.events.click({target:{closest:s=>s==='#account-menu'?(inMenu?account:null):s==='button'?{disabled:false,dataset}:null}})}
 click({act:'found'});const before=JSON.parse(data.get(SAVE));assert.equal(before.month,1);assert(dynamic.innerHTML.includes('mobile-company-status'));assert(dynamic.innerHTML.includes('desktop-timebox'));assert.equal(account.innerHTML,'ACCOUNT WITH CLOUD STATUS AND ACTIONS');
 click({tab:'finance'});assert(app.innerHTML.includes('Financials'));assert.equal(hdr.innerHTML,'STATIC HEADER');assert.equal(account.innerHTML,'ACCOUNT WITH CLOUD STATUS AND ACTIONS');assert(account.open);
 const n=writes;click({},true);assert.equal(writes,n,'account sync is not a game action and cannot manufacture save churn');assert.deepEqual(JSON.parse(data.get(SAVE)),before);
 click({tab:'settings'});assert(app.innerHTML.includes('Data &amp; install')||app.innerHTML.includes('Data & install'));assert.equal(account.innerHTML,'ACCOUNT WITH CLOUD STATUS AND ACTIONS');
});
