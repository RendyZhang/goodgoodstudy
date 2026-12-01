const escapeLab = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const control = (label,min,max,initial=min,step=1) => ({label,min,max,initial,step});
const copies = (count,html) => Array.from({length:count},()=>html).join('');
const dot = '<i class="lab-dot" aria-hidden="true"></i>';

function tenFrame(label, kept, changed, changeClass) {
  const cells = copies(kept,'<i class="lab-cell filled"></i>')
    + copies(changed,`<i class="lab-cell ${changeClass}"></i>`)
    + copies(10-kept-changed,'<i class="lab-cell"></i>');
  return `<div class="lab-figure"><p>${label}</p><div class="lab-ten" aria-hidden="true">${cells}</div></div>`;
}

function arrayBoard(rows, columns, squares) {
  return `<div class="lab-array${squares?' squares':''}" role="img" aria-label="${rows} 排，每排 ${columns} 个${squares?'单位方格':'圆点'}" style="--columns:${columns}">${copies(rows*columns,dot)}</div>`;
}

function fractionBar(parts, colored) {
  const cells = Array.from({length:parts},(_,i)=>{
    const percent = Math.max(0,Math.min(1,colored-i))*100;
    return `<i style="--shade:${percent}%"></i>`;
  });
  return `<div class="lab-segments" role="img" aria-label="平均分成 ${parts} 格，涂色占 ${colored} 格">${cells.join('')}</div>`;
}

function protractor(degrees) {
  const position = (theta,radius) => {
    const radians=theta*Math.PI/180;
    return `left:${50+radius*Math.cos(radians)}%;top:${94-2*radius*Math.sin(radians)}%`;
  };
  const marks=Array.from({length:37},(_,index)=>{
    const theta=index*5;
    return `<i class="lab-angle-tick${theta%10===0?' major':''}" style="${position(theta,46)};--angle:${-theta}deg"></i>`;
  });
  return `<div class="lab-protractor" role="img" aria-label="从右侧零度线逆时针转到 ${degrees} 度">
    ${marks.join('')}${[0,30,60,90,120,150,180].map(theta=>`<span style="${position(theta,39)}">${theta}</span>`).join('')}
    <i class="lab-ray" aria-hidden="true" style="--angle:${-degrees}deg"></i></div>`;
}

