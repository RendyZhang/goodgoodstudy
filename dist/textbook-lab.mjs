import {createPractice,labResultEntries,readLabResults,requestedPracticeQuestion,saveLabResult,taskProgressBar} from './practice.mjs';

const escapeLab = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const control = (label,min,max,initial=min,step=1) => ({label,min,max,initial,step});
const choiceControl = (label,choices) => ({...control(label,0,choices.length),choices:['请选择',...choices]});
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

function squareGrid(rows,columns,cellClass,label) {
  const cells=Array.from({length:rows*columns},(_,index)=>
    `<i class="${cellClass(Math.floor(index/columns),index%columns)}"></i>`);
  return `<div class="lab-square-grid" style="--columns:${columns}" role="img" aria-label="${escapeLab(label)}">${cells.join('')}</div>`;
}

function areaCoverage(shape,painted,label) {
  let remaining=painted;
  const grid=squareGrid(shape.length,shape[0].length,(row,column)=>{
    if(shape[row][column]==='0') return 'gap';
    if(remaining<=0) return 'outline';
    remaining-=1;
    return 'cover';
  },`${label}已铺 ${painted} 格`);
  return `<div class="lab-figure"><p>${label}已铺 ${painted} 格</p>${grid}</div>`;
}

function lineShape(arrows) {
  const start=arrows===2?'left arrow':'end';
  const finish=arrows===0?'end':'right arrow';
  const annotation=['两端都有端点','一端有端点，另一端有延伸箭头','两端都有延伸箭头'];
  return `<div class="lab-line-shape" role="img" aria-label="${annotation[arrows]}"><i class="${start}"></i><i class="${finish}"></i></div>`;
}

function angleWheel(degrees,radius=1,rays=true) {
  const ratio=100*degrees/360;
  return `<div class="lab-angle-wheel" style="--sweep:${ratio}%;--radius:${radius};--turn:${-degrees}deg" role="img" aria-label="${rays?`活动边从右侧固定边逆时针转过 ${degrees} 度`:`半径 ${radius}，圆心角 ${degrees} 度的扇形`}">${rays?'<i></i><i></i>':''}</div>`;
}

const angleLabels=['锐角','直角','钝角','平角','周角'];

