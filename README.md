# Xeon FM

[中文](https://xeon-space.com/) · [English](https://xeon-space.com/en/)

Xeon 的个人工程作品站。一台用 SVG 绘制的调频收音机是首页入口，七篇带流程图和解剖示意的工程案例是主体。所有界面图形、封面和声音都由代码生成；声音默认关闭，点击播放后才启动 Web Audio。

## 本地运行

Node.js 20+；运行站点不需要安装依赖或 GitHub 凭据。

```sh
npm run dev       # http://127.0.0.1:4321/，监视 public/
npm run check     # 构建，并检查内容完整度、链接、SEO、字体与迁移规则
npm run build     # 输出 dist/
```

## 结构

- `src/content.mjs`：唯一需要常改的内容文件。`projects` 保存七个案例的双语标题、摘要、事实、四阶段流程、四节正文、实现边界、技术栈和交互示意类型；`stations` 是首页收音机的六个频道；`tools` 是四个网页小工具组成的小工具合集，`earlier` 是更早项目的补充列表。正文中不写私有仓库名、客户名或内部地址。
- `src/page.mjs`：主页、作品集、404 的模板和元数据（canonical、hreflang、OG、JSON-LD）。
- `src/cases.mjs`：案例详情页、交互流程条、七种原理示意与上一页/下一页；`src/covers.mjs`：七张按项目生成的 SVG 封面；`src/radio.mjs` 与 `src/icons.mjs`：收音机 SVG 和图标。
- `public/style.css`：版式、中文排版、纸质纹理、响应式与收音机控制层；`public/site.js`：收音机旋钮/键盘/拖动、筛选、目录、阅读进度、流程条和各原理示意；`public/music.js`：六段 Web Audio 乐句与频谱分析。
- `public/fonts/`：自托管字体。`xeon-serif.woff2`（Noto Serif SC 变量字重）用于中文标题，`xeon-sans.woff2`（Noto Sans SC）用于中文正文，拉丁字符用 Newsreader、DM Sans 与 JetBrains Mono。许可证放在同目录。
- `scripts/build.mjs`：生成 18 个本地化页面、404、sitemap.xml、robots.txt、中英 RSS 与 llms.txt。
- `scripts/subset-fonts.py`：把中文字体裁剪到当前页面用到的字符。

## 修改内容时

案例的 schema 在 `src/content.mjs` 顶部注释里。要新增或修改中文文案，改完以后重新生成字体子集，否则新出现的汉字会回退到系统字体：

```sh
python -m pip install fonttools brotli
# 把 NotoSerifSC、NotoSansSC、Newsreader、JetBrainsMono 的 TTF 放到一个目录（来源见脚本注释）
python scripts/subset-fonts.py --source /path/to/ttfs
npm run check
```

原站里仍有对应内容的地址由 `public/_redirects` 301 到新位置；旧博客文章和不再提供的页面保持 404。域名、GitHub 与社交账号在 `src/content.mjs` 顶部设定。

## 部署

Cloudflare Pages 连接 GitHub 仓库，生产分支为 `main`，构建命令是 `npm run build`，发布目录为 `dist/`。`.nvmrc` 指定 Node.js 22；`public/_headers` 配置字体与图片缓存；`public/_redirects` 负责旧地址跳转。推送到 `main` 后会自动构建部署，域名由 Cloudflare DNS 解析到 Pages。页面无外部请求，也没有客户端框架运行时。
