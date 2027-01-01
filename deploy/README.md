# 服务器部署

nymphilia.com、blog.nymphilia.com、wiki.nymphilia.com、docs.nymphilia.com 和 auth.nymphilia.com 由 VPS（`ssh nyc`）上的 Caddy 提供。每次推送 `main`：

- **网站**：GitHub Actions 构建后，同时发布到这台服务器和 GitHub Pages。Astro 依次构建主页、博客、wiki 和文档站。主页在 `web/dist/`，博客、wiki 和文档站各在其中的 `blog/`、`wiki/` 和 `docs/` 下。四个站一起上线、一起回滚。GitHub Pages 留作主页的备用：把域名解析改回 GitHub 的地址，就回到 GitHub Pages；博客、wiki 和文档站只在这台服务器上。
- **博客后端**（`server/`，用 Rust 写，见 [docs/backend/](../docs/backend/README.md)）：有 `server/Dockerfile` 之后，`server/` 有改动时，Actions 运行 `cargo test`、构建镜像，再用接口测试（[docs/api/](../docs/api/README.md)）检查镜像，全部通过才交给服务器。新镜像健康才上线，否则自动退回上一版。Caddy 把 `blog.nymphilia.com/api/` 下不归登录服务的请求都转给它。

登录服务 auth.nymphilia.com 有自己的仓库 [Alicia24012867/auth](https://github.com/Alicia24012867/auth)，它的容器、Caddy 配置和发布说明都在那里。它的镜像也由这里的 `deploy`、`image` 和 `activate` 接收和上线。博客和 wiki 的登录、登出和私密文章，都由它代为回答。

## 文件对应

| 仓库里                         | 服务器上                          | 作用                                                  |
| ------------------------------ | --------------------------------- | ----------------------------------------------------- |
| `deploy/site/deploy`           | `/srv/site/bin/deploy`            | 部署密钥唯一能运行的命令，只转交 `receive`、`caddy` 和 `image` |
| `deploy/site/receive`          | `/srv/site/bin/receive`           | 接收一次网站发布，解包后切换为在线版本                |
| `deploy/site/caddy`            | `/srv/site/bin/caddy`             | 校验并原子更新 `nymphilia.caddy` 后重载 Caddy         |
| `deploy/site/image`            | `/srv/site/bin/image`             | 接收一个服务的镜像，检查、载入后交给 `activate`       |
| `deploy/site/activate`         | `/srv/site/bin/activate`          | 列出保留的网站发布或服务镜像，或切换到其中一个        |
| `deploy/site/go-live`          | `/srv/site/bin/go-live`           | 域名指向服务器后运行，换上正式证书                    |
| `deploy/caddy/nymphilia.caddy` | `/srv/proxy/conf/nymphilia.caddy` | 主页、博客、wiki 和文档站的 Caddy 配置（随 `main` 自动同步） |
| `deploy/site/compose.yml`      | `/srv/site/compose.yml`           | 博客后端的容器 `blog-api`                             |

登录服务和网站的 Caddy 配置都由同目录的 `Caddyfile` 引入（`import`），先 `auth.caddy`，后 `nymphilia.caddy`：网站的配置用到前者的 `auth_service` 和 `auth_reader`。推送 `main` 时，`deploy.yml` 会通过 `bin/caddy` 自动校验并同步 `deploy/caddy/nymphilia.caddy`（内容未变时直接跳过，校验失败时不碰线上配置），并在发布后运行 `web/scripts/check-live.mjs` 验收线上四站；另由 `.github/workflows/monitor.yml` 每 6 小时定时巡检并在失败时通过 GitHub Actions 告警。`deploy/site/` 下的脚本和 `compose.yml` 改动后仍需手动复制到服务器：

```sh
scp deploy/site/deploy deploy/site/receive deploy/site/caddy deploy/site/image deploy/site/activate deploy/site/go-live nyc:/srv/site/bin/
scp deploy/site/compose.yml nyc:/srv/site/
```

运行 `go-live` 之前，服务器上的两个 Caddy 配置比仓库里多两行测试证书的设置（`tls internal`），这时不要用仓库里的版本覆盖它们。

博客后端的数据库在 `/srv/site/api/data`，发信密钥在 `/srv/site/api/.env`（见 `deploy/site/compose.yml` 开头的说明）。两处都只在服务器上，不进仓库，只有所有者可读。

## 切换域名

服务器先用 Caddy 自己签发的测试证书，等域名指过来再换正式证书：

1. 在 Cloudflare 改三处，都保持“仅 DNS”（灰色云朵）：
   - 删掉 `nymphilia.com` 指向 GitHub 的 4 条 A 记录，只留一条指向 `107.170.11.167`；
   - 把 `www` 的 CNAME 改为 `nymphilia.com`；
   - 新增 `auth` 的 A 记录，指向 `107.170.11.167`。
2. 运行 `ssh nyc /srv/site/bin/go-live`。已经指过来的域名换上正式证书，Caddy 在一分钟内取得；还没指过来的，它会说明原因，改好后再运行一次即可。

要切回 GitHub Pages，把网站的两条记录改回原样：4 条 A 记录 `185.199.108.153` 到 `185.199.111.153`，`www` 的 CNAME 指向 `alicia24012867.github.io`。博客、wiki、文档站和 auth.nymphilia.com 只在这台服务器上。

## 让 blog.nymphilia.com 上线

只需做一次。博客原来在 `nymphilia.com/blog/`，新旧地址要在同一时刻交接，所以 Caddy 的配置分两次放：

1. 在 Cloudflare 新增 `blog` 的 A 记录，指向 `107.170.11.167`，保持“仅 DNS”（灰色云朵）。
2. `dig +short @pat.ns.cloudflare.com blog.nymphilia.com` 返回这个地址后（直接问 Cloudflare，本地的 DNS 可能还记着旧答案），先放一份过渡用的配置并重新加载 Caddy：在线上那份之外，多出 `blog.nymphilia.com` 这一段，以及 `/blog/` 和两个订阅源的转发，转发只在服务器的发布里有 `blog/sw.js` 时生效（只有博客独立成站以后的发布才有）。Caddy 在一分钟内取得证书，旧地址暂时照旧。
3. 推送 `main`，等新的发布上线（`ssh nyc readlink /srv/site/public/current` 换成新的提交号）。从这一刻起，旧的 `/blog/` 地址和两个订阅源都转到 blog.nymphilia.com。
4. 把仓库里的 `deploy/caddy/nymphilia.caddy` 和 `deploy/site/compose.yml` 复制到服务器并重新加载 Caddy（命令见上），转发的条件随之去掉。

要先检查配置写得对不对，复制之后、重新加载之前运行这条命令。它只读取文件；写错了的配置也加载不上，在线的那份继续有效：

```sh
ssh nyc docker exec caddy caddy validate --config /etc/caddy/Caddyfile
```

## 让 docs.nymphilia.com 上线

只需做一次：

1. 在 Cloudflare 新增 `docs` 的 A 记录，指向 `107.170.11.167`，保持“仅 DNS”（灰色云朵）。
2. `dig +short @pat.ns.cloudflare.com docs.nymphilia.com` 返回这个地址后，把仓库里的 `deploy/caddy/nymphilia.caddy` 复制到服务器 `/srv/proxy/conf/nymphilia.caddy`，用上面的命令校验并重载 Caddy（Caddy 会在一分钟内自动签发证书）。
3. 推送 `main`，等新的发布上线即可；之后 `deploy.yml` 会自动同步 Caddy 配置并验收四个站。

## 网站的发布如何到达服务器

1. Actions 的构建把 `web/dist` 和 `web/dist-private` 打包成一个 tar：`public/` 是公开的网站文件（其中的 `blog/`、`wiki/` 和 `docs/` 分别是 blog.nymphilia.com、wiki.nymphilia.com 和 docs.nymphilia.com 的根目录），`private/` 是私密文章的正文和附件，只给登录服务和博客后端读（格式见 [docs/api/README.md](../docs/api/README.md#私有目录)）。工作流不列出包里的文件名，因为 Actions 的日志是公开的。
2. 用部署密钥连到服务器。私钥只存在仓库的 Actions secret `VPS_DEPLOY_KEY` 中；服务器的 `~/.ssh/authorized_keys` 用 `restrict,command="/srv/site/bin/deploy"` 限制这把钥匙：只能交付网站发布（`receive`）和服务镜像（`image`），不能登录，也不能做别的事。登录服务的仓库用自己的一把，命令写作 `/srv/site/bin/deploy auth`，只能交付登录服务的镜像。工作流里写着服务器的主机密钥，不会连到冒充的服务器。
3. `receive` 只接受普通文件和文件夹，路径必须在 `public/` 或 `private/` 里，不能有链接或 `..`；包不能超过 1 GiB，`public/` 必须有 `index.html` 和 `404.html`。
4. 新版本解包到 `/srv/site/public/<时间>-<提交号>/`，再把 `/srv/site/public/current` 指过去。切换是一步完成的：读者要么看到旧版，要么看到新版。`private/` 同理，放在 `/srv/site/private/`，只有所有者可读，不在 Caddy 能看到的目录里；它先于 `public/` 切换，新页面上线时，它要的私密文章已经在了。容器 `auth` 和 `blog-api` 以只读方式看到 `/srv/site/private`，读 `/private/current`。
5. 保留最近 5 次发布，更早的自动删除。

## 服务的镜像如何到达服务器

登录服务和博客后端 `blog-api` 都以 Docker 镜像发布：

1. 各自仓库的 Actions 运行全部测试，构建镜像 `nymphilia/<服务>:<提交号>`，再按服务器的方式试运行一次（只读、没有特权），确认健康检查通过。登录服务还要确认配置信息正确；博客后端还要跑完接口测试。
2. 镜像经 `docker save | gzip` 打包，用部署密钥交给 `image`。它检查：
   - 压缩后不超过 512 MiB，解压后不超过 1 GiB；
   - 只有 `docker save` 会写的文件，没有链接，也没有重名；
   - 镜像只带 `nymphilia/<服务>:<提交号>` 这一个名字。`docker load` 会应用包里的每个名字，多带一个 `caddy:2` 就能替换掉 Caddy 的镜像。
3. 载入后，`activate` 先确认镜像有健康检查（Dockerfile 里的 `HEALTHCHECK`），没有就拒绝：没有它，容器一运行就算成功，启动一秒后崩溃也发现不了。然后把 `nymphilia/<服务>:live` 指向新镜像，用 `docker compose up --wait` 重启容器，最多等 90 秒，直到健康检查通过。
4. 不健康就自动退回之前的镜像，Actions 的这一步失败。出错信息只说容器的状态，不打印容器日志，因为 Actions 的日志是公开的；要看原因，在服务器上运行 `docker logs auth` 或 `docker logs blog-api`。
5. 每个服务保留最新的 3 个镜像，外加在线的那个。

## 回滚

网站：

```sh
ssh nyc /srv/site/bin/activate                         # 列出保留的发布，* 是当前在线的
ssh nyc /srv/site/bin/activate 20261117T040000Z-abcdef123456   # 切回这一次
```

登录服务和博客后端（把 `auth` 换成 `blog-api`）：

```sh
ssh nyc /srv/site/bin/activate auth                    # 列出保留的镜像，* 是当前在线的
ssh nyc /srv/site/bin/activate auth <40 位提交号>      # 切回这一个；不健康时自动退回
```

2026-11-17 用一个最小的 busybox 镜像演练过博客后端的整个流程：交付后上线并经 Caddy 回答 `/api/health`；没有健康检查的镜像被拒绝；启动后不健康的镜像自动退回上一版。演练用的镜像和容器之后都删除了。

下次推送 `main` 时，新的构建会照常上线。

## Caddy 的规则

主页、博客、wiki 和文档站用同一套规则，登录服务的在它自己的仓库里：

- `/assets/` 里的文件名带内容哈希，缓存一年（`immutable`）。
- `/fonts/` 里的字体由四个站共享且极少原地修改，缓存 30 天（`stale-while-revalidate=86400`）。
- 页面、`sw.js`、清单、订阅源、sitemap 和 `robots.txt` 每次都向服务器确认（`no-cache`），发布后读者立刻看到新版。
- 图片沿用 GitHub Pages 的 10 分钟缓存；文档站的 PDF 保留该文件在 Git 中的最后修改时间，跨发布保持同一 ETag，再次打开直接返回 304。
- 未知地址显示各自网站的 `404.html`，状态码保持 404。
- `docs.nymphilia.com` 指向 `/srv/site/public/current/docs`，全部静态文件，不挂登录与 `/api/`。
- `nymphilia.com/blog/` 和 `/wiki/` 下的地址，以及原来的 `/rss.xml`、`/atom.xml`，永久跳转到 blog.nymphilia.com 和 wiki.nymphilia.com 上对应的地址，查询参数保留。旧的 `/notes/` 不用在这里写规则：主页站构建时给每篇公开笔记的旧地址留了转发页（`web/scripts/content/moved.mjs`）。
- 所有响应带 HSTS；页面和文件还带 `Access-Control-Allow-Origin: *`，与 GitHub Pages 相同。`www.nymphilia.com` 和 `http://` 一步跳转到 `https://nymphilia.com`。
- 博客和 wiki 上的 `/api/auth/*`、`/api/me` 和 `/api/private/*` 交给登录服务。博客上其余的 `/api/` 转给容器 `blog-api` 的 8080 端口，转之前先问登录服务读者是谁，写进请求头 `X-Reader-Id`、`X-Reader-Name` 和 `X-Reader-Groups`；读者自己发来的同名请求头先删掉。
- `/api/` 的回答不带 `Access-Control-Allow-Origin`（只给本站的页面用），缓存规则由回答的程序自己定。它没在运行时，回答 503 和一段 JSON 错误，与接口约定里的错误格式相同。
- 上传 GitHub Pages 产物后，发布脚本用 Brotli 预压缩网页、样式、脚本等文本，只把更小的 `.br` 副本随原件一起送到服务器。四个站的页面（包括 404）优先用这些副本，其他文件和 API 的回答仍可即时用 zstd 或 gzip 压缩，文件支持分段下载。
