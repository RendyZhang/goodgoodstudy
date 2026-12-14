/* @offline-loaders-start */
const assetUrl = path => new URL(path, import.meta.url).href;
const catalogCache = new Map();
const lessonCache = new Map();
let textbookExperimentsPromise;
let textbookLabPromise;
let lessonLabPromise;
let exercisePromise;
let questionsPromise;
let practicePromise;

async function readCatalog(id) {
  if (!catalogCache.has(id)) {
    const response = fetch(assetUrl(`data/${id}.json`)).then(result => {
      if (!result.ok) throw new Error(`HTTP ${result.status}`);
      return result.json();
    }).catch(error => { catalogCache.delete(id); throw error; });
    catalogCache.set(id, response);
  }
  return catalogCache.get(id);
}

async function readLessonExperiments(subject) {
  if (!lessonCache.has(subject)) {
    const response = fetch(assetUrl(`data/lessons-${subject}.json`)).then(result => {
      if (!result.ok) throw new Error(`HTTP ${result.status}`);
      return result.json();
    }).catch(error => { lessonCache.delete(subject); throw error; });
    lessonCache.set(subject, response);
  }
  return lessonCache.get(subject);
}

const loadTextbookExperiments = () => (textbookExperimentsPromise ??= import('./textbook-experiments.mjs').then(module => module.textbookExperiments));
const loadTextbookLab = () => (textbookLabPromise ??= import('./textbook-lab.mjs'));
const loadLessonLab = () => (lessonLabPromise ??= import('./lesson-lab.mjs'));
const loadExercise = () => (exercisePromise ??= import('./exercise.mjs'));
const loadQuestions = () => (questionsPromise ??= import('./questions.mjs').then(module => module.questions));
const loadPractice = () => (practicePromise ??= import('./practice.mjs'));
/* @offline-loaders-end */

const iconPaths = {
  logo:'M3 7l9-4 9 4-9 4-9-4Zm2 4v5l7 4 7-4v-5m-7 0v9',
  home:'M3 11l9-8 9 8m-2-2v11H5V9m5 11v-6h4v6',
  book:'M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15',
  lab:'M9 3h6m-5 0v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7 15h10',
  cube:'M12 2 3 7v10l9 5 9-5V7l-9-5ZM3 7l9 5 9-5m-9 5v10m5-17.5L8 9.5',
  text:'M4 5h16M4 10h16M4 15h11M4 20h7',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c5 6 5 14 0 20-5-6-5-14 0-20Z',
  records:'M8 4h12v17H4V4h4m0 0V2h8v4H8Zm0 7h8m-8 5h8',
  eye:'M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  transform:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  net:'M9 2h6v6H9zM3 8h18v6H3zm6 0v12h6V8',
  ruler:'m3 16 13-13 5 5L8 21l-5-5Zm5-5 2 2m2-6 2 2m2-6 2 2',
  quiz:'M9 4H5v17h14V4h-4m-6-2h6v4H9Zm-1 12 3 3 5-6',
};
const icon = (id) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPaths[id]}"/></svg>`;
const subjects = {
  math:{title:'数学',year:'一至六年级',symbol:'∑',icon:'cube',edition:'人教版',description:'搭建、观察、变换图形，探索数学规律。'},
  chinese:{title:'语文',year:'一至六年级',symbol:'文',icon:'text',edition:'人教社统编版',description:'认识文字，拆解句子，练习表达。'},
  english:{title:'英语',year:'三至六年级',symbol:'Aa',icon:'globe',edition:'人教版 PEP',description:'拼组英文句子，理解词序和语法。'},
};
const loadedTextbookExperiments = {};
const loadedLessonExperiments = {};
const loadedDedicated = {};
const labs = {
  'geo-build':{title:'立方体搭建',subject:'math',icon:'cube',page:'build',description:'在网格上搭建模型并转动观察。'},
  'geo-views':{title:'三视图观察',subject:'math',icon:'eye',page:'views',description:'观察物体的前面、左面和上面。'},
  'geo-solve':{title:'三视图反推',subject:'math',icon:'eye',page:'solve',description:'根据给定视图反推出可能的立体摆法。'},
  'geo-transform':{title:'图形变换',subject:'math',icon:'transform',page:'transform',description:'在方格纸上操作平移、旋转和轴对称。'},
  'geo-net':{title:'展开与折叠',subject:'math',icon:'net',page:'nets',description:'转动立体模型，检验展开图。'},
  'geo-measure':{title:'面积与体积',subject:'math',icon:'ruler',page:'measure',description:'动手测量平面图形和立体图形。'},
  'geo-quiz':{title:'几何专项练习',subject:'math',icon:'quiz',page:'practice',description:'按年级、难度和题型随机练习。'},
  'zh-sentence':{title:'语文句子结构',subject:'chinese',icon:'text',description:'找句子主干，动手扩句、缩句和改写。'},
  'en-sentence':{title:'英语句型与语法',subject:'english',icon:'globe',description:'拼句子，练习否定、疑问和时态。'},
};
const labGroups = {
  math:[['立体几何',['geo-build','geo-views','geo-solve','geo-net']],['平面几何与测量',['geo-transform','geo-measure']],['专项练习',['geo-quiz']]],
  chinese:[['句子结构',['zh-sentence']]],
  english:[['句型与语法',['en-sentence']]],
};

