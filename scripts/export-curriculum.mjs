import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { Workbook, SpreadsheetFile } = await import(require.resolve('@oai/artifact-tool'));
const destination = resolve(process.argv[2] ?? 'dist/curriculum.xlsx');
const previews = process.argv[3];
const editions = [['math','数学'],['chinese','语文'],['english','英语']];
const books = [];
const points = [];

for (const [id,subject] of editions) {
  const volumes = JSON.parse(await readFile(new URL(`../dist/data/${id}.json`,import.meta.url),'utf8'));
  for (const book of volumes) {
    const code = `${id}-${book.grade}${book.term==='上'?'a':'b'}`;
    let count = 0;
    for (const unit of book.units) {
      for (const lesson of unit.lessons) {
        for (const point of lesson.points) {
          count++;
          points.push([subject,book.grade,`${book.term}册`,unit.title,lesson.title,point.title,point.difficulty,
            point.tool,point.practice,point.priority,point.lab?'有对应实验':'待开发',code]);
        }
      }
    }
    books.push({row:[code,subject,book.grade,`${book.term}册`,book.edition,book.verification,book.units.length,count,book.source.title,'打开来源',book.source.indexUrl?'查阅目录':''],source:book.source});
  }
}

const phases = [
  ['P0','数学几何实验室','否','已集成'],
  ['P0','统一教材知识点管理','否','已上线目录与总表'],
  ['P0','英语句型与语法实验室','否','已上线首批训练'],
  ['P0','语文句子结构实验室','否','已上线首批训练'],
  ['P1','英语同步单词与听写','否','已有分册词汇与听写任务'],
  ['P1','汉字笔顺与生字听写','否','已有识字和书写任务'],
  ['P1','英语情景互动实验室','否','已有分单元情景任务'],
  ['P1','语文古诗词实验室','否','已有阅读与背诵任务'],
  ['P1','同步练习与错题本','否','同步练习覆盖目录，已有几何和句型练习记录'],
  ['P2','语文阅读理解实验室','部分','已有按知识点阅读任务'],
  ['P2','数学应用题可视化','部分','已有按知识点应用题任务'],
  ['P2','智能组卷与打印','可选','待开发'],
  ['P3','AI 作文批改','是','待开发'],
  ['P3','AI 口语陪练','是','待开发'],
  ['P3','AI 个性化学习辅导','是','待开发'],
];

const workbook = Workbook.create();
const font = 'Helvetica Neue';
const color = '#233B50';

function worksheet({name,title,headers,rows,tableName,widths,notes,freeze=0}) {
  const sheet = workbook.worksheets.add(name);
  const end = String.fromCharCode(65+headers.length);
  const last = rows.length+6;
  sheet.showGridLines = false;
  const body = sheet.getRange(`B2:${end}${last}`);
  body.format.font = {name:font,size:10,color};
  body.format.verticalAlignment = 'center';
  sheet.getRange('A:A').format.columnWidth = 2.83203125;
  widths.forEach((width,i)=>sheet.getRangeByIndexes(1,i+1,1,1).format.columnWidthPx=width);
  sheet.getRange('A2').values = [['x']];
  sheet.getRange('A2').format.font = {name:font,size:10,color:'#9EABB6'};
  sheet.getRange('B2:B3').values = [[title],[name]];
  sheet.getRange('B2').format.font = {name:font,size:14,bold:true,color};
  sheet.getRange(`B2:${end}2`).format.borders = {bottom:{style:'thin',color:'#B5CCDA'}};
  sheet.getRange('B2').format.rowHeight = 22;
  sheet.getRange('B5').values = [[notes]];
  sheet.getRange('B5').format.font = {name:font,size:10,italic:true,color};
  const data = sheet.getRange(`B6:${end}${last}`);
  data.values = [headers,...rows];
  const table = sheet.tables.add(`B6:${end}${last}`,true,tableName);
  table.style = 'TableStyleLight1';
  table.showBandedRows = false;
  sheet.getRange(`B6:${end}6`).format = {fill:'#F2F2F2',font:{name:font,size:10,bold:true,color},horizontalAlignment:'center',verticalAlignment:'center',rowHeight:14};
  const entries = sheet.getRange(`B7:${end}${last}`);
  entries.format.rowHeight = 14;
  entries.format.wrapText = true;
  const lineEstimate = (value, width) => String(value).split('\n').reduce((n,line) => {
    const pixels = [...line].reduce((sum,char)=>sum+(char.charCodeAt(0)>255?14:7),0);
    return n+Math.max(1,Math.ceil(pixels/(width-12)));
  },0);
  rows.forEach((row,i)=>{
    const lines=Math.max(...row.map((v,j)=>lineEstimate(v,widths[j])));
    if (lines>1) sheet.getRange(`B${i+7}:${end}${i+7}`).format.rowHeight=14*lines+3;
  });
  sheet.freezePanes.freezeRows(6);
  if(freeze) sheet.freezePanes.freezeColumns(freeze);
  return sheet;
}

