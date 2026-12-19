import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial,rentStatus,available,play,next,ending,parseSave} from '../core.js';
import {days,RENT} from '../story.js';
const path=p=>{let s=initial(); for(const ids of p){s=next(s);for(const id of ids){assert.ok(available(s,days[s.day].actions.find(a=>a.id===id)),id);s=play(s,id);}s=next(next(s));if(s.phase==='chapter')s=next(s);}return s;};
test('rent and radio choices follow the ledger',()=>{
 const s=path([['day1rush','keys'],['day2rush','fuse'],['delivery','day3rush']]);
 assert.equal(s.cash,490);
 assert.deepEqual(rentStatus({...s,cash:359}),['续租还差','¥1']);
 assert.deepEqual(rentStatus({...s,cash:360}),['已够续租','尚未付款']);
 const day=next(path([['teach'],[]]));
 for(const id of ['pair','broadcast']){
  const result=parseSave(JSON.stringify(play(day,id)));
  assert.equal(!!result.flags.radioPair,id==='pair');
  assert.equal(play(result,id==='pair'?'broadcast':'pair'),result);
 }
});
test('cash path supports paid renewal, and missed radio does not block progress',()=>{
 const s=path([['day1rush','keys'],['day2rush','fuse'],['delivery','day3rush'],['repairTape','stamp'],['day5rush','spring'],['delivery6','frame'],['finaljob','stool'],...Array.from({length:14},()=>[])]);
 assert.equal(s.phase,'decision');assert.ok(!s.flags.broadcast);assert.equal(ending(s,'stay').cash,s.cash-RENT);
});
test('working with Lan creates a route through the radio choice and shared ending',()=>{
 const s=path([['teach','radioCheck','keys'],['umbrella','outreach'],['delivery','pair'],['listenTape','window','stamp'],['clock','contract'],['raise','key6','frame'],['finalvisit','finalsign','stool'],...Array.from({length:14},()=>[])]);
 assert.equal(s.flags.broadcast,1);assert.equal(s.flags.clock,1);assert.equal(ending(s,'share').ending,'share');assert.deepEqual(parseSave(JSON.stringify(s)),s);
});
test('empty ledger still reaches a valid mobile-workshop ending',()=>{
 const s=path(Array.from({length:21},()=>[]));assert.equal(ending(s,'stay'),s);assert.equal(ending(s,'share'),s);assert.equal(ending(s,'road').ending,'road');
});
test('enforce work budget and cannot claim earnings twice',()=>{
 let s=next(initial());s=play(s,'day1rush');assert.equal(s.time,1);assert.equal(play(s,'day1rush'),s);s=play(s,'keys');assert.equal(s.time,0);assert.equal(play(s,'teach'),s);assert.equal(s.cash,190);
});
test('reject bad import and leave clean data intact',()=>{
 const s=initial();assert.throws(()=>parseSave('{"v":2}'));assert.throws(()=>parseSave(JSON.stringify({...s,day:22})));assert.throws(()=>parseSave(JSON.stringify({...s,flags:{evil:1}})));assert.deepEqual(parseSave(JSON.stringify(s)),s);
});

test('three chapters, old completed saves and keepsakes are compatible',()=>{
 const old={...initial(),day:6,phase:'end',ending:'road'};
 assert.equal(next(parseSave(JSON.stringify(old))).day,7);
 const route=Array.from({length:21},()=>[]);route[7]=['chair','boattea'];route[8]=['letters','paperbird'];route[10]=['plant','chart11'];route[15]=['lamp16','tea16'];route[16]=['record','lan17'];route[17]=['flower18','mark18','scrape18'];route[19]=['slow20','sign20'];route[20]=['break21','last21','accounts21'];
 const s=path(route);
 assert.equal(s.day,20);assert.equal(s.phase,'decision');assert.equal(s.flags.together,1);assert.equal(s.flags.flower,1);assert.equal(s.flags.boatTea,1);
 assert.deepEqual(parseSave(JSON.stringify(s)),s);
});
test('remaining builds can process a choice every day without ever getting stuck',()=>{
 for(const variant of [0,1,2,3]){let s=initial();for(let day=0;day<21;day++){
 s=next(s);const a=days[day].actions[variant];if(available(s,a))s=play(s,a.id);
 s=next(next(s));if(s.phase==='chapter')s=next(s);
 }assert.equal(ending(s,'road').phase,'end');}
});
