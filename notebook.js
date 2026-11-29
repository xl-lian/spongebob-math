'use strict';

const notebookPrefix = 'bikini-math-mistake-v1:';
const reviewDelay = 48 * 60 * 60 * 1000;
const sessionNotes = new Map();
let notebookWritable = true;
let notebookWakeup = null;

function noteKey(question) {
  return notebookPrefix + question.text;
}

function isStoredQuestion(q) {
  const plain = value => typeof value === 'string' && value.length > 0 &&
    value.length < 1200 && !/[<>&]/.test(value);
  const positive = n => Number.isInteger(n) && n > 0 && n <= 99;
  return q && [q.title,q.text,q.unit].every(plain) && Array.isArray(q.scenes) &&
    q.scenes.length > 0 && q.scenes.length <= 2 && q.scenes.every(s => s &&
      ['collect','share','pack'].includes(s.action) && positive(s.groups) && positive(s.size) &&
      [s.item,s.measure,s.container,s.caption].every(plain));
}

function readNotes() {
  const notes = new Map(sessionNotes);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(notebookPrefix) || sessionNotes.has(key)) continue;
      try {
        const record = JSON.parse(localStorage.getItem(key));
        if (record && isStoredQuestion(record.question) && key === noteKey(record.question) &&
            Array.isArray(record.firstLines) && record.firstLines.every(line => Array.isArray(line) && line.length === 4) &&
            Number.isFinite(record.dueAt)) notes.set(key, record);
      } catch { /* Ignore a damaged entry while keeping other questions available. */ }
    }
  } catch { notebookWritable = false; }
  return [...notes.values()];
}

function writeNote(record) {
  const key = noteKey(record.question);
  try {
    localStorage.setItem(key, JSON.stringify(record));
    sessionNotes.delete(key);
    notebookWritable = true;
  } catch {
    sessionNotes.set(key, record);
    notebookWritable = false;
  }
  updateNotebookBadge();
}

function rememberMistake(question, lines, unit, now = Date.now()) {
  const existing = readNotes().find(n => n.question.text === question.text);
  if (existing && !existing.mastered) return;
  const record = existing || {question, firstLines:lines, firstUnit:unit, firstSeen:now};
  writeNote({...record, dueAt:now + reviewDelay, mastered:false});
}

function settleReview(question, scheduledAt, independent, now = Date.now()) {
  const entry = readNotes().find(n => n.question.text === question.text);
  // Another tab may have finished this same scheduled review.
  if (!entry || entry.mastered || entry.dueAt !== scheduledAt || scheduledAt > now) return;
  writeNote({...entry, mastered:independent, dueAt:independent ? scheduledAt : now + reviewDelay});
}

function dueNotes(now = Date.now()) {
  return readNotes().filter(n => !n.mastered && n.dueAt <= now);
}

function updateNotebookBadge() {
  const badge = $('#notebookStatus');
  if (!badge) return;
  const entries = readNotes();
  const count = entries.filter(n => !n.mastered && n.dueAt <= Date.now()).length;
  badge.textContent = count ? '有 ' + count + ' 道题可以复习' :
    entries.length ? '已收录 ' + entries.length + ' 道题' : '列错的原题，两天后再练';
}

function stopNotebookWakeup() {
  clearTimeout(notebookWakeup);
  notebookWakeup = null;
}

function showNotebook() {
  stopNotebookWakeup();
  stopMixedAnimation();
  const now = Date.now();
  const entries = readNotes().sort((a,b) => Number(a.mastered) - Number(b.mastered) || a.dueAt - b.dueAt);
  const due = entries.filter(n => !n.mastered && n.dueAt <= now);
  const waiting = entries.filter(n => !n.mastered && n.dueAt > now);
  openPanel(sectionTitle('我的错题本','book','peach') +
    '<p class="modal-note">进阶挑战中列错的原题，会在 48 小时后开放复习。</p>' +
    '<div class="notebook-counts"><b>' + due.length + ' 道待复习</b><span>' +
    waiting.length + ' 道等待中</span><span>' + entries.filter(n=>n.mastered).length + ' 道已掌握</span></div>' +
    '<div id="notebookEntries"></div><div class="form-actions">' +
    (due.length ? '<button class="btn yellow small" id="startReview">打乱顺序，独立重做</button>' : '') +
    '<button class="chip" id="exportNotebook" ' + (entries.length ? '' : 'disabled') + '>导出 Word</button>' +
    '<button class="chip" id="notebookPractice">去做进阶挑战</button></div>' +
    '<p id="wordStatus" class="modal-note" role="status"></p>' +
    '<p class="modal-note">' + (notebookWritable ? '记录保存在当前设备的这个浏览器里。' :
    '浏览器未允许保存，当前记录只能在本次打开期间使用。') + '</p>');
  const container = $('#notebookEntries');
  if (!entries.length) container.textContent = '这里还没有错题。做进阶挑战时，列错的算式会自动记在这里。';
  entries.forEach(entry => {
    const detail = document.createElement('details');
    const heading = document.createElement('summary');
    const time = new Date(entry.dueAt).toLocaleString('zh-CN', {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
    heading.textContent = entry.question.title + ' · ' + (entry.mastered ? '已掌握' : entry.dueAt <= now ? '可以复习' : time + ' 可复习');
    const story = document.createElement('p');
    story.textContent = entry.question.text;
    detail.append(heading, story);
    if (entry.mastered) {
      const prior = document.createElement('p');
      prior.textContent = '第一次的算式：' + entry.firstLines.map(line => line.slice(0,3).join(' ') + ' = ' + line[3]).join('，') + '（' + entry.firstUnit + '）';
      detail.append(prior);
    }
    container.append(detail);
  });
  navActive('practiceNav');
  if (due.length) $('#startReview').onclick = () => {
    const original = dueNotes().sort((a,b) => a.firstSeen - b.firstSeen);
    const ready = shuffleQuestions(original);
    if (ready.length > 1 && ready.every((note,i) => note === original[i])) ready.push(ready.shift());
    if (!ready.length) {showNotebook();return}
    stopNotebookWakeup();
    beginMixedRound(ready.map(n=>n.question), new Map(ready.map(n=>[n.question.text,n.dueAt])));
  };
  const exportButton = $('#exportNotebook');
  const exportStatus = $('#wordStatus');
  exportButton.onclick = async () => {
    if (exportButton.disabled) return;
    exportButton.disabled = true;
    exportStatus.textContent = '正在整理 ' + entries.length + ' 道原题…';
    try {
      await downloadNotebookWord(entries);
      exportStatus.textContent = '已生成 ' + entries.length + ' 道题的 Word 练习纸，可在下载列表中打开打印。';
    } catch {
      exportStatus.textContent = '导出未完成，请检查网络后重试。';
    } finally {
      exportButton.disabled = false;
    }
  };
  $('#notebookPractice').onclick = startMixedQuiz;
  if (waiting.length) notebookWakeup = setTimeout(() => {
    if (modal.open && $('#notebookEntries')) showNotebook();
  }, waiting[0].dueAt - now + 20);
}

$('#notebookOpen').onclick = showNotebook;
modal.addEventListener('close',stopNotebookWakeup);
window.addEventListener('focus',updateNotebookBadge);
window.addEventListener('storage',event => {
  if (!event.key || event.key.startsWith(notebookPrefix)) {
    updateNotebookBadge();
    if (modal.open && $('#notebookEntries')) showNotebook();
  }
});
updateNotebookBadge();
