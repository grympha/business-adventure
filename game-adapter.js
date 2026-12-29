import {SAVE,normalize} from './engine.js';
import {makeBackup,readBackup,SAFETY_KEY} from './backup.js';
import {sha} from './cloud-wire.js';
export function hasProgress(s){return !!s.getItem(SAVE)}
export async function pack(s){const state=normalize(JSON.parse(s.getItem(SAVE)));if(!state)throw Error('No saved company');const text=await makeBackup(state);await readBackup(text);return {text,hash:await sha(JSON.parse(text).payload)}}
export async function unpack(text){const state=await readBackup(text);return {state,hash:await sha(JSON.parse(await makeBackup(state)).payload)}}
export async function apply(s,text){const {state}=await unpack(text),before=s.getItem(SAVE),previous=s.getItem(SAFETY_KEY);try{if(before)s.setItem(SAFETY_KEY,before);s.setItem(SAVE,JSON.stringify(state))}catch(e){try{if(before===null)s.removeItem(SAVE);else s.setItem(SAVE,before);if(previous===null)s.removeItem(SAFETY_KEY);else s.setItem(SAFETY_KEY,previous)}catch{}throw Error('Local storage could not restore the company')}}
export function summary(s){try{const v=normalize(JSON.parse(s.getItem(SAVE)));return v?v.name+' · Month '+v.month+' · RM'+v.cash:'No saved company'}catch{return 'Local progress unavailable'}}
