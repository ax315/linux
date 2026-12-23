# 岁时 · ARCHIVE — 完整目录结构与 REST API 接口契约

本文档定义阶段一至阶段四统一的工程目录结构、SQLite 数据模型与前后端 REST API 契约，保证阶段一 Mock 原型在阶段三无缝切换至 Go 静态单容器后端。

---

## 一、完整项目目录结构

```text
suishi-archive/
├── cmd/
│   └── server/
│       └── main.go                     # Go 入口：初始化 SQLite、Storage、ffmpeg Worker、chi 路由与 //go:embed SPA
├── internal/
│   ├── config/
│   │   └── config.go                   # 环境变量配置（PORT, DATA_DIR, ADMIN_PASSWORD_HASH, JWT_SECRET 等）
│   ├── db/
│   │   ├── sqlite.go                   # modernc.org/sqlite 初始化（WAL, foreign_keys=ON, busy_timeout=5000, 读写池分离）
│   │   └── migrations/
│   │       └── 001_init.sql            # 7 张核心表建表与索引
│   ├── model/
│   │   └── models.go                   # 与前端 src/types/archive.ts 1:1 对应的 Go Struct
│   ├── storage/
│   │   ├── storage.go                  # 可插拔 Storage 接口（Put / Open / Delete / URL）
│   │   └── local.go                    # 本地磁盘实现（/data/media，内容 SHA-256 哈希命名，预留 R2/S3 扩展点）
│   ├── worker/
│   │   └── media_worker.go             # 单 Goroutine 串行 ffmpeg 队列（GIF→无声循环 H.264 MP4；MP4 ffprobe 探测免重编码 +faststart）
│   ├── auth/
│   │   └── session.go                  # 访客暗号 Cookie（HttpOnly）与管理员独立 Session 鉴权隔离
│   ├── handler/
│   │   ├── public.go                   # 公开画廊 API（站点配置、合集、媒体、月历、成员、便签、那年今日）
│   │   ├── media_stream.go             # http.ServeContent 媒体与音频流式分发（天然支持 HTTP 206 Range + immutable 强缓存）
│   │   ├── gate.go                     # 暗号校验与登出
│   │   └── admin.go                    # /admin 后台全部 6 大模块接口（上传、打点、叠卡、成员、音频、队列重试）
│   └── embedfs/
│       └── spa.go                      # //go:embed dist/* 与 SPA History Fallback 处理
├── web/                                # 前端工程（React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Zustand）
│   ├── index.html                      # 零海外 CDN，引用本地自托管分片字体
│   ├── vite.config.ts
│   ├── public/
│   │   ├── fonts/noto-serif-sc/        # 本地静态 WOFF2 unicode-range 分片目录（cn-font-split 兼容）
│   │   └── mock/                       # 阶段一高保真原型媒体（WebP 图集、MP3 民乐 BGM、H.264 MP4 动影）
│   └── src/
│       ├── index.css                   # Tailwind v4 @theme 暗房色系与零边框排印规范
│       ├── types/archive.ts            # 全站领域模型（与 Go API 1:1 对齐）
│       ├── mock/                       # 阶段一 14 成员 + 多节日 Mock 数据与真实 ThumbHash 清单
│       ├── stores/
│       │   ├── useAudioStore.ts        # BGM 播放、合集切歌淡入淡出、400ms 视频音频避让 + 独立进度 Store
│       │   └── useArchiveStore.ts      # 门禁态、环境背光、结义便签、灯箱与影院播放器状态
│       ├── utils/
│       │   ├── thumbhash.ts            # ThumbHash Base64 解码与缓存
│       │   ├── format.ts               # 日期、时长、那年今日（±3天）匹配器
│       │   └── posterExport.ts         # 前端 HTML5 Canvas 1080×1920（9:16）典藏分享海报合成
│       ├── components/
│       │   ├── common/                 # GalleryImage（零 CLS + ThumbHash）、AmbientWash（<=8%）、SeasonParticles
│       │   ├── shell/                  # GlobalShell（透明悬浮导航 + 移动端底栏）、AudioMicroControl
│       │   └── gallery/                # BeforeAfterCompare、CharacterPinsOverlay、CinemaVideoModal、GalleryLightbox
│       └── pages/
│           ├── GatePage.tsx            # 页面 0：暗号门禁页（/gate）
│           ├── HomePage.tsx            # 页面 1：总览首页（/）
│           ├── AlbumsPage.tsx          # 页面 2A：合照编年（/albums）
│           ├── AlbumDetailPage.tsx     # 页面 2B：合集沉浸详情（/albums/:slug）
│           ├── CardsPage.tsx           # 页面 3：典藏卡册与 3D 翻卡（/cards）
│           ├── CalendarPage.tsx        # 页面 4：光阴月历（/calendar）
│           ├── MomentsPage.tsx         # 页面 5A：日常留影叠卡瀑布流（/moments）
│           ├── MotionPage.tsx          # 页面 5B：动影集（/motion）
│           ├── MembersPage.tsx         # 页面 6A：结义成员名录（/members）
│           ├── MemberDetailPage.tsx    # 页面 6B：成员个人档案（/members/:id）
│           └── admin/                  # 阶段三：独立后台工作台 6 大模块（/admin）
├── deploy/
│   ├── Dockerfile                      # 多阶段构建（Node 构建前端 → Go CGO_ENABLED=0 静态编译 → Alpine + 静态 ffmpeg）
│   ├── docker-compose.yml              # 单容器部署（0.5GB~1GB RAM 适配 + /data 持久卷）
│   ├── .env.example
│   ├── nginx.conf.example              # 外层宿主机 Nginx 反代与 /media 静态直出示例
│   └── Caddyfile.example               # 外层宿主机 Caddy 反代示例
├── docs/
│   └── API_CONTRACT.md
├── go.mod
└── README.md
```

