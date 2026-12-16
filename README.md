# 五子棋 · 对弈 DeepSeek

15 路五子棋网页应用（iPad / iPhone / 桌面浏览器），人与 AI 对弈。

- **规则**：15×15 棋盘，黑先，连五或以上获胜，无禁手。
- **AI**：DeepSeek 大模型选点（浏览器直连 API，Key 只存在你本机），并配一套本地战术引擎（VCF / alpha-beta 搜索）做校验与兜底。**不放水**：自己有一步成五必走、对手一步成五必堵、出现活四/双四/四三/双活三 /VCF 必胜线直接执行；模型选点若漏掉这些战术，会被引擎自动纠正。
- **纯静态**：无需构建、无后端。`index.html` + `style.css` + `build/bundle.js`（所有 `src/*.js` 打包成一个文件）。

## 在线游玩

GitHub Pages：https://874710672-collab.github.io/omok-arena/

第一次使用点右上角 ⚙︎ 填入 DeepSeek API Key（默认 `https://api.deepseek.com/chat/completions`，模型 `deepseek-v4-pro`，思考模式关闭：约 1 秒出招）。也可以用「交换先手」执白后行。

## 本地运行

任何静态服务器都行：

```bash
python3 -m http.server 8080   # 然后打开 http://localhost:8080
```

## 开发与测试

```bash
node test/engine.test.mjs     # 棋型识别 + 基本战术
node test/tactics.mjs         # 关键局面走法回归
node test/selfplay.mjs        # 自对弈速度基准
python3 tools_build.py        # 修改 src/ 后重新打包 build/bundle.js
```

模块：

| 文件 | 作用 |
| --- | --- |
| `src/board.js` | 棋盘基础、坐标、连五判定 |
| `src/patterns.js` | 棋型识别（位运算查表） |
| `src/evaluate.js` | 静态估值 |
| `src/search.js` | 候选生成、VCF、alpha-beta |
| `src/engine.js` | 引擎门面 `chooseMove` |
| `src/llm.js` | DeepSeek API 调用、提示词、落点解析 |
| `src/ai.js` | AI 决策：API + 引擎校验/兜底 |
| `src/render.js` | Canvas 棋盘渲染 |
| `src/app.js` | 对局状态与界面 |
