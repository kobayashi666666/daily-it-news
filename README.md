# Daily IT News Digest（グローバルITニュース デイリー配信）

毎日朝 8:00 頃（JST）に、世界および日本の主要ITメディア・公式ブログの一次情報（RSS）を自動収集し、Gemini API で日本語要約を作成して **GitHub Pages（永続HTMLアーカイブ）** への公開と **Gmail へのHTMLメール配信** を行うゼロコスト自動化プロジェクトです。

## 主な特徴
- **6大ITカテゴリを網羅**：AI・LLM / クラウド・AWS / 基盤・Linux / セキュリティ / 開発・OSS / テック大手動向
- **ハルシネーション（捏造）防止設計**：すべての記事URL・媒体名・公開日時は公式RSSから取得した一次情報でコード側が厳格にロック。AIは実在する記事IDを参照して日本語要約のみを担当。
- **永続HTMLアーカイブ**：毎日 `docs/YYYY-MM-DD.html` と `docs/archive.html` を自動更新し、過去のメール内リンクからもいつでも閲覧可能。
- **フォールバック耐性**：万が一 Gemini API が一時制限された場合も、RSS一次情報モードで自動配信を継続。
- **Gmail 自動ラベル振り分け**：`+daily-it` エイリアスと Gmail フィルタを組み合わせ、受信トレイを汚さず `daily-IT咨询` ラベルへ自動整理。

## セットアップ手順（5分）

### 1. GitHub リポジトリ作成 & プッシュ
GitHub で Public リポジトリ `daily-it-news` を作成し、本プロジェクトをプッシュします。

### 2. GitHub Pages を有効化
リポジトリの **Settings → Pages**：
- **Source**: `Deploy from a branch`
- **Branch**: `main` / フォルダ **`/docs`** を選択して Save。

### 3. GitHub Secrets を登録
リポジトリの **Settings → Secrets and variables → Actions → New repository secret** で以下を登録します：

| Secret 名 | 内容 | 必須 |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) で無料取得した API Key | 推奨（未設定時はRSSモード動作） |
| `GMAIL_USER` | 送信元の Gmail アドレス（例: `yourname@gmail.com`） | 必須 |
| `GMAIL_APP_PASSWORD` | Google アカウントの 16桁「アプリパスワード」（ログインパスワードではない） | 必須 |
| `RECIPIENT_EMAIL` | 宛先アドレス（推奨: `yourname+daily-it@gmail.com`） | 必須 |
| `GEMINI_MODEL` | 任意：使用するモデル名（未設定時は `gemini-4-hydrogen`） | 任意 |

### 4. Gmail フィルタ設定（`daily-IT咨询` 自動振り分け）
1. Gmail でラベル **`daily-IT咨询`** を作成。
2. Gmail 右上「設定（歯車）」→「すべての設定を表示」→「フィルタとブロック中のアドレス」→「新しいフィルタを作成」：
   - **To（宛先）**: `yourname+daily-it@gmail.com`
   - 「フィルタを作成」をクリックし、以下にチェック：
     - ✅ **受信トレイをスキップ（アーカイブする）**
     - ✅ **ラベルを付ける**: `daily-IT咨询`

### 5. 手動テスト実行
GitHub リポジトリの **Actions → Daily IT News Digest → Run workflow** をクリックして動作確認できます。

## ローカル実行・テスト
```bash
npm install
npm run dry-run   # メール送信なしで docs/ にHTMLプレビューを生成
```
