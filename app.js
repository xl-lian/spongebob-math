'use strict';
const $=s=>document.querySelector(s);
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const burger='<svg class="burger" viewBox="0 0 80 60" aria-hidden="true"><use href="#burger"/></svg>';
const modal=$('#modal'), content=$('#modalContent');
let saved={stars:0,won:[],lessons:[]};
try{const d=JSON.parse(localStorage.getItem('bikini-math-v1')||'null');if(d && Number.isInteger(d.stars)&&Array.isArray(d.won)&&Array.isArray(d.lessons))saved=d}catch{}
function save(){try{localStorage.setItem('bikini-math-v1',JSON.stringify(saved))}catch{}$('#score').textContent=saved.stars}
save();
let mode='share',example=0,step=0,timer=null;
const examples=[[3,4],[4,5],[3,6],[4,3],[3,5]];
let advanced = true;
let solvedSteps = 0;
function resetLesson() {
  stop();
  solvedSteps = 0;
  step = 0;
  renderLesson();
}
function changeExample() {
  example = (example + 1) % (advanced ? 4 : examples.length);
  resetLesson();
}
$('#lessonLevel').onchange = event => {
  advanced = event.target.value === 'advanced';
  example = 0;
  resetLesson();
};
function stop(){if(timer!==null)clearInterval(timer);timer=null}
function values(){const {groups,size}=advanced?kitchenCase(mode,example):{groups:examples[example][0],size:examples[example][1]};return {groups,size,total:groups*size,limit:mode==='share'?size:groups}}
function setMode(next){mode=next;resetLesson()}
function equationText([a, op, b, result, unit]) {
  return a + ' ' + op + ' ' + b + ' = ' + result + '（' + unit + '）';
}
function renderReasoning(task) {
  const first = solvedSteps === 0;
  const equation = first ? task.first : task.last;
  const prompt = first ? task.ask : task.lastAsk;
  const clue = first ? task.hint : task.lastHint;
  const trail = first ? '' : '<p class="work-trail"><b>第一步</b> ' + equationText(task.first) + '</p>';
  const options = ['个','盘','位'].map(unit => '<option>' + unit + '</option>').join('');
  const numberField = (name, label) => '<input name="' + name + '" aria-label="' + label +
    '" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="？" required pattern="[0-9０-９]+">';
  $('#lesson').innerHTML =
    '<section class="stage case-story"><h3>' + task.title + '</h3><div class="speech-wrap">' +
    '<img class="speaker" src="assets/sponge.svg" alt="海绵宝宝说"><p class="speech">' + task.story + '</p></div></section>' +
    trail + '<form id="reasonForm"><p class="case-prompt" tabindex="-1"><b>第' + (first ? '一' : '二') + '步</b> ' + prompt + '</p>' +
    '<div class="math-row">' + numberField('left','第一个数') +
    '<select name="operator" aria-label="运算符" required><option value="">符号</option><option>+</option><option>−</option><option>×</option><option>÷</option></select>' +
    numberField('right','第二个数') + '<span>=</span>' + numberField('answer','得数') +
    '<select name="unit" aria-label="答案单位" required><option value="">单位</option>' + options + '</select></div>' +
    '<div class="feedback" id="caseFeedback" role="status"></div>' +
    '<div class="lesson-controls"><button type="submit" class="btn yellow small">' +
    (first ? '检查第一步' : '用动画验证') + '</button><button type="button" class="subtle" id="caseHint">' +
    icon('bulb') + '看提示</button><button type="button" class="subtle right" id="changeExample">' +
    icon('refresh') + '换个例子</button></div></form>';
  $('#changeExample').onclick = changeExample;
  const feedback = $('#caseFeedback');
  $('#caseHint').onclick = () => {
    feedback.className = 'feedback';
    feedback.textContent = clue;
  };
  $('#reasonForm').onsubmit = event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const number = field => Number(String(fields.get(field)).normalize('NFKC'));
    const [a, op, b, result, unit] = equation;
    const left = number('left'), right = number('right');
    const ordered = left === a && right === b;
    const reversed = (op === '+' || op === '×') && left === b && right === a;
    let message = '';
    if (fields.get('operator') !== op || !(ordered || reversed)) {
      message = clue;
      if (op === '÷' && fields.get('operator') === op && left === b && right === a) {
        message += ' 把准备分的总数写在除号前面。';
      }
    } else if (number('answer') !== result) {
      message = '数量和运算都选对了，再算一遍 ' + left + ' ' + op + ' ' + right + '。';
    } else if (fields.get('unit') !== unit) {
      message = '算式正确。再读一遍“' + prompt + '”，想想得数表示什么。';
    }
    if (message) {
      feedback.className = 'feedback bad';
      feedback.textContent = message;
      return;
    }
    solvedSteps++;
    if (solvedSteps === 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timer = setInterval(advance, 950);
      advance();
    } else {
      renderLesson();
    }
    const focus = document.querySelector('.case-prompt') || $('#playLesson');
    focus.focus({preventScroll:true});
  };
}
function renderLesson(){
 const {groups,size,total,limit}=values(),finished=step===limit;
 const task = advanced ? kitchenCase(mode, example) : null;
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-selected',b.dataset.mode===mode));
 if (task && solvedSteps < 2) { renderReasoning(task); return; }
 const question=task ? task.story : mode==='mul'?'海绵宝宝每盘放 <b>'+size+'</b> 个蟹黄堡，摆满 <b>'+groups+'</b> 盘，一共有多少个蟹黄堡？':mode==='share'?'海绵宝宝做了 <b>'+total+'</b> 个蟹黄堡，平均分给 <b>'+groups+'</b> 位朋友，每人能分到几个？':'海绵宝宝有 <b>'+total+'</b> 个蟹黄堡，每盘装 <b>'+size+'</b> 个，能装满几盘？';
 const placed=mode==='share'?step*groups:step*size;
 const trayCount=mode==='group'?Math.max(1,step):groups;
 const trays=Array.from({length:trayCount},(_,i)=>{
 const n=mode==='share'?step:i<step?size:0;
 const label=mode==='share'?['派大星','章鱼哥','珊迪','蟹老板'][i]:mode==='group'&&!step?'准备装盘':'第 '+(i+1)+' 盘';
 return '<div class="tray-item"><div class="plate" aria-label="'+label+'有'+n+'个蟹黄堡">'+burger.repeat(n)+'</div><span class="tray-label">'+label+'</span></div>'}).join('');
 const status=mode==='mul'?'已摆 '+step+' 盘':'待分 '+(total-placed)+' 个';
 const stock=mode==='mul'?'<span class="meta">每盘 '+size+' 个</span>':burger.repeat(total-placed);
 const expr=mode==='mul'?size+' × '+groups:total+' ÷ '+(mode==='share'?groups:size);
 const ans=mode==='share'?size:mode==='group'?groups:total;
 const unit=mode==='group'?'盘':'个';
 const why=mode==='mul'?'每盘的个数 × 盘数 = 总个数':mode==='share'?'总个数 ÷ 份数 = 每份的个数':'总个数 ÷ 每份的个数 = 份数';
 const stepLabel=mode==='share'?'每人分一个':mode==='group'?'装满一盘':'摆一盘';
 const explanation=mode==='share'?'每轮给每人 1 个，'+size+' 轮后刚好分完，所以每人有 '+size+' 个。':mode==='group'?'每次从 '+total+' 个里拿出 '+size+' 个，刚好拿了 '+groups+' 次，所以能装满 '+groups+' 盘。':'把 '+groups+' 个 '+size+' 相加，'+Array(groups).fill(size).join(' + ')+' = '+total+'。';
 $('#lesson').innerHTML='<div class="stage"><div class="speech-wrap"><img class="speaker" alt="海绵宝宝说" src="assets/sponge.svg"><p class="speech">'+question+'</p></div><div class="stock"><span class="stock-label">'+status+'</span>'+stock+'</div><div class="trays">'+trays+'</div></div><div class="equation"><b>'+expr+' = '+(finished?ans:'？')+'</b><span>（'+unit+'）</span></div><div class="lesson-controls"><button class="btn yellow small" id="playLesson">'+icon(finished?'refresh':'play')+(finished?'再看一次':timer?'暂停动画':'播放动画')+'</button><button class="chip small" id="nextStep" '+(finished?'disabled':'')+'>'+stepLabel+'</button><button class="subtle right" id="changeExample">'+icon('refresh')+'换个例子</button></div><div class="lesson-explain"><b>'+why+'</b><p>'+(finished?explanation:mode==='share'?'想一想：每人每次都拿 1 个，怎样才能分得一样多？':mode==='group'?'试着每次装满一盘，数一数一共装了几盘。':'每盘的个数相同，看看几盘合起来一共有多少个。')+'</p></div>';
 $('#playLesson').onclick=()=>{if(timer){stop();renderLesson();return}if(finished)step=0;timer=setInterval(advance,950);advance()};
 $('#nextStep').onclick=()=>{stop();advance()};
 $('#changeExample').onclick=changeExample;
 if(task) $('#lesson').insertAdjacentHTML('afterbegin', '<div class="work-trail"><b>我的列式</b> '+ equationText(task.first) +'　'+ equationText(task.last) +'</div>');
}
function advance(){const {limit}=values();step=Math.min(step+1,limit);if(step===limit){stop();if(!saved.lessons.includes(mode)){saved.lessons.push(mode);save()}}renderLesson()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function goLesson(){modal.close();$('#classroom').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});document.querySelector('[aria-selected=true]').focus({preventScroll:true})}
$('#enterLesson').onclick=goLesson;
$('#homeNav').onclick=()=>{modal.close();window.scrollTo({top:0,behavior:'smooth'})};
renderLesson();

