import { questions } from './questions.mjs';
import {createPractice,requestedPracticeQuestion} from './practice.mjs';

const key = 'goodgoodstudy:sentence-records:v1';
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

export function sentenceResults(lab) {
  const results=new Map();
  for(const item of getRecords()) {
    if(item.lab===lab) results.set(Number(item.index),item.correct?'correct':'incorrect');
  }
  return results;
}

export function mountExercise(root,lab,params) {
  const all=questions[lab];
  const topics=[...new Set(all.map(q=>q.topic))];
  const requestedTopic=params.get('topic');
  const reviewIndex=requestedPracticeQuestion(params.get('question'),all.length);
  let topic=reviewIndex!==null ? all[reviewIndex].topic : topics.includes(requestedTopic) ? requestedTopic : '';
  let index=reviewIndex??(topic ? all.findIndex(q=>q.topic===topic) : 0);
  let reviewing=false;
  const practice=createPractice(sentenceResults(lab));
  let selected=[],checked=false;
  root.innerHTML=`<section class="panel exercise"><label class="field">训练主题<select>${['',...topics].map(v=>`<option value="${v}">${v||'全部题目'}</option>`).join('')}</select></label><div class="question"></div><div class="feedback" role="status" aria-live="polite"></div><details class="result practice-reference" hidden><summary>查看参考解析</summary><div></div></details></section>`;
  const selector=root.querySelector('select'), body=root.querySelector('.question'), feedback=root.querySelector('.feedback');
  const reference=root.querySelector('.practice-reference');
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
    const showSummary=reviewing||index===set.at(-1);
    body.innerHTML=`<p class="meta">${q.topic} · 第 ${set.indexOf(index)+1} / ${set.length} 题</p><h2 class="prompt" tabindex="-1">${e(q.prompt)}</h2><div class="board"></div><div class="actions"><button class="button primary" type="button" data-action="check">检查答案</button><button class="button" type="button" data-action="clear">重做本题</button><button class="button" type="button" data-action="hint">提示</button><button class="button" type="button" data-action="next">${showSummary?'查看结果':'下一题'}</button></div>`;
    drawOptions();
  }

  function clearFeedback() {
    feedback.className='feedback';feedback.textContent='';reference.hidden=true;reference.open=false;
  }

  function reset() {
    selected=[];checked=false;clearFeedback();drawQuestion();
  }

  function openQuestion(nextIndex, fromSummary=false) {
    index=nextIndex;reviewing=fromSummary;reset();body.querySelector('.prompt').focus();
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

  selector.addEventListener('change', () => {topic=selector.value;index=available()[0];reviewing=false;reset();});
  body.addEventListener('click', (event) => {
    const control=event.target.closest('button');
    if (!control) return;
    if (control.dataset.token!==undefined) {move(Number(control.dataset.token),control.dataset.where==='bank'?'sentence':'bank');return;}
    if (control.dataset.choice!==undefined) {
      selected=[Number(control.dataset.choice)];drawOptions();body.querySelector(`[data-choice="${selected[0]}"]`).focus({preventScroll:true});return;
    }
    const action=control.dataset.action;
    if(action==='clear') {reset();body.querySelector('.prompt').focus();}
    if(action==='next') {
      const list=available();
      if(reviewing||index===list.at(-1)) {
        clearFeedback();
        practice.showSummary(body,list,openQuestion);
      } else openQuestion(list[list.indexOf(index)+1]);
    }
    if(action==='hint'&&!checked) {feedback.className='feedback';feedback.textContent=question().note;}
    if(action==='check'&&!checked) {
      const q=question();
      const correct=q.tokens ? q.order.length===selected.length&&q.order.every((v,i)=>selected[i]===v) : selected[0]===q.answer;
      checked=true;
      practice.record(index,correct?'correct':'incorrect');
      const saved=save(lab,index,correct);
      feedback.className=`feedback ${correct?'good':'bad'}`;
      const retry=q.tokens?'先找能作开头的词块，再把拼好的句子从头读一遍。':'按题目要求逐项比较，找出哪一项符合。';
      feedback.textContent=`${correct?`答对了！${q.note}`:`再试一试。${retry}`}${saved?'':' 浏览器无法保存本题记录。'}`;
      reference.querySelector('div').innerHTML=`<p><strong>参考答案</strong> ${e(answerText(q))}</p><p>${e(q.note)}</p>`;
      reference.hidden=correct;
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
