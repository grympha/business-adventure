import {mountCloudStatus} from './cloud-status-controller.js';
export function mountAccountDisclosure(doc=document){
 const menu=doc.getElementById('account-menu'),toggle=doc.getElementById('account-toggle'),label=doc.getElementById('account-label'),panel=doc.getElementById('beyond-cloud-controls');
 if(!menu||!toggle||!label||!panel)return;
 const refresh=()=>{const ms=doc.documentElement.lang==='ms';label.textContent=ms?'Akaun':'Account';toggle.setAttribute('aria-label',ms?'Akaun dan tetapan':'Account and settings');menu.dataset.tone=panel.dataset.tone||'neutral';toggle.setAttribute('aria-expanded',String(menu.open))};
 const languageObserver=new MutationObserver(refresh);languageObserver.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 const toneObserver=new MutationObserver(refresh);toneObserver.observe(panel,{attributes:true,attributeFilter:['data-tone']});
 menu.addEventListener('toggle',refresh);
 doc.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target)){menu.open=false;refresh()}});
 doc.addEventListener('focusin',e=>{if(menu.open&&!menu.contains(e.target)){menu.open=false;refresh()}});
 doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;refresh();toggle.focus({preventScroll:true})}});
 refresh();
}
if(typeof document!=='undefined'){
 mountCloudStatus();
 mountAccountDisclosure();
}
