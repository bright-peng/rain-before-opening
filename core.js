import {days,RENT} from './story.js';
export const initial=()=>({v:1,day:0,phase:'intro',cash:65,time:3,trust:0,team:0,flags:{},used:[],notes:[],ending:null});
const flagKeys=[...new Set(days.flatMap(d=>d.actions.flatMap(a=>Object.keys(a.change))).filter(k=>k!=='trust'&&k!=='team'))];
export function rentStatus(s){
 if(s.phase==='end')return ['店铺去向',ends[s.ending][0]];
 return s.cash>=RENT?['已够续租','尚未付款']:['续租还差','¥'+(RENT-s.cash)];
}
export function available(s,a){
 if(!a||s.phase!=='work'||s.used.includes(a.id)||s.time<a.cost||s.cash+a.cash<0)return false;
 if(a.id==='pair'&&(s.team<1||s.flags.broadcast))return false;
 if(a.id==='broadcast'&&s.flags.broadcast)return false;
 return true;
}
export function introLines(s){
 const day=days[s.day];
 return [...(day.variant?day.variant(s):[]),...day.lines];
}
export function introIndex(s){
 return Number.isInteger(s.introStep)&&s.introStep>=0&&s.introStep<introLines(s).length?s.introStep:0;
}
export function advanceIntro(s){
 if(s.phase!=='intro')return s;
 const step=introIndex(s)+1;
 return step<introLines(s).length?{...s,introStep:step}:next(s);
}
export function earlyCloseChoice(s){
 return s.phase==='work'&&days[s.day].actions.some(a=>available(s,a));
}
export function play(s,id){
 const a=days[s.day].actions.find(a=>a.id===id);
 if(!available(s,a))return s;
 const {trust=0,team=0,...flags}=a.change;
 return {...s,cash:s.cash+a.cash,time:s.time-a.cost,trust:s.trust+trust,team:s.team+team,
 flags:{...s.flags,...flags},used:[...s.used,id],notes:[...s.notes,{day:s.day,text:a.reply}]};
}
export function next(s){
 if(s.phase==='intro')return {...s,introStep:0,phase:'work'};
 if(s.phase==='work')return {...s,phase:'night'};
 if(s.phase==='chapter'||(s.phase==='end'&&s.day===6))return {...s,day:s.day+1,phase:'intro',introStep:0,ending:null,time:3,used:[]};
 if(s.phase!=='night')return s;
 if(s.day===days.length-1)return {...s,phase:'decision'};
 if(s.day===6||s.day===13)return {...s,phase:'chapter'};
 return {...s,day:s.day+1,phase:'intro',introStep:0,time:3,used:[]};
}
export const ends={
 stay:['留灯','你把续租款推过去。换上新纸的价目表还没干透，周伯已经坐在门口那张木凳上。以后照样有些东西修不好，有些人照样晚一点才来。你把门开到半扇，刚好让晨风进来。'],
 share:['两个人的招牌','唐姨把裁缝铺腾出半面墙，阿岚把招牌锯短了两寸。合伙的第一条不是怎样挣钱，而是谁也不该一直等在店里。雨停的时候，两个店门一起开。'],
 road:['把店装进箱子','你没有续租。修理台最后一次合上抽屉时，响声比想象中轻。你把常用的小工具装进木箱，凳子留给街口。对岸有人打电话来问，一只不响的钟，能不能上门看看。']
};
export function ending(s,id){
 if(s.phase!=='decision'||!Object.hasOwn(ends,id)||(id==='stay'&&s.cash<RENT)||(id==='share'&&(s.team<2||s.trust<3)))return s;
 return {...s,ending:id,phase:'end',cash:s.cash-(id==='stay'?RENT:0)};
}
export function parseSave(raw){
 if(typeof raw!=='string'||raw.length>80000)throw Error('存档文件太大或格式不对');
 const s=JSON.parse(raw), bad=()=>{throw Error('这不是有效的修理铺存档')}, int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 if(!s||s.v!==1||!int(s.day,0,days.length-1)||!int(s.cash,0,6000)||!int(s.time,0,3)||!int(s.trust,0,90)||!int(s.team,0,50))bad();
 if(!['intro','work','night','chapter','decision','end'].includes(s.phase)||(['decision','end'].includes(s.phase)&&s.day!==6&&s.day!==days.length-1)||(s.phase==='chapter'&&![6,13].includes(s.day)))bad();
 if(s.phase==='end'?!Object.hasOwn(ends,s.ending):s.ending!==null)bad();
 if(!s.flags||typeof s.flags!=='object'||Array.isArray(s.flags)||Object.entries(s.flags).some(([k,v])=>!flagKeys.includes(k)||v!==1))bad();
 if(!Array.isArray(s.used)||new Set(s.used).size!==s.used.length||s.used.some(id=>!days[s.day].actions.some(a=>a.id===id)))bad();
 if(!Array.isArray(s.notes)||s.notes.length>63||s.notes.some(n=>!n||!int(n.day,0,s.day)||typeof n.text!=='string'||n.text.length>250))bad();
 // 旧存档没有对话游标；损坏或已越界的游标退回本日开头。
 if(Object.hasOwn(s,'introStep'))s.introStep=s.phase==='intro'?introIndex(s):0;
 if(s.phase==='work'&&s.used.length&&!s.notes.some(n=>n.day===s.day))bad();
 return s;
}
