'use strict';

function scene(action, groups, size, item, measure, container, caption) {
  return { action, groups, size, item, measure, container, caption };
}

function mixedRound() {
  const [stalls, strands] = pick([[4,6],[5,7],[6,4]]);
  const [letters, shells] = pick([[3,9],[4,7],[5,6]]);
  const [boats, seats] = pick([[4,6],[5,7],[6,4]]);
  const [pans, perPan, perBox] = pick([[4,6,8],[6,6,9],[4,8,4]]);
  const boxes = pans * perPan / perBox;
  const [teams, tickets, selected] = pick([[5,6,2],[6,4,3],[4,8,2]]);
  const [baskets, perBasket, friends] = pick([[6,4,3],[4,6,3],[6,6,4]]);
  const total = baskets * perBasket;
  const questions = [
    {title:'比奇堡夜市', text:'夜市开了 '+stalls+' 个摊位，每个摊位挂了 '+strands+' 串灯。仓库里还放着 2 串备用灯。摊位上一共挂了几串灯？', unit:'串',
     scenes:[scene('collect',stalls,strands,'🏮','串','摊位','只数挂在摊位上的灯，每个摊位的灯串一样多。')]},
    {title:'珊迪的海底来信', text:'珊迪要寄出 '+letters+' 封信。她把 '+letters*shells+' 枚贝壳全部装进信封，让每封信里的贝壳一样多。一封信里有几枚贝壳？', unit:'枚',
     scenes:[scene('share',letters,shells,'🐚','枚','信封','信封数已经知道。每轮信封里各放一枚，看看每封能装几枚。')]},
    {title:'水母湾的小船', text:'有 '+boats*seats+' 只水母排队去看表演，每条船正好坐 '+seats+' 只。所有水母一起出发，需要几条船？', unit:'条',
     scenes:[scene('pack',boats,seats,'🪼','只','船','每坐满一条船，就数一条。最后要数的是船。')]},
    {title:'蟹堡王的午餐车', text:'餐车上有 '+pans+' 盘蟹黄堡，每盘 '+perPan+' 个。海绵宝宝把它们全部装盒，每盒装 '+perBox+' 个。要用几个盒子？', unit:'盒',
     scenes:[scene('collect',pans,perPan,'🍔','个','盘','把各盘的蟹黄堡合起来，才能知道要装的总数。'),scene('pack',boxes,perBox,'🍔','个','盒','蟹黄堡总数没变。每装满一盒，就多用一个盒子。')]},
    {title:'章鱼哥的演出票', text:'有 '+teams*tickets+' 张演出票，分给 '+teams+' 支小队，每队拿的一样多。派大星替其中 '+selected+' 支队领票，他要领走几张？', unit:'张',
     scenes:[scene('share',teams,tickets,'🎟️','张','队','先把票一轮一轮发给各队，找出一队的票数。'),scene('collect',selected,tickets,'🎟️','张','队','现在只合计派大星代领的这些队。')]},
    {title:'海边的野餐布', text:'朋友们带来了 '+baskets+' 篮草莓，每篮 '+perBasket+' 颗。'+friends+' 位朋友吃光所有草莓，每人吃的一样多。每人吃了几颗？', unit:'颗',
     scenes:[scene('collect',baskets,perBasket,'🍓','颗','篮','先数清所有篮子里一共有多少颗草莓。'),scene('share',friends,total/friends,'🍓','颗','人','给每人一轮一颗，直到把刚才的总数分完。')]}
  ];
  return shuffleQuestions(questions);
}

function shuffleQuestions(items) {
  const questions = items.slice();
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions;
}

function sceneEquation(s) {
  const total = s.groups * s.size;
  if (s.action === 'collect') return [s.groups, '×', s.size, total];
  return s.action === 'share' ? [total,'÷',s.groups,s.size] : [total,'÷',s.size,s.groups];
}

