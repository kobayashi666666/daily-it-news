# Daily IT News Digest

[![Daily IT News Digest](https://github.com/kobayashi666666/daily-it-news/actions/workflows/daily-digest.yml/badge.svg)](https://github.com/kobayashi666666/daily-it-news/actions/workflows/daily-digest.yml)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js&logoColor=white)
![Zero Cost](https://img.shields.io/badge/Hosting-%240%20%2F%20month-1d4ed8)
![Languages](https://img.shields.io/badge/i18n-JA%20%7C%20ZH%20%7C%20ZH--TW%20%7C%20EN%20%7C%20KO-0f172a)

**零成本、全自动、多语言的全球 IT 行业每日资讯聚合与邮件推送系统。**  
每天早上 8:00 左右（JST）自动抓取全球与日本主流 IT 权威媒体及官方博客的 RSS 一次信息，通过 Gemini API 完成筛选、分类与翻译摘要，自动发布到 **GitHub Pages（永久 HTML 归档）** 并通过 **Gmail 发送 HTML 日报邮件**。

> 🔗 **在线演示（最新一期）**: https://kobayashi666666.github.io/daily-it-news/

---

## ✨ 核心特性 / Key Features

- **完全 0 成本云端托管**：基于 GitHub Actions（定时运行）+ GitHub Pages（静态网页托管）+ Gemini API Free Tier + Gmail SMTP，无需购买服务器或域名。
- **26+ 全球与日本权威 IT 一次信息源**：覆盖 **AI / LLM**、**Cloud / AWS**、**Infra / Linux**、**Security**、**Dev / OSS**、**Big Tech** 六大领域（OpenAI、DeepMind、AWS Blog、Cloudflare、Publickey、LWN、The Hacker News、Hacker News、GitHub Blog、TechCrunch、Zenn、ITmedia 等）。
- **严格防编造（Anti-Hallucination）架构**：所有文章 URL、来源媒体和发布时间均由代码从真实 RSS 数据直接锁定；AI 仅通过引用真实文章 ID 完成精选、分类和翻译摘要，物理杜绝虚构新闻与假链接。
- **多语言一键切换（i18n）**：默认日语（`ja`），开箱支持 **日本語 (`ja`)**、**简体中文 (`zh`)**、**繁體中文 (`zh-TW`)**、**English (`en`)**、**한국어 (`ko`)** —— 网页 UI、分类名、邮件标题、AI 翻译摘要全链路联动切换。
- **编辑级阅读体验 + 永久历史归档 + 本站 RSS 输出**：
  - 网页版支持实时关键词搜索（快捷键 `/`）、6 大分类筛选、**本地「稍后阅读」书签收藏夹**、明暗主题切换（快捷键 `T`）、阅读进度条及 `docs/archive.html` 永久日期归档。
  - 自动输出标准 RSS 2.0 订阅源（`docs/feed.xml`），支持用 Inoreader / Feedly / NetNewsWire 等任意 RSS 阅读器订阅。
  - 邮件版采用全内联 CSS 布局，在 Gmail 手机/桌面端均不乱版，同时内置「直达完整网页版」按钮与当日精选速览。
- **双层去重 + 强容错 + 自动化测试**：内置 14 天 URL 去重（`data/seen_urls.json`）+ 跨媒体相似标题去重；RSS XML BOM 清洗与超时重试、SMTP 自动重试、Gemini API 异常降级兜底；每次 Actions 运行前自动执行 `npm test` 单元测试门禁。

---

## 🏗️ 系统架构 / Architecture

```mermaid
flowchart LR
    RSS["26+ Global & JP RSS Feeds"] --> Fetcher["src/fetcher.js<br/>并发抓取 + 14天URL去重"]
    Fetcher --> Summarizer["src/summarizer.js<br/>Gemini API 翻译摘要<br/>(ID严格溯源 + 60s超时 + 降级兜底)"]
    Summarizer --> Renderer["src/renderer.js<br/>多语言渲染 (ja/zh/en/ko)"]
    Renderer --> Pages["docs/YYYY-MM-DD.html<br/>GitHub Pages 永久归档"]
    Renderer --> Mailer["src/mailer.js<br/>Gmail SMTP HTML邮件"]
    Mailer --> Filter["Gmail +别名过滤器<br/>自动归入专属标签"]
```

---

## 🚀 5 分钟 Fork 复用指南（无需修改代码）

任何开发者都可以直接 **Fork** 本仓库，5 分钟拥有属于自己的每日 IT 资讯推送系统：

### 第 1 步：Fork 仓库并启用 Actions
1. 点击本仓库右上角的 **Fork**，复制到你自己的 GitHub 账号下（保持 **Public** 即可免费使用 GitHub Pages；所有密钥均存放在加密 Secrets 中，不会泄露）。
2. 进入你 Fork 后的仓库 → 点击顶部 **Actions** → 点击绿色按钮 **`I understand my workflows, go ahead and enable them`**（GitHub 对 Fork 仓库默认关闭定时任务，必须手动点一次启用）。

### 第 2 步：开启 GitHub Pages
进入仓库 **Settings → Pages**：
- **Source**：`Deploy from a branch`
- **Branch**：选择 **`main`**，右侧文件夹选择 **`/docs`** → 点击 **Save**。
- 工作流会自动识别你的 GitHub 用户名与仓库名生成专属网址 `https://<你的用户名>.github.io/<仓库名>/`，**无需修改代码**。

### 第 3 步：配置 GitHub Secrets
进入仓库 **Settings → Secrets and variables → Actions → New repository secret**，添加以下密钥：

| Secret 名称 | 说明 | 必填 |
| :--- | :--- | :---: |
| `GEMINI_API_KEY` | 在 [Google AI Studio](https://aistudio.google.com/apikey) 免费创建的 API Key（无需绑卡） | 推荐 |
| `GMAIL_USER` | 你的发件 Gmail 地址（例：`yourname@gmail.com`） | 必填 |
| `GMAIL_APP_PASSWORD` | 在 [Google 应用专用密码](https://myaccount.google.com/apppasswords) 生成的 16 位专用密码（需先开启两步验证，非登录密码） | 必填 |
| `RECIPIENT_EMAIL` | 收件邮箱（强烈推荐使用 Gmail `+` 号别名，如 `yourname+daily-it@gmail.com`） | 必填 |
| `DIGEST_LANGUAGE` | 可选：切换语言 `ja` / `zh` / `zh-TW` / `en` / `ko`（默认 `ja`） | 选填 |
| `DIGEST_TIMEZONE` | 可选：时区，如 `Asia/Tokyo`、`Asia/Shanghai`、`America/New_York`（默认 `Asia/Tokyo`） | 选填 |
| `GEMINI_MODEL` | 可选：自定义模型名（默认 `gemini-3.5-flash-lite`，自动备选 `gemini-4-hydrogen`） | 选填 |

### 第 4 步：配置 Gmail 自动标签过滤器（推荐）
让每日资讯自动归类到专属标签，保持收件箱清爽：
1. 在 Gmail 左侧新建标签（例如 `daily-IT咨询`）。
2. 打开 Gmail **设置 → 查看所有设置 → 过滤器和屏蔽的地址 → 创建新过滤器**：
   - **To（收件人）**：填入 `yourname+daily-it@gmail.com`
   - 点击「创建过滤器」，勾选：
     - ✅ **跳过收件箱（将其归档）**
     - ✅ **应用标签**：选择 `daily-IT咨询`
     - ✅ **绝不将其设为垃圾邮件**

### 第 5 步：手动测试运行
进入仓库 **Actions → Daily IT News Digest → Run workflow**：
- 你可以在下拉框中临时选择任意测试语言（`ja` / `zh` / `zh-TW` / `en` / `ko`），点击 **Run workflow**。
- 约 30~60 秒变成绿色对勾 ✅ 后，即可在 Gmail 专属标签下查收你的第一封日报！

---

## 🛠️ 自定义与扩展

- **增删 RSS 订阅源**：直接在线编辑 [`config/feeds.yaml`](config/feeds.yaml) 保存即可。
- **修改每日推送时间**：编辑 [`.github/workflows/daily-digest.yml`](.github/workflows/daily-digest.yml) 中的 `cron` 表达式（注意 GitHub Actions 使用 **UTC 时间**，例如 UTC `22:45` = 日本时间 JST `07:45` = 北京时间 CST `06:45`）。
- **本地开发与调试**：
  ```bash
  npm install
  npm test                               # 运行自动化单元测试
  npm run dry-run                        # 使用默认语言 (ja) 本地试跑，不发邮件，在 docs/ 生成预览
  node src/main.js --dry-run --lang=zh   # 预览简体中文版本
  node src/main.js --dry-run --lang=en   # 预览英文版本
  ```

---

## 📁 项目结构

```text
daily-it-news/
├── .github/workflows/daily-digest.yml  # GitHub Actions 定时 & 手动触发流水线
├── config/feeds.yaml                   # 全球 + 日本权威 RSS 源与全局参数配置
├── src/
│   ├── i18n.js                         # 多语言词典与日期本地化 (ja/zh/zh-TW/en/ko)
│   ├── fetcher.js                      # 有界并发 RSS 抓取器 + 14 天 URL 去重
│   ├── summarizer.js                   # Gemini API 强制翻译摘要 + 溯源锁定 + 降级兜底
│   ├── renderer.js                     # 编辑级网页 HTML、归档页、Gmail 邮件 HTML 渲染
│   ├── mailer.js                       # Gmail SMTP 发信模块
│   └── main.js                         # 主流程编排
├── tests/digest.test.js                # Node 原生单元测试套件（i18n/去重/安全/渲染/RSS）
├── data/seen_urls.json                 # 自动维护的 14 天已发文章去重记录
└── docs/                               # GitHub Pages 发布目录（每日自动更新与归档）
    ├── index.html                      # 最新一期日报
    ├── archive.html                    # 历史归档目录页
    ├── archive.json                    # 归档元数据索引
    ├── feed.xml                        # 标准 RSS 2.0 订阅源
    └── YYYY-MM-DD.html                 # 每日永久归档 HTML
```

---

## ❓ 常见问题 (FAQ)

- **Q：长期运行真的完全免费吗？**  
  A：是的。Public 仓库的 GitHub Actions 与 GitHub Pages 免费；Gmail SMTP 每天 1 封免费；Google AI Studio 的 Gemini API 免费层对每天 1 次调用绰绰有余。
- **Q：为什么 GitHub Actions 不会因为 60 天无提交而暂停？**  
  A：因为工作流每天都会自动 commit 当天的 `docs/YYYY-MM-DD.html` 到仓库，保持仓库持续活跃。
- **Q：以前邮件里的 HTML 链接过几天还能打开吗？**  
  A：可以，每一期都按日期独立保存在 `docs/YYYY-MM-DD.html`，永久可访问。
