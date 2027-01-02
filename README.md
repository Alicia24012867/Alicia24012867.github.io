# Alicia

这个仓库用 Astro、TypeScript 和 Vite 构建四个网站。每页的文字都在 HTML 里。浏览器里只有复杂的交互用 React，像星图、天文台、评论和留言簿、明信片、搜索结果、相册、私密文章和阅读页上的工具。文件用 UTF-8。

- [nymphilia.com](https://nymphilia.com/)，个人主页：主页 `/`、关于 `/about/`、留言簿 `/guestbook/`、星图 `/sky/`、天文台 `/observatory/`，以及独立的 404 页面。
- [blog.nymphilia.com](https://blog.nymphilia.com/)，博客：`content/blog/` 里的文章，首页就是列表。搜索、评论和订阅都在这里。
- [wiki.nymphilia.com](https://wiki.nymphilia.com/)，知识库：`content/notes/` 里的笔记，按主题排成目录，可以全文搜索。它是用来查东西的，所以只留文字和搜索：没有花瓣、天气和评论。
- [docs.nymphilia.com](https://docs.nymphilia.com/)，文档：`content/docs/` 里的 PDF 课程总结与学术论文，每份文档有独立页面、首页预览图、目录与引用信息，全部静态 HTML；读者点开之前浏览器不下载 PDF。

网站前端在 `web/`，文章、笔记与文档在 `content/`，撰写说明与记录在 `docs/`。服务器上的配置和脚本在 `deploy/`（见 [deploy/README.md](deploy/README.md)）。登录服务 auth.nymphilia.com 有自己的仓库 [Alicia24012867/auth](https://github.com/Alicia24012867/auth)。本文提到的代码路径（`sites/`、`src/`、`public/`、`scripts/`、`tests/`、`dist/`）都在 `web/` 下。

## 开发与验证

需要 npm 和 Node.js 22.23.4 或更新版本，CI 使用 Node.js 24。命令都在 `web/` 里运行，包括文档中提到的 `npm run share:cards` 等。

```sh
cd web
npm ci
npm run dev          # 本地开发主页，在 5173 端口，内容修改后自动刷新
npm run dev:blog     # 本地开发博客，在 5193 端口
npm run dev:wiki     # 本地开发 wiki，在 5183 端口
npm run dev:docs     # 本地开发文档站，在 5203 端口
npm run format:check # 格式检查
npm run check        # 自动测试、类型检查、四个站的生产构建和依赖边界校验
npm run bundle:report
npm run preview      # 预览主页 dist/，在 4173 端口
npm run preview:blog # 预览博客 dist/blog/，在 4193 端口
npm run preview:wiki # 预览 wiki dist/wiki/，在 4183 端口
npm run preview:docs # 预览文档站 dist/docs/，在 4203 端口
```

四个站互相用完整地址链接（`src/config/sites.mjs`）。想在自己电脑上从一个点到另一个，构建时写上它们在本机的地址，再同时运行四个预览：

```sh
VITE_HOME_URL=http://localhost:4173/ VITE_BLOG_URL=http://localhost:4193/ VITE_WIKI_URL=http://localhost:4183/ VITE_DOCS_URL=http://localhost:4203/ npm run build
```

需要格式化时运行 `npm run format`。测试样例由测试代码创建，不依赖线上文章数量或固定分类。验证方法与测量结果见 [性能与验证](docs/performance.md)。开发服务器里点私密文章的 Sign in，选一位虚构的读者就能打开它（见 [私密文章](docs/writing.md#私密文章)）。

## 目录与职责

```text
web/                 网站前端：四个 Astro 站点，共用一套样式、天空与内容管线，有自己的 package.json
  sites/
    home/            主页站的 Astro 配置、页面（/、/about/、/guestbook/、/observatory/、/sky/、404.html）、共享外壳（Home.astro）与浏览器端小脚本
    blog/            博客的 Astro 配置、页面、文章列表、搜索框、相册、订阅和管理页（admin/）
    wiki/            wiki 的 Astro 配置、目录页、阅读页与样式；正文的排版、搜索和链接规则与博客共用 src/
    docs/            文档站的 Astro 配置、列表页、文档页、404、复制引用脚本与样式
  src/
    layouts/         四个站共用的 Astro 页面外壳（Page.astro）与换页脚本（page.ts、eachPage.ts）
    home/            首页样式、历史上今天的数据、流星轨道与特别日子的一句话
    about/           关于页的教育、经历、研究方向、论文、头像与样式
    guestbook/       友情链接与留言簿样式
    comments/        文章评论和留言簿共用的讨论区
    notes/           笔记的目录与全文索引：wiki、博客的搜索和天文台共用
    documents/       文档站的数据类型定义
    components/      共享的布局部件（Part、页头样式）、图标、花瓣与手写签名
    stars/           星图页：此刻真实的星空，默认在伦敦，访客愿意时换成自己头顶的
    observatory/     天文台页：按主题把文章和笔记排成四个星座的地图
    sky/             首页的画、吹过画里的风与首页结尾的海，访客本地的时间，以及随它变化的天光、日月、星星和季节，随机更换的天气和雨雪里的白伞，还有节日的夜空
    lines/           首页的海面上，每次打开都随机换的一句话
    postcard/        留言簿里可以写、可以寄的明信片和它的五枚邮票，点开才下载
    config/          个人资料、外链、研究方向、语句库、花瓣、天空、天气、节日、星星的故事、流星雨和分区预设，以及四个站的地址和静态分享地址规则
    content/         阅读页标题区、元信息、标签、搜索和 URL 工具
      reader/        正文增强、独立目录状态、回到顶部、继续阅读、朗读、分享、引文图片、代码复制、章节链接、图表渲染、图片查看器、脚注与链接预览
      figures/       正文交互图及其计算
      locked/        私密文章：登录前的提示、登录后的正文与附件
    hooks/           URL 查询状态与评论组件懒加载
    styles/          字体、主题、共享样式、水彩与动效、开场签名与 404 样式
    lettering.ts     在画布上排中英文的换行与缩略，引文图片和明信片共用
    opening.ts       主页站开场签名的收尾节奏
    passage.ts       切换主题与换页时的过渡
    wait.ts          全站共用的等待界面入口（waitIn）、主体（waiting.ts）与 React 封装（Waiting.tsx）
  public/            原样发布的文件：图片、字体、图标、离线页和 Service Worker
  scripts/
    content/         内容发现、编译、清洗、校验和 Vite 插件；paths.mjs 指明 content/ 的位置，moved.mjs 给搬走的笔记留下转发页
    documents/       PDF 发现、元信息与摘要解析、首页预览渲染、线性化与文档页头部元信息
    share/           分享图渲染脚本、摘要规则与生成命令
    opening.mjs      主页站开场签名与等待界面共用的笔画结构及压缩样式
    sky_behind.py    用主图里的云和海补出发梢后面的风景（换主图时才用）
    sky_figure.py    沿着主图里的墨线和散发描出她的轮廓，让天光避开她（换主图时才用）
    wind.py          描出首页主图里风吹得动的地方：头发、丝带和云（换主图时才用）
    sky_above.py     从首页主图画出顶栏后面的天空（换主图时才用）
    sea.py           从首页主图拼出首页与星图页结尾的海，日夜各一幅（换主图时才用）
    umbrella.py      画出她在雨雪里撑的白伞（换主图或想改伞时才用）
    stamps.py        从明信片的几幅画裁出它们的邮票（换了那些画，或想加一枚时才用）
    night.py         把记忆相册的封面画成夜里的样子（换封面时才用）
    stars.py         从公开的星表整理出星图用的星星和星座连线（想增减星星时才用）
    kai.py           给语句库里的每句中文、星星的中文名各裁一个只含所需字的楷体（改过中文后运行）
    chrome.mjs       打开一个无界面的 Chrome，给内存基准和星图页的分享图用
    site.mjs         四个站的 Astro 构建共用的部分
    site-files.mjs   博客、wiki 和文档站复制静态资源与共享字体的部分
    verify-build.mjs 四个站的构建依赖边界检查与包体积报告
    benchmark-*.mjs  编译、搜索、排序与内存基准
  tests/             独立回归样例
deploy/              服务器上的脚本、Caddy 配置和容器配置
content/
  blog/              文章和附件
  notes/             笔记和附件
  docs/              PDF 课程总结、论文与可选的同名 .md
  locked/            私密文章与笔记：私有仓库的克隆，不提交到本仓库
docs/                撰写说明与性能记录
```

## 配置与视觉规范

- `src/config/profile.ts`：姓名、邮箱、GitHub、个人介绍、学校（`education`）和工作经历（`experience`，新的写在前面，每条写时间 `period`、单位 `place`、职位 `role`，可以再加网址 `url` 和做了什么 `work`；一条也没有时关于页不出现 Experience 一栏）；`interests.ts`：三个研究方向，关于页各写一句，天文台里另有一段说明和几个链接。
- 主页的首页只有几样：一幅画和画里的问候，最新五篇（文章与 PDF 文档，文档最多两份），历史上今天的一件事，和结尾的海，海上的天空里写着随机的一句话。一个去处在一页里只出现一次。其余的各有一页：介绍、学校、工作经历（`profile.ts` 里填了才出现）、研究方向、论文（`content/docs/papers/` 里有了才出现）和邮箱在 `/about/`，留言簿、明信片与友链在 `/guestbook/`。顶栏只有 Blog、Wiki、Docs、About 和主题按钮，手机上也都直接写在那里，没有菜单；星图、留言簿、GitHub 和订阅在页脚，天文台从星图页的那段话进去。从首页搬走的旧地址（`/#explore`、`/#guestbook`、`/#postcard`、`/#contact` 等）会转到新的地方（`sites/home/pages/index.astro` 的 `moved`）。各内页的标题区共用 `page-head.css`。
- 博客、wiki 和文档站是同一副样子（`sites/blog/Blog.astro`、`sites/wiki/Wiki.astro`、`sites/docs/Docs.astro`）：左上角 Alicia 回到主页，旁边的站名打开列表，右边是主题按钮（博客和 wiki 还有搜索）；页脚写着另外几个站。
- 版面只有几条规则，新加的内容照着用就能和别处一致。一幅画、一句话、一份短短的列表，此外都是文字；想加一样东西时，先看看用已有的字号、颜色和条目能不能写出来：
  - 所有页面共用一对左右边线：`src/styles/global.css` 的 `--widest`，顶栏、标题、正文和页脚都对齐它（`.page-width`）。里面分两栏：右边是内容，宽 700px（`--text`，正好是正文读着舒服的宽度）；从页面标题到最后一行都落在右边这同一条线上；左边一条窄栏（`--names`，260px，特别宽的屏幕上 320px）只放辅助的小字：小节名、`All posts` 这样的去处（`.has-name`），标题旁边的日期、时长、Listen 和 Text，或一张头像（`.has-facts`），以及文章的目录。窗口窄于 1056px 时没有窄栏，小节名回到内容上方。
  - 文字只有三层：页面标题；条目，左边标题、右边日期，下面至多一句话；小节名（`Part`），小而灰的一行，旁边可以带一个去处。层次靠留白分开，不用线、框和图标；蓝色只留给能点的字。
  - 页面里的每一段是一个 `Part`（`src/components/layout/Part.tsx`）：标题在左，可以带一句说明，内容在右；窄屏上下排列。段落之间用留白分开，不画线，不套框，也不配装饰画。
  - 文章和笔记的列表只有一种条目（`src/content/Entry.tsx`）：标题，对面是日期，列表页多一句摘要。置顶和私密的只多写一个词，标签在搜索时才出现。整条都可以点。
  - 字号只有六级：页名 40px（手机上 30px）、文章里的段名 28（手机上 24px）、条目名 21（手机上 20px）、正文 18（手机上 17px）、说明 16、小字 14，都在 `global.css`；此外只有站名、画里的名字和随机的那句话。标题用花体，一种字重，字距不加宽，数字与字母等高，免得花体的 0 和 1 看起来像 o 和 i。
  - 正文的行距：英文 1.7，中文 1.85；段与段隔 22px，比行与行之间明显更开。段名离上文 60px，离下文 16px，和它后面的内容是一组。加宽行距不会让文字更好读，只会让段落分不开。
  - 文字只有三种颜色：标题、说明，和可以点的蓝（文章的正文另有一种墨色）。去处写成蓝色的字（`.more-link`），不做成按钮。
- `src/config/links.ts`：`homepageLinks` 是个人外链，列在页脚（带 `rel="me"`）；`friendLinks` 是友情链接，列在留言簿页面的下方。空条目自动隐藏，一个友链也没有时 Friends 整段不出现。每个友链占一行：左边是名称，右边是网址（去掉 `https://` 与 `www.`）。
- 首页、星图和 404 是画，铺满整个宽度；其余各页是纸，只在顶上有一抹均匀的淡蓝（`global.css` 的 `.paper`），没有云，也没有海。页面停在顶端时，顶栏没有底色，只是几行字（`src/layouts/page.ts` 里的 `is-in-the-sky`），向下滚动后才换成毛玻璃。首页与 404 的画（`sites/home/components/Painting.astro`）在顶栏后面继续往上铺（`above.webp`）；夜间主题是同一幅画的月夜，由两层月光调成，海边小城的窗里亮着灯（`town.svg`），不另外下载图片。首页的最后是一片海（`sites/home/components/Shore.astro`、`shore.css`）：海浪轻轻起伏，云天上写着语句库里随机的一句，下面就是页脚；星图页的星空也在同一片海上。海有日夜两幅、电脑与手机两种宽度（`sea*.webp`，50–136 KB），读者离它约 1200px 时才下载合适的一幅；打印时不显示。
- `src/config/sky.ts`：随访客本地时间变化的天空，有四项设置。时间取自访客自己的设备，不询问位置，也不上传任何内容；日出日落用固定的钟点（清晨约 5:00–7:30，傍晚 16:00 起转金，18:00–20:00 是晚霞，20:30 之后入夜）。`light` 是天光：首页与 404 的天空，以及结尾的海，按钟点染上晨曦、暖金、晚霞或夜色；首页与 404 的画里，白天有太阳、夜里有月亮沿弧线移动，月亮是当晚真实的月相，入夜后有星星，小城亮起灯。天光避开画中的人物和首页的文字，关掉后天空恢复为原画。`wind` 是吹过画里的风，见下一条。`dayLasts` 是点一下首页的时间后，一整天在天空中走完所用的秒数；`strikes` 是整点报时：几点就从时间旁的小圆盘里散出几片花瓣，只在首页开着跨过整点时出现。明暗主题仍由访客自己选择，不随时间切换。
- 首页与 404 的画里有风：她的头发和丝带随风轻摆，云慢慢舒卷，鼠标划过头发会带起一缕（`src/sky/wind.ts`）；她的脸、手和衣裙，以及小城与海鸥都不动。页面加载完、首屏也画好之后（多等 0.4 秒，免得与首屏争用显卡而卡住页面），才用 WebGL 在画里补上头发挡住的那一小片天空和海（`behind.webp`），再沿着轮廓分出她和发丝间的天色。风按 `wind.webp`（13 KB）里的标记吹过，头发拂过的地方就露出身后的云，云还是照自己的快慢走。浏览器做不到或离线时就是原来的画。系统开启减少动态效果时，画不动，也没有焰火和灯笼。
- 访客本地的时间（`src/sky/`）：首页问候下面的一行（`sites/home/skyNote.ts`）写着时间和此刻的天气，按浏览器的语言习惯显示 12 或 24 小时制，前面的小圆盘是此刻的天空。点一下时间，一整天在天空中走完；点一下天气，换一种。平常的日子只有这两项，特别的日子多一句话（见下面的 `days.ts`）。系统开启减少动态效果时，时间与天光照常，不能播放一天，也不报时。计算在 `hours.ts`，有独立测试；每分钟更新一次，标签页隐藏后再回来时立即校准。
- `src/config/weather.ts`：天空里的天气。这是网站自己的天气，不是访客所在地的，所以不询问位置，也不联网。库里有 26 种：云、风、雨、雾、雪各分三档（小雨、中雨、大雨，薄雾、雾、浓雾……），另有雷雨、太阳雨、彩虹、雨夹雪、钻石尘、萤火虫、极光、花瓣雨、落叶和蒲公英。
  - `seasons` 是四季各自的天气库，数字越大越常抽到：花瓣雨只在春天，雷雨和萤火虫只在夏天，落叶只在秋天，雪和极光只在冬天；季节按访客的日期和时区判断，南半球相反。访客来时随机抽一种，每一页都是同一种天气；过了 `lasts` 里写的 1.5–5 分钟（每次长短不一），再抽下一种。
  - 前后两种有关联：雨、雪、风、雾、云多半一档一档地加大或减小，彩虹多在雨后出现。彩虹、太阳雨和钻石尘只在白天的浅色天空里，极光和萤火虫只在天黑后或夜间主题下；节日的夜里只抽晴朗的几种（冬天还可能有小雪），不挡焰火和灯笼。抽取的规则在 `src/sky/forecast.ts`，有独立测试。
  - 想看某一种，在网址后面加它在文件里的名字，例如 `?weather=heavyRain`、`?weather=snow`、`?weather=rainbow`，它就一直留着。加一种天气只要在 `library` 里写一项（名字不超过 18 个字符，说明不超过 34 个），再写进某一季的库里。
- 云和雾在首页与 404 的画里，也在首页结尾的海上。它们按三档加深（`src/sky/weather.css`），日月随之变淡，浓云后面看不见星星，小城的灯仍亮着；风的大小同时管着头发、云和花瓣的快慢。雨、雪、闪电、萤火虫和极光只在首页与 404 的画里，近处的雨雪和其他天象画在花瓣的画布上，远处的雪另画一层，落在人物和伞后（`falling.ts`、`sights.ts`）。它们都在页面加载完成后、有这样的天气时才下载。闪电隔 7–18 秒才有一次，只是柔和地亮一下。首页写着天气的名字，点一下就换一种，鼠标停在上面能看到一句说明。星图页总是晴天。系统开启减少动态效果时，云、雾、彩虹和伞照常，雨雪、闪电等不出现；打印时也总是晴天。
- 下雨和下大一点的雪时，画里的她会撑起一把白伞（天气里写着 `umbrella` 的那些）：落下头几滴才撑开，雨停一会儿才收起，撑着时随风微微晃动。雨点在伞面上溅开，沿伞骨从伞尖滴落，伞下的头发和衣裙是干的。伞在她身后，头发被风吹起时仍在伞的前面（`src/sky/canopy.ts`，和风一样用 WebGL 画；做不到时是一把静止的伞）。它由 `scripts/umbrella.py` 按透视画成，素白无花，只有八根伞骨，伞面的颜色取自她的衣裙；大小、倾斜和配色都在脚本开头。改动后在 `web/` 里运行 `python3 scripts/umbrella.py public/images/summer-sky.webp src/sky look.jpg`（需要 Pillow、numpy 和 scipy），用 `look.jpg` 检查，并把打印出的伞尖与中心抄进 `src/sky/umbrella.ts`。下雨下雪时才下载伞（`umbrella.webp`）和静止时被她挡住的部分（`umbrella-her.webp`）。有风时先画整把伞，再画她。
- `src/config/days.ts`：特别的日子。平常的日子，首页那一行只有时间和天气；有些日子整天多写一句（`daysOfNote`）：新年、情人节、圆周率日、程序员节、平安夜、圣诞和跨年夜，春节、元宵、端午、七夕和中秋，以及春分、夏至、秋分、冬至。满月的傍晚和夜里会请访客抬头看月亮（`fullMoon`），流星雨最盛的那一夜也是（`shootingStars`）；天上多云、有雾或下着大一点的雨雪时看不见它们，就不说。加一个日子只要写一行，左边是句子，右边是 `月-日`；每年不同的写成 `年-月-日`，几个之间用空格隔开。农历节日按朔望推算，已写到 2036 年；没有用浏览器自带的农历，因为它把 2027 和 2030 年的春节各算错了一天。二分二至按太阳的位置算，南半球的夏至与冬至对调。每句不超过 32 个字符。
- 星图页 `/sky/`（`src/stars/`）：此刻真实的星空，倒映在首页结尾的那片海上方。1,633 颗肉眼可见的星星、63 个星座的连线、银河、太阳、月亮和五颗行星都按时间推算，位置与天文软件相差不到 0.1°；夜间主题是夜空，浅色主题是一张水彩和墨线的星谱（白天星星也在那里，只是被光遮住了）。拖动可以环顾四周，点一颗星听它的故事；“Up now” 列出此刻在那里看得到的几样，白天只有太阳和月亮。
  - 站在哪里（`place.ts`）：默认是伦敦。访客按下 “Use my location”，浏览器征得同意后，就换成访客头顶的天空；“Show London” 换回来，也忘掉那个位置。位置只取到整度，偏差在星空里看不出来，也认不出是哪座城市；它只存在这个浏览器里（`alicia-sky-place`），不上传。再来时如果浏览器不必再问，会自己跟上访客的新位置。不按时区猜。
  - 时间跟着地方走：显示伦敦时，页面上的钟点是伦敦的，海面与天边的晨昏也按太阳在那里的真实高度变化（`daylight.ts`）。拉动海面上的时间条，看之后一天里的任何时刻，条上的颜色就是那里的昼夜；天还亮着时，“Show tonight” 直接到天黑；播放键让一夜在眼前过去。
  - 所有 113 颗有名字的星星都有中文名（天狼、织女一、参宿四……）和简短的历史人文故事，与行星、日月和流星雨一样，卡片底部附有 `More ↗` 指向对应的 Wikipedia 条目；这些内容都在 `src/config/stars.ts` 和 `src/config/showers.ts`，改过中文后运行 `npm run fonts:lines`。星星的位置、亮度、颜色和距离在 `catalogue.ts`，由 `npm run stars`（`scripts/catalogue.py`）从 NASA HEASARC 提供的亮星星表和依巴谷卫星的距离整理出来，平时不必运行；推算写在 `heavens.ts`，不需要联网，所以离线也能看。
  - 从页脚的 Sky 或天文台右上角的月亮过去，标题下的那段话里有去天文台的链接：写下的文章是另一片星空，按主题排列（说明见 [docs/observatory.md](docs/observatory.md)），这里只有真实的星空。打印出来是一张墨色的星图，下面写着地点与时间。
- `src/config/festivals.ts`：节日的夜空。跨年夜、元旦、除夕和春节，首页的天空会放焰火，每一朵都开成五瓣花，也有垂柳般的金色；元宵和中秋，纸灯笼从海上升起。它们从天黑（约 18:50）到凌晨一点出现，点一下夜空可以自己放一朵或一盏。日期写成 `月-日`，农历节日直接取 `days.ts` 里的那几行。想提前看，在网址后面加 `?festival=fireworks` 或 `?festival=lanterns`。
- `src/config/showers.ts`：一年里的八场流星雨，写着最盛的一夜、前后几天、每小时最多几颗，以及它们从天上的哪一点飞出来。那几夜，星图上的流星都从这一点四散，“Up now” 把它排在最前面；最盛的那一夜，首页的那一行会请访客抬头看，天空里的流星也最多加倍。
- `src/config/lines.ts`：语句库。每次打开首页都从中随机抽出一句，写在结尾那片海上的天空里（`src/lines/`），那里的天色和纸一样淡，清晨、晚霞、夜里和各种天气下都看得清。库里有 Alicia 自己的话（`written`：摘自博客的注明是哪一篇，写自 wiki 和平日所学的不署名）、站点自己的短句（不署名）、公有领域的英文名句，以及附英文译文的中国诗文；第一次来的访客先看到 Alicia 自己的一句，之后才从整个库里抽。引文都逐句核对过原文，末尾没有句号的是原句在那里还没说完。添一句只要在列表里加一行，写法见文件开头，诗句写成 `前一句 / 后一句` 就分成两行；不想要哪一组，把那个列表清空即可。看过的句子要等库里六成的句子都出现过才会再来（浏览器里的 `alicia-lines` 记着看过哪些）。鼠标移近时，下面出现一个小按钮，可以换一句。语句库单独成块；`tests/lines.test.mjs` 检查长度、署名和重复。
- 夜间主题下，或访客当地已入夜（20:00 至 6:00）时，首页的天空在可见时每隔 5–12 秒划过一颗流星，从文字后方飞过。多云、有雾和有焰火、灯笼的夜里不出现；首页滚出屏幕或标签页隐藏时暂停，系统开启减少动态效果时不出现。
- `src/config/petals.ts`：花瓣的开关、数量与配色。在主页和博客的任何一页点击或轻点，指针旁就散开几片花瓣，随海风飘落；首页的天空里也有几片花瓣飘过，鼠标划过会带起一点风。夜间花瓣换成偏紫的颜色并带微光。`onClick` 决定点击时有没有花瓣；`inHomeSky` 是宽屏上首页同时飘着的片数，窄屏按宽度减少，填 0 则没有；`seasons` 是四季里风带来的东西：春天是花瓣，夏天有蒲公英，秋天有枫叶和银杏，冬天有几片看得清的雪花（下雪归天气管），每一种都写着占上面片数的几成，花瓣雨、落叶和大风的天气里会更多；季节按访客的日期和时区判断，南半球相反（`src/sky/seasons.ts`）。点击时散开的一年四季都是花瓣；`stars` 是夜空里的淡星数；`day` 与 `night` 是两种主题的花瓣颜色，`evening` 是浅色主题在访客当地傍晚（17:00–20:00）用的晚霞色，写两次的颜色出现得更多。
- 花瓣画在不接收点击的画布上，不挡按钮、链接和选字；拖选文字、滑动翻页、长按、右键、点击输入框和用键盘操作时没有花瓣。画布外面有一层比窗口高一半的容器，因为 iPhone 的 Safari 会拿盖满屏幕的元素给工具栏后面上色，超出窗口的则略过。首页与 404 加载完才取 `PetalField.ts`，点击时散开的花瓣由 `scatter.ts` 画；空中没有花瓣、天空滚出屏幕或标签页隐藏时不再绘制。系统开启减少动态效果时不出现，也不下载这段代码；打印时不显示。花瓣的运动在 `src/components/petals/flight.ts`，有独立测试；画法在 `paint.ts`，随季节的那些在 `carried.ts`。
- 只有主页站有开场。打开时先看到一抹当前主题的天色，和一笔一笔写下的 Alicia。初次来会等签名写完，稍停再淡出。点击、滚轮或按键都能略过。再来时不再等它：没落笔就直接跳过，写到一半也马上淡出。超过 9 秒会多一句 Still on its way…。开启减少动态效果时立即撤去，关掉脚本也能直接读页面。开场在 `scripts/opening.mjs`，样子在 `src/styles/opening.css`，笔画与文末签名共用 `signature-strokes.ts`，收尾由 `src/opening.ts` 控制。构建时把页面样式写在签名后面，让浏览器收到开头的 HTML 就能落笔。
- 动效很少（共用的在 `src/styles/motion.css`）：打开页面时标题区的文字逐行浮现，此外内容直接在那里，不随滚动出现。一直在动的只有首页的画和海，以及星图与天文台的星星。列表条目整块都可以点：其中链接的 `::after` 铺满整块。触摸屏会把悬停的样子留在最后点过的地方，所以构建时 `scripts/hover.mjs` 把所有含 `:hover` 的规则留给能悬停的指针，点按时另有一层淡蓝。搜索框和阅读页的小卡片从所属的按钮处展开，收起时也有一小段动画：关闭后它们多留约 0.15 秒（`src/hooks/useLingering.ts`），这时已不接收点击和键盘。不停循环的动画滚出屏幕后会暂停（`src/layouts/page.ts` 自动找到它们，不必登记）。系统开启减少动态效果时这些全部静止，内容直接显示。
- 首页 Written along the way（`sites/home/pages/index.astro`）列出最新五篇文章的标题和日期，同样在构建时确定，私密的也只有这两样；其下的 Today in history（`sites/home/todayInHistory.ts`、`src/home/history.ts`）按访客本地日期展示这一天的一件事（优先用内置的科学、计算与天文里程碑，同一天有几件时每年换一件，见 `milestoneFor`；其余日期按需拉取 Wikipedia 的 `onthisday/selected` 并按天缓存到浏览器本地；离线或无法访问时静默不占版面），点击条目或右端的日期可跳转到对应 Wikipedia 词条。关于页最后的 Say hello（`sites/home/pages/about/index.astro`）只有邮箱：点它直接写信，旁边的 Copy 复制它。
- 留言簿标题下的 write a postcard（地址 `/guestbook/#postcard`，`src/postcard/`）让访客写一张明信片：选一枚邮票，正面就是它裁自的那幅画；一开始写字，卡片就翻到背面，钢笔跟着字走；盖上当天的邮戳后，可以用访客自己的邮件程序寄出（正文就是写下的话），也可以存成图片或分享。
  - 有哪几张卡片、画下面的那行字和背面的地址都在 `src/config/postcards.ts`，每张用哪幅画、取哪一处在 `src/postcard/paintings.ts`。邮票的图案在 `src/postcard/stamps/`，都从画里裁出：想加一张卡片，先在 `scripts/stamps.py` 的 `CUTS` 里写下从哪幅画的哪一处裁，在 `web/` 里运行 `python3 scripts/stamps.py`（需要 Pillow），再把它写进这两个文件。
  - 两面都画在画布上（`draw.ts`），字写得越多越小，最多 320 个字；西文用斜体衬线，中文用自托管的思源宋体（Noto Serif SC）。存下的图片把两面放在一片天空里，1500×2060，约 400–600 KB。
  - 写的内容只留在当前标签页（`alicia-postcard`），关掉就没有了；网站不上传，也收不到，寄不寄由访客决定。
- `src/styles/global.css`：全站字体、字号、圆角、页面边距与明暗主题变量。`--sky` 是各内页顶上的一抹天色，`--veil` 是弹层后面的一层薄暮，`--header-height` 是顶栏的高度；正文分隔线上的小花是 `src/styles/flower.svg`。夜间主题的底色与卡片是同一组深蓝；引用不到这些变量的地方另抄了一份颜色，改动时要一起改：`public/offline.html`、`public/giscus/day.css`、`public/giscus/night.css`，以及画引文图片的 `quoteCard.ts` 和构建期渲染图表的 `scripts/content/mermaid.mjs`。标题换行时各行长短相近，也不会以短横线开头；正文每段的末行不会只剩一个词。正文采用 Noto Sans SC 和系统回退；品牌、标题和导航栏保留花体；代码使用等宽字体，公式保留专用字体。
- 字体由站点自己提供。运行 `npm run fonts:fetch`（`scripts/fonts.mjs`）从 Google Fonts 取回按字符范围切片的 WOFF2 文件，放进 `public/fonts/`，同时写好 `src/styles/fonts.css` 和 `src/styles/slices.css`。已有的文件名要留着，登录页、评论区和读者存下的页面还会按原地址来取。
- 四个站的 `src/layouts/Page.astro` 只预载两个拉丁字符文件，正文 Noto Sans SC 和花体 Playfair Display 斜体各一份，都是 400，合计约 35 KB。正文的拉丁字符每个字重一个文件（400、500、600、700），在 `--font-body` 里单列为 `Noto Sans SC Latin`，排在 `Noto Sans SC` 前面。花体的四个切片各有一份 400，星图用的 500 和 600 合用可变字体。添字重时要有对应的字体，图表测量用的页面也读 `fonts.css`。
- 中文正文用 Noto Sans SC，中文标题与衬线阅读模式用 Noto Serif SC，都是 400–700。两套字体各有 97 个中文切片，`slices.css` 把字相同的两份写在一起，压缩时只需记一遍。它单独下载，不耽误页面出现，样式次序却要排在其他字体之前，免得小字体里的字也从大切片里取。生产构建把这 10 MB 切片只发布在主页站 `dist/fonts/` 一份，博客、wiki 与文档站引用主页站的；每页都要的几个小文件各站自带，免得先去连接另一个站。
- 正文的西文字体把四个弯引号留给了 `Noto Sans SC`。Google 的 Noto Sans SC 只有全角的弯引号 ‘ ’ “ ”，英文里每个撇号后都会空出一大块，所以 `npm run fonts:fetch` 另用 `scripts/proportional_quotes.py` 从同一字体的日文版 Noto Sans JP 取来西文宽度的引号，做成 `public/fonts/noto-sans-sc/quotes.woff2`（需要装有 fontTools 和 brotli 的 Python 3，可用 `FONTS_PYTHON` 指定解释器）；`global.css` 只在中文以外的文字里、只对这一字体启用它们，中文仍用全角引号，代码里的中文标点也不变。引号的宽度跟着两旁的文字走：构建时（`scripts/content/html.mjs` 的 `markQuotes`）把英文文章里挨着中文的引号标为全角，中文文章里挨着英文的标为西文宽度；搜索框按输入的文字切换语言。
- 中文文章另有只含所需字的小字体：`npm run fonts:words`（`scripts/words.mjs`）收集公开文章、文档和标题里的字，从 Google Fonts 取回正好含这些字的文件，放进 `public/fonts/words/`，清单在 `src/config/words.json`，由 `src/layouts/Words.astro` 写进页面；博客、wiki 与文档站构建时只复制自己页面用到的那几份。一篇中文文章的字体从约 1.3 MB 降到约 170 KB。发布或修改中文文章后重跑一次；没重跑也能正常显示，新字从大切片里取，只是慢一些。私密文章的字不进清单。
- 语句库里的中文诗句用开源的 Fandol 楷体。整套字体有几 MB，所以 `npm run fonts:lines`（`scripts/kai.py`）给每一句裁出一个只含所需字的小字体，约 10 KB，放进 `public/fonts/fandol-kai/`，页面抽到哪一句才下载哪一个。改过中文句子后运行一次；没有运行时，新句子先用访客系统里的楷体，不影响部署。星图里星星和流星雨的中文名合用一个 `stars.woff2`（69 KB，点开第一颗星时才下载），由同一条命令裁出。该命令需要 TeX Live（字体在其中，也可用 `FANDOL_KAI` 指定文件）和装有 fontTools 与 brotli 的 Python 3。字体的许可（GPL 3 加字体例外）与说明在同一文件夹里。
- iPhone 与 iPad 上的 Safari 有几处单独处理（`src/platform.ts` 判断）：切换主题后让时钟后面的一条跟着变色（`src/clockStrip.ts`）；看照片和引文图片时，屏幕上下也是夜色；选中文字后，分享引文的浮条停在屏幕下方或顶栏下面，避开系统自己的菜单；搜索框关闭后，页面回到原来的位置。原因见 [性能与验证](docs/performance.md#iphone-上的-safari)。
- 首页和文章可共用 `public/images/` 中的资源；蓝天主图为 `summer-sky.webp`（2000×1333），页面优先使用同一幅画的 `summer-sky.avif`（体积不到一半，`src/sky/SummerSky.tsx`），不支持 AVIF 的浏览器、文章、分享图和下面的脚本使用 WebP；窗口宽 1600px 以上时首页的天空随之加高，露出更多画面；手机上图片的下缘渐隐进天色里。天光、太阳和月亮按画中人物的轮廓（`src/sky/figure.webp`，与画同样大小）避开她；有风时她单独画在另一张透明画布上，轮廓跟着头发和丝带一起动。换主图时，先把它转成 PNG，用 `avifenc -q 58 -s 2 -y 420 -d 10 --ignore-icc 主图.png public/images/summer-sky.avif` 另存一份 AVIF，重新生成[分享图](docs/sharing.md#分享图)并重启开发服务器；然后在 `scripts/sky_figure.py` 里重新描一圈轮廓、发丝和丝带，在 `scripts/sky_behind.py` 里标出要避开的小城和海鸥。在 `web/` 中先运行 `python3 scripts/sky_behind.py public/images/summer-sky.webp src/sky/behind.webp` 补出她身后的风景，再运行 `python3 scripts/sky_figure.py public/images/summer-sky.webp src/sky/figure.webp look.jpg`（需要 Pillow、numpy 和 scipy），用 `look.jpg` 检查；风吹得动的地方描在 `scripts/wind.py` 里，每次重新生成轮廓后都要接着运行 `python3 scripts/wind.py src/sky/figure.webp src/sky/wind.webp public/images/summer-sky.webp look.jpg`，再照新的位置重画白伞（见上文）；`src/sky/stars.svg` 的星星也要避开人物、海面和文字，太阳与月亮的路线在 `src/sky/painted.css` 的 `.sun-and-moon`。顶栏后面的天空和首页结尾的海也出自这幅画，换图后同样重新生成：`python3 scripts/sky_above.py public/images/summer-sky.webp src/sky/above.webp` 与 `python3 scripts/sea.py public/images/summer-sky.webp src/sky`（主图的尺寸和画里各处的位置写在 `sea.py` 开头，海平线与水面上的光在哪里，还写在 `src/sky/shore.css`）；小城的灯是照着画描在 `src/sky/town.svg` 里的。
- 首页和 404 页夜空里的小星星（`src/sky/stars.svg`）也照着这幅画撒，云深的地方和字的背后稀一些。换过主图和人物轮廓后，在 `web/` 里运行 `python3 scripts/stars.py`（需要 Pillow），每次星星都落在同样的地方。
- 网站图标是 `public/favicon.svg`；`public/apple-touch-icon.png` 是同一图案铺满方形、无透明的 180 px 版本，供 iPhone 和 iPad 添加到主屏幕时使用（系统自行裁成圆角）；`icon-192.png`、`icon-512.png` 与 `icon-maskable-512.png` 是同一天体几何图案的应用图标，由 `manifest.webmanifest` 引用（maskable 版本将图案缩在中央的安全区内，供 Android 裁成各种形状）。修改网站图标后同步更新这些文件，各 HTML 入口都引用网站图标、主屏幕图标与清单。

## 发布内容

文章放在 `content/blog/`，笔记放在 `content/notes/`，支持 `.md` 和 `.html`；PDF 课程总结和论文放在 `content/docs/`。详细说明见 [文章撰写](docs/writing.md)、[知识库说明](docs/notes.md) 和 [文档说明](docs/documents.md)。

| 行为     | Blog，在 blog.nymphilia.com                  | 笔记，在 wiki.nymphilia.com                |
| -------- | -------------------------------------------- | ------------------------------------------ |
| 分区来源 | YAML 的 `section`，留空默认为 Learning       | 第一层文件夹名，根目录归入 Other notes     |
| 搜索范围 | 标题、摘要、标签和分区                       | 元信息及正文                               |
| 列表顺序 | 最新、最早、最近更新、标题；`pin: true` 优先 | 按标题排列                                 |
| 日期     | 发布的日子                                   | 最近更新的日子                             |
| 相关阅读 | 同分区上一篇、下一篇                         | 指向当前笔记的反向链接，以及同主题的其他篇 |

分区由已发布内容自动生成，无需改页面代码；`src/config/sections.mjs` 提供共享规则、名称和排序预设。空目录与草稿不会创建分区。

- 路径决定地址：`content/blog/test.md` → `blog.nymphilia.com/test/`，同时保留 `?post=test` 兼容旧链接；重命名或移动文件后需更新互链，旧地址没有自动重定向。新增或修改文章后运行 `npm run share:cards` 更新分享图。
- `draft: true` 排除发布。元信息、附件和文章互链在构建时校验；删除文章前需检查引用。
- 私密文章放在 `content/locked/`（私有仓库 `locked-articles` 的克隆），登录后才能读：读者点 Sign in，经 [auth.nymphilia.com](https://auth.nymphilia.com/) 登录，所属的分组够得上文章的等级就能读全文。等级写在私有仓库的 `access.yml` 里，文章用 `access` 选择，网站上看不出来。列表只显示标题、日期和分区，`unlisted: true` 连标题也隐藏；没有评论区，不进入订阅源和 sitemap。规则见 [文章撰写](docs/writing.md#私密文章)。
- 日期优先使用 YAML 的 `date` / `updated`，否则读取 Git 历史。标题下写成 `Oct 3, 2026`，列表里只写 `Oct 3`，往年的才带年份；后来改过的，文末再写一个 `Edited Oct 5, 2026`；作者不是 Alicia 时才写出名字。
- 每篇自动统计字数并估算阅读时间，标题下写着 `5 min read`（窄屏换行时行首不出现分隔点），列表里不写：中文按汉字、英文按单词，中英混排相加；规则见 [文章撰写](docs/writing.md)。
- 专属附件放在内容目录内并使用相对路径；共享资源使用 `/images/文件名`。
- 较大的 JPEG / PNG 附件照片在构建时另存按显示尺寸缩小的副本：手机和普通电脑加载副本，更清晰的屏幕和图片查看器仍用原图，排版不变；规则见 [文章撰写](docs/writing.md)。
- Blog 列表里每篇是标题、日期和一句摘要。文章不超过 8 篇时，列表上方没有分类、排序和搜索框（右上角的搜索随时可用）；多于 8 篇，或正在搜索、排序时才出现（`shortList`）。
- 搜索 `q` 与 Blog 排序 `sort` 保存在 URL，正文返回、翻页和反向链接保留筛选条件；刷新和新标签页打开同样有效。
- Blog 正文末尾自动显示 Alicia 手写签名：逐笔书写、停留、逆序擦除。屏外或隐藏页签暂停；减少动态效果或打印时显示完整笔画。

## 分享图与静态分享地址

每篇公开的 Blog 文章和笔记都有独立的静态地址，并配一张 1200×630 的标题卡片。构建为每篇文档输出真实的 `<地址>/index.html`，地址规则由 `src/config/sharing.mjs` 统一生成，站点、静态页、sitemap、订阅源和正文互链共用同一份实现：

```text
content/blog/moments.md                      → blog.nymphilia.com/moments/
content/blog/2026/note.md                    → blog.nymphilia.com/2026/note/
content/notes/source/ta_timestep_control.md  → wiki.nymphilia.com/source/ta_timestep_control/
content/docs/summaries/linear-algebra.pdf    → docs.nymphilia.com/summaries/linear-algebra/
```

文章和笔记原来都在主页站，在 `/blog/` 和 `/notes/` 下，旧地址仍然有效：文章的由服务器永久跳转（`deploy/caddy/nymphilia.caddy`），笔记的各留着一个小页面，把读者连同搜索词和章节一起转到 wiki（`scripts/content/moved.mjs`）。文章和笔记互相引用时照旧写 `/blog/…` 和 `/notes/…`，构建时换成实际的地址。`/blog/<地址>/` 也仍是每篇文章的名字：评论、后端和订阅的标识都用它（`src/config/sharing.mjs` 的 `pageName`），所以换了网址，已有的评论还在。

博客、wiki 和文档站各有自己的 `pages/[...slug].astro`。Astro 把每篇公开文章和文档的标题、正文与元信息直接写进 HTML，关掉脚本也能读。含公式的才带数学样式。`scripts/content/share.mjs` 与 `scripts/documents/head.mjs` 整理标题、摘要、正式地址、分享图、发布日期、修改时间、作者、分区和标签（论文另带 `citation_*` 元标签）。`src/layouts/Page.astro` 把它们写进页头，`canonical` 和 `og:url` 只认同一个地址，Open Graph 和 Twitter 用同一张图。结构化数据用 JSON-LD，博客是 `BlogPosting`，wiki 是 `TechArticle`，文档站论文为 `ScholarlyArticle`、其余为 `LearningResource`。主页站用首页的分享图，星图页、博客、wiki 和文档站各有自己的一张；文档站缺少单篇分享图时自动回退到文档站的那张，不让构建失败。本地预览也用正式域名。旧的 `?post=` 地址打开后会转到文章页，分享时直接用文章的地址。

私密文章的页面用所在站的分享图，标注 `noindex`，只写列表里也有的标题、日期和分区。`unlisted` 的连这几样也不写。登录后才能取正文。

分享图沿用蓝天主视觉：`public/images/summer-sky.webp` 顶部对齐裁切后叠加柔和的左向渐变与底部淡出，沿用首页蓝色配色、衬线斜体标题、细线与花体署名；摘要使用常规字重无衬线字体。文件位于 `public/images/share/<集合>/<地址>.<摘要>.jpg`，摘要由标题、摘要、作者、分区、域名、卡片版本和蓝天图片内容决定。卡片不绘制 Git 日期，避免提交文章后图片立即过期；文章页和元信息仍保留发布时间与编辑时间。

```sh
npm run share:cards   # 重新渲染全部分享图并删除过期文件（需要 Python 3 与 Pillow）
npm run share:check   # 只检查缺失或过期，CI 不需要 Python
npm run share:sky     # 重新拍一张星图页的分享图（先运行 npm run dev，需要 Chrome）
```

构建和自动测试都会校验分享图：缺失或过期时构建失败并提示上面的命令，避免分享出旧图或旧标题。地址细节、卡片内容与校验范围见 [分享图与静态分享地址](docs/sharing.md)。旧的 `?post=<地址>` 链接继续可用（订阅与旧书签不受影响），但 `canonical`、sitemap 与站内链接都指向静态地址，`q` 与 `sort` 仍然保留列表筛选。

## 文章评论与留言簿

Blog 的正文及相关阅读下方提供 [giscus](https://giscus.app/) 评论区，留言簿自成一页（`/guestbook/`）。访客通过 GitHub 登录后评论或回应，讨论保存在本仓库的 **Announcements** 分类，由仓库维护者在 GitHub 管理。

- `src/config/comments.ts` 保存公开的仓库与分类 ID，不需要前端 token；首次接入需启用仓库 Discussions，并将 [giscus App](https://github.com/apps/giscus/installations/new) 安装到该仓库。
- 留言簿固定使用标题为 `Guestbook` 的讨论，与文章评论是同一个组件（`src/comments/Conversation.tsx`），加载、主题同步和回链都在 `useCommentWidget`。
- 使用文章的名字 `/blog/<地址>/` 作为严格匹配的讨论标识，旧的 `?post=`、显式 `index.html`、搜索与排序参数共用同一个评论区。重命名文章地址时需迁移对应讨论的标题与 giscus 严格匹配摘要，避免分出新讨论。
- 距评论区或留言簿约 1200 px（一屏半）时才加载官方 React 组件，通常在读者到达前就已显示完毕，iframe 继续使用懒加载；两处预留 giscus 尚无评论、读者未登录时的高度（200 px，与 `shared.css` 里的 `min-height` 一致），加载时下方内容不会跳动；已有评论时，若读者已滑过评论区开头，评论向上展开，页面末尾的链接保持不动（两处都不作为浏览器的滚动锚点；Safari 不支持滚动锚定，仍会下移）。文章正文加载完成前，占位区至少一屏高，页脚不会先闪现再被推开；首页和列表页不加载评论客户端。主题切换通过 giscus 配置消息更新，保留输入中的评论。
- 评论标题沿用花体，框里的样子由 `public/giscus/` 的日间与夜间主题决定，和正文一样靠左、不用方框，字体也是本站的：未登录时只有一个登录按钮，旁边是表情回应，登录后才有输入框。`shared.css` 依赖 giscus 的类名，其中标了 `!important` 的几处是因为对方也标了；颜色与 `src/styles/global.css` 同步维护。主题资源从所在站的正式域名加载（文章的从 `blog.nymphilia.com`，留言簿的从 `nymphilia.com`），本地预览需先发布这些资源。
- 讨论出现之前，那里只有一句 Loading comments…；过了 9 秒还没来，或模块加载失败时，才多出一个到 GitHub 讨论的链接，失败时还可以重试。giscus.app 连不上时，它的框一直不露面，不会显示浏览器的错误页。浏览器处于离线状态时不加载组件，提示恢复连接后加载，连接恢复后自动加载。`giscus.json` 限定正式域名、GitHub Pages 原域名与本地预览来源。

第一次评论或回应时，giscus 才创建对应讨论；没有评论的文章无需手工创建讨论。私密文章没有评论区，因为讨论公开保存在 GitHub。笔记也没有：每篇的末尾有 Suggest an edit，读者可以直接在 GitHub 上提出修改。接入方式与主题配置见 [giscus 官方文档](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md)。

## RSS / Atom 订阅

- RSS 2.0：<https://blog.nymphilia.com/rss.xml>
- Atom 1.0：<https://blog.nymphilia.com/atom.xml>

原来的 `nymphilia.com/rss.xml` 和 `/atom.xml` 永久跳转到这里，已经订阅的读者不用做什么。

两种订阅源均包含所有已发布 Blog 文章的标题、纯文本摘要、全文、作者、标签、发布时间和原文链接，按发布时间倒序排列，不受置顶影响；不包含草稿、私密文章和笔记。主页和博客的页脚提供订阅入口，两个站所有页面的 HTML 头部都有自动发现链接。

每次构建复用内容目录生成 XML，开发服务也提供相同地址并随内容修改刷新。Atom 保留文章更新时间；条目的 `guid` / `id` 继续使用原域名下的 `?post=` 旧地址作为稳定标识，Atom feed ID 也保留原值（由 `idBaseUrl` 配置），因此改标题或改地址规则都不会让读者重复收到旧文章，条目链接则指向静态分享地址。日期继承正文的 YAML / Git 规则，不以构建时间伪造更新；空集合仍生成有效订阅源，更新时间使用 Unix epoch。

站点正式域名与订阅元信息在 `src/config/feeds.mjs` 配置，本地预览也使用正式原文地址。全文放在 RSS 的 `content:encoded` 和 Atom 的 `content` 中，按阅读器没有站点样式和脚本来整理：照片使用原图，站内链接和附件写成完整地址，脚注等页内跳转留在条目内；公式只保留 MathML，代码块和表格去掉复制按钮与外框，任务清单显示为 ☑ / ☐，Mermaid 图表和交互图的位置换成指向原文的链接。语言与订阅源不同的文章（如中文文章）标明自己的语言。构建时附件地址取自本次构建写出的文件（Vite 内联进页面的小文件另写一份），开发服务器中按源文件路径列出。格式依据 [RSS 2.0](https://www.rssboard.org/rss-specification) 和 [Atom RFC 4287](https://www.rfc-editor.org/rfc/rfc4287.html)。

## 搜索引擎发现

每个站有自己的 `/sitemap.xml`，与各页 `canonical` 保持一致：[主页的](https://nymphilia.com/sitemap.xml)包含首页、关于、留言簿、星图和天文台，[博客的](https://blog.nymphilia.com/sitemap.xml)包含列表和所有已发布文章，[wiki 的](https://wiki.nymphilia.com/sitemap.xml)包含目录和所有笔记，[文档站的](https://docs.nymphilia.com/sitemap.xml)包含列表和所有已发布文档。草稿、私有文件、私密文章、404 和搜索排序参数不进入 sitemap。内容条目的 `lastmod` 取 YAML / Git 的实际发布时间或更新时间；这些页面不填写推测的日期，但会写入各自的 `canonical` 与分享图。

[`/robots.txt`](https://nymphilia.com/robots.txt) 允许公开页面抓取，并声明 sitemap 的绝对地址。两者在生产构建时生成，本地开发和预览也可直接访问；复用已有内容目录缓存，内容增删改后自动更新。格式遵循 [Sitemaps 协议](https://www.sitemaps.org/protocol.html)。

## 离线阅读

读过的页面保存在读者的浏览器中，没有网络时也能再次打开（`public/sw.js`，Service Worker；只在生产构建中由 `src/offline.ts` 注册，开发服务器不使用）。四个站用同一份文件，各存各的页面。

- 页面先从网络获取，有网络时显示最新内容；只有一分钟内刚预取过的页面，点开时直接用取回的那份，还在路上的就等它到，不问第二遍，刷新则总是重新获取；成功打开的站内页面（状态正常的 HTML）按路径保存，查询参数不另存，最多保留最近的 50 页。没有网络时，读过的页面显示保存的版本（`?q=` 等参数照常生效）；没读过的页面显示 `public/offline.html` 的离线提示（样式都写在这一个文件里，颜色与版面照 `global.css`，改动时一起改），地址保持不变，下方列出本机保存的页面（最近读过的在前），恢复连接后自动刷新。
- 构建产物（`/assets/`，文件名带内容哈希）首次使用后保存，之后直接从本机读取，最多 400 个；字体、图片、Pagefind 索引分片与网站图标（`/fonts/`、`/images/`、`/pagefind/`、`favicon.svg`）先显示保存的版本，同时在后台取回新版本供下次使用，最多 160 个。超出上限时先删除最早保存的。评论、头像等其他网站的内容，以及订阅源、非 GET 与分段请求都交给浏览器，不保存。
- 第一次访问时，页面在 Service Worker 接管之前已经加载完毕；接管后页面把已加载的文件列表发给它，由它补存这一页及其文件（大多直接来自浏览器缓存），所以第一次打开的页面同样能离线阅读。
- 离线时评论区与留言簿提示恢复连接后加载，从未打开过的搜索框提示需要连接；没加载过的交互图显示原有的加载失败提示。
- `public/manifest.webmanifest` 让网站可以添加到手机主屏幕或安装为桌面应用，以独立窗口打开，图标见上文。
- 修改缓存方式（缓存键、策略或缓存名）时，把 `sw.js` 中的 `version` 加一，并同步修改 `offline.html` 读取的缓存名 `alicia-pages-…`（测试检查两者一致）；新版本启用时删除旧版本的缓存。浏览器每次打开页面都会绕过 HTTP 缓存检查 `sw.js` 是否更新，发布后无需其他操作。
- `offline.html` 只在 Service Worker 安装时取回一次，而 `sw.js` 有变化才会重新安装。所以修改 `offline.html` 后，把 `sw.js` 中的 `offlineEdition` 改为它的 SHA-256 前 8 位（测试失败时会给出新值），读过本站的人才会换上新的离线页。
- `/api/` 下的回答因人而异，一律不保存。浏览器打开一页时会先自己发出请求（navigation preload），`sw.js` 总用这份回答，不再请求第二次：登录后跳回的地址只能打开一次。
- `tests/offline.test.mjs` 在模拟的缓存与网络中运行 `sw.js`，覆盖上述保存、离线与上限规则。

停用离线阅读时，把 `public/sw.js` 换成下面只做清理的版本，同时删去 `src/layouts/page.ts` 里的 `keepForOffline()` 调用。读者再打开任一页面时，浏览器取到新版本，删除保存的页面、注销自身并刷新打开的页面。清理版需要一直保留：直接删除 `sw.js` 只会让浏览器的更新检查失败，已安装的旧版本继续工作。

```js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('alicia-')) await caches.delete(name);
      await self.registration.unregister();
      for (const client of await self.clients.matchAll({ type: 'window' }))
        client.navigate(client.url);
    })(),
  );
});
```

## 运行与维护

- 四个站共用 `src/layouts/Page.astro`。各站的顶栏和页脚在 `sites/home/Home.astro`、`sites/blog/Blog.astro`、`sites/wiki/Wiki.astro` 和 `sites/docs/Docs.astro`。
- `scripts/share/spec.mjs` 决定分享图文案、摘要与文件名，`scripts/share/render_card.py` 负责渲染；`scripts/content/share.mjs` 给 Astro 页面准备分享信息。调整卡片文案、配色或版式时提升 `CARD_VERSION`，再运行 `npm run share:cards`。
- 首页的最新五篇只取标题、日期和地址（`virtual:articles/recent`），关于页不取文章列表。
- 列表只列摘要，正文在各篇的 HTML 里；生产构建由 `scripts/content/pagefind.mjs` 在 `dist/wiki/pagefind/` 生成公开笔记的 Pagefind 分片全文索引（不含私密笔记），首次搜索时才按需加载，博客与 wiki 共用这一份分片索引（开发服务器继续使用内存全文模块 `virtual:notes/search` 以便热更新），并复用已有文章映射和分组。搜索文本按需归一化，连续扩展关键词时只筛选上次结果；不同搜索实例的缓存独立。
- 搜索结果标出关键词：Blog 与 wiki 的标题和摘要中命中的文字以浅蓝色标记，wiki 另在摘要下方显示正文中第一次命中处的前后文（窄屏最多两行，公式写作 `$…$`）。全文索引保留原文大小写，匹配时忽略大小写且不复制正文。从搜索结果打开文档时，正文中出现关键词的地方也以浅蓝色标出，点击或轻点页面后消失；单个字符或在正文中过于常见（平均每 200 字出现一次以上）的关键词不标记，公式与图表内部不标记。
- 搜索（`sites/blog/SiteSearch.tsx`）：博客右上角的放大镜按钮，或在博客的任意页面按 ⌘K / Ctrl+K（焦点不在输入框时也可按 `/`）打开搜索框。输入之前先列出最新的五篇（Lately，只有标题和日期），输入后同时查找文章与笔记，范围与两个列表的搜索一致：文章按标题、摘要、标签和分区，笔记另含正文。结果分 Posts 与 Wiki 两组，标题以关键词开头的在前，其次是标题包含、标签相同、摘要或标签包含，其余命中保持列表顺序（文章从新到旧，笔记按标题）；每组最多 6 条，更多时组末的 See all 打开对应列表的搜索结果；什么都没找到时给出去全部文章和全部笔记的链接。每条结果写着标题、分区和日期，下面一行是摘要；笔记点开就到 wiki。命中文字以浅蓝色标出，只在笔记正文中命中时显示前后文。↑↓ 选择、↵ 打开（⌘ / Ctrl+↵ 在新标签页打开），Esc、关闭按钮或点击框外关闭；结果链接带 `?q=`，打开后正文同样标出关键词。搜索框与结果界面（`SearchResults`）在悬停、按下按钮或按快捷键时才加载，不进入任何页面的首屏。中文输入法选字时的回车与方向键只作用于输入法。离线时（浏览器报告没有网络）不尝试加载结果界面，只提示需要连接，恢复连接后再次打开即可；结果界面加载失败（如网站无法访问）时提示刷新页面，页面本身不受影响。
- 目录高亮状态由 `ArticleToc` 内部维护，滚动切换高亮不触发正文组件重新渲染；正在读的一节是蓝色的。标题位置缓存继续在尺寸、字体和折叠内容变化后刷新。宽屏上目录在正文左边的窄栏里，不另写标题（读屏软件仍会读出 On this page）；窄屏的目录收在正文上方。读到哪里只由它告诉，没有进度条和剩余时间。
- 正文图片在页面内的查看器（`PhotoViewer`）中放大：链接到图片文件的图片和未加链接的图片按正文顺序组成一组，可用方向键、两侧按钮或在手机上左右滑动切换，Escape、关闭按钮或点击深色背景关闭，焦点回到最后查看的图片；打开时图片从原处放大，关闭时回到原处（支持 View Transitions 的浏览器）。链接到其他页面的图片保持原链接；按住 ⌘、Ctrl 或 Shift 点击仍在新标签页或新窗口打开原图。查看器状态独立于正文，切换图片不重新渲染文章。
- 读过一屏多以后，右下角出现回到顶部的圆形按钮（`BackToTop`）；手机上只在往回滚动时出现，到页尾时停在页脚上方。
- 脚注预览（`FootnotePreview`）：鼠标悬停或键盘聚焦脚注编号时，在编号旁显示脚注内容，鼠标可移入卡片点击其中的链接；手机上轻点编号先预览而不跳转，再点一次或点卡片里的 Go to footnote 才跳到文末。Escape、点击别处、窗口尺寸变化或跳转后关闭。卡片优先放在编号下方，空间不足时放到上方且不压住导航栏，始终留在屏幕边距内；读屏软件仍通过编号的 `aria-describedby` 读取脚注，预览本身对其隐藏，打印时不显示。
- 语言标注：构建时按正文汉字与其他单词的数量判断每篇文档的语言（代码与公式不计，可用元信息 `lang` 指定），阅读页正文据此标注 `lang`；标题、摘要、目录与卡片上的文字由 `src/content/language.mjs` 各自判断，读屏软件对中文内容使用中文语音。中文文档里的代码块保留英文排版，注释外观与原来一致。
- 链接预览（`LinkPreview`）：鼠标悬停约 0.3 秒或键盘聚焦指向同一个站其他文档的链接（文章之间、笔记之间）时，显示目标的分享图、分区、发布日期、阅读时间、标题与摘要，数据来自阅读页已加载的列表摘要；手机轻点仍直接打开链接。卡片对读屏软件隐藏，链接文字照常朗读。脚注预览与链接预览共用 `ReaderPopover` 的开合、定位与关闭逻辑；换行的链接以指针所在的那一行定位。
- 章节链接（`useHeadingLinks`）：鼠标移到二至四级标题上时，标题末尾浮现 `#`；点击即跳到该章节，并把带锚点的正式地址（`https://blog.nymphilia.com/…#…`）复制到剪贴板，`#` 上方短暂显示 Link copied。`#` 不占行宽，不改变标题换行；选中复制标题文字时不带 `#`。它只是鼠标的快捷方式，对读屏软件和 Tab 键隐藏（目录提供同样的链接），手机等无悬停设备及打印时不显示。
- 继续阅读（`ContinueReading`）：读者滚动时，每篇文档读到哪一段只保存在其浏览器的 localStorage 中（不上传、不用 Cookie），最多保留最近读过的 20 篇；读到 95% 视为读完，回到开头（不足 5%）或点 × 都会清除该位置。之后从顶部再次打开读到一半的文档时，屏幕底部中央浮现 Continue reading 小条并写出当时所在的章节，点击后平滑回到离开时的那一行；文章修改后段落数变化时按阅读比例回到相近位置，途中绘制的图表改变高度时也会继续对准该行。带锚点打开、浏览器已恢复滚动位置时不显示，自行滚动约一屏或跟随页内链接后自动收起；存储被禁用时只是不记位置。打印时不显示；保存与回位的计算在 `resume.ts`，有独立测试。
- 引用链接（`QuoteLinks`）：用鼠标选中正文中的一段文字后，选区下方浮现 Copy link to quote，点击即把指向这段文字的正式地址（`https://blog.nymphilia.com/…#quote=…`）复制到剪贴板并短暂显示 Link copied，选区保持不变；手机上长按选中、选区停稳后显示 Share quote，调出系统分享面板并附上这段文字。短句整句写进地址，长段只记开头和结尾的几个词，文中重复出现的句子另记是第几处，地址保持简短。打开这样的地址时页面滚到这段文字并居中，以浅蓝色标出，点击或轻点页面任意处后消失；途中绘制的图表改变高度时仍对准该段（与继续阅读共用 `hold.ts`），不支持高亮的浏览器改为选中这段文字。文章改动后找不到原句时只正常打开文章。公式、图表、交互图、按钮和脚注编号不计入引用文字（选区跨过公式时整段仍会标出）；键盘或脚本做出的选择不弹出按钮，Escape、点击别处或窗口宽度变化时收起。按钮对读屏软件和 Tab 键隐藏，打印时不显示；查找与编码逻辑在 `quote.ts` 和 `textMap.ts`，有独立测试。
- 引文图片（`QuoteCardViewer`）：选中文字后浮现的按钮旁另有 Image，把这段文字画成一张 1080×1440 的竖版图片：上方是分享图所用的天空插画（左侧与下方以首页同样的浅色渐隐），左上角是栏目名，下方是引文（正文字体，短句用大字并略高于中部，长段自动缩小字号，最小字号仍放不下时以省略号结尾，标点不出现在行首；选区中的公式写成纯文本，如 `hₙ = hₙ/8`、`O(h³)`，分式、根号等无法用纯文本表示的保留 TeX，与手机上分享引用时附带的文字一致）、文章标题（标题字体）、署名 Alicia 与 nymphilia.com，右下角的二维码指向这段引文；引文地址太长、二维码过密时改为指向文章本身。图片在页面上方的深色查看器中预览，可 Save image（下载 PNG）、Copy image（复制到剪贴板，浏览器支持时显示）或 Share（手机等支持分享图片的浏览器上显示，调出系统分享面板）；Escape、关闭按钮或点击图片外的深色背景关闭。夜间主题下图片换成首页的夜空（插画调暗，点缀星星与一颗流星，底色为深蓝），查看器左上角的太阳/月亮按钮可在白天与夜空之间切换，夜空图片保存为 `…-night.png`；排版、折行与二维码的选择在 `quoteCard.ts`，有独立测试。
- 复制公式（`useFormulaCopy`）：复制的正文含有公式时，每个公式写成书写时的 TeX：行内为 `$…$`，独立公式为 `$$…$$` 并单独成行，取代浏览器默认粘贴出的乱码（KaTeX 的 MathML 与排版文字各一份，几乎一个字符一行）；选区只盖住公式的一部分时整个公式一起复制。纯文本保留浏览器原有的分段，富文本保留加粗、链接与代码块，链接和图片写成完整地址；章节链接的 `#`、代码块的 Copy 按钮与已画出的图表不复制（图表复制其源码）。不含公式的选区按浏览器原样复制。
- 朗读（`ListenPlayer`）：标题旁边（窄屏在标题下方）的 Listen 用浏览器自带的语音朗读正文，从屏幕上的第一行读起（页面在顶部时先读标题），正在读的句子以浅蓝色标出。屏幕底部中央浮现与 Continue reading 同样式的小条（开始朗读时 Continue reading 收起），写出所在章节，可暂停、切换语速（1×、1.25×、1.5×、2×、0.75×，只记在本浏览器）或关闭；标题区的按钮同步显示 Pause / Resume。正在读的句子留在屏幕上时页面随之滚动，读者自行滚开后不再跟随；暂停后在别处继续，从屏幕上的内容读起。中文文档中含汉字的段落用中文语音、不含汉字的段落用英文语音，英文文档中以汉字为主的段落用中文语音；优先选择系统默认或更自然的增强语音，避开 macOS 的特效与机械语音，普通话不会读成粤语。代码、表格、图片、图表、脚注和含分式、根号等结构的公式跳过，简单的行内公式按符号读出（如 `h n ≤ 0.9 × h²`）。浏览器列出的语音中没有该语言时不显示按钮；语音出错时小条显示 Couldn’t read aloud 并暂停；离开页面时暂停，打印时不显示。选择语音、分句与公式读法在 `speech.ts`，有独立测试。
- 分享（`ShareButton`）：文末的 Share 分享当前文档的正式地址（`https://blog.nymphilia.com/…/`）。手机等触屏设备上轻点即调出系统分享面板（附标题）；用鼠标或键盘打开时，按钮下方出现一张小卡片，内有该地址的二维码（用手机相机扫描即可在手机上接着读）、地址本身和 Copy link 按钮（复制后短暂显示 Link copied），浏览器支持系统分享时另有 Other apps。卡片随页面滚动，Escape、点击别处、焦点移到别处或窗口宽度变化时关闭；打开时焦点移入卡片，Tab 离开卡片后接着 Share 按钮之后的顺序。二维码在浏览器中生成（`qr.ts`，按 ISO/IEC 18004 以 UTF-8 字节编码，取能容纳地址的最小版本，纠错至少为 M 级、有余量时取更高一级），深色模块印在浅色底上，夜间主题下同样易于扫描；测试按标准逐项读回二维码并校验纠错码。打印时不显示。
- 文字设置（`TextButton`）：标题旁边（窄屏在标题下方）的 Text 打开一张小卡片，可调整正文的字号（90%–140% 五档，A 两侧按钮逐档缩放，正文、标题、代码块、表格、图注与脚注一起缩放）、行距（Compact / Normal / Relaxed）与字体（Sans 为站点正文字体；Serif 为系统衬线体，中文用宋体），改动立即生效，Reset 恢复默认。设置保存在本机（`localStorage` 的 `alicia-reading-text`，只记与默认不同的项），对本站的博客文章生效，页面在首次绘制前由 `<head>` 中的脚本标记到 `<html>` 的 `data-reading-*` 属性上，因此不会先以默认字号闪现；另一个标签页改动时当前页随之更新。默认设置下页面与原先完全一致；标题字体与交互式图表保持原样。卡片的定位、关闭与键盘行为与 Share 卡片相同（共用 `useAnchoredCard`），打印时不显示。
- 正文用 `<figure data-figure="名称"></figure>` 放置交互图（名称登记在 `src/config/figures.mjs`，用法见 [文章撰写](docs/writing.md)）。每个交互图是独立的代码块，接近视口时才加载，加载前占位保留其高度。`timestep-control` 用于 ngspice 步长控制笔记：在 RC 低通电路上按 DCtran、CKTtrunc 与 CKTterr 的规则逐步计算，可调 reltol 并比较是否补偿 (k+1)!，图中显示接受的时间点、被拒绝的尝试、步长与相对精确解的误差；计算逻辑在 `src/content/figures/timestep.ts`，有独立测试。
- 日期排序每篇只解析一次日期。Mermaid 图表在构建期由 `scripts/content/mermaid.mjs` 预渲染为日间/夜间两套静态 SVG（按内容哈希缓存，客户端零 Mermaid 运行时脚本）；公式样式与阅读器按需加载，签名进入视口后才初始化。
- 构建时，`scripts/site.mjs` 按原顺序把每页显示前要等的样式表合成一个 `<style>`，主页站放在开场签名后，博客、wiki 和文档站放在页头第一张样式表的位置。换页时 Astro 连同正文或页头一起换掉它。中文字体切片仍单独加载。公式只带这一页用得到的 KaTeX 样式，私密文章打开后才取完整的公式样式表，字体都用单独的 WOFF2 文件。浏览器共用的小脚本由 Rolldown 合并，正文后按 Vite 的清单写入 `modulepreload`，预载入口脚本的静态依赖和 `client:load` 组件及其依赖。按需加载的脚本仍等用到时再取。`npm run bundle:report` 列出公开页面压缩后的 HTML 大小、入口和静态依赖的脚本数与大小，以及内联的页面样式大小。
- 站内换页用 `src/layouts/Page.astro` 里的 `<ClientRouter />`。链接出现在屏幕上，就趁空闲先取回那一页（省流量模式和很慢的网络除外）；指向照片等文件的链接，要等指针移上去才取，点开时由浏览器直接打开（PDF 链接不预取）。点开时，Astro 换上新页的标题、说明、样式和正文，更新地址。后退、前进时也回到上次读到的地方。跨站链接和新窗口链接照常由浏览器打开；在支持的浏览器里，指针移到另外三个站的链接上，也会先连好并取回页面（跳过 `/api/*` 和 `*.pdf`）。`src/layouts/page.ts` 管主题和顶栏，让空中的花瓣接着飘，文章标题从列表移到阅读页。换页前发出 `alicia-page-leave`，继续阅读据此记下位置。`src/layouts/eachPage.ts` 在进来时启动这一页的小脚本，离开时收尾，再回来时重新启动。换页读过的页面也存进离线缓存。
- 过渡（`src/passage.ts`、`src/styles/passage.css`）：切换主题时，夜色或天光从按钮处向整页铺开；换页时旧页淡出、新页浮起，导航栏留在原处，文章标题在列表与阅读页之间移动，空中的花瓣继续飘落。用浏览器的 View Transitions 实现；不支持的浏览器和减少动态效果时直接切换。过渡中按下鼠标或手指时，过渡立即结束，点击照常生效。
- 等待界面（`src/wait.ts`、`src/waiting.ts`、`src/Waiting.tsx`）：四个站共用的加载缓冲，沿用主页开场的天色、纸面与手写签名（笔画同出自 `scripts/opening.mjs`）。站内换页、跨站前往其余三站或整页内容等待超过半秒时淡入，更快到达的不受打扰；超过 9 秒多出一句 Still on its way…；覆盖整窗时留在顶栏下方，点击或按 Escape 可撤去，减少动态效果时静止显示完整签名。请求失败、改由浏览器整页打开时，它一直留到新页出现。主体与样式独立成块，首屏完成后趁浏览器空闲加载。其他页面调用 `waitIn(place, label)`（可经 `reach(part, words)` 报告进度）或在 React 中挂载 `<Waiting />` 即可复用。
- `scripts/content/` 统一发现文件、清洗 HTML、渲染代码和公式、校验资源及互链，并生成摘要、正文和全文索引模块。
- 私密文章（`scripts/content/private.mjs`、`src/content/locked/`）：构建时，它们的正文、图片和附件写进 `dist-private/`（wiki 的在 `dist-private/wiki/`），不进公开的 `dist/`；公开的只有一个页面，写着列表上也有的标题、日期和分区。发布时 `dist-private/` 放到服务器上 Caddy 看不到的目录，由登录服务读取：它在博客和 wiki 自己的地址上回答 `/api/auth/*`（登录、登出）、`/api/me`（读者是谁）和 `/api/private/*`（文章和附件），先核对读者的分组，约定见 [docs/api/](docs/api/README.md)。私密文章的页面先要正文，要不到时按原因显示 Sign in，或者说明这篇是给别的读者的。`verify-build` 检查每个私密页面都标注 `noindex`、使用所在站的分享图、不提前请求正文脚本，并确认公开的文件里没有任何一篇的文字和附件名。
- 修改依赖时同时提交 `package.json` 和锁文件；修改内容路径时同步更新文档与互链。`package.json` 的 `overrides` 让 Mermaid 与正文共用同一版 KaTeX（Mermaid 11 自带的旧版有安全公告）；升级到自身要求 KaTeX 0.18 以上的 Mermaid 后可删除该项。

发布前除自动检查外，应在桌面与窄屏复核主题、主题与换页的过渡、点击时的花瓣与首页天空的花瓣、时间与天空在清晨、白天、傍晚、晚霞和夜里的样子、点击时间播放的一天、天气与白伞、夜间流星、随机的句子、首页的最新文章与留言簿的明信片、从首页搬走的旧地址、移动导航、博客的搜索、搜索排序、返回链接、回到顶部、目录定位、章节链接、引用链接、继续阅读、朗读、分享、引文图片、代码复制、公式复制、图片查看器、脚注与链接预览、公式、交互图、签名、评论区与留言簿、离线阅读、私密文章的登录与登出、减少动态效果及 404，还有 wiki 的目录、搜索、阅读页，文档站的列表、文档页与 PDF 打开，文章与笔记旧地址的转发，和四个站之间的来回。自动测试和构建不能代替浏览器与线上验收。

- 四个站共用昼夜主题：选过夜间主题后，选择写进 `nymphilia.com` 域名下的 cookie `alicia-sky-theme`，其他站打开时照着显示；没有这个 cookie 时读本站的 `localStorage`。cookie 里只有 `night` 或 `day`。读写规则在 `src/theme.ts`，`src/layouts/Page.astro` 里的一小段脚本在页面显示前就选好主题，`tests/sites.test.mjs` 检查它们一致。其余记在浏览器里的东西（文字设置、读到哪里）各站各记各的。登录在博客和 wiki 上一起生效。

## 部署

GitHub 仓库 **Settings → Pages → Source** 选择 **GitHub Actions**。推送 `main` 或手动运行 `.github/workflows/deploy.yml` 后检查并部署；PR 只运行检查。构建成功与部署成功分别以 Actions 和 Pages 环境为准。

私密文章用到一个 Actions secret：`LOCKED_ARTICLES_KEY`，私有仓库 `Alicia24012867/locked-articles` 的只读部署密钥，有它时工作流把私有仓库检出到 `content/locked/`。工作流的日志公开可见，所以私密文章出错时，日志只说有错，不写是哪一篇、错在哪里，也不写等级名和照片的文件名。私有仓库更新后运行 `gh workflow run deploy.yml --ref main` 重新部署。

构建产物为 `web/dist/`，发布到 [nymphilia.com](https://nymphilia.com/)；博客、wiki 和文档站在其中的 `blog/`、`wiki/` 和 `docs/` 文件夹里，由服务器分别作为 [blog.nymphilia.com](https://blog.nymphilia.com/)、[wiki.nymphilia.com](https://wiki.nymphilia.com/) 和 [docs.nymphilia.com](https://docs.nymphilia.com/) 的根目录提供，四个站因此总是同时更新。GitHub Pages 的自定义域名与 DNS 需配置为 `nymphilia.com`；仓库内的站点配置只负责生成公开链接，不会修改 DNS 或 Pages 设置。每个站从自己的域名根目录开始，每页都有自己的 HTML 文件。

未知路径返回所在站的 `404.html`，保留原地址和 HTTP 404 状态，主页站的提供首页、Blog、Wiki 入口，博客、wiki 和文档站的各有一条回到列表的链接；未发布的静态地址同样返回 404。地址与某篇已发布的文章、笔记或文档相近时（拼写有误、连字符与下划线混用、大小写不同、少了所在文件夹、带了日期，或写的是标题里的词），说明下方列出最多三篇“Perhaps you meant”；找不到相近的文档时页面与原来相同。推荐只用各文档的地址与标题（`virtual:articles/titles`、`virtual:notes/titles`、`virtual:documents/titles`），随 404 页的脚本一起下载，不加载列表、正文或草稿；匹配规则在 `src/content/suggest.ts`，有独立测试。开发与预览服务采用相同的 404 行为；旧的 `?post=` 链接转到不存在的文章时也看到这一页。
