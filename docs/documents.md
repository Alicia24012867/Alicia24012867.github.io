# 文档与论文（docs.nymphilia.com）

课程与知识总结、学术论文这类以 PDF 交付的文档，单独放在 [docs.nymphilia.com](https://docs.nymphilia.com/)，与主页、博客、wiki 在同一个仓库里构建、同时发布。整站都是静态 HTML，没有客户端框架。

文中的 `npm run …` 命令在 `web/` 里运行，代码路径也从这里算起。文档站的页面在 `sites/docs/pages/`，构建配置在 `sites/docs/astro.config.mjs`。四个站的地址写在 `src/config/sites.mjs`。

## 添加一份 PDF

### 在 GitHub 网页上直接上传

不需要在本机安装工具或运行命令：

1. 打开仓库里的 `content/docs/summaries/`（课程与知识总结）或 `content/docs/papers/`（论文）。
2. 点 **Add file → Upload files**，把 `.pdf` 拖进去；需要填写标题、简介、作者或引用信息时，把同名的 `.md` 一起拖进去；论文要提供 LaTeX 源码时，把同名的 `.zip` 或 `.tex` 也拖进去。
3. 提交到 `main`，GitHub Actions 会自动构建并上线。

### 在本机添加与预览

1. 把 `.pdf` 放进上述目录（需要说明时在旁边放同名的 `.md`）。
2. 运行 `npm run dev:docs`，打开 `http://localhost:5203/` 查看列表与文档页。
3. 提交前运行 `npm run format:check` 与 `npm run check`，确认元信息与构建无误。
4. 推送到 `main`，等待部署完成。

不放 `.md` 也能直接发布；反过来，只有 `.md` 而没有同名 `.pdf` 会导致构建报错。

## 分区与路径

分区由 `content/docs/` 下的第一层文件夹决定，不需要改页面代码。

| 文件位置                         | 分区            | 页面地址与 PDF 地址                                                                   |
| -------------------------------- | --------------- | ------------------------------------------------------------------------------------- |
| `summaries/linear-algebra.pdf`   | Summaries       | `/summaries/linear-algebra/`、`/summaries/linear-algebra/linear-algebra.pdf`          |
| `papers/adaptive-time-steps.pdf` | Papers          | `/papers/adaptive-time-steps/`、`/papers/adaptive-time-steps/adaptive-time-steps.pdf` |
| `summaries/数值分析知识总结.pdf` | Summaries       | `/summaries/数值分析知识总结/`（浏览器自动编码）                                      |
| `slides/parallel-computing.pdf`  | slides          | `/slides/parallel-computing/`                                                         |
| `handbook.pdf`                   | Other documents | `/handbook/`                                                                          |

- `slug` 是相对路径去掉 `.pdf`，规范化为 NFC，空白换为 `-`。PDF 发布在文档页的同一目录下，满足 Google Scholar 对论文 PDF 地址的要求。
- **Summaries** 与 **Papers** 两个分区永远排在最前面（即使暂时为空），其余包含文档的文件夹按名称排在后面，直接放在根目录的归入 **Other documents** 排在最后。同一分区内按日期从新到旧排列，同一天按标题排序。
- 以 `_` 或 `.` 开头的文件和文件夹，以及任何 `README.md`，会被忽略。文件夹不要命名为 `assets`、`fonts` 或 `images`，这些名字网站自己要用。

## 论文的 LaTeX 源码

在 `papers/` 里，把源码和 PDF 取同一个名字放在一起，就算提供了：

```text
content/docs/papers/adaptive-time-steps.pdf
content/docs/papers/adaptive-time-steps.zip
```

- 一个文件就直接放 `.tex`；有图片、`.bib` 或多个 `.tex` 时打包成 `.zip`（`.tar.gz`、`.tgz` 也行）。一篇论文只放一份。
- 关于页的 **Papers**、docs 首页的列表和论文自己的页面会出现 `LaTeX` 下载链接；没有源码的论文不显示这个链接。
- 源码按原样公开，**包括 `.tex` 里注释掉的文字和审稿意见**，放进来之前请先清理。

## 可选的同名 `.md`

在 PDF 旁边放一个同名的 `.md`（例如 `linear-algebra.pdf` 旁放 `linear-algebra.md`），用 YAML front matter 填写元信息，正文写简介或摘要。

### 字段说明

| 字段               | 规则与用途                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`            | 文档标题；省略时取文件名，`_` 换为空格                                                                                                         |
| `description`      | 一句话简介；只用明确写出的内容，不会从正文自动截取                                                                                             |
| `date` / `updated` | 发布与更新日期（`YYYY-MM-DD` 或带时区的 ISO 时间戳）；省略时读取该 PDF 的 Git 历史；`updated` 落在更晚的日子时，文档页左栏多写一行 `Updated …` |
| `tags`             | 标签列表，写入页面的元信息与结构化数据                                                                                                         |
| `lang`             | 语言代码（如 `zh-CN`、`en`）；省略时按正文判断，没有正文时按标题判断                                                                           |
| `draft`            | 布尔值，`true` 时排除发布（不要加引号；见下文“公开范围”）                                                                                      |
| `authors`          | 作者，字符串或字符串列表；论文在列表和标题下显示作者与出处，并写入 `citation_author`                                                           |
| `venue`            | 发表的会议、期刊或状态，末尾带年份，例如 `Preprint, 2026`；关于页会把年份单独列出来，没写年份时用 `date` 的年份                                |
| `position`         | 你是第几作者：写数字（从 1 数起），或直接写成文字，例如 `Co-first author`、`Corresponding author`；省略时在 `authors` 里找 `Alicia`            |
| `doi`              | `10.…/…`，也接受完整的 `https://doi.org/…`；页面上显示 `DOI` 链接，并写入 `citation_doi`                                                       |
| `arxiv`            | 如 `'2401.01234'`，**必须加引号**（不加引号时 YAML 会读成小数，构建会报错提醒）；显示 `arXiv` 链接并写入 `citation_arxiv_id`                   |
| `code`             | 代码仓库等 `https://` 地址，页面上显示 `Code` 链接                                                                                             |
| `bibtex`           | 多行字符串（用 `\|`），显示在文档页的 Cite 栏并提供 Copy 按钮                                                                                  |

- `locked`、`access`、`unlisted` 和 `pin` 在这里没有意义；写了 `locked`、`access` 或 `unlisted` 会直接报错，避免误以为文件不会公开。
- 正文用来写简介（论文标注为 **Abstract**），支持段落、列表、链接、强调、行内代码以及 `$...$` / `$$...$$` 公式（构建时由 KaTeX 渲染，只在有公式的页面加载数学样式）。正文不能包含图片，写了图片会报错。

### 完整示例：课程总结

`content/docs/summaries/linear-algebra.md`：

```markdown
---
title: Linear Algebra
description: From vector spaces to the singular value decomposition, on six pages.
date: 2026-12-20
tags: [mathematics]
---

A summary made while revising for the exam: the definitions and theorems that
the rest of the course stands on, each with one example.

It ends with the singular value decomposition $A = U \Sigma V^\top$.
```

### 完整示例：学术论文

`content/docs/papers/adaptive-time-steps.md`：

```markdown
---
title: Adaptive Time Steps for Stiff Circuits
date: 2026-12-28
authors:
  - Alicia
  - A. Colleague
venue: Preprint, 2026
doi: 10.0000/example.2026
arxiv: '2612.00000'
code: https://github.com/Alicia24012867/example
tags: [simulation]
bibtex: |
  @article{alicia2026adaptive,
    title  = {Adaptive Time Steps for Stiff Circuits},
    author = {Alicia and Colleague, A.},
    year   = {2026},
    note   = {Preprint}
  }
---

We describe a controller for the time step of a transient analysis. It estimates
the local truncation error with divided differences and keeps the step as long as
the waveform allows.
```

### 主页上的文档

- **论文**：`papers/` 里只要有一篇，[关于页](https://nymphilia.com/about/)就会出现 **Papers** 一栏，一篇也没有时整栏不显示。每篇写标题（点开是这里的文档页）、年份、会议或期刊名，以及作者序位，如 `First author`；有 LaTeX 源码的多一个 `LaTeX` 下载链接。这些都取自上面的 `venue`、`position` 和旁边的源码文件，不用另外填写。
- **最新五篇**：主页的列表把博客文章和这里的文档排在一起，按日期取最新的五篇，文档前面多写一个 `PDF`；其中文档最多两份，免得一次上传许多份时把文章都挤下去。

## 阅读与目录

- **阅读页**：点击 **Read the PDF**（或 **Contents** 中的任一节）打开 `/<slug>/read/`。它和文章页同一版式：左边是标题、目录、页码与缩放，右边是 PDF 的每一页，直接落在网站自己的纸面上，页与页之间、页面两侧都没有阅读器的深色底。电脑、手机和平板是同一个页面；窄屏时目录折叠在正文上方，页码显示在顶栏。笔记读到末尾，有和博客文章一样的手写签名；论文有自己的作者，不签。
- **搜索**：四个站的搜索框都能查文档的标题、简介、作者和出处、标签、文件夹、书签和每页的文字。每份 PDF 只列一次，优先打开相应的章节，其次看正文里的小节编号和出现次数，最后才找目录页。搜的是文档的名字，或只在介绍里找到时，打开介绍页。
- **在 PDF 里找**：阅读页的放大镜、`/` 和 ⌘F / Ctrl+F 只查这一份。先找整句，找不到就找包含所有关键词的页面。点 Search everywhere 或按 ⌘K / Ctrl+K 可以查四个站。带 `?find=…#page=24` 的地址从第 24 页开始找，关闭查找框或改词时去掉 `find`。
- **页面怎么画出来**：浏览器用 [PDF.js](https://mozilla.github.io/pdf.js/) 只画视口附近的几页，离开后释放；文字可以选中、复制，PDF 里的链接照常可点。白天黑字换成网站的墨色，夜里白底换成夜空色、深色的字换成浅色，照片不变。
- **没有网络时**：取不到 PDF，就在读到的地方写一行提示，并给出 PDF 本身的链接；网络恢复或点一下目录，就从那里接着加载。
- **页边与缩放**：构建时量出每页内容的范围，只显示有内容的部分，所以正文与网站的正文栏对齐；底色铺到页边的页面（如幻灯片）整页显示。`−` `+`、触控板双指或 `Ctrl` + 滚轮可以缩放，缩到一半以下时页面并排。
- **地址**：`#page=12` 直接定位到第 12 页，`#page=12&y=300` 定位到该页往下 300 点的位置。
- **打印与保存**：点 **Download** 取得原 PDF；要打印请打开 PDF 本身。
- **目录来源**：文档页与阅读页的 **Contents** 取自 PDF 自带的书签目录；用 LaTeX 排版时，加上 `\usepackage{hyperref}` 就足够生成书签。没有书签的 PDF 省略目录。

## 构建对 PDF 做了什么

- **读取页数、大小与书签**：从 PDF 提取页数、文件大小和书签目录。
- **渲染首页预览图**：把第一页渲染成 700 和 1400 两种宽度的 AVIF 与 WebP，带内容哈希放进 `/assets/` 长期缓存。预览图会裁掉顶部大部分空白页边；竖版页面取上部（1400×920）并柔和淡入纸面，横版页面（如幻灯片）显示整页。白底页面在夜间主题下转为浅色墨迹。文档页打开时只加载这张几十 KB 的预览图。
- **量出每页的范围**：逐页渲染一次，记下内容的边界，阅读页据此在 PDF 到达之前就排好每一页的位置，加载时不会跳动。同时记下 PDF.js 读这份文件还需要哪些字符表和字体，放进 `/assets/pdfjs-<版本>/` 并在阅读页提前取回。第一页要用到、却排在文件后半的几段也记下来，打开时和文件开头同时取，第一页不必等整份下完（`sites/docs/ranges.ts`）。
- **优化下载与缓存**：构建环境装有 `qpdf` 时，先对 PDF 做线性化（Fast Web View），打开后先显示第一页而不必等整份下完；发布文件的修改时间设为该 PDF 在 Git 中最后一次改动的时间，让 Caddy 的 ETag 跨发布保持不变，再次打开直接返回 304。
- **元信息与学术索引**：生成静态 HTML、sitemap 与 JSON-LD（论文为 `ScholarlyArticle`，其余为 `LearningResource`），论文另输出 Google Scholar 所需的 `citation_*` 元标签。

## 公开范围与注意事项

这个仓库是公开的，docs.nymphilia.com 也没有私密文档功能：

- **草稿也在公开仓库里**：`draft: true` 只让文档不出现在网站上，PDF 与 `.md` 仍保存在公开的 Git 仓库和提交历史中。
- **PDF 自带的元数据不会被清除**：导出软件往往会把作者本名、学号、本机路径、批注或修改记录写进 PDF 属性里。提交前请先检查并清理不愿公开的元信息。
- **只放可以公开发布的内容**：不要上传受版权限制的教材、未获许可的课件，或尚未允许公开的数据与稿件。

## 文件大小限制

- **GitHub 网页上传**：单个文件上限 **25 MB**。
- **本地 `git push`**：单个文件上限 **100 MB**（超过 50 MB 时 GitHub 会给出提醒）。

纯排版或矢量图的 LaTeX PDF 通常只有几十 KB 到几 MB；如果 PDF 里嵌了高分辨率图片，导出前先适当压缩，既方便读者在手机上打开，也能避免仓库体积增长过快。

## 可选的本地命令

这两个命令都不必每次运行，在 GitHub 网页直接拖入 PDF 也能顺利构建上线：

- **`npm run share:cards`**：为文档生成专属的 1200×630 标题分享图（需要 Python 3 与 Pillow，规则见 [分享图与静态分享地址](sharing.md)）。与博客和 wiki 不同，**docs 缺少单篇分享图不会让构建失败**，会自动回退到文档站的默认分享图。
- **`npm run fonts:words`**：收集文档标题、简介与目录里的汉字，取回只含所需字的小字体放进 `public/fonts/words/`，加快中文首屏显示。发布流程每次都会运行它，所以网页上直接拖入的 PDF 也有小字体；在本机运行一次并提交，以后发布就不必再取。万一取不到，文字从全站中文字库切片加载，样子不变，只是慢一些。