function registerExperiments(entries, isLesson = false) {
  for (const [id, experiment] of Object.entries(entries)) {
    loadedDedicated[id] = experiment;
    if (isLesson) loadedLessonExperiments[id] = experiment;
    else loadedTextbookExperiments[id] = experiment;
    if (!Object.hasOwn(labs, id)) {
      labs[id] = {
        title:experiment.title,description:experiment.description,
        subject:experiment.subject,icon:subjects[experiment.subject].icon,
      };
    }
  }
}

const main = document.querySelector('#main');
const grades = '一二三四五六';
const volumeName = ({grade,term}) => `${grades[grade-1]}年级${term}册`;
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const subjectKey = (key) => Object.hasOwn(subjects,key) ? key : 'math';
const lessonSubjectFromId = (id) => /^lesson-(math|chinese|english)-/.exec(id ?? '')?.[1] ?? '';
const bookSubjectFromId = (id) => /^book-(math|chinese|english)-/.exec(id ?? '')?.[1] ?? '';
const labKey = (key) => Object.hasOwn(labs,key);
const isKnownLabId = (key) => Boolean(key && (labKey(key) || lessonSubjectFromId(key) || bookSubjectFromId(key)));
const hash = (path, params={}) => `#${path}${Object.keys(params).length ? `?${new URLSearchParams(params)}` : ''}`;
const geometry = (page, back='#labs/math', variant, grade) => `${assetUrl('geometry/index.html')}?${new URLSearchParams({back,...(variant?{variant}:{}),...(grade?{grade}:{})})}${page ? `#${page}` : ''}`;
const validLearningRoute = (route) => /^#(?:catalog\/(?:math|chinese|english)|labs(?:\/(?:math|chinese|english))?)(?:\?.*)?$/.test(route);
const labLink = (id, back=location.hash, variant, grade) => labs[id]?.page
  ? geometry(labs[id].page,back || '#labs/math',variant,id==='geo-quiz'?grade:null)
  : hash(`lab/${id}`,{...(validLearningRoute(back)?{back}:{}),...(variant?{topic:variant}:{})});
const button = (label,href,style='') => `<a class="button ${style}" href="${esc(href)}">${label}</a>`;
const title = (heading, sub) => `<div class="page-title"><h1>${esc(heading)}</h1><p>${esc(sub)}</p></div>`;

document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
document.querySelector('.skip').addEventListener('click', (event) => { event.preventDefault(); main.focus(); });

function route() {
  const [path, raw] = location.hash.slice(1).split('?');
  const [view='home', key=''] = path.split('/');
  return {view: ['catalog','labs','lab','records'].includes(view) ? view : 'home', key, params:new URLSearchParams(raw)};
}

