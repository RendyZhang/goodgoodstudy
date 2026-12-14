# 小学交互式学习平台

面向六三学制。数学和统编语文覆盖一至六年级，英语采用人教版 PEP 三至六年级。可从教材单元进入已关联的实验，也可直接打开专项实验。每册提供修订版本和目录来源，课时安排和练习由平台编排。

GitHub Pages 使用根目录的轻量入口 `index.html`，按需加载 `dist/` 下的脚本、教材目录、分学科实验数据和英语听力音频，避免首屏一次性下载全部资源。如需打包单个可离线打开的 HTML 文件，可运行 `node scripts/build-offline.mjs`（默认输出 `小学交互式学习平台（离线版）.html`）。

## 本地运行

```sh
python3 -m http.server 8766 --bind 127.0.0.1 --directory dist
```

浏览器打开 <http://127.0.0.1:8766/>。平台是静态网站，作答记录保存在当前浏览器和网站地址下。几何实验室保留原有作品、题目和记录的本地存储格式。此前在另一个网站地址或本地文件上的记录可在原入口查看。

## 维护教材和实验

- `dist/data/` 按学科存放教材、单元、课时和知识点。每册用 `grade`、`term` 和 `edition` 标识；用 `source`、`verification` 记录依据。
- 知识点可填写 `lab` 关联专项实验，`variant` 可指定实验内的预设或语言练习主题。运行 `node --test tests/curriculum.test.mjs` 核对教材和实验关联。
- 每册的配套实验定义在 `dist/textbook-experiments.mjs`，并通过同一处知识点的 `lab` 字段关联两个学习入口。
- 知识点实验的题目内容维护在 `dist/lab-content/`。运行 `node scripts/build-curriculum-labs.mjs` 更新目录关联、全量索引和分学科按需加载文件（`dist/data/lessons-{math,chinese,english}.json`）。
- 修改英语听力文本后，在装有 Flo、Reed 美式英语语音和 FFmpeg 的 macOS 上运行 `node scripts/build-english-audio.mjs`，再生成单文件入口。
- 几何实验室集成在 `dist/geometry/`，题型逻辑沿用原有 standalone 页面。语言训练题在 `dist/questions.mjs`。
- `dist/curriculum.xlsx` 由教材 JSON 生成。安装环境提供 `@oai/artifact-tool` 和 `python3` 时，可运行 `node scripts/export-curriculum.mjs` 更新总表。
