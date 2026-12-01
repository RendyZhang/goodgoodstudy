import { questions } from './questions.mjs';

const key = 'goodgoodstudy:sentence-records:v1';
const language = {'zh-sentence':'语文','en-sentence':'英语'};
const e = (value) => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getRecords = () => {
  try {
    const saved=JSON.parse(localStorage.getItem(key)??'[]');
    return Array.isArray(saved) ? saved.filter(item=>item && Object.hasOwn(questions,item.lab) && questions[item.lab][item.index] && typeof item.correct==='boolean') : [];
  } catch {return [];}
};
function save(lab,index,correct) {
  const records=getRecords();
  records.push({lab,index,correct});
  try {localStorage.setItem(key,JSON.stringify(records.slice(-400)));return true;}
  catch {return false;}
}

export function mountExercise(root,lab) {
  const all=questions[lab];
  const topics=[...new Set(all.map(q=>q.topic))];
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const specified=params.get('question');
  const requestedTopic=params.get('topic');
  const reviewIndex=/^\d+$/.test(specified??'')&&all[Number(specified)] ? Number(specified) : null;
  let topic=reviewIndex!==null ? all[reviewIndex].topic : topics.includes(requestedTopic) ? requestedTopic : '';
  let index=reviewIndex??(topic ? all.findIndex(q=>q.topic===topic) : 0);
  let selected=[],checked=false;
  root.innerHTML=`<section class="panel exercise"><label class="field">训练主题<select>${['',...topics].map(v=>`<option value="${v}">${v||'全部题目'}</option>`).join('')}</select></label><div class="question"></div><div class="feedback" role="status" aria-live="polite"></div></section>`;
  const selector=root.querySelector('select'), body=root.querySelector('.question'), feedback=root.querySelector('.feedback');
  selector.value=topic;
  const question=()=>all[index];
  const available=()=>all.flatMap((q,i)=>!topic||q.topic===topic?[i]:[]);
  const answerText=(q)=>q.tokens?q.order.map(i=>q.tokens[i]).join(lab==='zh-sentence'?'':' '):q.choices[q.answer];
  const token=(i,where)=>`<button class="token" type="button" draggable="${!checked}" data-token="${i}" data-where="${where}" ${checked?'disabled':''}>${e(question().tokens[i])}</button>`;

  function drawOptions() {
    const q=question(), board=body.querySelector('.board');
    if (q.tokens) {
      board.innerHTML=`<p class="meta">你的句子</p><div class="tray" data-drop="sentence" aria-label="你的句子">${selected.length ? selected.map(i=>token(i,'sentence')).join('') : '<p>点击或拖入词块。</p>'}</div><p class="meta">可选词块</p><div class="tray" data-drop="bank" aria-label="可选词块">${q.tokens.map((_,i)=>selected.includes(i)?'':token(i,'bank')).join('') || '<p>词块已全部放入句子。</p>'}</div>`;
    } else {
      board.innerHTML=`<div class="choice-list" role="group" aria-label="选择答案">${q.choices.map((v,i)=>`<button class="choice" type="button" data-choice="${i}" aria-pressed="${selected[0]===i}" ${checked?'disabled':''}>${e(v)}</button>`).join('')}</div>`;
    }
    body.querySelector('[data-action="check"]').disabled=checked||selected.length!==(q.tokens?.length??1);
    body.querySelector('[data-action="clear"]').disabled=!checked&&!selected.length;
  }

  function drawQuestion() {
    const set=available();
    const q=question();
    body.innerHTML=`<p class="meta">${q.topic} · 第 ${set.indexOf(index)+1} / ${set.length} 题</p><h2 class="prompt" tabindex="-1">${e(q.prompt)}</h2><div class="board"></div><div class="actions"><button class="button primary" type="button" data-action="check">检查答案</button><button class="button" type="button" data-action="clear">重做本题</button><button class="button" type="button" data-action="hint">提示</button><button class="button" type="button" data-action="next" ${set.length<=1?'disabled':''}>下一题</button></div>`;
    drawOptions();
  }

  function reset() {
    selected=[];checked=false;feedback.className='feedback';feedback.textContent='';drawQuestion();
  }

  function move(i,to,before=null) {
    if (checked || !question().tokens?.[i] || i===before) return;
    selected=selected.filter(v=>v!==i);
    if (to==='sentence') {
      const position=selected.indexOf(before);
      selected.splice(position<0?selected.length:position,0,i);
    }
    drawOptions();
    const from=to==='sentence'?'bank':'sentence';
    (body.querySelector(`[data-where="${from}"]`)??body.querySelector('[data-action="check"]')).focus({preventScroll:true});
  }

  selector.addEventListener('change', () => {topic=selector.value;index=available()[0];reset();});
  body.addEventListener('click', (event) => {
    const control=event.target.closest('button');
    if (!control) return;
    if (control.dataset.token!==undefined) {move(Number(control.dataset.token),control.dataset.where==='bank'?'sentence':'bank');return;}
    if (control.dataset.choice!==undefined) {
      selected=[Number(control.dataset.choice)];drawOptions();body.querySelector(`[data-choice="${selected[0]}"]`).focus({preventScroll:true});return;
    }
    const action=control.dataset.action;
    if(action==='clear') {reset();body.querySelector('.prompt').focus();}
    if(action==='next') {const list=available();index=list[(list.indexOf(index)+1)%list.length];reset();body.querySelector('.prompt').focus();}
    if(action==='hint'&&!checked) {feedback.className='feedback';feedback.textContent=question().note;}
    if(action==='check'&&!checked) {
      const q=question();
      const correct=q.tokens ? q.order.length===selected.length&&q.order.every((v,i)=>selected[i]===v) : selected[0]===q.answer;
      checked=true;
      const saved=save(lab,index,correct);
      feedback.className=`feedback ${correct?'good':'bad'}`;
      feedback.innerHTML=`<p><strong>${correct?'答对了！':'再想一想。'}</strong> ${correct?'':`参考答案 ${e(answerText(q))}`}</p><p>${e(q.note)}</p>${saved?'':'<p>浏览器无法保存本题记录。</p>'}`;
      drawOptions();body.querySelector('[data-action="clear"]').focus({preventScroll:true});
    }
  });
  body.addEventListener('dragstart',event=>{
    const item=event.target.closest('[data-token]');
    if(!item||!event.dataTransfer) return;
    event.dataTransfer.setData('application/x-learning-token',item.dataset.token);
    event.dataTransfer.effectAllowed='move';
  });
  body.addEventListener('dragover',event=>{
    const tray=event.target.closest('[data-drop]');
    if(!tray||!event.dataTransfer?.types.includes('application/x-learning-token'))return;
    event.preventDefault();tray.classList.add('over');
  });
  body.addEventListener('dragleave',event=>{
    const tray=event.target.closest('[data-drop]');if(tray&&!tray.contains(event.relatedTarget))tray.classList.remove('over');
  });
  body.addEventListener('drop',event=>{
    const tray=event.target.closest('[data-drop]');
    if(!tray||!event.dataTransfer)return;
    event.preventDefault();tray.classList.remove('over');
    const value=event.dataTransfer.getData('application/x-learning-token');
    const target=event.target.closest('[data-token]');
    if(/^\d+$/.test(value))move(Number(value),tray.dataset.drop,target?Number(target.dataset.token):null);
  });
  body.addEventListener('dragend',()=>body.querySelectorAll('.over').forEach(tray=>tray.classList.remove('over')));
  reset();
}

export function renderRecords(root) {
  const history=getRecords();
  const recent=new Map();
  for (const item of [...history].reverse()) {
    const key=`${item.lab}/${item.index}`;
    if (!recent.has(key)) recent.set(key,item);
  }
  const mistakes=[...recent.values()].filter(item=>!item.correct);
  root.innerHTML=`<section class="panel"><h2>语文与英语练习</h2><p>已作答 ${history.length} 次 · 答对 ${history.filter(r=>r.correct).length} 次</p><h2>待复习的题目</h2>${mistakes.length?`<ul class="records-list">${mistakes.map(r=>`<li><a class="text-link" href="#lab/${r.lab}?question=${r.index}">${e(questions[r.lab][r.index].prompt)}</a><span>${language[r.lab]} · ${questions[r.lab][r.index].topic}</span></li>`).join('')}</ul>`:'<p class="meta">暂无待复习题目。</p>'}</section>`;
}