function openPanel(html){if(timer!==null){stop();renderLesson()}content.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0;document.body.style.overflow='hidden';const close=$('.close');if(close)close.onclick=()=>modal.close()}
modal.addEventListener('close',()=>{document.body.style.overflow='';document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.id==='homeNav'))});
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
function sectionTitle(name,ic,color){return '<div class="modal-top"><span class="tile-icon '+color+'">'+icon(ic)+'</span><h2>'+name+'</h2><button class="close" aria-label="关闭">×</button></div>'}
function navActive(id){document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.id===id))}
function book(){openPanel(sectionTitle('我的学习手册','book','lavender')+'<p class="modal-note">用同一桌蟹黄堡，读懂三种问法。</p><div class="book-card"><h3>× 求总数</h3><p>每盘 4 个，有 3 盘。一共有几个？</p><p><b>4 × 3 = 12（个）</b>，就是 4 + 4 + 4。</p></div><div class="book-card"><h3>÷ 求每份数</h3><p>12 个平均放进 3 个盘子，每盘几个？</p><p><b>12 ÷ 3 = 4（个）</b>，3 表示盘数。</p></div><div class="book-card"><h3>÷ 求份数</h3><p>有 12 个，每盘放 4 个，能装几盘？</p><p><b>12 ÷ 4 = 3（盘）</b>，4 表示每盘的个数。</p></div><div class="hint"><b>读题小窍门</b><p>先圈出问题，再找“总共有多少、分几份、每份多少”。想验算除法，就把每份数和份数乘起来，看能不能得到总数。</p></div><p class="modal-note">已看完 '+saved.lessons.length+' / 3 种演示 · 累计获得 '+saved.stars+' 颗海星</p><div class="form-actions"><button id="fromBook" class="btn yellow small">试一道应用题</button></div>');navActive('bookNav');$('#fromBook').onclick=()=>startQuiz(false)}
$('#bookNav').onclick=book;$('#guideOpen').onclick=book;

