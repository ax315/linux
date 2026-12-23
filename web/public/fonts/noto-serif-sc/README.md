# 自托管中文字体分片目录

本目录存放本地静态 `Noto Serif SC`（300 / 400 字重）按 `unicode-range` 切分的 `.woff2` 分片与 `fonts.css`，浏览器仅按页面实际出现的汉字按需加载对应分片，完全不依赖 Google Fonts 海外 CDN。

如需替换为其他自托管衬线体，可使用 `cn-font-split` 重新切分至本目录并保持 `font-display: swap`。