export const mathModels = {
  'make-ten': ([left,right]) => ({
    prompt:`算 ${left} + ${right}。从第二个十格移动圆片，让第一个十格刚好装满。`,
    controls:[control('移到第一个十格的圆片',0,Math.min(10-left,right))],
    draw:([moved])=>tenFrame(`第一个十格 ${left} + ${moved} 个`,left,moved,'added')+tenFrame(`第二个十格剩 ${right-moved} 个`,right-moved,0,''),
    check:([moved])=>left+moved===10,
    hint:'先数数第一个十格还空着几个格子。',
    explain:`从 ${right} 拿出 ${10-left} 凑成 10，剩下 ${left+right-10}，合起来是 ${left+right}。`,
  }),
  'break-ten': ([total,minus]) => ({
    prompt:`算 ${total} − ${minus}。在装满的那个十格里划去 ${minus} 个圆片。`,
    controls:[control('从十格划去的圆片',0,10)],
    draw:([removed])=>tenFrame(`十格剩 ${10-removed} 个`,10-removed,removed,'removed')+tenFrame(`另有 ${total-10} 个`,total-10,0,''),
    check:([removed])=>removed===minus,
    hint:'先从 10 减去要去掉的数量，再把两部分剩下的圆片合起来。',
    explain:`${total} 可以拆成 10 和 ${total-10}。10 − ${minus} = ${10-minus}，再加 ${total-10}，得 ${total-minus}。`,
  }),
  array: ([rows,columns]) => ({
    prompt:`摆出 ${rows} 排圆点，每排 ${columns} 个。`,
    controls:[control('排数',1,6),control('每排点数',1,6)],
    draw:([r,c])=>`${arrayBoard(r,c,false)}<p class="lab-calculation">${Array(r).fill(c).join(' + ')} = ${r} × ${c} = ${r*c}</p>`,
    check:([r,c])=>r===rows&&c===columns,
    hint:'先设定有几排，再设定每一排有几个。',
    explain:`有 ${rows} 个 ${columns} 相加，所以共有 ${rows*columns} 个圆点。`,
  }),
  remainder: ([total,capacity]) => ({
    prompt:`有 ${total} 支彩笔，每袋装 ${capacity} 支。尽可能多装满几袋，观察还剩多少支。`,
    controls:[control('装满的袋数',0,Math.floor(total/capacity))],
    draw:([bags])=>`<div class="lab-bags">${copies(bags,`<span class="lab-bag" aria-label="装有 ${capacity} 支彩笔">${copies(capacity,dot)}</span>`)}</div><div class="lab-loose"><span>未装袋 ${total-bags*capacity} 支</span>${copies(total-bags*capacity,dot)}</div>`,
    check:([bags])=>total-bags*capacity<capacity,
    hint:`如果还有 ${capacity} 支或更多彩笔，就还能装满下一袋。`,
    explain:`${total} ÷ ${capacity} = ${Math.floor(total/capacity)}（袋）……${total%capacity}（支）。余数小于 ${capacity}。`,
  }),
  fraction: ([numerator,denominator]) => ({
    prompt:`用一条纸带表示 ${numerator}/${denominator}，设定总份数和涂色份数。`,
    controls:[control('平均分成几份',2,10),control('涂色几份',0,10)],
    draw:([parts,paint])=>`${fractionBar(parts,paint)}<p class="lab-calculation">${paint>parts?'涂色份数超过了总份数':`涂色占 ${paint}/${parts}`}</p>`,
    check:([parts,paint])=>parts===denominator&&paint===numerator,
    hint:'分母是平均分出的总份数，分子是其中涂色的份数。',
    explain:`先平均分成 ${denominator} 份，再涂其中的 ${numerator} 份，就是 ${numerator}/${denominator}。`,
  }),
  area: ([rows,columns]) => ({
    prompt:`铺一个长 ${columns} 厘米、宽 ${rows} 厘米的长方形。每一格是 1 平方厘米。`,
    controls:[control('长（厘米）',1,8),control('宽（厘米）',1,6)],
    draw:([length,width])=>`${arrayBoard(width,length,true)}<p class="lab-calculation">${length} × ${width} = ${length*width} 平方厘米</p>`,
    check:([length,width])=>length===columns&&width===rows,
    hint:'长决定每排有几个单位方格，宽决定一共铺几排。',
    explain:`每排 ${columns} 个方格，共 ${rows} 排。面积是 ${columns*rows} 平方厘米。`,
  }),
  angle: ([goal]) => ({
    prompt:`把活动边从量角器的右侧 0° 线转到 ${goal}°。`,
    controls:[control('活动边角度（度）',0,180,0,5)],
    draw:([angle])=>protractor(angle),
    check:([angle])=>angle===goal,
    hint:'从固定边所在的右侧 0° 起数。长刻线间隔 10°，短刻线在正中间。',
    explain:`读数要从和固定边重合的 0° 刻度开始。这个角是 ${goal}°。`,
  }),
  animals: ([heads,legs]) => ({
    prompt:`鸡和兔共有 ${heads} 只、${legs} 只脚。把笼中的鸡换成兔，找到符合条件的组合。`,
    controls:[control('换成兔的只数',0,heads)],
    draw:([rabbits])=>`<div class="lab-bags">${copies(heads-rabbits,'<span class="lab-bag">鸡 · 2脚</span>')}${copies(rabbits,'<span class="lab-bag added">兔 · 4脚</span>')}</div><p class="lab-calculation">鸡 ${heads-rabbits} 只，兔 ${rabbits} 只，共 ${(heads-rabbits)*2+rabbits*4} 只脚</p>`,
    check:([rabbits])=>heads*2+rabbits*2===legs,
    hint:'先假设全是鸡。每换一只兔，总脚数增加 2。',
    explain:`比全是鸡时多 ${legs-2*heads} 只脚，因此有 ${(legs-2*heads)/2} 只兔和 ${heads-(legs-2*heads)/2} 只鸡。`,
  }),
  chance: ([total,ratio]) => ({
    prompt:`袋中共有 ${total} 个等大的球。让摸出红球的可能性是摸出蓝球的 ${ratio} 倍。`,
    controls:[control('红球个数',0,total)],
    draw:([red])=>`<div class="lab-balls" aria-hidden="true">${copies(red,'<i class="red"></i>')}${copies(total-red,'<i class="blue"></i>')}</div><p class="lab-calculation">红球 ${red} 个，蓝球 ${total-red} 个</p>`,
    check:([red])=>red===(total-red)*ratio,
    hint:`把蓝球看作 1 份，红球就要占 ${ratio} 份。`,
    explain:`总数分成 ${ratio+1} 份，每份 ${total/(ratio+1)} 个，所以红球应有 ${total-total/(ratio+1)} 个。多次摸球的实测次数会有波动。`,
    sample:([red])=>{
      let hits=0;
      for(let i=0;i<20;i++) hits+=Number(Math.random()*total<red);
      return `放回摸球 20 次，摸出红球 ${hits} 次，蓝球 ${20-hits} 次。`;
    },
  }),
  'common-denominator': ([a,b,c,d]) => {
    let common=b;
    while(common%d) common+=b;
    return {
      prompt:`把 ${a}/${b} 和 ${c}/${d} 画在两条同长的分数尺上。每条最少分成几份，才能让两段涂色都恰好落在刻度上？`,
      controls:[control('每条尺的等分数',2,24)],
      draw:([parts])=>`<div class="lab-figure"><p>${a}/${b}</p>${fractionBar(parts,a*parts/b)}</div><div class="lab-figure"><p>${c}/${d}</p>${fractionBar(parts,c*parts/d)}</div>`,
      check:([parts])=>parts===common,
      hint:`${b} 和 ${d} 的共同倍数都能用来等分。试着找出最小的。`,
      explain:`最少分成 ${common} 份。两个分数分别是 ${a*common/b}/${common} 和 ${c*common/d}/${common}，这样可以直接相加。`,
    };
  },
  'number-line': ([target,reference]) => ({
    prompt:`把数轴上的标记移到 ${target}，观察它在 ${reference} 的哪一边。`,
    controls:[control('标记的位置',-6,6,0)],
    draw:([position])=>`<div class="lab-number-line" role="img" aria-label="标记位于 ${position}，比较点位于 ${reference}">${Array.from({length:13},(_,index)=>{
      const n=index-6;
      return `<span class="${n===position?'marker':''}${n===reference?' reference':''}"><i></i>${n}</span>`;
    }).join('')}</div><p class="lab-calculation">当前标记 ${position} ${position===reference?'=':position<reference?'＜':'＞'} ${reference}</p>`,
    check:([position])=>position===target,
    hint:'0 的左边是负数。越往左，数越小。',
    explain:`在数轴上，${target} 在 ${reference} 的${target<reference?'左':'右'}边，因此 ${target} ${target<reference?'＜':'＞'} ${reference}。`,
  }),
  scale: ([denominator,distance]) => {
    const perCm=denominator/100000;
    return {
      prompt:`地图比例尺是 1 : ${denominator.toLocaleString('zh-CN')}，两地实际相距 ${distance} 千米。画出这两地在图上的距离。`,
      controls:[control('图上距离（厘米）',0,10)],
      draw:([length])=>`<div class="lab-scale" role="img" aria-label="图上路线长 ${length} 厘米" style="--length:${length*10}%"><i></i><span>A</span><span>B</span></div><p class="lab-calculation">图上 ${length} 厘米，对应实际 ${length*perCm} 千米</p>`,
      check:([length])=>length*perCm===distance,
      hint:`图上 1 厘米代表实际 ${perCm} 千米。看 ${distance} 千米里有几个这样的长度。`,
      explain:`${distance} ÷ ${perCm} = ${distance/perCm}。图上距离应为 ${distance/perCm} 厘米。`,
    };
  },
};