function solutions(q) {
  const main = q.scenes.map(sceneEquation);
  const plans = [main];
  if (main.length === 2) {
    const [a,op,b] = main[0], [,next,,answer] = main[1];
    const c = next === '×' ? q.scenes[1].groups : main[1][2];
    // Regroup exact integer factors when a child groups the containers first.
    if (op === '×' && next === '÷') {
      for (const [x,y] of [[a,b],[b,a]]) {
        if (x % c === 0) plans.push([[x,'÷',c,x/c],[x/c,'×',y,answer]]);
        if (c % x === 0) plans.push([[c,'÷',x,c/x],[y,'÷',c/x,answer]]);
      }
    }
    if (op === '÷' && next === '×' && b % c === 0) {
      plans.push([[b,'÷',c,b/c],[a,'÷',b/c,answer]]);
    }
    if (op === '÷' && next === '×') plans.push([[a,'×',c,a*c],[a*c,'÷',b,answer]]);
  }
  return plans;
}
function matchesLine(input, expected) {
  const [a,op,b,result] = expected;
  return input[1] === op && input[3] === result &&
    ((input[0] === a && input[2] === b) || (op === '×' && input[0] === b && input[2] === a));
}

// A wrong intermediate result can be carried into an otherwise valid next step.
function matchesSetup(lines, plan) {
  if (lines.length !== plan.length) return false;
  return plan.every(([a, op, b, result], i) => {
    const candidates = [[a, op, b, result]];
    if (i > 0) {
      const expectedPrior = plan[i-1][3], actualPrior = lines[i-1][3];
      if (a === expectedPrior) candidates.push([actualPrior, op, b, result]);
      if (b === expectedPrior) candidates.push([a, op, actualPrior, result]);
    }
    const [left, operator, right] = lines[i];
    return candidates.some(c => matchesLine([left, operator, right, result], c));
  });
}

let reviewSchedule = null;
let mixedQuestions = [], mixedIndex = 0, mixedReviewed = false, mixedTimer = null;
function stopMixedAnimation(){clearInterval(mixedTimer);mixedTimer=null}
modal.addEventListener('close',stopMixedAnimation);

function startMixedQuiz() {
  beginMixedRound(mixedRound(), null);
}
function beginMixedRound(questions, schedule) {
  stopMixedAnimation();
  stopNotebookWakeup();
  reviewSchedule = schedule;
  mixedQuestions=questions; mixedIndex=0; earned=0; records=[];
  showMixedQuestion();
}
function mixedInputRow(number) {
  const numberInput=(field,label)=>'<input name="'+field+'" aria-label="算式'+number+label+'" inputmode="numeric" autocomplete="off" pattern="[0-9０-９]+" maxlength="3" required placeholder="？">';
  return '<div class="math-row mixed-row">'+numberInput('left','第一个数')+
    '<select name="operator" aria-label="算式'+number+'运算符" required><option value="">符号</option><option>+</option><option>−</option><option>×</option><option>÷</option></select>'+
    numberInput('right','第二个数')+'<span>=</span>'+numberInput('answer','得数')+'</div>';
}

