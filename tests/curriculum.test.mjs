import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { Script } from 'node:vm';
import { questions } from '../dist/questions.mjs';
import { textbookExperiments } from '../dist/textbook-experiments.mjs';
import { mathModels } from '../dist/textbook-lab.mjs';
import { lessonExperiments } from '../dist/data/lesson-experiments.mjs';
import { englishAudio } from '../dist/data/english-audio.mjs';
import { lessonVisual, matchesLessonAnswer } from '../dist/lesson-lab.mjs';
import { createPractice, labResultEntries, readLabResults, requestedPracticeQuestion, saveLabResult } from '../dist/practice.mjs';
import { sentenceResults } from '../dist/exercise.mjs';

const read = path => readFile(new URL(`../dist/${path}`,import.meta.url),'utf8');
const geoVariants = {
  'geo-net':new Set(['cube','rect','cylinder','cone','custom']),
  'geo-transform':new Set(['mirror','move','rotate','scale']),
  'geo-measure':new Set(['para','tri','trap','circle','prism','water']),
};

test('每门学科的册次齐全，教学条目和实验链接有效', async () => {
  const app=await read('app.mjs');
  const routes=new Set([...app.matchAll(/^  '((?:geo|zh|en)-[^']+)':\{title:/gm)].map(x=>x[1]));
  Object.keys(textbookExperiments).forEach(route=>routes.add(route));
  Object.keys(lessonExperiments).forEach(route=>routes.add(route));
  const textbookLinks=[];
  const lessonLinks=new Set();
  for (const [subject,start] of [['math',1],['chinese',1],['english',3]]) {
    const books=JSON.parse(await read(`data/${subject}.json`));
    const expected=Array.from({length:7-start},(_,i)=>[`${i+start}上`,`${i+start}下`]).flat();
    assert.deepEqual(books.map(b=>`${b.grade}${b.term}`),expected,subject);
    for (const book of books) {
      assert.ok(book.edition && book.verification && book.units.length,subject);
      assert.equal(new URL(book.source.url).protocol,'https:');
      if(book.source.indexUrl) assert.equal(new URL(book.source.indexUrl).protocol,'https:');
      for (const [unitIndex,unit] of book.units.entries()) {
        assert.ok(unit.title && unit.lessons.length,book.edition);
        for (const lesson of unit.lessons) {
          assert.ok(lesson.title && lesson.points.length,unit.title);
          for (const point of lesson.points) {
            const context=`${subject} ${book.grade}${book.term} ${point.title}`;
            assert.ok(['title','difficulty','tool','practice'].every(field=>typeof point[field]==='string'&&point[field].trim()),context);
            assert.match(point.priority,/^P[0-3]$/,context);
            assert.ok(point.lab,context);
            assert.ok(routes.has(point.lab),context);
            if(Object.hasOwn(textbookExperiments,point.lab)) {
              const experiment=textbookExperiments[point.lab];
              assert.deepEqual([experiment.subject,experiment.grade,experiment.term,experiment.unit,experiment.point],
                [subject,book.grade,book.term,unit.title,point.title],context);
              textbookLinks.push(point.lab);
            }
            if(Object.hasOwn(lessonExperiments,point.lab)) {
              const experiment=lessonExperiments[point.lab];
              assert.ok(!lessonLinks.has(point.lab),context);
              assert.deepEqual([experiment.subject,experiment.grade,experiment.term,experiment.edition,experiment.unit,experiment.unitIndex,experiment.lesson,experiment.point],
                [subject,book.grade,book.term,book.edition,unit.title,unitIndex,lesson.title,point.title],context);
              lessonLinks.add(point.lab);
            }
            if(point.variant) {
              const variants=geoVariants[point.lab]??new Set(questions[point.lab]?.map(q=>q.topic));
              assert.ok(variants.has(point.variant),context);
            }
          }
        }
      }
      assert.equal(textbookLinks.filter(id=>id===`book-${subject}-${book.grade}${book.term==='上'?'a':'b'}`).length,1);
    }
  }
  assert.equal(textbookLinks.length,Object.keys(textbookExperiments).length);
  assert.equal(lessonLinks.size,Object.keys(lessonExperiments).length);
});

test('新实验的题型、答案和操作参数有效', () => {
  for(const [id,experiment] of Object.entries(lessonExperiments)) {
    assert.ok(experiment.title && experiment.description && experiment.tasks.length,id);
    for(const task of experiment.tasks) {
      const label=`${id}: ${task.prompt??task.model}`;
      if(task.kind==='model') {
        assert.ok(Object.hasOwn(mathModels,task.model),label);
        const model=mathModels[task.model](task.args);
        assert.ok(model.prompt && model.explain && model.controls.length,label);
        assert.ok(model.draw(model.controls.map(control=>control.initial)),label);
        continue;
      }
      assert.ok(task.prompt && task.explanation,label);
      if(task.kind==='choice') {
        assert.ok(task.options.length>1 && task.options.every(text=>String(text).trim()),label);
        assert.ok(Number.isInteger(task.answer) && task.options[task.answer]!==undefined,label);
        assert.equal(new Set(task.options.map(String)).size,task.options.length,label);
      } else if(task.kind==='sort') {
        assert.ok(task.tiles.length>1 && task.tiles.every(Boolean),label);
        assert.deepEqual([...task.order].sort((a,b)=>a-b),task.tiles.map((_,index)=>index),label);
      } else if(task.kind==='classify') {
        assert.ok(task.bins.length>1 && task.tiles.length>1,label);
        assert.equal(task.targets.length,task.tiles.length,label);
        assert.ok(task.targets.every(index=>Number.isInteger(index)&&task.bins[index]),label);
      } else if(task.kind==='input') {
        assert.ok(task.answers.length && task.answers.every(answer=>matchesLessonAnswer(String(answer),task.answers,task.unit)),label);
      } else if(task.kind==='write') {
        assert.ok(task.example && task.checklist.length && task.checklist.every(Boolean),label);
      } else if(task.kind==='trace') {
        assert.ok(task.character && task.strokes.length>1,label);
      } else if(task.kind==='adjust') {
        assert.ok(task.controls.length,label);
        for(const control of task.controls) {
          const {min,max,initial,target}=control;
          assert.ok([min,max,initial,target].every(Number.isFinite) && min<=initial && initial<=max && min<=target && target<=max,label);
          const steps=(target-min)/(control.step??1);
          assert.ok(Math.abs(steps-Math.round(steps))<=1e-7,label);
        }
      } else {
        assert.fail(`未知题型 ${task.kind}: ${label}`);
      }
      if(task.visual) {
        const html=lessonVisual(task.visual,task.controls?.map(c=>c.initial));
        assert.ok(html && !/undefined|NaN/.test(html),label);
      }
    }
  }
});

test('输入题接受常用等价格式，并区分用词和符号错误', () => {
  assert.ok(matchesLessonAnswer('1/2',[0.5]));
  assert.ok(matchesLessonAnswer('２，０００ 立方厘米',[2000],'立方厘米'));
  assert.ok(matchesLessonAnswer('−4',[-4]));
  assert.ok(matchesLessonAnswer('We’re ready.',["we're ready"]));
  assert.ok(!matchesLessonAnswer('1,200 平方米',[1200],'立方米'));
  assert.ok(!matchesLessonAnswer('red',["read"]));
});

test('每道英语听力题都有对应的美式音频文件', async () => {
  const prompts = new Set(Object.values(lessonExperiments)
    .filter(experiment => experiment.subject === 'english')
    .flatMap(experiment => experiment.tasks.map(task => task.listen).filter(Boolean)));
  assert.deepEqual(new Set(Object.keys(englishAudio)), prompts);
  await Promise.all(Object.entries(englishAudio).map(async ([prompt, path]) => {
    assert.match(path, /^audio\/english\/[a-f0-9]{16}\.mp3$/, prompt);
    const file = await stat(new URL(`../dist/${path}`, import.meta.url));
    assert.ok(file.isFile() && file.size > 1024, prompt);
  }));
});

test('每册实验有多道任务，模型答案可以通过实际控件输入', () => {
  for(const [id,experiment] of Object.entries(textbookExperiments)) {
    assert.ok(experiment.cases.length>=2,id);
    for(const task of experiment.cases) {
      if(Object.hasOwn(mathModels,experiment.kind)) {
        const model=mathModels[experiment.kind](task);
        const choices=model.controls.reduce((current,{min,max,step})=>current.flatMap(values=>
          Array.from({length:Math.floor((max-min)/step)+1},(_,i)=>[...values,min+i*step])),[[]]);
        assert.equal(choices.filter(model.check).length,1,id);
        assert.ok(model.draw(choices.find(model.check)),id);
        assert.ok(model.hint && model.explain,id);
      } else if (experiment.kind==='budget') {
        assert.ok(task.items[task.required][1]<=task.budget-task.saving,id);
      } else {
        assert.ok(task.prompt && task.explain && task.tiles.length>1,id);
        if(task.bins) {
          assert.equal(task.tiles.length,task.targets.length,id);
          assert.ok(task.targets.every(index=>Number.isInteger(index)&&task.bins[index]),id);
        } else {
          assert.deepEqual([...task.order].sort((a,b)=>a-b),task.tiles.map((_,i)=>i),id);
        }
      }
    }
  }
});

test('语言实验题有有效选项或完整词块顺序', () => {
  for (const set of Object.values(questions)) for (const q of set) {
    assert.ok(q.topic && q.prompt && q.note);
    if(q.tokens) {
      assert.deepEqual([...q.order].sort((a,b)=>a-b),q.tokens.map((_,i)=>i),q.prompt);
    } else {
      assert.ok(q.choices.length>1 && q.choices[q.answer],q.prompt);
    }
  }
});

test('既有几何页面的脚本和平台回链保留', async () => {
  const document=await read('geometry/index.html');
  const originalScript=/<script>([\s\S]+)<\/script>/.exec(document)?.[1];
  assert.ok(originalScript);
  assert.doesNotThrow(()=>new Script(originalScript));
  assert.match(document,/class="platform-return" href="\.\.\/index\.html#labs\/math"/);
  for(const page of ['build','views','solve','transform','nets','measure','practice','records']) {
    assert.ok(document.includes(`['${page}',`),page);
  }
});

test('教材练习可以恢复进度，订正覆盖原结果并保留原有句型记录', t => {
  const saved=new Map([['goodgoodstudy:sentence-records:v1',JSON.stringify([
    {lab:'en-sentence',index:0,correct:false},{lab:'en-sentence',index:0,correct:true},
    {lab:'zh-sentence',index:1,correct:false},
  ])]]);
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{
    if(original) Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value),
  }});
  assert.equal(saveLabResult('lesson-english',0,'incorrect'),true);
  assert.equal(saveLabResult('lesson-chinese',0,'reviewed'),true);
  const practice=createPractice(labResultEntries(readLabResults()['lesson-english']));
  assert.equal(practice.firstUnanswered([0,1]),1);
  assert.equal(saveLabResult('lesson-english',0,'correct'),true);
  assert.deepEqual(labResultEntries(readLabResults()['lesson-english']),[[0,'correct']]);
  assert.deepEqual(labResultEntries(readLabResults()['lesson-chinese']),[[0,'reviewed']]);
  assert.deepEqual([...sentenceResults('en-sentence')],[[0,'correct']]);
  assert.deepEqual([...sentenceResults('zh-sentence')],[[1,'incorrect']]);
  assert.equal(requestedPracticeQuestion('1',2),1);
  assert.equal(requestedPracticeQuestion('2',2),null);
  assert.equal(requestedPracticeQuestion('-1',2),null);
});

