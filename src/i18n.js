/**
 * Multi-language (i18n) configuration for Daily IT News Digest.
 * Default language: "ja" (Japanese).
 * Forked users can switch language via DIGEST_LANGUAGE env var,
 * config/feeds.yaml `settings.language`, or CLI `--lang=zh|en|ko|zh-TW|ja`.
 */

export const LOCALES = {
  ja: {
    code: "ja",
    htmlLang: "ja",
    intlLocale: "ja-JP",
    languageNameNative: "日本語",
    languageNameEn: "Japanese",
    promptPersona: "あなたはシニアITアーキテクト兼テック系ニュース編集長です。",
    promptStrictTranslationRule:
      "英語など他言語の記事タイトルは、必ず全文を自然な日本語に翻訳すること（AWS、S3、Linux、CVE、LLM、GitHub等の固有名詞のみ英語のまま保持し、英文タイトルをそのまま残すことは厳禁）。",
    promptSummaryRule:
      "記事の要点を2〜3文の自然な日本語で要約すること。候補にない事実や数値は推測・創作しないこと。",
    ui: {
      brandName: "Daily IT News",
      heroTitle: "グローバル IT・テクノロジー デイリーダイジェスト",
      emailTitle: "グローバルIT業界 デイリーニュースまとめ",
      emailSubjectPrefix: "[Daily IT]",
      emailSubjectSuffix: "グローバルITニュースまとめ",
      latestLink: "最新号を見る",
      copyLink: "リンクをコピー",
      copiedLink: "コピー済み",
      archiveLink: "アーカイブ",
      archivePageTitle: "アーカイブ一覧",
      archiveSubtitle: "過去に配信されたデイリーITダイジェストを日付ごとに閲覧できます。",
      backToLatest: "最新号へ戻る",
      themeToggleLabel: "カラーテーマを切り替え",
      searchPlaceholder: "キーワードで絞り込み (例: AWS, Linux, AI)...",
      searchClear: "検索をクリア",
      noSearchMatches: "条件に一致する記事が見つかりませんでした。",
      highlightsTitle: "本日のハイライト",
      allCategories: "すべて",
      savedFilter: "保存済み",
      bookmarkAdd: "あとで読む",
      bookmarkSaved: "保存済み",
      rssFeedLabel: "RSS",
      itemsUnit: "件",
      sourcesLabel: "取得ソース",
      readOriginal: "元記事を読む",
      openWebReport: "ブラウザで完全版レポートを開く",
      openArchive: "過去のアーカイブ一覧",
      aiModeLabel: "AI 要約",
      fallbackModeLabel: "RSS 一次情報モード",
      fallbackNoticeTitle: "お知らせ",
      fallbackIntro:
        "本日はグローバルおよび国内の主要ITメディアから自動収集した最新ニュースをお届けします。（AI要約を一時スキップし、一次情報ソースをそのまま整理しています）",
      emptyIntro: "本日は指定時間内に新しい記事が検出されませんでした。",
      footerSourceNote:
        "すべての記事URL・媒体名・公開日時は公式RSSおよび一次情報ソースから直接取得しています。",
      footerEmailPermalink: "当日レポート固定URL",
      originalTitleLabel: "原題",
      openLabel: "開く",
      latestBadge: "最新号",
      archiveBadge: "アーカイブ",
      totalIssuesPrefix: "全",
      totalIssuesSuffix: "号",
    },
    categories: {
      ai: { name: "AI・生成AI・LLM", short: "AI / LLM" },
      cloud: { name: "クラウド・AWS・インフラサービス", short: "Cloud / AWS" },
      infra: { name: "基盤・Linux・アーキテクチャ", short: "Infra / Linux" },
      security: { name: "サイバーセキュリティ", short: "Security" },
      dev: { name: "ソフトウェア開発・OSS", short: "Dev / OSS" },
      bigtech: { name: "テック大手・業界動向", short: "Big Tech" },
    },
  },

  zh: {
    code: "zh",
    htmlLang: "zh-CN",
    intlLocale: "zh-CN",
    languageNameNative: "简体中文",
    languageNameEn: "Simplified Chinese",
    promptPersona: "你是一位资深 IT 架构师兼科技资讯主编。",
    promptStrictTranslationRule:
      "所有非中文（如英文、日文）的文章标题必须完整翻译为自然流畅的简体中文（仅保留 AWS、S3、Linux、CVE、LLM、GitHub 等专有名词，严禁照抄英文原句标题）。",
    promptSummaryRule:
      "用 2~3 句简洁自然的简体中文概括文章核心要点，严禁编造候选列表以外的事实或数据。",
    ui: {
      brandName: "Daily IT News",
      heroTitle: "全球 IT 与前沿科技每日精选",
      emailTitle: "全球 IT 行业每日资讯摘要",
      emailSubjectPrefix: "[Daily IT]",
      emailSubjectSuffix: "全球 IT 资讯日报",
      latestLink: "查看最新一期",
      copyLink: "复制永久链接",
      copiedLink: "已复制",
      archiveLink: "历史归档",
      archivePageTitle: "历史归档列表",
      archiveSubtitle: "按日期回看所有已发布的每日 IT 资讯报告。",
      backToLatest: "返回最新一期",
      themeToggleLabel: "切换明暗主题",
      searchPlaceholder: "按关键词筛选（如 AWS、Linux、AI）...",
      searchClear: "清除搜索",
      noSearchMatches: "未找到匹配该关键词的资讯。",
      highlightsTitle: "今日必看亮点",
      allCategories: "全部",
      savedFilter: "已收藏",
      bookmarkAdd: "稍后阅读",
      bookmarkSaved: "已收藏",
      rssFeedLabel: "RSS",
      itemsUnit: "条",
      sourcesLabel: "数据源",
      readOriginal: "阅读原文",
      openWebReport: "在浏览器打开完整版网页报告",
      openArchive: "查看历史归档",
      aiModeLabel: "AI 摘要",
      fallbackModeLabel: "RSS 原始信息模式",
      fallbackNoticeTitle: "提示",
      fallbackIntro:
        "本期为您汇总全球权威 IT 媒体自动采集的最新动态（AI 摘要暂时跳过，直接呈现真实 RSS 一次信息源）。",
      emptyIntro: "今日时间窗口内暂未检测到新的资讯条目。",
      footerSourceNote:
        "所有文章链接、来源媒体及发布时间均直接锁定自官方 RSS 一次信息源。",
      footerEmailPermalink: "当日报告永久链接",
      originalTitleLabel: "原标题",
      openLabel: "查看",
      latestBadge: "最新",
      archiveBadge: "归档",
      totalIssuesPrefix: "共",
      totalIssuesSuffix: "期",
    },
    categories: {
      ai: { name: "AI · 生成式 AI · 大模型", short: "AI / LLM" },
      cloud: { name: "云计算 · AWS · 云服务", short: "Cloud / AWS" },
      infra: { name: "基础架构 · Linux · 系统内核", short: "Infra / Linux" },
      security: { name: "网络安全 · 漏洞与攻防", short: "Security" },
      dev: { name: "软件开发 · 开源生态", short: "Dev / OSS" },
      bigtech: { name: "科技大厂 · 行业动态", short: "Big Tech" },
    },
  },

  "zh-TW": {
    code: "zh-TW",
    htmlLang: "zh-Hant",
    intlLocale: "zh-TW",
    languageNameNative: "繁體中文",
    languageNameEn: "Traditional Chinese",
    promptPersona: "你是一位資深 IT 架構師兼科技新聞主編。",
    promptStrictTranslationRule:
      "所有非繁體中文的文章標題必須完整翻譯為自然流暢的繁體中文（僅保留 AWS、S3、Linux、CVE、LLM、GitHub 等專有名詞，嚴禁照抄英文原句標題）。",
    promptSummaryRule:
      "用 2~3 句簡潔自然的繁體中文摘要文章核心要點，嚴禁捏造候選清單以外的事實或數據。",
    ui: {
      brandName: "Daily IT News",
      heroTitle: "全球 IT 與前沿科技每日精選",
      emailTitle: "全球 IT 產業每日資訊摘要",
      emailSubjectPrefix: "[Daily IT]",
      emailSubjectSuffix: "全球 IT 資訊日報",
      latestLink: "查看最新一期",
      copyLink: "複製永久連結",
      copiedLink: "已複製",
      archiveLink: "歷史歸檔",
      archivePageTitle: "歷史歸檔列表",
      archiveSubtitle: "按日期回顧所有已發布的每日 IT 資訊報告。",
      backToLatest: "返回最新一期",
      themeToggleLabel: "切換明暗主題",
      searchPlaceholder: "依關鍵字篩選（如 AWS、Linux、AI）...",
      searchClear: "清除搜尋",
      noSearchMatches: "找不到符合條件的資訊。",
      highlightsTitle: "今日必看亮點",
      allCategories: "全部",
      savedFilter: "已收藏",
      bookmarkAdd: "稍後閱讀",
      bookmarkSaved: "已收藏",
      rssFeedLabel: "RSS",
      itemsUnit: "則",
      sourcesLabel: "資料來源",
      readOriginal: "閱讀原文",
      openWebReport: "在瀏覽器開啟完整版網頁報告",
      openArchive: "查看歷史歸檔",
      aiModeLabel: "AI 摘要",
      fallbackModeLabel: "RSS 原始資訊模式",
      fallbackNoticeTitle: "提醒",
      fallbackIntro:
        "本期彙整全球權威 IT 媒體自動採集的最新動態（AI 摘要暫時略過，直接呈現真實 RSS 一次資訊源）。",
      emptyIntro: "今日時間範圍內暫未偵測到新的資訊。",
      footerSourceNote:
        "所有文章連結、來源媒體及發布時間皆直接鎖定自官方 RSS 一次資訊源。",
      footerEmailPermalink: "當日報告永久連結",
      originalTitleLabel: "原標題",
      openLabel: "開啟",
      latestBadge: "最新",
      archiveBadge: "歸檔",
      totalIssuesPrefix: "共",
      totalIssuesSuffix: "期",
    },
    categories: {
      ai: { name: "AI・生成式 AI・大型語言模型", short: "AI / LLM" },
      cloud: { name: "雲端運算・AWS・基礎設施服務", short: "Cloud / AWS" },
      infra: { name: "基礎架構・Linux・系統核心", short: "Infra / Linux" },
      security: { name: "資訊安全・漏洞與防禦", short: "Security" },
      dev: { name: "軟體開發・開源生態", short: "Dev / OSS" },
      bigtech: { name: "科技巨頭・產業動態", short: "Big Tech" },
    },
  },

  en: {
    code: "en",
    htmlLang: "en",
    intlLocale: "en-US",
    languageNameNative: "English",
    languageNameEn: "English",
    promptPersona: "You are a Principal IT Architect and Tech News Editor-in-Chief.",
    promptStrictTranslationRule:
      "Translate any non-English titles (e.g. Japanese) completely into crisp, natural English while keeping technical proper nouns accurate.",
    promptSummaryRule:
      "Summarize each article in 2-3 clear, concise English sentences strictly grounded in the provided candidate list. Never fabricate facts or metrics.",
    ui: {
      brandName: "Daily IT News",
      heroTitle: "Global IT & Engineering Daily Digest",
      emailTitle: "Global IT & Tech Daily Briefing",
      emailSubjectPrefix: "[Daily IT]",
      emailSubjectSuffix: "Global IT News Digest",
      latestLink: "Latest Edition",
      copyLink: "Copy Permalink",
      copiedLink: "Copied",
      archiveLink: "Archive",
      archivePageTitle: "Digest Archive",
      archiveSubtitle: "Browse all previously published daily IT news editions by date.",
      backToLatest: "Back to latest",
      themeToggleLabel: "Toggle light or dark theme",
      searchPlaceholder: "Filter by keyword (e.g. AWS, Linux, AI)...",
      searchClear: "Clear search",
      noSearchMatches: "No articles match your current filter.",
      highlightsTitle: "Today's Highlights",
      allCategories: "All",
      savedFilter: "Saved",
      bookmarkAdd: "Save",
      bookmarkSaved: "Saved",
      rssFeedLabel: "RSS",
      itemsUnit: "items",
      sourcesLabel: "Sources",
      readOriginal: "Read source",
      openWebReport: "Open Full Web Report (HTML)",
      openArchive: "Browse Archive",
      aiModeLabel: "AI Curated",
      fallbackModeLabel: "Direct RSS Mode",
      fallbackNoticeTitle: "Notice",
      fallbackIntro:
        "Here are today's freshly collected headlines from global and Japanese engineering sources (AI summarization skipped; showing verified RSS feeds directly).",
      emptyIntro: "No new articles were detected within the configured lookback window.",
      footerSourceNote:
        "Every article URL, source attribution, and timestamp is verified directly from official RSS feeds.",
      footerEmailPermalink: "Permanent Web URL",
      originalTitleLabel: "Original",
      openLabel: "Open",
      latestBadge: "Latest",
      archiveBadge: "Archive",
      totalIssuesPrefix: "Total",
      totalIssuesSuffix: "editions",
    },
    categories: {
      ai: { name: "AI, Generative AI & LLMs", short: "AI / LLM" },
      cloud: { name: "Cloud, AWS & Managed Services", short: "Cloud / AWS" },
      infra: { name: "Infrastructure, Linux & Architecture", short: "Infra / Linux" },
      security: { name: "Cybersecurity & Advisories", short: "Security" },
      dev: { name: "Software Engineering & Open Source", short: "Dev / OSS" },
      bigtech: { name: "Big Tech & Industry Moves", short: "Big Tech" },
    },
  },

  ko: {
    code: "ko",
    htmlLang: "ko",
    intlLocale: "ko-KR",
    languageNameNative: "한국어",
    languageNameEn: "Korean",
    promptPersona: "당신은 시니어 IT 아키텍트 겸 테크 뉴스 편집장입니다.",
    promptStrictTranslationRule:
      "영어·일본어 등 외국어 기사 제목은 반드시 자연스러운 한국어로 완전히 번역하세요(AWS, S3, Linux, CVE, LLM, GitHub 등 고유명사만 원문 유지, 영어 문장 그대로 복사 금지).",
    promptSummaryRule:
      "각 기사의 핵심 내용을 2~3문장의 자연스러운 한국어로 요약하세요. 제공된 후보 목록에 없는 사실이나 수치를 절대 추측하거나 창작하지 마세요.",
    ui: {
      brandName: "Daily IT News",
      heroTitle: "글로벌 IT·테크 데일리 다이제스트",
      emailTitle: "글로벌 IT 업계 데일리 뉴스 요약",
      emailSubjectPrefix: "[Daily IT]",
      emailSubjectSuffix: "글로벌 IT 뉴스 요약",
      latestLink: "최신호 보기",
      copyLink: "링크 복사",
      copiedLink: "복사됨",
      archiveLink: "아카이브",
      archivePageTitle: "아카이브 목록",
      archiveSubtitle: "날짜별로 과거 발행된 데일리 IT 리포트를 다시 볼 수 있습니다.",
      backToLatest: "최신호로 돌아가기",
      themeToggleLabel: "테마 전환",
      searchPlaceholder: "키워드 필터 (예: AWS, Linux, AI)...",
      searchClear: "검색 지우기",
      noSearchMatches: "검색 조건과 일치하는 기사가 없습니다.",
      highlightsTitle: "오늘의 하이라이트",
      allCategories: "전체",
      savedFilter: "저장됨",
      bookmarkAdd: "나중에 읽기",
      bookmarkSaved: "저장됨",
      rssFeedLabel: "RSS",
      itemsUnit: "건",
      sourcesLabel: "수집 소스",
      readOriginal: "원문 보기",
      openWebReport: "브라우저에서 전체 리포트 열기 (HTML)",
      openArchive: "과거 아카이브 보기",
      aiModeLabel: "AI 요약",
      fallbackModeLabel: "RSS 원문 모드",
      fallbackNoticeTitle: "안내",
      fallbackIntro:
        "글로벌 주요 IT 미디어에서 자동 수집한 최신 소식을 전해드립니다. (AI 요약이 일시 생략되어 공식 RSS 원문을 그대로 표시합니다.)",
      emptyIntro: "지정된 시간 내에 새로운 기사가 감지되지 않았습니다.",
      footerSourceNote:
        "모든 기사 URL, 매체명, 발행 시각은 공식 RSS 소스에서 직접 검증되어 수집되었습니다.",
      footerEmailPermalink: "당일 리포트 고정 URL",
      originalTitleLabel: "원제",
      openLabel: "열기",
      latestBadge: "최신호",
      archiveBadge: "아카이브",
      totalIssuesPrefix: "총",
      totalIssuesSuffix: "호",
    },
    categories: {
      ai: { name: "AI · 생성형 AI · LLM", short: "AI / LLM" },
      cloud: { name: "클라우드 · AWS · 인프라 서비스", short: "Cloud / AWS" },
      infra: { name: "인프라 · Linux · 아키텍처", short: "Infra / Linux" },
      security: { name: "사이버 보안", short: "Security" },
      dev: { name: "소프트웨어 개발 · 오픈소스", short: "Dev / OSS" },
      bigtech: { name: "빅테크 · 업계 동향", short: "Big Tech" },
    },
  },
};