function modelActivity(root, model, feedback, checkButton) {
  root.innerHTML=`<div class="lab-controls">${model.controls.map(({label,min,max,initial,step},index)=>`
    <label class="field" for="book-control-${index}">${label} <output aria-hidden="true" data-reading="${index}">${initial}</output>
      <input type="range" id="book-control-${index}" min="${min}" max="${max}" value="${initial}" step="${step}" data-control="${index}">
    </label>`).join('')}</div><div class="lab-model" aria-live="polite"></div>
    ${model.sample?'<button class="button" type="button" data-sample>放回摸球 20 次</button><p class="meta" role="status" data-sample-result></p>':''}`;
  const inputs = [...root.querySelectorAll('[data-control]')];
  const values = () => inputs.map(input=>input.valueAsNumber);
  const sampleResult = root.querySelector('[data-sample-result]');
  function refresh() {
    const current=values();
    current.forEach((value,index)=>{root.querySelector(`[data-reading="${index}"]`).value=value;});
    root.querySelector('.lab-model').innerHTML=model.draw(current);
    if(sampleResult) sampleResult.textContent='';
    feedback('');
  }
  inputs.forEach(input=>input.addEventListener('input',refresh));
  root.querySelector('[data-sample]')?.addEventListener('click',()=>{sampleResult.textContent=model.sample(values());});
  checkButton.disabled=false;
  refresh();
  return {check:()=>model.check(values()),hint:model.hint,explain:model.explain};
}

