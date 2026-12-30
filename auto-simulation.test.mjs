import test from 'node:test';
import assert from 'node:assert/strict';
import {autoMonthMs,createAutoClock,autoPauseReason} from './auto-simulation.js';
import {timeControls} from './mobile-ui.js';
import {createCompany,forecast,endMonth} from './engine.js';
function fakeClock(){
 let now=0,next=1;const list=new Map();
 const schedule=(fn,duration,repeat)=>{const id=next++;list.set(id,{fn,time:now+duration,repeat,duration});return id};
 const cancel=id=>list.delete(id);
 function advance(ms){const until=now+ms;for(;;){const pending=[...list.entries()].filter(([,t])=>t.time<=until).sort((a,b)=>a[1].time-b[1].time||a[0]-b[0]);if(!pending.length)break;const [id,t]=pending[0];now=t.time;if(t.repeat)t.time+=t.duration;else list.delete(id);t.fn()}now=until}
 return {advance,count:()=>list.size,options:{now:()=>now,setTimer:(f,t)=>schedule(f,t,false),clearTimer:cancel,setPulse:(f,t)=>schedule(f,t,true),clearPulse:cancel}}
}
test('8-second mode counts down and commits exactly one tick; 4 seconds is exact double pace',()=>{
 const f=fakeClock();let ticks=0,pulse=[];const c=createAutoClock({...f.options,onTick:()=>ticks++,onPulse:x=>pulse.push(x)});
 assert.equal(autoMonthMs(1),8000);assert.equal(autoMonthMs(2),4000);c.start(1);assert.deepEqual(c.snapshot(),{remaining:8,progress:0});
 f.advance(3900);assert.deepEqual(c.snapshot(),{remaining:5,progress:49});assert.equal(ticks,0);
 f.advance(4099);assert.equal(ticks,0);f.advance(1);assert.equal(ticks,1);assert.equal(f.count(),0);f.advance(16000);assert.equal(ticks,1);
 c.start(2);f.advance(3999);assert.equal(ticks,1);f.advance(1);assert.equal(ticks,2);assert(pulse.length>0);
});
test('pause, speed changes and manual close cancel old timers without late ticks',()=>{
 const f=fakeClock();let ticks=0;const c=createAutoClock({...f.options,onTick:()=>ticks++});
 c.start(1);f.advance(7000);c.stop();f.advance(9000);assert.equal(ticks,0);
 c.start(1);f.advance(6000);c.start(2);assert.equal(c.snapshot().remaining,4);f.advance(2000);assert.equal(ticks,0);
 c.stop();f.advance(10000);assert.equal(ticks,0);assert.equal(f.count(),0);
});
test('automatic mode stops for decision-required or adverse outcomes',()=>{
 const s=createCompany({name:'QA',industry:'software',seed:1}),r=forecast(s);
 assert.equal(autoPauseReason(s,{...r,cash:r.opening+1000,workingCapital:{adjustment:0}}),'');
 assert.match(autoPauseReason(s,{...r,profit:100,cash:r.opening-100,workingCapital:{adjustment:-200}}),/cash declined/);
 s.pending={id:'test'};assert.match(autoPauseReason(s,r),/board decision/);s.pending=null;
 s.cash=-5;assert.match(autoPauseReason(s,r),/cash crisis/);s.cash=65_000;
 assert.match(autoPauseReason(s,{...r,resignations:1}),/resigned/);
 s.employees[0].risk={since:r.month};assert.match(autoPauseReason(s,r),/retention warning/);s.employees[0].risk=null;
 assert.match(autoPauseReason(s,{...r,commerce:{...r.commerce,contractMissed:1}}),/delivery fell short/);
 assert.match(autoPauseReason(s,{...r,profit:-1}),/operating loss/);
 assert.match(autoPauseReason(s,{...r,cash:r.opening+1000,workingCapital:{adjustment:0}},{wasGuided:true}),/guide/);
});
test('actual month engine closes one month then pauses for M3 board decision',()=>{
 const s=createCompany({name:'QA',industry:'software',seed:42}),r1=endMonth(s);assert(r1);assert.equal(s.month,2);const r2=endMonth(s);assert(r2);assert.equal(s.month,3);assert.match(autoPauseReason(s,r2),/board decision/);
});
test('new controls expose explicit pace, countdown, and primary close action on both layouts',()=>{
 for(const mobile of [false,true]){
 const idle=timeControls({running:false,speed:1,advance:true,mobile,month:1});
 assert.match(idle,/Start auto-simulation/);assert.match(idle,/8s\/mo/);assert.match(idle,/class="primary manual-close"/);assert(!idle.includes('1×'));assert(!idle.includes('Next in'));
 const live=timeControls({running:true,speed:2,advance:true,mobile,month:1,remaining:3,progress:25});
 assert.match(live,/4s\/mo/);assert.match(live,/Next in <b data-auto-remaining>3<\/b>s/);assert.match(live,/data-auto-progress style="width:25%"/);
 }
});
