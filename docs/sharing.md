# 分享图与静态分享地址

每篇已发布的 Blog 文章、笔记和 PDF 文档都有一个独立静态地址，并配一张 1200×630 的标题卡片。静态地址中的分享元信息不需要执行 JavaScript；文章与笔记的正文可由阅读器增强，文档页全部为静态 HTML。文章在 `https://blog.nymphilia.com/`，笔记在 `https://wiki.nymphilia.com/`，文档在 `https://docs.nymphilia.com/`，都由 `src/config/sites.mjs` 配置。

文中的 `npm run …` 命令在 `web/` 里运行，包括下文的 `python3 -m unittest`；`src/`、`public/`、`scripts/` 指 `web/` 下的目录。

## 地址规则

| 文件                                          | 静态分享地址                                     |
| --------------------------------------------- | ------------------------------------------------ |
| `content/blog/moments.md`                     | `blog.nymphilia.com/moments/`                    |
| `content/blog/2026/note.md`                   | `blog.nymphilia.com/2026/note/`                  |
| `content/notes/source/ta_timestep_control.md` | `wiki.nymphilia.com/source/ta_timestep_control/` |
| `content/notes/零散想法.md`                   | `wiki.nymphilia.com/零散想法/`（浏览器自动编码） |
| `content/docs/summaries/linear-algebra.pdf`   | `docs.nymphilia.com/summaries/linear-algebra/`   |

- `src/config/sharing.mjs` 是唯一的地址生成规则，站点导航、构建期静态页、sitemap、订阅源和正文互链共用它；各使用方共用同一实现。
- 每篇文档另有一个不随网址变的名字，`/blog/<地址>/`、`/notes/<地址>/` 或 `/docs/<地址>/`（`pageName`）：正文里互相引用、评论的讨论标识、后端接口和订阅源的条目标识都用它。`addressOf` 把名字换成此刻所在的站上的地址。
- 构建为每篇文档输出真实的 `<地址>/index.html`；开发服务器提供相同地址并随内容修改刷新，未知地址返回该站的 `404.html`。
- 文章原来在 `nymphilia.com/blog/` 下，服务器把那里的地址永久跳转到新地址（`deploy/caddy/nymphilia.caddy`）。笔记原来在 `nymphilia.com/notes/` 下，那里的每个旧地址都有一个转发页，把读者连同搜索词和章节转到 wiki；它的 `canonical` 也指向新地址。搜索引擎据此更新。
- 旧的 `/blog/?post=<地址>` 与 `/notes/?post=<地址>` 继续可用，`canonical` 指向静态地址，旧书签不会失效；`q`、`sort` 仍保留列表筛选。
- 浏览器执行 JavaScript 后兼容旧地址：列表条目带有该篇的静态地址与卡片路径（`share: { path, image }`），客户端渲染时更新 `canonical`、`og:type`、`og:url`、`og:image`、`og:image:alt`、`twitter:image` 与 `twitter:image:alt`；条目缺少卡片信息时保留入口 HTML 里的分享图。不执行 JavaScript 的社交爬虫访问旧查询地址时仍读取列表元信息，因此对外分享应使用静态地址。

## 静态页内容

静态页复制对应入口的 HTML 外壳（同一份脚本、样式、订阅发现链接和主题脚本），再逐篇替换：

| 标签                                                        | 内容                                   |
| ----------------------------------------------------------- | -------------------------------------- |
| `<title>`、`description`                                    | 文章标题与摘要                         |
| `og:type`                                                   | `article`                              |
| `og:title`、`og:description`、`og:url`、`og:image`          | 标题、摘要、静态地址、分享图绝对地址   |
| `og:image:width`、`og:image:height`、`og:image:alt`         | `1200`、`630`、卡片说明                |
| `twitter:card` 及 `twitter:title` / `description` / `image` | `summary_large_image` 与同一张卡片     |
| `article:published_time`、`article:modified_time`           | YAML 或 Git 解析出的发布时间与编辑时间 |
| `author`、`article:section`、`article:tag`                  | 作者、分区与标签                       |
| `<link rel="canonical">`                                    | 静态地址                               |

`<noscript>` 会替换为标题、摘要和原文链接。构建时，头部末尾还会列出该篇脚本运行后才会请求的文件：阅读器（`articlesPlugin` 的 `reader` 选项）及其依赖、该篇正文，以及含公式文档的 KaTeX 样式（`modulepreload` / `preload`）。浏览器因此与入口脚本同时下载它们；外壳已引用的文件和其他文档的正文不会列出，`verify-build` 会检查每页只提前请求自己的正文。开发服务器不加这些链接。其他整页由构建写入各自的 `canonical`、`og:url` 与主页的分享图，星图页、博客、wiki 和文档站写入自己的那张，因此每个页面都有分享预览。