function showMixedQuestion() {
  stopMixedAnimation();mixedReviewed=false;
  const q=mixedQuestions[mixedIndex];
  const units=['个','张','颗','枚','盒','条','串','盘','队','位','只'];
  openPanel(sectionTitle(reviewSchedule ? '错题重做 · 独立列式' : '进阶挑战 · 独立列式','flag','lavender')+
    '<div class="progress-row">'+mixedQuestions.map((_,i)=>'<span class="'+(i<mixedIndex?'done':i===mixedIndex?'now':'')+'"></span>').join('')+'</div>'+
    '<p class="meta">第 '+(mixedIndex+1)+' / '+mixedQuestions.length+' 题</p><h3 class="task-title">'+q.title+'</h3><p class="problem">'+q.text+'</p>'+
    '<form id="mixedForm"><h3 class="form-label">我的算式</h3><div id="mixedRows">'+mixedInputRow(1)+'</div>'+
    '<button type="button" class="subtle" id="toggleLine">＋ 加一行算式</button>'+
    '<label class="form-label">最后答案的单位　<select id="mixedUnit" class="unit-select" required><option value="">请选择</option>'+units.map(u=>'<option>'+u+'</option>').join('')+'</select></label>'+
    '<div class="form-actions"><button class="btn yellow small" type="submit">检查我的算式</button></div></form>'+
    '<div id="mixedFeedback" role="status"></div><section id="mixedFilm" hidden></section>');
  navActive('practiceNav');
  $('#toggleLine').onclick=()=>{
    const rows=$('#mixedRows');
    if(rows.children.length===1) rows.insertAdjacentHTML('beforeend',mixedInputRow(2));
    else rows.lastElementChild.remove();
    $('#toggleLine').textContent=rows.children.length===1?'＋ 加一行算式':'收起第二行';
  };
  $('#mixedForm').onsubmit=e=>{
    e.preventDefault();
    const lines=Array.from(document.querySelectorAll('.mixed-row'),row=>{
      const num=name=>Number(row.querySelector('[name="'+name+'"]').value.normalize('NFKC'));
      return [num('left'),row.querySelector('select').value,num('right'),num('answer')];
    });
    const plans = solutions(q);
    const setupOK = plans.some(plan => matchesSetup(lines, plan));
    const firstAttempt = !mixedReviewed;
    const planOK=plans.some(plan=>plan.length===lines.length && plan.every((p,i)=>matchesLine(lines[i],p)));
    const correct=planOK && $('#mixedUnit').value===q.unit;
    stopMixedAnimation();
    if(!correct){
      if (firstAttempt && reviewSchedule) settleReview(q, reviewSchedule.get(q.text), false);
      if (firstAttempt && !reviewSchedule && !setupOK) rememberMistake(q, lines, $('#mixedUnit').value);
      mixedReviewed=true;
      $('#mixedFeedback').className='feedback bad';
      $('#mixedFeedback').textContent=planOK?'算式对了。看完动画，想一想最后数的是什么。':'跟着海绵宝宝看看题里的数量怎样变化，再试一次。';
      if (firstAttempt && !reviewSchedule && !setupOK) {
        $('#mixedFeedback').textContent += notebookWritable ? ' 这道题已记入错题本。' : ' 已暂存在本次错题本，浏览器未允许长期保存。';
      }
      playMixedFilm(q);
      return;
    }
    if (firstAttempt && reviewSchedule) settleReview(q, reviewSchedule.get(q.text), true);
    $('#mixedFilm').hidden=true;
    const key=q.title+q.text;
    if(!saved.won.includes(key)){saved.won.push(key);saved.stars++;earned++;save()}
    records.push({title:q.title,review:mixedReviewed,eq:lines.map(line=>line.slice(0,3).join(' ')+' = '+line[3]).join('，')+'（'+q.unit+'）'});
    $('#mixedForm').hidden=true;
    $('#mixedFeedback').className='feedback ok';
    $('#mixedFeedback').innerHTML='<b>答对了！</b><p>'+records.at(-1).eq+'</p><button class="btn yellow small" id="mixedNext">'+(mixedIndex===mixedQuestions.length-1?'查看本轮收获':'下一题')+'</button>';
    $('#mixedNext').onclick=()=>{mixedIndex++;if(mixedIndex===mixedQuestions.length)finishMixed();else showMixedQuestion()};
    $('#mixedNext').focus();
  };
}

