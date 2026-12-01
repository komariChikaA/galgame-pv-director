# galgame-pv-director

一个面向 AI Agent（支持本地与云端沙盒）的 **纯 CG / 立绘向 Galgame OP・ED・PV 导演技能**。

基于零构建、确定性可任意 Seek 的 HTML/CSS/Canvas 2D 动效引擎与 Headless Chromium + FFmpeg 渲染管线，直接利用原版事件 CG、干净背景图（BG）、透明立绘、SD 小人与音乐，制作具有商业视觉小说 OP 质感的 1080p/60fps 视频——拒绝敷衍的 FFmpeg 堆图放大、拒绝拼接原版 OP 视频、拒绝廉价 AI 模板文案。

---

## 核心特性

- **通用、去公式化导演流**：预设是按需取用的创作工具箱，而非死板模板；既支持高能快节奏萌系/赛博 OP，也支持克制留白的抒情散文诗 PV 与长篇全曲 MV（30s PV / 90s TV-Size / 3–4 分钟 Full-Song OP / ED）。
- **192 个内置预设（零外部构建依赖）**：
  - **24 套风格主题**（大正浪漫、10s 纯 CG 萌系、超甜马卡龙、盛夏离岛、冬日雪夜、深秋红叶、星空天文台、硬核机甲赛博、童话绘本、潮酷霓虹、昭和老胶片、名门学园、深海沉没、水墨黑白、夕阳天台、哥特暗黑、和风神怪、油画文艺、2020s 电影空气感等）
  - **36 种镜头版式**（含教堂花窗 `stained-glass`、和风障子拉门 `shoji-reveal`、封蜡信笺 `letter-envelope`、万花筒棱镜 `kaleidoscope-prism`、斜切漫画分镜 `manga-panels`、水墨落款 `ink-brush-reveal`、35mm 相机取景器 `viewfinder-memory`、双人斜切对峙 `character-versus`、旋转黑胶 `vinyl-record`、剧场帷幕 `stage-curtain`、黄金比例拼图 `split-mosaic`、3D 漂浮记忆卡 `floating-cards-3d`、杂志封面、齿轮时钟、交错丝带、胶片联系墙、立绘视差舞台、SD 小人巡游等）
  - **36 种转场**（水墨晕染、障子拉门、时钟扇扫、双色丝带扫屏、星形/爱心/菱形/光圈展开、老胶片烧灼、急速推拉缩放、像素方块、RGB 故障切片等）
  - **16 种动态底纹**（青海波、麻叶纹、星空、六边形网格、水彩晕染、学园格纹、五线谱、放射日光、波点等）
  - **16 种 AE 级运镜预设**（心跳脉冲、瞬推/瞬拉、手持漂浮、呼吸缩放、极速甩镜、冲击震动、螺旋漂移等）
  - **24 种确定性 Canvas 粒子**（樱花、萤火虫、红叶、蒲公英絮、黄金蝴蝶、雪花、光玉、雨滴、音符、纸屑、赛博字符雨、动作集中线等）
  - **20 种无损调色滤镜** & **20 种全局叠加层/SVG 装饰框**
- **10 大业界纯 CG OP 制作社风格参考**：内置 PRHYTHM VISION、KIZAWA studio、神月社 / Mju:z、癸乙夜、Iris motion graphics、Key、Type-Moon / 07th Expansion、枕社 Makura / Innocent Grey、Favorite、2020s 现代电影空气感等拆解手册（见 `references/studio-references.md`）。
- **音画分析与反 AI 排版校验**：自动提取音频 BPM、节拍网格、段落能量曲线（`calm`/`groove`/`build`/`climax`/`drop-pause`）与副歌落点；内置反 AI 廉价文案检查与关键帧拼图自检闸门。
- **三级字体解析管线**：支持本地字体目录 / Eagle 字体库检索、Syncthing 跨机按需字体桥接，以及云端无字库环境下自动按分镜字符子集化拉取 Google Fonts 日文字体（SIL OFL）。

---

## 目录结构