function nav({view,key}) {
  const links = [
    ['home','首页','home',view==='home'], ['catalog','教材同步','book',view==='catalog'&&!key],
    ['labs','专项实验','lab',view==='labs'],
    ['学科'], ...Object.entries(subjects).map(([id,s]) => [`catalog/${id}`,s.title,s.icon,view==='catalog'&&key===id]),
    ['学习记录'], ['records','错题与进度','records',view==='records'],
  ];
  document.querySelector('#navigation').innerHTML = links.map(([path,label,glyph,active]) => label
    ? `<a class="nav-item" ${active?'aria-current="page"':''} href="#${path}">${icon(glyph)}${label}</a>`
    : `<span class="nav-title">${path}</span>`).join('');
  const label = ({catalog:'教材同步',labs:'专项实验',lab:labKey(key)?labs[key].title:'专项实验',records:'错题与进度'})[view];
  document.querySelector('#crumb').innerHTML = view==='home' ? '<strong>首页</strong>' : `<a href="#home">首页</a><span class="crumb-separator" aria-hidden="true">/</span><strong>${esc(label)}</strong>`;
}

function labCard(id, {back=location.hash, variant, grade, heading, detail}={}) {
  const lab = labs[id];
  return `<a class="lab-card ${lab.subject}" href="${esc(labLink(id,back,variant,grade))}"><span class="icon-box">${icon(lab.icon)}</span><span><strong>${esc(heading??lab.title)}</strong><small>${esc(detail??lab.description)}</small></span></a>`;
}

function drawHero(canvas) {
  const context = canvas.getContext('2d');
  context.scale(2,2);
  const poly = (points,color) => {
    context.beginPath();
    points.forEach(([x,y],i) => i ? context.lineTo(x,y) : context.moveTo(x,y));
    context.closePath(); context.fillStyle=color; context.fill();
  };
  const cube = (x,y,s,[top,left,right]) => {
    const a=s*.86,b=s*.46;
    poly([[x,y-b],[x+a,y],[x,y+b],[x-a,y]],top);
    poly([[x-a,y],[x,y+b],[x,y+b+s],[x-a,y+s]],left);
    poly([[x,y+b],[x+a,y],[x+a,y+s],[x,y+b+s]],right);
  };
  context.fillStyle='#c1e9de';context.beginPath();context.ellipse(276,152,136,132,-.18,0,Math.PI*2);context.fill();
  context.strokeStyle='#9ed5c7';context.lineWidth=1;
  for(let i=-4;i<=5;i++){
    context.beginPath();context.moveTo(210+i*20,205+i*10);context.lineTo(306+i*20,155+i*10);context.stroke();
    context.beginPath();context.moveTo(210+i*18,205-i*9);context.lineTo(321+i*18,261-i*9);context.stroke();
  }
  const green=['#85d8c1','#40a992','#177f6c'];
  const blue=['#a9c9ee','#649dd0','#477daa'];
  const gold=['#ffdaa0','#edb36a','#bf7e3c'];
  cube(221,169,51,blue);cube(264,192,51,green);cube(307,169,51,green);
  cube(264,140,51,green);cube(307,117,51,gold);cube(264,89,51,green);
  context.strokeStyle='#4e927f';context.lineWidth=2;
  [[167,93,7],[342,66,6],[361,214,7],[130,153,4]].forEach(([x,y,s]) => {
    context.beginPath();context.moveTo(x-s,y);context.lineTo(x+s,y);context.moveTo(x,y-s);context.lineTo(x,y+s);context.stroke();
  });
}

function home() {
  main.innerHTML = `<section class="hero"><canvas class="hero-art" width="880" height="612" aria-hidden="true"></canvas><div class="hero-content"><h1>小学交互式学习平台</h1><p>跟着人教版课本学，动动手，把知识看明白。</p><div class="actions">${button(`${icon('book')} 按教材学习`,'#catalog','primary')}${button(`${icon('lab')} 探索专项实验`,'#labs')}</div></div></section>
    <div class="section-title"><h2>选择学科</h2></div><div class="course-grid">${Object.entries(subjects).map(([id,s])=>`<section class="course-card ${id}"><div class="course-title"><span class="course-badge" aria-hidden="true">${s.symbol}</span><h3>${s.title}</h3></div><p>${s.description}<br>${s.year} · ${s.edition}</p><div class="actions">${button('教材目录',`#catalog/${id}`,'plain')}${button('专项实验',`#labs/${id}`)}</div></section>`).join('')}</div>
    <div class="section-title"><h2>动手做实验</h2><a class="text-link" href="#labs">查看全部</a></div><div class="featured-grid">${['geo-build','zh-sentence','en-sentence'].map(id=>labCard(id)).join('')}</div>`;
  drawHero(main.querySelector('canvas'));
}

