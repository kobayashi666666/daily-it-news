# Daily IT News Digest（日本語ドキュメント）

<p align="center">
  <a href="../README.md">English</a> | <strong>日本語</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

**完全無料・全自動・多言語対応のグローバル＆国内 IT ニュース自動配信システム（v5.0）です。**  
毎朝 8:00 頃（JST）に世界と日本の主要 IT 一次情報ソース 31 媒体＋GitHub Trending・MCP/Agent Skills レーダーを自動巡回し、Gemini API で厳選・翻訳・要約。**GitHub Pages（恒久 HTML アーカイブ）** へ公開すると同時に、**任意の SMTP メール（Gmail / Outlook / iCloud / Yahoo / 独自 SMTP 等）** へ読みやすい HTML ダイジェストを自動配信します。毎週日曜 8:30 にはカテゴリ別グラフ付きの**週間トレンド総括**も届きます。

> 🔗 **最新号デモ**: https://kobayashi666666.github.io/daily-it-news/

---

## ✨ 主な機能

- **完全 0 円クラウド運用**: GitHub Actions + GitHub Pages + Gemini API 無料枠 + 各種 SMTP でサーバー不要・維持費 0 円。
- **31 媒体の一次情報ソース＋OSS レーダー**:
  - **AI / LLM**、**Cloud / AWS**、**Infra / Linux**、**Security**、**Dev / OSS**、**Big Tech** の 6 カテゴリを網羅（OpenAI、DeepMind、Simon Willison、AWS News/Security、Cloudflare、Red Hat、Kubernetes、Phoronix、LWN、JPCERT、Publickey、Zenn、はてなブックマーク IT など）。
  - **GitHub Trending（上位 12）**＋**MCP / Agent Skills** 注目リポジトリを毎日巡回し、概要が短い記事は本文先頭 1,500 文字をオンデマンド補完。
- **ノイズ削減とパーソナライズ**:
  - **Watchlist 注目ハイライト**: `AWS`、`Linux`、`RHEL`、`Kubernetes`、`LLM`、`MCP` などのキーワードに一致する記事を自動強調＆上位配置。
  - **ミュートワード（`mute_keywords`）**: `[PR]`、`広告`、`Sponsored`、`Webinar` などの宣伝記事を自動除外。
  - **カテゴリ配分制御（`category_quotas`）**: 特定カテゴリや GitHub リポジトリによる偏りを防止。
- **快適な Web リーダー＆PWA（v5.0 共通アセット構成）**:
  - `docs/assets/app.css` / `daily.js` / `archive.js` / `weekly.js` の外部共通化により軽量キャッシュ・チラつきゼロ（FOUC 解消）・`@media print` 印刷レイアウトを実現。
  - **既読管理・進捗表示・前後号ページャー**: クリックした記事を `localStorage` に既読記録し、`X/N 既読` カウンター、「未読のみ」表示、`[` / `]` 前号・次号ナビゲーション、トップへ戻るボタンに対応。
  - **ブックマーク＆Markdown 出力**: 保存した記事をワンクリックで `.md` ファイル出力＆クリップボードコピー（Obsidian / Notion 向け）。
  - **キーボードショートカット**: `j`/`k` 移動、`o`/`Enter` 開く、`b` 保存、`r` 既読切替、`[`/`]` 前後号、`/` 検索、`t` テーマ切替、`?` ヘルプ表示。
  - **PWA オフライン閲覧・ハイライト付き全履歴検索・RSS 2.0 配信**: `archive.html` でカテゴリ絞り込み＋安全な `<mark>` ハイライト検索に対応し、`docs/feed.xml` も自動生成。
- **品質ゲート＆日本語・中国語対応の重複排除**:
  - `max_total_items: 22` による厳選件数上限、CJK 2-gram による日本語/中国語ニュースのクロス媒体重複排除、数値 HTML 参照・制御文字の完全クリーニング、`.github/workflows/ci.yml` による自動検証を搭載。
- **週間グラフ＆ソース稼働監視**:
  - 週間レポート（`docs/weekly-YYYY-Www.html`）にカテゴリ別シェアと注目キーワード頻度の棒グラフを表示（Web・メール両対応）。
  - `archive.html` 下部に `docs/status.json` を用いた **RSS ソース稼働状況・貢献度パネル**（稼働率・取得件数・応答時間）を搭載。
