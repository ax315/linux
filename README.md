# 岁时 · ARCHIVE（四季岁时编年史）

> 面向《逆水寒手游》结义好友（14+ 成员可扩展）的私有数字纪念画廊——长期归档多节日大合照、单人典藏卡面、成套月历、日常截图、循环动图与有声短视频。

![岁时 · ARCHIVE 首页成品预览](./docs/screenshots/preview-home-full.png)

---

## 设计基准与视觉规范

整体以 **Apple Pro 暗色产品页 × Leica 暗房画廊 × MUBI 影展特展 × Linear 暗灰克制层级** 为基准，全站保持一整块连续流动的暗调画布（`#0B0C0E`）：

- **统一暗调与克制点缀**：主画布 `#0B0C0E`、文字象牙白 `#F4F1EA` / 次级灰 `#8E9099` / 弱提示 `#565861`、唯一强调色香槟金 `#C9B38C`（仅用于当前选中态 `1px` 短下划线与微弱点缀）；进入不同节日合集、月历或成员档案时仅投射 `≤ 8%` 低饱和环境背光微晕。
- **零边框 · 去噪音**：摒弃胶囊边框按钮、卡片外框、厚重毛玻璃盒子与杂乱分割线；导航、筛选条与交互操作统一使用纯文字、明暗层级与 `layoutId` 跟随的 `1px` 细线呈现。
- **国内快载自托管排印**：严禁外链海外 Google Fonts；中文纤细衬线体采用本地静态 `Noto Serif SC`（300/400 字重）202 份 `unicode-range` WOFF2 分片自托管（`font-display: swap`，兼容 `cn-font-split`），正文搭配本地打包的 `Inter Variable`，全站数字强制 `tabular-nums`。
- **零布局抖动（CLS = 0）**：所有照片严格锁定原生 `aspect-ratio` 并配合真实 `ThumbHash` 模糊占位渐显。

---

## 核心展陈与交互预览

### 1. 大合照沉浸展厅：底片对比 · 14 位成员人物标点 · 记忆注脚
- **防遮脸渐融 Hero**：多段羽化渐变压在底部边缘，确保前排蹲姿成员面部完整清晰；支持直接在 Hero 与合集详情页拖拽/方向键滑动 `1px` 竖线对比「实机底片」与「暗房精修」，以及点亮全员坐标光点查看流派名片。
- **那年今日回响**：自动匹配往年同月日（±3 天）`taken_at` 记录，在首页留白处以一行微字悄然浮现。
- **PhotoSwipe 灯箱与结义便签**：支持滚轮与移动端双指惯性缩放；侧边抽屉支持免登录点选 14 位成员身份直接留下吐槽与留念。

![底片对比与落雪微粒预览](./docs/screenshots/preview-before-after.png)

### 2. 光阴月历（`/calendar`）与典藏卡册（`/cards`）
- **光阴月历**：全屏单页策展，支持年份切换、鼠标滚轮 / 键盘方向键 / 移动端滑动翻页，以及右侧极纤细月份微标尺与月度氛围色、BGM 联动。
- **典藏卡册**：统一 2:3 无边框竖版网格，支持按成员筛选与「随机翻一张」、悬停 3D 视差微倾、中央暗调舞台正反面 3D 翻卡（背面展示流派、套系、穿搭记录与寄语），以及基于 HTML5 Canvas 实时合成导出 `1080×1920`（9:16）高清分享海报。

| 光阴月历（全屏单页策展） | 典藏卡册（3D 翻卡与 9:16 海报） |
| :---: | :---: |
| ![光阴月历预览](./docs/screenshots/preview-calendar.png) | ![典藏卡册预览](./docs/screenshots/preview-cards.png) |

### 3. 日常叠卡瀑布流 · 动影集 · BGM 音频避让
- **日常留影（`/moments`）**：原生比例锁定的无边框瀑布流，相同 `stack_id` 的同场连拍自动折叠为一叠，右上角裸字标示 `+N`，点开直接在灯箱左右翻阅整组连拍。
- **动影集（`/motion`）**：动图播放无声循环 H.264 MP4 并通过 `IntersectionObserver` 在离屏时自动暂停；短视频列表仅加载首帧 WebP 封面，严禁预载视频流，点击进入纯黑影院播放器。
- **全局音频避让**：导航右侧极简无框单行音频微控件（播放状态与高频进度在 Zustand 中隔离订阅，不触发画廊重渲染）；点播任意 `has_audio = 1` 短视频时，全局 BGM 自动在 `400ms` 内音量淡出暂停，退出视频后平滑淡入恢复。
- **结义成员档案（`/members` & `/members/:id`）**：展示 14 位成员头像、流派专属细线与实时出镜统计，跨合集按时间倒序聚合个人历年全部身影。
- **暗号门禁页（`/gate`）**：整屏模糊暗化合照氛围 + 居中 `1px` 底线输入（当前阶段一原型体验暗号：`岁时`）。

---

## 技术栈与低内存单容器架构规划

| 层级 | 选型 | 说明 |
| --- | --- | --- |
| **前端** | React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Zustand · Motion (`LazyMotion` + `domAnimation`) · PhotoSwipe 5 · ThumbHash · Lucide | 极简暗房视觉、浏览器端 Canvas 预处理与 9:16 海报合成 |
| **后端** | Go 1.24 (`CGO_ENABLED=0`) · `chi/v5` · `modernc.org/sqlite` | 零 CGO 纯静态编译，WAL 模式 + 读写限流，`http.ServeContent` 天然支持 HTTP 206 Range |
| **媒体流水线** | 端云协同 + 单 Worker 串行 `ffmpeg` | 静态图在浏览器端直接产出 `thumb/preview WebP + ThumbHash` 零服务端转码；仅 GIF→MP4 / MP4 `+faststart` 串行队列处理 |
| **部署形态** | `//go:embed` 单二进制 + Alpine 单容器 | 常驻内存 20MB～35MB，适配 0.5GB～1GB RAM 服务器，外层可挂现有 Nginx / Caddy 反代 |

完整目录结构与 REST API 接口契约见 [docs/API_CONTRACT.md](./docs/API_CONTRACT.md)。

---

## 快速启动（阶段一原型预览）

环境要求：Node.js 20+（推荐 Node 22）。

```bash
cd web
npm install
npm run dev
```

启动后访问 `http://localhost:5173` 即可体验页面 0～6 的全部交互（暗号门禁页 `/gate` 体验暗号为 `岁时`）。

校验类型、代码规范与生产构建：

```bash
cd web
npm run lint
npm run build
```

---

## 四阶段开发进度

- [x] **阶段一**：完整目录规划、REST API 契约与前端高保真可交互原型（页面 0～6、14 成员与多节日 Mock、本地分片字体、真实 ThumbHash 与音视频）
- [ ] **阶段二**：Go 纯静态后端（`chi/v5` + `modernc.org/sqlite` + 可插拔 `Storage` + HTTP Range 流式响应 + 单 Worker `ffmpeg` 队列）
- [ ] **阶段三**：前后端联调与独立 `/admin` 管理工作台（6 大模块、浏览器端 Canvas WebP/ThumbHash/视频抽帧预处理上传器、可视化大合照人物打点器）
- [ ] **阶段四**：`//go:embed` 单容器多阶段 `Dockerfile`、`docker-compose.yml`、`.env.example` 与外层 Nginx / Caddy 反代配置
