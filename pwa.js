let registration=null,installPrompt=null,offlineReady=false,offlineChecking=false,updateReady=false,installState='',activating=false,offlineError=false;
const notify=()=>{window.dispatchEvent(new Event('pwa-state'));document.querySelectorAll('[data-pwa-status]').forEach(x=>x.textContent=pwaStatus())};
export function pwaStatus(){
 if(offlineError)return 'Offline preparation unavailable · retry online';
 if(!('serviceWorker'in navigator))return 'Offline app support unavailable in this browser.';
 if(!navigator.onLine)return offlineReady?'Offline · game available':'Offline · app cache not confirmed';
 if(updateReady)return 'Update available · save and refresh';
 if(offlineReady)return 'Offline ready · saved on this device';
 return 'Preparing offline support…';
}
export const canInstall=()=>!!installPrompt;
export const hasUpdate=()=>!!registration?.waiting;
export const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
export function getInstallState(){return installState}
export async function installGame(){
 if(!installPrompt){installState='Use your browser menu to Install app or Add to Home screen. On iPhone or iPad, use Safari’s Share menu.';notify();return false}
 const p=installPrompt;installPrompt=null;try{await p.prompt();const c=await p.userChoice;installState=c.outcome==='accepted'?'Installation accepted.':'Installation dismissed.';notify();return c.outcome==='accepted'}catch{installState='Installation was unavailable. Try your browser menu.';notify();return false}
}
export function applyUpdate(){if(!registration?.waiting)return false;activating=true;registration.waiting.postMessage({type:'SKIP_WAITING'});return true}
async function checkReady(){
 if(offlineChecking||!navigator.serviceWorker?.controller)return;offlineChecking=true;
 try{const ch=new MessageChannel();const result=await new Promise(resolve=>{const t=setTimeout(()=>resolve({ready:false}),4000);ch.port1.onmessage=e=>{clearTimeout(t);resolve(e.data)};navigator.serviceWorker.controller.postMessage({type:'CHECK_OFFLINE'},[ch.port2])});offlineReady=!!result.ready;if(offlineReady)offlineError=false}finally{offlineChecking=false;notify()}
}
function watch(r){if(r.waiting&&navigator.serviceWorker.controller){updateReady=true;notify()}const w=r.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller){updateReady=true;notify()}else if(w.state==='activated')checkReady();else if(w.state==='redundant'&&!navigator.serviceWorker.controller){offlineError=true;notify()}})}
export function initPwa(){
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;notify()});
 window.addEventListener('appinstalled',()=>{installPrompt=null;installState='Business Adventure installed.';notify()});
 window.addEventListener('online',()=>{checkReady();registration?.update().catch(()=>{});notify()});window.addEventListener('offline',notify);
 notify();if(!('serviceWorker'in navigator))return
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(activating){location.reload();return}checkReady()});
 navigator.serviceWorker.register('/business-adventure/sw.js',{scope:'/business-adventure/'}).then(r=>{registration=r;watch(r);r.addEventListener('updatefound',()=>watch(r));navigator.serviceWorker.ready.then(checkReady);r.update().catch(()=>{});}).catch(()=>{offlineError=true;installState='Offline app could not be prepared. Try reopening when online.';notify()});
}