```text
galgame-pv-director/
├── SKILL.md                          # Agent 技能主指令
├── agents/openai.yaml                # Agent 元数据
├── assets/pv-template/               # 零构建 HTML/CSS/Canvas 确定性渲染引擎
│   ├── index.html
│   ├── styles.css                    # 基础主题与版式样式
│   ├── presets-v6.css                # v6 扩展主题、版式、底纹、滤镜、叠加层
│   ├── engine.js                     # 核心时间轴与渲染引擎 (window.PVPlayer)
│   └── presets-v6.js                 # v6 扩展运行时模块
├── scripts/
│   ├── new_pv_project.py             # 初始化 PV 项目脚手架（支持 24 套主题）
│   ├── scan_assets.py                # 扫描 CG/立绘/SD 素材并生成 3x3 网格选图拼图
│   ├── analyze_audio.py              # BPM / 节拍 / 段落能量 / Drop 落点 / LRC 分析
│   ├── validate_storyboard.py        # 校验 storyboard.json、反 AI 文案与踩点率统计
│   ├── render_pv.mjs                 # Puppeteer 关键帧 QA 拼图 & FFmpeg MP4 渲染导出
│   ├── find_fonts.py                 # 检索本地或 Eagle 字体库并生成试字样张
│   ├── fetch_web_fonts.py            # 按分镜用字子集化拉取开源 Google Fonts JP
│   ├── export_font_pack.py           # 从本地 Eagle 导出精选字体包与目录索引
│   ├── eagle_font_bridge.py          # 本地 Eagle <-> Syncthing 按需字体桥接守护进程
│   └── request_eagle_fonts.py        # 远端 Agent 向本地字体桥接发起试字/拉取请求
└── references/
    ├── preset-catalog.md             # 24 主题 & 192 预设完整清单与 JSON 示例
    ├── studio-references.md          # 10 大经典 Galgame OP 制作社/导演风格拆解
    ├── storytelling-and-music-sync.md# 5 种通用叙事原型与音画呼吸指南
    ├── era-styles.md                 # 6 大美学家族 / 24 套主题配色与气质速查
    ├── anti-ai-typography.md         # 低文字密度与反 AI 味排版规范
    ├── font-discovery.md             # 三级字体获取与日文字体识别指南
    ├── pacing-templates.md           # 30s PV / TV-Size / Full-Song / ED 节奏参考
    └── storyboard-schema.md          # storyboard.json 完整字段说明
```

---

## 快速开始

### 环境依赖
- **Python 3.10+**：`pillow`、`numpy`
- **Node.js 18+**：`puppeteer`（及系统已安装的 Chrome / Edge / Chromium）
- **FFmpeg**（在 `PATH` 中，用于音频分析与视频压制）

### 基本流程

```bash
# 1. 创建新项目（支持 24 套内置主题）
python scripts/new_pv_project.py my-pv --theme taisho-sakura --mode OP --title "桜色の記憶"

# 2. 扫描素材并生成带 3x3 焦点网格的联系表
python scripts/scan_assets.py ./raw-assets --out my-pv/work/asset-manifest.json --sheet my-pv/work/assets-sheet.png

# 3. 分析音乐 BPM、段落能量与副歌落点
python scripts/analyze_audio.py ./bgm.mp3 --out my-pv/work/audio-map.json

# 4. 获取字体（云端拉取开源日文字体，或使用 find_fonts.py 检索本地/Eagle 字体）
python scripts/fetch_web_fonts.py my-pv --theme taisho-sakura

# 5. 编写 my-pv/storyboard.json 后执行校验
python scripts/validate_storyboard.py my-pv

# 6. 渲染关键帧拼图进行视觉自检
node scripts/render_pv.mjs my-pv --mode keyframes

# 7. 渲染最终 1080p MP4 视频
node scripts/render_pv.mjs my-pv --mode video --fps 30 --audio ./bgm.mp3 --out my-pv/output/pv.mp4
```

---

## 字体与素材版权说明

本仓库**不包含**任何商业字体文件、游戏原版 CG 或音频素材。使用本地商业字体库时，请遵守对应字体的授权协议，勿将商业字体提交至公开仓库；云端无字库场景下 `scripts/fetch_web_fonts.py` 默认仅拉取 SIL OFL 开源协议的 Google Fonts 字体。

## License

[MIT](./LICENSE)
