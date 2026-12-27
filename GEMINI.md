# GEMINI.md — daily-it-news

> Project-level guidelines for **Daily IT News Digest** (v5.1). Extends the global user rules.

## 1. Overview & Stack
- **Purpose**: Zero-cost, fully automated, multilingual (`ja` default, `zh`, `zh-TW`, `en`, `ko`) global & Japan IT news digest and Sunday Weekly Trend Recap hosted on GitHub Actions + GitHub Pages.
- **Runtime**: Node.js `>=20` (ESM `"type": "module"`), GitHub Actions runs Node `22`.
- **Dependencies** (do NOT add new packages without explicit approval): `@google/genai` (Interactions API), `dotenv`, `js-yaml`, `nodemailer`, `rss-parser`.
- **Test Runner**: Built-in `node:test` (`tests/*.test.js`).

## 2. Core Commands & Verification Rules
On Windows PowerShell 5.1 where `npm.ps1` may be restricted, invoke `node` directly:
```bash
node --test tests/*.test.js          # Full unit & integration tests (CI gate)
node src/doctor.js --offline         # Validate YAML, config, secrets & git .env safety
node src/main.js --dry-run           # Local daily preview (no email/webhook sent)
node src/main.js --weekly --dry-run  # Local weekly recap preview (no email/webhook sent)
```
- **NEVER** run `npm start`, `npm run weekly`, or `node src/main.js` without `--dry-run` / `--no-email` during local debugging or verification, to avoid sending real emails/webhooks.
- After any dry-run verification, clean preview changes in `docs/` before committing (`git checkout -- docs/` and remove untracked preview files like `docs/weekly-email-preview.html`).

## 3. Architecture & Design Invariants
- **Physical URL Grounding**: Every news URL, source name, and timestamp must come strictly from fetched RSS/GitHub data via exact candidate `id` matching in `src/summarizer.js`. Never allow LLMs to invent URLs or facts.
- **Gemini SDK Convention**: Use `@google/genai` Interactions API (`ai.interactions.create`) with `response_format: { type: "text", mime_type: "application/json", schema }` and `generation_config: { thinking_level: "minimal", max_output_tokens: 4096 }` (avoid deprecated `temperature`).
- **Editorial Hard Cap & Balance**: Respect `config/feeds.yaml` `settings.max_total_items` (22), `category_quotas`, and `max_github_per_category`.
- **Web Assets vs. Email Templates**:
  - Web pages (`daily-web.js`, `archive-web.js`, `weekly-web.js`) share external cacheable assets maintained as real source files in `src/render/static/` (copied to `docs/assets/` by `src/render/assets.js`). Preserve the **Claude Warm Editorial** design system documented in `DESIGN.md`.
  - Email templates (`src/render/email.js` & `renderWeeklyEmailHtml`) MUST remain 100% inline CSS (table layout, hidden preheader, `color-scheme` meta).
- **Deterministic Tests**: Always pass an explicit `nowMs` clock parameter to date-windowed helpers (`loadRecentSearchItems`, `updateSearchIndex`, `loadSeenUrls`) in tests so tests never rot as calendar dates advance.
- **XSS & SSRF Safety**:
  - Escape HTML/XML outputs (`escapeHtml`, `escapeXml`), escape `<` in `<script type="application/json">` via `serializeConfigForScript`, and escape text *before* `<mark>` highlighting in `archive.js`.
  - Always guard outbound feed/enrichment HTTP fetches with `isSafePublicUrl`.

## 4. Public Repository & Git Hygiene
- This repository is **Public**: NEVER commit `.env`, `.env.*` (except `.env.example`), API keys, SMTP passwords, tokens, or real email addresses.
- Always run `git pull --rebase origin main` before pushing (GitHub Actions commits daily/weekly `docs/` and `data/` snapshots automatically).
- Keep `.github/workflows/daily-digest.yml` and `weekly-digest.yml` aligned with `src/main.js` timezone date/ISO-week calculations so the fast `precheck` idempotency short-circuit stays accurate.
