// Wall-clock countdown for optional automatic month closes. The simulation engine still closes a month atomically.
export const autoMonthMs=speed=>speed===2?4000:8000;
export function createAutoClock({onTick,onPulse=()=>{},now=()=>performance.now(),setTimer=(f,ms)=>setTimeout(f,ms),clearTimer=id=>clearTimeout(id),setPulse=(f,ms)=>setInterval(f,ms),clearPulse=id=>clearInterval(id)}={}){
 let timer=null,pulse=null,deadline=null,duration=0,generation=0;
 function snapshot(){
  const remaining=deadline===null?0:Math.max(0,Math.min(duration,deadline-now()));
  return {remaining:Math.ceil(remaining/1000),progress:duration&&deadline!==null?Math.round(100*(1-remaining/duration)):0}
 }
 function stop(){
  generation++;
  if(timer!==null)clearTimer(timer);if(pulse!==null)clearPulse(pulse);
  timer=pulse=deadline=null;duration=0;
 }
 function start(speed){
  stop();duration=autoMonthMs(speed);deadline=now()+duration;const id=generation;
  pulse=setPulse(()=>{if(id===generation)onPulse(snapshot())},100);
  timer=setTimer(()=>{if(id!==generation)return;stop();onTick?.()},duration);
 }
 return {start,stop,snapshot}
}
// A failed or risky month should never be followed by unattended month closes.
export function autoPauseReason(s,r,{wasGuided=false}={}){
 if(s.closed)return 'company closed';
 if(s.cash<0)return 'cash crisis needs your attention';
 if(r.challengeEvents?.length)return 'review your challenge result';
 if(r.commerce?.pilots?.length)return 'review completed product pilot';
 if(r.commerce?.projects?.some(p=>p.overrun>0||p.complete))return 'review product development results';
 if(s.pending)return 'board decision required';
 if(r.resignations>0||r.branches?.rows?.some(x=>x.resignation))return 'an employee resigned';
 if(s.employees.some(e=>e.risk?.since===r.month))return 'a new employee retention warning needs review';
 if(r.commerce?.contractMissed>0)return 'customer contract delivery fell short';
 if(r.profit>0&&r.cash<r.opening&&r.workingCapital?.adjustment<0)return 'cash declined despite operating profit; review invoice collections';
 if(r.profit<0)return 'operating loss needs review';
 if(wasGuided)return 'review the next CEO guide step';
 return ''
}