[私密文章](writing.md#私密文章)的静态页只说列表上公开的内容：标题（`unlisted` 时写 “A locked post” / “A locked note”）、发布与编辑时间和分区（`unlisted` 时都不写），摘要换成 “This post is for friends and family. Sign in to read it.” 一类的提示；不写作者和标签，使用博客（笔记用 wiki）的分享图而不生成标题卡片，并标注 `robots: noindex`。`locked-article` 标明这是私密文章，头部只提前请求打开它要用的脚本，不出现正文的任何线索。

## 分享图

- 沿用蓝天主视觉：`public/images/summer-sky.webp` 顶部对齐裁切，叠加柔和的左向渐变和底部淡出，保留右侧主视觉。衬线斜体标题、细线眉题与作者署名呼应首页，摘要采用常规字重无衬线字体，配色取自 `src/styles/global.css`。
- 输出 1200×630 渐进式 JPEG（质量 88），当前每张约 110–125 KB：社交平台都支持，仓库体积也可控。
- 文件名为 `public/images/share/<集合>/<地址>.<摘要>.jpg`，地址分段编码为安全文件名，图片 URL 再按文件路径编码；摘要取标题、摘要、作者、分区、域名、`CARD_VERSION` 与蓝天图片内容的 SHA-256 前 10 位。
- 页脚显示作者署名与所在的网站，例如 `blog.nymphilia.com`；Git 推导的日期不参与卡片，提交前生成的图片在提交后仍有效。文章 HTML 元信息保留真实日期。
- 任何一项输入变化都会产生新文件名，构建与测试据此判断卡片是否过期，不会出现“标题改了分享图还是旧的”。

```sh
npm run share:cards   # 渲染全部分享图，并删除不再被引用的旧文件
npm run share:check   # 只检查缺失或过期，CI 不需要 Python
```

生成需要 Python 3 与 Pillow（`python3 -m pip install Pillow`），`SHARE_PYTHON` 可以指定解释器。渲染使用系统中文字体与衬线字体（macOS 上为 New York Italic、Baskerville、Songti SC、Hiragino Sans GB），`SHARE_CARD_FONT_DIR` 可以指向包含同名字体的目录；其他平台重新生成会得到不同字形，因此已提交的图片不在 CI 中重新渲染。

星图页的分享图 `public/images/share/sky.jpg` 不由 Python 画，而是从星图页上拍下来的：先运行 `npm run dev`，再运行 `npm run share:sky`（`scripts/share/sky.mjs`，需要本机的 Chrome，可用 `CHROME_PATH` 指定）。脚本把时钟拨到 2026 年 12 月 12 日凌晨的伦敦，藏起页面上的按钮，按其他卡片的版式写上标题。`npm run share:cards` 不会删除它，`npm run share:check` 会检查它在不在；星图页的样子变了，想让分享图跟上时再运行。

调整卡片文案、配色或版式时，先修改 `scripts/share/render_card.py` 或 `scripts/share/spec.mjs`，提升 `CARD_VERSION`，再运行 `npm run share:cards`。

## 校验

- 生产构建在生成博客和 wiki 的静态页时解析分享图清单，缺失即报错并提示运行 `npm run share:cards`；开发服务器在访问静态页时报同样的错误。文档站（docs）不强制每份 PDF 都有专属卡片：存在时使用对应卡片，缺失时自动回退到文档站的默认分享图，不让构建失败。
- `npm test` 检查每篇已发布文档都有当前摘要对应的 1200×630 卡片、静态页会替换头部标签并在缺少标签时报错、开发与预览都能返回文章页面且未发布地址返回 404。
- `scripts/verify-build.mjs` 检查 sitemap 中的每个静态地址都有页面、`canonical` 绝对且与地址一致、`og:image` 命中真实的 1200×630 图片、页面仍然加载站点脚本，允许空内容集合；私密文章的页面另查标注了 `noindex`、不含作者与标签、使用博客或 wiki 的分享图，并确认公开的文件里没有私密文章的文字，私有目录里每一篇都在。四个站各查一遍，并检查每篇公开笔记的旧地址都有转发页。
- 回归样例覆盖中文、空格、百分号和查询字符路径、显式 `index.html` 地址、包含 `$` 的标题、提交前后卡片摘要稳定性及域名迁移时的订阅 ID。
- 渲染器回归检查：在已安装 Pillow 的环境运行 `python3 -m unittest discover -s tests -p '*_test.py'`，检查渐变连续性与长标题省略的边界。
- 自动检查不能代替真实抓取：发布后建议用社交平台的调试工具确认卡片预览，并在桌面与窄屏浏览器中打开一篇文档，检查标题、目录、正文和返回列表链接。
