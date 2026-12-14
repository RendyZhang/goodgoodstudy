import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Script } from 'node:vm';
import { englishAudio } from '../dist/data/english-audio.mjs';

const read = (path, encoding) => readFile(new URL(`../dist/${path}`, import.meta.url), encoding);
const [index, style, appSource, practice, exercise, questions, experimentData, textbookLab, lessonData, lessonLab, geometrySource, workbook, ...curricula] = await Promise.all([
  read('index.html', 'utf8'), read('style.css', 'utf8'), read('app.mjs', 'utf8'),
  read('practice.mjs', 'utf8'), read('exercise.mjs', 'utf8'), read('questions.mjs', 'utf8'), read('textbook-experiments.mjs', 'utf8'),
  read('textbook-lab.mjs', 'utf8'), read('data/lesson-experiments.mjs', 'utf8'), read('lesson-lab.mjs', 'utf8'), read('geometry/index.html', 'utf8'),
  read('curriculum.xlsx'), ...['math', 'chinese', 'english'].map(id => read(`data/${id}.json`, 'utf8')),
]);

const inlineJson = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const embeddedEnglishAudio = Object.fromEntries(await Promise.all(Object.entries(englishAudio).map(async ([prompt, path]) => [
  prompt, `data:audio/mpeg;base64,${(await read(path)).toString('base64')}`,
])));

function replace(source, pattern, replacement) {
  const updated = source.replace(pattern, () => replacement);
  if (updated === source) throw new Error(`Offline build cannot find ${pattern}`);
  return updated;
}

let geometry = replace(geometrySource, 'new URLSearchParams(location.search)', 'new URLSearchParams(window.offlineGeometry.search)');
geometry = replace(geometry, 'location.hash.slice(1)', 'window.offlineGeometry.page');
geometry = replace(geometry, 'openPageFromHash();', `
const offlineReturn = document.querySelector('.platform-return');
offlineReturn.href = window.offlineGeometry.returnUrl;
offlineReturn.target = '_parent';
offlineReturn.addEventListener('click', event => {
  event.preventDefault();
  parent.postMessage('goodgoodstudy-return', '*');
});
openPageFromHash();`);
new Script(geometry.match(/<script>([\s\S]+)<\/script>/)[1]);

const offlineLoaders = `
const assetUrl = path => path;
const readCatalog = async id => offlineCatalog[id];
const readLessonExperiments = async subject => Object.fromEntries(Object.entries(lessonExperiments).filter(([, experiment]) => experiment.subject === subject));
const loadTextbookExperiments = async () => textbookExperiments;
const loadTextbookLab = async () => ({ mountTextbookLab });
const loadLessonLab = async () => ({ mountLessonLab });
const loadExercise = async () => ({ mountExercise, sentenceResults });
const loadQuestions = async () => questions;
const loadPractice = async () => ({ labResultEntries, readLabResults });
`;