test('象形字图卡与汉字配对正确，拼读题先提供重听线索', () => {
  const experiments=Object.values(lessonExperiments);
  const [pictureTask]=experiments.find(item=>item.point==='图形与象形字对应').tasks;
  assert.deepEqual(pictureTask.tilePictures.map((picture,index)=>[picture,pictureTask.bins[pictureTask.targets[index]]]),
    [['mountain','山'],['moon','月'],['river','川'],['sun','日']]);
  const [phonicsTask]=experiments.find(item=>item.point==='A–D 的字母名与常见起始音').tasks;
  assert.match(phonicsTask.hint,/重听.*第一个音/);
  assert.equal(phonicsTask.options[phonicsTask.answer],'A');
  assert.match(phonicsTask.explanation,/apple/);
});

test('分学科按需实验文件与全量实验数据一致，且根入口保持轻量', async () => {
  const merged = {};
  for (const subject of ['math', 'chinese', 'english']) {
    const slice = JSON.parse(await read(`data/lessons-${subject}.json`));
    for (const [id, experiment] of Object.entries(slice)) {
      assert.equal(experiment.subject, subject, id);
      merged[id] = experiment;
    }
  }
  assert.deepEqual(merged, lessonExperiments);
  const rootIndex = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(Buffer.byteLength(rootIndex) < 10 * 1024, '根入口 index.html 应保持轻量');
  assert.match(rootIndex, /href="dist\/style\.css"/);
  assert.match(rootIndex, /src="dist\/app\.mjs"/);
});
