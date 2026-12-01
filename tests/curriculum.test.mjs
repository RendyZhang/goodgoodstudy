import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Script } from 'node:vm';
import { questions } from '../dist/questions.mjs';
import { textbookExperiments } from '../dist/textbook-experiments.mjs';
import { mathModels } from '../dist/textbook-lab.mjs';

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
  const textbookLinks=[];
  for (const [subject,start] of [['math',1],['chinese',1],['english',3]]) {
    const books=JSON.parse(await read(`data/${subject}.json`));
    const expected=Array.from({length:7-start},(_,i)=>[`${i+start}上`,`${i+start}下`]).flat();
    assert.deepEqual(books.map(b=>`${b.grade}${b.term}`),expected,subject);
    for (const book of books) {
      assert.ok(book.edition && book.verification && book.units.length,subject);
      assert.equal(new URL(book.source.url).protocol,'https:');
      if(book.source.indexUrl) assert.equal(new URL(book.source.indexUrl).protocol,'https:');
      for (const unit of book.units) {
        assert.ok(unit.title && unit.lessons.length,book.edition);
        for (const lesson of unit.lessons) {
          assert.ok(lesson.title && lesson.points.length,unit.title);
          for (const point of lesson.points) {
            const context=`${subject} ${book.grade}${book.term} ${point.title}`;
            assert.ok(['title','difficulty','tool','practice'].every(field=>typeof point[field]==='string'&&point[field].trim()),context);
            assert.match(point.priority,/^P[0-3]$/,context);
            if(point.priority==='P0') assert.ok(point.lab,context);
            if(!point.lab) continue;
            assert.ok(routes.has(point.lab),context);
            if(Object.hasOwn(textbookExperiments,point.lab)) {
              const experiment=textbookExperiments[point.lab];
              assert.deepEqual([experiment.subject,experiment.grade,experiment.term,experiment.unit,experiment.point],
                [subject,book.grade,book.term,unit.title,point.title],context);
              textbookLinks.push(point.lab);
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