const priorityMathModels = {
  'join-shapes': ([base,start]) => ({
    prompt:'转动黄色三角形，让它和蓝色三角形拼满方框。两块三角形的斜边应当正好贴合。',
    controls:[control('黄色三角形向右转几次',0,3)],
    draw:([turn])=>`<div class="lab-join" role="img" aria-label="蓝色三角形固定，黄色三角形已向右转 ${turn} 次"><i style="--turn:${base}deg"></i><i style="--turn:${start+turn*90}deg"></i></div>`,
    check:([turn])=>(start+turn*90)%360===(base+180)%360,
    hint:'找出两块三角形最长的边，让这两条边在方框的同一条对角线上。',
    explain:'两块同样大的直角三角形沿着斜边正好拼成一个正方形。转动时，每块的形状和大小保持不变。',
  }),
  'line-kind': ([arrows]) => ({
    prompt:'看这条线的两端，判断它是线段、射线，还是直线。',
    controls:[choiceControl('选出线的类型',['线段','射线','直线'])],
    draw:()=>lineShape(arrows),
    check:([selected])=>selected===arrows+1,
    hint:'实心点表示端点，箭头表示还可以向那个方向无限延伸。',
    explain:[
      '线段有两个端点，可以量出长度。',
      '射线有一个端点，从这个端点向一个方向无限延伸。',
      '直线没有端点，向两端无限延伸。',
    ][arrows],
  }),
  'compare-area': ([a,b]) => {
    const size=shape=>shape.join('').replaceAll('0','').length;
    const [first,second]=[size(a),size(b)];
    const relation=first===second?'两块图形的面积相同':`图形 ${first>second?'A':'B'} 的面积更大`;
    return {
      prompt:'用同样大的单位方格铺满图形 A 和图形 B，观察哪一个覆盖的面积更大。',
      controls:[control('图形 A 铺几格',0,first),control('图形 B 铺几格',0,second)],
      draw:([x,y])=>areaCoverage(a,x,'图形 A')+areaCoverage(b,y,'图形 B'),
      check:([x,y])=>x===first&&y===second,
      hint:'沿着每个图形的轮廓铺格，不留空，也不重复盖。',
      explain:`A 铺了 ${first} 格，B 铺了 ${second} 格。单位方格一样大，所以${relation}。`,
    };
  },
  'unit-scale': ({from,to,edge,dimension,amount,small}) => {
    const factor=edge**dimension;
    const result=amount*factor;
    const answers=[amount*edge,result,result*10].sort((a,b)=>amount===1 ? b-a : a-b);
    const length=small==='百米'?`${edge} 段 100 米`:`${edge} ${small}`;
    const formula=Array(dimension).fill(edge).join(' × ');
    const complete=dimension===3?'叠满每一层':'铺满整个面';
    return {
      prompt:`把模型分割到「${complete}」，再选出 ${amount} ${from}等于多少${to}。`,
      controls:[control('分割方向个数',1,dimension),choiceControl(`换算结果（${to}）`,answers.map(n=>n.toLocaleString('zh-CN')))],
      draw:([axes])=>`<div class="lab-unit-model ${axes>=2?'grid':''} ${axes===3?'stack':''}" role="img" aria-label="已沿 ${axes} 个方向分割，每边 ${length}"></div><p class="lab-calculation">每边 ${length} · ${axes===1?'沿一条边分割':axes===2?'铺满一层':'按同样方式叠满各层'}${edge>10?`。示意图每条粗格边代表 ${edge/10} ${small}。`:''}</p>`,
      check:([axes,answer])=>axes===dimension&&answers[answer-1]===result,
      hint:`每个方向有 ${edge} 个单位。${dimension===3?'用每层格数乘层数。':'用每排格数乘排数。'}`,
      explain:`1 ${from}等于 ${formula} = ${factor.toLocaleString('zh-CN')} ${to}，所以 ${amount} ${from}等于 ${result.toLocaleString('zh-CN')} ${to}。`,
    };
  },
  'angle-kind': ([degrees]) => {
    const angles=[45,90,135,180,360];
    const kind=angles.indexOf(degrees);
    return {
      prompt:`活动边从起始边转过 ${degrees}°。选出这种角的名称。`,
      controls:[choiceControl('角的名称',angleLabels)],
      draw:()=>angleWheel(degrees),
      check:([selected])=>selected===kind+1,
      hint:'把角度与 90°、180° 和 360° 比较。转一圈的角是 360°。',
      explain:[
        '45° 小于 90°，所以是锐角。',
        '90° 的角是直角。',
        '135° 大于 90°、小于 180°，所以是钝角。',
        '180° 时，两条边方向相反，组成平角。',
        '活动边转一整圈回到起始边，转过 360°，组成周角。',
      ][kind],
    };
  },
  'line-pair': ([degrees]) => ({
    prompt:'把虚线部分延长，观察两条同一平面内的直线，再选择它们的关系。',
    controls:[control('延长线段',0,1),choiceControl('两条直线的关系',['平行','相交但不垂直','互相垂直'])],
    draw:([extended])=>`<div class="lab-line-pair${extended?' extended':''}" style="--turn:${degrees}deg;--offset:${degrees===0?18:degrees===30?26:0}%" role="img" aria-label="两条直线${extended?'已延长':''}，方向角相差 ${degrees} 度"><i></i><i></i></div>`,
    check:([extended,selected])=>extended===1&&selected===(degrees===0?1:degrees===90?3:2),
    hint:'同一平面内，如果两条直线延长也不相交，它们平行。相交时，交角为 90° 才垂直。',
    explain:degrees===0?'两条方向相同的直线延长也不会相交，所以互相平行。':`两条线延长后相交，较小的交角为 ${degrees}°，所以${degrees===90?'互相垂直':'相交但不垂直'}。`,
  }),
  distribute: ([a,b,rows]) => ({
    prompt:`把（${a} + ${b}）× ${rows} 拆成左、右两块的乘法。分别给两块配上算式。`,
    controls:[choiceControl('左侧蓝色这一块',[`${a} + ${rows}`,`${a} × ${rows}`,`${b} × ${rows}`]),choiceControl('右侧绿色这一块',[`${b} × ${rows}`,`${b} + ${rows}`,`${a} × ${b}`])],
    draw:()=>squareGrid(rows,a+b,(_,column)=>column<a?'part-a':'cover',`共 ${rows} 行，左边每行 ${a} 格，右边每行 ${b} 格`),
    check:([first,second])=>first===2&&second===1,
    hint:`两块都有 ${rows} 排。分别把左块和右块每排的格数乘排数。`,
    explain:`（${a} + ${b}）× ${rows} = ${a} × ${rows} + ${b} × ${rows} = ${(a+b)*rows}。括号内的两项都要乘 ${rows}。`,
  }),
  'composite-area': ([width,height,cutWidth,cutHeight,method]) => {
    const total=width*height;
    const missing=cutWidth*cutHeight;
    const result=total-missing;
    return {
      prompt:`用${method===1?'分割法':'补形法'}求缺角图形的面积。每格是 1 平方厘米。`,
      controls:[choiceControl('画出解法',['把图形分成两块','补成完整长方形']),choiceControl('面积（平方厘米）',[missing,result,total])],
      draw:([view])=>{
        const picture=squareGrid(height,width,(row,column)=>{
          if(row<cutHeight&&column>=width-cutWidth) return view===2?'missing-cell':'gap';
          return view===1&&column>=width-cutWidth?'part-a':'cover';
        },`原图 ${width} 列 ${height} 行，右上角缺 ${cutWidth} 列 ${cutHeight} 行`);
        const dimensions=view===1?`${width-cutWidth} × ${height}，以及 ${cutWidth} × ${height-cutHeight}`:view===2?`外框 ${width} × ${height}，缺口 ${cutWidth} × ${cutHeight}`:'';
        return `${picture}${dimensions?`<p class="lab-calculation">${dimensions}</p>`:''}`;
      },
      check:([view,resultIndex])=>view===method&&resultIndex===2,
      hint:method===1?'把蓝色和绿色两块的面积相加，留意缺口。':'先算整个外框，再减去虚线标出的缺口面积。',
      explain:`分割后面积是 ${width-cutWidth} × ${height} + ${cutWidth} × ${height-cutHeight} = ${result}。补形后用 ${width} × ${height} − ${cutWidth} × ${cutHeight}，也得 ${result} 平方厘米。`,
    };
  },
  'fraction-product': ([a,b,c,d]) => ({
    prompt:`用方格表示 ${a}/${b} 的 ${c}/${d}。先从左往右涂列，再从上往下叠涂行。`,
    controls:[control('涂前几列',0,b),control('叠涂前几行',0,d)],
    draw:([columns,rows])=>squareGrid(d,b,(row,column)=>row<rows&&column<columns?'overlap':row<rows?'outline':column<columns?'part-a':'blank',`共 ${b*d} 格，重合 ${columns*rows} 格`),
    check:([columns,rows])=>columns===a&&rows===c,
    hint:`先在 ${b} 列中涂 ${a} 列，再用 ${d} 行中的 ${c} 行表示取其中的 ${c}/${d}。`,
    explain:`一共 ${b*d} 格，重合 ${a*c} 格。${a}/${b} × ${c}/${d} = ${a*c}/${b*d}。`,
  }),
  sector: ([radius,angle,target,change]) => ({
    prompt:`保持${change==='radius'?'圆心角':'半径'}不变，使右侧扇形的面积变成左侧的 ${target} 倍。`,
    controls:[control('右侧半径',1,4,radius),control('右侧圆心角（度）',45,360,angle,45)],
    draw:([r,theta])=>{
      const rate=(r*r*theta)/(radius*radius*angle);
      return `<div class="lab-figure lab-sector"><p>左侧 · 半径 ${radius} · ${angle}°</p>${angleWheel(angle,radius,false)}</div><div class="lab-figure lab-sector"><p>右侧 · 半径 ${r} · ${theta}°</p>${angleWheel(theta,r,false)}</div><p class="lab-calculation">右侧面积 ÷ 左侧面积 = ${Number(rate.toFixed(2))}</p>`;
    },
    check:([r,theta])=>(change==='radius'?theta===angle:r===radius)&&r*r*theta===target*radius*radius*angle,
    hint:change==='radius'?'圆心角相同时，扇形面积随半径的平方变化。':'半径相同时，圆心角变为几倍，扇形面积就变为几倍。',
    explain:change==='radius'?'圆心角相同，半径变为 2 倍，扇形面积变为 2 × 2 = 4 倍。':`半径相同，圆心角变为 ${target} 倍，扇形面积也变为 ${target} 倍。`,
  }),
};

