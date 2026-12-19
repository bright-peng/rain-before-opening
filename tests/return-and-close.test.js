import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initial, next, play, introIndex, introLines, advanceIntro, earlyCloseChoice,parseSave} from '../core.js';
const reload=s=>parseSave(JSON.stringify(s));
test('new saves resume exact line; original v1 saves open their first line',()=>{
 const start=initial();assert.equal(introIndex(reload(start)),0);
 let s=advanceIntro(start);const text=introLines(s)[introIndex(s)][1];
 assert.equal(introIndex(reload(s)),1);assert.equal(introLines(reload(s))[introIndex(reload(s))][1],text);
 while(s.phase==='intro')s=advanceIntro(s);assert.equal(s.phase,'work');assert.equal(s.time,3);
 const tomorrow=next(next(s));assert.equal(introIndex(tomorrow),0);assert.equal(tomorrow.day,1);
});
test('branch-specific intro and unknown cursor are backward compatible',()=>{
 const s={...initial(),day:3,flags:{broadcast:1},introStep:1};const loaded=reload(s);assert.equal(introIndex(loaded),1);
 assert.equal(introLines(s)[0][0],'zhou');assert.equal(introIndex(reload({...s,introStep:199})),0);
});
test('confirm early closing only while a playable job remains',()=>{
 const work=next(initial());assert.equal(earlyCloseChoice(initial()),false);assert.equal(earlyCloseChoice(work),true);
 const after=play(work,'day1rush');assert.equal(earlyCloseChoice(after),true);
 assert.equal(earlyCloseChoice(play(after,'keys')),false);assert.equal(earlyCloseChoice(next(after)),false);
});
test('reject broken day receipt data before replacing an in-progress game',()=>{
 const good=play(next(initial()),'teach');assert.deepEqual(reload(good),good);
 assert.throws(()=>reload({...good,notes:[]}),/存档/);
});