---

## 二、统一 REST API 接口契约

### 1. 访客门禁与站点基础（`/api/v1`）
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/v1/bootstrap` | 返回站点公开配置（站名、寄语、分类列表、是否开启门禁、当前访客是否已过门禁） |
| `POST` | `/api/v1/gate/verify` | 校验结义暗号哈希，成功签发 `HttpOnly` 访客 Cookie `suishi_gate` |
| `GET` | `/api/v1/home` | 首页聚合数据：置顶 Hero 合集与主图（含 `before_path` & 人物坐标）、`on_this_day` 那年今日、合集列表、珍藏三精选 |

### 2. 公开画廊与媒体流（门禁开启时需携带 `suishi_gate` Cookie）
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/v1/albums?category=&layout=` | 按节日分类或布局模式筛选合集列表 |
| `GET` | `/api/v1/albums/:slug` | 获取单个合集详情、媒体列表、关联人物标点与绑定 BGM |
| `GET` | `/api/v1/cards?character_id=` | 获取全部竖版典藏卡面（支持按成员筛选） |
| `GET` | `/api/v1/calendar?year=2026` | 获取指定年份的 1~12 月《光阴有色》月历与可用年份列表 |
| `GET` | `/api/v1/moments` | 获取日常留影媒体列表（含 `stack_id` 叠卡标识） |
| `GET` | `/api/v1/motion?type=gif_video\|video` | 获取动影集列表（无声循环 MP4 与有声短视频） |
| `GET` | `/api/v1/members` | 获取结义成员名录及出镜次数统计 |
| `GET` | `/api/v1/members/:id?type=` | 获取单个成员详情、参与节日数及跨合集时间倒序出镜媒体 |
| `GET` | `/api/v1/audio` | 获取全局 BGM 音频曲目列表 |
| `GET` | `/api/v1/media/:id/notes` | 获取单张照片的结义便签列表 |
| `POST` | `/api/v1/media/:id/notes` | 免登录发表结义便签 `{ character_id, content }` |
| `GET` | `/media/*` | 基于 `http.ServeContent` 流式分发图片/音频/视频，支持 `HTTP 206 Partial Content` 与 `Cache-Control: public, max-age=31536000, immutable` |

### 3. 后台管理工作台（`/api/v1/admin/*`，独立管理员 Cookie `suishi_admin` 鉴权）
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/api/v1/admin/login` | 管理员独立密码登录，签发 `HttpOnly` Cookie `suishi_admin` |
| `POST` | `/api/v1/admin/logout` | 退出管理会话 |
| `GET` | `/api/v1/admin/overview` | 媒体总数、磁盘空间占用、单 Worker `ffmpeg` 队列状态（pending / processing / failed） |
| `POST` | `/api/v1/admin/jobs/:media_id/retry` | 重试失败的 GIF/视频转码任务 |
| `GET/POST/PUT/DELETE` | `/api/v1/admin/albums[/:id]` | 合集增删改、排序、`layout_mode`、`accent_color`、粒子、绑定 BGM 与 Hero 置顶 |
| `POST` | `/api/v1/admin/media/upload` | 多文件预处理直传（静态图自带浏览器端生成的 `thumb.webp`、`preview.webp`、`thumbhash`、`width`、`height` 与 `orig` 原图，直置 `ready`；GIF/MP4 入队单 Worker 异步封装） |
| `PATCH/DELETE` | `/api/v1/admin/media/:id` | 编辑标题、日期、月历月份、卡面背面文案、绑定对照底片 `before_path`、删除媒体 |
| `POST` | `/api/v1/admin/media/batch` | 批量指定 `taken_at`、一键合并/拆分 `stack_id` 叠卡 |
| `PUT` | `/api/v1/admin/media/:id/pins` | 整体保存可视化打点器提交的人物坐标列表 `[{ character_id, pos_x, pos_y }]` |
| `GET/POST/PUT/DELETE` | `/api/v1/admin/characters[/:id]` | 成员增删改、上传头像、配置流派与主题色 `#RRGGBB` |
| `GET/POST/DELETE` | `/api/v1/admin/audio[/:id]` | 上传与删除自导入 BGM 曲目 |
| `GET/PUT` | `/api/v1/admin/settings` | 更新站名、寄语、分类、门禁开关与暗号哈希 |
| `DELETE` | `/api/v1/admin/notes/:id` | 管理删除访客便签 |