const labsRoute = (subject, grade='', term='') => hash(subject ? `labs/${subject}` : 'labs', {
  ...(grade ? {grade} : {}), ...(term ? {term} : {}),
});
const firstGrade = subject => subject==='english' ? 3 : 1;
const gradeOptions = subject => [...grades].map((name,index)=>[String(index+1),`${name}年级`]).slice(firstGrade(subject)-1);

function linkedLabCards(books, grade, term, back) {
  const byLab = new Map();
  for (const book of books) {
    if ((grade && String(book.grade)!==grade) || (term && book.term!==term)) continue;
    const volume = volumeName(book);
    for (const unit of book.units) for (const lesson of unit.lessons) for (const point of lesson.points) {
      if (!labKey(point.lab)) continue;
      const cards = byLab.get(point.lab) ?? [];
      const dedicated = loadedDedicated[point.lab];
      const lessonExperiment = loadedLessonExperiments[point.lab];
      cards.push(labCard(point.lab, {
        back,variant:point.variant,grade:book.grade,
        heading:lessonExperiment ? point.title : dedicated?.title??point.title,
        detail:lessonExperiment ? lesson.title : dedicated
          ? `${volume} · ${unit.title}` : `${labs[point.lab].title} · ${volume} · ${unit.title}`,
      }));
      byLab.set(point.lab,cards);
    }
  }
  return byLab;
}

function lessonSections(subject,{back,filtered,cards,openVolume}) {
  const volumes = new Map();
  for(const [id,experiment] of Object.entries(loadedLessonExperiments)) {
    if(experiment.subject!==subject || (filtered&&!cards.has(id))) continue;
    const volumeKey = `${experiment.grade}${experiment.term}/${experiment.edition}`;
    const volume = volumes.get(volumeKey)??{label:volumeName(experiment),units:new Map(),count:0};
    const unit = volume.units.get(experiment.unit)??[];
    unit.push(filtered?cards.get(id)[0]:labCard(id,{back,heading:experiment.point,detail:experiment.lesson}));
    volume.units.set(experiment.unit,unit);
    volume.count++;
    volumes.set(volumeKey,volume);
  }
  if(!volumes.size) return '';
  return `<div class="lesson-lab-groups">${[...volumes.values()].map(({label,units,count})=>
    `<details class="result lesson-lab-volume" ${openVolume?'open':''}><summary>${esc(label)}知识点实验（${count}）</summary>
      ${[...units].map(([unit,items],index)=>`<details class="result lesson-lab-unit" ${openVolume&&index===0?'open':''}>
        <summary>${esc(unit)}（${items.length}）</summary><div class="featured-grid">${items.join('')}</div></details>`).join('')}
    </details>`).join('')}</div>`;
}

function labSection(id, {back, filtered, cards, showSubject, openVolume}) {
  const level = showSubject ? 'h3' : 'h2';
  const experimentIds = Object.keys(loadedTextbookExperiments).filter(key=>loadedTextbookExperiments[key].subject===id);
  const textbookCards = filtered ? experimentIds.flatMap(key=>cards.get(key)??[]) : experimentIds.map(key=>{
    const experiment = loadedTextbookExperiments[key];
    return labCard(key,{back,detail:`${volumeName(experiment)} · ${experiment.unit}`});
  });
  const textbookGrid = `<div class="featured-grid">${textbookCards.join('')}</div>`;
  const textbookSection = filtered
    ? (textbookCards.length ? `<${level} class="group-heading">教材配套实验</${level}>${textbookGrid}` : '')
    : (textbookCards.length ? `<details class="result book-lab-list"><summary>教材配套实验（${textbookCards.length}）</summary>${textbookGrid}</details>` : '');
  const lessonMarkup = lessonSections(id,{back,filtered,cards,openVolume});
  const groups = labGroups[id].map(([name,ids]) => {
    const items = filtered ? ids.flatMap(lab => cards.get(lab) ?? []) : ids.map(lab => labCard(lab,{back}));
    if (!items.length) return '';
    return `<${level} class="group-heading">${name}</${level}><div class="featured-grid">${items.join('')}</div>`;
  }).join('');
  const heading = showSubject ? `<h2 class="group-heading">${subjects[id].title}</h2>` : '';
  if (!groups && !textbookSection && !lessonMarkup) return `<section>${heading}<p class="meta">所选范围暂无已关联的实验。 <a class="text-link" href="${labsRoute(id)}">查看全部${subjects[id].title}实验</a></p></section>`;
  const fullGeometry = id==='math' && !filtered
    ? `<p><a class="text-link" href="${esc(geometry('',back))}">打开完整几何实验室</a></p>`
    : '';
  return `<section>${heading}${textbookSection}${lessonMarkup}${groups}${fullGeometry}</section>`;
}