export const mathModels = {
  ...priorityMathModels,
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

const roundStep = value => Math.round(value * 1e6) / 1e6;

function isToggleControl({min,max,step,choices}) {
  return !choices && min===0 && max===1 && (step??1)===1;
}

function toggleText(label, on) {
  if (/延长/.test(label)) return on ? '已延长（点击还原）' : '点击延长线段';
  return on ? '已开启（点击关闭）' : '点击开启';
}

function modelControl({label,min,max,initial,step=1,choices},index,total) {
  const attributes=`id="book-control-${index}" data-control="${index}"`;
  const badge=total>1?`<span class="step-num" aria-hidden="true">${index+1}</span>`:'';
  if (choices) {
    return `<label class="field" for="book-control-${index}"><span class="field-title">${badge}${escapeLab(label)}</span><select ${attributes}>${choices.map((choice,value)=>`<option value="${value}">${escapeLab(choice)}</option>`).join('')}</select></label>`;
  }
  if (isToggleControl({min,max,step,choices})) {
    const on=Number(initial)===1;
    return `<div class="field field-toggle"><span class="field-title">${badge}${escapeLab(label)}</span><input type="hidden" ${attributes} value="${on?1:0}"><button type="button" class="button compact toggle-btn" data-toggle-for="${index}" aria-pressed="${on}">${toggleText(label,on)}</button></div>`;
  }
  return `<div class="field field-range"><label class="field-title" for="book-control-${index}">${badge}${escapeLab(label)}</label><output aria-hidden="true" data-reading="${index}">${initial}</output>
    <div class="stepper-row">
      <button type="button" class="step-btn" data-step-for="${index}" data-delta="${-step}" aria-label="减少 ${escapeLab(label)}">−</button>
      <input type="range" ${attributes} min="${min}" max="${max}" value="${initial}" step="${step}">
      <button type="button" class="step-btn" data-step-for="${index}" data-delta="${step}" aria-label="增加 ${escapeLab(label)}">＋</button>
    </div>
    <div class="range-bounds" aria-hidden="true"><span>${min}</span><span>${max}</span></div>
  </div>`;
}

function modelGuideSteps(controls) {
  const describe = c => {
    if (c.choices) return `在「${c.label}」中选择`;
    if (isToggleControl(c)) return `点击「${c.label}」`;
    return `调节「${c.label}」`;
  };
  if (controls.length >= 2) {
    return [
      `先${describe(controls[0])}`,
      `再${describe(controls[1])}，观察图示变化`,
      '确认无误后点击「检查」',
    ];
  }
  return [
    `${describe(controls[0])}（可拖动滑块或点 − / ＋ 微调）`,
    '观察下方图形与数值变化',
    '确认符合题意后点击「检查」',
  ];
}

function modelActivity(root, model, feedback, checkButton) {
  const guideSteps = modelGuideSteps(model.controls);
  const touched = new Set();
  root.innerHTML=`<ol class="lab-steps-guide" aria-label="操作步骤">${guideSteps.map((text,i)=>
    `<li data-guide-step="${i}" class="${i===0?'is-active':''}"><span class="guide-badge" aria-hidden="true">${i+1}</span><span>${escapeLab(text)}</span></li>`).join('')}</ol>
    <div class="lab-controls">${model.controls.map((c,i)=>modelControl(c,i,model.controls.length)).join('')}</div><div class="lab-model" aria-live="polite"></div>
    ${model.sample?'<button class="button" type="button" data-sample>放回摸球 20 次</button><p class="meta" role="status" data-sample-result></p>':''}`;
  const inputs = [...root.querySelectorAll('[data-control]')];
  const guideItems = [...root.querySelectorAll('[data-guide-step]')];
  const values = () => inputs.map(input=>Number(input.value));
  const sampleResult = root.querySelector('[data-sample-result]');
  function updateGuide() {
    const multi = model.controls.length >= 2;
    const step0Done = touched.has(0);
    const step1Done = multi ? touched.has(1) : touched.size > 0;
    const activeIndex = !step0Done ? 0 : !step1Done ? 1 : 2;
    guideItems.forEach((item, i) => {
      item.classList.toggle('is-done', i < activeIndex);
      item.classList.toggle('is-active', i === activeIndex);
    });
  }
  function syncStepButtons() {
    inputs.forEach((input, index) => {
      if (input.type !== 'range') return;
      const val = Number(input.value), min = Number(input.min), max = Number(input.max);
      const dec = root.querySelector(`[data-step-for="${index}"][data-delta^="-"]`);
      const inc = root.querySelector(`[data-step-for="${index}"]:not([data-delta^="-"])`);
      if (dec) dec.disabled = val <= min;
      if (inc) inc.disabled = val >= max;
    });
  }
  function refresh(changedIndex = null) {
    if (changedIndex !== null) touched.add(changedIndex);
    const current=values();
    current.forEach((value,index)=>{
      const readout=root.querySelector(`[data-reading="${index}"]`);
      if(readout) readout.value=value;
    });
    syncStepButtons();
    updateGuide();
    root.querySelector('.lab-model').innerHTML=model.draw(current);
    if(sampleResult) sampleResult.textContent='';
    feedback('');
  }
  inputs.forEach((input,index)=>input.addEventListener(input.tagName==='SELECT'?'change':'input',()=>refresh(index)));
  root.querySelectorAll('[data-step-for]').forEach(btn=>btn.addEventListener('click',()=>{
    const index=Number(btn.dataset.stepFor);
    const input=inputs[index];
    const next=Math.max(Number(input.min),Math.min(Number(input.max),roundStep(Number(input.value)+Number(btn.dataset.delta))));
    if (next===Number(input.value)) return;
    input.value=String(next);
    refresh(index);
  }));
  root.querySelectorAll('[data-toggle-for]').forEach(btn=>btn.addEventListener('click',()=>{
    const index=Number(btn.dataset.toggleFor);
    const input=inputs[index];
    const next=Number(input.value)===1?0:1;
    input.value=String(next);
    btn.setAttribute('aria-pressed',String(next===1));
    btn.textContent=toggleText(model.controls[index].label,next===1);
    refresh(index);
  }));
  root.querySelector('[data-sample]')?.addEventListener('click',()=>{sampleResult.textContent=model.sample(values());});
  checkButton.disabled=false;
  refresh();
  return {check:()=>model.check(values()),hint:model.hint,explain:model.explain};
}

const cardPictures={
  mountain:'<span class="card-picture picture-mountain" aria-hidden="true"></span>',
  moon:'<span class="card-picture picture-moon" aria-hidden="true"></span>',
  river:'<span class="card-picture picture-river" aria-hidden="true"><i></i><i></i><i></i></span>',
  sun:'<span class="card-picture picture-sun" aria-hidden="true"></span>',
};

function cardsActivity(root, task, feedback, checkButton) {
  const selected = [];
  const targets = new Array(task.tiles.length).fill(-1);
  const map = task.map ? `<ol class="lab-map" aria-label="街道地点，从左到右">${task.map.map(place=>`<li>${escapeLab(place)}</li>`).join('')}</ol>` : '';
  let active = -1;
  const tile = (index, isPlaced) => {
    const label=escapeLab(task.tiles[index]);
    const name=task.tilePictures?.[index];
    const picture=Object.hasOwn(cardPictures,name)?cardPictures[name]:'';
    return `<button type="button" class="token${picture?' token-picture':''}" data-tile="${index}" data-placed="${isPlaced}" aria-pressed="${task.bins?active===index:isPlaced}" ${picture?`aria-label="${label}"`:''}>${picture||label}</button>`;
  };
  function render() {
    const assigned = task.bins ? targets : selected;
    const unplaced = task.tiles.map((_,index)=>index).filter(index=>task.bins?assigned[index]===-1:!assigned.includes(index));
    const board = task.bins
      ? `<div class="lab-bins">${task.bins.map((bin,index)=>`<section><button type="button" class="button" data-bin="${index}" ${active===-1?'disabled':''}>放到「${escapeLab(bin)}」</button><div class="tray">${targets.flatMap((value,i)=>value===index?[tile(i,true)]:[]).join('') || '<p>还没有卡片</p>'}</div></section>`).join('')}</div>`
      : `<p class="meta">你排出的顺序</p><ol class="lab-order">${selected.map(index=>`<li>${tile(index,true)}</li>`).join('') || '<li>从下方选一张卡片开始。</li>'}</ol>`;
    const instructions=task.tilePictures?'先选图卡，再点对应的汉字。点已放好的图卡可以换位置。':task.bins
      ?'先选卡片，再点要放入的分类。点已放好的卡片可以调换分类。':'依次点选卡片。点已排好的卡片可以把它拿回。';
    root.innerHTML=`${map}<p class="meta">${instructions}</p>${board}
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
    check:()=>task.bins?task.targets.every((value,index)=>value===targets[index]):task.order.every((value,index)=>task.tiles[value]===task.tiles[selected[index]]),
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

export function mountTextbookLab(root, experiment, {id, question}) {
  const indices=experiment.cases.map((_,index)=>index);
  const practice=createPractice(labResultEntries(readLabResults()[id]));
  let index=requestedPracticeQuestion(question,indices.length)??practice.firstUnanswered(indices)??0;
  let reviewing=false;
  function openQuestion(nextIndex, fromSummary=false) {
    index=nextIndex;
    reviewing=fromSummary;
    render(true);
  }
  function render(focus=false) {
    const task=experiment.cases[index];
    const showSummary=reviewing||index===indices.length-1;
    const model=mathModels[experiment.kind]?.(task);
    const prompt=model?.prompt??(experiment.kind==='budget'
      ? `You have ¥${task.budget}. Buy the ${task.items[task.required][0]} and save at least ¥${task.saving}. 也可以加选其他商品，记得留够储蓄。`
      : task.prompt);
    root.innerHTML=`<section class="panel exercise textbook-lab">
      ${taskProgressBar(indices,index,i=>practice.status(i))}
      <h2 class="prompt" tabindex="-1">${escapeLab(prompt)}</h2><div class="lab-workspace"></div>
      <div class="actions"><button type="button" class="button primary" data-action="check">检查</button><button type="button" class="button" data-action="hint">提示</button><button type="button" class="button" data-action="reset">重来</button>${index>0?'<button type="button" class="button" data-action="prev">上一题</button>':''}<button type="button" class="button" data-action="next">${showSummary?'查看结果':'下一题'}</button></div>
      <div class="feedback" role="status"></div><details class="result practice-reference" hidden><summary>查看参考解析</summary></details></section>`;
    const workspace=root.querySelector('.lab-workspace');
    const status=root.querySelector('.feedback');
    const checkButton=root.querySelector('[data-action="check"]');
    const nextButton=root.querySelector('[data-action="next"]');
    const reference=root.querySelector('.practice-reference');
    const feedback=(message,tone='')=>{
      status.textContent=message;status.className=`feedback ${tone}`;
      if(!message) {
        reference.hidden=true;reference.open=false;
        checkButton.classList.add('primary');
        nextButton.classList.remove('primary');
      }
    };
    const activity = model ? modelActivity(workspace,model,feedback,checkButton)
      : experiment.kind==='budget' ? budgetActivity(workspace,task,feedback,checkButton)
      : cardsActivity(workspace,task,feedback,checkButton);
    const explanation=document.createElement('p');
    explanation.textContent=activity.explain;
    reference.append(explanation);
    checkButton.addEventListener('click',()=>{
      const correct=activity.check();
      const result=correct?'correct':'incorrect';
      practice.record(index,result);
      const saved=saveLabResult(id,index,result);
      const message=correct?`做对了！${activity.explain}`:`再试一试。${activity.hint}`;
      feedback(`${message}${saved?'':' 浏览器无法保存本题记录。'}`,correct?'good':'bad');
      reference.hidden=correct;
      reference.open=false;
      const progress=root.querySelector('.task-progress');
      if(progress) progress.outerHTML=taskProgressBar(indices,index,i=>practice.status(i));
      bindJumpButtons();
      if(correct) {
        checkButton.classList.remove('primary');
        nextButton.classList.add('primary');
      }
    });
    function bindJumpButtons() {
      root.querySelectorAll('[data-jump-task]').forEach(btn=>btn.addEventListener('click',()=>{
        const target=Number(btn.dataset.jumpTask);
        if(target!==index) openQuestion(target,reviewing);
      }));
    }
    bindJumpButtons();
    root.querySelector('[data-action="hint"]').addEventListener('click',()=>feedback(activity.hint));
    root.querySelector('[data-action="reset"]').addEventListener('click',()=>render(true));
    root.querySelector('[data-action="prev"]')?.addEventListener('click',()=>openQuestion(index-1,reviewing));
    nextButton.addEventListener('click',()=>{
      if(showSummary) {
        root.innerHTML='<section class="panel exercise"></section>';
        practice.showSummary(root.firstElementChild,indices,openQuestion);
      } else openQuestion(index+1);
    });
    if(focus) root.querySelector('.prompt').focus();
  }
  render();
}

export {cardsActivity,modelActivity};