const main = worksheet({name:'知识点总表',title:'人教版小学知识点及交互工具开发总表',tableName:'KnowledgePoints',
  headers:['学科','年级','册次','单元','课时','知识点','学习难点','交互工具','练习方式','开发优先级','开发状态','教材编号'],rows:points,
  widths:[68,64,64,170,215,220,275,210,235,100,107,100],freeze:2,
  notes:'按学科、年级、册次或优先级筛选。课时为平台编排。教材编号可在「教材版本」查找。'});
main.getRange(`C7:C${points.length+6}`).setNumberFormat('0"年级"');
main.getRange(`K7:K${points.length+6}`).dataValidation = {rule:{type:'list',values:['P0','P1','P2','P3']}};
main.getRange(`L7:L${points.length+6}`).dataValidation = {rule:{type:'list',values:['待开发','开发中','有对应实验','已完成']}};
const sources = worksheet({name:'教材版本',title:'教材版本与目录来源',tableName:'TextbookEditions',
  headers:['教材编号','学科','年级','册次','修订版本','核对说明','单元数','知识点数','来源名称','来源网址','辅助目录'],rows:books.map(book=>book.row),
  widths:[110,62,62,62,255,440,75,82,268,105,105],
  notes:'按孩子学校实际使用的课本复核印次和目录。'});
sources.getRange(`D7:D${books.length+6}`).setNumberFormat('0"年级"');
sources.getRange(`K7:L${books.length+6}`).format.font = {name:font,size:10,color:'#336B87',underline:'single'};
worksheet({name:'开发路线',title:'交互工具开发优先级',tableName:'DevelopmentRoadmap',
  headers:['优先级','开发模块','依赖 AI','开发状态'],rows:phases,widths:[90,235,95,235],
  notes:'知识点的优先级按对应交互工具规划。'});

workbook.recalculate();
for (const [sheetName,range] of [['知识点总表','A1:M12'],['教材版本','A1:L12'],['开发路线','A1:E16']]) {
  if (previews) {
    await mkdir(previews,{recursive:true});
    const preview = await workbook.render({sheetName,range,scale:1,format:'png'});
    await writeFile(resolve(previews,`${sheetName}.png`),new Uint8Array(await preview.arrayBuffer()));
  }
}
await mkdir(dirname(destination),{recursive:true});
const file = await SpreadsheetFile.exportXlsx(workbook);
await file.save(destination);
const links=books.flatMap(({source},i)=>[[`K${i+7}`,source.url],...(source.indexUrl?[[`L${i+7}`,source.indexUrl]]:[])]);
const linkScript=fileURLToPath(new URL('add-source-links.py',import.meta.url));
const result=spawnSync('python3',[linkScript,destination],{input:JSON.stringify(links),encoding:'utf8'});
if (result.status!==0) throw new Error(result.stderr || result.error?.message || '无法写入教材来源超链接');
console.log(`${books.length} 册，${points.length} 个知识点`);