async function directory({key,params}, generation) {
  const subject = Object.hasOwn(subjects,key) ? key : '';
  const levels = gradeOptions(subject);
  const grade = levels.some(([value])=>value===params.get('grade')) ? params.get('grade') : '';
  const term = ['上','下'].includes(params.get('term')) ? params.get('term') : '';
  const filtered = Boolean(grade || term);
  const back = labsRoute(subject,grade,term);
  const ids = (subject ? [subject] : Object.keys(subjects)).filter(id=>!grade || Number(grade)>=firstGrade(id));
  main.innerHTML = title(subject ? `${subjects[subject].title}专项实验` : '专项实验','按学科、年级和册次查找实验。')
    + `<section class="panel" aria-label="筛选专项实验"><div class="filter-row lab-filters">
      ${field('lab-subject','学科',options([['','全部学科'],...Object.entries(subjects).map(([id,s])=>[id,s.title])],subject))}
      ${field('lab-grade','年级',options([['','全部年级'],...levels],grade))}
      ${field('lab-term','册次',options([['','全部册次'],['上','上册'],['下','下册']],term))}
      </div>${filtered?`<p class="meta"><a class="text-link" href="${labsRoute(subject)}">清除年级和册次筛选</a></p>`:''}
    </section><div id="lab-results"><p class="loading" role="status">${filtered?'正在读取教材关联…':'正在加载专项实验…'}</p></div>`;
  const subjectFilter = main.querySelector('#lab-subject');
  const gradeFilter = main.querySelector('#lab-grade');
  const termFilter = main.querySelector('#lab-term');
  for (const select of [subjectFilter,gradeFilter,termFilter]) select.addEventListener('change', () => {
    const nextGrade = Number(gradeFilter.value)>=firstGrade(subjectFilter.value) ? gradeFilter.value : '';
    location.hash = labsRoute(subjectFilter.value,nextGrade,termFilter.value);
  });
  const results = main.querySelector('#lab-results');
  const sectionOptions = {back,filtered,showSubject:!subject,openVolume:Boolean(grade&&term)};
  const [textbookResult, lessonResults, catalogResults] = await Promise.all([
    loadTextbookExperiments().then(value => ({status:'fulfilled',value}), reason => ({status:'rejected',reason})),
    Promise.allSettled(ids.map(readLessonExperiments)),
    filtered ? Promise.allSettled(ids.map(readCatalog)) : Promise.resolve([]),
  ]);
  if (generation!==renderCount) return;
  if (textbookResult.status==='fulfilled') registerExperiments(textbookResult.value);
  for (const entry of lessonResults) {
    if (entry.status==='fulfilled') registerExperiments(entry.value, true);
  }
  if (!filtered) {
    results.innerHTML = ids.map(id=>labSection(id,sectionOptions)).join('');
    return;
  }
  results.innerHTML = ids.map((id,index) => {
    const entry = catalogResults[index];
    return entry.status==='fulfilled'
      ? labSection(id,{...sectionOptions,cards:linkedLabCards(entry.value,grade,term,back)})
      : `<section><h2 class="group-heading">${subjects[id].title}</h2><p class="meta">教材关联加载失败。 <a class="text-link" href="${labsRoute(id)}">查看全部${subjects[id].title}实验</a></p></section>`;
  }).join('');
}

