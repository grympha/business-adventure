import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
import {cloudStatusModel} from './cloud-status-model.js';
import {feedbackPayload,submitFeedback} from './feedback-model.js';
import {GAME} from './game-config.js';
import {createCompany,SAVE,normalize} from './engine.js';
import {makeBackup,readBackup} from './backup.js';
import {frame,unframe,validMeta,sha} from './cloud-wire.js';

test('guest save slot and Google login are distinguished',()=>{
 const guest=cloudStatusModel({known:true,authUid:'signed-in-user'});
 assert.equal(guest.mode[0],'GUEST PLAY');assert(guest.detail[0].includes('Guest progress stays'));assert.equal(guest.canSync,false);
 const anon=cloudStatusModel({known:true});assert.equal(anon.mode[0],'GUEST PLAY');assert.equal(anon.canSync,false);
 const pending=cloudStatusModel({profile:'userA',authUid:'userA',known:true,dirty:true});assert.equal(pending.tone,'pending');assert.equal(pending.canSync,true);
 const mismatch=cloudStatusModel({profile:'userA',authUid:'userB',known:true});assert.equal(mismatch.tone,'warning');assert.equal(mismatch.canSync,false);
 const disconnected=cloudStatusModel({profile:'userA',known:false,message:'Cloud sync unavailable · local progress retained'});assert(disconnected.detail[0].includes('Google unavailable'));
 const offline=cloudStatusModel({profile:'userA',authUid:'userA',known:true,online:false});assert(offline.detail[0].includes('Offline'));assert.equal(offline.canSync,false);
 const synced=cloudStatusModel({profile:'userA',authUid:'userA',known:true,message:'Cloud saved · 10:23',dirty:false});assert.equal(synced.tone,'success');assert(synced.detail[1].includes('10:23'));
 const conflict=cloudStatusModel({profile:'userA',authUid:'userA',known:true,message:'Two devices have different saves · review Cloud saves',dirty:true});assert.equal(conflict.tone,'warning');
});
test('feedback validates game, account, optional rating, and bounded text',()=>{
 const valid={game:GAME,uid:'synthetic-test',rating:0,category:'suggestion',feedback:'  Very useful experience.  ',suggestion:'',language:'ms'};
 const data=feedbackPayload(valid);assert.equal(data.feedback,'Very useful experience.');assert(!('email'in data));assert(!('gameProgress'in data));assert.equal(data.game,'business-adventure');
 for(const delta of [{uid:''},{rating:6},{feedback:'x'.repeat(1001)},{feedback:'  too short '},{category:'unsupported'},{language:'fr'},{game:'other'}])assert.throws(()=>feedbackPayload({...valid,...delta}));
});
test('feedback atomic batch shape verified with mock Firestore only; no network',async()=>{
 const writes=[];let commits=0;
 const mock={collection:(db,p)=>({path:p}),doc:(x,...p)=>x.path?{id:'fictionalID',path:x.path+'/fictionalID'}:{id:p.at(-1),path:p.join('/')},writeBatch:()=>({set:(r,data)=>writes.push([r.path,data]),commit:async()=>{commits++}}),serverTimestamp:()=>('server-time')};
 assert.equal(await submitFeedback({F:mock,db:{},user:{uid:'synthetic-test',email:'never-exported@example.test'},game:GAME,rating:4,category:'bug',feedback:'Example synthetic test',suggestion:'',language:'en'}),'fictionalID');
 assert.equal(commits,1);assert.deepEqual(writes[0],['feedbackRate/business-adventure/users/synthetic-test',{lastAt:'server-time',lastId:'fictionalID'}]);assert.equal(writes[1][0],'gameFeedback/fictionalID');assert(!('email'in writes[1][1]));assert(!('progress'in writes[1][1]));
});
test('game save/backup cloud framing unaffected',async()=>{
 const s=createCompany({name:'Synthetic QA',industry:'software',seed:1});assert(s);const saved=normalize(JSON.parse(JSON.stringify(s)));assert.equal(saved.name,'Synthetic QA');assert.equal(SAVE,'business-adventure-v1');
 const text=await makeBackup(saved);const restored=await readBackup(text);assert.equal(restored.name,'Synthetic QA');
 const encoded=await frame(text);const contentHash=await sha(JSON.parse(text).payload);const meta={...encoded,parts:encoded.parts.length,schema:1,revision:1,contentHash};assert(validMeta(meta));assert.equal(await unframe(meta,encoded.parts.map((data,index)=>({data,revision:1,index}))),text);
});
function worker({redirect=false}={}){
 const origin='https://example.test',prefix='/business-adventure/',store=new Map(),events={},mime={js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
 let offline=false,claimed=false;
 const caches={open:async key=>{if(!store.has(key))store.set(key,new Map());const items=store.get(key);return {match:async p=>items.get(p),put:async(p,r)=>items.set(p,r)}},keys:async()=>[...store.keys()],delete:async k=>store.delete(k)};
 const fetch=async request=>{if(offline)throw Error('offline');const u=new URL(typeof request==='string'?request:request.url),file=u.pathname===prefix?'index.html':u.pathname.slice(prefix.length),res=new Response(readFileSync(file),{headers:{'content-type':file.endsWith('.html')?'text/html':mime[file.split('.').at(-1)]}});Object.defineProperty(res,'url',{value:u.href});if(redirect&&file==='feedback.html')Object.defineProperty(res,'redirected',{value:true});return res};
 const self={location:{origin},clients:{claim:async()=>{claimed=true}},addEventListener(k,f){events[k]=f},skipWaiting(){}};vm.runInNewContext(readFileSync('sw.js','utf8'),{self,caches,fetch,URL,Request,Response});
 const event=async(type,extra={})=>{let promise;events[type]({waitUntil:x=>promise=x,respondWith:x=>promise=x,...extra});return promise?await promise:undefined};
 return {origin,prefix,store,caches,event,offline:()=>offline=true,online:()=>offline=false,claimed:()=>claimed};
}
test('PWA precaches feedback canonical route and serves both languages offline; remote SDK not intercepted',async()=>{
 const h=worker();await h.caches.open('unrelated');await h.caches.open('business-adventure-pages-shell-old');await h.event('install');await h.event('activate');assert(h.claimed());assert(h.store.has('unrelated'));assert(!h.store.has('business-adventure-pages-shell-old'));let reply;await h.event('message',{data:{type:'CHECK_OFFLINE'},ports:[{postMessage:r=>reply=r}]});assert(reply.ready);
 h.offline();for(const language of ['en','ms']){const r=await h.event('fetch',{request:{method:'GET',url:h.origin+h.prefix+'feedback.html?lang='+language,mode:'navigate'}});assert((await r.clone().text()).includes('data-business-adventure-shell'))}
 const js=await h.event('fetch',{request:{method:'GET',url:h.origin+h.prefix+'feedback.js',mode:'same-origin'}});assert((await js.clone().text()).includes('submitFeedback'));
 assert.equal(await h.event('fetch',{request:{method:'GET',url:'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js',mode:'cors'}}),undefined);
 assert.equal(await h.event('fetch',{request:{method:'GET',url:h.origin+h.prefix+'recover.html',mode:'navigate'}}),undefined);
 const data=await h.event('fetch',{request:{method:'GET',url:h.origin+h.prefix+'index.html',mode:'navigate'}});assert((await data.clone().text()).includes('Business Adventure'));
});
test('redirected feedback HTML aborts offline install',async()=>{const h=worker({redirect:true});await assert.rejects(h.event('install'),/Invalid offline asset/);assert(![...h.store.keys()].some(k=>k.startsWith('business-adventure-pages-shell-')));});
test('static HTML entry points link feedback; each local source and import exists',()=>{
 const files=new Set(readdirSync('.'));const sw=readFileSync('sw.js','utf8');
 for(const p of ['index.html','cloud.html'])assert(readFileSync(p,'utf8').includes('href="./feedback.html?lang=en"'));
 const fb=readFileSync('feedback.html','utf8');assert(fb.includes('data-business-adventure-shell'));assert(fb.includes('id="submit" type="submit" class="fb-primary" disabled'));
 for(const f of files)if(/\.(js|html|css)$/.test(f)&&f!=='sw.js'){
  const body=readFileSync(f,'utf8');
  for(const m of body.matchAll(/(?:src=|href=|from )["']\.\/([^"'?#]+)/g)){const name=m[1];if(/\.(js|html|css|svg|png)$/.test(name))assert(files.has(name),f+' missing '+name)}
 }
 for(const f of ['feedback.html','feedback.js','feedback.css','feedback-model.js','cloud-status-controller.js','cloud-status-model.js','cloud-status.css','cloud-status.js'])assert(sw.includes('/business-adventure/'+f));
});
