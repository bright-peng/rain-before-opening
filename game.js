import {days, people,RENT,chapters,keepsakes} from './story.js';
import {initial, rentStatus, available,introLines,introIndex,advanceIntro,earlyCloseChoice,play,next,ending,ends,parseSave} from './core.js';
const $=id=>document.getElementById(id), key='rain-before-opening:chapter1:v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let s=initial(), started=false, audio=null, sound=false, toastTimer;
try{const raw=localStorage.getItem(key);if(raw){s=parseSave(raw);started=true;}}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(s));$('save-indicator').textContent='已自动保存';}catch{$('save-indicator').textContent='本地存档不可用，请导出';}}
function toast(t){$('toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3400);}
function chime(notes=[330,440]){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')void audio.resume().catch(()=>{});notes.forEach((f,i)=>{const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.17;osc.type='sine';osc.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.11,t+.06);g.gain.exponentialRampToValueAtTime(.001,t+.43);osc.connect(g).connect(audio.destination);osc.start(t);osc.stop(t+.45);});}catch{}}
const music=$('soundtrack');
let audioRequest=0;
function paintSound(){
 const on=sound && !music.paused && !music.ended;
 const b=$('sound'), action=on?'关闭背景音乐':'开启背景音乐';
 b.textContent=on?'关闭音乐':'开启音乐';b.setAttribute('aria-label',action);b.title=action;b.setAttribute('aria-pressed',String(on));
}
for(const event of ['playing','pause','ended','error'])music.addEventListener(event,paintSound);
async function toggleMusic(){
 const request=++audioRequest;
 if(sound&&!music.paused){sound=false;music.pause();paintSound();toast('背景音乐已关闭');return;}
 sound=true;
 try{
  // Call the native media element directly within the tap, before any await.
  await music.play();
  if(request!==audioRequest)return;
  paintSound();toast('正在播放：窗边练习曲');
 }catch{
  if(request!==audioRequest)return;
  sound=false;paintSound();toast('音乐没能播放，请再点一次开启音乐');
 }
}
function move(state,focus=true){if(state===s)return;s=state;save();draw(focus);}
function draw(focus=false){
 const d=days[s.day], chapter=chapters[Math.floor(s.day/7)]; $('scene').dataset.phase=s.phase;$('scene').dataset.weather=/晴|阳|歇|雾/.test(d.weather)?'clear':'rain'; $('scene').dataset.chapter=chapter.art; $('chapter-en').textContent=chapter.en; $('chapter-name').textContent=chapter.name;
 $('scene-weather').textContent=started?'第 '+(s.day+1)+' / '+days.length+' 日 · '+d.weather:'临江旧街 · 雨季';
 $('stats').innerHTML=[['账上现钱','¥'+s.cash],['剩余工时',s.time+' / 3'],rentStatus(s)].map(([a,b])=>'<div class="stat"><span>'+a+'</span><strong>'+b+'</strong></div>').join('');
 let html='';
 if(!started){
 html='<div class="hero"><p class="eyebrow">序幕 · 一张续租通知</p><h2>七天，把这盏灯留下来。</h2><p>有些故事不必赶着看完。这是一间可以晚一点再关门的小店。<br><br>你回到临江旧街，接手外婆留下的修理铺。抽屉里有一叠没取走的委托，账上只剩六十五块。外头开始落雨，有人在敲门。</p><img class="itemart" alt="旧木壳收音机" src="./assets/radio.svg"><div class="bar"><button class="primary" data-do="start">推开店门</button><small class="note">三章 · 二十一个游戏日 · 无需等待</small></div></div>';
 } else if(s.phase==='intro'){
 const lines=introLines(s),step=introIndex(s), [speaker,line]=lines[step],p=people[speaker];
 html='<p class="eyebrow">第 '+(s.day+1)+' 日 · 开店</p><h2>'+d.title+'</h2><img class="itemart" alt="" src="./assets/'+d.object+'.svg"><div class="person"><span class="avatar" aria-hidden="true">'+p[1]+'</span><div><strong>'+p[0]+'</strong><small>'+p[2]+'</small></div></div><p class="speech">'+line+'</p><div class="bar"><button class="primary" data-do="line">'+(step+1<lines.length?'继续对话':'查看今日委托')+'</button><span class="note">'+(step+1)+' / '+lines.length+'</span></div>';
 } else if(s.phase==='work'){
 const open=d.actions.filter(a=>available(s,a));
 const favor=open.find(a=>a.change.team||a.change.trust);
 const suggestion=s.cash>=RENT&&favor?'<p class="receipt">租金已备好。今天还有时间「'+esc(favor.name)+'」。</p>':'';
 const radio=s.day===2?'<p class="note">周伯的收音机 · 独修和分工只能选一种</p>':'';
 const orders=s.day===2?['broadcast','pair','delivery','day3rush'].map(id=>d.actions.find(a=>a.id===id)):d.actions;
 html='<p class="eyebrow">第 '+(s.day+1)+' 日 · 营业中</p><h2>今日委托</h2>'+suggestion+radio+'<div class="orders">'+orders.map(a=>{
 const done=s.used.includes(a.id), reason=done?'已完成':a.id==='pair'&&s.team<1?'需要与阿岚合作过':(a.id==='pair'||a.id==='broadcast')&&s.flags.broadcast?'收音机已修好':s.time<a.cost?'工时不足':s.cash+a.cash<0?'钱不够':'';
 const p=(a.cash>0?'+¥'+a.cash:a.cash<0?'−¥'+(-a.cash):'无收入');
 return '<button class="order" data-order="'+a.id+'" '+(available(s,a)?'':'disabled')+'><span class="price">'+(reason||a.cost+' 格 · '+p)+'</span><strong>'+a.name+'</strong><small>'+a.desc+'</small></button>';
 }).join('')+'</div>'+ (s.used.length?'<p class="receipt">'+esc(s.notes.at(-1).text)+'</p>':'') +'<div class="bar"><button class="primary" data-do="closeDay">'+(open.length?'还余 '+s.time+' 格，今天就到这儿':'关门结账')+'</button><span class="note">未用工时不会结转</span></div>';
 } else if(s.phase==='night'){
 const sum=s.used.reduce((n,id)=>n+d.actions.find(a=>a.id===id).cash,0);
 const notes=s.notes.filter(n=>n.day===s.day).map(n=>'<p class="receipt">'+esc(n.text)+'</p>').join('');
 html='<p class="eyebrow">第 '+(s.day+1)+' 日 · 打烊</p><h2>'+(['门口的积水','伞下的灯','八点半','磁带转完','钟还在走','把灯调暗','第七页账本'][s.day]??d.title)+'</h2><p class="muted">今日净入账 '+(sum<0?'−¥'+(-sum):'¥'+sum)+'，账上剩 ¥'+s.cash+'。</p>'+(notes||'<p class="receipt">今天没接委托。你把柜台擦干，还是给迟到的人留了一盏灯。</p>')+ (s.day===2?'<p class="receipt">'+(s.flags.broadcast?'广播员说完最后一次「请扶好」。电流声过后，周伯没急着关掉旋钮。':'你走到门口，老码头已经没了声音。明天的敲门声却照样会来。')+'</p>':'')+'<div class="bar"><button class="primary" data-do="tomorrow">'+(s.day===days.length-1?'决定店铺的以后':s.day===6||s.day===13?'读下一章':'开始下一天')+'</button></div>';
 } else if(s.phase==='chapter'){
 const [title,copy]=chapter.bridge;
 const lan=s.team<2?'阿岚把工具往旁边挪了挪。「下回接活，也给我留半张台面吧。」':s.trust<3?'阿岚翻了翻账本。「再多帮几位街坊，让大家认得咱俩的手艺吧。」':'阿岚拿铅笔在纸上比画。「咱们两个的名字，写在一块招牌上刚刚好。」';
 const extra=s.day===6?(s.cash>=RENT?'你和房主谈成按周结，先把店留着。':'唐姨替你跟房主说了情，房主同意宽限。你不必靠加班把故事补回来。'):(s.flags.box?'你把木盒放进包里，给钥匙留在拉链上。':'许叔把木盒托晚班船送来。重要的事，晚一点收到也来得及。');
 html='<p class="eyebrow">章末 · '+chapter.name+'</p><h2>'+title+'</h2><p class="ending-copy">'+copy+'</p><p class="receipt">'+extra+'</p><p class="receipt">'+lan+'</p><div class="bar"><button class="primary" data-do="tomorrow">进入下一章</button><button data-do="keepsakes">拾光册</button></div>';
 } else if(s.phase==='decision'){
 html='<p class="eyebrow">终章 · 选择</p><h2>接下来，在哪里开门？</h2><div class="orders"><button class="order" data-end="stay" '+(s.cash<RENT?'disabled':'')+'><strong>续租原来的修理铺</strong><small>'+(s.cash<RENT?'还差 ¥'+(RENT-s.cash):'支付 ¥360，把这盏灯留下来。')+'</small></button><button class="order" data-end="share" '+(s.team>=2&&s.trust>=3?'':'disabled')+'><strong>跟街坊把店合在一起</strong><small>'+(s.team>=2&&s.trust>=3?'跟阿岚共用一块招牌，也把分工写下来。':'需要与阿岚合作两次，并积累至少 3 点街坊信任。')+'</small></button><button class="order" data-end="road"><strong>带着木箱上门修</strong><small>不续租。从这一条街出发，也去看看对岸。</small></button></div>';
 } else {
 const [name,desc]=ends[s.ending];
 html='<p class="eyebrow">'+(s.day===6?'试玩存档 · 第一章完':'全篇 · 完')+'</p><h2>'+name+'</h2><p class="ending-copy">'+desc+'</p><p class="receipt">'+(s.flags.radioPair?'周伯说，往后听见那段广播，他就想起两个人在灯下分着焊一只喇叭。':s.flags.broadcast?'那台收音机的最后一班广播，周伯听到了。':'老码头的广播停了，周伯的录音带还可以继续听。')+'</p><p class="muted">'+(s.flags.flower?'海棠开了很小的一朵。留意它的人刚刚好。':s.flags.record?'那段留着雨声的录音，你没有剪掉。':'街上亮起一盏又一盏灯。每一盏都可以慢慢认。')+'</p><div class="bar">'+(s.day===6?'<button class="primary" data-do="tomorrow">继续第二章</button>':'<button class="primary" data-do="letter">拆开最后一封信</button>')+'<button data-do="keepsakes">拾光册</button><button data-do="new">从头再玩</button></div>';
 }
 $('panel').innerHTML=html;
 if(focus){const h=$('panel').querySelector('h2');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true});}
}
function show(title,content){$('modal').innerHTML='<h2 id="modal-title">'+title+'</h2>'+content;if(!$('dialog').open)$('dialog').showModal();}
const close=()=>{if($('dialog').open)$('dialog').close();};
function book(){
 show('修理铺账本','<p>现金 ¥'+s.cash+' · 街坊信任 '+s.trust+' · 合作 '+s.team+'</p><div class="notes">'+(s.notes.length?[...s.notes].reverse().map(n=>'<p class="receipt">第 '+(n.day+1)+' 日 · '+esc(n.text)+'</p>').join(''):'<p class="muted">第一笔委托还没有写下。</p>')+'</div><div class="bar"><button data-do="dismiss">合上账本</button></div>');
}
function collection(){
 const all=Object.entries(keepsakes), found=all.filter(([k])=>s.flags[k]);
 show('拾光册 · '+found.length+' / '+all.length,'<p class="muted">不是成就清单。只是一些舍不得扔的小东西。</p><div class="notes">'+(found.map(([,v])=>'<p class="receipt"><strong>'+v[0]+'</strong><br>'+v[1]+'</p>').join('')||'<p>等到对岸以后，慢慢就会攒起来了。</p>')+'</div><div class="bar"><button data-do="dismiss">合上拾光册</button></div>');
}
function settings(){show('存档与设置','<p>进度保存在本浏览器。换手机或电脑前，先导出存档。</p><div class="bar"><button data-do="export">导出 JSON</button><button data-do="import">导入 JSON</button><button data-do="new">重新开始</button><button data-do="dismiss">返回</button></div>');}
function tune(id){
 show('工作台 · 调谐收音机','<img class="itemart" alt="" src="./assets/radio.svg"><p>找回外婆在旋钮旁留下的刻痕：<strong>92.6 MHz</strong>。</p><label for="frequency">频率 <output id="station">94.0</output> MHz</label><input id="frequency" type="range" min="90" max="98" step=".1" value="94" aria-label="收音机频率"><div class="bar"><button class="primary" data-tune="'+id+'">确认调谐</button><button data-do="dismiss">先放回去</button></div>');
 $('frequency').addEventListener('input',e=>$('station').textContent=Number(e.target.value).toFixed(1));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const id=b.dataset.do;
 if(b.id==='sound'){void toggleMusic();return;}
 if(b.id==='journal'||id==='book')return book();
 if(b.id==='keepsakes'||id==='keepsakes')return collection();
 if(id==='letter')return show('给正在打开这封信的你','<p class="speech">愿你也有一扇不用急着推开的门。有些日子可以不赶路，有些雨可以等它自己停。</p><p>如果雨没有停，也没关系。桌上有茶，旁边那把椅子是留给你的。</p><div class="bar"><button class="primary" data-do="dismiss">把信收好</button></div>');
 if(b.id==='settings')return settings();
 if(b.dataset.order){const id=b.dataset.order,a=days[s.day].actions.find(x=>x.id===id);if(!available(s,a))return;if(['broadcast','pair'].includes(id))return tune(id);chime();return move(play(s,id));}
 if(b.dataset.tune){if(Number($('frequency').value)!==92.6){toast('还是有杂音。刻痕在 92.6。');return;};close();chime([294,392,494,587]);return move(play(s,b.dataset.tune));}
 if(b.dataset.end){chime([261.6,329.6,392]);return move(ending(s,b.dataset.end));}
 if(id==='start'){started=true;save();chime();draw(true);}
 if(id==='line'){
  const restoreFocus=document.activeElement===b, after=advanceIntro(s);
  move(after,after.phase!=='intro');
  if(after.phase==='intro'&&restoreFocus)$('panel').querySelector('[data-do="line"]')?.focus({preventScroll:true});
 }
 if(id==='closeDay'&&earlyCloseChoice(s)){
  return show('今天要提前打烊吗？','<p>还有 '+s.time+' 格工时可以接委托。现在结账，剩余工时不会留到明天。</p><div class="bar"><button class="primary" data-do="dismiss" autofocus>再看看委托</button><button data-do="confirmClose">今天就打烊</button></div>');
 }
 if(id==='confirmClose'){if(s.phase!=='work')return;close();chime();return move(next(s));}
 if(id==='closeDay'||id==='tomorrow'){chime();move(next(s));}
 if(id==='dismiss')close();
 if(id==='new')show('重新开始？','<p>这会覆盖现有进度。如果想保留，请先导出。</p><div class="bar"><button class="primary" data-do="newConfirm">确认重开</button><button data-do="dismiss">取消</button></div>');
 if(id==='newConfirm'){s=initial();started=true;close();save();draw(true);}
 if(id==='export'){const u=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='rain-before-opening-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
 if(id==='import')$('import').click();
});
$('import').addEventListener('change',async e=>{
 const file=e.target.files?.[0]; e.target.value='';if(!file)return;
 try{if(file.size>80000)throw Error('存档文件太大');const imported=parseSave(await file.text());show('导入这份存档？','<p>第 '+(imported.day+1)+' 日，现金 ¥'+imported.cash+'。导入会替换当前进度。</p><div class="bar"><button id="apply-import" class="primary">替换进度</button><button data-do="dismiss">取消</button></div>');$('apply-import').onclick=()=>{s=imported;started=true;close();save();draw(true);toast('存档已导入');};}catch(err){toast(err instanceof SyntaxError?'无法读取这个 JSON 文件':err.message);}
});
draw();