const pick=a=>a[Math.floor(Math.random()*a.length)];
const calc=(a,op,b)=>op==='×'?a*b:op==='÷'?a/b:op==='+'?a+b:a-b;
function part(a,op,b,unit,ask,hint){return {a,op,b,unit,ask,hint,result:calc(a,op,b)}}
function problem(kind,fixed=false){
 const n=fixed?4:pick([3,4,5,6,7]),k=fixed?6:pick([3,4,5,6,7,8]),t=n*k;
 const base={kind,title:'',text:'',parts:[]};
 if(kind==='basket' && fixed){
 base.title='派大星的野餐计划';base.text='派大星带了 5 盒蟹黄堡，每盒 6 个。现在改用野餐篮，每篮装 5 个，全部装完需要几个篮子？';
 base.parts=[part(5,'×',6,'个蟹黄堡','原来一共有几个蟹黄堡？','每盒一样多，先把 5 盒的蟹黄堡合起来。'),part(30,'÷',5,'个篮子','需要几个野餐篮？','每 5 个装成一篮，用上一步算出的总数来分。')];
 }else if(kind==='basket'){
 base.title='派大星的野餐计划';base.text='派大星准备了 '+t+' 个蟹黄堡，每个篮子装 '+k+' 个。他带了 '+(n+1)+' 个篮子，装完这些蟹黄堡需要几个篮子？';
 base.parts=[part(t,'÷',k,'个篮子','需要几个篮子？','总数是 '+t+' 个，每 '+k+' 个装成一篮。带来的篮子数只是备用条件。')];
 }else if(kind==='tickets'){
 base.title='水母乐园的门票';base.text='珊迪把 '+t+' 张门票平均装进 '+n+' 个信封，寄给不同的探险小队。每个信封里有几张门票？';
 base.parts=[part(t,'÷',n,'张','每个信封有几张门票？','已知总数和信封数，要找每一份有多少。')];
 }else if(kind==='lights'){
 base.title='海底音乐会';base.text='音乐会舞台挂了 '+n+' 串彩灯，每串有 '+k+' 盏。章鱼哥要把所有彩灯点亮，他需要点亮多少盏灯？';
 base.parts=[part(k,'×',n,'盏','一共有多少盏灯？','每串一样多，想一想 '+n+' 个 '+k+' 相加可以怎样写。')];
 }else if(kind==='shells'){
 const gift=pick([2,4,5,6]);base.title='珊迪的贝壳实验';base.text='珊迪捡到 '+(t+gift)+' 枚贝壳，先留下 '+gift+' 枚做实验，剩下的平均分给 '+n+' 位朋友。每位朋友得到几枚？';
 base.parts=[part(t+gift,'−',gift,'枚','还剩几枚可以分？','先从捡到的贝壳总数里，去掉留下做实验的。'),part(t,'÷',n,'枚','每位朋友分到几枚？','把上一步剩下的贝壳当作新的总数，平均分给 '+n+' 人。')];
 }else if(kind==='relay'){
 const add=pick([1,2])*k;base.title='水母接力赛';base.text='有 '+(t-add)+' 只水母在等候，又游来 '+add+' 只。每队有 '+k+' 只水母，可以组成几队？';
 base.parts=[part(t-add,'+',add,'只','现在一共有几只水母？','把原来等候的和后来游来的合起来。'),part(t,'÷',k,'队','可以组成几队？','队伍数还不知道，每凑齐 '+k+' 只就能组成一队。')];
 }else{
 base.title='蟹堡王的外卖单';
 const groups=n%2===0?n:n+1,all=groups*k;base.text='海绵宝宝做了 '+groups+' 盘蟹黄堡，每盘 '+k+' 个。两位送餐员平分全部蟹黄堡，每人送几个？';
 base.parts=[part(groups,'×',k,'个','先算一共有几个蟹黄堡。','每盘一样多，把盘数和每盘个数相乘。'),part(all,'÷',2,'个','每位送餐员要送几个？','把刚算出的总数平均分给两个人。')];
 }
 return base;
}
let quiz=[],index=0,checked=false,earned=0,needsReview=false,records=[];
function startQuiz(daily){const first=daily?'basket':pick(['basket','tickets','lights']);const rest=['basket','tickets','lights'].filter(k=>k!==first);quiz=[problem(first,daily),...rest.map(k=>problem(k)),problem('shells'),problem(pick(['relay','delivery']))];index=0;earned=0;records=[];showQuestion()}
function unitSelect(p,i){const pool=[...new Set([p.unit,...({basket:['个蟹黄堡','位'],tickets:['个信封','位'],lights:['串','场'],shells:['位','份'],relay:['只','队','个'],delivery:['盘','位']}[quiz[index].kind])])];pool.sort((a,b)=>a.localeCompare(b,'zh-CN'));return '<select class="unit-select" id="u'+i+'" aria-label="第'+(i+1)+'步的答案单位"><option value="">单位</option>'+pool.map(u=>'<option>'+u+'</option>').join('')+'</select>'}
function row(p,i){const opts=['×','÷','+','−'];return '<label class="form-label">'+(quiz[index].parts.length>1?'第 '+(i+1)+' 步 · ':'列算式 · ')+p.ask+'</label><div class="math-row"><input id="a'+i+'" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="第'+(i+1)+'步第一个数" placeholder="？"><select id="op'+i+'" aria-label="第'+(i+1)+'步运算符"><option value="">符号</option>'+opts.map(o=>'<option>'+o+'</option>').join('')+'</select><input id="b'+i+'" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="第'+(i+1)+'步第二个数" placeholder="？"><span>=</span><input id="r'+i+'" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="第'+(i+1)+'步得数" placeholder="？">'+unitSelect(p,i)+'</div>'}
function showQuestion(){
 checked=false;needsReview=false;const q=quiz[index];
 openPanel(sectionTitle('比奇堡趣味挑战','flag','peach')+'<div class="progress-row">'+quiz.map((_,i)=>'<span class="'+(i<index?'done':i===index?'now':'')+'"></span>').join('')+'</div><p class="meta">第 '+(index+1)+' / '+quiz.length+' 题 · '+(q.parts.length===2?'两步推理':'应用列式')+'</p><h3 class="task-title">'+q.title+'</h3><p class="problem">'+q.text+'</p><form id="answerForm">'+q.parts.map(row).join('')+'<div id="hint" class="hint" aria-live="polite"></div><div id="feedback" class="feedback" aria-live="polite"></div><div class="form-actions"><button type="submit" id="submit" class="btn yellow small">检查答案</button><button type="button" class="subtle" id="askHint">'+icon('bulb')+'想一想</button></div></form>');
 navActive('practiceNav');$('#askHint').onclick=()=>{$('#hint').innerHTML=q.parts.map((p,i)=>(q.parts.length>1?'第 '+(i+1)+' 步：':'')+p.hint).join('<br>');needsReview=true};$('#answerForm').onsubmit=e=>{e.preventDefault();if(checked){index++;if(index===quiz.length)finishQuiz();else showQuestion()}else checkAnswer()};
}
function checkAnswer(){
 const q=quiz[index],fb=$('#feedback');let msg='';
 for(const [i,p] of q.parts.entries()){
 const a=$('#a'+i).value.trim(),b=$('#b'+i).value.trim(),r=$('#r'+i).value.trim(),op=$('#op'+i).value,u=$('#u'+i).value;
 const prefix=q.parts.length>1?'第 '+(i+1)+' 步：':'';
 if(![a,b,r].every(v=>/^\d+$/.test(v))||!op||!u){msg=prefix+'请填好两个数、运算符、得数和单位，再来检查。';break}
 const order=Number(a)===p.a && Number(b)===p.b;
 const swap=(op==='×'||op==='+') && Number(a)===p.b && Number(b)===p.a;
 if(op!==p.op||(!order&&!swap)){msg=prefix+p.hint+(op==='÷'&&p.op==='÷'?' 除法要把准备分的总数写在前面。':'');needsReview=true;break}
 if(Number(r)!==p.result){msg=prefix+'运算和数量都选对了。再算一算 '+a+' '+op+' '+b+' 等于多少。';needsReview=true;break}
 if(u!==p.unit){msg=prefix+'算式对了！再读问题：“'+p.ask+'” 答案应该用什么单位？';needsReview=true;break}
 }
 if(msg){fb.className='feedback bad';fb.textContent=msg;return}
 checked=true;const key=q.title+q.text;let reward='';
 if(!saved.won.includes(key)){saved.won.push(key);saved.stars++;earned++;reward='获得 1 颗海星！';save()}
 records.push({title:q.title,review:needsReview,eq:q.parts.map(p=>p.a+' '+p.op+' '+p.b+' = '+p.result+'（'+p.unit+'）').join('，')});
 fb.className='feedback ok';fb.innerHTML='<b>答对了！'+reward+'</b><p>'+q.parts.map(p=>p.hint+' '+p.a+' '+p.op+' '+p.b+' = '+p.result+'（'+p.unit+'）。').join('<br>')+'</p>';
 document.querySelectorAll('#answerForm input,#answerForm select').forEach(el=>el.disabled=true);
 $('#askHint').hidden=true;$('#submit').textContent=index===quiz.length-1?'查看本轮收获':'下一题';
}
function finishQuiz(){openPanel(sectionTitle('本轮探险完成','trophy','peach')+'<div class="summary"><svg class="big-star"><use href="#star"/></svg><h3>完成了 '+quiz.length+' 道应用题！</h3><p>本轮新增 '+earned+' 颗海星，累计 '+saved.stars+' 颗。</p></div><h3 class="task-title">回看我的算式</h3><ol class="review-list">'+records.map(r=>'<li><b>'+r.title+'</b>'+(r.review?' · 可以再练练':'')+'<br>'+r.eq+'</li>').join('')+'</ol><div class="form-actions"><button class="btn yellow small" id="again">生成新一组</button><button class="chip" id="continueMixed">进阶挑战 · 独立列式</button><button class="chip" id="returnLesson">回到课堂</button></div>');$('#again').onclick=()=>startQuiz(false);$('#returnLesson').onclick=goLesson;$('#continueMixed').onclick=startMixedQuiz}
$('#practiceNav').onclick=()=>startQuiz(false);$('#dailyStart').onclick=()=>startQuiz(true);