function cardsActivity(root, task, feedback, checkButton) {
  const selected = [];
  const targets = new Array(task.tiles.length).fill(-1);
  const map = task.map ? `<ol class="lab-map" aria-label="街道地点，从左到右">${task.map.map(place=>`<li>${escapeLab(place)}</li>`).join('')}</ol>` : '';
  let active = -1;
  const tile = (index, isPlaced) => `<button type="button" class="token" data-tile="${index}" data-placed="${isPlaced}" aria-pressed="${task.bins?active===index:isPlaced}">${escapeLab(task.tiles[index])}</button>`;
  function render() {
    const assigned = task.bins ? targets : selected;
    const unplaced = task.tiles.map((_,index)=>index).filter(index=>task.bins?assigned[index]===-1:!assigned.includes(index));
    const board = task.bins
      ? `<div class="lab-bins">${task.bins.map((bin,index)=>`<section><button type="button" class="button" data-bin="${index}" ${active===-1?'disabled':''}>放到「${escapeLab(bin)}」</button><div class="tray">${targets.flatMap((value,i)=>value===index?[tile(i,true)]:[]).join('') || '<p>还没有卡片</p>'}</div></section>`).join('')}</div>`
      : `<p class="meta">你排出的顺序</p><ol class="lab-order">${selected.map(index=>`<li>${tile(index,true)}</li>`).join('') || '<li>从下方选一张卡片开始。</li>'}</ol>`;
    root.innerHTML=`${map}<p class="meta">${task.bins?'先选卡片，再点要放入的分类。点已放好的卡片可以调换分类。':'依次点选卡片。点已排好的卡片可以把它拿回。'}</p>${board}
      <div class="tray" aria-label="待选卡片">${unplaced.map(index=>tile(index,false)).join('') || '<p>卡片都已放置。</p>'}</div>`;
    checkButton.disabled=unplaced.length>0;
    feedback('');
  }
  root.onclick=event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-tile')) {
      const index=Number(button.dataset.tile);
      if (task.bins) active=index;
      else if (button.dataset.placed==='true') selected.splice(selected.indexOf(index),1);
      else selected.push(index);
      render();
      if (task.bins) root.querySelector('[data-bin]')?.focus();
      else (root.querySelector('[data-placed="false"]')??checkButton).focus();
      return;
    }
    if (button.hasAttribute('data-bin') && active!==-1) {
      targets[active]=Number(button.dataset.bin);
      active=-1;
      render();
      (root.querySelector('[data-placed="false"]')??checkButton).focus();
    }
  };
  render();
  return {
    check:()=>task.bins?task.targets.every((value,index)=>value===targets[index]):task.order.every((value,index)=>value===selected[index]),
    hint:task.bins?'仔细看卡片的关键词，再想它最适合哪一类。':'先找开头，再读一遍看看相邻的两张卡能不能接上。',
    explain:task.explain,
  };
}

