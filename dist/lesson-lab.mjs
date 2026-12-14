import {cardsActivity,mathModels,modelActivity} from './textbook-lab.mjs';
import {englishAudio} from './data/english-audio.mjs';
import {createPractice,labResultEntries,readLabResults,requestedPracticeQuestion,saveLabResult,taskProgressBar} from './practice.mjs';

const escapeLesson = value => String(value??'').replace(/[&<>"']/g,char=>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const resolveLessonAudio = path => /^(?:data:|https?:|\/)/.test(path) ? path : new URL(path, import.meta.url).href;
const formatNumber = value => Number(value.toFixed(6)).toLocaleString('zh-CN',{maximumFractionDigits:6});
const clampCount = (value,max=144) => Math.max(0,Math.min(max,Math.floor(value??0)));
const lessonDots = (count,css='') => Array.from({length:clampCount(count)},()=>`<i class="${css}"></i>`).join('');

function lessonDataTable({headers,rows}) {
  return `<div class="lesson-table-wrap"><table class="lesson-table"><thead><tr>${headers.map(label=>
    `<th scope="col">${escapeLesson(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>
    `<tr>${row.map(value=>`<td>${escapeLesson(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function lessonChart({type,labels,series}) {
  const maximum=Math.max(1,...series.flatMap(group=>group.values));
  if(type==='bar') {
    const columns = labels.map((name,index)=>`<div class="lesson-chart-column"><div>${series.map((group,groupIndex)=>{
      const value=group.values[index];
      return `<span class="lesson-chart-bar" data-series="${groupIndex%3}" style="--height:${Math.max(0,value/maximum)*100}%" title="${escapeLesson(group.label)} ${escapeLesson(value)}"><b>${escapeLesson(value)}</b></span>`;
    }).join('')}</div><small>${escapeLesson(name)}</small></div>`);
    return `<div class="lesson-chart" aria-hidden="true">${columns.join('')}</div>${lessonDataTable({headers:['类别',...series.map(item=>item.label)],rows:labels.map((label,index)=>[label,...series.map(item=>item.values[index])])})}`;
  }
  const minimum=Math.min(0,...series.flatMap(group=>group.values));
  const gridWidth=560, gridHeight=176;
  const x = index => 42 + (gridWidth-80)*index/Math.max(1,labels.length-1);
  const y = value => gridHeight-26 - (gridHeight-38)*(value-minimum)/(maximum-minimum);
  const groups=series.map(({values},seriesIndex)=>({seriesIndex,points:values.map((value,index)=>[x(index),y(value)])}));
  const instructions={groups,axes:labels.map((label,index)=>[label,x(index)]),scale:[minimum,maximum]};
  return `<div class="lesson-plot-wrap"><canvas class="lesson-plot" width="${gridWidth}" height="${gridHeight}" data-chart="${escapeLesson(JSON.stringify(instructions))}" aria-hidden="true"></canvas></div>${lessonDataTable({headers:['横轴',...series.map(item=>item.label)],rows:labels.map((label,index)=>[label,...series.map(item=>item.values[index])])})}`;
}

function drawLessonChart(root) {
  for(const canvas of root.querySelectorAll('canvas[data-chart]')) {
    const ctx=canvas.getContext('2d');
    if(!ctx) continue;
    const {groups,axes,scale:[min,max]}=JSON.parse(canvas.dataset.chart);
    ctx.strokeStyle='#c5d6df';
    ctx.fillStyle='#41586b';ctx.font='12px sans-serif';ctx.textBaseline='middle';ctx.textAlign='right';
    for(let tick=0;tick<=4;tick++) {
      const y=12+(canvas.height-38)*tick/4;
      ctx.beginPath();ctx.moveTo(37,y);ctx.lineTo(canvas.width-26,y);ctx.stroke();
      ctx.fillText(formatNumber(max-(max-min)*tick/4),33,y,31);
    }
    ctx.textAlign='center';
    const labelWidth=(canvas.width-65)/Math.max(1,axes.length);
    for(const [label,x] of axes) ctx.fillText(label,x,canvas.height-9,labelWidth-4);
    const colors=['#13695d','#325da7','#a45225'];
    for(const {seriesIndex,points} of groups) {
      ctx.strokeStyle=ctx.fillStyle=colors[seriesIndex%colors.length];
      ctx.lineWidth=2.5;
      ctx.beginPath();points.forEach(([x,y],index)=>index?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
      points.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill();});
    }
  }
}

function lessonQuantityBars(lengths,labels=[],unit='',hidden=[]) {
  const maximum=Math.max(1,...lengths);
  return `<div class="lesson-line-comparison" aria-label="数量比较">${lengths.map((value,index)=>
    `<div><i style="--length:${100*value/maximum}%" aria-hidden="true"></i><span>${labels[index]?`${escapeLesson(labels[index])} `:''}${hidden.includes(index)?'？':escapeLesson(value)} ${escapeLesson(unit)}</span></div>`).join('')}</div>`;
}

const lessonVisuals = {
  table: visual=>lessonDataTable(visual),
  bar: (visual,values)=>{
    if(visual.labels&&visual.series) return lessonChart(visual);
    return lessonQuantityBars(values,visual.liveLabels,visual.unit);
  },
  plot: visual=>lessonChart(visual),
  array: ({rows,columns},values) => {
    const [r,c]=[clampCount(values[0]??rows,12),clampCount(values[1]??columns,12)];
    return `<div class="lesson-array" style="--columns:${Math.max(1,c)}" aria-hidden="true">${lessonDots(r*c)}</div><p class="lab-calculation">${r} 行，每行 ${c} 个，共 ${r*c} 个。</p>`;
  },
  'base-ten': ({places},values) => {
    const digits=values.length ? values : places;
    const labels=['个','十','百','千','万','十万','百万','千万','亿','十亿','百亿','千亿'].slice(0,digits.length).reverse();
    const total=digits.reduce((number,digit)=>number*10+digit,0);
    return lessonDataTable({headers:labels.map(label=>`${label==='个'?'一':label}的个数`),rows:[digits]})+`<p class="lab-calculation">合起来是 ${formatNumber(total)}。</p>`;
  },
  fraction: ({parts,shaded},values) => {
    const count=values[0]??shaded;
    return `<div class="lesson-fraction" aria-hidden="true">${lessonDots(count,'filled')}${lessonDots(parts-count)}</div><p class="lab-calculation">平均分成 ${parts} 份，涂色 ${count} 份。</p>`;
  },
  clock: ({hours,minutes},values) => {
    const [h,m]=[values[0]??hours,values[1]??minutes];
    const dial = Array.from({length:12},(_,index)=>{
      const angle = index*Math.PI/6;
      return `<b style="left:${50+40*Math.sin(angle)}%;top:${50-40*Math.cos(angle)}%">${index||12}</b>`;
    }).join('');
    return `<div class="lesson-clock" style="--hour:${30*(h%12)+m/2}deg;--minute:${m*6}deg" role="img" aria-label="钟表指向 ${h} 点 ${m} 分">${dial}<i></i><i></i><span></span></div><p class="lab-calculation">${h} 时 ${m} 分</p>`;
  },
  numberline: ({min=-10,max=10,marks=[]},values) => {
    const current=values[0];
    const position = value => 5+(value-min)*90/(max-min||1);
    const ticks = [...new Set([min,(min+max)/2,max,...marks])].sort((a,b)=>a-b);
    const caption=Number.isFinite(current)?`标记位于 ${formatNumber(current)}`:`从 ${min} 到 ${max}`;
    return `<div class="lesson-numberline" role="img" aria-label="${caption}">${ticks.map(value=>
      `<span style="left:${position(value)}%">${formatNumber(value)}</span>`).join('')}${Number.isFinite(current)?`<i style="left:${position(current)}%"></i>`:''}</div><p class="lab-calculation">${caption}</p>`;
  },
  grid: ({rows=6,columns=6},values) => {
    const [x,y]=values;
    const cells=Array.from({length:rows*columns},(_,index)=>{
      const r=rows-Math.floor(index/columns), c=index%columns+1;
      return `<i class="${c===x&&r===y?'filled':''}"></i>`;
    });
    return `<div class="lesson-array coordinate" style="--columns:${columns}" aria-hidden="true">${cells.join('')}</div><p class="lab-calculation">第 ${x} 列，第 ${y} 行</p>`;
  },
  percent: ({percent},values) => {
    const selected=values[0]??percent;
    return `<div class="lesson-array percent" style="--columns:10" aria-hidden="true">${lessonDots(selected,'filled')}${lessonDots(100-selected)}</div><p class="lab-calculation">上色 ${selected} 格，共 100 格。上色部分占 ${selected}%。</p>`;
  },
  sequence: ({start=1,factor=2,increment},values) => {
    const count=clampCount(values[0],16);
    const points=Array.from({length:count+1},(_,i)=>increment===undefined?start*factor**i:start+i*increment);
    return `<ol class="lesson-steps" aria-label="各轮的结果">${points.map(value=>`<li>${formatNumber(value)}</li>`).join('')}</ol>`;
  },
  scale: ({min=0,max=10,unit='',value,marks=[]},values) => {
    const start=marks[0]??min;
    const end=values[0]??value??marks.at(-1)??min;
    const position=number=>5+Math.max(0,Math.min(90,(number-min)*90/(max-min||1)));
    const left=position(Math.min(start,end)),right=position(Math.max(start,end));
    const ticks=[...new Set([min,max,...marks])];
    return `<div class="lesson-scale" aria-hidden="true"><i style="left:${left}%;--length:${right-left}%"></i>${ticks.map(mark=>`<span style="left:${position(mark)}%">${formatNumber(mark)}</span>`).join('')}</div><p class="lab-calculation">左端 ${formatNumber(start)}，右端 ${formatNumber(end)} ${escapeLesson(unit)}</p>`;
  },
  balance: ({left=0,right=0,label=''},values) => {
    const a=values[0]??left,b=values[1]??right;
    return `<div class="lesson-balance" style="--tilt:${a===b?0:a>b?-9:9}deg" role="img" aria-label="左边 ${a}，右边 ${b}"><i><b>${a}</b><b>${b}</b></i></div><p class="lab-calculation">${a} ${a===b?'＝':a>b?'＞':'＜'} ${b} ${escapeLesson(label)}</p>`;
  },
  line: ({first=0,second=0,unit='',liveLabels,hidden},values) => lessonQuantityBars(values.length?values:[first,second],liveLabels,unit,hidden),
};

export const lessonVisual = (visual,values=[]) => visual ? (lessonVisuals[visual.type]?.(visual,values)??'') : '';

function lessonAnswer(value) {
  return String(value??'').normalize('NFKC').trim().replace(/[’‘]/g,"'").replaceAll('−','-').replace(/\s+/gu,' ')
    .replace(/[。！？!?]+$/u,'').replace(/([a-z])\.$/i,'$1').toLowerCase();
}

function numericAnswer(value) {
  const normalized=value.replaceAll(',','').replace(/\s/g,'');
  if(/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return Number(normalized);
  const parts=/^(-?\d+)\/([1-9]\d*)$/.exec(normalized);
  return parts ? Number(parts[1])/Number(parts[2]) : NaN;
}

export function matchesLessonAnswer(input, answers, unit) {
  const received=lessonAnswer(input);
  const suffix=unit && lessonAnswer(unit);
  const bare=suffix && received.endsWith(suffix) ? received.slice(0,-suffix.length).trim() : received;
  return Boolean(received) && answers.some(expected=>{
    if(typeof expected==='number') return Math.abs(numericAnswer(bare)-expected)<=1e-9;
    return received===lessonAnswer(expected)||bare===lessonAnswer(expected);
  });
}

function lessonChoice(root,task,clear,check) {
  let picked=-1;
  root.innerHTML=`<div class="choice-list" role="group" aria-label="可选答案">${task.options.map((text,index)=>
    `<button class="choice" type="button" data-pick="${index}" aria-pressed="false">${escapeLesson(text)}</button>`).join('')}</div>`;
  check.disabled=true;
  const buttons=[...root.querySelectorAll('[data-pick]')];
  buttons.forEach((button,index)=>button.addEventListener('click',()=>{
    picked=index;
    buttons.forEach((item,position)=>item.setAttribute('aria-pressed',position===picked));
    clear('');check.disabled=false;
  }));
  return ()=>picked===task.answer;
}

function lessonInput(root,task,clear,check) {
  root.innerHTML=`<label class="field lesson-answer">你的答案${task.unit?`（${escapeLesson(task.unit)}）`:''}
    <input type="text" autocomplete="off" spellcheck="false" ${task.answers.some(value=>typeof value==='number')?'inputmode="decimal"':''}></label>`;
  const input=root.querySelector('input');
  check.disabled=true;
  input.addEventListener('input',()=>{clear('');check.disabled=!input.value.trim();});
  input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&!check.disabled){event.preventDefault();check.click();}});
  return ()=>matchesLessonAnswer(input.value,task.answers,task.unit);
}

function lessonWriting(root,task,clear,check) {
  root.innerHTML=`<label class="field lesson-draft">写下你的想法<textarea rows="5"></textarea></label>
    <fieldset class="lesson-checklist"><legend>完成后对照自查</legend>${task.checklist.map(text=>
      `<label><input type="checkbox"> ${escapeLesson(text)}</label>`).join('')}</fieldset>
    <details class="result"><summary>参考示例</summary><p class="lesson-passage">${escapeLesson(task.example)}</p></details>`;
  const draft=root.querySelector('textarea');
  const boxes=[...root.querySelectorAll('input[type=checkbox]')];
  function refresh() {clear('');check.disabled=!draft.value.trim();}
  draft.addEventListener('input',refresh);
  boxes.forEach(box=>box.addEventListener('change',refresh));refresh();
  check.textContent='检查自评';
  return ()=>boxes.every(box=>box.checked);
}

function lessonStrokeCards(task) {
  const tiles=[...task.strokes].reverse();
  return {...task,tiles,order:tiles.map((_,index)=>tiles.length-index-1),explain:task.explanation};
}

function lessonTrace(root,task,feedback,check) {
  root.innerHTML=`<div class="lesson-handwriting"><div><p>观察范字</p><div class="lesson-tian">${escapeLesson(task.character)}</div></div>
    <div><p>试着照写</p><canvas class="lesson-tian" width="180" height="180" aria-label="${escapeLesson(task.character)}字手写格"></canvas></div>
    <button class="button compact" type="button" data-clear-ink>擦掉笔迹</button></div><div class="lesson-stroke-cards"></div>`;
  const canvas=root.querySelector('canvas');
  const pen=canvas.getContext('2d');
  if(pen) {
    pen.lineWidth=5;pen.lineCap='round';pen.lineJoin='round';pen.strokeStyle='#14374a';
    let pointer=null;
    const position=event=>{
      const rect=canvas.getBoundingClientRect();
      return [(event.clientX-rect.left)*canvas.width/rect.width,(event.clientY-rect.top)*canvas.height/rect.height];
    };
    canvas.addEventListener('pointerdown',event=>{
      if(pointer!==null) return;
      pointer=event.pointerId;
      canvas.setPointerCapture(pointer);
      const [x,y]=position(event);pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+.1,y);pen.stroke();
    });
    canvas.addEventListener('pointermove',event=>{
      if(event.pointerId!==pointer) return;
      const [x,y]=position(event);pen.lineTo(x,y);pen.stroke();pen.beginPath();pen.moveTo(x,y);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,event=>{
      if(event.pointerId===pointer) pointer=null;
    });
    root.querySelector('[data-clear-ink]').addEventListener('click',()=>pen.clearRect(0,0,canvas.width,canvas.height));
  }
  check.textContent='检查笔顺';
  return cardsActivity(root.querySelector('.lesson-stroke-cards'),lessonStrokeCards(task),feedback,check).check;
}

const visualHints = {
  'base-ten':'先圈出一组一组的十，剩下的再按一个一个数。',
  numberline:'手指先放在起点。按题目给的方向，每走一格数一次。',
  clock:'先看要拨到几点，再从钟面上方数分针要走的小格。',
  array:'先摆出题目要求的行数，再检查每一行有几个。',
  bar:'先顺着标签读出每条长条表示的数量，再比较它们。',
  table:'用手指对齐题目问的那一行和那一列，读交叉位置的数据。',
};

function lessonGuidance(task, model, subject) {
  if(task.hint||model?.hint) return task.hint??model.hint;
  if(task.listen) return '重听一遍。这次只听题目问到的那个词、声音或句子。';
  if(task.visual && visualHints[task.visual.type]) return visualHints[task.visual.type];
  switch(task.kind) {
    case 'adjust': return `一次只调一项。先想「${task.controls[0].label}」应该怎样变，再观察图上的变化。`;
    case 'input': return subject==='math'?'先说出题目要找哪个量，再用给出的数算一遍。':'慢慢读一遍题目，找出应该填的那个词或句子。';
    case 'choice': return task.context?'回到材料里找能支持你选项的那句话或数据。':'先排除和题目条件不符的一项，再比较剩下的选项。';
    case 'classify': return '先读一遍每组的名称，再挑一张卡，找出它和组名对应的地方。';
    case 'sort': return '先找最早发生或必须先做的一步，再看哪张卡能接在它后面。';
    case 'trace': return '先指着范字说出第一笔，再想下一笔从哪里起。';
    case 'write': return `先对照第一项自查：${task.checklist[0]}。`;
    default: return '先把题目给出的条件读一遍，再核对你的操作。';
  }
}

function lessonReference(task) {
  if(task.kind==='choice') return task.options[task.answer];
  if(task.kind==='input') return task.answers.join(' / ');
  if(task.kind==='sort') return task.order.map(index=>task.tiles[index]).join(' → ');
  if(task.kind==='trace') return task.strokes.join(' → ');
  return '';
}

function lessonStepGuide(task, model, subject) {
  if (model || task.kind==='adjust') return '';
  let steps;
  if (task.kind==='choice') {
    steps = [
      task.listen ? '先听音频或阅读题干' : task.visual ? '先观察下方图示和数据' : '先读清题目条件',
      '点击下方最符合题意的一项',
      '点击「检查」核对答案',
    ];
  } else if (task.kind==='input') {
    steps = [
      task.visual ? '先对照图示和已知条件算一算' : subject==='math' ? '先根据题目条件列式计算' : '先读清题目要求',
      `在输入框填好结果${task.unit?`（单位：${task.unit}）`:''}`,
      '按回车键或点击「检查」核对',
    ];
  } else if (task.kind==='trace') {
    steps = ['先观察左侧范字的结构', '在右侧田字格中临摹书写', '在下方按正确笔顺依次点选笔画卡，再点「检查笔顺」'];
  } else if (task.kind==='write') {
    steps = ['在文本框中写下你的表达', '逐条核对并勾选下方自查项', '点击「检查自评」完成'];
  } else {
    return '';
  }
  return `<ol class="lab-steps-guide" aria-label="操作步骤">${steps.map((text,i)=>
    `<li><span class="guide-badge" aria-hidden="true">${i+1}</span><span>${escapeLesson(text)}</span></li>`).join('')}</ol>`;
}

export function mountLessonLab(root, experiment, {id, question}) {
  const indices=experiment.tasks.map((_,index)=>index);
  const practice=createPractice(labResultEntries(readLabResults()[id]));
  let taskIndex=requestedPracticeQuestion(question,indices.length)??practice.firstUnanswered(indices)??0;
  let reviewing=false;
  let stopPlayback=null;
  function stopAudio() {
    const stop=stopPlayback;
    stopPlayback=null;
    stop?.();
  }
  function openQuestion(index, fromSummary=false) {
    taskIndex=index;
    reviewing=fromSummary;
    render(true);
  }
  function render(focus=false) {
    stopAudio();
    const task=experiment.tasks[taskIndex];
    const showSummary=reviewing||taskIndex===indices.length-1;
    const model=task.kind==='model' ? mathModels[task.model](task.args) : null;
    const prompt=task.prompt??model?.prompt;
    const guidance=lessonGuidance(task,model,experiment.subject);
    const explanation=task.explanation??model?.explain;
    const answer=lessonReference(task);
    const american=experiment.subject==='english';
    const listening=task.listen ? `<div class="lesson-listen"><button type="button" class="button" data-lesson-audio>${american?'播放美式英语':'播放音频'}</button><span data-audio-status role="status"></span><details><summary>查看听力文本</summary><p${american?' lang="en-US"':''}>${escapeLesson(task.listen)}</p></details></div>` : '';
    root.innerHTML=`<section class="panel exercise textbook-lab lesson-experiment">
      ${taskProgressBar(indices,taskIndex,i=>practice.status(i))}
      <h2 class="prompt" tabindex="-1">${escapeLesson(prompt)}</h2>
      ${lessonStepGuide(task,model,experiment.subject)}
      ${task.context?`<div class="lesson-passage">${escapeLesson(task.context)}</div>`:''}${listening}
      ${task.kind==='adjust'?'':lessonVisual(task.visual)}<div class="lab-workspace"></div>
      <div class="actions"><button class="button primary" type="button" data-lesson-check>检查</button>
      <button class="button" type="button" data-lesson-hint>提示</button>
      <button class="button" type="button" data-lesson-reset>重来</button>
      ${taskIndex>0?'<button class="button" type="button" data-lesson-prev>上一题</button>':''}
      <button class="button" type="button" data-lesson-next>${showSummary?'查看结果':'下一题'}</button></div>
      <div class="feedback" role="status"></div>
      <details class="result practice-reference" hidden><summary>查看参考解析</summary>${answer?`<p><strong>参考答案</strong> ${escapeLesson(answer)}</p>`:''}<p>${escapeLesson(explanation)}</p></details></section>`;
    const workspace=root.querySelector('.lab-workspace');
    const check=root.querySelector('[data-lesson-check]');
    const nextButton=root.querySelector('[data-lesson-next]');
    const status=root.querySelector('.feedback');
    const reference=root.querySelector('.practice-reference');
    const feedback=(message,tone='')=>{
      status.textContent=message;status.className=`feedback ${tone}`;
      if(!message) {
        reference.hidden=true;reference.open=false;
        check.classList.add('primary');
        nextButton.classList.remove('primary');
      }
    };
    let judge;
    if(model) judge=modelActivity(workspace,model,feedback,check).check;
    else if(task.kind==='adjust') {
      const adjustable={
        controls:task.controls.map(item=>({...item,step:item.step??1})),
        draw:values=>task.visual?lessonVisual({...task.visual,liveLabels:task.controls.map(control=>control.label)},values):'',
        check:values=>task.controls.every(({target},index)=>Math.abs(values[index]-target)<1e-8),
      };
      judge=modelActivity(workspace,adjustable,feedback,check).check;
    } else if(task.kind==='choice') judge=lessonChoice(workspace,task,feedback,check);
    else if(task.kind==='input') judge=lessonInput(workspace,task,feedback,check);
    else if(task.kind==='write') judge=lessonWriting(workspace,task,feedback,check);
    else if(task.kind==='trace') judge=lessonTrace(workspace,task,feedback,check);
    else judge=cardsActivity(workspace,{...task,explain:explanation},feedback,check).check;
    drawLessonChart(root);
    function bindJumpButtons() {
      root.querySelectorAll('[data-jump-task]').forEach(btn=>btn.addEventListener('click',()=>{
        const target=Number(btn.dataset.jumpTask);
        if(target!==taskIndex) openQuestion(target,reviewing);
      }));
    }
    bindJumpButtons();
    check.addEventListener('click',()=>{
      const correct=judge();
      let saveNotice='';
      if(task.kind!=='write'||correct) {
        const result=task.kind==='write'?'reviewed':correct?'correct':'incorrect';
        practice.record(taskIndex,result);
        if(!saveLabResult(id,taskIndex,result)) saveNotice=' 浏览器无法保存本题记录。';
      }
      const progress=root.querySelector('.task-progress');
      if(progress) progress.outerHTML=taskProgressBar(indices,taskIndex,i=>practice.status(i));
      bindJumpButtons();
      if(task.kind==='write') {
        feedback(correct ? `已完成自评。${explanation}${saveNotice}` : '请根据自查项读一遍自己的表达，需要时修改后再勾选。',correct?'good':'');
      } else {
        feedback(`${correct ? `做对了！${explanation}` : `再试一试。${guidance}`}${saveNotice}`,correct?'good':'bad');
        reference.hidden=correct;
        reference.open=false;
      }
      if(correct) {
        check.classList.remove('primary');
        nextButton.classList.add('primary');
      }
    });
    root.querySelector('[data-lesson-hint]').addEventListener('click',()=>feedback(guidance));
    root.querySelector('[data-lesson-reset]').addEventListener('click',()=>render(true));
    root.querySelector('[data-lesson-prev]')?.addEventListener('click',()=>openQuestion(taskIndex-1,reviewing));
    nextButton.addEventListener('click',()=>{
      if(showSummary) {
        stopAudio();
        root.innerHTML='<section class="panel exercise"></section>';
        practice.showSummary(root.firstElementChild,indices,openQuestion);
      } else openQuestion(taskIndex+1);
    });
    root.querySelector('[data-lesson-audio]')?.addEventListener('click',()=>{
      const audioStatus=root.querySelector('[data-audio-status]');
      const failure='音频播放失败，可以重试或查看听力文本。';
      stopAudio();
      const track=stop=>{
        stopPlayback=stop;
        return {
          show(message) {
            if(stopPlayback===stop) audioStatus.textContent=message;
          },
          finish(message) {
            if(stopPlayback!==stop) return;
            audioStatus.textContent=message;
            stopPlayback=null;
          },
        };
      };

      if(american) {
        if(!Object.hasOwn(englishAudio,task.listen)) {
          audioStatus.textContent='这道题的美式音频暂不可用，可以查看听力文本。';
          return;
        }
        const clip=new Audio(resolveLessonAudio(englishAudio[task.listen]));
        const playback=track(()=>clip.pause());
        playback.show('正在加载音频');
        clip.onplaying=()=>playback.show('正在播放');
        clip.onended=()=>playback.finish('播放完成');
        clip.onerror=()=>playback.finish(failure);
        clip.play().catch(()=>playback.finish(failure));
        return;
      }

      if(!window.speechSynthesis || typeof SpeechSynthesisUtterance==='undefined') {
        audioStatus.textContent='此浏览器暂无法播放音频，可以查看听力文本。';return;
      }
      const speech=new SpeechSynthesisUtterance(task.listen);
      speech.lang=task.lang??'zh-CN';
      speech.rate=experiment.grade<=3?.78:.88;
      const playback=track(()=>window.speechSynthesis.cancel());
      speech.onstart=()=>playback.show('正在播放');
      speech.onend=()=>playback.finish('播放完成');
      speech.onerror=()=>playback.finish(failure);
      window.speechSynthesis.speak(speech);
    });
    if(focus) root.querySelector('.prompt').focus();
  }
  render();
  return stopAudio;
}