const options = (list,selected) => list.map(([value,label])=>`<option value="${esc(value)}" ${String(value)===String(selected)?'selected':''}>${esc(label)}</option>`).join('');
const field = (id,label,body) => `<label class="field">${label}<select id="${id}">${body}</select></label>`;

async function textbook({key,params}, generation) {
  const id = subjectKey(key); const subject = subjects[id];
  main.innerHTML = title(`${subject.title}教材目录`,`${subject.edition} · ${subject.year}`)+'<p class="loading" role="status">正在加载教材目录…</p>';
  let books;
  try { books = await readCatalog(id); }
  catch {
    if (generation===renderCount) main.querySelector('.loading').textContent = '教材目录加载失败，请刷新后重试。';
    return;
  }
  if (generation!==renderCount) return;
  const grade = [...new Set(books.map(b=>b.grade))].find(n=>String(n)===params.get('grade')) ?? books[0].grade;
  const term = params.get('term') === '下' ? '下' : '上';
  const editions = books.filter(b=>b.grade===grade&&b.term===term);
  const book = editions.find(b=>b.edition===params.get('edition')) ?? editions[0];
  if (!book) {main.querySelector('.loading').textContent='这册教材暂未录入。';return;}
  const unit = /^\d+$/.test(params.get('unit')??'') && Number(params.get('unit'))<book.units.length ? params.get('unit') : '';
  const q = params.get('q') ?? '';
  let entry = lessonSubjectFromId(params.get('entry')??'') ? params.get('entry') : '';
  main.innerHTML = title(`${subject.title}教材目录`,`${subject.edition} · ${subject.year}`)+`<section class="panel" aria-label="筛选教材"><div class="filter-row">
    ${field('subject','学科',options(Object.entries(subjects).map(([n,s])=>[n,s.title]),id))}
    ${field('grade','年级',options([...new Set(books.map(b=>b.grade))].map(n=>[n,`${grades[n-1]}年级`]),grade))}
    ${field('term','册次',options([['上','上册'],['下','下册']],term))}
    ${field('unit','单元',options([['','全部单元'],...book.units.map((u,n)=>[n,u.title])],unit))}
    ${editions.length>1?field('edition','教材修订版',options(editions.map(b=>[b.edition,b.edition]),book.edition)):''}
    </div><p class="meta">${esc(book.edition)}。${esc(book.verification)} <a href="${esc(book.source.url)}" target="_blank" rel="noreferrer">${esc(book.source.title)}</a>${book.source.indexUrl?` · <a href="${esc(book.source.indexUrl)}" target="_blank" rel="noreferrer">目录索引</a>`:''}</p></section>
    <label class="field">搜索本册知识点<input id="search" type="search" value="${esc(q)}" placeholder="例如：展开图、扩句、一般疑问句"></label><div id="results"></div>`;
  const volume = {grade,term,...(editions.length>1?{edition:book.edition}:{})};
  const getBack = (unitIndex=unit) => {
    const search=main.querySelector('#search').value.trim();
    return hash(`catalog/${id}`,{...volume,...(unitIndex!==''?{unit:unitIndex}:{}),...(search?{q:search}:{}),...(entry?{entry}:{})});
  };
  function results() {
    const query = main.querySelector('#search').value.trim().toLowerCase();
    const visible = book.units.flatMap((u,n) => {
      if (unit!=='' && n!==Number(unit)) return [];
      const lessons = u.lessons.map(lesson=>({...lesson,points:lesson.points.filter(p=>
        (!entry || entry===p.lab) && [u.title,lesson.title,p.title,p.difficulty].join(' ').toLowerCase().includes(query))})).filter(l=>l.points.length);
      return lessons.length ? [{...u,lessons,n}] : [];
    });
    main.querySelector('#results').innerHTML = visible.map((u,i) => `<details class="result" data-unit="${u.n}" ${i===0||query?'open':''}><summary>${esc(u.title)}</summary>${u.lessons.map(lesson=>`<div class="lesson"><h3>${esc(lesson.title)}</h3>${lesson.points.map(p=>`<div class="point"><div><h4>${esc(p.title)}</h4><p>${esc(p.difficulty)}</p></div>${isKnownLabId(p.lab) ? button('打开实验',labLink(p.lab,getBack(u.n),p.variant,grade),'compact') : '<span class="availability">实验待开发</span>'}</div>`).join('')}</div>`).join('')}</details>`).join('') || '<p class="missing">本册没有找到匹配的知识点。</p>';
  }
  for (const filter of ['subject','grade','term','unit','edition']) {
    const select=main.querySelector(`#${filter}`);
    select?.addEventListener('change',() => {
      const value = select.value;
      location.hash = filter==='subject' ? hash(`catalog/${value}`) : hash(`catalog/${id}`,{...(filter==='unit'?volume:{grade,term}),[filter]:value});
    });
  }
  main.querySelector('#search').addEventListener('input', () => { entry='';history.replaceState(null,'',getBack());results(); });
  results();
}

