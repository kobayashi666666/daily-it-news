# Daily IT News Digest

<p align="center">
  <strong>English</strong> | <a href="readme/README.ja.md">日本語</a> | <a href="readme/README.zh-CN.md">简体中文</a>
</p>

[![Daily IT News Digest](https://github.com/kobayashi666666/daily-it-news/actions/workflows/daily-digest.yml/badge.svg)](https://github.com/kobayashi666666/daily-it-news/actions/workflows/daily-digest.yml)
![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js&logoColor=white)
![Zero Cost](https://img.shields.io/badge/Hosting-%240%20%2F%20month-1d4ed8)
![Languages](https://img.shields.io/badge/i18n-JA%20%7C%20ZH%20%7C%20ZH--TW%20%7C%20EN%20%7C%20KO-0f172a)

**A zero-cost, fully automated, multilingual global & Japan IT news digest and newsletter system (v5.0).**  
Every morning (~08:00 JST), GitHub Actions fetches 31 authoritative RSS feeds + GitHub Trending & MCP/Agent Skills radars, curates & translates stories via the Gemini API, publishes an interactive static web archive to **GitHub Pages**, and delivers a crisp HTML newsletter via **any SMTP email provider** (Gmail, Outlook, QQ, 163, iCloud, Fastmail, Resend, AWS SES, etc.). Every Sunday (08:30 JST), it also compiles a **Weekly Trend Recap** with category & keyword charts.

> 🔗 **Live Demo (Latest Edition)**: https://kobayashi666666.github.io/daily-it-news/

---

## ✨ Key Features

- **100% Zero-Cost Cloud Hosting**: Powered by GitHub Actions + GitHub Pages + Gemini API Free Tier + any SMTP inbox. No servers or domains required.
- **31 Global & Japan Authoritative Sources + Open-Source Radars**:
  - Covers **AI / LLM**, **Cloud / AWS**, **Infra / Linux**, **Security**, **Dev / OSS**, and **Big Tech** (including OpenAI, DeepMind, Simon Willison, AWS News/Security, Cloudflare, Red Hat, Kubernetes, Phoronix, LWN, JPCERT, Publickey, Zenn, Hatena IT, etc.).
  - Tracks **GitHub Trending (Top 12)** + **MCP & Agent Skills** topic radars, and selectively enriches sparse RSS snippets (such as Hacker News) up to 1,500 chars.
- **Signal-over-Noise Filtering**:
  - **Watchlist Pinning**: Highlight and pin stories matching your keywords (`AWS`, `Linux`, `RHEL`, `Kubernetes`, `LLM`, `MCP`, etc.).
  - **Mute Keywords**: Automatically drop sponsored posts, PR blasts, and webinar noise (`mute_keywords` in `config/feeds.yaml`).
  - **Per-Category Quotas**: Balanced candidate selection (`category_quotas`) preventing any single category or GitHub repo list from dominating.
- **Editorial Web Reader & PWA (v5.0 External Asset Architecture)**:
  - Shared cacheable `docs/assets/app.css` & modular client scripts (`daily.js`, `archive.js`, `weekly.js`) with zero-FOUC theme initialization and print-ready `@media print` styling.
  - **Read Tracking, Progress & Edition Pager**: Automatically marks opened articles as read in `localStorage` with a live `X/N` read counter, "Unread only" toggle, Prev/Next edition pager (`[` / `]`), and smooth back-to-top button.
  - **Bookmarks & Markdown Export**: Save articles locally and export your reading list as a clean `.md` file (Obsidian / Notion ready).
  - **Full Keyboard Navigation**: `j`/`k` navigate, `o`/`Enter` open, `b` bookmark, `r` toggle read, `[`/`]` prev/next edition, `/` search, `t` dark/light theme, `?` shortcut cheat sheet.
  - **Installable PWA + Category-Filtered Highlighted Search + RSS 2.0**: Offline-capable mobile web app (`manifest.json` + `sw.js`), XSS-safe `<mark>` search highlighting with category chips in `archive.html`, and `docs/feed.xml`.
- **Quality Gates & CJK-Aware Deduplication**:
  - Hard editorial cap (`max_total_items: 22`) keeps every edition crisp and balanced, CJK 2-gram title tokenization catches Japanese/Chinese cross-outlet duplicates, full HTML numeric entity & XML control-char sanitization prevents feed breakage, and `.github/workflows/ci.yml` guards every code push.
- **Weekly Analytics & Feed Telemetry**:
  - Sunday Weekly Recap (`docs/weekly-YYYY-Www.html`) includes category breakdown and trending watchlist keyword bar charts (in both web and email).
  - Live **Feed Health & Contributions** panel in `archive.html` backed by `docs/status.json` (uptime %, fetched count, latency) plus consecutive-failure alerts.
- **Universal SMTP Delivery**:
  - Works out of the box with Gmail, Outlook, iCloud, Yahoo, Fastmail, QQ Mail, 163/126 Mail, Zoho, or any custom SMTP server.
  - Leave SMTP secrets empty if you only want GitHub Pages + RSS without email notifications.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    Sources["31 RSS Feeds + GitHub Trending<br/>+ MCP/Skills Radar"] --> Fetcher["src/fetcher.js<br/>Concurrent Fetch, Mute Filter, Dedup"]
    Fetcher --> Summarizer["src/summarizer.js<br/>Gemini API (Strict ID Grounding + Fallback)"]
    Summarizer --> Renderer["src/render/*<br/>Daily / Weekly / Archive / Email / RSS / Status"]
    Renderer --> Pages["docs/*<br/>GitHub Pages + PWA + status.json"]
    Renderer --> Mailer["src/mailer.js<br/>Universal SMTP (Auto-Detect + Retry)"]
```

---

## 🚀 5-Minute Fork & Deploy Guide

### Step 1: Fork & Enable GitHub Actions
1. Click **Fork** in the top right (keep the repo **Public** for free GitHub Pages; all credentials live safely in encrypted GitHub Secrets).
2. Open **Actions** in your forked repository and click **`I understand my workflows, go ahead and enable them`**.

### Step 2: Enable GitHub Pages
Go to **Settings → Pages**:
- **Source**: `Deploy from a branch`
- **Branch**: **`main`**, Folder: **`/docs`** → click **Save**.
- The workflow automatically detects your Pages URL (`https://<username>.github.io/<repo>/`).

### Step 3: Configure GitHub Secrets
Go to **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Description | Required |
| :--- | :--- | :---: |
| `GEMINI_API_KEY` | Free API key from [Google AI Studio](https://aistudio.google.com/apikey) | AI Option A |
| `LLM_API_KEY` | Any OpenAI-compatible key (DeepSeek, OpenAI, OpenRouter, SiliconFlow, Groq) | AI Option B |
| `LLM_BASE_URL` | Base URL for OpenAI-compatible API (e.g. `https://api.deepseek.com/v1`) | With Option B |
| `LLM_MODEL` | Model name (e.g. `deepseek-chat`, `gpt-4o-mini`) | With Option B |
| `SMTP_USER` | Sender email (e.g. `you@gmail.com`, `you@outlook.com`, `12345@qq.com`, `you@163.com`) | For email* |
| `SMTP_PASS` | App Password / SMTP Authorization Code (NOT your login password) | For email* |
| `RECIPIENT_EMAIL` | Recipient address(es), comma-separated (defaults to `SMTP_USER`; supports `+` aliases) | Optional |
| `SMTP_HOST` | Custom SMTP host (only needed if provider is not auto-detected, e.g. Resend / AWS SES) | Optional |
| `WEBHOOK_URL` | Feishu / DingTalk / WeCom / Discord / Slack webhook URL(s), comma-separated | Optional |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot token (pair with `TELEGRAM_CHAT_ID`) | Optional |
| `DIGEST_LANGUAGE` | Output language: `ja` / `zh` / `zh-TW` / `en` / `ko` (default: `ja`) | Optional |
| `DIGEST_TIMEZONE` | IANA timezone, e.g. `Asia/Tokyo`, `Asia/Shanghai`, `America/New_York` | Optional |

> *Leave `SMTP_USER` / `SMTP_PASS` unset to run in **Web + RSS only** mode without sending emails. Legacy `GMAIL_USER` and `GMAIL_APP_PASSWORD` secrets remain 100% supported.

<details>
<summary>Auto-detected SMTP providers (zero host config needed)</summary>

| Provider | Domains | Auto Host & Port |
| :--- | :--- | :--- |
| Gmail | `gmail.com`, `googlemail.com` | `smtp.gmail.com:465` (SSL) |
| Outlook / Hotmail | `outlook.com`, `hotmail.com`, `live.com`, `msn.com` | `smtp-mail.outlook.com:587` (STARTTLS) |
| iCloud | `icloud.com`, `me.com`, `mac.com` | `smtp.mail.me.com:587` (STARTTLS) |
| QQ / Foxmail | `qq.com`, `foxmail.com` | `smtp.qq.com:465` (SSL) |
| NetEase | `163.com`, `126.com`, `yeah.net` | `smtp.163.com:465` (SSL) |
| Yahoo / Fastmail / Zoho | `yahoo.com`, `yahoo.co.jp`, `fastmail.com`, `zoho.com` | Auto-configured SSL 465 |

</details>

### Step 4: Trigger Your First Run
Go to **Actions → Daily IT News Digest → Run workflow**:
- Optionally pick a `language` (`en`, `ja`, `zh`, `zh-TW`, `ko`).
- Check `skip_email: true` to preview web publishing without sending emails/webhooks, or set `lookback_hours` (e.g. `72`) for catch-up runs.
- Click **Run workflow** and wait ~30–60s for the green check.

<details>
<summary>Webhook & Telegram examples (WEBHOOK_URL auto-detects platform)</summary>

Set `WEBHOOK_URL` to one or more comma-separated URLs:
- **Feishu / Lark**: `https://open.feishu.cn/open-apis/bot/v2/hook/xxxx` *(if using custom keyword security, add `Daily IT`)*
- **DingTalk**: `https://oapi.dingtalk.com/robot/send?access_token=xxxx` *(add custom keyword `Daily IT`)*
- **WeCom**: `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx`
- **Discord**: `https://discord.com/api/webhooks/<id>/<token>`
- **Slack**: `https://hooks.slack.com/services/T000/B000/XXXX`
- **Telegram**: Set `TELEGRAM_BOT_TOKEN` (from `@BotFather`) + `TELEGRAM_CHAT_ID` (from `@userinfobot`).

</details>

---

## 🛠️ Customization & Local Development

- **Edit feeds, watchlist, mute words, or quotas**: Edit [`config/feeds.yaml`](config/feeds.yaml) directly on GitHub.
- **Change schedule**: Edit the UTC `cron` in [`.github/workflows/daily-digest.yml`](.github/workflows/daily-digest.yml) and [`.github/workflows/weekly-digest.yml`](.github/workflows/weekly-digest.yml).
- **Run locally**:
  ```bash
  npm install
  cp .env.example .env                   # Fill in LLM / SMTP / Webhook settings
  npm run doctor                         # Validate feeds.yaml, LLM, SMTP handshake & webhooks
  npm test                               # Run unit & integration test suite
  npm run dry-run                        # Local daily preview (no email sent)
  node src/main.js --dry-run --lang=en   # Preview in English
  npm run weekly:dry-run                 # Local weekly recap preview
  ```

---

## 📁 Project Structure

```text
daily-it-news/
├── .github/workflows/          # daily-digest.yml, weekly-digest.yml (precheck short-circuit), ci.yml
├── config/feeds.yaml           # 31 RSS feeds, GitHub radars, watchlist, mute_keywords & quotas
├── readme/                     # Localized documentation (Japanese & Simplified Chinese)
├── src/
│   ├── main.js                 # Daily & weekly orchestrator
│   ├── config.js               # Unified YAML config loader & SSRF/duplicate validator
│   ├── doctor.js               # Config, placeholder-secret, .env & SMTP diagnostics (--offline)
│   ├── fetcher.js              # Concurrent RSS fetcher, SSRF guard, XML/entity cleanup, CJK dedup
│   ├── trending.js             # GitHub Trending & MCP/Skills topic radar
│   ├── health.js               # Feed uptime/latency telemetry & delivery idempotency lock
│   ├── summarizer.js           # Gemini Interactions API + OpenAI failover + hard editorial cap
│   ├── mailer.js               # Universal SMTP mailer with provider auto-detection & retry
│   ├── notifier.js             # Multi-platform IM webhook & Telegram notifier
│   ├── i18n.js                 # 5-language localization (ja / zh / zh-TW / en / ko)
│   ├── pwa.js                  # PWA manifest, Service Worker & SVG icon generator
│   ├── renderer.js             # Rendering facade
│   └── render/
│       ├── assets.js           # Static asset emitter
│       ├── static/             # Real source CSS & JS (app.css, daily.js, archive.js, weekly.js)
│       ├── daily-web.js        # Daily edition template
│       ├── archive-web.js      # Archive search & feed telemetry template
│       ├── weekly-web.js       # Weekly web & inline email templates
│       ├── email.js            # Daily inline email (preheader, watchlist bar), text & RSS 2.0
│       ├── storage.js          # Search index, archive metadata, analytics & status.json
│       └── utils.js            # Shared icons, theme tokens, FOUC-free head helper
├── tests/                      # Node native test suite (digest.test.js, v5.test.js)
├── data/                       # Auto-maintained seen URLs, feed health & delivery state
├── docs/                       # Published static site (GitHub Pages + PWA + assets/ + status.json)
├── DESIGN.md                   # Claude Warm Editorial design tokens & guidelines
└── GEMINI.md                   # Project-level engineering & verification rules
```

---

## 📄 License

MIT License