function filmFrames(q) {
  const frames=[];
  q.scenes.forEach(s=>{
    const limit=s.action==='share'?s.size:s.groups;
    for(let n=0;n<=limit;n++) frames.push({s,n,limit});
  });
  return frames;
}
function playMixedFilm(q) {
  const film=$('#mixedFilm'), frames=filmFrames(q);
  let position=0;
  film.hidden=false;
  film.innerHTML='<h3>'+icon('tv')+' 海绵宝宝讲一讲</h3><div id="filmFrame"></div><div class="form-actions"><button type="button" class="chip" id="filmPlay"></button><button type="button" class="subtle" id="filmStep">看下一步</button><button type="button" class="subtle" id="filmRetry">回去改算式</button></div>';
  function paint(){
    const {s,n,limit}=frames[position], remainder=s.groups*s.size-(s.action==='share'?n*s.groups:n*s.size);
    const groups=s.action==='share'?s.groups:n;
    const count=s.action==='share'?n:s.size;
    const [a,op,b,r]=sceneEquation(s);
    const resultUnit=s.action==='pack'?(s.container==='船'?'条':'盒'):s.measure;
    const stock=s.action==='collect'?'已经合计 '+(s.groups*s.size-remainder)+' '+s.measure:'还剩 '+remainder+' '+s.measure;
    const tiles=Array.from({length:groups},(_,i)=>'<div class="film-tray"><span aria-hidden="true">'+s.item.repeat(count)+'</span><b>'+s.container+' '+(i+1)+' · '+count+' '+s.measure+'</b></div>').join('');
    $('#filmFrame').innerHTML='<p>'+s.caption+'</p><div class="film-stock">'+stock+'</div><div class="film-trays">'+tiles+'</div>'+
      (n===limit?'<p class="work-trail">'+a+' '+op+' '+b+' = '+r+'（'+resultUnit+'）</p>':'');
    $('#filmPlay').textContent=position===frames.length-1?'重播':mixedTimer?'暂停':'播放';
    $('#filmStep').disabled=position===frames.length-1;
  }
  function next(){position=Math.min(position+1,frames.length-1);if(position===frames.length-1)stopMixedAnimation();paint()}
  function run(){stopMixedAnimation();mixedTimer=setInterval(next,1000);paint()}
  $('#filmPlay').onclick=()=>{if(mixedTimer){stopMixedAnimation();paint()}else{if(position===frames.length-1)position=0;run()}};
  $('#filmStep').onclick=()=>{stopMixedAnimation();next()};
  $('#filmRetry').onclick=()=>{stopMixedAnimation();film.hidden=true;$('#mixedRows input').focus()};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)paint();else run();
  film.scrollIntoView({block:'nearest'});
}

function finishMixed() {
  openPanel(sectionTitle(reviewSchedule ? '本次错题复习完成' : '独立列式挑战完成','trophy','peach')+
    '<div class="summary"><h3>完成了 '+records.length+' 道混合应用题</h3><p>独立答对 '+records.filter(r=>!r.review).length+' 道，本轮新增 '+earned+' 颗海星。</p></div>'+
    '<ol class="review-list">'+records.map(r=>'<li><b>'+r.title+'</b> · '+(r.review?'看动画后答对':'独立答对')+'<br>'+r.eq+'</li>').join('')+
    '</ol>' + (reviewSchedule ? '<p class="modal-note">独立答对的题已标为掌握，需要讲解的题将在 48 小时后再练。</p>' : '') +
    '<div class="form-actions"><button class="btn yellow small" id="mixedBook">我的错题本</button><button class="chip" id="mixedAgain">再来一组进阶题</button><button class="chip" id="mixedHome">回到课堂</button></div>');
  $('#mixedBook').onclick=showNotebook;
  $('#mixedAgain').onclick=startMixedQuiz;$('#mixedHome').onclick=goLesson;
}

function chooseChallenge(){
  openPanel(sectionTitle('比奇堡趣味挑战','flag','peach')+
    '<div class="book-card"><h3>应用题练习</h3><p>跟着小问题练习列式，共 5 题。</p><button class="btn yellow small" id="guidedStart">开始练习</button></div>'+
    '<div class="book-card"><h3>进阶挑战 · 独立列式</h3><p>6 道混合应用题，自选算式和步数。遇到困难时，海绵宝宝会带你回看故事。</p><button class="btn coral small" id="advancedStart">进入进阶挑战</button> <button class="chip" id="practiceBook">我的错题本</button></div>');
  navActive('practiceNav');$('#guidedStart').onclick=()=>startQuiz(false);$('#advancedStart').onclick=startMixedQuiz;$('#practiceBook').onclick=showNotebook;
}
$('#practiceNav').onclick=chooseChallenge;
$('#mixedEntry').onclick=startMixedQuiz;
