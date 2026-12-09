# 部署与上线指南（deployment-guide）

> 站点：https://jcjiasuqi.blog ｜框架：Astro 5（纯静态输出）｜推荐托管：Cloudflare Pages
> 本文件只描述步骤。截至 2026-12-08，**站点尚未部署**，Bing 验证与 IndexNow 提交均未执行。

## 1. 本地准备

```powershell
npm ci
npm run lint        # 数据校验 + 内容校验
npm run check       # astro check（TypeScript）
npm run build       # astro build + Pagefind 索引；postbuild 自动运行 SEO 校验与链接检查
npm test            # Playwright：9 种宽度响应式 + 功能测试
```

`npm run build` 完成后会生成：`dist/`（全站静态文件）、`docs/seo-report.json`、`docs/link-report.json`。任一校验报错时脚本返回非 0，**不要部署**。

## 2. Cloudflare Pages

| 项目 | 设置 |
|---|---|
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js 版本 | 环境变量 `NODE_VERSION=22`（或更高的 LTS；本地开发使用 Node 26） |
| 环境变量 | `BING_SITE_VERIFICATION`（见第 4 节，可选） |

步骤：

1. 将项目推送到 Git 仓库（`data-source/` 内为原始资料，可保留在私有仓库中，但不会被部署——它不在 `public/` 下）。
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → 连接仓库，按上表填写。
3. 部署成功后，在 Custom domains 中绑定 `jcjiasuqi.blog`，并把 `www.jcjiasuqi.blog` 设为 301 跳转到裸域（与站内 canonical 一致）。
4. SSL/TLS 模式设为 Full (strict)，开启 Always Use HTTPS。
5. 不要开启会改写 HTML 的功能（如 Rocket Loader），以免影响站内脚本与结构化数据。

> 站点配置 `trailingSlash: 'always'`：所有页面 URL 以 `/` 结尾，sitemap 与 canonical 一致。

## 3. 上线后检查（PART 27 清单）

| # | 检查项 | 方法 |
|---|---|---|
| 1 | 正式域名访问 | 浏览器打开 https://jcjiasuqi.blog/ |
| 2 | HTTPS 证书 | 浏览器地址栏 / `curl -I https://jcjiasuqi.blog/` |
| 3 | 页面 HTTP 状态 | 首页、/brands/、任一品牌页 200；不存在的路径返回 404 页面 |
| 4 | Canonical | 查看源码 `<link rel="canonical">` 为 https 裸域 + 末尾斜杠 |
| 5 | Robots | https://jcjiasuqi.blog/robots.txt 可访问，含 Sitemap 行 |
| 6 | Sitemap | https://jcjiasuqi.blog/sitemap.xml 可访问（83 个 URL，不含 /search/ 与 404） |
| 7 | Bing 站长验证 | 见第 4 节 |
| 8 | IndexNow 配置 | 见第 5 节 |
| 9–12 | 首页、核心专题、品牌页、原创文章的索引状态 | Bing Webmaster Tools → URL Inspection（需真实账号，结果以工具显示为准） |

## 4. Bing Webmaster Tools 验证

需要站长本人登录 Bing Webmaster Tools 操作，任选一种：

- **Meta 标签**：在 Bing 中选择“HTML Meta Tag”，复制 `content` 值，设置 Cloudflare Pages 环境变量 `BING_SITE_VERIFICATION=<该值>` 并重新部署。`BaseLayout` 会自动输出 `<meta name="msvalidate.01" content="...">`；未设置时不输出任何占位标签。
- **XML 文件**：下载 Bing 提供的 `BingSiteAuth.xml` 放入 `public/`，重新部署。
- **DNS**：在 Cloudflare DNS 添加 Bing 提供的 CNAME 记录。

验证通过后：提交 `https://jcjiasuqi.blog/sitemap.xml`；在“站点设置”中确认首选域为 https 裸域。

## 5. IndexNow

- 密钥文件：`public/e2e1a584f30b1505004b6895b878032e.txt`（内容即密钥），部署后应可通过 https://jcjiasuqi.blog/e2e1a584f30b1505004b6895b878032e.txt 访问。如需更换密钥：删除该文件，新建一个 32 位十六进制命名的同名内容文件，或设置环境变量 `INDEXNOW_KEY`。
- 演练（不发送请求）：`npm run indexnow`
- 实际提交（**部署完成且密钥文件可访问后**）：`npm run indexnow -- --submit`
- 脚本行为：读取 `dist/sitemap.xml` 的 URL 与 `lastmod` → 只提交新增或 `lastmod` 变化的 URL（状态记录于 `data-source/indexnow-state.json`）→ 提交前先在线核对密钥文件 → 请求与响应写入 `docs/indexnow-log.json`。
- HTTP 200/202 仅表示 IndexNow 接收了通知，**不代表 Bing 已收录**。不要重复提交未变化的 URL。

## 6. 日常更新流程

1. 更新资料（品牌 MD / 测速图 / 文章）→ 运行对应导入脚本与校验。
2. 内容有实质修改时才更新页面的 `updated` 日期（sitemap 的 lastmod 由此生成），禁止机械刷新日期或每日改首页 Title。
3. `npm run build && npm test` 通过后推送，Cloudflare 自动部署。
4. 部署完成后运行 `npm run indexnow -- --submit`，只推送变化的 URL。

## 7. 30 / 60 / 90 天 SEO 复盘方案

数据全部取自 Bing Webmaster Tools 的真实报表；没有数据时如实记录“无数据”，不做估算。

| 时间点 | 记录内容 | 判断与动作 |
|---|---|---|
| 上线后 30 天 | 已发现 / 已索引页面数、抓取错误、sitemap 处理状态；重点词（机场加速器、加速器、机场推荐、机场加速器推荐、网络加速器、什么是机场加速器）的曝光、点击、CTR、平均排名与对应落地 URL | 修复抓取错误；检查是否有页面未被发现（补内链）；确认每个重点词落在 `docs/seo-keyword-map.csv` 规划的 URL 上 |
| 60 天 | 同上 + 站内关键词竞争（同一查询多个 URL 交替出现） | 对互相竞争的页面调整标题与内链指向，必要时合并；按关键词表“待补充内容”项补写真实内容 |
| 90 天 | 同上 + 内容更新前后对比 | 评估哪些更新带来真实变化；若“加速器”曝光高但 CTR 低，分析查询是否来自游戏加速器等其他意图，**不为泛流量添加无关内容** |

每次复盘把结果追加到 `docs/seo-review-<日期>.md`。