function safeBack(value, fallback) {
  return value==='#records' || validLearningRoute(value) ? value : fallback;
}

async function renderRecords(root, generation) {
  root.innerHTML = '<p class="loading" role="status">正在加载学习记录…</p>';
  try {
    const [{ labResultEntries, readLabResults }, { sentenceResults }, questions] = await Promise.all([
      loadPractice(), loadExercise(), loadQuestions(),
    ]);
    if (generation!==renderCount) return;
    const saved = readLabResults();
    const savedIds = Object.keys(saved);
    const needBook = savedIds.some(id => Boolean(bookSubjectFromId(id)));
    const lessonSubjects = [...new Set(savedIds.map(lessonSubjectFromId).filter(Boolean))];
    const [tbExps, ...lessonSets] = await Promise.all([
      needBook ? loadTextbookExperiments() : Promise.resolve(null),
      ...lessonSubjects.map(readLessonExperiments),
    ]);
    if (generation!==renderCount) return;
    if (tbExps) registerExperiments(tbExps);
    lessonSets.forEach(set => registerExperiments(set, true));

    const entries=[];
    for(const [id,results] of Object.entries(saved)) {
      if(!Object.hasOwn(loadedDedicated,id)) continue;
      const experiment=loadedDedicated[id];
      const tasks=experiment.tasks??experiment.cases;
      for(const [index,status] of labResultEntries(results)) {
        if(index>=tasks.length) continue;
        entries.push({subject:experiment.subject,status,href:hash(`lab/${id}`,{question:index,back:'#records'}),
          title:`${experiment.title} · 第 ${index+1} 题`,detail:`${volumeName(experiment)} · ${experiment.unit}`});
      }
    }
    for(const [id,set] of Object.entries(questions)) {
      for(const [index,status] of sentenceResults(id)) {
        entries.push({subject:labs[id].subject,status,href:hash(`lab/${id}`,{question:index,back:'#records'}),
          title:set[index].prompt,detail:set[index].topic});
      }
    }
    const mistakes=entries.filter(entry=>entry.status==='incorrect');
    root.innerHTML=`<section class="panel"><h2>学习进度</h2><p class="meta">每道题按最近一次作答统计。</p>
      <dl class="practice-counts">${Object.entries(subjects).map(([id,subject])=>{
        const items=entries.filter(entry=>entry.subject===id);
        const count=status=>items.filter(entry=>entry.status===status).length;
        const reviewed=count('reviewed');
        return `<div><dt>${subject.title}</dt><dd>已作答 ${items.length} 道 · 答对 ${count('correct')} 道 · 待订正 ${count('incorrect')} 道${reviewed?` · 完成自评 ${reviewed} 道`:''}</dd></div>`;
      }).join('')}</dl>
      <h2>待订正的题目</h2>${mistakes.length?`<ul class="records-list">${mistakes.map(entry=>
        `<li><a class="text-link" href="${esc(entry.href)}">${esc(entry.title)}</a><span>${subjects[entry.subject].title} · ${esc(entry.detail)}</span></li>`).join('')}</ul>`:
        '<p class="meta">暂无待订正题目。</p>'}</section>`;
  } catch {
    if (generation===renderCount) root.innerHTML='<p class="missing">学习记录加载失败，请刷新后重试。</p>';
  }
}

