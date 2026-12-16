# 雨停前开门 · 三章完整版

一款中文手绘叙事经营游戏。你在临江旧街守二十一个游戏日的修理铺，分配工时，选择委托，与街坊交谈，决定要不要续租。三章、三个结局、十件可发现的纪念物。错过关键事件也可以继续。

- 本地启动：`python3 -m http.server 8765`，打开 http://localhost:8765。
- 运行测试：`npm test`（Node.js 20+，没有第三方运行时依赖）。
- 发布：推送至 GitHub 的 `main`；在 **Settings → Pages → Build and deployment → Source** 选 **Deploy from a branch**，使用 `main` 和 `/(root)`。等待 Pages 部署完成。网页资源使用相对路径。
- 存档：同一浏览器自动保存；用游戏内「存档」导出或导入 JSON。浏览器清除站点数据前建议导出备份。
- 不收集数据；无外部运行时请求。场景为生成式原画，旧物插画为项目 SVG，互动音效由 Web Audio 合成。背景音乐「窗边练习曲」为本项目原创，配有轻雨声；网页默认静音，点击开启后循环。生成脚本位于 `tools/make-soundtrack.py`。
