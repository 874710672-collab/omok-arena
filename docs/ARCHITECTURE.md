# 架构说明

```
index.html + style.css
        │
   build/bundle.js  ←── tools_build.py 打包 src/*.js（无依赖）
        │
   ┌────┴─────────────┐
   │  对局状态 app.js  │
   └────┬─────────────┘
        │ 轮到 AI
   ai.js│ decideAIMove
   ┌────┴──────────────────────┐
   │ 1. 一步成五 / 必须堵  → 本地直接走
   │ 2. 必胜杀点 / 必防点  → 本地直接走（forkPts）
   │ 3. 否则调 DeepSeek 选点 → 校验落点合法性与战术失误
   │    失败/超时 → 本地引擎兜底
   └───────────────────────────┘
        │
   llm.js  → api.deepseek.com/chat/completions（浏览器直连，CORS）
   engine.js → search.js（VCF + alpha-beta）+ patterns.js（棋型查表）
```

## 关键点

- **不放水**：`forkPts` 把"落一子即成五/活四/双四/四三/双活三"全部列为必胜手，`chooseMove` 先查这些再搜索；对手的同类点会优先封堵。
- **API + 引擎双保险**：DeepSeek 负责开局/中盘的大局选点；本地引擎负责战术准确性和兜底（超时、报错、落非法点、漏走必胜手都会被纠正，并在日志中标注）。
- **Key 安全**：API Key 只保存于本机 IndexedDB / localStorage，不会进入仓库或任何服务器；`github-pages` 上的页面通过 HTTPS 直连 DeepSeek 官方 API。
- **Service Worker**：`sw.js` 只缓存同源静态文件，API 的 POST 请求不缓存。