function budgetActivity(root, task, feedback, checkButton) {
  const selected = new Set();
  const cost = () => [...selected].reduce((sum,index)=>sum+task.items[index][1],0);
  root.innerHTML=`<div class="choice-list" role="group" aria-label="挑选商品">${task.items.map(([name,price],index)=>`<button type="button" class="choice" data-item="${index}" aria-pressed="false">${escapeLab(name)} · ¥${price}</button>`).join('')}</div><p class="lab-calculation" role="status"></p>`;
  function refresh() {
    root.querySelector('.lab-calculation').textContent=`花费 spent ¥${cost()} · 剩余 left ¥${task.budget-cost()}`;
    feedback('');
  }
  root.querySelectorAll('[data-item]').forEach(item=>item.addEventListener('click',()=>{
    const index=Number(item.dataset.item);
    if (selected.has(index)) selected.delete(index); else selected.add(index);
    item.setAttribute('aria-pressed',selected.has(index));
    refresh();
  }));
  refresh();
  checkButton.disabled=false;
  return {
    check:()=>selected.has(task.required)&&task.budget-cost()>=task.saving,
    hint:`先选 ${task.items[task.required][0]}。你最多可以花 ¥${task.budget-task.saving}。`,
    explain:`先留出 ¥${task.saving} 的储蓄，就能算出最高花费 ¥${task.budget-task.saving}。满足条件的购物组合可以有多种。`,
  };
}

export function mountTextbookLab(root, experiment) {
  let index = 0;
  function render() {
    const task=experiment.cases[index];
    const model=mathModels[experiment.kind]?.(task);
    const prompt=model?.prompt??(experiment.kind==='budget'
      ? `You have ¥${task.budget}. Buy the ${task.items[task.required][0]} and save at least ¥${task.saving}. 也可以加选其他商品，记得留够储蓄。`
      : task.prompt);
    root.innerHTML=`<section class="panel exercise textbook-lab">
      <p class="meta">任务 ${index+1} / ${experiment.cases.length}</p>
      <h2 class="prompt" tabindex="-1">${escapeLab(prompt)}</h2><div class="lab-workspace"></div>
      <div class="actions"><button type="button" class="button primary" data-action="check">检查</button><button type="button" class="button" data-action="hint">提示</button><button type="button" class="button" data-action="reset">重来</button><button type="button" class="button" data-action="next">下一题</button></div>
      <div class="feedback" role="status"></div></section>`;
    const workspace=root.querySelector('.lab-workspace');
    const status=root.querySelector('.feedback');
    const checkButton=root.querySelector('[data-action="check"]');
    const feedback=(message,tone='')=>{status.textContent=message;status.className=`feedback ${tone}`;};
    const activity = model ? modelActivity(workspace,model,feedback,checkButton)
      : experiment.kind==='budget' ? budgetActivity(workspace,task,feedback,checkButton)
      : cardsActivity(workspace,task,feedback,checkButton);
    const rerender = () => {render();root.querySelector('.prompt').focus();};
    checkButton.addEventListener('click',()=>{
      if(activity.check()) feedback(`做对了！${activity.explain}`,'good');
      else feedback(`再试一试。${activity.hint}`,'bad');
    });
    root.querySelector('[data-action="hint"]').addEventListener('click',()=>feedback(activity.hint));
    root.querySelector('[data-action="reset"]').addEventListener('click',rerender);
    root.querySelector('[data-action="next"]').addEventListener('click',()=>{index=(index+1)%experiment.cases.length;rerender();});
  }
  render();
}
