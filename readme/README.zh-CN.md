# Daily IT News Digest（简体中文说明）

<p align="center">
  <a href="../README.md">English</a> | <a href="README.ja.md">日本語</a> | <strong>简体中文</strong>
</p>

**零成本、全自动、多语言的全球与日本 IT 行业每日资讯聚合与邮件推送系统（v5.0）。**  
每天早上 08:00 左右（JST，可自由修改时区与时间）由 GitHub Actions 自动抓取 31 个权威 RSS 源 + GitHub Trending 与 MCP/Agent Skills 开源雷达，调用 Gemini API 完成筛选、分类、全标题翻译与摘要，发布到 **GitHub Pages（永久静态归档）**，并通过 **任意 SMTP 邮箱（QQ 邮箱、网易 163/126、Gmail、Outlook、iCloud、企业邮箱等）** 推送精美 HTML 日报。每周日 08:30 还会自动生成带分类与关键词趋势图表的**每周趋势周报**。

> 🔗 **在线演示（最新一期）**: https://kobayashi666666.github.io/daily-it-news/

---

## ✨ 核心特性

- **完全 0 成本云端托管**：基于 GitHub Actions + GitHub Pages + Gemini API 免费层 + 任意 SMTP 邮箱，无需服务器或域名。
- **国内无障碍收看方案**：
  - GitHub Actions 运行在海外云端，抓取全球 IT 资讯与调用 Gemini API **无需本机代理**。
  - 配置 **QQ 邮箱 / 网易 163 邮箱** SMTP 后，每天直接在微信 QQ 邮箱或国内邮箱客户端即可完整阅读图文日报。
  - 如需在国内稳定访问网页归档版，可将本仓库直接关联到 **Cloudflare Pages / Netlify / Vercel**（将发布目录设为 `docs` 即可免费托管国内可访问镜像）。
- **31 个全球与日本权威一次信息源 + 开源雷达**：
  - 覆盖 **AI / LLM**、**Cloud / AWS**、**Infra / Linux**、**Security**、**Dev / OSS**、**Big Tech** 六大领域（包含 OpenAI、DeepMind、Simon Willison、AWS News/Security、Cloudflare、Red Hat、Kubernetes、Phoronix、LWN、JPCERT、Publickey、Zenn、Hatena IT 等）。
  - 每日抓取 **GitHub Trending 前 12** 与 **MCP / Agent Skills 专题雷达**，并对短摘要条目按需补全网页正文前 1,500 字。
- **防噪声与精准筛选**：
  - **关注词置顶（Watchlist）**：命中 `AWS`、`Linux`、`RHEL`、`Kubernetes`、`LLM`、`MCP` 等关注词的文章自动置顶高亮。
  - **静音词过滤（`mute_keywords`）**：自动屏蔽 `[PR]`、`Sponsored`、`Webinar`、`広告` 等软文和推广噪声。
  - **分类精细配额（`category_quotas`）**：均衡各分类候选数并限制单分类 GitHub 仓库数，避免单一领域霸榜。
- **沉浸式网页阅读器 & PWA（v5.0 外联共享资产架构）**:
  - 抽离公共 `docs/assets/app.css` 与 `daily.js` / `archive.js` / `weekly.js`，实现首屏零白屏闪烁（FOUC 消除）、轻量高速缓存与 `@media print` 杂志打印排版。
  - **已读追踪、进度与前后翻期**：点击文章自动记为已读（`localStorage`），实时显示 `X/N 已读` 进度条，支持一键只看未读、杂志式上一期/下一期翻页（`[` / `]`）与回到顶部按钮。
  - **书签收藏 & 一键导出 Markdown**：收藏的文章可一键下载 `.md` 文件并复制到剪贴板，方便导入 Obsidian / Notion。
  - **完整键盘快捷键**：`j`/`k` 上下切换、`o`/`Enter` 打开原文、`b` 收藏、`r` 标记已读、`[`/`]` 前后翻期、`/` 搜索、`t` 切换明暗主题、`?` 查看快捷键面板。
  - **PWA 离线阅读 + 分类筛选高亮检索 + 标准 RSS 2.0**：`archive.html` 支持跨全历史分类筛选与安全 `<mark>` 关键词高亮，并输出 `docs/feed.xml`。
- **内容质量上限 & 中日文跨源去重 & CI 门禁**:
  - 新增 `max_total_items: 22` 精选硬上限防信息过载，升级 CJK 2-gram 双字切词精准识别日文/中文近重复新闻，完整解码数字 HTML 实体并清洗非法 XML 控制字符，配套 `.github/workflows/ci.yml` 守护每次推送。
- **周报趋势图表 & 源站健康监控**：
  - 周报页面（`docs/weekly-YYYY-Www.html`）与周报邮件均附带「分类占比」与「高频关注关键词」条形图。
  - `archive.html` 底部内置可展开的「信息源健康状态与抓取统计」面板（读取 `docs/status.json`，展示可用率、抓取篇数与响应耗时），源站连续失败 3 天自动在邮件底部告警。

---

## 🚀 5 分钟 Fork 复用指南

### 第 1 步：Fork 仓库并启用 Actions
1. 点击右上角 **Fork** 到你的 GitHub 账号下（保持 **Public** 即可免费使用 GitHub Pages；所有密钥均存放在加密 Secrets 中）。
2. 进入 Fork 后的仓库 → 点击 **Actions** → 点击 **`I understand my workflows, go ahead and enable them`**。