async function openLab(state, generation) {
  const {key, params} = state;
  if (labs[key]?.page) { location.replace(labLink(key)); return; }
  main.innerHTML = title(labs[key]?.title ?? '专项实验', labs[key]?.description ?? '') + '<p class="loading" role="status">正在加载实验内容…</p>';
  try {
    const lessonSubject = lessonSubjectFromId(key);
    const bookSubject = bookSubjectFromId(key);
    let mountFn;
    let dedicated = null;
    if (lessonSubject) {
      const [lessons, { mountLessonLab }] = await Promise.all([readLessonExperiments(lessonSubject), loadLessonLab()]);
      if (generation!==renderCount) return;
      registerExperiments(lessons, true);
      if (!Object.hasOwn(lessons, key)) { home(); return; }
      dedicated = lessons[key];
      mountFn = (activity, practiceOptions) => { stopLessonAudio = mountLessonLab(activity, dedicated, practiceOptions); };
    } else if (bookSubject) {
      const [tbExps, { mountTextbookLab }] = await Promise.all([loadTextbookExperiments(), loadTextbookLab()]);
      if (generation!==renderCount) return;
      registerExperiments(tbExps);
      if (!Object.hasOwn(tbExps, key)) { home(); return; }
      dedicated = tbExps[key];
      mountFn = (activity, practiceOptions) => mountTextbookLab(activity, dedicated, practiceOptions);
    } else if (labKey(key)) {
      const { mountExercise } = await loadExercise();
      if (generation!==renderCount) return;
      mountFn = (activity) => mountExercise(activity, key, params);
    } else {
      home();
      return;
    }

    const lab = labs[key];
    nav(state);
    const back = safeBack(params.get('back'), labsRoute(lab.subject, dedicated?.grade, dedicated?.term));
    const subtitle = dedicated ? `${subjects[lab.subject].title} · ${volumeName(dedicated)} · ${dedicated.unit}` : lab.description;
    const pointLink = dedicated ? hash(`catalog/${lab.subject}`, {
      grade:dedicated.grade,term:dedicated.term,q:dedicated.point,
      ...(dedicated.unitIndex===undefined?{}:{unit:dedicated.unitIndex,edition:dedicated.edition,entry:key}),
    }) : '';
    const source = !dedicated ? '' : dedicated.title===dedicated.point
      ? `<p class="meta lab-source"><a class="text-link" href="${esc(pointLink)}">查看教材知识点</a></p>`
      : `<p class="meta lab-source">教材知识点 · <a class="text-link" href="${esc(pointLink)}">${esc(dedicated.point)}</a></p>`;
    const returnLabel = back==='#records' ? '返回学习记录' : back.startsWith('#labs') ? '返回专项实验' : '返回教材目录';
    main.innerHTML = title(lab.title, subtitle) + source + `<div id="activity"></div>${button(returnLabel, back)}`;
    const activity = main.querySelector('#activity');
    const practiceOptions = {id:key, question:params.get('question')};
    mountFn(activity, practiceOptions);
  } catch {
    if (generation===renderCount) main.innerHTML = title('专项实验', '') + '<p class="missing">实验加载失败，请刷新后重试。</p>';
  }
}

let renderCount = 0;
let stopLessonAudio;
function render() {
  stopLessonAudio?.();
  stopLessonAudio=undefined;
  const state = route();
  const generation = ++renderCount;
  nav(state);
  if (state.view==='catalog') { void textbook(state,generation); return; }
  if (state.view==='labs') { void directory(state,generation); return; }
  if (state.view==='lab' && isKnownLabId(state.key)) { void openLab(state,generation); return; }
  if (state.view==='records') {
    main.innerHTML=title('错题与进度','本浏览器上的练习和错题。')+`<div id="activity"></div><p><a class="text-link" href="${esc(geometry('records','#records'))}">查看几何实验室记录</a></p>`;
    void renderRecords(main.querySelector('#activity'),generation);
    return;
  }
  home();
}

window.addEventListener('hashchange', () => {
  const previous = document.activeElement?.id;
  render();
  window.scrollTo(0,0);
  const candidate = /^lab-(subject|grade|term)$/.test(previous) ? document.getElementById(previous) : null;
  (candidate ?? main).focus({preventScroll:true});
});
render();