export function resolveLocale(rawLang) {
  const normalized = (rawLang || "ja").trim();
  if (LOCALES[normalized]) return LOCALES[normalized];
  const lower = normalized.toLowerCase();
  if (lower === "zh-cn" || lower === "zh_cn" || lower === "cn") return LOCALES.zh;
  if (lower === "zh-tw" || lower === "zh_tw" || lower === "zh-hant") return LOCALES["zh-TW"];
  if (lower.startsWith("en")) return LOCALES.en;
  if (lower.startsWith("ko")) return LOCALES.ko;
  if (lower.startsWith("ja") || lower === "jp") return LOCALES.ja;
  console.warn(`[i18n] Unsupported language "${rawLang}", falling back to "ja".`);
  return LOCALES.ja;
}

export function formatDateInfo(locale, timeZone = "Asia/Tokyo", date = new Date()) {
  const numParts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );

  const dateSlug = `${numParts.year}-${numParts.month}-${numParts.day}`;
  const dateLabel = new Intl.DateTimeFormat(locale.intlLocale, {
    timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);

  const tzShort = timeZone === "Asia/Tokyo" ? "JST" : timeZone;
  const generatedTime = `${numParts.year}/${numParts.month}/${numParts.day} ${numParts.hour}:${numParts.minute} ${tzShort}`;

  return { dateSlug, dateLabel, generatedTime, timeZone, tzShort };
}