const app = [
  [/\/\* @offline-loaders-start \*\/[\s\S]*?\/\* @offline-loaders-end \*\//, offlineLoaders],
  [/const geometry = .*?;\n/, "const geometry = (page, back='#labs/math', variant, grade) => hash(`geometry/${page || 'build'}`, {back, ...(variant ? {variant} : {}), ...(grade ? {grade} : {})});\n"],
  ["['catalog','labs','lab','records'].includes(view)", "['catalog','labs','lab','records','geometry'].includes(view)"],
  ['  nav(state);', "  if (state.view === 'geometry') { openOfflineGeometry(state); return; }\n  closeOfflineGeometry();\n  nav(state);"],
  ['(candidate ?? main).focus({preventScroll:true});', 'if (route().view !== \'geometry\') (candidate ?? main).focus({preventScroll:true});'],
].reduce((source, [pattern, replacement]) => replace(source, pattern, replacement), appSource);

function offlineGeometry() {
  const mainFrame = document.querySelector('#offline-geometry');
  let back = '#labs/math';
  window.addEventListener('message', event => {
    if (event.source === mainFrame.contentWindow && event.data === 'goodgoodstudy-return') location.hash = back;
  });
  function open({key, params}) {
    const requestedBack = params.get('back') ?? '';
    back = /^#(?:home|records|labs(?:\/(?:math|chinese|english))?|catalog\/(?:math|chinese|english))(?:\?.*)?$/.test(requestedBack)
      ? requestedBack
      : '#labs/math';
    const pages = ['build', 'views', 'solve', 'transform', 'nets', 'measure', 'practice', 'exam', 'records'];
    const settings = {
      page: pages.includes(key) ? key : 'build',
      search: params.toString(),
      returnUrl: new URL(back, location.href).href,
    };
    const json = JSON.stringify(settings).replaceAll('<', '\\u003c');
    const setup = `<script>window.offlineGeometry=${json};</scr` + 'ipt>';
    mainFrame.srcdoc = offlineGeometryHtml.replace('<script>', () => `${setup}<script>`);
    document.body.classList.add('geometry-open');
    mainFrame.hidden = false;
    mainFrame.focus();
  }
  function close() {
    if (mainFrame.hidden) return;
    mainFrame.hidden = true;
    mainFrame.removeAttribute('srcdoc');
    document.body.classList.remove('geometry-open');
  }
  return {open, close};
}

const catalog = Object.fromEntries(['math', 'chinese', 'english'].map((id, index) => [id, JSON.parse(curricula[index])]));
const bundled = `(() => {
const offlineCatalog = ${inlineJson(catalog)};
const offlineGeometryHtml = ${inlineJson(geometry)};
const englishAudio = ${inlineJson(embeddedEnglishAudio)};
const {open:openOfflineGeometry, close:closeOfflineGeometry} = (${offlineGeometry.toString()})();
${practice.replaceAll('export function ', 'function ')}
${replace(questions, 'export const questions', 'const questions')}
${replace(exercise, "import { questions } from './questions.mjs';", '').replace(/^import .*? from '\.\/practice\.mjs';$/m, '').replaceAll('export function ', 'function ')}
${replace(experimentData, 'export const textbookExperiments', 'const textbookExperiments')}
${replace(textbookLab, 'export {cardsActivity,modelActivity};', '').replace(/^import .*? from '\.\/practice\.mjs';$/m, '').replaceAll('export function ', 'function ').replace('export const mathModels', 'const mathModels')}
${replace(lessonData, 'export const lessonExperiments', 'const lessonExperiments').replace(/<\/script/gi,'<\\/script')}
${replace(replace(replace(lessonLab, "import {cardsActivity,mathModels,modelActivity} from './textbook-lab.mjs';", ''), "import {englishAudio} from './data/english-audio.mjs';", ''), /^const resolveLessonAudio = .*$/m, 'const resolveLessonAudio = path => path;').replace(/^import .*? from '\.\/practice\.mjs';$/m, '').replaceAll('export function ', 'function ').replace('export const lessonVisual', 'const lessonVisual')}
${app}
})();`;
new Script(bundled);

const offlineStyle = `
body.geometry-open { display:block; }
body.geometry-open > :not(#offline-geometry) { display:none; }
#offline-geometry { width:100%; height:100dvh; border:0; }
#offline-geometry:not([hidden]) { display:block; }
`;
const workbookUrl = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${workbook.toString('base64')}`;
let html = replace(index, '  <script type="module" src="app.mjs"></script>\n', '');
html = replace(html, '<link rel="stylesheet" href="style.css">', `<style>\n${style}\n${offlineStyle}</style>`);
html = replace(html, 'href="curriculum.xlsx" download', `href="${workbookUrl}" download="人教版小学知识点及交互工具开发总表.xlsx"`);
html = replace(html, '</body>', `<iframe id="offline-geometry" title="数学几何实验室" allowfullscreen hidden></iframe>\n<script>${bundled}</script>\n</body>`);

const destination = resolve(process.argv[2] ?? '小学交互式学习平台（离线版）.html');
await mkdir(dirname(destination), {recursive: true});
await writeFile(destination, html);
console.log(destination);