### 第 2 步：开启 GitHub Pages（或 Cloudflare Pages）
- **GitHub Pages**：进入 **Settings → Pages** → Source 选 `Deploy from a branch` → Branch 选 **`main`**、目录选 **`/docs`** → 点击 **Save**。
- **国内访问镜像（可选）**：在 Cloudflare Pages / Netlify 导入本仓库，留空构建命令，输出目录填 `docs`，然后把生成的新域名填到 `SITE_BASE_URL` Secret 中，邮件里的网页链接就会自动指向你的镜像域名。

### 第 3 步：配置 GitHub Secrets
进入 **Settings → Secrets and variables → Actions → New repository secret**：

| Secret 名称 | 说明 | 必填 |
| :--- | :--- | :---: |
| `GEMINI_API_KEY` | 在 [Google AI Studio](https://aistudio.google.com/apikey) 免费申请的 API Key | AI 方案 A |
| `LLM_API_KEY` | 任意 OpenAI 兼容协议 Key（DeepSeek、OpenAI、硅基流动、OpenRouter、Groq 等） | AI 方案 B |
| `LLM_BASE_URL` | OpenAI 兼容接口地址（如 `https://api.deepseek.com/v1`） | 方案 B 必填 |
| `LLM_MODEL` | 模型名（如 `deepseek-chat`、`gpt-4o-mini`） | 方案 B 必填 |
| `SMTP_USER` | 发件邮箱（如 `123456@qq.com`、`you@163.com`、`you@gmail.com`、`you@outlook.com`） | 发邮件必填* |
| `SMTP_PASS` | 邮箱 **SMTP 授权码 / 应用专用密码**（注意：不是邮箱登录密码） | 发邮件必填* |
| `RECIPIENT_EMAIL` | 收件邮箱（支持英文逗号分隔多个收件人；不填则默认发给 `SMTP_USER`） | 选填 |
| `WEBHOOK_URL` | 飞书 / 钉钉 / 企业微信 / Discord / Slack 机器人 Webhook（逗号分隔，自动识别格式） | 选填 |
| `TELEGRAM_BOT_TOKEN` | Telegram 机器人 Token（配合 `TELEGRAM_CHAT_ID` 使用） | 选填 |
| `DIGEST_LANGUAGE` | 输出语言：`zh` / `ja` / `zh-TW` / `en` / `ko`（默认 `ja`，中文用户请填 `zh`） | 选填 |
| `DIGEST_TIMEZONE` | 时区：如 `Asia/Shanghai`、`Asia/Tokyo`（默认 `Asia/Tokyo`） | 选填 |
| `SITE_BASE_URL` | 自定义网页访问根地址（不填则自动使用 GitHub Pages 地址） | 选填 |

> *如果只想发布网页版和 RSS、不需要发邮件，可以不填任何 `SMTP_*` 变量，系统会自动跳过发信并正常发布网页。  
> *旧版 `GMAIL_USER` 与 `GMAIL_APP_PASSWORD` 继续 100% 兼容。

#### 常见国内邮箱 SMTP 授权码获取方式
- **QQ 邮箱**：网页版 QQ 邮箱 → 设置 → 账号 → POP3/IMAP/SMTP 服务 → 开启「IMAP/SMTP 服务」获取 16 位授权码填入 `SMTP_PASS`（系统自动识别 `smtp.qq.com:465`）。
- **网易 163 / 126 邮箱**：网页版设置 → POP3/SMTP/IMAP → 开启 IMAP/SMTP 服务获取授权密码填入 `SMTP_PASS`（系统自动识别 `smtp.163.com:465`）。

#### 常见 IM 机器人 `WEBHOOK_URL` 示例（自动识别平台，支持英文逗号拼接多个）
- **飞书（Feishu / Lark）**：`https://open.feishu.cn/open-apis/bot/v2/hook/xxxx`（安全设置选自定义关键词并填 `Daily IT`）
- **企业微信（WeCom）**：`https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx`
- **钉钉（DingTalk）**：`https://oapi.dingtalk.com/robot/send?access_token=xxxx`（安全设置选自定义关键词并填 `Daily IT`）
- **Discord**：`https://discord.com/api/webhooks/<id>/<token>`
- **Slack**：`https://hooks.slack.com/services/T000/B000/XXXX`
- **Telegram**：单独配置 `TELEGRAM_BOT_TOKEN`（找 `@BotFather` 创建）+ `TELEGRAM_CHAT_ID`（找 `@userinfobot` 查看）。

### 第 4 步：手动测试运行
进入 **Actions → Daily IT News Digest → Run workflow**：
- 下拉选择 `zh`（或其他语言），初次调试可先勾选 `skip_email: true`（仅生成网页归档，不发邮件/Webhook）；漏跑时可在 `lookback_hours` 填 `72` 补抓。
- 点击 **Run workflow**，约 30~60 秒变绿即可验收！

---

## 🛠️ 自定义与本地调试

- **增删 RSS 源 / 关注词 / 静音词 / 分类配额**：直接编辑 [`config/feeds.yaml`](../config/feeds.yaml)。
- **修改推送时间**：编辑 [`.github/workflows/daily-digest.yml`](../.github/workflows/daily-digest.yml) 中的 UTC `cron`（例如北京时间 08:00 对应 UTC `0 0 * * *`）。
- **本地开发与测试**：
  ```bash
  npm install
  cp .env.example .env                   # 复制模板并填入 AI Key / SMTP / Webhook
  npm run doctor                         # 一键自检 feeds.yaml、AI 配置、SMTP 握手与 Webhook
  npm test                               # 运行单元与集成测试
  npm run dry-run                        # 本地干跑（不发邮件）
  node src/main.js --dry-run --lang=zh   # 预览简体中文版本
  npm run weekly:dry-run                 # 本地预览周报
  ```