- **汎用 SMTP 対応**:
  - Gmail に限らず、Outlook、iCloud、Yahoo!メール、Fastmail、QQ、163、社内 SMTP、Resend / AWS SES 等を幅広くサポート。メール設定を省略すれば **Web 公開＋RSS のみ** でも動作します。

---

## 🚀 5 分で始める Fork 導入ガイド

### 1. Fork と Actions の有効化
1. リポジトリ右上の **Fork** をクリック（GitHub Pages を無料で使うため **Public** のままで OK。API キー等は暗号化された Secrets に保存されます）。
2. Fork 先の **Actions** タブを開き、**`I understand my workflows, go ahead and enable them`** をクリック。

### 2. GitHub Pages の有効化
**Settings → Pages** を開き：
- **Source**: `Deploy from a branch`
- **Branch**: **`main`**、フォルダ: **`/docs`** → **Save**。

### 3. GitHub Secrets の設定
**Settings → Secrets and variables → Actions → New repository secret** から登録します：

| Secret 名 | 説明 | 必須 |
| :--- | :--- | :---: |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) で無料取得した API キー | AI 案 A |
| `LLM_API_KEY` | OpenAI 互換 API キー（DeepSeek / OpenAI / OpenRouter / Groq 等） | AI 案 B |
| `LLM_BASE_URL` | OpenAI 互換 API のエンドポイント（例: `https://api.deepseek.com/v1`） | 案 B 利用時 |
| `LLM_MODEL` | モデル名（例: `deepseek-chat`, `gpt-4o-mini`） | 案 B 利用時 |
| `SMTP_USER` | 送信元メールアドレス（例: `you@gmail.com` / `you@outlook.com`） | メール送信時 |
| `SMTP_PASS` | アプリパスワード / SMTP 認証コード（通常のログインパスワードではありません） | メール送信時 |
| `RECIPIENT_EMAIL` | 宛先メールアドレス（カンマ区切りで複数指定可・省略時は `SMTP_USER` 宛） | 任意 |
| `WEBHOOK_URL` | Slack / Discord / 飛書 / DingTalk / WeCom 等の Webhook URL（自動判別） | 任意 |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot トークン（`TELEGRAM_CHAT_ID` と併用） | 任意 |
| `DIGEST_LANGUAGE` | 出力言語: `ja` / `zh` / `zh-TW` / `en` / `ko`（デフォルト: `ja`） | 任意 |
| `DIGEST_TIMEZONE` | タイムゾーン（デフォルト: `Asia/Tokyo`） | 任意 |

> ※ 従来の `GMAIL_USER` / `GMAIL_APP_PASSWORD` もそのまま互換動作します。メール設定をすべて未入力にすると、メール送信をスキップして GitHub Pages と RSS のみ更新します。

### 4. 初回テスト実行
**Actions → Daily IT News Digest → Run workflow** を開きます：
- 必要に応じて `language`、`skip_email: true`（メール/Webhook 送信をスキップして Web のみ確認）、`lookback_hours`（例: `72` で過去分を遡及取得）を指定して **Run workflow** をクリック。
- 30〜60 秒で緑チェック ✅ になれば完了です。

<details>
<summary>Webhook / Telegram の設定例（WEBHOOK_URL は自動判別）</summary>

`WEBHOOK_URL` にはカンマ区切りで複数 URL を指定できます：
- **Discord**: `https://discord.com/api/webhooks/<id>/<token>`
- **Slack**: `https://hooks.slack.com/services/T000/B000/XXXX`
- **Feishu / Lark**: `https://open.feishu.cn/open-apis/bot/v2/hook/xxxx`（※キーワード認証利用時は `Daily IT` を登録）
- **DingTalk**: `https://oapi.dingtalk.com/robot/send?access_token=xxxx`（※キーワード認証に `Daily IT` を登録）
- **WeCom**: `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx`
- **Telegram**: `TELEGRAM_BOT_TOKEN`（`@BotFather` で発行）と `TELEGRAM_CHAT_ID`（`@userinfobot` で確認）を設定。

</details>

---

## 🛠️ カスタマイズ・ローカル実行

- **媒体・Watchlist・ミュートワードの変更**: [`config/feeds.yaml`](../config/feeds.yaml) を編集してください。
- **ローカルテスト**:
  ```bash
  npm install
  cp .env.example .env                   # API キー・SMTP・Webhook を記入
  npm run doctor                         # feeds.yaml・AI・SMTP 接続を一括診断
  npm test
  npm run dry-run
  npm run weekly:dry-run
  ```
