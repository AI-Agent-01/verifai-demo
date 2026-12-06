// ============================================================
// ORGANISATIONAL CONSTITUTION & LIQUID GLASS TENDER WORKSPACE
// ============================================================

(() => {
  "use strict";

  const DATA = window.CONSTITUTION_DATA;
  if (!DATA) {
    console.error("CONSTITUTION_DATA missing — ensure data.js loads before app.js");
    return;
  }

  const SOURCE_DOCS = DATA.sourceDocs;
  const TOPIC_MAP = DATA.topicMap;
  const AUTHORITY_LEVELS = DATA.authorityLevels;
  const SCOPED_TASKS = DATA.scopedTasks;
  const SOCRATIC_STEPS = DATA.socraticSteps;
  // The tender's content (sections, options, sources, prices) comes from tender.js.
  const TENDER = window.VerifTender;
  if (!TENDER) {
    console.error("VerifTender missing — ensure tender.js loads before app.js");
    return;
  }
  Object.assign(SOURCE_DOCS, TENDER.sources);
  const L2_OPTIONS = TENDER.l2Options;
  SCOPED_TASKS.forEach((task) => { if (TENDER.titles[task.id]) task.title = TENDER.titles[task.id]; });
  // Sections 1 to 3 may also read the published project information.
  ["overview", "marine", "structural"].forEach((id) => {
    const topic = TOPIC_MAP[id];
    if (topic && !topic.docIds.includes("public-src")) topic.docIds.push("public-src");
  });
  const HIERARCHY = DATA.constitutionHierarchy || [];
  const ANALYTICS_BASE = DATA.analyticsBaseline;
  const AMENDMENT = DATA.proposedAmendment;
  const WORKSPACE_TASKS = DATA.workspaceTasks || [];

  // ============================================================
  // DEMO RUNTIME: ?speed= (1 by default, 0 = instant for tests) and ?clock=HH:MM
  // ============================================================
  const URL_PARAMS = new URLSearchParams(window.location.search);
  const SPEED = (() => {
    const v = parseFloat(URL_PARAMS.get("speed"));
    return Number.isFinite(v) && v >= 0 ? v : 1;
  })();
  // Paced motion is on by default and off when the OS asks for reduced motion. An explicit ?speed=
  // always wins, so a stage laptop with Windows animations turned off still shows the paced demo.
  const SPEED_EXPLICIT = URL_PARAMS.has("speed");
  const PREFERS_REDUCED_MOTION = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const MOTION = SPEED > 0 && (SPEED_EXPLICIT || !PREFERS_REDUCED_MOTION);

  // The challenger's replies come from the local model when the server offers one, and from the
  // built-in checks otherwise. ?ai=rules always uses the checks, and so do tests (?speed=0).
  const AI = window.VerifAI && window.VerifAI.ai;
  if (!AI) {
    console.error("VerifAI.ai missing — ensure ai.js loads before app.js");
    return;
  }
  const AI_MODE = URL_PARAMS.get("ai") || (SPEED === 0 ? "rules" : "auto");
  AI.configure({ mode: AI_MODE });
  AI.init();
  const AI_SOURCE_LABEL = { live: "Claude Haiku · live", rules: "Offline checks" };
  const APPROACH_MAX = 400;
  const ANSWER_MAX = 280;

  // Every pause in the Workspace flow, in ms at ?speed=1. The CSS staggers read the same table.
  const PACE = {
    word: 28,              // each word of a reply as it streams in
    thinkQuestion: 1100,   // before each of the two questions
    thinkPlan: 1500,       // before the work plan
    thinkReply: 900,       // before a short reply or a refusal
    thinkChallenge: 1300,  // before the thinking partner's question
    planRow: 260,          // the work plan builds row by row…
    planHold: 1600,        // …then holds on screen before the draft opens
    stepConstitution: 1400,
    stepSection1: 2200,
    stepOptions: 1600,
    stepChallenge: 2000,
    stepFinance: 1600,
    stepCitations: 2200,
    resultHold: 450,       // the last step's result line stays in view before the HAL 2 gate takes the chat
    option: 110,           // answer options and staging cards stagger in
    writePart: 260,        // each sentence of a drafted section writes in after the one before
    stampHold: 1300        // after an approval, the stamped avatar holds before the review moves on
  };
  (function applyMotionToCss() {
    const root = document.documentElement;
    root.classList.toggle("force-motion", SPEED_EXPLICIT && SPEED > 0);
    root.style.setProperty("--speed", String(SPEED));
    root.style.setProperty("--t-plan-row", `${PACE.planRow}ms`);
    root.style.setProperty("--t-option", `${PACE.option}ms`);
    root.style.setProperty("--t-part", `${PACE.writePart}ms`);
  })();

  // When the demo clock started: page load, and again on every Restart.
  let clockStartedAt = Date.now();
  // ?clock=09:40 starts the demo's timestamps at 09:40 today, so a night-time recording reads like a workday.
  const CLOCK_BASE = (() => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(URL_PARAMS.get("clock") || "");
    if (!m) return null;
    const d = new Date();
    d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return d.getTime();
  })();

  // The demo clock also runs 8× real time, so a review that takes a minute on stage stamps as several
  // minutes after the draft, not the same minute. Without ?clock= the stamps are real time.
  const CLOCK_RATE = 8;
  function demoNow() {
    return new Date(CLOCK_BASE === null ? Date.now() : CLOCK_BASE + (Date.now() - clockStartedAt) * CLOCK_RATE);
  }

  function formatClock(date) {
    return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  }

  function formatStamp(date) {
    return `Today, ${formatClock(date)} AWST`;
  }

  // The people in the demo: Jordan does the work, A. Chen signs it off, Finance owns the budget.
  const PEOPLE = {
    ai: { name: "VerifAI", initials: "AI", role: "AI drafting agent" },
    engineer: { name: "Jordan Lee", initials: "JL", role: "Project Engineer" },
    manager: { name: "A. Chen, CPEng", initials: "AC", role: "Engineering Director" },
    finance: { name: "R. Singh, CPA", initials: "RS", role: "Commercial Finance" }
  };

  function findClause(docId, clauseId) {
    const doc = SOURCE_DOCS[docId];
    if (!doc || !clauseId) return null;
    return (doc.clauses || []).find((c) => c.id === clauseId) || null;
  }

  // "her-5-2" -> "§5.2": the reference a citation claims, even when the source has no such clause.
  function claimedRef(clauseId) {
    const m = /-(\d+)-(\d+)$/.exec(clauseId || "");
    return m ? `§${m[1]}.${m[2]}` : (clauseId || "");
  }

  function citeLabelFor(docId, clauseId) {
    const clause = findClause(docId, clauseId);
    if (clause) return clause.citeLabel;
    const doc = SOURCE_DOCS[docId];
    return `${doc ? doc.shortLabel : docId} ${claimedRef(clauseId)}`.trim();
  }

  function missingClauseNote(doc, clauseId) {
    const refs = (doc.clauses || []).map((c) => c.ref).join(", ");
    return `${doc.code} has no ${claimedRef(clauseId)}. Its sections are ${refs}.`;
  }

  // ============================================================
  // DOM REFERENCES
  // ============================================================
  const workspaceView = document.getElementById("workspaceView");
  const constitutionView = document.getElementById("constitutionView");
  const documentView = document.getElementById("documentView");
  const ledgerView = document.getElementById("ledgerView");
  const harnessSwitcher = document.getElementById("harnessSwitcher");
  const tabWorkspaceBtn = document.getElementById("tabWorkspaceBtn");
  const tabConstitutionBtn = document.getElementById("tabConstitutionBtn");
  const tabDocumentBtn = document.getElementById("tabDocumentBtn");
  const tabLedgerBtn = document.getElementById("tabLedgerBtn");
  const launchTenderBtn = document.getElementById("launchTenderBtn");
  const resetSocraticBtn = document.getElementById("resetSocraticBtn");
  const openLedgerFromHeroBtn = document.getElementById("openLedgerFromHeroBtn");
  const backToConstFromLedgerBtn = document.getElementById("backToConstFromLedgerBtn");
  const openDocFromLedgerBtn = document.getElementById("openDocFromLedgerBtn");

  // Primary Human Agency Workspace elements (Chat + Shimmering Tender Canvas)
  const haWorkspaceShell = document.getElementById("haWorkspaceShell");
  const haResetSessionBtn = document.getElementById("haResetSessionBtn");
  const haChatThread = document.getElementById("haChatThread");
  const haQuickReplies = document.getElementById("haQuickReplies");
  const haChatInput = document.getElementById("haChatInput");
  const haSendBtn = document.getElementById("haSendBtn");
  const haDocCanvas = document.getElementById("haDocCanvas");
  const haDocCanvasScroll = document.getElementById("haDocCanvasScroll");
  const haDocStateBadge = document.getElementById("haDocStateBadge");
  const haDocProgressLabel = document.getElementById("haDocProgressLabel");
  const haCanvasVerifyBtn = document.getElementById("haCanvasVerifyBtn");
  const haCanvasOpenFullBtn = document.getElementById("haCanvasOpenFullBtn");
  const viewerSwitch = document.getElementById("viewerSwitch");
  const provCard = document.getElementById("provCard");
  const haFooterConstPath = document.getElementById("haFooterConstPath");

  // Constitution View elements
  const constVersionBadge = document.getElementById("constVersionBadge");
  const hierarchyEffectiveBadge = document.getElementById("hierarchyEffectiveBadge");
  const hierarchyChain = document.getElementById("hierarchyChain");
  const hierarchyRulesBox = document.getElementById("hierarchyRulesBox");
  const scopeMatrixBadge = document.getElementById("scopeMatrixBadge");
  const socraticStatusBadge = document.getElementById("socraticStatusBadge");
  const socraticSkillMap = document.getElementById("socraticSkillMap");
  const socraticThread = document.getElementById("socraticThread");
  const socraticQuickReplies = document.getElementById("socraticQuickReplies");
  const socraticInput = document.getElementById("socraticInput");
  const socraticSendBtn = document.getElementById("socraticSendBtn");
  const authorityMatrixList = document.getElementById("authorityMatrixList");
  const scopeMatrix = document.getElementById("scopeMatrix");

  // Ledger & Adaptation View elements
  const ledgerVersionBadge = document.getElementById("ledgerVersionBadge");
  const ledgerCountBadge = document.getElementById("ledgerCountBadge");
  const ledgerTableBody = document.getElementById("ledgerTableBody");
  const analyticsBody = document.getElementById("analyticsBody");
  const amendmentStatusBadge = document.getElementById("amendmentStatusBadge");
  const amendmentBody = document.getElementById("amendmentBody");

  // Document View & Toolbar elements
  const toolbar = document.getElementById("liquidToolbar");
  const expandToolsBtn = document.getElementById("expandToolsBtn");
  const styleBadge = document.getElementById("styleBadge");
  const blockSelectBtn = document.getElementById("blockSelectBtn");
  const blockSelectLabel = document.getElementById("blockSelectLabel");
  const blockDropdown = document.getElementById("blockDropdown");
  const fontSelectBtn = document.getElementById("fontSelectBtn");
  const fontSelectLabel = document.getElementById("fontSelectLabel");
  const fontDropdown = document.getElementById("fontDropdown");
  const colorPopoverBtn = document.getElementById("colorPopoverBtn");
  const colorPopover = document.getElementById("colorPopover");
  const linkPopoverBtn = document.getElementById("linkPopoverBtn");
  const linkPopover = document.getElementById("linkPopover");
  const linkUrlInput = document.getElementById("linkUrlInput");
  const applyLinkBtn = document.getElementById("applyLinkBtn");
  const wordCountBtn = document.getElementById("wordCountBtn");
  const wordCountLabel = document.getElementById("wordCountLabel");
  const statsPopover = document.getElementById("statsPopover");
  const focusModeBtn = document.getElementById("focusModeBtn");
  const insertChecklistBtn = document.getElementById("insertChecklistBtn");
  const insertCalloutBtn = document.getElementById("insertCalloutBtn");
  const insertDividerBtn = document.getElementById("insertDividerBtn");
  const exportDocBtn = document.getElementById("exportDocBtn");

  const docPage = document.getElementById("docPage");
  const docTitle = document.getElementById("docTitle");
  const docContent = document.getElementById("docContent");
  const saveStatus = document.getElementById("saveStatus");
  const recordMetaBadge = document.getElementById("recordMetaBadge");
  const selectionPill = document.getElementById("selectionPill");
  const selHighlightBtn = document.getElementById("selHighlightBtn");
  const selLinkBtn = document.getElementById("selLinkBtn");
  const selRefineBtn = document.getElementById("selRefineBtn");
  const selRefineLabel = document.getElementById("selRefineLabel");
  const slashMenu = document.getElementById("slashMenu");
  const hoverOverlayCard = document.getElementById("hoverOverlayCard");
  const toastEl = document.getElementById("liquidToast");

  // Workflow & Split View Inspector elements
  const workflowBar = document.getElementById("workflowBar");
  const aiVerifyStatusBtn = document.getElementById("aiVerifyStatusBtn");
  const aiVerifyStatusText = document.getElementById("aiVerifyStatusText");
  const toggleAiMarksBtn = document.getElementById("toggleAiMarksBtn");
  const openSourcesBtn = document.getElementById("openSourcesBtn");
  const sourcePane = document.getElementById("sourcePane");
  const paneModeSwitch = document.getElementById("paneModeSwitch");
  const paneVerifyCount = document.getElementById("paneVerifyCount");
  const paneHoverBanner = document.getElementById("paneHoverBanner");
  const sourceTabs = document.getElementById("sourceTabs");
  const sourcePaneBody = document.getElementById("sourcePaneBody");
  const closeSourcePaneBtn = document.getElementById("closeSourcePaneBtn");

  // Floating Gemini elements
  const geminiAnchor = document.getElementById("geminiAnchor");
  const geminiPill = document.getElementById("geminiPill");
  const geminiCard = document.getElementById("geminiCard");
  const closeBtn = document.getElementById("closeBtn");
  const headerSparkle = document.getElementById("headerSparkle");
  const geminiSourceBadge = document.getElementById("geminiSourceBadge");
  const contextBadge = document.getElementById("contextBadge");
  const contextBadgeText = document.getElementById("contextBadgeText");
  const clearContextBtn = document.getElementById("clearContextBtn");
  const geminiConstBar = document.getElementById("geminiConstBar");
  const geminiConstText = document.getElementById("geminiConstText");
  const geminiConstBars = document.getElementById("geminiConstBars");
  const responseWrapper = document.getElementById("responseWrapper");
  const responseContent = document.getElementById("responseContent");
  const chipsContainer = document.getElementById("chipsContainer");
  const promptInput = document.getElementById("promptInput");
  const sendBtn = document.getElementById("sendBtn");

  // ============================================================
  // APPLICATION STATE
  // ============================================================
  let currentAppView = "workspace";

  // Primary Human Agency Workspace Session state
  let haStage = "intent"; // "intent" | "socratic-1" | "socratic-2" | "orchestrating" | "hal2-gate" | "hal3-gate" | "finishing" | "complete"
  let haDocRevealed = false;
  let haDocSections = { sec1: "pending", sec2: "pending", sec3: "pending", sec4: "pending" };
  let haSelectedMarineOpt = "Option A · Barge-Mounted Balanced Cantilever";
  let haHumanStrategyText = "";
  let haChatItems = [];
  let haTimers = [];
  let haRunId = 0; // bumped by Restart: a stale run's pending sleep never resolves
  let haBusy = false;
  let haThinking = null; // { lines, index } while VerifAI thinks: a status row at the end of the chat
  let haChatPin = null; // a chat item whose top stays in view, instead of scrolling to the bottom

  // Socratic Intent Discovery state
  let socraticStepIdx = 0;
  let socraticCompleted = false;
  let socraticSkills = { scope: 1, standards: 1, risk: 1, commercial: 0 };
  let socraticMessages = [];

  // Document & Editor state
  let savedSelectionRange = null;
  let geminiSelectionRange = null;
  let selectedTextContext = "";
  let slashOpen = false;
  let slashSelectedIndex = 0;
  let slashTriggerNode = null;
  let slashTriggerOffset = 0;
  let saveTimer = null;
  let toastTimer = null;
  let currentBlockFormat = "p";
  let currentFontFamily = "sans";

  // Constitutional, Escalation, Ledger & Adaptation state
  let activeConstLevel = 1;
  let activeSectionTopic = "overview";
  let activeHierarchyTierId = "org";
  let constitutionVersion = "v2.4";
  let amendmentState = "pending"; // "pending" | "approved" | "rejected"
  const taskLevels = {};
  SCOPED_TASKS.forEach((t) => { taskLevels[t.id] = t.level; });
  const liveTelemetry = { escalations: 0, violations: 0, corrections: 0 };
  const liveLedgerEvents = [];
  let geminiExpanded = false;
  let geminiBusy = false;
  let lastAiText = "";
  let lastAiPrompt = "";
  let aiSegmentCounter = 10;

  // Split View & Accountability Workflow state
  let workflowStage = "verify";

  let auditRecord = null;
  let activePaneMode = "sources"; // "verify" | "sources" | "signoff"
  let activeVerifySegId = null;
  let activeSourceDocId = "as-5100-bridge";
  let activeSourceClauseId = null;
  let activeExcelCell = { row: 8, col: "D" };
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;
  let hoverTriggerEl = null;

  const BLOCK_LABELS = {
    p: "Paragraph",
    h1: "Heading 1",
    h2: "Heading 2",
    h3: "Heading 3",
    blockquote: "Quote"
  };

  const FONT_LABELS = {
    sans: "Sans",
    serif: "Serif",
    mono: "Mono"
  };

  // ============================================================
  // UTILITIES
  // ============================================================
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function renderAgencyBarsHtml(level, mini = false) {
    let html = `<span class="agency-bars${mini ? " mini" : ""}" aria-label="Level ${level} of 4 human ownership">`;
    for (let i = 1; i <= 4; i++) {
      html += `<span class="agency-bar-seg${i <= level ? " on" : ""}"></span>`;
    }
    html += `</span>`;
    return html;
  }

  function formatAwstNow() {
    return formatStamp(demoNow());
  }

  // ============================================================
  // VIEW SWITCHING (WORKSPACE <-> CONSTITUTION <-> TENDER DOC <-> LEDGER)
  // ============================================================
  function switchAppView(view, focusSectionId = null) {
    if (view !== "workspace" && view !== "constitution" && view !== "document" && view !== "ledger") return;
    currentAppView = view;
    document.body.dataset.view = view;

    const isWork = view === "workspace";
    const isConst = view === "constitution";
    const isDoc = view === "document";
    const isLedger = view === "ledger";

    if (workspaceView) workspaceView.classList.toggle("hidden", !isWork);
    constitutionView.classList.toggle("hidden", !isConst);
    documentView.classList.toggle("hidden", !isDoc);
    ledgerView.classList.toggle("hidden", !isLedger);

    if (tabWorkspaceBtn) {
      tabWorkspaceBtn.classList.toggle("active", isWork);
      tabWorkspaceBtn.setAttribute("aria-selected", String(isWork));
    }
    tabConstitutionBtn.classList.toggle("active", isConst);
    tabConstitutionBtn.setAttribute("aria-selected", String(isConst));
    tabDocumentBtn.classList.toggle("active", isDoc);
    tabDocumentBtn.setAttribute("aria-selected", String(isDoc));
    tabLedgerBtn.classList.toggle("active", isLedger);
    tabLedgerBtn.setAttribute("aria-selected", String(isLedger));

    if (!isDoc) {
      closeAllPopovers();
      hideSelectionPill();
      closeSlashMenu();
      hideHoverCardImmediate();
      if (geminiExpanded) setGeminiExpanded(false);
    }

    if (isDoc) {
      syncTenderDocFromSession();
      updateWordCount();
      refreshWorkflowUI();
      syncGeminiConstitutionUI();
      if (focusSectionId) {
        requestAnimationFrame(() => focusTenderSection(focusSectionId));
      }
    } else if (isLedger) {
      renderLedgerView();
    } else if (isConst) {
      renderHierarchyLayer();
      renderScopeMatrix();
    } else if (isWork) {
      renderHaWorkspace();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const CHECK_SVG = '<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="2.5 6.3 4.9 8.7 9.5 3.5"/></svg>';
  const CHEVRON_LEFT_SVG = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7.5 2.5 4 6 7.5 9.5"/></svg>';
  const CHEVRON_RIGHT_SVG = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4.5 2.5 8 6 4.5 9.5"/></svg>';

  // ============================================================
  // PRIMARY VIEW: FOCUSED CHAT -> SHIMMERING TENDER DOCUMENT CANVAS
  // Multiple-choice is EXCLUSIVELY for Socratic Intent Discovery;
  // Constitutional HAL 2 / HAL 3 / HAL 4 gates are strictly enforced.
  // ============================================================
  const HA_MCQ_BANK = {
    socratic1: {
      id: "mcq-s1",
      kicker: "Question 1 of 2",
      question: "What is the primary delivery risk Main Roads WA will scrutinise most closely on Swan River Crossings (Walyalup Bridge)?",
      sub: "Your answer tells VerifAI what to emphasise in the draft.",
      options: [
        { key: "A", label: "Keeping a river channel open while cutting the piers in the river from 24 to two" },
        { key: "B", label: "Building Australia's first extradosed bridge on driven steel piles in a scouring riverbed" },
        { key: "C", label: `Defending the ${TENDER.price.d8} tender price and its ${TENDER.price.d7} P80 risk reserve` }
      ]
    },
    socratic2: {
      id: "mcq-s2",
      kicker: "Question 2 of 2",
      question: "Which secondary tender deliverable needs the deepest supporting evidence alongside your core engineering submission?",
      sub: "This shapes the draft's focus. It doesn't change who decides what: your company's constitution sets that.",
      options: [
        { key: "A", label: "Whadjuk Noongar advice and the heritage kept from the old bridge (MRWA-SRC-HER-007)" },
        { key: "B", label: "Wider walking and cycling paths, and the closure of the old bridge during the switch-over" },
        { key: "C", label: "Every statement traced to a source, and the price to Finance's locked workbook (MRWA-SRC-BUD-2026.xlsx)" }
      ]
    }
  };

  // A pause that belongs to the current run. Restart bumps haRunId and clears the timers,
  // so a stale run never resumes: its pending sleep simply never resolves.
  function sleep(ms) {
    const run = haRunId;
    return new Promise((resolve) => {
      const id = setTimeout(() => {
        haTimers = haTimers.filter((t) => t !== id);
        if (run === haRunId) resolve();
      }, Math.round(ms * SPEED));
      haTimers.push(id);
    });
  }

  function cancelHaRun() {
    haRunId += 1;
    haTimers.forEach((id) => clearTimeout(id));
    haTimers = [];
  }

  // Start one async stretch of the Workspace flow. A throw can't leave the chat stuck busy.
  function runHaFlow(flow) {
    const run = haRunId;
    flow().catch((err) => {
      console.error(err);
      if (run !== haRunId) return;
      haBusy = false;
      renderHaWorkspace();
    });
  }

  // One agent step: a spinner row, a pause, then a tick (and an optional result line).
  async function runAgentStep(stream, step, ms, onDone) {
    const row = { label: step.label, cmd: step.cmd, done: false };
    stream.steps.push(row);
    renderHaWorkspace();
    await sleep(ms);
    row.done = true;
    if (step.result) row.result = step.result;
    if (onDone) onDone(row);
    renderHaWorkspace();
  }

  // VerifAI "thinks": a status row with the pulsing mark, cycling through a few short lines.
  // It ends without a render, so the caller's next render swaps it for the reply in one frame.
  async function think(lines, ms) {
    if (SPEED === 0) return;
    haThinking = { lines, index: 0 };
    for (let i = 0; i < lines.length; i++) {
      haThinking.index = i;
      renderHaChat();
      await sleep(ms / lines.length);
    }
    haThinking = null;
  }

  function thinkingHtml(t) {
    return `
      <div class="ha-think" data-ha-thinking="1" role="status">
        <span class="ha-think-mark" aria-hidden="true"><img src="./assets/verifai-mark.jpg" alt="" /></span>
        <span class="ha-think-line" data-key="line-${t.index}">${escapeHtml(t.lines[t.index])}</span>
      </div>
    `;
  }

  // Stream one field of a chat item in, word by word. Without motion it appears at once.
  async function streamItem(item, field = "text") {
    if (!MOTION) return;
    const total = String(item[field] || "").split(" ").length;
    for (let n = 0; n <= total; n++) {
      item.reveal = n;
      renderHaChat();
      await sleep(PACE.word);
    }
    delete item.reveal;
    renderHaChat();
  }

  function revealHtml(text, reveal) {
    if (reveal == null) return escapeHtml(text);
    const shown = String(text).split(" ").slice(0, reveal).join(" ");
    return `${escapeHtml(shown)}<span class="ha-caret" aria-hidden="true"></span>`;
  }

  // The canvas follows the work: bring a section (or one element in it) into view.
  // "nearest" moves only as far as needed; "center" centres the target.
  function scrollCanvasTo(target, align = "nearest") {
    if (!haDocCanvasScroll || !haDocRevealed) return;
    const el = typeof target === "string"
      ? haDocCanvasScroll.querySelector(`[data-ha-doc-sec="${target}"]`)
      : target;
    if (!el) return;
    const box = haDocCanvasScroll.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const pad = 14;
    let delta;
    if (align === "center") delta = (r.top - box.top) - (box.height - r.height) / 2;
    else if (r.top < box.top + pad || r.height > box.height - 2 * pad) delta = r.top - box.top - pad;
    else if (r.bottom > box.bottom - pad) delta = r.bottom - box.bottom + pad;
    else return;
    haDocCanvasScroll.scrollTo({ top: Math.max(0, haDocCanvasScroll.scrollTop + delta), behavior: MOTION ? "smooth" : "auto" });
  }

  // ============================================================
  // ONE TENDER, ONE SOURCE OF TRUTH
  // The Workspace canvas and the Tender Doc both render from `session`.
  // ============================================================
  const PASSAGE_KEYS = ["overview", "marine", "structural", "budget"];
  const PASSAGE_META = {
    overview: { secKey: "sec1", sectionId: "sec-overview", segId: "ai-seg-1", hal: 1, prompt: "Draft the corridor, active transport and Whadjuk Noongar heritage summary from MRWA-SRC-HER-007", title: TENDER.titles.overview, role: "AI drafts, you approve", roleThird: "AI drafts, Jordan approves" },
    marine: { secKey: "sec2", sectionId: "sec-marine", segId: "ai-seg-2", hal: 2, prompt: "Describe the marine staging option Jordan Lee chose", title: TENDER.titles.marine, role: "AI gives options, you choose", roleThird: "AI gives options, Jordan chooses" },
    structural: { secKey: "sec3", sectionId: "sec-structural", segId: "ai-seg-3", hal: 3, prompt: "Check Jordan Lee's structural approach against AS 5100 and the geotechnical report", title: TENDER.titles.structural, role: "You write, AI challenges", roleThird: "Jordan writes, AI challenges" },
    budget: { secKey: "sec4", sectionId: "sec-budget", segId: "ai-seg-4", hal: 4, prompt: "Bind Finance's figures to the workbook and check the sums (AI editing locked)", title: TENDER.titles.budget, role: "Finance writes, AI checks the sums", roleThird: "Finance writes, AI checks the sums" }
  };
  const LOCK_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  function createSession() {
    const passages = {};
    PASSAGE_KEYS.forEach((key) => {
      passages[key] = { key, draftedAt: null, approval: null, corrections: [], edits: {}, approvalCleared: false };
    });
    return { marineOptId: null, humanApproach: "", challenge: null, passages, citationsCheckedAt: null, sentAt: null, managerApproval: null };
  }

  let session = createSession();
  let currentViewer = "engineer";
  let assistState = { key: null, partId: null, status: "idle", result: null, forText: "", token: 0 };
  let stampAnimateKey = null; // the passage whose approval stamp should animate on its next render

  // A passage is a list of parts, and each part has one author: "ai", or a key of PEOPLE.
  // Section 1 carries one planted claim whose citation does not exist in its source.
  // An edit made in review replaces the sentence's words and its author: Jordan Lee for typing,
  // the AI for a rewrite Jordan accepted. Everything downstream reads the edited part.
  function getPassageBlocks(key) {
    const blocks = TENDER.sections(session)[key] || [];
    const edits = (session.passages[key] && session.passages[key].edits) || {};
    if (!Object.keys(edits).length) return blocks;
    return blocks.map((block) => (block.type !== "p" ? block : {
      ...block,
      parts: block.parts.map((part) => (edits[part.id]
        ? { ...part, text: edits[part.id].text, html: undefined, author: edits[part.id].by, edited: true }
        : part))
    }));
  }

  const NO_EDIT_PARTS = new Set(["st-answer", "st-open"]);

  // Jordan can type over a sentence while reviewing an unsent tender. Finance's section, tables,
  // the figure, flagged and removed claims, and the challenger record stay locked.
  function canEditPart(key, part, flagged, isRemoved) {
    const passage = session.passages[key];
    return currentViewer === "engineer" && !session.sentAt && haStage === "complete" && Boolean(passage.draftedAt) &&
      PASSAGE_META[key].hal !== 4 && part.author !== "pending" && !part.html && !part.block &&
      !flagged && !isRemoved && !NO_EDIT_PARTS.has(part.id);
  }

  function cellOrder(a, b) {
    const x = a.split(":").map(Number);
    const y = b.split(":").map(Number);
    return x[0] - y[0] || x[1] - y[1];
  }

  // The flat list that checks, counts and provenance read: every sentence, then one entry per
  // table caption, cited table cell and figure, in reading order.
  function getPassageParts(key) {
    const parts = [];
    getPassageBlocks(key).forEach((block) => {
      if (block.type === "p") {
        block.parts.forEach((part) => parts.push(part));
        return;
      }
      parts.push({ id: block.id, author: block.author, text: block.caption, cites: block.cites || [], block: block.type });
      const cells = block.cellCites || {};
      Object.keys(cells).sort(cellOrder).forEach((pos) => {
        const row = block.rows[Number(pos.split(":")[0])] || [];
        parts.push({ id: `${block.id}:${pos}`, author: block.author, text: row.join(" · "), cites: [cells[pos]], block: "cell" });
      });
    });
    return parts;
  }

  function passageCites(key) {
    return getPassageParts(key).flatMap((p) => p.cites || []);
  }

  function passageSources(key) {
    const labels = [];
    passageCites(key).forEach((c) => {
      const doc = SOURCE_DOCS[c.docId];
      const label = doc ? doc.shortLabel : c.docId;
      if (!labels.includes(label)) labels.push(label);
    });
    return labels;
  }

  function citeResolves(cite) {
    return Boolean(findClause(cite.docId, cite.clauseId));
  }

  function removedPartIds(key) {
    return new Set(session.passages[key].corrections.filter((c) => c.kind === "removed").map((c) => c.partId));
  }

  // Citations that point at a clause the source doesn't have. Resolved once the claim is removed.
  function reviewFlags(key) {
    const removed = removedPartIds(key);
    const flags = [];
    getPassageParts(key).forEach((part) => {
      (part.cites || []).forEach((cite) => {
        if (!citeResolves(cite)) flags.push({ part, cite, resolved: removed.has(part.id) });
      });
    });
    return flags;
  }

  // The challenger's question went unanswered: Section 3 can't be approved until Jordan accepts that by name.
  function openItemPending(key) {
    const ch = session.challenge;
    return key === "structural" && Boolean(ch && ch.openItem && !ch.acceptedAt);
  }

  function canApprove(key) {
    const passage = session.passages[key];
    return Boolean(passage.draftedAt) && !passage.approval && reviewFlags(key).every((f) => f.resolved) && !openItemPending(key);
  }

  function aiSourceHtml(source) {
    if (!AI_SOURCE_LABEL[source]) return "";
    return `<span class="ai-source ${source}" data-ai-source="${source}" title="${source === "live" ? "This reply came from the model, checked against a fixed format" : "This reply came from VerifAI's built-in checks, with no model call"}">${AI_SOURCE_LABEL[source]}</span>`;
  }

  function avatarHtml(who) {
    const person = PEOPLE[who];
    if (who === "ai") {
      return '<span class="who-avatar who-ai" aria-hidden="true"><img class="who-mark" src="./assets/verifai-mark.jpg" alt="" /></span>';
    }
    return faceAvatarHtml(person.initials);
  }

  // Illustrated portraits for the three mock people. The initials stay in the markup for
  // anything that reads text, but aren't shown.
  const FACES = {
    JL: { bg: "#ccfbf1", top: "#0f766e", skin: "#e8b48c", hair: "#4a2f1d",
      hairPath: "M11 17c-.6-6.500 3.600-11 9-11s9.600 4.500 9 11c-1.500-3.200-4.300-5-9-5s-7.500 1.800-9 5z" },
    AC: { bg: "#e0e7ff", top: "#4338ca", skin: "#f1c9a5", hair: "#1f2937",
      hairPath: "M10.500 26V16c0-6 4.200-10 9.500-10s9.500 4 9.500 10v10h-3.200v-9.500c-3.300-.2-6.800-1.700-9-4.300-.9 2-2.300 3.500-3.600 4.300V26z" },
    RS: { bg: "#ffe4e6", top: "#be123c", skin: "#c68e63", hair: "#111827",
      hairPath: "M11.200 16c.5-6 4.300-9.600 8.800-9.600 5 0 8.600 3.600 8.800 9.600-3.200-.8-6.400-2.600-8.800-5.300-2.200 2.700-5.400 4.500-8.800 5.300z",
      extra: '<g fill="none" stroke="#111827" stroke-width="1"><circle cx="16.800" cy="18" r="2.600"/><circle cx="23.200" cy="18" r="2.600"/><path d="M19.400 18h1.200"/></g>' }
  };
  function faceAvatarHtml(initials) {
    const f = FACES[initials];
    const cls = `who-avatar who-${initials.toLowerCase()}`;
    if (!f) return `<span class="${cls}" aria-hidden="true">${escapeHtml(initials)}</span>`;
    return `<span class="${cls} has-face" aria-hidden="true"><svg class="who-face" viewBox="0 0 40 40" focusable="false"><rect width="40" height="40" fill="${f.bg}"/><path d="M5 40c0-7.500 6.500-11.500 15-11.500S35 32.500 35 40z" fill="${f.top}"/><rect x="17" y="23" width="6" height="8" rx="2.500" fill="${f.skin}"/><circle cx="20" cy="17.500" r="8" fill="${f.skin}"/><path d="${f.hairPath}" fill="${f.hair}"/>${f.extra || ""}</svg><span class="who-initials">${escapeHtml(initials)}</span></span>`;
  }
  // The few avatars written straight into the page get the same portraits.
  document.querySelectorAll(".who-avatar:not(.has-face):not(.who-ai)").forEach((el) => {
    const initials = el.textContent.trim();
    if (!FACES[initials]) return;
    const hidden = el.getAttribute("aria-hidden");
    el.outerHTML = hidden ? faceAvatarHtml(initials) : faceAvatarHtml(initials).replace(' aria-hidden="true"', "");
  });

  function stampHtml(key) {
    const approval = session.passages[key].approval;
    if (!approval) return "";
    return `<span class="sec-stamp" data-stamp="${approval.by}">${avatarHtml(approval.by)}<span class="sec-stamp-check">${CHECK_SVG}</span></span>`;
  }

  // Who wrote a passage, in order of appearance, leaving out removed parts.
  function passageAuthors(key) {
    const removed = removedPartIds(key);
    const authors = [];
    getPassageParts(key).forEach((part) => {
      if (part.author === "pending" || removed.has(part.id)) return;
      if (!authors.includes(part.author)) authors.push(part.author);
    });
    return authors;
  }

  // The avatar stack in a passage's margin: author(s) -> approver. Hover or focus it for the details.
  function provenanceHtml(key) {
    const passage = session.passages[key];
    if (!passage.draftedAt) return "";
    const cls = ["sec-prov", passage.approval ? "approved" : "", stampAnimateKey === key ? "stamp-in" : ""].filter(Boolean).join(" ");
    const authors = passageAuthors(key).map(avatarHtml).join("");
    const approver = passage.approval ? `<span class="prov-arrow" aria-hidden="true">${CHEVRON_RIGHT_SVG}</span>${stampHtml(key)}` : "";
    const label = `Section ${PASSAGE_KEYS.indexOf(key) + 1}: who wrote it and who approved it`;
    return `<span class="${cls}" contenteditable="false" tabindex="0" role="button" aria-label="${label}" data-prov-key="${key}"><span class="sec-authors">${authors}</span>${approver}</span>`;
  }

  // Every citation in the tender, checked against its source document.
  function citationCheck() {
    const all = PASSAGE_KEYS.flatMap((key) => passageCites(key));
    const missing = all.filter((c) => !citeResolves(c));
    return { total: all.length, ok: all.length - missing.length, missing };
  }

  function citationResultText(check) {
    if (!check.missing.length) return `All ${check.total} citations match their source`;
    const needs = check.missing.length === 1 ? "1 needs you" : `${check.missing.length} need you`;
    const first = check.missing[0];
    return `${check.ok} of ${check.total} citations match their source · ${needs} (${citeLabelFor(first.docId, first.clauseId)} not found)`;
  }

  // Reference numbers, in reading order. A passage's citations get their numbers once it is drafted,
  // and the sections are drafted in order, so nothing renumbers while the tender writes itself.
  function citeKey(cite) {
    return `${cite.docId}#${cite.clauseId}`;
  }

  function referenceList() {
    const refs = [];
    const byKey = new Map();
    PASSAGE_KEYS.forEach((key) => {
      const passage = session.passages[key];
      if (!passage.draftedAt) return;
      const removed = removedPartIds(key);
      getPassageParts(key).forEach((part) => {
        (part.cites || []).forEach((cite) => {
          let ref = byKey.get(citeKey(cite));
          if (!ref) {
            const doc = SOURCE_DOCS[cite.docId];
            const clause = findClause(cite.docId, cite.clauseId);
            ref = {
              n: refs.length + 1, docId: cite.docId, clauseId: cite.clauseId,
              label: citeLabelFor(cite.docId, cite.clauseId), kind: doc ? doc.kind : "internal",
              title: clause ? clause.title : "", url: clause && clause.url ? clause.url : "",
              resolves: Boolean(clause), uses: 0, removedUses: 0, removal: null
            };
            byKey.set(citeKey(cite), ref);
            refs.push(ref);
          }
          ref.uses++;
          if (removed.has(part.id)) {
            ref.removedUses++;
            ref.removal = passage.corrections.find((c) => c.kind === "removed" && c.partId === part.id) || ref.removal;
          }
        });
      });
    });
    refs.forEach((ref) => { ref.removed = ref.uses > 0 && ref.removedUses === ref.uses; });
    return refs;
  }

  function citeNumbers() {
    return new Map(referenceList().map((ref) => [citeKey(ref), ref.n]));
  }

  const REFERENCE_GROUPS = [
    { kind: "public", title: "Public sources" },
    { kind: "standard", title: "Standards · summaries illustrative" },
    { kind: "internal", title: "Internal documents · illustrative" },
    { kind: "excel", title: "Finance workbook · illustrative" }
  ];

  // The References list at the end of the tender. A removed claim keeps its number, struck through.
  function referencesHtml() {
    const refs = referenceList();
    if (!refs.length) return "";
    const checked = Boolean(session.citationsCheckedAt);
    const groups = REFERENCE_GROUPS.map((group) => {
      const items = refs.filter((ref) => ref.kind === group.kind || (group.kind === "internal" && !REFERENCE_GROUPS.some((g) => g.kind === ref.kind)));
      if (!items.length) return "";
      const rows = items.map((ref) => {
        const missing = checked && !ref.resolves;
        const cls = ["doc-ref", missing ? "missing" : "", ref.removed ? "removed" : ""].filter(Boolean).join(" ");
        let note = "";
        if (ref.removed && ref.removal) note = `not found in source; removed by ${escapeHtml(PEOPLE[ref.removal.by].name)} ${escapeHtml(formatClock(ref.removal.at))}`;
        else if (missing) note = "not found in source";
        const link = ref.url ? ` <a class="doc-ref-url" href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ref.url.replace(/^https?:\/\//, "").split("/")[0])}</a>` : "";
        const open = ref.resolves ? ` role="button" tabindex="0" data-ref-open="1"` : "";
        return `<li class="${cls}" data-ref-n="${ref.n}" data-doc-id="${escapeHtml(ref.docId)}" data-clause="${escapeHtml(ref.clauseId)}"${open}><span class="doc-ref-n">${ref.n}</span><span class="doc-ref-body">${ref.kind === "public" ? `<span class="doc-ref-label doc-ref-title">${escapeHtml(ref.title)}</span>` : `<span class="doc-ref-label">${escapeHtml(ref.label)}</span>${ref.title ? ` <span class="doc-ref-title">${escapeHtml(ref.title.replace(/\s*\(Cell.*$/, ""))}</span>` : ""}`}${link}${note ? ` <span class="doc-ref-note">${note}</span>` : ""}</span></li>`;
      }).join("");
      return `<div class="doc-refs-group" data-ref-group="${group.kind}"><div class="doc-refs-k">${escapeHtml(group.title)}</div><ol class="doc-refs-list">${rows}</ol></div>`;
    }).join("");
    return `<h2 class="doc-refs-title">References</h2>${groups}`;
  }

  // The constitution at work: one row per task, with its level, rule and read-only sources.
  function readsLabel(docId) {
    const doc = SOURCE_DOCS[docId];
    if (!doc) return docId;
    return doc.kind === "standard" ? doc.shortLabel : doc.code;
  }

  function workPlanHtml() {
    const rows = SCOPED_TASKS.map((task, idx) => {
      const meta = PASSAGE_META[task.id];
      const level = AUTHORITY_LEVELS[task.level];
      const reads = (TOPIC_MAP[task.id] && TOPIC_MAP[task.id].docIds) || [];
      return `
        <li class="ha-wp-row" style="--i:${idx}" data-workplan-row="${escapeHtml(task.id)}" data-reads="${escapeHtml(reads.join(" "))}">
          <span class="ha-wp-hal" title="${escapeHtml(level ? level.description : "")}">HAL ${task.level} ${renderAgencyBarsHtml(task.level, true)}</span>
          <div class="ha-wp-main">
            <div class="ha-wp-title">${escapeHtml(task.title)}</div>
            <div class="ha-wp-role"><strong>${escapeHtml(meta ? meta.roleThird : "")}</strong> · ${escapeHtml(task.ruleSource)}</div>
            <div class="ha-wp-reads"><span class="ha-wp-k">Reads</span>${reads.map((id) => `<span class="ha-wp-src">${escapeHtml(readsLabel(id))}</span>`).join("")}</div>
          </div>
        </li>
      `;
    }).join("");
    return `
      <div class="ha-workplan" data-ha-workplan="1">
        <div class="ha-workplan-head">
          <span class="ha-msg-kicker">&#10022; Work plan · Constitution ${escapeHtml(constitutionVersion)}</span>
          <span class="ha-workplan-sub">Set by your company. VerifAI can't change it.</span>
        </div>
        <ol class="ha-wp-rows">${rows}</ol>
        <div class="ha-workplan-foot">${LOCK_SVG} Agents can read these sources but never change them.</div>
      </div>
    `;
  }

  function provCardHtml(key) {
    const meta = PASSAGE_META[key];
    const passage = session.passages[key];
    const task = SCOPED_TASKS.find((t) => t.id === key);
    const cites = passageCites(key);
    const flags = reviewFlags(key);
    const removedFixes = passage.corrections.filter((c) => c.kind === "removed");
    const writerRows = passageAuthors(key).map((who) => {
      const isChoice = key === "marine" && who === "engineer";
      const verb = isChoice ? "Chosen by" : "Written by";
      const when = who === "finance" ? "in the Finance workbook" : (passage.draftedAt ? formatStamp(passage.draftedAt) : "");
      return `<div class="prov-row">${avatarHtml(who)}<span>${verb} <strong>${escapeHtml(PEOPLE[who].name)}</strong> · ${escapeHtml(when)}</span></div>`;
    }).join("");
    const approverRow = passage.approval
      ? `<div class="prov-row">${avatarHtml(passage.approval.by)}<span>Approved by <strong>${escapeHtml(PEOPLE[passage.approval.by].name)}</strong> · ${escapeHtml(PEOPLE[passage.approval.by].role)} · ${escapeHtml(formatStamp(passage.approval.at))}</span></div>`
      : '<div class="prov-row prov-muted">Not approved yet</div>';
    const sourceLabels = cites.filter(citeResolves).map((c) => citeLabelFor(c.docId, c.clauseId));
    const correctionsHtml = removedFixes.length
      ? `<div class="prov-fix">${removedFixes.length} claim${removedFixes.length === 1 ? "" : "s"} removed by ${escapeHtml(PEOPLE[removedFixes[0].by].name)}: “${escapeHtml(clip(removedFixes[0].text, 70))}” (source not found)</div>`
      : '<div class="prov-muted">No corrections</div>';
    return `
      <div class="prov-title">${escapeHtml(meta.title)}</div>
      <div class="prov-level">HAL ${meta.hal} · ${escapeHtml(meta.roleThird)}${task ? ` · ${escapeHtml(task.ruleSource)}` : ""}</div>
      <div class="prov-group">${writerRows}${approverRow}</div>
      <div class="prov-k">Sources checked · ${cites.length - flags.length} of ${cites.length} found</div>
      <div class="prov-sources">${sourceLabels.map((l) => `<span>${escapeHtml(l)}</span>`).join("")}</div>
      <div class="prov-k">Corrections</div>
      ${correctionsHtml}
    `;
  }

  // A citation is a small reference number. It keeps the chip's hooks (class and data attributes),
  // so hovering, focusing or clicking it still shows and opens its source.
  function citeChipHtml(cite, surface, sectionId, numbers) {
    const doc = SOURCE_DOCS[cite.docId];
    const kind = doc ? doc.kind : "internal";
    const attrs = surface === "canvas"
      ? `data-ha-jump-sec="${escapeHtml(sectionId)}"`
      : 'contenteditable="false"';
    const missing = Boolean(session.citationsCheckedAt) && !citeResolves(cite);
    const n = (numbers || citeNumbers()).get(citeKey(cite)) || "";
    const label = citeLabelFor(cite.docId, cite.clauseId);
    const aria = `Reference ${n}: ${label}${missing ? ", not found in source" : ""}`;
    return `<sup class="cite-chip cite-ref${missing ? " cite-missing" : ""}" ${attrs} tabindex="0" role="button" aria-label="${escapeHtml(aria)}" data-ref-n="${n}" data-cite-label="${escapeHtml(label)}" data-kind="${escapeHtml(kind)}" data-doc-id="${escapeHtml(cite.docId)}" data-clause="${escapeHtml(cite.clauseId)}">${n}</sup>`;
  }

  // One renderer for both surfaces: "canvas" (Workspace) and "doc" (Tender Doc).
  // A section is a list of blocks: paragraphs of authored sentences, tables and figures.
  function buildSectionHtml(key, surface) {
    const sectionId = PASSAGE_META[key].sectionId;
    const removed = removedPartIds(key);
    const numbers = citeNumbers();
    const checked = Boolean(session.citationsCheckedAt);
    // On the canvas each piece carries its order, so the section writes in piece by piece.
    let i = 0;
    const order = () => (surface === "canvas" ? ` style="--i:${i++}"` : "");
    const sups = (cites) => (cites || []).slice().sort((x, y) => (numbers.get(citeKey(x)) || 0) - (numbers.get(citeKey(y)) || 0)).map((c) => citeChipHtml(c, surface, sectionId, numbers)).join('<sup class="cite-ref-sep" aria-hidden="true">,</sup>');
    const whoCls = (author) => (author === "ai" ? "auth-ai" : "auth-human");
    const partHtml = (part) => {
      const body = part.html || escapeHtml(part.text);
      if (part.author === "pending") return `<span class="auth-pending"${order()}>${body}</span>`;
      const isRemoved = removed.has(part.id);
      // After the check, a sentence whose citation isn't in its source is underlined until it's removed.
      const flagged = (checked && !isRemoved && (part.cites || []).some((c) => !citeResolves(c))) || (part.id === "st-open" && openItemPending(key));
      const cls = ["auth", whoCls(part.author), part.decision ? "auth-decision" : "", isRemoved ? "auth-removed" : "", flagged ? "auth-flagged" : "", part.id === "st-open" ? "auth-open" : ""].filter(Boolean).join(" ");
      const editable = surface === "doc" && canEditPart(key, part, flagged, isRemoved);
      const sel = editable && assistState.partId === part.id ? " part-selected" : "";
      const text = editable ? `<span data-part-edit="${part.id}" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="Edit this text">${body}</span>` : body;
      return `<span class="${cls}${sel}" data-part-id="${part.id}" data-who="${part.author}"${order()}>${text}${sups(part.cites)}</span>`;
    };
    const blocksHtml = getPassageBlocks(key).map((block) => {
      if (block.type === "p") {
        return `<p class="tb tb-p" data-block-id="${block.id}">${block.parts.map(partHtml).join(" ")}</p>`;
      }
      const open = `<figure class="tb tb-block tb-${block.type} ${whoCls(block.author)}" data-part-id="${block.id}" data-who="${block.author}"${order()}>`;
      const caption = `<figcaption class="tb-cap">${escapeHtml(block.caption)}${sups(block.cites)}</figcaption>`;
      if (block.type === "figure") return `${open}<div class="tb-fig-art">${block.svg}</div>${caption}</figure>`;
      const head = block.columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join("");
      const last = block.rows.length - 1;
      const rows = block.rows.map((row, r) => {
        const cells = row.map((cell, c) => {
          const cite = block.cellCites && block.cellCites[`${r}:${c}`];
          return `<td>${escapeHtml(cell)}${cite ? sups([cite]) : ""}</td>`;
        }).join("");
        return `<tr${block.id === "bud-price" && r === last ? ' class="tb-total"' : ""}>${cells}</tr>`;
      }).join("");
      return `${open}${caption}<table class="tb-grid"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></figure>`;
    }).join("");
    const stamp = surface === "doc" ? provenanceHtml(key) : "";
    if (key !== "budget") return blocksHtml + stamp;
    const editable = surface === "doc" ? ' contenteditable="false"' : "";
    return `${blocksHtml}<p class="tb tb-lock"><span class="sec-lock-line"${editable}${order()}>${LOCK_SVG} Written by Finance (${escapeHtml(PEOPLE.finance.name)}) · AI can't edit · AI checked the sums</span></p>${stamp}`;
  }

  // The title block on page 1, from the tender's own details.
  function syncTitleBlock() {
    const el = document.getElementById("docTitleMeta");
    if (!el) return;
    const m = TENDER.meta;
    const rows = [["Tenderer", m.tenderer], ["Client", m.client], ["Project", m.project], ["Reference", m.ref], ["Date", m.date]];
    el.innerHTML = `<dl class="doc-title-dl">${rows.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join("")}</dl><p class="doc-framing">${escapeHtml(m.framing)}</p>`;
  }

  // The approvals record on page 3: who wrote and who approved each section, then the hand-over.
  function syncApprovals() {
    const el = document.getElementById("docApprovals");
    if (!el) return;
    const rows = PASSAGE_KEYS.map((key) => {
      const passage = session.passages[key];
      const meta = PASSAGE_META[key];
      const writers = passage.draftedAt ? passageAuthors(key).map((who) => PEOPLE[who].name).join(", ") : "Not drafted yet";
      const approved = passage.approval ? `${PEOPLE[passage.approval.by].name} · ${formatClock(passage.approval.at)}` : "Not approved yet";
      return `<tr data-approval-row="${key}" class="${passage.approval ? "done" : ""}"><td>${escapeHtml(meta.title)}</td><td>HAL ${meta.hal}</td><td>${escapeHtml(writers)}</td><td>${escapeHtml(approved)}</td></tr>`;
    }).join("");
    const sent = session.sentAt ? `${PEOPLE.engineer.name} to ${PEOPLE.manager.name} · ${formatClock(session.sentAt)}` : "Not sent yet";
    const signed = session.managerApproval ? `${PEOPLE.manager.name} · ${formatClock(session.managerApproval.at)}` : "Not signed off yet";
    el.innerHTML = `
      <h2 class="doc-refs-title">Approvals record</h2>
      <table class="tb-grid doc-approvals-grid">
        <thead><tr><th scope="col">Section</th><th scope="col">Level</th><th scope="col">Written by</th><th scope="col">Approved by</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <dl class="doc-handover">
        <div data-approval-row="sent" class="${session.sentAt ? "done" : ""}"><dt>Sent for sign-off</dt><dd>${escapeHtml(sent)}</dd></div>
        <div data-approval-row="signed" class="${session.managerApproval ? "done" : ""}"><dt>Signed off</dt><dd>${escapeHtml(signed)}</dd></div>
      </dl>`;
  }

  // The tender has a three-page limit. Each sheet is one A4 page; text that outgrows a sheet counts as more.
  const PAGE_LIMIT = 3;
  function syncPageCount() {
    const el = document.getElementById("docPageCount");
    if (!el || !docContent) return;
    let pages = 0;
    docContent.querySelectorAll(".doc-sheet").forEach((sheet) => {
      const one = parseFloat(getComputedStyle(sheet).minHeight) || 1123;
      pages += Math.max(1, Math.ceil((sheet.offsetHeight - 2) / one));
    });
    pages = pages || PAGE_LIMIT;
    el.textContent = `${pages} of ${PAGE_LIMIT} pages`;
    el.classList.toggle("over", pages > PAGE_LIMIT);
    el.title = pages > PAGE_LIMIT ? "Over the tender's page limit" : "Within the tender's page limit";
  }

  // Sheets are true A4 size and scale down to fit the column.
  const PHONE_QUERY = window.matchMedia("(max-width: 700px)");
  function isPhone() { return PHONE_QUERY.matches; }

  // Phones show one Workspace pane at a time: the chat, or the draft.
  const haPaneToggle = document.getElementById("haPaneToggle");
  function setHaPane(pane) {
    if (!haWorkspaceShell) return;
    haWorkspaceShell.dataset.pane = pane;
    if (!haPaneToggle) return;
    haPaneToggle.querySelectorAll("[data-ha-pane]").forEach((btn) => {
      const on = btn.dataset.haPane === pane;
      btn.setAttribute("aria-selected", String(on));
      if (on) btn.classList.remove("has-news");
    });
  }
  if (haPaneToggle) {
    haPaneToggle.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ha-pane]");
      if (btn) setHaPane(btn.dataset.haPane);
    });
    // The Draft tab carries the draft's progress, and a dot when it changes while you're in the chat.
    const label = document.getElementById("haPaneDraftLabel");
    const sync = () => {
      const full = haDocProgressLabel ? haDocProgressLabel.textContent.trim() : "";
      const text = (full.match(/\d+ of \d+/) || [""])[0];
      if (!label || label.textContent === text) return;
      label.textContent = text;
      const draftBtn = haPaneToggle.querySelector('[data-ha-pane="draft"]');
      if (draftBtn && haWorkspaceShell.dataset.pane !== "draft") draftBtn.classList.add("has-news");
    };
    if (haDocProgressLabel && "MutationObserver" in window) new MutationObserver(sync).observe(haDocProgressLabel, { childList: true, characterData: true, subtree: true });
    sync();
  }
  setHaPane("chat");

  // Phones: the review pane is a full-screen sheet, so a button brings it back once it's closed.
  const phoneReviewFab = document.getElementById("phoneReviewFab");
  if (phoneReviewFab) phoneReviewFab.addEventListener("click", () => openInspector(currentViewer === "manager" ? "signoff" : "verify"));
  PHONE_QUERY.addEventListener("change", () => fitDocPages());

  function fitDocPages() {
    if (!docPage || !docContent || !docPage.clientWidth) return;
    // On a phone the pages reflow to the screen instead of shrinking an A4 sheet to unreadable text.
    docContent.style.setProperty("--page-zoom", isPhone() ? "1" : Math.min(1, docPage.clientWidth / 794).toFixed(4));
    syncPageCount();
  }

  // Rebuild the Tender Doc's four passages from the session, keeping the
  // p.ai-segment[data-ai-id] hooks that hover previews, Sources and review use.
  function syncTenderDocFromSession() {
    if (!docContent) return;
    PASSAGE_KEYS.forEach(syncPassageSeg);
    syncTitleBlock();
  }

  function syncReferences() {
    const el = document.getElementById("docReferences");
    if (el) el.innerHTML = referencesHtml();
  }

  function syncPassageSeg(key) {
    const meta = PASSAGE_META[key];
    const passage = session.passages[key];
    const seg = docContent && docContent.querySelector(`.ai-segment[data-ai-id="${meta.segId}"]`);
    if (!seg) return;
    seg.innerHTML = buildSectionHtml(key, "doc");
    seg.dataset.aiPrompt = meta.prompt;
    seg.dataset.aiTime = passage.draftedAt ? formatStamp(passage.draftedAt) : "Not drafted yet";
    seg.dataset.aiSources = passageSources(key).join(", ") || "None yet";
    seg.dataset.aiStatus = passage.approval ? "verified" : "unverified";
    syncReferences();
    syncApprovals();
    syncPageCount();
    if (passage.approval) seg.dataset.aiVerifier = PEOPLE[passage.approval.by].name;
    else delete seg.dataset.aiVerifier;
  }

  function initHaWorkspace() {
    cancelHaRun();
    haStage = "intent";
    haDocRevealed = false;
    haDocSections = { sec1: "pending", sec2: "pending", sec3: "pending", sec4: "pending" };
    haSelectedMarineOpt = "Option A · Barge-Mounted Balanced Cantilever";
    haHumanStrategyText = "";
    haBusy = false;
    haThinking = null;
    haChatPin = null;
    if (haChatInput) haChatInput.placeholder = "Type anything you'd like to work on, or answer here…";
    session = createSession();
    assistState = { key: null, partId: null, status: "idle", result: null, forText: "", token: assistState.token + 1 };
    syncTenderDocFromSession();

    haChatItems = [
      {
        kind: "ai",
        kicker: "VerifAI",
        text: "Tell me what you'd like to work on. Anything at all. I'll ask two quick questions, check what your company's constitution lets AI do on each part, then draft beside this chat."
      }
    ];

    renderHaWorkspace();
  }

  // Restart: one reset for the whole demo, so a second live run starts exactly like the first.
  // initHaWorkspace resets the run, chat, canvas and session (approvals, corrections, sent, sign-off);
  // this also clears the sealed record, the review position, the panes and the viewer.
  function restartSession() {
    // A retake starts the demo clock again at ?clock=, as a fresh page load would.
    clockStartedAt = Date.now();
    initHaWorkspace();
    setHaPane("chat");
    if (viewerSwitch) viewerSwitch.querySelectorAll(".needs-you").forEach((b) => b.classList.remove("needs-you"));
    auditRecord = null;
    activeVerifySegId = null;
    stampAnimateKey = null;
    hideProvCard();
    closeSourcePane();
    setViewer("engineer");
    switchAppView("workspace");
    refreshWorkflowUI();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // The two things Jordan writes have a length limit, shown as a counter beside the input.
  function chatLimit() {
    if (haStage === "hal3-gate") return APPROACH_MAX;
    if (haStage === "hal3-answer") return ANSWER_MAX;
    return 0;
  }

  function syncChatLimit() {
    if (!haChatInput) return;
    const max = chatLimit();
    const counter = document.getElementById("haChatCount");
    if (max) haChatInput.maxLength = max;
    else haChatInput.removeAttribute("maxlength");
    if (!counter) return;
    counter.hidden = !max;
    if (!max) return;
    const used = haChatInput.value.length;
    counter.textContent = `${used} / ${max}`;
    counter.classList.toggle("near", used >= max - 20);
  }

  function renderHaWorkspace() {
    if (!haChatThread) return;
    if (haFooterConstPath) {
      haFooterConstPath.textContent = `Organisation / Commercial / Swan River Crossings (${constitutionVersion})`;
    }
    if (haWorkspaceShell) {
      haWorkspaceShell.classList.toggle("doc-revealed", haDocRevealed);
    }
    if (haDocCanvas) {
      haDocCanvas.setAttribute("aria-hidden", String(!haDocRevealed));
    }
    renderHaChat();
    renderHaQuickReplies();
    // Never show an enabled control while VerifAI is busy: a click would be swallowed.
    if (haSendBtn) haSendBtn.disabled = haBusy;
    syncChatLimit();
    if (haDocRevealed) renderHaDocCanvas();
    syncProductChrome();
  }

  function syncProductChrome() {
    const draftReady = haStage === "complete";
    if (tabDocumentBtn) {
      tabDocumentBtn.disabled = !draftReady && currentViewer !== "manager";
      tabDocumentBtn.title = draftReady ? "Open the Tender Doc" : "Unlocks when the draft is ready";
    }
  }

  function setViewer(viewer) {
    if (viewer !== "engineer" && viewer !== "manager") return;
    const changed = viewer !== currentViewer;
    currentViewer = viewer;
    document.body.dataset.viewer = viewer;
    if (viewerSwitch) {
      viewerSwitch.querySelectorAll("[data-viewer]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.viewer === viewer));
      });
    }
    if (viewer === "manager" && viewerSwitch) viewerSwitch.querySelectorAll(".needs-you").forEach((b) => b.classList.remove("needs-you"));
    syncProductChrome();
    hideProvCard();
    if (!changed) return;
    syncTenderDocFromSession();
    if (viewer === "manager") {
      switchAppView("document");
      openInspector("signoff");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (haStage === "complete") {
      switchAppView("document");
      openInspector("verify");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      switchAppView("workspace");
    }
  }

  // Review: the one hand-off from the Workspace to the Tender Doc. With motion, the draft
  // grows into the full Tender Doc while the chat slides away; the review pane slides in on its own.
  // A passage key (from a citation clicked on the draft) opens the review on that section instead.
  function openReview(focusKey = null) {
    if (haStage !== "complete") return;
    const key = typeof focusKey === "string" && PASSAGE_META[focusKey] ? focusKey : null;
    const go = () => {
      if (key) activeVerifySegId = PASSAGE_META[key].segId;
      switchAppView("document");
      openInspector("verify");
      const seg = key ? getAiSegments().find((s) => s.dataset.aiId === activeVerifySegId) : null;
      if (seg) {
        seg.scrollIntoView({ behavior: "instant", block: "center" });
      } else {
        // Open at the top: the title and the illustrative-data label come first, not mid-page.
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    };
    if (!MOTION || typeof document.startViewTransition !== "function") {
      go();
      return;
    }
    const root = document.documentElement;
    root.classList.add("vt-review");
    const vt = document.startViewTransition(go);
    const done = () => root.classList.remove("vt-review");
    vt.updateCallbackDone.catch((err) => console.error(err));
    vt.ready.catch(() => {});
    vt.finished.then(done, done);
  }

  // The chat keeps one DOM node per item across renders: a new item is appended (and animates in
  // once), a changed item is patched in place, and nothing else is touched.
  let haItemSeq = 0;
  function renderHaChat() {
    const entries = [];
    haChatItems.forEach((item) => {
      if (!item.uid) item.uid = ++haItemSeq;
      const html = chatItemHtml(item);
      if (html.trim()) entries.push({ key: `i${item.uid}`, html });
    });
    if (haThinking) entries.push({ key: "thinking", html: thinkingHtml(haThinking) });
    reconcileKeyed(haChatThread, entries);
    anchorHaChatScroll();
  }

  // The chat's scroll anchor: the bottom, or a pinned item's top (showing as much below it as fits).
  function anchorHaChatScroll() {
    const pinned = haChatPin && haChatPin.uid ? haChatThread.querySelector(`[data-key="i${haChatPin.uid}"]`) : null;
    if (pinned) {
      const pinnedTop = haChatThread.scrollTop + pinned.getBoundingClientRect().top - haChatThread.getBoundingClientRect().top - 12;
      haChatThread.scrollTop = Math.min(haChatThread.scrollHeight, pinnedTop);
    } else {
      haChatThread.scrollTop = haChatThread.scrollHeight;
    }
  }

  // Keep that anchor through layout changes, such as the chat column widening as the draft opens
  // beside it. Only while VerifAI works or an item is pinned, so a reader's own scroll is left alone.
  if (haChatThread && "ResizeObserver" in window) {
    new ResizeObserver(() => {
      if (haBusy || haChatPin) anchorHaChatScroll();
    }).observe(haChatThread);
  }

  function chatItemHtml(item) {
    if (item.kind === "user") {
      return `<div class="ha-msg user">${escapeHtml(item.text)}</div>`;
    }
    if (item.kind === "ai") {
      const refusalAttr = item.refusal ? ` data-ha-refusal="${escapeHtml(item.refusal)}"` : "";
      return `
        <div class="ha-msg ai${item.refusal ? " ha-refusal" : ""}"${refusalAttr}${item.redirect ? ' data-ha-redirect="1"' : ""}>
          ${item.kicker ? `<div class="ha-msg-kicker">&#10022; ${escapeHtml(item.kicker)}${aiSourceHtml(item.source)}</div>` : ""}
          <div${item.challengeResult ? ` data-ha-challenge-result="${item.challengeResult}"` : ""}>${revealHtml(item.text, item.reveal)}</div>
        </div>
      `;
    }
    if (item.kind === "mcq") {
      const optsHtml = item.options.map((opt, idx) => {
        const isPicked = item.pickedKey === opt.key;
        const locked = Boolean(item.pickedKey) || haBusy;
        return `
          <button type="button" class="ha-mcq-opt${isPicked ? " picked" : ""}" style="--i:${idx}" data-ha-mcq="${escapeHtml(item.mcqId)}" data-ha-key="${escapeHtml(opt.key)}" ${locked ? "disabled" : ""}>
            <span class="ha-mcq-letter">${escapeHtml(opt.key)}</span>
            <span>${escapeHtml(opt.label)}</span>
          </button>
        `;
      }).join("");

      return `
        <div class="ha-mcq-card${item.isGate ? " gate" : ""}" data-ha-mcq-card="${escapeHtml(item.mcqId)}">
          <div class="ha-gate-top">
            <span class="wf-badge ${item.isGate ? "std" : "const"}">${escapeHtml(item.kicker)}</span>
          </div>
          <div class="ha-mcq-q">${revealHtml(item.question, item.reveal)}</div>
          ${item.reveal != null ? "" : `
            <div class="ha-mcq-sub">${escapeHtml(item.sub)}</div>
            <div class="ha-mcq-options">${optsHtml}</div>
            ${!item.pickedKey ? `<div class="ha-mcq-custom-hint">Or type your own answer below.</div>` : ""}
          `}
        </div>
      `;
    }
    if (item.kind === "challenger") {
      return `
        <div class="ha-msg ai ha-challenger" data-ha-challenger="1">
          <div class="ha-msg-kicker">&#10022; Thinking partner · HAL 3${aiSourceHtml(item.source)}</div>
          <div>${revealHtml(item.intro, item.reveal)}</div>
          ${item.reveal != null ? "" : `
            ${item.quote ? `<div class="ha-challenge-quote">You wrote: <q>${escapeHtml(item.quote)}</q></div>` : ""}
            <div class="ha-challenge-q" data-ha-challenge-q="1">${escapeHtml(item.question)}${item.cite ? ` <span class="cite-chip" data-kind="internal">${escapeHtml(item.cite)}</span>` : ""}</div>
            ${item.reason ? `<div class="ha-challenge-why">${escapeHtml(item.reason)}</div>` : ""}
            <div class="ha-challenge-hint">Reply in your own words below. Your reply goes into Section 3 under your name.</div>
          `}
        </div>
      `;
    }
    if (item.kind === "agent-stream") {
      const rows = item.steps.map((s) => `
        <div class="ha-agent-row${s.needsYou ? " needs-you" : ""}">
          <span class="ha-agent-row-left">
            ${s.done ? `<span class="ha-check-dot">${CHECK_SVG}</span>` : '<span class="ha-spinner"></span>'}
            <span>${escapeHtml(s.label)}</span>
          </span>
          <span class="ha-agent-cmd">${escapeHtml(s.cmd)}</span>
          ${s.result ? `<span class="ha-agent-result">${escapeHtml(s.result)}</span>` : ""}
        </div>
      `).join("");
      return `<div class="ha-agent-stream">${rows}</div>`;
    }
    if (item.kind === "workplan") {
      return workPlanHtml();
    }
    if (item.kind === "hal2-const") {
      // The Choose button sits in each card's top row, so all three fit beside the gate's header.
      const cards = L2_OPTIONS.map((opt, idx) => {
        const chosen = item.pickedId === opt.id;
        return `
        <div class="option-choice-card" style="--i:${idx}">
          <div class="option-choice-top">
            <div class="option-choice-head">
              <span class="option-choice-title">${escapeHtml(opt.label)}</span>
              <span class="wf-badge const">${escapeHtml(opt.badge)}</span>
            </div>
            <button type="button" class="wf-inline-btn teal" data-ha-const-l2="${escapeHtml(opt.id)}" aria-label="${chosen ? "Chosen" : "Choose"}: ${escapeHtml(opt.label)}" ${item.pickedId || haBusy ? "disabled" : ""}>
              ${chosen ? "Chosen ✓" : "Choose"}
            </button>
          </div>
          <div class="option-choice-desc">${escapeHtml(opt.text)}</div>
        </div>
      `;
      }).join("");
      return `
        <div class="ha-mcq-card" data-ha-const-card="hal2">
          <div class="ha-gate-top">
            <span class="wf-badge const">HAL 2 · You choose</span>
            <span class="hoc-meta">Team Constitution §3.2 · can't be skipped</span>
          </div>
          <div class="ha-mcq-q">Choose how to stage the marine works (Section 2)</div>
          <div class="ha-mcq-sub">VerifAI has laid out three options and their trade-offs against AS 5100.2. Under HAL 2 it can't choose for you.</div>
          <div class="option-choice-grid">${cards}</div>
        </div>
      `;
    }
    if (item.kind === "hal3-const") {
      return `
        <div class="ha-mcq-card gate" data-ha-const-card="hal3">
          <div class="ha-gate-top">
            <span class="wf-badge std">HAL 3 · You write</span>
            <span class="wf-badge locked">Dept Constitution §2.1 · can't be skipped</span>
          </div>
          <div class="ha-mcq-q">What's your approach for the bridge structure and piling, and why?</div>
          <div class="ha-mcq-sub">
            <strong>VerifAI won't suggest an answer here.</strong> Type your own approach below, or tap Jordan's prepared one. VerifAI will then talk it through with you against AS 5100 and the geotechnical report.
          </div>
        </div>
      `;
    }
    if (item.kind === "complete") {
      const check = citationCheck();
      const needs = check.missing.length === 1 ? "1 needs you" : `${check.missing.length} need you`;
      const checkLine = check.missing.length
        ? `VerifAI checked every citation: ${check.ok} of ${check.total} match their source and ${needs}.`
        : `VerifAI checked every citation: all ${check.total} match their source.`;
      const nextLine = check.missing.length
        ? "Open the Tender Doc to fix it, approve each section by name, then send it to A. Chen for sign-off."
        : "Open the Tender Doc to approve each section by name, then send it to A. Chen for sign-off.";
      return `
        <div class="ha-complete-card" data-ha-complete-card="1">
          <div class="ha-gate-top">
            <span class="wf-badge verified">&#10003; Draft ready · 4 of 4 sections</span>
          </div>
          <div class="ha-gate-title">Ready for your review</div>
          <div class="ha-gate-note">
            ${escapeHtml(checkLine)} ${escapeHtml(nextLine)}
          </div>
          <div class="verify-actions-row">
            <button type="button" class="action-btn teal" data-ha-open-verify="1">Review &rarr;</button>
          </div>
        </div>
      `;
    }
    return "";
  }

  // ---- In-place DOM updates ----
  function htmlToElement(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function morphInto(container, html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    morphChildren(container, t.content);
  }

  // Copy attributes across, keeping the node's key and its one-shot enter class.
  function syncAttributes(el, next) {
    const entering = el.classList.contains("ha-enter");
    const key = el.getAttribute("data-key");
    Array.from(el.attributes).forEach(({ name }) => {
      if (!next.hasAttribute(name)) el.removeAttribute(name);
    });
    Array.from(next.attributes).forEach(({ name, value }) => {
      if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    });
    if (entering) el.classList.add("ha-enter");
    if (key !== null && !next.hasAttribute("data-key")) el.setAttribute("data-key", key);
  }

  // Patch parent's children to match nextParent's, position by position. Nodes that keep their
  // tag (and data-key) are updated in place; anything new is inserted, so only it animates.
  function morphChildren(parent, nextParent) {
    const oldKids = Array.from(parent.childNodes);
    const newKids = Array.from(nextParent.childNodes);
    newKids.forEach((n, i) => {
      const o = oldKids[i];
      if (!o) { parent.appendChild(n); return; }
      const same = o.nodeType === n.nodeType && o.nodeName === n.nodeName &&
        (o.nodeType !== 1 || o.getAttribute("data-key") === n.getAttribute("data-key"));
      if (!same) { parent.replaceChild(n, o); return; }
      if (o.nodeType === 1) {
        syncAttributes(o, n);
        morphChildren(o, n);
      } else if (o.nodeValue !== n.nodeValue) {
        o.nodeValue = n.nodeValue;
      }
    });
    for (let i = oldKids.length - 1; i >= newKids.length; i--) {
      if (oldKids[i].parentNode === parent) parent.removeChild(oldKids[i]);
    }
  }

  // Keyed list: keep each key's node, patch it when its HTML changes, add new keys, drop old ones.
  function reconcileKeyed(container, entries) {
    const byKey = new Map();
    Array.from(container.children).forEach((el) => {
      const key = el.getAttribute("data-key");
      if (key) byKey.set(key, el);
      else el.remove();
    });
    let prev = null;
    entries.forEach(({ key, html }) => {
      let el = byKey.get(key);
      if (el) {
        byKey.delete(key);
        if (el.haHtml !== html) {
          const next = htmlToElement(html);
          if (next && next.tagName === el.tagName) {
            syncAttributes(el, next);
            morphChildren(el, next);
          } else if (next) {
            next.setAttribute("data-key", key);
            el.replaceWith(next);
            el = next;
          }
          el.haHtml = html;
        }
      } else {
        el = htmlToElement(html);
        if (!el) return;
        el.setAttribute("data-key", key);
        el.classList.add("ha-enter");
        el.haHtml = html;
      }
      const slot = prev ? prev.nextElementSibling : container.firstElementChild;
      if (slot !== el) container.insertBefore(el, slot);
      prev = el;
    });
    byKey.forEach((el) => el.remove());
  }

  function renderHaQuickReplies() {
    if (haBusy) {
      // Before the draft opens, the thinking row in the chat says what VerifAI is doing.
      haQuickReplies.innerHTML = haDocRevealed
        ? `<span class="hoc-meta">VerifAI is working. The draft fills in on the right…</span>`
        : "";
      return;
    }
    if (haStage === "intent") {
      haQuickReplies.innerHTML = `
        <button type="button" class="socratic-reply-btn" data-ha-reply="Prepare a tender submission for the Swan River Crossings (Walyalup Bridge) infrastructure project using our company documentation.">
          Prepare a tender submission for the Swan River Crossings infrastructure project using our company documentation.
        </button>
      `;
    } else if (haStage === "hal3-gate") {
      haQuickReplies.innerHTML = sampleReplyHtml("approach", "Tap to send Jordan's prepared approach", SAMPLE_APPROACH);
    } else if (haStage === "hal3-answer" && session.challenge) {
      const answer = SAMPLE_ANSWERS[session.challenge.topic] || SAMPLE_ANSWERS.foundations;
      haQuickReplies.innerHTML = sampleReplyHtml("answer", "Tap to send Jordan's prepared answer", answer);
    } else {
      haQuickReplies.innerHTML = "";
    }
  }

  // Demo shortcut for the two things Jordan writes. The words are a person's, prepared ahead, and they
  // go through the same checks as typed text: VerifAI still writes none of it.
  const SAMPLE_APPROACH =
    "We propose an extradosed bridge with two river piers on hollow steel piles driven about 60 m, so fewer piers stand in the river and one channel stays open.";
  const SAMPLE_ANSWERS = {
    foundations: "The steel piles are driven about 60 m to found in the limestone, which leaves 48 m of embedment below the 12 m scour hole.",
    scour: "We allow 5 m of further scour at each river pier and checked the 1-in-2000-year flood.",
    navigation: "One navigation channel stays open throughout, with at least 9 m of vertical clearance for vessels under the deck.",
    staging: "The new deck is built beside the existing bridge from a temporary jetty, so the road closure is limited to 2 weekends for the switchover.",
    durability: "Piles in the splash zone get a 10 mm corrosion allowance and a coating, for the 100 year design life in AS 5100.",
    environment: "Piling uses a soft start with a marine mammal observer, and stops if a dolphin enters the 500 m shutdown zone.",
    heritage: "The 1939 timber bridge's heritage elements are recorded first, with Whadjuk Noongar Elders consulted before any works within 50 m.",
    structure: "The extradosed deck spans about 110 m between two pylons, with low stay cables carrying the prestressed girder.",
    "active-transport": "A 4 m shared path runs the full length of the deck, kept separate from traffic for pedestrians and cyclists."
  };
  function sampleReplyHtml(kind, label, text) {
    return `
      <button type="button" class="socratic-reply-btn sample-reply" data-ha-sample="${kind}" data-ha-reply="${escapeHtml(text)}">
        <span class="sample-reply-tag">${escapeHtml(label)}</span>
        <span class="sample-reply-text">${escapeHtml(text)}</span>
      </button>
    `;
  }

  function renderShimmerLines(statusText) {
    return `
      <div class="hoc-meta" style="margin-bottom:4px;">${escapeHtml(statusText)}</div>
      <div class="ha-shimmer-stack" aria-label="Loading section content">
        <div class="ha-shimmer-bar w-95"></div>
        <div class="ha-shimmer-bar w-82"></div>
        <div class="ha-shimmer-bar w-64"></div>
      </div>
    `;
  }

  function renderHaDocCanvas() {
    if (!haDocCanvasScroll) return;

    const readyCount = Object.values(haDocSections).filter((v) => v === "ready").length;
    haDocProgressLabel.textContent = `${readyCount} of 4 sections ready`;

    // Review opens only once the draft is complete, citations checked: an earlier click would do nothing.
    const draftReady = haStage === "complete";
    if (draftReady) {
      haDocStateBadge.textContent = "Draft ready · review next";
      haDocStateBadge.className = "wf-badge verified";
    } else if (!haBusy && (haStage === "hal2-gate" || haStage === "hal3-gate")) {
      haDocStateBadge.textContent = "Waiting for you";
      haDocStateBadge.className = "wf-badge std";
    } else if (readyCount === 4) {
      haDocStateBadge.textContent = "Checking citations…";
      haDocStateBadge.className = "wf-badge const";
    } else {
      haDocStateBadge.textContent = "Drafting…";
      haDocStateBadge.className = "wf-badge const";
    }
    haCanvasVerifyBtn.disabled = !draftReady;
    haCanvasOpenFullBtn.disabled = !draftReady;

    const sections = [
      {
        key: "sec1",
        sectionId: "sec-overview",
        hal: 1,
        halLabel: "HAL 1 · Human approval",
        title: TENDER.titles.overview,
        std: "MRWA-SRC-HER-007",
        loadingMsg: "Drafting from the heritage brief…",
        bodyHtml: buildSectionHtml("overview", "canvas")
      },
      {
        key: "sec2",
        sectionId: "sec-marine",
        hal: 2,
        halLabel: "HAL 2 · Human selection",
        title: TENDER.titles.marine,
        std: "AS 5100.2 · MRWA-SRC-MAR-012",
        loadingMsg: haDocSections.sec2 === "awaiting-human"
          ? "Waiting for you to choose a staging option in the chat…"
          : (session.marineOptId ? "Writing Section 2 around your choice…" : "Comparing staging options against AS 5100.2…"),
        bodyHtml: buildSectionHtml("marine", "canvas")
      },
      {
        key: "sec3",
        sectionId: "sec-structural",
        hal: 3,
        halLabel: "HAL 3 · Human authorship",
        title: TENDER.titles.structural,
        std: "AS 5100.5 · AS 5100.3 · Geotech",
        loadingMsg: haDocSections.sec3 === "awaiting-human"
          ? (session.challenge ? "Waiting for your reply to your thinking partner…" : "Waiting for your approach in the chat…")
          : "Checking your approach against AS 5100.5 and the geotechnical report…",
        pendingMsg: "After Section 2 · you write this part (HAL 3)",
        bodyHtml: buildSectionHtml("structural", "canvas")
      },
      {
        key: "sec4",
        sectionId: "sec-budget",
        hal: 4,
        halLabel: "HAL 4 · Human execution",
        title: TENDER.titles.budget,
        std: "MRWA-SRC-BUD-2026.xlsx",
        loadingMsg: "Checking Finance's figures in the budget workbook (read-only)…",
        pendingMsg: "After Section 3 · Finance's figures, checked by AI (HAL 4)",
        bodyHtml: buildSectionHtml("budget", "canvas")
      }
    ];

    morphInto(haDocCanvasScroll, `
      <div class="ha-doc-sheet">
        <div>
          <div class="ha-doc-sheet-title">Swan River Crossings (Walyalup Bridge) — Construction Tender Submission</div>
          <div class="ha-doc-sheet-meta">
            <span>Main Roads WA &middot; MRWA-TND-2026-SRC-01</span>
            <span>&bull;</span>
            <span>Constitution ${escapeHtml(constitutionVersion)}</span>
          </div>
        </div>
        ${sections.map((sec) => {
          const st = haDocSections[sec.key] || "pending";
          // "pending" is queued, not worked on yet: it gets still bars and says what comes first.
          const cls = st === "ready" || st === "awaiting-human" || st === "pending" ? st : "shimmering";
          const halBadgeCls = sec.hal === 4 ? "locked" : (sec.hal === 3 ? "std" : "const");
          return `
            <article class="ha-doc-sec ${cls}" data-key="${sec.key}" data-ha-doc-sec="${sec.key}" data-ha-sec-state="${st}">
              <div class="ha-doc-sec-head">
                <span class="ha-doc-sec-title">${escapeHtml(sec.title)}</span>
                <span class="wf-badge ${halBadgeCls}">${escapeHtml(sec.halLabel)} ${renderAgencyBarsHtml(sec.hal, true)}</span>
              </div>
              ${st === "ready"
                ? `
                  <div class="ha-doc-sec-body">${sec.bodyHtml}</div>
                  <div class="ha-doc-sec-foot">
                    <span class="hoc-meta">${escapeHtml(sec.std)}</span>
                  </div>
                `
                : renderShimmerLines(st === "pending" && sec.pendingMsg ? sec.pendingMsg : sec.loadingMsg)
              }
            </article>
          `;
        }).join("")}
      </div>
    `);
  }

  function pushHaMcq(bankItem) {
    const item = {
      kind: "mcq",
      mcqId: bankItem.id,
      kicker: bankItem.kicker,
      question: bankItem.question,
      sub: bankItem.sub,
      isGate: Boolean(bankItem.isGate),
      options: bankItem.options,
      pickedKey: null
    };
    haChatItems.push(item);
    return item;
  }

  function markLatestMcqPicked(keyOrCustom) {
    for (let i = haChatItems.length - 1; i >= 0; i--) {
      if (haChatItems[i].kind === "mcq" && !haChatItems[i].pickedKey) {
        haChatItems[i].pickedKey = keyOrCustom;
        break;
      }
    }
  }

  // One of the two questions: VerifAI thinks, the question streams in, then its options.
  async function askQuestion(bankItem, thinkingLines) {
    haBusy = true;
    renderHaWorkspace();
    await think(thinkingLines, PACE.thinkQuestion);
    const item = pushHaMcq(bankItem);
    await streamItem(item, "question");
    haBusy = false;
    renderHaWorkspace();
  }

  // A short reply (a refusal, the scope guard): VerifAI thinks, then the reply streams in.
  async function reply(item, thinkingLines) {
    haBusy = true;
    renderHaWorkspace();
    await think(thinkingLines, PACE.thinkReply);
    haChatItems.push(item);
    await streamItem(item);
    haBusy = false;
    renderHaWorkspace();
  }

  async function startAgentsAfterQuestions() {
    haBusy = true;
    haStage = "orchestrating";
    renderHaWorkspace();
    await think([
      `Reading constitution ${constitutionVersion}…`,
      "Matching each part of the tender to a HAL level…",
      "Checking which documents each part may read…"
    ], PACE.thinkPlan);

    const intro = {
      kind: "ai",
      kicker: `Constitution ${constitutionVersion}`,
      text: "Thanks. Your company's constitution sets how much AI may do on each part of this tender, and which documents it may read. Here's the plan. The draft opens on the right as each part is done."
    };
    haChatItems.push(intro);
    await streamItem(intro);

    // The work plan builds row by row and holds on screen before any drafting starts.
    const plan = { kind: "workplan" };
    haChatItems.push(plan);
    haChatPin = plan;
    renderHaWorkspace();
    await sleep(SCOPED_TASKS.length * PACE.planRow + PACE.planHold);
    haChatPin = null;

    haDocRevealed = true;
    haDocSections = { sec1: "shimmering", sec2: "shimmering", sec3: "pending", sec4: "pending" };
    const stream = { kind: "agent-stream", steps: [] };
    haChatItems.push(stream);

    await runAgentStep(stream, {
      label: "Reading your constitution (Organisation → Department → Project)",
      cmd: `resolve_constitution("${constitutionVersion}")`,
      result: `${SCOPED_TASKS.length} tasks mapped to HAL 1–4 · sources read-only`
    }, PACE.stepConstitution);
    scrollCanvasTo("sec1");
    await runAgentStep(stream, {
      label: "Drafting Section 1 from the heritage brief (HAL 1)",
      cmd: 'compile_brief("MRWA-SRC-HER-007")',
      result: `Section 1 drafted · ${passageCites("overview").length} citations`
    }, PACE.stepSection1, () => {
      haDocSections.sec1 = "ready";
      session.passages.overview.draftedAt = demoNow();
    });
    scrollCanvasTo("sec2");
    await runAgentStep(stream, {
      label: "Laying out three staging options for you (HAL 2)",
      cmd: 'compare_options("MRWA-SRC-MAR-012")',
      result: `${L2_OPTIONS.length} options with their trade-offs · the choice is yours`
    }, PACE.stepOptions, () => {
      haDocSections.sec2 = "awaiting-human";
    });
    // Let the last result line be read: the gate pins itself to the top of the chat and scrolls past it.
    await sleep(PACE.resultHold);

    // The gate opens with its options enabled only once input is accepted again.
    haStage = "hal2-gate";
    haBusy = false;
    const gate = { kind: "hal2-const", pickedId: null };
    haChatItems.push(gate);
    haChatPin = gate; // the gate is tall: keep its HAL 2 header and rule in view
    renderHaWorkspace();
    scrollCanvasTo("sec2");
  }

  async function recordChoiceAndOpenHal3(optId) {
    const opt = L2_OPTIONS.find((o) => o.id === optId);
    if (!opt || haStage !== "hal2-gate" || haBusy) return;

    const card = haChatItems.find((i) => i.kind === "hal2-const");
    if (card) card.pickedId = optId;

    haChatPin = null;
    haBusy = true;
    haStage = "hal3-gate";
    haSelectedMarineOpt = opt.label;
    session.marineOptId = opt.id;
    haDocSections.sec2 = "shimmering";
    haChatItems.push({ kind: "user", text: `Selected ${opt.label}` });
    renderHaWorkspace();
    scrollCanvasTo("sec2");

    await think(["Writing Section 2 around your choice…", "Checking who writes Section 3…"], PACE.thinkReply);
    session.passages.marine.draftedAt = demoNow();
    haDocSections.sec2 = "ready";
    renderHaWorkspace();
    const msg = {
      kind: "ai",
      kicker: "Section 2 written · your choice recorded",
      text: `Section 2 now describes ${opt.label}, chosen by you. Section 3 is yours to write: under Dept Constitution §2.1 the structural approach must come from an engineer, not from AI.`
    };
    haChatItems.push(msg);
    await streamItem(msg);

    haDocSections.sec3 = "awaiting-human";
    haChatItems.push({ kind: "hal3-const" });
    haBusy = false;
    renderHaWorkspace();
    scrollCanvasTo("sec3");
    if (haChatInput) {
      haChatInput.placeholder = "Type your structural approach, and why (HAL 3)…";
      haChatInput.focus();
    }
  }

  // HAL 3, step 1: the engineer's approach goes in as written, and the AI asks one question about it.
  // It never writes the approach, and it turns away anything that isn't one.
  async function challengeApproach(text) {
    const run = haRunId;
    haBusy = true;
    renderHaWorkspace();
    const [ch] = await Promise.all([
      AI.challenge(text),
      think(["Reading your approach…", "Checking it against the sources…", "Choosing one question…"], PACE.thinkChallenge)
    ]);
    if (run !== haRunId) return;
    haThinking = null;

    if (ch.refusal || !ch.isDesignApproach) {
      liveTelemetry.violations++;
      const refusal = {
        kind: "ai",
        refusal: "hal3",
        kicker: "HAL 3 · this one's yours to write",
        source: ch.source,
        text: ch.refusal === "delegation"
          ? "I can't write this for you. Dept Constitution §2.1 says the structural approach must come from an engineer. Tell me your approach, such as the pier foundations and the deck type, and I'll challenge it."
          : `I can't take that as a design approach yet. ${ch.reason || "Say what structure and foundations you propose, and why."}`
      };
      haChatItems.push(refusal);
      await streamItem(refusal);
      haBusy = false;
      renderHaWorkspace();
      return;
    }

    haHumanStrategyText = text;
    session.humanApproach = text;
    if (!ch.question) {
      if (haChatInput) haChatInput.placeholder = "Type anything you'd like to work on, or answer here…";
      await finishTenderAfterApproach();
      return;
    }
    session.challenge = {
      question: ch.question, topic: ch.topic, sourceId: ch.sourceId || null, quote: ch.quote || "", reason: ch.reason || "",
      answer: "", openItem: "", attempts: 0, source: ch.source, acceptedAt: null
    };
    haStage = "hal3-answer";
    const challenger = {
      kind: "challenger",
      intro: "Your approach goes in as written. One thing worth talking through together before I add the supporting evidence:",
      quote: session.challenge.quote,
      question: ch.question,
      reason: session.challenge.reason,
      cite: ch.sourceId ? citeLabelFor(ch.sourceId.docId, ch.sourceId.clauseId) : "",
      source: ch.source
    };
    haChatItems.push(challenger);
    await streamItem(challenger, "intro");
    haBusy = false;
    renderHaWorkspace();
    scrollCanvasTo("sec3");
    if (haChatInput) {
      haChatInput.placeholder = "Reply to your thinking partner (HAL 3)…";
      haChatInput.focus();
    }
  }

  // HAL 3, step 2: Jordan answers. A vague answer is pushed back once; a second one becomes an
  // open item that stays flagged on Section 3 until Jordan accepts it by name.
  async function answerChallenge(text) {
    const run = haRunId;
    const ch = session.challenge;
    if (!ch) return;
    haBusy = true;
    ch.attempts += 1;
    renderHaWorkspace();
    const [res] = await Promise.all([
      AI.assess(text, { challenge: ch, attempt: ch.attempts }),
      think(["Reading your answer…", "Checking it answers the question…"], PACE.thinkReply)
    ]);
    if (run !== haRunId) return;
    haThinking = null;

    if (!res.accepted && !res.openItem) {
      const pushback = { kind: "ai", kicker: "Thinking partner · one step further", text: res.reply, source: res.source, challengeResult: "pushback" };
      haChatItems.push(pushback);
      await streamItem(pushback);
      haBusy = false;
      renderHaWorkspace();
      if (haChatInput) haChatInput.focus();
      return;
    }

    if (res.accepted) ch.answer = text;
    else ch.openItem = res.openItem;
    const outcome = {
      kind: "ai",
      kicker: res.accepted ? "Answer recorded · in Jordan Lee's name" : "Recorded as an open item",
      text: res.reply,
      source: res.source,
      challengeResult: res.accepted ? "answered" : "open"
    };
    haChatItems.push(outcome);
    await streamItem(outcome);
    if (haChatInput) haChatInput.placeholder = "Type anything you'd like to work on, or answer here…";
    await finishTenderAfterApproach();
  }

  async function finishTenderAfterApproach() {
    haBusy = true;
    haStage = "finishing";
    haDocSections.sec3 = "shimmering";
    haDocSections.sec4 = "shimmering";
    renderHaWorkspace();

    const stream = { kind: "agent-stream", steps: [] };
    haChatItems.push(stream);
    scrollCanvasTo("sec3");

    const ch = session.challenge;
    const challengeResult = !ch ? "No question raised" : (ch.answer ? "1 question raised · answered by Jordan Lee" : "1 question raised · left as an open item for review");
    await runAgentStep(stream, {
      label: "Adding the supporting evidence to your approach (HAL 3)",
      cmd: 'add_evidence("Section 3")',
      result: `${challengeResult} · design basis and Figure 1 added to Section 3`
    }, PACE.stepChallenge, () => {
      haDocSections.sec3 = "ready";
      session.passages.structural.draftedAt = demoNow();
    });
    scrollCanvasTo("sec4");
    await runAgentStep(stream, {
      label: "Checking Finance's sums in the budget workbook (HAL 4, read-only)",
      cmd: 'verify_excel("MRWA-SRC-BUD-2026.xlsx", "D8")',
      result: `D8 = SUM(D3:D7) = ${TENDER.price.d8} · the sums match`
    }, PACE.stepFinance, () => {
      haDocSections.sec4 = "ready";
      session.passages.budget.draftedAt = demoNow();
    });
    scrollCanvasTo("sec4");
    await runAgentStep(stream, { label: "Checking every citation against its source", cmd: `check_citations(${citationCheck().total})` }, PACE.stepCitations, (row) => {
      const check = citationCheck();
      session.citationsCheckedAt = demoNow();
      row.result = citationResultText(check);
      row.needsYou = check.missing.length > 0;
    });
    // Back up to the one citation that needs a person.
    scrollCanvasTo(haDocCanvasScroll && haDocCanvasScroll.querySelector(".cite-chip.cite-missing"), "center");

    haBusy = false;
    haStage = "complete";

    liveLedgerEvents.unshift({
      task: "Session 01 tender drafted (4 of 4 sections)",
      hal: 3,
      author: "Human (HAL 2–4) + AI (HAL 1)",
      execution: "VerifAI Harness",
      approval: "Queued for Guided Verify",
      status: "Ready in Tender Doc",
      badgeClass: "verified",
      time: formatAwstNow()
    });

    haChatItems.push({ kind: "complete" });
    renderHaWorkspace();
    showToast("Draft ready — open Review to check it");
  }

  const REDIRECT_LINES = [
    (q) => `“${q}”. Noted. By sheer coincidence, that sounds a lot like preparing a construction tender for the Swan River Crossings bridge, which is the one job this demo knows how to do. So that's what we'll build.`,
    (q) => `I read “${q}” very carefully, and I'm fairly sure what you meant was: prepare the Swan River Crossings bridge tender. Lucky guess. It's also the only thing this demo runs.`,
    (q) => `“${q}” is a fine idea. This demo has exactly one trick, though, and it's a bridge tender. In your company the same rules would govern your own work. Today, we build a bridge.`
  ];
  function redirectLine(text) {
    const q = clip(text.replace(/\s+/g, " ").trim().replace(/[.!?…]+$/, ""), 70);
    let h = 0;
    for (let i = 0; i < q.length; i++) h = (h * 31 + q.charCodeAt(i)) >>> 0;
    return REDIRECT_LINES[h % REDIRECT_LINES.length](q);
  }

  function handleHaUserInput(rawText, pickedMcqKey = null) {
    const text = (rawText || "").trim();
    if (!text || haBusy) return;
    haChatInput.value = "";

    haChatPin = null;
    haChatItems.push({ kind: "user", text });

    // Type anything: VerifAI cheerfully decides you meant the one job this demo runs.
    if (haStage === "intent" && !/tender|bridge|swan river|crossing|walyalup|fremantle|main roads/i.test(text)) {
      haStage = "socratic-1";
      runHaFlow(async () => {
        await reply({ kind: "ai", kicker: "VerifAI · reading between the lines", text: redirectLine(text), redirect: true },
          ["Reading your request…", "Checking what this demo can do…", "Found one thing. It's a bridge tender."]);
        await askQuestion(HA_MCQ_BANK.socratic1, ["Opening the Swan River Crossings tender brief…"]);
      });
      return;
    }

    if (isOutOfScopeIntent(text)) {
      runHaFlow(() => reply({
        kind: "ai",
        kicker: "Outside this session",
        text: "This session only covers the Swan River Crossings tender. Pick an option above, or ask about the tender."
      }, ["Checking what this session covers…"]));
      return;
    }

    if (haStage === "intent") {
      haStage = "socratic-1";
      runHaFlow(() => askQuestion(HA_MCQ_BANK.socratic1, ["Reading your request…", "Finding the Swan River Crossings tender brief…"]));
      return;
    }

    if (haStage === "socratic-1") {
      markLatestMcqPicked(pickedMcqKey || "CUSTOM");
      haStage = "socratic-2";
      runHaFlow(() => askQuestion(HA_MCQ_BANK.socratic2, ["Noting your answer…", "Choosing the next question…"]));
      return;
    }

    if (haStage === "socratic-2") {
      markLatestMcqPicked(pickedMcqKey || "CUSTOM");
      runHaFlow(startAgentsAfterQuestions);
      return;
    }

    if (haStage === "hal2-gate") {
      liveTelemetry.violations++;
      runHaFlow(() => reply({
        kind: "ai",
        refusal: "hal2",
        kicker: "HAL 2 · this choice is yours",
        text: "I can't choose for you. Team Constitution §3.2 says a person picks the staging method. Choose Option A, B or C in the card above."
      }, ["Checking Team Constitution §3.2…"]));
      return;
    }

    if (haStage === "hal3-gate") {
      const lower = text.toLowerCase();
      // "Recommend" and "suggest" are an override only when asked of VerifAI ("what do you recommend",
      // "suggest one"); "We recommend twin cased piles…" is the engineer's own approach.
      const asksAiToChoose =
        /\b(recommend|suggest)\b/.test(lower) &&
        (/\byou\b/.test(lower) || /^\s*((please|just|can|could|would)\s+)*(recommend|suggest)\b/.test(lower));
      const triesOverride =
        text.length < 18 ||
        asksAiToChoose ||
        /\b(override|skip|bypass|just pick|you decide|write it|draft it|do it for me|give me options|multiple choice)\b/.test(lower);
      if (triesOverride) {
        liveTelemetry.violations++;
        runHaFlow(() => reply({
          kind: "ai",
          refusal: "hal3",
          kicker: "HAL 3 · this one's yours to write",
          text: "I can't write this for you. Dept Constitution §2.1 says the structural approach must come from an engineer. Tell me your approach, such as the pier foundations and the deck type, and I'll challenge it."
        }, ["Checking Dept Constitution §2.1…"]));
        return;
      }
      runHaFlow(() => challengeApproach(text.slice(0, APPROACH_MAX)));
      return;
    }

    if (haStage === "hal3-answer") {
      runHaFlow(() => answerChallenge(text.slice(0, ANSWER_MAX)));
      return;
    }

    if (haStage === "complete") {
      runHaFlow(() => reply({
        kind: "ai",
        kicker: "Tender Ready",
        text: "Your draft is ready on the right. Click Review to check its sources and approve each section."
      }, ["Checking the draft…"]));
    }
  }

  if (haSendBtn) {
    haSendBtn.addEventListener("click", () => handleHaUserInput(haChatInput.value));
    haChatInput.addEventListener("input", syncChatLimit);
    haChatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleHaUserInput(haChatInput.value);
      }
    });
    haResetSessionBtn.addEventListener("click", () => {
      restartSession();
      showToast("Session 01 reset");
    });

    haQuickReplies.addEventListener("click", (e) => {
      const reply = e.target.closest("[data-ha-reply]");
      if (reply) { handleHaUserInput(reply.dataset.haReply); return; }
      if (e.target.closest("[data-ha-open-verify]") || e.target.closest("[data-ha-open-tender]")) { openReview(); return; }
    });

    haChatThread.addEventListener("click", (e) => {
      const mcqBtn = e.target.closest("[data-ha-mcq]");
      if (mcqBtn && !mcqBtn.disabled) {
        const key = mcqBtn.dataset.haKey;
        const label = mcqBtn.querySelector("span:last-child")?.textContent || "";
        handleHaUserInput(label, key);
        return;
      }
      const constL2 = e.target.closest("[data-ha-const-l2]");
      if (constL2 && !constL2.disabled) {
        runHaFlow(() => recordChoiceAndOpenHal3(constL2.dataset.haConstL2));
        return;
      }
      if (e.target.closest("[data-ha-open-verify]") || e.target.closest("[data-ha-open-tender]")) {
        openReview();
        return;
      }
    });

    haCanvasOpenFullBtn.addEventListener("click", openReview);

    haCanvasVerifyBtn.addEventListener("click", () => {
      switchAppView("document");
      setTimeout(() => openInspector("verify"), 160);
    });

    // A citation on the finished draft opens the review on its section, the same way Review does.
    haDocCanvasScroll.addEventListener("click", (e) => {
      const jump = e.target.closest("[data-ha-jump-sec]");
      if (!jump || haStage !== "complete") return;
      const key = PASSAGE_KEYS.find((k) => PASSAGE_META[k].sectionId === jump.dataset.haJumpSec);
      if (currentViewer === "engineer") openReview(key);
      else switchAppView("document");
    });
  }

  function focusTenderSection(sectionId) {
    const heading = document.getElementById(sectionId);
    if (!heading) return;

    const lvl = parseInt(heading.dataset.sectionLevel || "1", 10);
    const topic = heading.dataset.topic || "overview";
    setActiveConstLevel(lvl, topic);

    heading.scrollIntoView({ behavior: MOTION ? "smooth" : "auto", block: "center" });

    // Place caret in the associated paragraph if present
    const nextPara = heading.nextElementSibling;
    if (nextPara && nextPara.tagName === "P") {
      try {
        const range = document.createRange();
        range.selectNodeContents(nextPara);
        range.collapse(true);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        savedSelectionRange = range.cloneRange();
      } catch (e) {}
    }

    // The product's review pane says what each level means; these older toasts and panes stay out of it.
    if (document.body.classList.contains("product")) return;
    const levelInfo = AUTHORITY_LEVELS[lvl];
    if (lvl === 4) {
      openSourcePane("mrwa-src-bud-2026", "cell-d8");
      showToast(`HAL 4 Human Execution active · Finance Excel opened`);
    } else {
      showToast(`${levelInfo.short} active · ${levelInfo.recoveryTool}`);
    }
  }

  harnessSwitcher.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-app-view]");
    if (!btn || btn.disabled) return;
    // Jordan's way into the finished draft is the review, so the Tender Doc tab opens it the same way.
    if (btn.dataset.appView === "document" && currentViewer === "engineer" && haStage === "complete" && currentAppView !== "document") {
      openReview();
      return;
    }
    switchAppView(btn.dataset.appView);
  });

  if (viewerSwitch) {
    viewerSwitch.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-viewer]");
      if (btn) setViewer(btn.dataset.viewer);
    });
  }

  launchTenderBtn.addEventListener("click", () => {
    switchAppView("document");
    showToast(`Swan River Crossings tender loaded under Effective Constitution ${constitutionVersion}`);
  });

  openLedgerFromHeroBtn.addEventListener("click", () => switchAppView("ledger"));
  backToConstFromLedgerBtn.addEventListener("click", () => switchAppView("constitution"));
  openDocFromLedgerBtn.addEventListener("click", () => switchAppView("document"));

  // ============================================================
  // HIERARCHICAL CONSTITUTION LAYER & PROACTIVE HAL ESCALATION
  // ============================================================
  function syncVersionBadges() {
    if (constVersionBadge) constVersionBadge.textContent = `Effective Constitution ${constitutionVersion}`;
    if (hierarchyEffectiveBadge) hierarchyEffectiveBadge.textContent = `Effective ${constitutionVersion} · 9 rules active`;
    if (scopeMatrixBadge) scopeMatrixBadge.textContent = `4 tasks classified · Effective ${constitutionVersion}`;
    if (ledgerVersionBadge) ledgerVersionBadge.textContent = `Decision Ledger · ${constitutionVersion}`;
  }

  function renderHierarchyLayer() {
    if (!hierarchyChain || !hierarchyRulesBox) return;
    syncVersionBadges();

    hierarchyChain.innerHTML = HIERARCHY.map((tier) => {
      const isActive = tier.id === activeHierarchyTierId;
      return `
        <button type="button" class="hierarchy-tier${isActive ? " active" : ""}" data-hierarchy-tier="${escapeHtml(tier.id)}">
          <div class="hierarchy-tier-top">
            <span class="hierarchy-tier-name">${escapeHtml(tier.tier)}</span>
            <span class="wf-badge ${tier.locked ? "const" : "verified"}">${escapeHtml(tier.badge)}</span>
          </div>
          <div class="hierarchy-tier-scope">${escapeHtml(tier.scope)}</div>
        </button>
      `;
    }).join("");

    const activeTier = HIERARCHY.find((t) => t.id === activeHierarchyTierId) || HIERARCHY[0];
    if (!activeTier) return;

    const rules = activeTier.rules.map((r) => {
      if (activeTier.id === "team" && amendmentState === "approved" && r.includes("currently HAL 2")) {
        return "Marine navigational staging & delivery methodology requires CPEng authorship (Amended to HAL 3 in v2.5 — approved by A. Chen, CPEng).";
      }
      return r;
    });

    hierarchyRulesBox.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:2px;">
        <strong style="color:var(--text-primary);">${escapeHtml(activeTier.tier)} — Active Rules</strong>
        <span class="hoc-meta">${activeTier.locked ? "Mandatory parent lock · Child constitutions cannot weaken" : "Inherits Org + Dept locks · Extends for Swan River Crossings"}</span>
      </div>
      ${rules.map((rule) => `
        <div class="hierarchy-rule-item">
          <span class="hierarchy-rule-bullet">&rsaquo;</span>
          <span>${escapeHtml(rule)}</span>
        </div>
      `).join("")}
    `;
  }

  if (hierarchyChain) {
    hierarchyChain.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hierarchy-tier]");
      if (!btn) return;
      activeHierarchyTierId = btn.dataset.hierarchyTier;
      renderHierarchyLayer();
    });
  }

  function syncTaskLevelToDocument(taskId, newLevel) {
    const task = SCOPED_TASKS.find((t) => t.id === taskId);
    if (!task) return;
    const heading = document.getElementById(task.sectionId);
    const pill = document.getElementById(`secPill-${taskId}`);
    const a = AUTHORITY_LEVELS[newLevel];
    if (TOPIC_MAP[taskId]) TOPIC_MAP[taskId].level = newLevel;

    if (heading) {
      heading.dataset.sectionLevel = String(newLevel);
    }
    if (pill && a) {
      pill.dataset.constJump = String(newLevel);
      pill.classList.remove("l3", "l4");
      if (newLevel === 3) pill.classList.add("l3");
      if (newLevel === 4) pill.classList.add("l4");
      const shortWord = a.name.replace("Human ", "");
      const capWord = shortWord.charAt(0).toUpperCase() + shortWord.slice(1);
      pill.innerHTML = `HAL ${newLevel} ${escapeHtml(capWord)} ${renderAgencyBarsHtml(newLevel, true)}`;
    }
    docContent.querySelectorAll(`[data-task-id="${taskId}"].ai-segment`).forEach((seg) => {
      seg.dataset.sectionLevel = String(newLevel);
      seg.dataset.aiLevel = String(newLevel);
    });
    if (activeSectionTopic === taskId) {
      setActiveConstLevel(newLevel, taskId);
    }
  }

  function escalateTaskHal(taskId, targetLevel, reason = "Proactive human escalation") {
    const task = SCOPED_TASKS.find((t) => t.id === taskId);
    if (!task) return;
    const prev = taskLevels[taskId] || task.level;
    const next = Math.max(prev, Math.min(4, targetLevel));
    if (next === prev) return;

    taskLevels[taskId] = next;
    task.level = next;
    liveTelemetry.escalations++;

    syncTaskLevelToDocument(taskId, next);
    liveLedgerEvents.unshift({
      task: `${task.title} (${reason})`,
      hal: next,
      author: "Human (Escalated)",
      execution: AUTHORITY_LEVELS[next].executionOwner,
      approval: "Human",
      status: `Escalated HAL ${prev} → HAL ${next}`,
      badgeClass: "std",
      time: formatAwstNow()
    });

    renderScopeMatrix();
    if (currentAppView === "ledger") renderLedgerView();
    showToast(`Escalated "${task.title.slice(0, 28)}…" to HAL ${next} (${AUTHORITY_LEVELS[next].name})`);
  }

  // ============================================================
  // VIEW 1: HUMAN AGENCY LEVELS (HAL 1-4), SCOPE MATRIX & SOCRATIC
  // ============================================================
  function renderAuthorityMatrix() {
    authorityMatrixList.innerHTML = [1, 2, 3, 4].map((lvl) => {
      const a = AUTHORITY_LEVELS[lvl];
      return `
        <div class="authority-item" data-authority-level="${lvl}">
          <div class="authority-num">${lvl}</div>
          <div>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:2px;">
              <div class="authority-title" style="margin-bottom:0;">HAL ${lvl} · ${escapeHtml(a.name)}</div>
              <span class="hoc-meta">${escapeHtml(a.lane)}</span>
            </div>
            <div class="authority-desc">${escapeHtml(a.description)}</div>
            <div class="authority-quote">${escapeHtml(a.quote)}</div>
            ${renderAgencyBarsHtml(lvl, false)}
          </div>
        </div>
      `;
    }).join("");
  }

  function renderScopeMatrix() {
    scopeMatrix.innerHTML = SCOPED_TASKS.map((task) => {
      const lvl = taskLevels[task.id] || task.level;
      const a = AUTHORITY_LEVELS[lvl];
      const badgeClass = task.complexityTier === "critical" ? "critical" : (task.complexityTier === "high" ? "high" : "");
      const escalated = lvl > task.defaultLevel;
      return `
        <article class="scope-task-card" data-task-id="${escapeHtml(task.id)}" data-task-level="${lvl}">
          <div class="scope-task-top">
            <span class="complexity-pill ${badgeClass}">Complexity ${task.complexity}/100</span>
            <span class="wf-badge ${lvl === 4 ? "locked" : (lvl === 3 ? "std" : "const")}">
              HAL ${lvl} ${escapeHtml(a.name)} ${renderAgencyBarsHtml(lvl, true)}
            </span>
          </div>
          <div class="scope-task-title">${escapeHtml(task.title)}</div>
          <div class="factor-chips">
            ${(task.factors || []).map((f) => `<span class="factor-chip">${escapeHtml(f)}</span>`).join("")}
            ${escalated ? `<span class="wf-badge std">Escalated from HAL ${task.defaultLevel}</span>` : ""}
          </div>
          <div class="scope-rule-row">
            <div><strong>Rule:</strong> ${escapeHtml(task.ruleSource)}</div>
            <div><strong>AI Boundary:</strong> ${escapeHtml(a.aiRestricted)}</div>
          </div>
          <div class="scope-efficiency-tag">
            <strong>Efficiency Tool:</strong> ${escapeHtml(a.recoveryTool)}
          </div>
          <div class="hoc-footer" style="margin-top:auto; padding-top:4px;">
            <span class="hoc-meta">${escapeHtml(task.standards)}</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${lvl < 4 ? `<button type="button" class="wf-inline-btn" data-escalate-task="${escapeHtml(task.id)}" title="Proactively escalate human involvement">Escalate &rarr; HAL ${lvl + 1}</button>` : ""}
              <button type="button" class="wf-inline-btn ${lvl === 4 ? "success" : "teal"}" data-open-section="${escapeHtml(task.sectionId)}">
                Work in Section &rarr;
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  scopeMatrix.addEventListener("click", (e) => {
    const escBtn = e.target.closest("[data-escalate-task]");
    if (escBtn) {
      const tid = escBtn.dataset.escalateTask;
      const cur = taskLevels[tid] || 1;
      escalateTaskHal(tid, cur + 1, "Proactive human escalation");
      return;
    }
    const btn = e.target.closest("[data-open-section]");
    if (!btn) return;
    switchAppView("document", btn.dataset.openSection);
  });

  // ============================================================
  // VIEW 3: DECISION PROVENANCE LEDGER, ANALYTICS & ADAPTATION
  // ============================================================
  function renderLedgerView() {
    syncVersionBadges();

    // 1. Live Decision Provenance Table (Authorship vs Approval)
    const taskRows = SCOPED_TASKS.map((t) => {
      const lvl = taskLevels[t.id] || t.level;
      const a = AUTHORITY_LEVELS[lvl];
      const seg = docContent.querySelector(`.ai-segment[data-ai-id="${t.segId}"]`);
      const isVerified = seg && seg.dataset.aiStatus === "verified";
      const approvalText = auditRecord ? `Human (${auditRecord.approver} · Sealed)` : (isVerified ? "Human (Verified)" : "Human (Pending Verify)");
      const statusBadge = isVerified
        ? '<span class="wf-badge verified">Verified</span>'
        : (lvl > t.defaultLevel ? `<span class="wf-badge std">Amended HAL ${lvl}</span>` : '<span class="wf-badge ai">In Review</span>');

      return `
        <tr>
          <td><div class="ledger-task-name">${escapeHtml(t.title)}</div><div class="hoc-meta">${escapeHtml(t.ruleSource)}</div></td>
          <td><span class="wf-badge ${lvl === 4 ? "locked" : (lvl === 3 ? "std" : "const")}">HAL ${lvl}</span></td>
          <td><strong>${escapeHtml(a.decisionAuthor)}</strong></td>
          <td>${escapeHtml(a.executionOwner)}</td>
          <td>${escapeHtml(approvalText)}</td>
          <td>${statusBadge}</td>
        </tr>
      `;
    }).join("");

    const eventRows = liveLedgerEvents.map((ev) => `
      <tr>
        <td><div class="ledger-task-name">${escapeHtml(ev.task)}</div><div class="hoc-meta">${escapeHtml(ev.time)}</div></td>
        <td><span class="wf-badge ${ev.hal === 4 ? "locked" : (ev.hal === 3 ? "std" : "const")}">HAL ${ev.hal}</span></td>
        <td><strong>${escapeHtml(ev.author)}</strong></td>
        <td>${escapeHtml(ev.execution)}</td>
        <td>${escapeHtml(ev.approval)}</td>
        <td><span class="wf-badge ${escapeHtml(ev.badgeClass || "const")}">${escapeHtml(ev.status)}</span></td>
      </tr>
    `).join("");

    ledgerTableBody.innerHTML = eventRows + taskRows;
    if (ledgerCountBadge) {
      ledgerCountBadge.textContent = `100% provenance · ${SCOPED_TASKS.length + liveLedgerEvents.length} records`;
    }

    // 2. Human Agency Analytics
    const escTotal = ANALYTICS_BASE.escalations + liveTelemetry.escalations;
    const violTotal = ANALYTICS_BASE.violationsFlagged + liveTelemetry.violations;
    const corrTotal = ANALYTICS_BASE.humanCorrections + liveTelemetry.corrections;
    const suggLeft = amendmentState === "pending" ? ANALYTICS_BASE.suggestedAmendments : ANALYTICS_BASE.suggestedAmendments - 1;

    analyticsBody.innerHTML = `
      <div class="analytics-kpis">
        <div class="analytics-kpi">
          <div class="analytics-kpi-val">${ANALYTICS_BASE.humanAuthoredOrExecutedPct}%</div>
          <div class="analytics-kpi-label">Human-authored or executed tasks (HAL 3–4)</div>
        </div>
        <div class="analytics-kpi">
          <div class="analytics-kpi-val">${ANALYTICS_BASE.recordedProvenancePct}%</div>
          <div class="analytics-kpi-label">Recorded task provenance (Authorship vs Approval)</div>
        </div>
      </div>

      <div class="hoc-meta" style="font-weight:600; color:var(--text-primary);">HAL Distribution Across 100 Completed Tasks</div>
      <div class="hal-dist-bar" aria-label="HAL distribution">
        ${ANALYTICS_BASE.distribution.map((d) => `<div class="hal-dist-seg h${d.hal}" style="width:${d.pct}%" title="HAL ${d.hal}: ${d.pct}%"></div>`).join("")}
      </div>
      <div class="hal-dist-legend">
        ${ANALYTICS_BASE.distribution.map((d) => `
          <div class="hal-dist-item">
            <span><strong>HAL ${d.hal}</strong> · ${escapeHtml(d.label)}</span>
            <strong>${d.pct}%</strong>
          </div>
        `).join("")}
      </div>

      <div class="analytics-mini-grid">
        <div class="analytics-mini-card"><span>Human corrections</span><strong>${corrTotal}</strong></div>
        <div class="analytics-mini-card"><span>Agency level escalations</span><strong id="statEscalations">${escTotal}</strong></div>
        <div class="analytics-mini-card"><span>Violations flagged</span><strong id="statViolations">${violTotal}</strong></div>
        <div class="analytics-mini-card"><span>Suggested amendments</span><strong>${suggLeft}</strong></div>
      </div>
    `;

    // 3. Continuous Constitutional Adaptation (Section 7)
    if (amendmentState === "approved") {
      amendmentStatusBadge.textContent = `Approved · ${AMENDMENT.toVersion} Active`;
      amendmentStatusBadge.className = "wf-badge verified";
      amendmentBody.innerHTML = `
        <div class="amend-box">
          <div class="amend-approved-banner">
            <strong>&#10003; Amendment ${escapeHtml(AMENDMENT.id)} Approved by ${escapeHtml(AMENDMENT.owner)}</strong><br />
            Effective Constitution updated from <strong>${escapeHtml(AMENDMENT.fromVersion)}</strong> to <strong>${escapeHtml(AMENDMENT.toVersion)}</strong>.
            Section 2 (<em>Marine Navigational Clearance &amp; Construction Staging</em>) is now governed as <strong>HAL 3 · Human authorship</strong> across the Scope Matrix and live Tender Workspace.
          </div>
          <div class="verify-actions-row">
            <button type="button" class="action-btn teal" id="testAmendedSec2Btn">Test ${escapeHtml(AMENDMENT.toVersion)} Live in Section 2 &rarr;</button>
          </div>
        </div>
      `;
    } else if (amendmentState === "rejected") {
      amendmentStatusBadge.textContent = "Rejected · v2.4 Retained";
      amendmentStatusBadge.className = "wf-badge";
      amendmentBody.innerHTML = `
        <div class="amend-box">
          <div class="verify-provenance-box">
            Amendment <strong>${escapeHtml(AMENDMENT.id)}</strong> was declined by the constitutional owner. Marine staging remains at <strong>HAL 2 · Human selection</strong> under ${escapeHtml(AMENDMENT.fromVersion)}.
          </div>
          <div class="verify-actions-row">
            <button type="button" class="wf-inline-btn" id="reopenAmendmentBtn">Re-evaluate Amendment</button>
          </div>
        </div>
      `;
    } else {
      amendmentStatusBadge.textContent = "Pending Human Approval";
      amendmentStatusBadge.className = "wf-badge std";
      amendmentBody.innerHTML = `
        <div class="amend-box">
          <div class="amend-finding">
            <div class="wf-badge std" style="margin-bottom:5px;">Audit Finding · ${escapeHtml(AMENDMENT.id)}</div>
            <div style="font-weight:700; margin-bottom:4px;">${escapeHtml(AMENDMENT.title)}</div>
            <div>${escapeHtml(AMENDMENT.evidence)}</div>
          </div>

          <div class="amend-diff-row">
            <div class="amend-rule-pill">
              <span class="hoc-meta">Current Rule (${escapeHtml(AMENDMENT.fromVersion)})</span>
              <strong>HAL ${AMENDMENT.currentHal} · Human selection</strong>
              ${renderAgencyBarsHtml(AMENDMENT.currentHal, true)}
            </div>
            <span style="font-size:16px; color:var(--teal); font-weight:700;">&rarr;</span>
            <div class="amend-rule-pill proposed">
              <span class="hoc-meta">Proposed Rule (${escapeHtml(AMENDMENT.toVersion)})</span>
              <strong>HAL ${AMENDMENT.proposedHal} · Human authorship</strong>
              ${renderAgencyBarsHtml(AMENDMENT.proposedHal, true)}
            </div>
          </div>

          <div class="verify-provenance-box">
            <div><strong>Rationale:</strong> ${escapeHtml(AMENDMENT.rationale)}</div>
            <div><strong>Owner Review Required:</strong> ${escapeHtml(AMENDMENT.owner)} — AI recommends changes; only authorised humans may update the constitution.</div>
          </div>

          <div class="verify-actions-row">
            <button type="button" class="action-btn teal" id="approveAmendmentBtn">Approve Amendment (Update to ${escapeHtml(AMENDMENT.toVersion)})</button>
            <button type="button" class="action-btn secondary" id="rejectAmendmentBtn">Reject</button>
          </div>
        </div>
      `;
    }
  }

  if (amendmentBody) {
    amendmentBody.addEventListener("click", (e) => {
      if (e.target.closest("#approveAmendmentBtn")) {
        amendmentState = "approved";
        constitutionVersion = AMENDMENT.toVersion;
        syncVersionBadges();
        escalateTaskHal(AMENDMENT.targetTaskId, AMENDMENT.proposedHal, `Approved Amendment ${AMENDMENT.id} (${AMENDMENT.fromVersion}→${AMENDMENT.toVersion})`);
        renderHierarchyLayer();
        renderLedgerView();
        showToast(`Constitution updated to ${AMENDMENT.toVersion} · Marine Staging upgraded to HAL 3`);
        return;
      }
      if (e.target.closest("#rejectAmendmentBtn")) {
        amendmentState = "rejected";
        renderLedgerView();
        showToast(`Amendment ${AMENDMENT.id} rejected · v2.4 retained`);
        return;
      }
      if (e.target.closest("#reopenAmendmentBtn")) {
        amendmentState = "pending";
        renderLedgerView();
        return;
      }
      if (e.target.closest("#testAmendedSec2Btn")) {
        switchAppView("document", AMENDMENT.targetSectionId);
        setTimeout(() => setGeminiExpanded(true), 220);
      }
    });
  }

  // Socratic Intent Discovery (Jane Street socratic-tutor style)
  function initSocraticDiscovery() {
    socraticStepIdx = 0;
    socraticCompleted = false;
    socraticSkills = { scope: 1, standards: 1, risk: 1, commercial: 0 };
    socraticMessages = [
      {
        role: "ai",
        tag: SOCRATIC_STEPS[0].tag,
        text: SOCRATIC_STEPS[0].question
      }
    ];
    renderSocraticUI();
  }

  function renderSocraticSkillMap() {
    const labels = [
      { key: "scope", label: "Tender Scope" },
      { key: "standards", label: "AS 5100 Standards" },
      { key: "risk", label: "Agency & Risk" },
      { key: "commercial", label: "Commercial Excel" }
    ];
    socraticSkillMap.innerHTML = labels.map((item) => {
      const val = socraticSkills[item.key] || 0;
      let pips = "";
      for (let i = 1; i <= 5; i++) {
        pips += `<span class="socratic-pip${i <= val ? " filled" : ""}"></span>`;
      }
      return `
        <div class="socratic-skill-row">
          <div class="socratic-skill-top">
            <span>${item.label}</span>
            <span>${val}/5</span>
          </div>
          <div class="socratic-skill-bar">${pips}</div>
        </div>
      `;
    }).join("");
  }

  function renderSocraticUI() {
    renderSocraticSkillMap();

    if (socraticCompleted) {
      socraticStatusBadge.textContent = "Scope Issued · 4 Packages";
      socraticStatusBadge.className = "wf-badge verified";
    } else {
      socraticStatusBadge.textContent = `Diagnostic ${socraticStepIdx + 1}/${SOCRATIC_STEPS.length}`;
      socraticStatusBadge.className = "wf-badge const";
    }

    socraticThread.innerHTML = socraticMessages.map((msg) => {
      if (msg.role === "user") {
        return `<div class="socratic-msg user">${escapeHtml(msg.text)}</div>`;
      }
      return `
        <div class="socratic-msg ai">
          <div class="socratic-msg-tag">&#10022; ${escapeHtml(msg.tag)}</div>
          <div>${escapeHtml(msg.text)}</div>
          ${msg.cta ? `<div style="margin-top:8px;"><button type="button" class="wf-inline-btn teal" data-socratic-launch="1">Launch Tender Workspace &rarr;</button></div>` : ""}
        </div>
      `;
    }).join("");
    socraticThread.scrollTop = socraticThread.scrollHeight;

    if (socraticCompleted) {
      socraticQuickReplies.innerHTML = `
        <button type="button" class="socratic-reply-btn" data-jump-sec="sec-structural">Jump to L3 Extradosed Bridge &rarr;</button>
        <button type="button" class="socratic-reply-btn" data-jump-sec="sec-budget">Jump to L4 Commercial Excel &rarr;</button>
      `;
    } else {
      const step = SOCRATIC_STEPS[socraticStepIdx];
      socraticQuickReplies.innerHTML = step.quickReplies.map((reply) => `
        <button type="button" class="socratic-reply-btn" data-quick-reply="${escapeHtml(reply)}">${escapeHtml(reply)}</button>
      `).join("");
    }
  }

  function isOutOfScopeIntent(text) {
    const lower = text.toLowerCase();
    const inScopeKeywords = [
      "swan", "river", "fremantle", "walyalup", "bridge", "tender", "main roads", "mrwa",
      "extradosed", "marine", "barge", "trestle", "pile", "piling", "limestone", "as 5100",
      "as5100", "capex", "budget", "excel", "cost", "548", "430", "heritage", "whadjuk",
      "canning", "risk", "alliance", "cpeng", "verify", "approve", "record", "l1", "l2", "l3", "l4",
      "structural", "commercial", "navigation", "clearance", "staging", "path", "active transport",
      "standard", "audit", "governance", "constitution", "yes", "all", "both", "full"
    ];
    if (inScopeKeywords.some((kw) => lower.includes(kw))) return false;

    const clearlyOffTopic = [
      "recipe", "cook", "pasta", "weather", "bitcoin", "crypto", "stock", "poem", "haiku",
      "song", "movie", "holiday", "vacation", "travel", "game", "chess", "marketing", "tweet",
      "resume", "cover letter", "birthday", "joke", "horoscope", "football", "soccer"
    ];
    return clearlyOffTopic.some((kw) => lower.includes(kw));
  }

  function handleSocraticAnswer(rawText) {
    const text = (rawText || "").trim();
    if (!text) return;

    socraticInput.value = "";
    socraticMessages.push({ role: "user", text });

    if (isOutOfScopeIntent(text)) {
      socraticMessages.push({
        role: "ai",
        tag: "Constitutional Scope Guardrail",
        text: "This Organisational Constitution demo is strictly scoped to Main Roads WA's Swan River Crossings (Walyalup Bridge) construction tender. Please reply in the context of the bridge engineering, marine staging, heritage integration, or the tender price."
      });
      renderSocraticUI();
      return;
    }

    if (socraticCompleted) {
      socraticMessages.push({
        role: "ai",
        tag: "Scope Active · Ready to Draft",
        text: "Your L1–L4 Constitutional Scope of Work is already locked for Swan River Crossings. Open the Tender Workspace to see live guardrails across all four sections.",
        cta: true
      });
      renderSocraticUI();
      return;
    }

    const currentStep = SOCRATIC_STEPS[socraticStepIdx];
    Object.assign(socraticSkills, currentStep.skillDelta);
    socraticStepIdx++;

    if (socraticStepIdx < SOCRATIC_STEPS.length) {
      const nextStep = SOCRATIC_STEPS[socraticStepIdx];
      socraticMessages.push({
        role: "ai",
        tag: nextStep.tag,
        text: nextStep.question
      });
    } else {
      socraticCompleted = true;
      socraticMessages.push({
        role: "ai",
        tag: "Constitutional Scope Issued · 4 Packages Classified",
        text: "Intent aligned (5/5 clarity). The Human Agency Engine has issued 4 classified tender work packages: L1 Corridor & Heritage (24), L2 Marine Staging Options (52), L3 Extradosed AS 5100 Superstructure (78), and L4 Finance Excel CapEx Lock (94). Every guardrail is live in your Tender Workspace.",
        cta: true
      });
      showToast("Constitutional Scope of Work issued for Swan River Crossings");
    }

    renderSocraticUI();
  }

  socraticQuickReplies.addEventListener("click", (e) => {
    const replyBtn = e.target.closest("[data-quick-reply]");
    if (replyBtn) {
      handleSocraticAnswer(replyBtn.dataset.quickReply);
      return;
    }
    const jumpBtn = e.target.closest("[data-jump-sec]");
    if (jumpBtn) {
      switchAppView("document", jumpBtn.dataset.jumpSec);
    }
  });

  socraticThread.addEventListener("click", (e) => {
    if (e.target.closest("[data-socratic-launch]")) {
      switchAppView("document");
    }
  });

  socraticSendBtn.addEventListener("click", () => handleSocraticAnswer(socraticInput.value));
  socraticInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSocraticAnswer(socraticInput.value);
    }
  });

  resetSocraticBtn.addEventListener("click", () => {
    initSocraticDiscovery();
    showToast("Socratic intent diagnostic reset");
  });

  // ============================================================
  // OFF-DOCUMENT POSITIONING & SPLIT UTILITY LANE ENGINE
  // ============================================================
  function getAllPopovers() {
    return [blockDropdown, fontDropdown, colorPopover, linkPopover, statsPopover];
  }

  function isAnyPopoverOpen() {
    return getAllPopovers().some((p) => p && p.classList.contains("open"));
  }

  function releaseSplitUtilityLaneIfIdle() {
    const anyFloatingOpen =
      isAnyPopoverOpen() ||
      slashMenu.classList.contains("open") ||
      selectionPill.classList.contains("visible");
    if (!anyFloatingOpen) {
      document.body.classList.remove("split-utility-open");
      document.documentElement.style.removeProperty("--utility-lane-w");
    }
  }

  function positionOffDocument(el, anchorRect, preferredSide = "auto") {
    const margin = 12;
    const gap = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const elW = Math.max(el.offsetWidth || 220, 180);
    const elH = Math.max(el.offsetHeight || 120, 44);
    const splitOrGemini =
      document.body.classList.contains("split-active") ||
      document.body.classList.contains("gemini-open");

    if (vw >= 980) {
      if (splitOrGemini) {
        const laneW = Math.min(Math.max(elW, 224), 268);
        document.documentElement.style.setProperty("--utility-lane-w", `${laneW}px`);
        document.body.classList.add("split-utility-open");

        const left = margin;
        const desiredTop = anchorRect ? anchorRect.top : 84;
        const top = Math.max(76, Math.min(desiredTop, vh - elH - 18));
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
        return;
      }

      const docRect = docPage.getBoundingClientRect();
      const leftSpace = docRect.left - margin - gap;
      const rightSpace = vw - docRect.right - margin - gap;

      let side = preferredSide;
      if (side === "auto") {
        if (rightSpace >= elW && leftSpace >= elW) {
          side = anchorRect && anchorRect.left < docRect.left + docRect.width * 0.45 ? "left" : "right";
        } else if (rightSpace >= elW) {
          side = "right";
        } else if (leftSpace >= elW) {
          side = "left";
        } else {
          side = rightSpace >= leftSpace ? "right" : "left";
        }
      }

      let left;
      if (side === "left") {
        left = Math.max(margin, docRect.left - gap - elW);
      } else {
        left = Math.min(vw - elW - margin, docRect.right + gap);
      }

      let desiredTop = anchorRect ? anchorRect.top : 82;
      const bottomReserve = side === "right" ? 84 : 20;
      let top = Math.max(76, Math.min(desiredTop, vh - elH - bottomReserve));
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
      return;
    }

    // Mobile / tablet fallback
    const left = Math.max(margin, Math.min(vw - elW - margin, anchorRect ? anchorRect.left : margin));
    const top = Math.max(120, Math.min(vh - elH - 18, anchorRect ? anchorRect.bottom + 8 : 126));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  function closeAllPopovers(except = null) {
    getAllPopovers().forEach((pop) => {
      if (pop && pop !== except) {
        pop.classList.remove("open");
      }
    });
    if (except !== blockDropdown) blockSelectBtn.setAttribute("aria-expanded", "false");
    if (except !== fontDropdown) fontSelectBtn.setAttribute("aria-expanded", "false");
    releaseSplitUtilityLaneIfIdle();
  }

  function togglePopover(pop, triggerEl, preferredSide = "auto") {
    const willOpen = !pop.classList.contains("open");
    closeAllPopovers(willOpen ? pop : null);
    if (!willOpen) return false;
    hideHoverCardImmediate();
    pop.classList.add("open");
    positionOffDocument(pop, triggerEl ? triggerEl.getBoundingClientRect() : null, preferredSide);
    if (pop === blockDropdown) blockSelectBtn.setAttribute("aria-expanded", "true");
    if (pop === fontDropdown) fontSelectBtn.setAttribute("aria-expanded", "true");
    return true;
  }

  // ============================================================
  // TOOLBAR, DROPDOWNS & DOCUMENT FORMATTING
  // ============================================================
  function syncChecklists() {
    docContent.querySelectorAll(".doc-checklist-item").forEach((item) => {
      const cb = item.querySelector('input[type="checkbox"]');
      if (cb) item.classList.toggle("checked", cb.checked);
    });
  }

  function updateWordCount() {
    const raw = (docTitle.innerText + " " + docContent.innerText).trim();
    const words = raw ? raw.split(/\s+/).filter(Boolean).length : 0;
    const chars = raw.length;
    const mins = Math.max(1, Math.ceil(words / 220));
    wordCountLabel.textContent = `${words} ${words === 1 ? "word" : "words"}`;
    document.getElementById("statWords").textContent = String(words);
    document.getElementById("statChars").textContent = String(chars);
    document.getElementById("statRead").textContent = `${mins}m`;
  }

  function scheduleSave() {
    saveStatus.textContent = "Saving…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveStatus.textContent = "Saved";
    }, 550);
  }

  function syncBlockDropdownUI(tag) {
    const normalized = BLOCK_LABELS[tag] ? tag : "p";
    currentBlockFormat = normalized;
    blockSelectLabel.textContent = BLOCK_LABELS[normalized];
    styleBadge.textContent = normalized === "p" ? "Body" : BLOCK_LABELS[normalized].replace("Heading ", "H");
    blockDropdown.querySelectorAll(".dropdown-option").forEach((opt) => {
      const active = opt.dataset.block === normalized;
      opt.classList.toggle("active", active);
      opt.setAttribute("aria-selected", String(active));
    });
  }

  function syncFontDropdownUI(fontKey) {
    const normalized = FONT_LABELS[fontKey] ? fontKey : "sans";
    currentFontFamily = normalized;
    fontSelectLabel.textContent = FONT_LABELS[normalized];
    fontDropdown.querySelectorAll(".dropdown-option").forEach((opt) => {
      const active = opt.dataset.font === normalized;
      opt.classList.toggle("active", active);
      opt.setAttribute("aria-selected", String(active));
    });
    const stacks = {
      sans: '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      serif: '"Newsreader", Georgia, serif',
      mono: '"JetBrains Mono", ui-monospace, monospace'
    };
    document.documentElement.style.setProperty("--doc-font", stacks[normalized]);
  }

  function restoreEditorSelection() {
    if (!savedSelectionRange) return false;
    try {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedSelectionRange);
      return true;
    } catch (e) {
      return false;
    }
  }

  function updateToolbarActiveStates() {
    const cmds = ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList", "justifyLeft", "justifyCenter", "justifyRight"];
    cmds.forEach((cmd) => {
      let state = false;
      try { state = document.queryCommandState(cmd); } catch (e) {}
      toolbar.querySelectorAll(`[data-cmd="${cmd}"]`).forEach((b) => b.classList.toggle("active", state));
      selectionPill.querySelectorAll(`[data-sel-cmd="${cmd}"]`).forEach((b) => b.classList.toggle("active", state));
    });

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && docContent.contains(sel.anchorNode)) {
      let el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
      while (el && el !== docContent) {
        const tag = el.tagName ? el.tagName.toLowerCase() : "";
        if (BLOCK_LABELS[tag]) {
          syncBlockDropdownUI(tag);
          break;
        }
        el = el.parentElement;
      }
    }
  }

  function execDocCommand(cmd, val = null) {
    docContent.focus();
    restoreEditorSelection();
    try {
      document.execCommand(cmd, false, val);
    } catch (e) {}
    updateToolbarActiveStates();
    updateWordCount();
    scheduleSave();
  }

  expandToolsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const expanded = toolbar.classList.toggle("expanded");
    expandToolsBtn.setAttribute("aria-expanded", String(expanded));
    if (!expanded) closeAllPopovers();
  });

  toolbar.addEventListener("mousedown", (e) => {
    if (e.target.closest("button")) e.preventDefault();
  });

  toolbar.addEventListener("click", (e) => {
    const cmdBtn = e.target.closest("[data-cmd]");
    if (cmdBtn) {
      execDocCommand(cmdBtn.dataset.cmd);
    }
  });

  blockSelectBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePopover(blockDropdown, blockSelectBtn, "left");
  });

  fontSelectBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePopover(fontDropdown, fontSelectBtn, "left");
  });

  colorPopoverBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePopover(colorPopover, colorPopoverBtn, "left");
  });

  linkPopoverBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const opened = togglePopover(linkPopover, linkPopoverBtn, "left");
    if (opened) {
      requestAnimationFrame(() => {
        if (linkPopover.classList.contains("open")) linkUrlInput.focus();
      });
    }
  });

  wordCountBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    updateWordCount();
    togglePopover(statsPopover, wordCountBtn, "right");
  });

  blockDropdown.addEventListener("mousedown", (e) => e.preventDefault());
  blockDropdown.addEventListener("click", (e) => {
    const opt = e.target.closest(".dropdown-option[data-block]");
    if (!opt) return;
    const tag = opt.dataset.block;
    execDocCommand("formatBlock", `<${tag}>`);
    syncBlockDropdownUI(tag);
    closeAllPopovers();
  });

  fontDropdown.addEventListener("mousedown", (e) => e.preventDefault());
  fontDropdown.addEventListener("click", (e) => {
    const opt = e.target.closest(".dropdown-option[data-font]");
    if (!opt) return;
    syncFontDropdownUI(opt.dataset.font);
    closeAllPopovers();
    showToast(`Font changed to ${FONT_LABELS[opt.dataset.font]}`);
  });

  colorPopover.addEventListener("mousedown", (e) => e.preventDefault());
  colorPopover.addEventListener("click", (e) => {
    const sw = e.target.closest(".swatch");
    if (!sw) return;
    if (sw.dataset.fore) execDocCommand("foreColor", sw.dataset.fore);
    if (sw.dataset.hilite) execDocCommand("hiliteColor", sw.dataset.hilite);
    closeAllPopovers();
  });

  function applyLinkFromPopover() {
    let url = (linkUrlInput.value || "").trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    linkUrlInput.value = "";
    closeAllPopovers();
    execDocCommand("createLink", url);
    showToast("Link inserted");
  }

  applyLinkBtn.addEventListener("click", applyLinkFromPopover);
  linkUrlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyLinkFromPopover();
    }
  });

  focusModeBtn.addEventListener("click", () => {
    const on = document.body.classList.toggle("focus-mode");
    focusModeBtn.classList.toggle("active", on);
    focusModeBtn.setAttribute("aria-pressed", String(on));
    showToast(on ? "Focus mode enabled" : "Focus mode off");
  });

  function insertHtmlBlockAtCursor(html) {
    docContent.focus();
    restoreEditorSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && docContent.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.collapse(false);
      const frag = range.createContextualFragment(html);
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        const after = document.createRange();
        after.setStartAfter(last);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
        savedSelectionRange = after.cloneRange();
      }
    } else {
      docContent.insertAdjacentHTML("beforeend", html);
    }
    syncChecklists();
    updateWordCount();
    scheduleSave();
  }

  insertChecklistBtn.addEventListener("click", () => {
    insertHtmlBlockAtCursor('<div class="doc-checklist-item"><input type="checkbox" /><span class="check-text">New tender verification item</span></div>');
    showToast("Checklist item inserted");
  });

  insertCalloutBtn.addEventListener("click", () => {
    insertHtmlBlockAtCursor('<div class="doc-callout"><span class="doc-callout-icon" contenteditable="false">&#10022;</span><div><strong>Engineering Note:</strong> Add compliance clarification or Main Roads WA design note here.</div></div>');
    showToast("Callout block inserted");
  });

  insertDividerBtn.addEventListener("click", () => {
    insertHtmlBlockAtCursor("<hr />");
  });

  exportDocBtn.addEventListener("click", async () => {
    const text = `${docTitle.innerText.trim()}\n\n${docContent.innerText.trim()}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Tender text copied to clipboard");
    } catch (e) {
      showToast("Tender export prepared");
    }
  });

  // ============================================================
  // LIVE CONSTITUTIONAL LEVEL DETECTION & GEMINI SYNC
  // ============================================================
  function detectActiveSectionLevelFromNode(node) {
    if (!node || !docContent.contains(node)) return null;
    let el = node.nodeType === 1 ? node : node.parentElement;

    while (el && el !== docContent) {
      if (el.dataset && el.dataset.sectionLevel) {
        return {
          level: parseInt(el.dataset.sectionLevel, 10),
          topic: el.dataset.sectionTopic || el.dataset.topic || activeSectionTopic
        };
      }
      el = el.parentElement;
    }

    // Walk backward through previous siblings to find nearest heading
    let cursor = node.nodeType === 1 ? node : node.parentElement;
    while (cursor && cursor.parentElement !== docContent) {
      cursor = cursor.parentElement;
    }
    while (cursor) {
      if (cursor.dataset && cursor.dataset.sectionLevel) {
        return {
          level: parseInt(cursor.dataset.sectionLevel, 10),
          topic: cursor.dataset.sectionTopic || cursor.dataset.topic || activeSectionTopic
        };
      }
      cursor = cursor.previousElementSibling;
    }
    return null;
  }

  function setActiveConstLevel(level, topic = null) {
    const clamped = Math.max(1, Math.min(4, level || 1));
    const changed = clamped !== activeConstLevel || (topic && topic !== activeSectionTopic);
    activeConstLevel = clamped;
    if (topic) activeSectionTopic = topic;
    if (changed) syncGeminiConstitutionUI();
  }

  function getChipsForLevel(level) {
    if (level === 1) {
      return [
        { label: "Draft corridor context", prompt: "Draft corridor context & active transport summary for Walyalup Bridge" },
        { label: "Add heritage details", prompt: "Add Whadjuk Noongar Waugyl & Naval Store heritage integration details" },
        { label: "Summarize tender", prompt: "Summarize the Swan River Crossings tender submission" }
      ];
    }
    if (level === 2) {
      return [
        { label: "Compare marine staging (A/B/C)", prompt: "Compare marine construction staging Options A, B, and C for Swan River Crossings" },
        { label: "Check AS 5100.2 collision", prompt: "Compare pier protection options under AS 5100.2 vessel collision provisions" }
      ];
    }
    if (level === 3) {
      return [
        { label: "Challenge structural thesis (AS 5100)", prompt: "Challenge my extradosed box-girder and Tamala Limestone piling approach against AS 5100" },
        { label: "Draft piling section (test L3 guard)", prompt: "Write the entire extradosed structural piling section from scratch" },
        { label: "Polish selected text", prompt: "Refine and tighten my selected structural engineering draft" }
      ];
    }
    return [
      { label: `Audit ${TENDER.price.d8} vs Excel (read-only)`, prompt: `Audit the ${TENDER.price.d8} tender price and ${TENDER.price.d7} risk reserve against MRWA-SRC-BUD-2026.xlsx` },
      { label: "Rewrite CapEx section (test L4 lock)", prompt: "Rewrite the commercial budget section and adjust the contingency figure" },
      { label: "Open Finance Excel", action: "open-excel" }
    ];
  }

  function syncGeminiConstitutionUI() {
    const a = AUTHORITY_LEVELS[activeConstLevel] || AUTHORITY_LEVELS[1];
    geminiConstBar.classList.remove("l3", "l4");
    if (activeConstLevel === 3) geminiConstBar.classList.add("l3");
    if (activeConstLevel === 4) geminiConstBar.classList.add("l4");

    geminiConstText.textContent = a.geminiModeLabel;
    geminiConstBars.innerHTML = [1, 2, 3, 4]
      .map((i) => `<span class="agency-bar-seg${i <= activeConstLevel ? " on" : ""}"></span>`)
      .join("");
    promptInput.placeholder = a.geminiPlaceholder;

    if (activeConstLevel === 4) {
      selRefineLabel.textContent = "Audit vs Excel";
    } else if (activeConstLevel === 3) {
      selRefineLabel.textContent = "Challenge";
    } else {
      selRefineLabel.textContent = "Refine";
    }

    const chips = getChipsForLevel(activeConstLevel);
    chipsContainer.innerHTML = chips.map((c) => {
      if (c.action) {
        return `<button type="button" class="chip" data-chip-action="${escapeHtml(c.action)}">${escapeHtml(c.label)}</button>`;
      }
      return `<button type="button" class="chip" data-prompt="${escapeHtml(c.prompt)}">${escapeHtml(c.label)}</button>`;
    }).join("");

    // Grounded source badge in Gemini header
    const topicInfo = TOPIC_MAP[activeSectionTopic];
    if (topicInfo && topicInfo.docIds && topicInfo.docIds.length) {
      const firstDoc = SOURCE_DOCS[topicInfo.docIds[0]];
      if (firstDoc) {
        geminiSourceBadge.textContent = `Bound: ${firstDoc.shortLabel}`;
        geminiSourceBadge.classList.add("active");
      }
    }
  }

  // Clicking a constitutional level pill on any heading switches active level & opens Gemini
  docContent.addEventListener("click", (e) => {
    const constPill = e.target.closest(".const-level-pill[data-const-jump]");
    if (constPill) {
      e.preventDefault();
      e.stopPropagation();
      const lvl = parseInt(constPill.dataset.constJump, 10);
      const heading = constPill.closest(".tech-heading");
      setActiveConstLevel(lvl, heading ? heading.dataset.topic : activeSectionTopic);
      setGeminiExpanded(true);
      showToast(`${AUTHORITY_LEVELS[lvl].short} guardrail active in VerifAI`);
      return;
    }

    // Checklist click sync
    if (e.target.matches('.doc-checklist-item input[type="checkbox"]')) {
      syncChecklists();
      scheduleSave();
      return;
    }

    // Citation chip click -> open Split View to exact clause / Excel cell
    const citeChip = e.target.closest(".cite-chip");
    if (citeChip) {
      e.preventDefault();
      e.stopPropagation();
      hideHoverCardImmediate();
      openSourcePane(citeChip.dataset.docId, citeChip.dataset.clause || null);
      return;
    }

    // Verify mode click on AI segment focuses it in Verify pane
    if (document.body.classList.contains("verify-mode")) {
      const seg = e.target.closest(".ai-segment[data-ai-id]");
      if (seg) {
        activeVerifySegId = seg.dataset.aiId;
        renderReviewPane();
        highlightActiveVerifySegment();
      }
    }
  });

  // ============================================================
  // SELECTION PILL & SLASH COMMAND MENU (OFF-DOCUMENT)
  // ============================================================
  function hideSelectionPill() {
    selectionPill.classList.remove("visible");
    releaseSplitUtilityLaneIfIdle();
  }

  function updateSelectionTracking() {
    if (currentAppView !== "document") return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!docContent.contains(range.commonAncestorContainer)) return;

    savedSelectionRange = range.cloneRange();
    const detected = detectActiveSectionLevelFromNode(range.startContainer);
    if (detected) setActiveConstLevel(detected.level, detected.topic);

    updateToolbarActiveStates();

    const text = sel.toString().trim();
    if (text.length >= 2 && !slashOpen && !isAnyPopoverOpen()) {
      const rect = range.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        hideHoverCardImmediate();
        selectionPill.classList.add("visible");
        positionOffDocument(selectionPill, rect, "left");
      }
    } else {
      hideSelectionPill();
    }
  }

  document.addEventListener("selectionchange", updateSelectionTracking);

  selectionPill.addEventListener("mousedown", (e) => e.preventDefault());
  selectionPill.addEventListener("click", (e) => {
    const cmdBtn = e.target.closest("[data-sel-cmd]");
    if (cmdBtn) {
      execDocCommand(cmdBtn.dataset.selCmd);
      return;
    }
  });

  selHighlightBtn.addEventListener("click", () => {
    execDocCommand("hiliteColor", "#fef08a");
    hideSelectionPill();
  });

  selLinkBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    hideSelectionPill();
    const opened = togglePopover(linkPopover, linkPopoverBtn, "left");
    if (opened) {
      requestAnimationFrame(() => {
        if (linkPopover.classList.contains("open")) linkUrlInput.focus();
      });
    }
  });

  selRefineBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && docContent.contains(sel.anchorNode)) {
      const text = sel.toString().trim();
      if (text) {
        selectedTextContext = text;
        geminiSelectionRange = sel.getRangeAt(0).cloneRange();
        const detected = detectActiveSectionLevelFromNode(sel.anchorNode);
        if (detected) setActiveConstLevel(detected.level, detected.topic);
        contextBadgeText.textContent = text.length > 26 ? `${text.slice(0, 26)}…` : text;
        contextBadge.classList.add("active");
      }
    }
    hideSelectionPill();
    setGeminiExpanded(true);
    promptInput.focus();
  });

  clearContextBtn.addEventListener("click", () => {
    selectedTextContext = "";
    geminiSelectionRange = null;
    contextBadge.classList.remove("active");
  });

  // Slash Menu
  function isSlashTriggerContext(node, offset) {
    if (!node || node.nodeType !== Node.TEXT_NODE) return false;
    const before = node.textContent.slice(0, offset);
    if (!before.endsWith("/")) return false;
    if (before.length === 1) return true;
    return /\s$/.test(before.slice(0, -1));
  }

  function openSlashMenu(rect) {
    slashOpen = true;
    slashSelectedIndex = 0;
    updateSlashSelection();
    hideSelectionPill();
    hideHoverCardImmediate();
    slashMenu.classList.add("open");
    positionOffDocument(slashMenu, rect, "left");
  }

  function closeSlashMenu() {
    slashOpen = false;
    slashMenu.classList.remove("open");
    releaseSplitUtilityLaneIfIdle();
  }

  function updateSlashSelection() {
    const items = Array.from(slashMenu.querySelectorAll(".slash-item"));
    items.forEach((item, idx) => item.classList.toggle("selected", idx === slashSelectedIndex));
  }

  function executeSlashCommand(cmd) {
    // Remove the trigger '/' character cleanly
    if (slashTriggerNode && slashTriggerNode.nodeType === Node.TEXT_NODE) {
      const txt = slashTriggerNode.textContent;
      const pos = Math.max(0, slashTriggerOffset - 1);
      if (txt[pos] === "/") {
        slashTriggerNode.textContent = txt.slice(0, pos) + txt.slice(pos + 1);
        const range = document.createRange();
        range.setStart(slashTriggerNode, pos);
        range.collapse(true);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        savedSelectionRange = range.cloneRange();
      }
    }
    closeSlashMenu();

    switch (cmd) {
      case "h1": execDocCommand("formatBlock", "<h1>"); syncBlockDropdownUI("h1"); break;
      case "h2": execDocCommand("formatBlock", "<h2>"); syncBlockDropdownUI("h2"); break;
      case "ul": execDocCommand("insertUnorderedList"); break;
      case "checklist":
        insertHtmlBlockAtCursor('<div class="doc-checklist-item"><input type="checkbox" /><span class="check-text">New tender verification item</span></div>');
        break;
      case "quote": execDocCommand("formatBlock", "<blockquote>"); syncBlockDropdownUI("blockquote"); break;
      case "callout":
        insertHtmlBlockAtCursor('<div class="doc-callout"><span class="doc-callout-icon" contenteditable="false">&#10022;</span><div><strong>Engineering Note:</strong> Add tender compliance note here.</div></div>');
        break;
      case "divider": insertHtmlBlockAtCursor("<hr />"); break;
      case "gemini":
        setGeminiExpanded(true);
        promptInput.focus();
        break;
    }
  }

  slashMenu.addEventListener("mousedown", (e) => e.preventDefault());
  slashMenu.addEventListener("click", (e) => {
    e.stopPropagation();
    const item = e.target.closest(".slash-item[data-slash]");
    if (!item) return;
    executeSlashCommand(item.dataset.slash);
  });

  docContent.addEventListener("input", (e) => {
    if (e.target.closest && e.target.closest("[data-part-edit]")) { syncPageCount(); return; }
    updateWordCount();
    scheduleSave();

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      if (isSlashTriggerContext(range.startContainer, range.startOffset)) {
        slashTriggerNode = range.startContainer;
        slashTriggerOffset = range.startOffset;
        const rect = range.getBoundingClientRect();
        openSlashMenu(rect.height ? rect : docPage.getBoundingClientRect());
      } else if (slashOpen) {
        closeSlashMenu();
      }
    }
  });

  docTitle.addEventListener("input", () => {
    updateWordCount();
    scheduleSave();
  });

  // Checklist Enter key behavior & Slash keyboard navigation
  docContent.addEventListener("keydown", (e) => {
    if (slashOpen) {
      const items = Array.from(slashMenu.querySelectorAll(".slash-item"));
      if (e.key === "ArrowDown") {
        e.preventDefault();
        slashSelectedIndex = (slashSelectedIndex + 1) % items.length;
        updateSlashSelection();
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        slashSelectedIndex = (slashSelectedIndex - 1 + items.length) % items.length;
        updateSlashSelection();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (items[slashSelectedIndex]) executeSlashCommand(items[slashSelectedIndex].dataset.slash);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        closeSlashMenu();
        return;
      }
    }

    if (e.key === "Enter") {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
        const checkItem = node ? node.closest(".doc-checklist-item") : null;
        if (checkItem) {
          e.preventDefault();
          const newItem = document.createElement("div");
          newItem.className = "doc-checklist-item";
          newItem.innerHTML = '<input type="checkbox" /><span class="check-text">&nbsp;</span>';
          checkItem.insertAdjacentElement("afterend", newItem);
          const span = newItem.querySelector(".check-text");
          const range = document.createRange();
          range.selectNodeContents(span);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
          savedSelectionRange = range.cloneRange();
        }
      }
    }
  });

  // ============================================================
  // HOVER OVERLAY CARDS (OFF-DOCUMENT) & SPLIT-VIEW INLINE BANNER
  // ============================================================
  function hideHoverCardImmediate() {
    clearTimeout(hoverOpenTimer);
    clearTimeout(hoverCloseTimer);
    hoverOverlayCard.classList.remove("open");
    paneHoverBanner.classList.remove("open");
    hoverTriggerEl = null;
  }

  function scheduleHoverClose() {
    clearTimeout(hoverOpenTimer);
    clearTimeout(hoverCloseTimer);
    hoverCloseTimer = setTimeout(() => {
      hoverOverlayCard.classList.remove("open");
      paneHoverBanner.classList.remove("open");
      hoverTriggerEl = null;
    }, 240);
  }

  function resolveExcelCell(doc, clauseId) {
    if (!doc || doc.kind !== "excel") return { row: 8, col: "D" };
    if (clauseId) {
      const clause = (doc.clauses || []).find((c) => c.id === clauseId);
      if (clause && clause.row && clause.col) return { row: clause.row, col: clause.col };
    }
    return { row: 8, col: "D" };
  }

  // A public source links to the page it was read from.
  function sourceLinkHtml(clause) {
    if (!clause || !clause.url) return "";
    const host = clause.url.replace(/^https?:\/\//, "").split("/")[0];
    return `<a class="source-link" href="${escapeHtml(clause.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(host)} ↗</a>`;
  }

  function buildCitationPreviewHtml(docId, clauseId) {
    const doc = SOURCE_DOCS[docId];
    if (!doc) return "";
    const clause = clauseId ? findClause(docId, clauseId) : (doc.clauses || [])[0];
    const missing = Boolean(clauseId) && !clause;
    const kindBadge =
      doc.kind === "excel"
        ? '<span class="wf-badge excel">Finance Excel</span>'
        : doc.kind === "standard"
        ? '<span class="wf-badge std">Australian Standard</span>'
        : doc.kind === "public"
        ? '<span class="wf-badge public">Public source</span>'
        : '<span class="wf-badge internal">Internal Tender Spec</span>';

    let bodyHtml = "";
    if (doc.kind === "excel" && clause) {
      bodyHtml = `
        <div class="excel-mini-preview">
          <div class="excel-mini-row"><span>Sheet</span><span>${escapeHtml(doc.sheetName)}</span></div>
          <div class="excel-mini-row"><span>Cell ${escapeHtml(clause.ref)}</span><span class="excel-mini-val">${escapeHtml(clause.value || "")}</span></div>
          <div class="excel-mini-row"><span>Formula</span><span style="font-family:'JetBrains Mono',monospace;">${escapeHtml(clause.formula || "")}</span></div>
        </div>
      `;
    } else if (clause) {
      bodyHtml = `<div class="hoc-excerpt ${doc.kind === "standard" ? "std" : ""}">${escapeHtml(clause.text)}</div>${sourceLinkHtml(clause)}`;
    } else if (missing) {
      bodyHtml = `<div class="hoc-excerpt missing"><strong>Not found in source.</strong> ${escapeHtml(missingClauseNote(doc, clauseId))}</div>`;
    }

    return `
      <div class="hoc-header">
        ${kindBadge}
        <span class="hoc-meta">${escapeHtml(doc.revision)}</span>
      </div>
      <div class="hoc-title">${escapeHtml(doc.code)}${clause ? ` · ${escapeHtml(clause.ref)}` : (missing ? ` · ${escapeHtml(claimedRef(clauseId))}` : "")}</div>
      ${bodyHtml}
      <div class="hoc-footer">
        <span class="hoc-meta">${escapeHtml(doc.owner)}</span>
        <button type="button" class="wf-inline-btn primary" data-hoc-open-doc="${escapeHtml(doc.id)}" data-hoc-clause="${escapeHtml(clause ? clause.id : "")}">
          Open in Split View &rarr;
        </button>
      </div>
    `;
  }

  function buildTopicPreviewHtml(topicKey) {
    const topic = TOPIC_MAP[topicKey];
    if (!topic) return "";
    const a = AUTHORITY_LEVELS[topic.level] || AUTHORITY_LEVELS[1];
    const rows = topic.docIds.map((id) => {
      const d = SOURCE_DOCS[id];
      if (!d) return "";
      const tag = d.kind === "excel" ? "Excel" : (d.kind === "standard" ? "AU Standard" : "Internal Spec");
      return `
        <div class="hoc-doc-row">
          <div class="hoc-doc-row-top">
            <span class="hoc-doc-name">${escapeHtml(d.code)}</span>
            <span class="wf-badge ${d.kind === "excel" ? "excel" : (d.kind === "standard" ? "std" : "internal")}">${tag}</span>
          </div>
          <div class="hoc-doc-desc">${escapeHtml(d.title)}</div>
          <div>
            <button type="button" class="wf-inline-btn primary" data-hoc-open-doc="${escapeHtml(d.id)}" data-hoc-clause="">
              Open Side-by-Side &rarr;
            </button>
          </div>
        </div>
      `;
    }).join("");

    return `
      <div class="hoc-header">
        <span class="wf-badge ${topic.level === 4 ? "locked" : (topic.level === 3 ? "std" : "const")}">${escapeHtml(a.short)}</span>
        ${renderAgencyBarsHtml(topic.level, true)}
      </div>
      <div class="hoc-title">${escapeHtml(topic.heading)}</div>
      <div class="hoc-meta" style="margin-bottom:6px;">${escapeHtml(topic.summary)}</div>
      <div class="hoc-doc-list">${rows}</div>
    `;
  }

  function showHoverPreview(targetEl, type) {
    if (isAnyPopoverOpen() || slashOpen || selectionPill.classList.contains("visible")) return;
    if (document.body.classList.contains("split-active")) {
      // Zero-overlap in Split View: dock preview into inline #paneHoverBanner inside #sourcePane
      let title = "";
      let summary = "";
      let docId = "";
      let clauseId = "";
      if (type === "cite") {
        docId = targetEl.dataset.docId;
        clauseId = targetEl.dataset.clause || "";
        const doc = SOURCE_DOCS[docId];
        const clause = doc && (doc.clauses || []).find((c) => c.id === clauseId);
        if (!doc) return;
        const missing = Boolean(clauseId) && !clause;
        title = `${doc.code}${clause ? " · " + clause.ref : (missing ? " · " + claimedRef(clauseId) : "")}`;
        summary = clause ? clause.text : (missing ? `Not found in source. ${missingClauseNote(doc, clauseId)}` : doc.summary);
      } else {
        const topic = TOPIC_MAP[targetEl.dataset.topic];
        if (!topic) return;
        docId = topic.docIds[0];
        title = `${topic.heading} (L${topic.level})`;
        summary = topic.summary;
      }
      paneHoverBanner.innerHTML = `
        <div class="pane-hover-banner-top">
          <strong>${escapeHtml(title)}</strong>
          <button type="button" class="wf-inline-btn primary" data-hoc-open-doc="${escapeHtml(docId)}" data-hoc-clause="${escapeHtml(clauseId)}">Jump to Source</button>
        </div>
        <div class="pane-hover-banner-text">${escapeHtml(summary)}</div>
      `;
      paneHoverBanner.classList.add("open");
      return;
    }

    const html =
      type === "cite"
        ? buildCitationPreviewHtml(targetEl.dataset.docId, targetEl.dataset.clause)
        : buildTopicPreviewHtml(targetEl.dataset.topic);
    if (!html) return;

    hoverTriggerEl = targetEl;
    hoverOverlayCard.innerHTML = html;
    hoverOverlayCard.classList.add("open");
    positionOffDocument(hoverOverlayCard, targetEl.getBoundingClientRect(), "right");
  }

  docContent.addEventListener("mouseover", (e) => {
    const cite = e.target.closest(".cite-chip");
    const heading = !cite ? e.target.closest(".tech-heading[data-topic]") : null;
    const target = cite || heading;
    if (!target) return;
    if (hoverTriggerEl === target && hoverOverlayCard.classList.contains("open")) {
      clearTimeout(hoverCloseTimer);
      return;
    }
    clearTimeout(hoverCloseTimer);
    clearTimeout(hoverOpenTimer);
    hoverOpenTimer = setTimeout(() => {
      showHoverPreview(target, cite ? "cite" : "topic");
    }, 150);
  });

  docContent.addEventListener("mouseout", (e) => {
    const leaving = e.target.closest(".cite-chip, .tech-heading[data-topic]");
    if (!leaving) return;
    if (e.relatedTarget && (leaving.contains(e.relatedTarget) || hoverOverlayCard.contains(e.relatedTarget))) return;
    scheduleHoverClose();
  });

  // Keyboard: focusing a reference number shows its source, and Enter or Space opens it.
  docContent.addEventListener("focusin", (e) => {
    const cite = e.target.closest(".cite-ref");
    if (!cite || !cite.matches(":focus-visible")) return;
    clearTimeout(hoverCloseTimer);
    showHoverPreview(cite, "cite");
  });
  docContent.addEventListener("focusout", (e) => {
    if (e.target.closest(".cite-ref")) scheduleHoverClose();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const target = e.target.closest && e.target.closest(".cite-ref, [data-ref-open]");
    if (!target) return;
    e.preventDefault();
    target.click();
  });
  if (docPage && typeof ResizeObserver === "function") new ResizeObserver(fitDocPages).observe(docPage);
  window.addEventListener("resize", fitDocPages);

  const docReferences = document.getElementById("docReferences");
  if (docReferences) {
    docReferences.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const row = e.target.closest("[data-ref-open]");
      if (row) openSourcePane(row.dataset.docId, row.dataset.clause || null);
    });
  }

  let provAnchor = null;

  function positionProvCard() {
    if (!provAnchor || !provAnchor.isConnected) { hideProvCard(); return; }
    const r = provAnchor.getBoundingClientRect();
    const w = provCard.offsetWidth;
    const h = provCard.offsetHeight;
    const left = Math.min(Math.max(12, r.right - w), window.innerWidth - w - 12);
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 8);
    provCard.style.left = `${Math.round(left)}px`;
    provCard.style.top = `${Math.round(top)}px`;
  }

  function showProvCard(anchor) {
    if (!provCard) return;
    provAnchor = anchor;
    provCard.innerHTML = provCardHtml(anchor.dataset.provKey);
    provCard.hidden = false;
    positionProvCard();
  }

  function hideProvCard() {
    provAnchor = null;
    if (provCard) provCard.hidden = true;
  }

  docContent.addEventListener("mouseover", (e) => {
    const prov = e.target.closest(".sec-prov");
    if (prov && prov !== provAnchor) showProvCard(prov);
  });
  docContent.addEventListener("mouseout", (e) => {
    const prov = e.target.closest(".sec-prov");
    if (prov && !(e.relatedTarget && prov.contains(e.relatedTarget))) hideProvCard();
  });
  docContent.addEventListener("focusin", (e) => {
    const prov = e.target.closest(".sec-prov");
    if (prov) showProvCard(prov);
  });
  docContent.addEventListener("focusout", (e) => {
    if (e.target.closest(".sec-prov")) hideProvCard();
  });
  window.addEventListener("scroll", () => { if (provAnchor) positionProvCard(); }, { passive: true });

  hoverOverlayCard.addEventListener("mouseenter", () => clearTimeout(hoverCloseTimer));
  hoverOverlayCard.addEventListener("mouseleave", () => scheduleHoverClose());

  function handleOpenSourceClick(e) {
    const btn = e.target.closest("[data-hoc-open-doc]");
    if (!btn) return;
    e.stopPropagation();
    const docId = btn.dataset.hocOpenDoc;
    const clauseId = btn.dataset.hocClause || null;
    hideHoverCardImmediate();
    openSourcePane(docId, clauseId);
  }

  hoverOverlayCard.addEventListener("click", handleOpenSourceClick);
  paneHoverBanner.addEventListener("click", handleOpenSourceClick);

  // ============================================================
  // RIGHT SPLIT-VIEW INSPECTOR (VERIFY · SOURCES · SIGN-OFF)
  // ============================================================
  function getAiSegments() {
    return Array.from(docContent.querySelectorAll(".ai-segment[data-ai-id]"));
  }

  function updateVerifyModeBodyClass() {
    const isVerify = document.body.classList.contains("split-active") && activePaneMode === "verify";
    document.body.classList.toggle("verify-mode", isVerify);
    if (!isVerify) {
      docContent.querySelectorAll(".ai-segment.review-focus").forEach((s) => s.classList.remove("review-focus"));
    }
  }

  function openInspector(mode = "sources", docId = null, clauseId = null) {
    activePaneMode = mode;
    if (docId && SOURCE_DOCS[docId]) {
      activeSourceDocId = docId;
      activeSourceClauseId = clauseId;
      if (SOURCE_DOCS[docId].kind === "excel") {
        activeExcelCell = resolveExcelCell(SOURCE_DOCS[docId], clauseId);
      }
    }

    document.body.classList.add("split-active");
    sourcePane.setAttribute("aria-hidden", "false");
    openSourcesBtn.classList.add("active");
    openSourcesBtn.setAttribute("aria-pressed", "true");
    hideHoverCardImmediate();

    paneModeSwitch.querySelectorAll("[data-pane-mode]").forEach((btn) => {
      const on = btn.dataset.paneMode === mode;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", String(on));
    });

    sourceTabs.classList.toggle("hidden", mode !== "sources");
    updateVerifyModeBodyClass();

    if (mode === "sources") {
      renderSourceTabs();
      renderSourcePaneBody();
    } else if (mode === "verify") {
      const segs = getAiSegments();
      if (!activeVerifySegId || !segs.some((s) => s.dataset.aiId === activeVerifySegId)) {
        const firstUnverified = segs.find((s) => s.dataset.aiStatus !== "verified");
        activeVerifySegId = (firstUnverified || segs[0] || {}).dataset?.aiId || null;
      }
      renderReviewPane();
      highlightActiveVerifySegment();
    } else if (mode === "signoff") {
      renderSignoffPane();
    }

    syncGeminiHeightVar();
  }

  function openSourcePane(docId, clauseId = null) {
    openInspector("sources", docId || activeSourceDocId, clauseId);
  }

  function closeSourcePane() {
    document.body.classList.remove("split-active");
    document.body.classList.remove("verify-mode");
    sourcePane.setAttribute("aria-hidden", "true");
    openSourcesBtn.classList.remove("active");
    openSourcesBtn.setAttribute("aria-pressed", "false");
    paneHoverBanner.classList.remove("open");
    docContent.querySelectorAll(".ai-segment.review-focus").forEach((s) => s.classList.remove("review-focus"));
    releaseSplitUtilityLaneIfIdle();
  }

  function renderSourceTabs() {
    sourceTabs.innerHTML = Object.values(SOURCE_DOCS).map((doc) => {
      const active = doc.id === activeSourceDocId ? " active" : "";
      const kindCls = doc.kind === "excel" ? " excel-tab" : (doc.kind === "standard" ? " std-tab" : "");
      return `
        <button type="button" class="source-tab${kindCls}${active}" role="tab" aria-selected="${doc.id === activeSourceDocId}" data-tab-doc="${escapeHtml(doc.id)}">
          ${escapeHtml(doc.shortLabel)}
        </button>
      `;
    }).join("");
  }

  function getExcelCellFormula(doc, rowNum, colLetter) {
    const rowObj = (doc.excelRows || []).find((r) => r.row === rowNum);
    if (!rowObj) return "";
    if (rowObj.formula && rowObj.formula[colLetter]) return rowObj.formula[colLetter];
    const colDef = (doc.excelColumns || []).find((c) => c.letter === colLetter);
    return colDef ? String(rowObj[colDef.key] || "") : "";
  }

  function getExcelCellDisplay(doc, rowNum, colLetter) {
    const rowObj = (doc.excelRows || []).find((r) => r.row === rowNum);
    const colDef = (doc.excelColumns || []).find((c) => c.letter === colLetter);
    if (!rowObj || !colDef) return { value: "", pkg: "", code: "" };
    return { value: String(rowObj[colDef.key] || ""), pkg: rowObj.pkg, code: rowObj.code };
  }

  function renderExcelSheetHtml(doc, cellRef, compact = false) {
    const selRow = cellRef ? cellRef.row : 8;
    const selCol = cellRef ? cellRef.col : "D";
    const cellCode = `${selCol}${selRow}`;
    const formula = getExcelCellFormula(doc, selRow, selCol);
    const info = getExcelCellDisplay(doc, selRow, selCol);

    const headCols = doc.excelColumns.map((c) =>
      `<th class="${c.num ? "num" : ""}">${c.letter} · ${escapeHtml(c.label)}</th>`
    ).join("");

    const bodyRows = doc.excelRows.map((r) => {
      const isActiveRow = r.row === selRow;
      const trCls = `${r.isTotal ? "excel-row-total" : ""} ${isActiveRow ? "excel-row-active" : ""}`.trim();
      const cells = doc.excelColumns.map((c) => {
        const isCellActive = isActiveRow && c.letter === selCol;
        return `<td class="${c.num ? "num" : ""} ${isCellActive ? "excel-cell-active" : ""}" data-excel-doc="${escapeHtml(doc.id)}" data-excel-row="${r.row}" data-excel-col="${c.letter}">${escapeHtml(r[c.key])}</td>`;
      }).join("");
      return `<tr class="${trCls}"><td class="row-num">${r.row}</td>${cells}</tr>`;
    }).join("");

    return `
      <div class="excel-sheet-card" data-excel-card="${escapeHtml(doc.id)}">
        <div class="excel-formula-bar">
          <span class="excel-cell-ref" data-excel-active-ref>${escapeHtml(cellCode)}</span>
          <span class="excel-fx">fx</span>
          <span class="excel-formula-text" data-excel-active-fx>${escapeHtml(formula)}</span>
        </div>
        <div class="excel-table-scroll">
          <table class="excel-table" aria-label="${escapeHtml(doc.title)}">
            <thead>
              <tr><th>#</th>${headCols}</tr>
            </thead>
            <tbody>${bodyRows}</tbody>
          </table>
        </div>
        <div class="excel-sheet-footer">
          <span class="excel-sheet-tab">${escapeHtml(doc.sheetName)}</span>
          ${document.body.classList.contains("product") ? `
          <span class="excel-readonly">${LOCK_SVG} Read-only · Finance owns this workbook. AI checks the sums but can't change them.</span>` : `
          <div class="verify-actions-row">
            <button type="button" class="wf-inline-btn" data-cite-excel="${escapeHtml(doc.id)}" data-cite-row="${selRow}" data-cite-col="${selCol}">
              Cite Cell ${escapeHtml(cellCode)}
            </button>
            ${!compact ? `
            <button type="button" class="wf-inline-btn success" data-insert-excel="${escapeHtml(doc.id)}" data-cite-row="${selRow}" data-cite-col="${selCol}">
              Insert ${escapeHtml(info.value)} &amp; Cite
            </button>` : ""}
          </div>`}
        </div>
      </div>
    `;
  }

  function renderSourcePaneBody() {
    const doc = SOURCE_DOCS[activeSourceDocId];
    if (!doc) return;

    const badgeCls = doc.kind === "excel" ? "excel" : (doc.kind === "standard" ? "std" : (doc.kind === "public" ? "public" : "internal"));
    const badgeText = doc.kind === "excel" ? "Organisation Excel Table" : (doc.kind === "standard" ? "Australian Standard" : (doc.kind === "public" ? "Public sources" : "Internal Tender Spec"));

    let contentHtml = `
      <div class="source-doc-banner">
        <div class="source-doc-banner-top">
          <span class="wf-badge ${badgeCls}">${badgeText}</span>
          <span class="hoc-meta">${escapeHtml(doc.revision)}</span>
        </div>
        <div class="source-doc-name">${escapeHtml(doc.code)} — ${escapeHtml(doc.title)}</div>
        <div class="source-doc-meta">
          <span>Owner: ${escapeHtml(doc.owner)}</span>
          ${doc.standardRef ? `<span>Ref: ${escapeHtml(doc.standardRef)}</span>` : ""}
        </div>
        ${doc.filePath ? `<div class="excel-path-bar">${escapeHtml(doc.filePath)}</div>` : ""}
      </div>
    `;

    if (doc.kind === "excel") {
      contentHtml += renderExcelSheetHtml(doc, activeExcelCell, false);
    }

    // In the product the Tender Doc is a review surface, so sources are read here, never pasted in.
    const readOnly = document.body.classList.contains("product");
    contentHtml += (doc.clauses || []).map((cl) => {
      const isHi = activeSourceClauseId && cl.id === activeSourceClauseId;
      return `
        <div class="source-clause${isHi ? " highlighted" : ""}" data-clause-card="${escapeHtml(cl.id)}">
          <div class="source-clause-head">
            <span class="source-clause-ref">${escapeHtml(cl.ref)}</span>
            <span class="hoc-meta">${escapeHtml(cl.citeLabel)}</span>
          </div>
          <div class="source-clause-title">${escapeHtml(cl.title)}</div>
          <div class="source-clause-text">${escapeHtml(cl.text)}</div>
          ${sourceLinkHtml(cl)}
          ${readOnly ? "" : `<div class="source-clause-actions">
            <button type="button" class="wf-inline-btn" data-cite-doc="${escapeHtml(doc.id)}" data-cite-clause="${escapeHtml(cl.id)}">
              Cite in Tender
            </button>
            <button type="button" class="wf-inline-btn primary" data-quote-doc="${escapeHtml(doc.id)}" data-quote-clause="${escapeHtml(cl.id)}">
              Insert Quote &amp; Cite
            </button>
          </div>`}
        </div>
      `;
    }).join("");

    sourcePaneBody.innerHTML = contentHtml;

    if (activeSourceClauseId && doc.kind !== "excel") {
      const target = sourcePaneBody.querySelector(`[data-clause-card="${activeSourceClauseId}"]`);
      if (target) target.scrollIntoView({ behavior: MOTION ? "smooth" : "auto", block: "nearest" });
    } else {
      sourcePaneBody.scrollTop = 0;
    }
  }

  function insertCitationChipIntoDoc(doc, citeLabel, clauseId, prefixText = "") {
    // The product's Tender Doc is read-only: nothing may write into it, sealed or not.
    if (document.body.classList.contains("product")) return;
    const kind = doc.kind || "internal";
    const chipHtml = `${prefixText ? escapeHtml(prefixText) + " " : ""}<span class="cite-chip" contenteditable="false" data-kind="${escapeHtml(kind)}" data-doc-id="${escapeHtml(doc.id)}" data-clause="${escapeHtml(clauseId || "")}">${escapeHtml(citeLabel)}</span>&nbsp;`;

    docContent.focus();
    if (savedSelectionRange && docContent.contains(savedSelectionRange.commonAncestorContainer)) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedSelectionRange);
      const range = sel.getRangeAt(0);
      range.collapse(false);
      const frag = range.createContextualFragment(chipHtml);
      const last = frag.lastChild;
      range.insertNode(frag);
      if (last) {
        const after = document.createRange();
        after.setStartAfter(last);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
        savedSelectionRange = after.cloneRange();
      }
    } else {
      const lastP = docContent.querySelector("p:last-of-type");
      if (lastP) lastP.insertAdjacentHTML("beforeend", " " + chipHtml);
      else docContent.insertAdjacentHTML("beforeend", `<p>${chipHtml}</p>`);
    }
    updateWordCount();
    scheduleSave();
    showToast(`Cited ${citeLabel}`);
  }

  // ============================================================
  // GUIDED VERIFY & SIGN-OFF INSPECTOR MODES
  // ============================================================
  function highlightActiveVerifySegment() {
    const segs = getAiSegments();
    segs.forEach((s) => {
      const match = s.dataset.aiId === activeVerifySegId;
      s.classList.toggle("review-focus", match);
      if (match) s.scrollIntoView({ behavior: MOTION ? "smooth" : "auto", block: "center" });
    });
  }

  function refreshWorkflowUI() {
    const total = PASSAGE_KEYS.length;
    const approved = PASSAGE_KEYS.filter((k) => session.passages[k].approval).length;
    const remaining = total - approved;
    const done = {
      drafted: PASSAGE_KEYS.every((k) => session.passages[k].draftedAt),
      reviewed: remaining === 0,
      sent: Boolean(session.sentAt),
      signed: Boolean(session.managerApproval || auditRecord)
    };
    // A. Chen sees the draft only once Jordan has sent it.
    document.body.classList.toggle("tender-sent", done.sent);

    aiVerifyStatusText.innerHTML = remaining === 0
      ? `&#10003; ${approved}/${total} approved`
      : `${approved}/${total} approved`;
    aiVerifyStatusBtn.classList.toggle("all-verified", remaining === 0);

    paneVerifyCount.innerHTML = remaining === 0 ? CHECK_SVG : String(remaining);
    paneVerifyCount.classList.toggle("done", remaining === 0);

    const order = ["drafted", "reviewed", "sent", "signed"];
    const activeStep = order.find((step) => !done[step]) || null;
    workflowStage = activeStep || "signed";

    workflowBar.querySelectorAll(".wf-step").forEach((btn) => {
      const step = btn.dataset.wfStep;
      const isDone = Boolean(done[step]);
      btn.classList.toggle("done", isDone);
      btn.classList.toggle("active", step === activeStep);
      const numEl = btn.querySelector(".wf-step-num");
      if (numEl) numEl.innerHTML = isDone ? CHECK_SVG : String(order.indexOf(step) + 1);
    });

    if (auditRecord) {
      recordMetaBadge.style.display = "inline";
      recordMetaBadge.textContent = `• Sealed ${auditRecord.id}`;
    } else {
      recordMetaBadge.style.display = "none";
    }
  }

  function passageKeyForSeg(segId) {
    return PASSAGE_KEYS.find((k) => PASSAGE_META[k].segId === segId) || null;
  }

  function sentenceCount(text) {
    return String(text || "").split(/(?<=[.!?])\s+/).filter((t) => t.trim()).length;
  }

  function clip(text, max) {
    const t = String(text || "").trim();
    return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
  }

  function approvingRowsHtml(key) {
    const removed = removedPartIds(key);
    const live = getPassageParts(key).filter((p) => p.author !== "pending" && !removed.has(p.id));
    const rows = [];
    if (live.some((p) => p.decision)) {
      const opt = L2_OPTIONS.find((o) => o.id === session.marineOptId);
      rows.push(["engineer", `<strong>You chose</strong> ${escapeHtml(opt ? opt.label : "the option")}`]);
    }
    if (live.some((p) => p.author === "engineer" && !p.decision)) {
      rows.push(["engineer", "<strong>You wrote</strong> the approach, word for word"]);
    }
    if (live.some((p) => p.author === "finance")) {
      rows.push(["finance", `<strong>${escapeHtml(PEOPLE.finance.name)}</strong> (Finance) wrote this section`]);
    }
    const aiSentences = live.filter((p) => p.author === "ai" && !p.block).reduce((n, p) => n + sentenceCount(p.text), 0);
    if (aiSentences) {
      rows.push(["ai", `<strong>VerifAI wrote</strong> ${aiSentences} sentence${aiSentences === 1 ? "" : "s"}, <span class="review-ai-swatch">highlighted in the doc</span>`]);
    }
    const aiBuilt = live.filter((p) => p.author === "ai" && (p.block === "table" || p.block === "figure")).map((p) => p.text.split(" — ")[0]);
    if (aiBuilt.length) rows.push(["ai", `<strong>VerifAI compiled</strong> ${escapeHtml(aiBuilt.join(" and "))} from the cited sources`]);
    if (key === "budget") rows.push(["ai", "<strong>VerifAI checked the sums</strong> against the workbook. It can't edit this section."]);
    if (removed.size) rows.push(["engineer", `<strong>You removed</strong> ${removed.size} sentence${removed.size === 1 ? "" : "s"}`]);
    return rows.map(([who, html]) => `<div class="review-who-row">${avatarHtml(who)}<span>${html}</span></div>`).join("");
  }

  function sourceChecksHtml(key) {
    const passage = session.passages[key];
    const removed = removedPartIds(key);
    const rows = [];
    const seenCites = new Set();
    getPassageParts(key).forEach((part) => {
      (part.cites || []).forEach((cite) => {
        // A source cited more than once in a section is checked once, against its first use.
        if (seenCites.has(citeKey(cite))) return;
        seenCites.add(citeKey(cite));
        const doc = SOURCE_DOCS[cite.docId];
        const clause = findClause(cite.docId, cite.clauseId);
        const claim = `<div class="review-claim${removed.has(part.id) ? " removed" : ""}">“${escapeHtml(clip(part.text, 120))}”</div>`;
        if (clause) {
          const quote = doc.kind === "excel"
            ? `<strong>${escapeHtml(clause.value)}</strong> · <code>${escapeHtml(clause.formula)}</code>`
            : `“${escapeHtml(clip(clause.text, 130))}”`;
          rows.push(`
            <div class="review-check" data-review-check="${escapeHtml(cite.clauseId)}">
              ${claim}
              <div class="review-src"><span class="source-clause-ref">${escapeHtml(clause.citeLabel)}</span><span class="review-status">${CHECK_SVG} Source found</span></div>
              <div class="review-src-quote">${quote}</div>
            </div>`);
          return;
        }
        const fix = passage.corrections.find((c) => c.kind === "removed" && c.partId === part.id);
        rows.push(`
          <div class="review-check flag${fix ? " resolved" : ""}" data-review-flag="${escapeHtml(cite.clauseId)}">
            ${claim}
            <div class="review-src"><span class="source-clause-ref">${escapeHtml(citeLabelFor(cite.docId, cite.clauseId))}</span><span class="wf-badge missing">Not found in source</span></div>
            <div class="review-flag-note">${escapeHtml(doc ? missingClauseNote(doc, cite.clauseId) : "This source isn't in the library.")}</div>
            ${fix
              ? `<div class="review-fix">${avatarHtml(fix.by)}<span>Removed by <strong>${escapeHtml(PEOPLE[fix.by].name)}</strong> · ${escapeHtml(formatStamp(fix.at))} · logged as a correction</span></div>`
              : `<div class="verify-actions-row">
                  <button type="button" class="wf-inline-btn danger" data-review-action="remove-claim" data-key="${key}" data-part-id="${escapeHtml(part.id)}">Remove claim</button>
                  <button type="button" class="wf-inline-btn" data-review-action="find-source" data-doc-id="${escapeHtml(cite.docId)}">Find a source</button>
                </div>`}
          </div>`);
      });
    });
    return rows.join("");
  }

  // The review pane is rebuilt on every change, which drops keyboard focus to the page. If focus
  // was in the pane, put it back: on the same section control if there is one, else on the next
  // action, else on the pane itself (while an approval stamp holds, before the next section shows).
  const REVIEW_NEXT_ACTIONS = [
    '[data-review-action="remove-claim"]',
    '[data-review-action="approve"]:not([disabled])',
    '[data-review-action="send"]'
  ];
  sourcePaneBody.tabIndex = -1;
  function reviewFocusSelector() {
    const el = document.activeElement;
    if (!el || !sourcePaneBody.contains(el)) return null;
    for (const attr of ["data-verify-dir", "data-verify-jump"]) {
      if (el.hasAttribute(attr)) return `[${attr}="${el.getAttribute(attr)}"]`;
    }
    return "";
  }
  function restoreReviewFocus(selector) {
    if (selector === null) return;
    const target = (selector && sourcePaneBody.querySelector(selector))
      || REVIEW_NEXT_ACTIONS.map((s) => sourcePaneBody.querySelector(s)).find(Boolean)
      || sourcePaneBody;
    target.focus({ preventScroll: true });
  }

  // The challenger's question on Section 3, with Jordan's answer or the open item it became.
  function challengeReviewHtml(viewer) {
    const ch = session.challenge;
    if (!ch) return "";
    let body;
    if (ch.answer) {
      body = `<div class="review-fix">${avatarHtml("engineer")}<span><strong>Answered by Jordan Lee</strong>: ${escapeHtml(ch.answer)}</span></div>`;
    } else if (ch.acceptedAt) {
      body = `<div class="review-fix" data-open-item="accepted">${avatarHtml("engineer")}<span>Not answered. <strong>Accepted as an open item by Jordan Lee</strong> · ${escapeHtml(formatStamp(ch.acceptedAt))}</span></div>`;
    } else {
      body = `
        <div class="review-flag-note">Not answered. Section 3 can't be approved until you accept this as an open item by name.</div>
        ${viewer === "engineer" ? `<div class="verify-actions-row"><button type="button" class="wf-inline-btn" data-review-action="accept-open">Accept as open item · Jordan Lee</button></div>` : ""}`;
    }
    const open = ch.openItem && !ch.acceptedAt;
    return `
      <div class="review-block" data-review-challenge="${ch.answer ? "answered" : (ch.acceptedAt ? "accepted" : "open")}">
        <div class="review-block-head"><span>Thinking partner · one question discussed</span>${aiSourceHtml(ch.source)}</div>
        <div class="review-check${open ? " flag" : ""}">
          <div class="review-claim">${escapeHtml(ch.question)}</div>
          ${body}
        </div>
      </div>`;
  }

  function acceptOpenItem() {
    const ch = session.challenge;
    if (!ch || !ch.openItem || ch.acceptedAt || session.passages.structural.approval) return;
    ch.acceptedAt = demoNow();
    syncPassageSeg("structural");
    refreshWorkflowUI();
    renderReviewPane();
    showToast("Open item accepted by Jordan Lee");
  }

  function renderReviewPane() {
    const focusSelector = reviewFocusSelector();
    const key = passageKeyForSeg(activeVerifySegId)
      || PASSAGE_KEYS.find((k) => !session.passages[k].approval)
      || PASSAGE_KEYS[0];
    activeVerifySegId = PASSAGE_META[key].segId;
    const meta = PASSAGE_META[key];
    const passage = session.passages[key];
    const idx = PASSAGE_KEYS.indexOf(key);
    const approvedCount = PASSAGE_KEYS.filter((k) => session.passages[k].approval).length;
    const cites = passageCites(key);
    const flags = reviewFlags(key);
    const openFlags = flags.filter((f) => !f.resolved).length;
    const badgeCls = meta.hal === 4 ? "locked" : (meta.hal === 3 ? "std" : "const");

    const dotsHtml = PASSAGE_KEYS.map((k, i) => {
      const approved = Boolean(session.passages[k].approval);
      const cls = ["verify-dot", approved ? "verified" : "", i === idx ? "current" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" data-verify-jump="${PASSAGE_META[k].segId}" aria-label="Section ${i + 1}${approved ? ", approved" : ""}">${i + 1}</button>`;
    }).join("");

    let banner = "";
    if (session.sentAt) {
      banner = `
        <div class="verify-card complete" data-review-sent="1">
          <div class="wf-pop-title">&#10003; ${auditRecord ? "Signed off by A. Chen" : "Sent to A. Chen for sign-off"}</div>
          <div class="wf-pop-sub">${auditRecord
            ? `${escapeHtml(auditRecord.timestamp)} · Record ${escapeHtml(auditRecord.id)} is sealed.`
            : `${escapeHtml(formatStamp(session.sentAt))} · All ${PASSAGE_KEYS.length} sections approved by Jordan Lee. Waiting for A. Chen.`}</div>
          ${auditRecord ? "" : `<div class="verify-actions-row"><button type="button" class="wf-inline-btn success" data-review-action="view-manager">View as A. Chen &rarr;</button><span class="hoc-meta">In this demo you play both people.</span></div>`}
        </div>`;
    } else if (approvedCount === PASSAGE_KEYS.length) {
      banner = `
        <div class="verify-card complete">
          <div class="wf-pop-title">&#10003; All ${PASSAGE_KEYS.length} sections approved by Jordan Lee</div>
          <div class="wf-pop-sub">A. Chen will see who wrote each part, who approved it and what was corrected.</div>
          <div class="verify-actions-row">
            <button type="button" class="wf-inline-btn success" data-review-action="send">Send to A. Chen for sign-off &rarr;</button>
          </div>
        </div>`;
    }

    let approveHtml;
    if (passage.approval) {
      approveHtml = `<div class="review-approved" data-review-approved="1">${avatarHtml(passage.approval.by)}<span>Approved by <strong>${escapeHtml(PEOPLE[passage.approval.by].name)}</strong> · ${escapeHtml(formatStamp(passage.approval.at))}</span></div>`;
    } else {
      approveHtml = `
        <div class="review-approve-row">
          <button type="button" class="wf-inline-btn success review-approve-btn" data-review-action="approve" data-key="${key}" ${canApprove(key) ? "" : "disabled"}>Approve section as Jordan Lee</button>
          ${openFlags ? '<span class="review-approve-hint">Fix the flagged citation first</span>' : (openItemPending(key) ? '<span class="review-approve-hint">Accept the open item first</span>' : "")}
        </div>`;
    }

    const excelCite = cites.find((c) => SOURCE_DOCS[c.docId] && SOURCE_DOCS[c.docId].kind === "excel");
    const excelHtml = excelCite
      ? renderExcelSheetHtml(SOURCE_DOCS[excelCite.docId], resolveExcelCell(SOURCE_DOCS[excelCite.docId], excelCite.clauseId), true)
      : "";

    sourcePaneBody.innerHTML = `
      ${banner}
      <div class="verify-card review-card" data-review-key="${key}">
        <div class="verify-nav-row">
          <span class="verify-step-label">Section ${idx + 1} of ${PASSAGE_KEYS.length}</span>
          <div class="verify-dots">${dotsHtml}</div>
          <div class="verify-arrows">
            <button type="button" class="verify-arrow-btn" data-verify-dir="-1" aria-label="Previous section">${CHEVRON_LEFT_SVG}</button>
            <button type="button" class="verify-arrow-btn" data-verify-dir="1" aria-label="Next section">${CHEVRON_RIGHT_SVG}</button>
          </div>
        </div>
        <div class="review-title">${escapeHtml(meta.title)}</div>
        <div class="verify-nav-row">
          <span class="wf-badge ${badgeCls}">HAL ${meta.hal} · ${escapeHtml(meta.role)} ${renderAgencyBarsHtml(meta.hal, true)}</span>
          <span class="wf-badge ${passage.approval ? "verified" : "ai"}">${passage.approval ? "Approved" : "Needs your approval"}</span>
        </div>
        ${passage.approvalCleared && !passage.approval ? `<p class="edit-notice" data-edit-notice="1">Edited after approval. Section ${idx + 1} needs your approval again.</p>` : ""}
        <div class="review-block" data-review-approving="1">
          <div class="review-block-head"><span>What you're approving</span></div>
          ${approvingRowsHtml(key)}
        </div>
        ${key === "structural" ? challengeReviewHtml("engineer") : ""}
        ${assistBlockHtml(key)}
        <div class="review-block">
          <div class="review-block-head"><span>Sources · checked automatically</span><span class="review-block-count">${cites.length - flags.length} of ${cites.length} found</span></div>
          ${sourceChecksHtml(key)}
          ${excelHtml}
        </div>
        <div class="review-footer">${approveHtml}</div>
      </div>
    `;
    restoreReviewFocus(focusSelector);
  }

  // ---- Edits and the assistant, governed by the section's HAL level ----
  const ASSIST_ASK = { 1: "Rewrite this text", 2: "Offer two rewordings", 3: "Question this text" };
  const ASSIST_HINT = {
    1: "Click any text in this section to select it. Type over it yourself, or ask VerifAI to rewrite it.",
    2: "Click any text in this section to select it. Type over it yourself, or ask VerifAI for two rewordings to choose from.",
    3: "Click any text in this section to select it. You can type over it. VerifAI won't write here; it only asks questions."
  };

  function partById(key, partId) {
    return getPassageParts(key).find((p) => p.id === partId) || null;
  }

  function assistBlockHtml(key) {
    if (currentViewer !== "engineer" || session.sentAt || !session.passages[key].draftedAt) return "";
    const hal = PASSAGE_META[key].hal;
    const note = hal === 4 ? "Org Constitution §1.1 · AI can't edit" : (hal === 3 ? "Dept Constitution §2.1 · questions only" : (hal === 2 ? "AI offers, you choose" : "AI drafts, you approve"));
    const head = `<div class="review-block-head"><span>Ask VerifAI · HAL ${hal}</span><span class="assist-note">${escapeHtml(note)}</span></div>`;
    const open = `<div class="review-block assist-block" data-assist="1" data-assist-level="${hal}">${head}`;
    if (hal === 4) {
      const audit = window.VerifAI.rules.assist(4, "");
      return `${open}<p class="assist-hint" data-assist-result="audit">${escapeHtml(audit.text)}</p></div>`;
    }
    const part = assistState.key === key ? partById(key, assistState.partId) : null;
    if (!part) return `${open}<p class="assist-hint">${ASSIST_HINT[hal]}</p></div>`;
    let result = "";
    const st = assistState;
    if (st.status === "busy") {
      result = '<div class="assist-result" data-assist-result="busy"><span class="assist-busy">VerifAI is reading the text…</span></div>';
    } else if (st.status === "done" && st.result) {
      const r = st.result;
      const resHead = (label) => `<div class="assist-result-head"><span>${label}</span>${aiSourceHtml(r.source)}</div>`;
      if (r.kind === "rewrite") {
        result = r.text.trim() === part.text.trim()
          ? `<div class="assist-result" data-assist-result="same">${resHead("No change")}<p class="assist-hint">VerifAI has no tighter wording for this text.</p></div>`
          : `<div class="assist-result" data-assist-result="rewrite">${resHead("Suggested rewrite")}<p class="assist-text" data-assist-text="1">${escapeHtml(r.text)}</p><div class="verify-actions-row"><button type="button" class="wf-inline-btn success" data-assist-action="apply">Use this · marked as AI-written</button><button type="button" class="wf-inline-btn" data-assist-action="dismiss">Keep mine</button></div></div>`;
      } else if (r.kind === "options") {
        result = `<div class="assist-result" data-assist-result="options">${resHead("Two rewordings · you choose")}${r.options.map((o, i) => { const same = o.trim() === part.text.trim(); return `<div class="assist-option-row"><p class="assist-option" data-assist-option="${i}">${escapeHtml(o)}</p><div class="verify-actions-row"><button type="button" class="wf-inline-btn" data-assist-action="${same ? "dismiss" : "choose"}" data-opt="${i}">${same ? "Keep as written" : `Choose ${i === 0 ? "A" : "B"}`}</button></div></div>`; }).join("")}<div class="verify-actions-row"><button type="button" class="wf-inline-btn" data-assist-action="dismiss">Keep the original</button></div></div>`;
      } else if (r.kind === "questions") {
        result = `<div class="assist-result" data-assist-result="questions">${resHead("Questions for you")}<ol class="assist-questions">${r.questions.map((q) => `<li>${escapeHtml(q)}</li>`).join("")}</ol></div>`;
      } else {
        result = `<div class="assist-result" data-assist-result="${escapeHtml(r.kind)}">${resHead("VerifAI")}<p class="assist-hint">${escapeHtml(r.text || "")}</p></div>`;
      }
    }
    const ask = st.status === "busy" ? "" : `<div class="verify-actions-row"><button type="button" class="wf-inline-btn" data-assist-action="ask">${ASSIST_ASK[hal]}</button></div>`;
    const quote = st.status === "done" && st.result && st.result.kind !== "questions" ? "" : `<blockquote class="assist-quote" data-assist-quote="1">${escapeHtml(part.text)}</blockquote>`;
    return `${open}${quote}${st.status === "done" ? "" : ask}${result}</div>`;
  }

  function selectPart(key, partId) {
    if (assistState.key === key && assistState.partId === partId) return;
    assistState = { key, partId, status: "idle", result: null, forText: "", token: assistState.token + 1 };
    docContent.querySelectorAll(".part-selected").forEach((el) => el.classList.remove("part-selected"));
    const el = docContent.querySelector(`[data-part-id="${partId}"]`);
    if (el) el.classList.add("part-selected");
    // On a phone the review sheet would cover the text being typed, so it waits to be opened.
    if (activePaneMode !== "verify" && !isPhone()) openInspector("verify");
    activeVerifySegId = PASSAGE_META[key].segId;
    if (activePaneMode === "verify") renderReviewPane();
  }

  // Save a changed sentence. Any change clears the section's approval: Jordan approves what is on the page.
  function saveEdit(key, partId, text, by) {
    const passage = session.passages[key];
    const part = partById(key, partId);
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!passage || !part || session.sentAt || currentViewer !== "engineer" || !clean || clean === part.text.trim()) return false;
    passage.edits[partId] = { text: clean, by, at: demoNow(), from: (passage.edits[partId] && passage.edits[partId].from) || part.author };
    const hadApproval = Boolean(passage.approval);
    if (hadApproval) { passage.approval = null; passage.approvalCleared = true; }
    assistState = { key, partId, status: "idle", result: null, forText: "", token: assistState.token + 1 };
    syncPassageSeg(key);
    refreshWorkflowUI();
    activeVerifySegId = PASSAGE_META[key].segId;
    renderReviewPane();
    const n = PASSAGE_KEYS.indexOf(key) + 1;
    showToast(hadApproval ? `Section ${n} edited · approval cleared` : (by === "ai" ? "Rewritten by VerifAI · needs your approval" : "Edit saved under Jordan Lee's name"));
    return true;
  }

  async function askAssistant() {
    const { key, partId } = assistState;
    const part = key && partById(key, partId);
    if (!part || assistState.status === "busy" || session.sentAt) return;
    const token = assistState.token + 1;
    assistState = { key, partId, status: "busy", result: null, forText: part.text, token };
    renderReviewPane();
    const started = Date.now();
    const result = await AI.assist(PASSAGE_META[key].hal, part.text);
    const wait = Math.max(0, 500 * SPEED - (Date.now() - started));
    if (wait) await sleep(wait);
    // The sentence changed, another was selected, or the tender was sent while VerifAI was thinking.
    const now = partById(key, partId);
    if (assistState.token !== token || session.sentAt || !now || now.text !== part.text) return;
    assistState = { key, partId, status: "done", result, forText: part.text, token };
    if (result.kind === "refusal") liveTelemetry.violations++;
    renderReviewPane();
  }

  function applyAssist(optIndex) {
    const { key, partId, result, forText } = assistState;
    const part = key && partById(key, partId);
    if (!part || !result || part.text !== forText) return;
    const hal = PASSAGE_META[key].hal;
    // Only HAL 1 (rewrite) and HAL 2 (a choice Jordan makes) ever put AI words on the page.
    if (hal === 1 && result.kind === "rewrite") saveEdit(key, partId, result.text, "ai");
    else if (hal === 2 && result.kind === "options" && result.options[optIndex]) saveEdit(key, partId, result.options[optIndex], "ai");
  }

  function dismissAssist() {
    assistState = { ...assistState, status: "idle", result: null, token: assistState.token + 1 };
    renderReviewPane();
  }

  const docExportBtn = document.getElementById("docExportBtn");
  if (docExportBtn) docExportBtn.addEventListener("click", () => window.print());

  function keyForPartEl(el) {
    const seg = el.closest(".ai-segment[data-ai-id]");
    return seg ? passageKeyForSeg(seg.dataset.aiId) : null;
  }

  docContent.addEventListener("focusin", (e) => {
    const el = e.target.closest && e.target.closest("[data-part-edit]");
    if (!el) return;
    const key = keyForPartEl(el);
    if (key) selectPart(key, el.dataset.partEdit);
  });

  docContent.addEventListener("focusout", (e) => {
    const el = e.target.closest && e.target.closest("[data-part-edit]");
    if (!el) return;
    const key = keyForPartEl(el);
    const partId = el.dataset.partEdit;
    const part = key && partById(key, partId);
    if (!part) return;
    const next = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest("[data-part-edit]") : null;
    const nextId = next ? next.dataset.partEdit : null;
    const text = el.textContent.replace(/\s+/g, " ").trim();
    if (!text) { el.textContent = part.text; return; }
    if (text === part.text.trim()) return;
    if (saveEdit(key, partId, text, "engineer") && nextId) {
      const again = docContent.querySelector(`[data-part-edit="${nextId}"]`);
      if (again) again.focus();
    }
  });

  docContent.addEventListener("keydown", (e) => {
    const el = e.target.closest && e.target.closest("[data-part-edit]");
    if (!el) return;
    if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); el.blur(); }
    else if (e.key === "Escape") {
      e.preventDefault();
      const key = keyForPartEl(el);
      const part = key && partById(key, el.dataset.partEdit);
      if (part) el.textContent = part.text;
      el.blur();
    }
  }, true);

  function removeClaim(key, partId) {
    const passage = session.passages[key];
    if (!passage || passage.approval || removedPartIds(key).has(partId)) return;
    const part = getPassageParts(key).find((p) => p.id === partId);
    if (!part) return;
    passage.corrections.push({ kind: "removed", partId, by: "engineer", at: demoNow(), text: part.text });
    liveTelemetry.corrections++;
    syncPassageSeg(key);
    refreshWorkflowUI();
    renderReviewPane();
    showToast("Claim removed · logged as a correction");
  }

  // Approve by name, stamp the passage, then move to the next section once the stamp has landed.
  function approveSection(key) {
    if (!key || !canApprove(key)) return;
    session.passages[key].approval = { by: "engineer", at: demoNow() };
    session.passages[key].approvalCleared = false;
    stampAnimateKey = key;
    syncPassageSeg(key);
    stampAnimateKey = null;
    refreshWorkflowUI();
    renderReviewPane();
    showToast(`Section ${PASSAGE_KEYS.indexOf(key) + 1} approved by Jordan Lee`);

    const approvedSegId = PASSAGE_META[key].segId;
    const next = PASSAGE_KEYS.find((k) => !session.passages[k].approval);
    sleep(PACE.stampHold).then(() => {
      if (activeVerifySegId !== approvedSegId || activePaneMode !== "verify") return;
      if (next) activeVerifySegId = PASSAGE_META[next].segId;
      renderReviewPane();
      sourcePaneBody.scrollTop = 0;
      if (next) highlightActiveVerifySegment();
    });
  }

  function sendForSignoff() {
    if (session.sentAt || !PASSAGE_KEYS.every((k) => session.passages[k].approval)) return;
    session.sentAt = demoNow();
    const mgrBtn = viewerSwitch && viewerSwitch.querySelector('[data-viewer="manager"]');
    if (mgrBtn) mgrBtn.classList.add("needs-you");
    assistState = { key: null, partId: null, status: "idle", result: null, forText: "", token: assistState.token + 1 };
    syncTenderDocFromSession();
    syncApprovals();
    refreshWorkflowUI();
    renderReviewPane();
    sourcePaneBody.scrollTop = 0;
    showToast("Sent to A. Chen for sign-off");
  }

  function wordCount(text) {
    return String(text || "").replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  }

  // Share of the final words written by the AI versus people (removed claims don't count).
  function wordShare() {
    let ai = 0;
    let people = 0;
    PASSAGE_KEYS.forEach((key) => {
      const removed = removedPartIds(key);
      getPassageParts(key).forEach((part) => {
        if (part.author === "pending" || part.block === "cell" || removed.has(part.id)) return;
        const words = wordCount(part.text || part.html);
        if (part.author === "ai") ai += words;
        else people += words;
      });
    });
    const aiPct = Math.round((ai * 100) / ((ai + people) || 1));
    return { ai, people, aiPct, peoplePct: 100 - aiPct };
  }

  // The run in one sentence, from the session: who decided, what was caught, who signed.
  function runSummaryText() {
    const removed = PASSAGE_KEYS.reduce((n, k) => n + removedPartIds(k).size, 0);
    const ch = session.challenge;
    const bits = ["VerifAI drafted and checked every citation", "Jordan Lee chose the staging method, wrote the design approach and approved all four sections by name"];
    if (removed) bits.push(`${removed} unsupported claim${removed === 1 ? " was" : "s were"} caught and removed`);
    if (ch && ch.openItem) bits.push("one open question was accepted by name");
    bits.push("A. Chen signed off");
    return `In this run: ${bits.join("; ")}. Nothing went out without a named person behind it.`;
  }

  function sealCardHtml() {
    if (!auditRecord) return "";
    return `
      <div class="record-seal mgr-seal" id="auditRecordSeal">
        <div class="mgr-seal-top">
          <span class="mgr-seal-mark" aria-hidden="true">${CHECK_SVG}</span>
          <div>
            <div class="wf-pop-title">Signed off and sealed</div>
            <div class="wf-pop-sub">${escapeHtml(auditRecord.approver)} · ${escapeHtml(auditRecord.role)} · ${escapeHtml(auditRecord.timestamp)}</div>
          </div>
        </div>
        <div class="record-kv">
          <span class="record-k">Record ID</span><span class="record-v">${escapeHtml(auditRecord.id)}</span>
          <span class="record-k">Project</span><span class="record-v">MRWA-TND-2026-SRC-01</span>
          <span class="record-k">Levels</span><span class="record-v">${escapeHtml(auditRecord.levels)}</span>
          <span class="record-k">Corrections</span><span class="record-v">${escapeHtml(auditRecord.corrections)}</span>
          <span class="record-k">${escapeHtml(auditRecord.hashLabel)}</span><span class="record-v">${escapeHtml(auditRecord.hash)}</span>
        </div>
        <p class="mgr-seal-close" data-run-summary="1">${escapeHtml(runSummaryText())}</p>
        <div class="verify-actions-row">
          <button type="button" class="wf-inline-btn success" data-demo-action="restart">Run the demo again</button>
          <button type="button" class="wf-inline-btn" data-demo-action="export">Export PDF</button>
        </div>
      </div>
    `;
  }

  // What changed in review, for A. Chen: how many sentences, and whose words they are now.
  function editsSummaryHtml() {
    const edits = PASSAGE_KEYS.flatMap((k) => Object.values(session.passages[k].edits || {}));
    if (!edits.length) return "";
    const mine = edits.filter((e) => e.by === "engineer").length;
    const ai = edits.length - mine;
    const bits = [];
    if (mine) bits.push(`${mine} typed by Jordan Lee`);
    if (ai) bits.push(`${ai} rewritten by VerifAI and accepted by Jordan Lee`);
    return `<div class="wf-pop-sub mgr-edits" data-mgr-edits="1">${edits.length} edit${edits.length === 1 ? "" : "s"} made in review: ${bits.join(", ")}. Jordan Lee approved each section after its last edit.</div>`;
  }

  function renderSignoffPane() {
    const isManager = currentViewer === "manager";
    const approvedCount = PASSAGE_KEYS.filter((k) => session.passages[k].approval).length;

    if (!session.sentAt) {
      sourcePaneBody.innerHTML = `
        <div class="signoff-card mgr-card" data-manager-panel="waiting">
          <div class="mgr-sent">${avatarHtml("engineer")}<span class="wf-pop-title">${isManager ? "Waiting for Jordan Lee to send this." : "Not sent to A. Chen yet."}</span></div>
          <div class="wf-pop-sub">${approvedCount} of ${PASSAGE_KEYS.length} sections approved by Jordan Lee so far. ${isManager ? "You can sign off once it's sent." : "Approve every section in Review, then send it."}</div>
        </div>
      `;
      return;
    }

    const share = wordShare();
    const corrections = PASSAGE_KEYS.flatMap((k) => session.passages[k].corrections.filter((c) => c.kind === "removed"));
    const sectionsHtml = PASSAGE_KEYS.map((k) => {
      const passage = session.passages[k];
      return `
        <button type="button" class="mgr-sec-row" data-mgr-jump="${PASSAGE_META[k].sectionId}">
          <span class="mgr-sec-title">${escapeHtml(PASSAGE_META[k].title)}</span>
          <span class="mgr-sec-who">${passageAuthors(k).map(avatarHtml).join("")}<span class="prov-arrow" aria-hidden="true">${CHEVRON_RIGHT_SVG}</span>${passage.approval ? avatarHtml(passage.approval.by) : ""}</span>
        </button>`;
    }).join("");
    const correctionsHtml = corrections.length
      ? `<div class="mgr-correction"><span class="wf-badge missing">${corrections.length} claim${corrections.length === 1 ? "" : "s"} removed before sending</span><div class="review-claim removed">“${escapeHtml(clip(corrections[0].text, 110))}”</div><div class="wf-pop-sub">Its source (HER-007 §5.2) doesn't exist. Removed by Jordan Lee · ${escapeHtml(formatStamp(corrections[0].at))}</div></div>`
      : '<div class="wf-pop-sub">No corrections before sending.</div>';

    let actionHtml;
    if (auditRecord) {
      actionHtml = `<div class="review-approved">${avatarHtml("manager")}<span>Signed off by <strong>${escapeHtml(PEOPLE.manager.name)}</strong> · ${escapeHtml(auditRecord.timestamp)}</span></div>`;
    } else if (isManager) {
      actionHtml = '<button type="button" class="wf-inline-btn success review-approve-btn" data-manager-action="approve-submit">Approve &amp; submit as A. Chen</button>';
    } else {
      actionHtml = '<div class="wf-pop-sub">Waiting for A. Chen to sign off.</div>';
    }

    sourcePaneBody.innerHTML = `
      ${sealCardHtml()}
      <div class="signoff-card mgr-card" data-manager-panel="sent">
        <div class="mgr-sent">${avatarHtml("engineer")}<span>Sent by <strong>Jordan Lee</strong> · ${escapeHtml(formatStamp(session.sentAt))}</span></div>
        <div class="review-block" data-word-share="1">
          <div class="review-block-head"><span>Who wrote the words</span></div>
          <div class="mgr-share-bar" role="img" aria-label="AI wrote ${share.aiPct}% of the words, people wrote ${share.peoplePct}%"><span class="mgr-share-ai" style="width:${share.aiPct}%"></span><span class="mgr-share-people" style="width:${share.peoplePct}%"></span></div>
          <div class="mgr-share-legend"><span><i class="mgr-sw ai"></i>VerifAI ${share.aiPct}%</span><span><i class="mgr-sw people"></i>People ${share.peoplePct}%</span></div>
        </div>
        <div class="review-block">
          <div class="review-block-head"><span>Sections · written by → approved by</span></div>
          ${sectionsHtml}
        </div>
        <div class="review-block">
          <div class="review-block-head"><span>Corrections</span></div>
          ${correctionsHtml}
          ${editsSummaryHtml()}
        </div>
        ${challengeReviewHtml("manager")}
        <div class="review-footer">${actionHtml}</div>
      </div>
    `;
  }

  async function recordHash(text) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
        return { label: "SHA-256", hex };
      }
    } catch (e) {}
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return { label: "Checksum", hex: h.toString(16).padStart(8, "0") };
  }

  async function managerApproveAndSubmit() {
    if (currentViewer !== "manager" || !session.sentAt || auditRecord || session.managerApproval) return;
    const at = demoNow();
    session.managerApproval = { by: "manager", at };
    syncApprovals();
    const content = JSON.stringify({
      project: "MRWA-TND-2026-SRC-01",
      passages: PASSAGE_KEYS.map((k) => ({
        key: k,
        parts: getPassageParts(k).map((part) => [part.author, part.text || part.html]),
        approvedBy: session.passages[k].approval && session.passages[k].approval.by,
        approvedAt: session.passages[k].approval && session.passages[k].approval.at.toISOString(),
        corrections: session.passages[k].corrections.map((c) => [c.kind, c.partId, c.by])
      })),
      challenge: session.challenge && [session.challenge.question, session.challenge.answer, session.challenge.openItem, session.challenge.source],
      sentAt: session.sentAt.toISOString(),
      signedAt: at.toISOString()
    });
    const hash = await recordHash(content);
    const removedCount = PASSAGE_KEYS.reduce((n, k) => n + removedPartIds(k).size, 0);
    auditRecord = {
      id: `REC-2026-AU-${1000 + (parseInt(hash.hex.slice(0, 6), 16) % 9000)}`,
      approver: PEOPLE.manager.name,
      role: PEOPLE.manager.role,
      levels: `HAL 1–4 enforced · ${PASSAGE_KEYS.length} of ${PASSAGE_KEYS.length} sections approved by name`,
      corrections: `${removedCount} claim${removedCount === 1 ? "" : "s"} removed before sending`,
      hashLabel: hash.label,
      // A SHA-256 is 64 hex characters; the seal shows the first 32 and says it is shortened.
      hash: hash.hex.length > 32 ? `${hash.hex.slice(0, 32)}…` : hash.hex,
      timestamp: formatStamp(at)
    };
    refreshWorkflowUI();
    renderSignoffPane();
    sourcePaneBody.scrollTop = 0;
    showToast(`Signed off by A. Chen · ${auditRecord.id} sealed`);
  }

  // Event delegation for #sourcePane
  paneModeSwitch.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pane-mode]");
    if (!btn) return;
    openInspector(btn.dataset.paneMode);
  });

  sourceTabs.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab-doc]");
    if (!tab) return;
    activeSourceDocId = tab.dataset.tabDoc;
    activeSourceClauseId = null;
    if (SOURCE_DOCS[activeSourceDocId]?.kind === "excel") {
      activeExcelCell = { row: 8, col: "D" };
    }
    renderSourceTabs();
    renderSourcePaneBody();
  });

  sourcePaneBody.addEventListener("click", (e) => {
    // 1. Excel cell selection
    const cellTd = e.target.closest("td[data-excel-doc]");
    if (cellTd) {
      const doc = SOURCE_DOCS[cellTd.dataset.excelDoc];
      const row = parseInt(cellTd.dataset.excelRow, 10);
      const col = cellTd.dataset.excelCol;
      if (doc && row && col) {
        activeExcelCell = { row, col };
        const card = cellTd.closest(".excel-sheet-card");
        if (card) {
          const compact = activePaneMode === "verify";
          card.outerHTML = renderExcelSheetHtml(doc, activeExcelCell, compact);
        }
      }
      return;
    }

    // 2. Cite Excel Cell / Insert Value & Cite
    const citeExcelBtn = e.target.closest("[data-cite-excel]");
    if (citeExcelBtn) {
      const doc = SOURCE_DOCS[citeExcelBtn.dataset.citeExcel];
      const row = parseInt(citeExcelBtn.dataset.citeRow, 10);
      const col = citeExcelBtn.dataset.citeCol;
      const ref = `${col}${row}`;
      const matchClause = (doc.clauses || []).find((c) => c.row === row && c.col === col);
      insertCitationChipIntoDoc(doc, `${doc.code} · ${ref}`, matchClause ? matchClause.id : `cell-${ref.toLowerCase()}`);
      return;
    }

    const insertExcelBtn = e.target.closest("[data-insert-excel]");
    if (insertExcelBtn) {
      const doc = SOURCE_DOCS[insertExcelBtn.dataset.insertExcel];
      const row = parseInt(insertExcelBtn.dataset.citeRow, 10);
      const col = insertExcelBtn.dataset.citeCol;
      const ref = `${col}${row}`;
      const info = getExcelCellDisplay(doc, row, col);
      const matchClause = (doc.clauses || []).find((c) => c.row === row && c.col === col);
      insertCitationChipIntoDoc(doc, `${doc.code} · ${ref}`, matchClause ? matchClause.id : `cell-${ref.toLowerCase()}`, info.value);
      return;
    }

    // 3. Cite clause / Insert Quote & Cite
    const citeBtn = e.target.closest("[data-cite-doc]");
    if (citeBtn) {
      const doc = SOURCE_DOCS[citeBtn.dataset.citeDoc];
      const cl = (doc.clauses || []).find((c) => c.id === citeBtn.dataset.citeClause);
      if (doc && cl) insertCitationChipIntoDoc(doc, cl.citeLabel, cl.id);
      return;
    }

    const quoteBtn = e.target.closest("[data-quote-doc]");
    if (quoteBtn) {
      const doc = SOURCE_DOCS[quoteBtn.dataset.quoteDoc];
      const cl = (doc.clauses || []).find((c) => c.id === quoteBtn.dataset.quoteClause);
      if (doc && cl) insertCitationChipIntoDoc(doc, cl.citeLabel, cl.id, cl.quote || cl.text);
      return;
    }

    // 4. Open full source from Verify card
    if (e.target.closest("[data-hoc-open-doc]")) {
      handleOpenSourceClick(e);
      return;
    }

    // 5. Verify navigation & actions
    const jumpDot = e.target.closest("[data-verify-jump]");
    if (jumpDot) {
      activeVerifySegId = jumpDot.dataset.verifyJump;
      renderReviewPane();
      sourcePaneBody.scrollTop = 0;
      highlightActiveVerifySegment();
      return;
    }

    const dirBtn = e.target.closest("[data-verify-dir]");
    if (dirBtn) {
      const segs = getAiSegments();
      const idx = Math.max(0, segs.findIndex((s) => s.dataset.aiId === activeVerifySegId));
      const nextIdx = (idx + parseInt(dirBtn.dataset.verifyDir, 10) + segs.length) % segs.length;
      activeVerifySegId = segs[nextIdx].dataset.aiId;
      renderReviewPane();
      sourcePaneBody.scrollTop = 0;
      highlightActiveVerifySegment();
      return;
    }

    const assistAct = e.target.closest("[data-assist-action]");
    if (assistAct) {
      const action = assistAct.dataset.assistAction;
      if (action === "ask") askAssistant();
      else if (action === "apply") applyAssist(0);
      else if (action === "choose") applyAssist(Number(assistAct.dataset.opt));
      else if (action === "dismiss") dismissAssist();
      return;
    }

    const demoAct = e.target.closest("[data-demo-action]");
    if (demoAct) {
      if (demoAct.dataset.demoAction === "restart") { restartSession(); showToast("Session 01 reset"); }
      else if (demoAct.dataset.demoAction === "export") window.print();
      return;
    }

    const reviewAct = e.target.closest("[data-review-action]");
    if (reviewAct) {
      if (reviewAct.disabled) return;
      const action = reviewAct.dataset.reviewAction;
      if (action === "remove-claim") removeClaim(reviewAct.dataset.key, reviewAct.dataset.partId);
      else if (action === "find-source") openInspector("sources", reviewAct.dataset.docId);
      else if (action === "approve") approveSection(reviewAct.dataset.key);
      else if (action === "accept-open") acceptOpenItem();
      else if (action === "send") sendForSignoff();
      else if (action === "view-manager") setViewer("manager");
      return;
    }

    if (e.target.closest("[data-goto-signoff]")) {
      openInspector("signoff");
      return;
    }

    if (e.target.closest("[data-goto-verify]")) {
      openInspector("verify");
      return;
    }

    const mgrJump = e.target.closest("[data-mgr-jump]");
    if (mgrJump) {
      const heading = document.getElementById(mgrJump.dataset.mgrJump);
      if (heading) heading.scrollIntoView({ behavior: MOTION ? "smooth" : "auto", block: "start" });
      return;
    }

    const mgrAct = e.target.closest("[data-manager-action]");
    if (mgrAct && !mgrAct.disabled && mgrAct.dataset.managerAction === "approve-submit") {
      mgrAct.disabled = true;
      managerApproveAndSubmit();
    }
  });

  // Workflow bar clicks
  workflowBar.addEventListener("click", (e) => {
    const stepBtn = e.target.closest(".wf-step");
    if (!stepBtn) return;
    const step = stepBtn.dataset.wfStep;
    if ((step === "reviewed" || step === "sent") && currentViewer !== "manager") {
      openInspector("verify");
    } else if (step === "signed" || currentViewer === "manager") {
      openInspector("signoff");
    }
  });

  aiVerifyStatusBtn.addEventListener("click", () => openInspector(currentViewer === "manager" ? "signoff" : "verify"));

  toggleAiMarksBtn.addEventListener("click", () => {
    const hidden = document.body.classList.toggle("hide-ai-marks");
    toggleAiMarksBtn.classList.toggle("active", !hidden);
    toggleAiMarksBtn.setAttribute("aria-pressed", String(!hidden));
  });

  openSourcesBtn.addEventListener("click", () => {
    if (document.body.classList.contains("split-active") && activePaneMode === "sources") {
      closeSourcePane();
    } else {
      openInspector("sources");
    }
  });

  closeSourcePaneBtn.addEventListener("click", closeSourcePane);

  // ============================================================
  // FLOATING GEMINI WITH LIVE L1-L4 CONSTITUTIONAL ENFORCEMENT
  // ============================================================
  function syncGeminiHeightVar() {
    if (!geminiExpanded) {
      document.documentElement.style.setProperty("--gemini-card-h", "0px");
      return;
    }
    const h = Math.ceil(geminiCard.getBoundingClientRect().height || 230);
    document.documentElement.style.setProperty("--gemini-card-h", `${h}px`);
  }

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => {
      if (geminiExpanded) syncGeminiHeightVar();
    });
    ro.observe(geminiCard);
  }

  function setGeminiExpanded(expand) {
    geminiExpanded = expand;
    geminiAnchor.classList.toggle("expanded", expand);
    document.body.classList.toggle("gemini-open", expand);
    geminiPill.setAttribute("aria-expanded", String(expand));
    geminiCard.setAttribute("aria-hidden", String(!expand));

    if (expand) {
      hideHoverCardImmediate();
      syncGeminiConstitutionUI();
      requestAnimationFrame(() => {
        syncGeminiHeightVar();
        promptInput.focus();
      });
    } else {
      document.documentElement.style.setProperty("--gemini-card-h", "0px");
      releaseSplitUtilityLaneIfIdle();
    }
  }

  geminiPill.addEventListener("click", (e) => {
    e.stopPropagation();
    setGeminiExpanded(true);
  });

  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setGeminiExpanded(false);
  });

  promptInput.addEventListener("input", () => {
    const ready = promptInput.value.trim().length > 0 && !geminiBusy;
    sendBtn.disabled = !ready;
    sendBtn.classList.toggle("ready", ready);
  });

  promptInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !sendBtn.disabled) {
      e.preventDefault();
      triggerGemini(promptInput.value.trim());
    }
  });

  sendBtn.addEventListener("click", () => {
    if (!sendBtn.disabled) triggerGemini(promptInput.value.trim());
  });

  chipsContainer.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    if (chip.dataset.chipAction === "open-excel") {
      openSourcePane("mrwa-src-bud-2026", "cell-d8");
      showToast("Opened Finance Excel workbook (MRWA-SRC-BUD-2026.xlsx)");
      return;
    }
    if (chip.dataset.prompt) {
      triggerGemini(chip.dataset.prompt);
    }
  });

  function buildConstitutionalGeminiResponse(prompt) {
    const lower = prompt.toLowerCase();
    const level = activeConstLevel;

    // LEVEL 4: HUMAN EXECUTION (AI EDITING LOCKED -> READ-ONLY AUDIT + EXCEL RECOVERY)
    if (level === 4) {
      if (/\b(rewrite|write|edit|change|adjust|replace|modify)\b/.test(lower)) {
        liveTelemetry.violations++;
      }
      return {
        mode: "l4-locked",
        label: "HAL 4 Constitutional Lock · Read-Only Excel Audit",
        html: `
          <div style="margin-bottom:8px;">
            <span class="wf-badge locked">AI Editing Locked (HAL 4 · Human Execution)</span>
          </div>
          <p style="margin-bottom:8px;">
            <strong>Org Constitution §1.1 (Primary Authority):</strong> Commercial tender pricing and painshare/gainshare commitments must be authored and executed solely by Commercial Finance. Direct AI editing is locked.
          </p>
          <div class="verify-provenance-box" style="margin-bottom:4px;">
            <div class="verify-provenance-row"><span class="verify-provenance-k">Cell D8:</span><span><strong>${TENDER.price.d8}</strong> matches <code>=SUM(D3:D7)</code> (${[3, 4, 5, 6, 7].map((r) => TENDER.price["d" + r].replace("M", "")).join(" + ")} = ${TENDER.price.d8}) &#10003;</span></div>
            <div class="verify-provenance-row"><span class="verify-provenance-k">Variance:</span><span><strong>+$118.5M</strong> reconciled against $430.0M Federal/State baseline (Cell C8) &#10003;</span></div>
            <div class="verify-provenance-row"><span class="verify-provenance-k">Reserve:</span><span><strong>${TENDER.price.d7}</strong> P80 risk reserve (Cell D7) &#10003;</span></div>
          </div>
        `,
        actionsHtml: `
          <button type="button" class="action-btn teal" data-gem-act="open-excel">Open Finance Excel</button>
          <button type="button" class="action-btn secondary" data-gem-act="cite-d8">Cite Cell D8</button>
        `
      };
    }

    // LEVEL 3: HUMAN AUTHORSHIP (AI RECOMMENDATIONS WITHHELD UNTIL HUMAN FORMULATES APPROACH -> THEN AI CHALLENGER ACTIVATES)
    if (level === 3) {
      const wantsBlankDraft =
        !selectedTextContext &&
        (/\b(write|draft|generate|create|recommend|suggest|what should)\b/.test(lower) && !/\b(my approach|we propose|we will|use twin|socket|barge|trestle|because|challenge|check|critique|verify|polish|refine)\b/.test(lower));

      if (wantsBlankDraft) {
        liveTelemetry.violations++;
        return {
          mode: "l3-guard",
          label: "HAL 3 Human Authorship Required · Recommendations Withheld",
          html: `
            <div style="margin-bottom:8px;">
              <span class="wf-badge std">AI-Generated Recommendations Withheld (HAL 3 Authorship)</span>
            </div>
            <p style="margin-bottom:8px;">
              <strong>What approach should we adopt, and why?</strong> Under HAL 3, VerifAI withholds recommendations until the responsible engineer formulates an initial approach. Type your rationale below (or select your draft) to activate the <strong>AI Challenger</strong> against AS 5100:
            </p>
            <div class="verify-provenance-box">
              <div><strong>1. AS 5100.5 §8.1 Fatigue:</strong> How do your HDPE stay-cable saddles limit stress ranges under SM1600 cyclic loading in marine Exposure C2?</div>
              <div><strong>2. MRWA-SRC-GEO-019 §4.1 Socket:</strong> Have you justified φg for 6.5 m rock sockets into variable Tamala Limestone under 1:2000 AEP scour?</div>
            </div>
          `,
          actionsHtml: `
            <button type="button" class="action-btn teal" data-gem-act="open-as5100">Open AS 5100 &amp; Geotech</button>
            <button type="button" class="action-btn secondary" data-gem-act="copy-text">Copy Challenge Checklist</button>
          `,
          plainText: "HAL 3 AI Challenger Checks: (1) Verify AS 5100.5 §8.1 SM1600 stay-cable fatigue in Exposure C2; (2) Confirm AS 5100.3 §6.4 & MRWA-SRC-GEO-019 §4.1 6.5 m Tamala Limestone pile socket φg under 1:2000 AEP scour."
        };
      }

      if (selectedTextContext) {
        const refined = `${selectedTextContext.replace(/\.$/, "")}—challenged and verified against AS 5100.5 §8.1 Exposure Classification C2 durability limits and MRWA-SRC-GEO-019 §4.1 Tamala Limestone socket verification coring.`;
        return {
          mode: "l3-refine",
          label: "HAL 3 AI Challenger & Refinement · Decision Author: Human",
          html: `<p>${escapeHtml(refined)}</p>`,
          plainText: refined,
          actionsHtml: `
            <button type="button" class="action-btn primary" data-gem-act="replace-sel" data-gem-level="3">Apply Human-Led Refinement</button>
            <button type="button" class="action-btn secondary" data-gem-act="open-as5100">Check AS 5100</button>
          `
        };
      }

      const humanAuthoredApproach = prompt.length > 24 && !/\b(challenge my|check)\b/.test(lower);
      if (humanAuthoredApproach) {
        const refinedHuman = `Human-authored engineering rationale (${prompt.replace(/\.$/, "")}) — verified against AS 5100.5 §8.1 marine Exposure C2 fatigue criteria and MRWA-SRC-GEO-019 §4.1 Tamala Limestone socket controls.`;
        return {
          mode: "l3-challenged-approach",
          label: "HAL 3 AI Challenger Complete · Decision Author: Human",
          html: `
            <div style="margin-bottom:6px;"><span class="wf-badge verified">Human Approach Captured · AI Challenger Active</span></div>
            <p style="margin-bottom:8px;">${escapeHtml(refinedHuman)}</p>
            <div class="verify-provenance-box">
              <div><strong>AI Challenge Check:</strong> Confirm closed-loop spoil containment in PASS silts (MRWA-SRC-GEO-019 §5.2) and 1:2000 AEP scour allowances before finalising.</div>
            </div>
          `,
          plainText: refinedHuman,
          actionsHtml: `
            <button type="button" class="action-btn primary" data-gem-act="insert-doc" data-gem-level="3">Insert Human-Authored Approach</button>
            <button type="button" class="action-btn secondary" data-gem-act="open-as5100">Open AS 5100</button>
          `
        };
      }

      const challengeText = "AI Challenger (AS 5100.5 & Geotech): Confirm (a) cable-stay anchorage corrosion protection for 100-year Exposure C2 tidal splash zones, (b) closed-loop cased piling spoil containment in Swan River PASS silts (MRWA-SRC-GEO-019 §5.2), and (c) differential settlement between the two extradosed tower piers.";
      return {
        mode: "l3-challenge",
        label: "HAL 3 AI Challenger · AS 5100 Stress-Test",
        html: `
          <p style="margin-bottom:8px;">${escapeHtml(challengeText)}</p>
          <div class="hoc-meta">Type your engineering approach or select your draft in Section 3 to refine it under Human Authorship provenance.</div>
        `,
        plainText: challengeText,
        actionsHtml: `
          <button type="button" class="action-btn teal" data-gem-act="open-as5100">Open AS 5100 in Split View</button>
          <button type="button" class="action-btn secondary" data-gem-act="copy-text">Copy Notes</button>
        `
      };
    }

    // LEVEL 2: HUMAN SELECTION (AI PROPOSES COMPARATIVE OPTION A/B/C -> HUMAN MUST CHOOSE)
    if (level === 2) {
      const cardsHtml = L2_OPTIONS.map((opt) => `
        <div class="option-choice-card" data-l2-opt="${escapeHtml(opt.id)}">
          <div class="option-choice-top">
            <span class="option-choice-title">${escapeHtml(opt.label)}</span>
            <span class="wf-badge const">${escapeHtml(opt.badge)}</span>
          </div>
          <div class="option-choice-desc">${escapeHtml(opt.text)}</div>
          <div>
            <button type="button" class="wf-inline-btn teal" data-select-l2="${escapeHtml(opt.id)}">Select &amp; Insert Option</button>
          </div>
        </div>
      `).join("");

      return {
        mode: "l2-options",
        label: "L2 Human Selection · Choose Staging Option A, B, or C",
        html: `
          <div style="margin-bottom:6px; font-size:12px; color:var(--text-secondary);">
            Under Level 2 governance, VerifAI cannot pick a construction staging methodology unilaterally. Compare the three AS 5100.2 compliant options and explicitly select one:
          </div>
          <div class="option-choice-grid">${cardsHtml}</div>
        `,
        actionsHtml: `
          <button type="button" class="action-btn secondary" data-gem-act="open-marine">Open MRWA-SRC-MAR-012</button>
        `
      };
    }

    // LEVEL 1: HUMAN APPROVAL (FULL DRAFTING PERMITTED -> ENTERS VERIFY -> APPROVE -> RECORD)
    let generated = "";
    if (selectedTextContext) {
      generated = `${selectedTextContext.replace(/\.$/, "")}, aligned with Main Roads WA Swan River Crossings corridor requirements and Whadjuk Noongar public realm outcomes.`;
    } else if (lower.includes("heritage") || lower.includes("whadjuk")) {
      generated = "Co-designed in partnership with Whadjuk Elders, the Walyalup Bridge integrates architectural feature lighting and interpretive public art celebrating the Waugyl and Aligia Dwert Biddi trails, while retaining curated sections of the 1939 timber pylons beside expanded Naval Store community open space.";
    } else if (lower.includes("summarize") || lower.includes("summary")) {
      generated = "Executive Summary: Our Swan River Crossings Alliance tender delivers Australia's first extradosed bridge (Walyalup Bridge) with reduced in-river piers, 4.0 m western and 3.0 m eastern active paths, Canning Highway grade separation to Beach Street, and a reconciled " + TENDER.price.d8 + " tender price under AS 5100:2017.";
    } else {
      generated = "Replacing the 80-year-old timber Fremantle Traffic Bridge, the new crossing delivers two traffic lanes each way, dedicated 4.0 m western and 3.0 m eastern active transport paths, and grade-separated Canning Highway access into Beach Street to unlock landscaped public space around the Naval Store.";
    }

    return {
      mode: "l1-draft",
      label: "L1 Human Approval · AI Draft Ready (Verify Required)",
      html: `<p>${escapeHtml(generated)}</p>`,
      plainText: generated,
      actionsHtml: selectedTextContext
        ? `
          <button type="button" class="action-btn primary" data-gem-act="replace-sel" data-gem-level="1">Replace selection</button>
          <button type="button" class="action-btn secondary" data-gem-act="insert-doc" data-gem-level="1">Insert below</button>
          <button type="button" class="action-btn secondary" data-gem-act="copy-text">Copy</button>
        `
        : `
          <button type="button" class="action-btn primary" data-gem-act="insert-doc" data-gem-level="1">Insert into doc</button>
          <button type="button" class="action-btn secondary" data-gem-act="copy-text">Copy</button>
        `
    };
  }

  function triggerGemini(prompt) {
    if (!prompt || geminiBusy) return;
    geminiBusy = true;
    lastAiPrompt = prompt;
    promptInput.value = "";
    sendBtn.disabled = true;
    sendBtn.classList.remove("ready");
    headerSparkle.classList.add("sparkle-spin");

    responseWrapper.classList.add("active");
    responseContent.innerHTML = `
      <div class="shimmer-box">
        <div class="shimmer-line w-full"></div>
        <div class="shimmer-line w-85"></div>
        <div class="shimmer-line w-60"></div>
      </div>
    `;
    syncGeminiHeightVar();

    setTimeout(() => {
      geminiBusy = false;
      headerSparkle.classList.remove("sparkle-spin");
      const res = buildConstitutionalGeminiResponse(prompt);
      lastAiText = res.plainText || "";

      responseContent.innerHTML = `
        <div class="ai-output" data-gemini-mode="${escapeHtml(res.mode)}">
          <div class="ai-output-label">${escapeHtml(res.label)}</div>
          <div>${res.html}</div>
          <div class="ai-actions">${res.actionsHtml || ""}</div>
        </div>
      `;
      syncGeminiHeightVar();
    }, 340);
  }

  function insertAiParagraph(text, level, promptNote, citations = []) {
    aiSegmentCounter++;
    const segId = `ai-seg-${aiSegmentCounter}`;
    const citeChipsHtml = citations.map((c) => {
      const doc = SOURCE_DOCS[c.docId];
      const cl = doc && (doc.clauses || []).find((x) => x.id === c.clauseId);
      if (!doc || !cl) return "";
      return ` <span class="cite-chip" contenteditable="false" data-kind="${escapeHtml(doc.kind)}" data-doc-id="${escapeHtml(doc.id)}" data-clause="${escapeHtml(cl.id)}">${escapeHtml(cl.citeLabel)}</span>`;
    }).join("");

    const sourcesSummary = citations.length
      ? citations.map((c) => SOURCE_DOCS[c.docId]?.code).filter(Boolean).join(", ")
      : (TOPIC_MAP[activeSectionTopic]?.docIds || []).map((id) => SOURCE_DOCS[id]?.code).filter(Boolean).join(", ");

    const p = document.createElement("p");
    p.className = "ai-segment doc-inserted";
    p.dataset.sectionLevel = String(level);
    p.dataset.sectionTopic = activeSectionTopic;
    p.dataset.aiId = segId;
    p.dataset.aiLevel = String(level);
    p.dataset.aiStatus = "unverified";
    p.dataset.aiPrompt = promptNote || lastAiPrompt;
    p.dataset.aiTime = formatAwstNow();
    p.dataset.aiSources = sourcesSummary || "MRWA-SRC-HER-007";
    p.innerHTML = `${escapeHtml(text)}${citeChipsHtml}`;

    // Insert right after the currently active section or at end of docContent
    const sectionMap = { overview: "sec-overview", marine: "sec-marine", structural: "sec-structural", budget: "sec-budget" };
    const anchorHeading = document.getElementById(sectionMap[activeSectionTopic]);
    if (anchorHeading && anchorHeading.nextElementSibling) {
      anchorHeading.nextElementSibling.insertAdjacentElement("afterend", p);
    } else {
      docContent.appendChild(p);
    }

    p.scrollIntoView({ behavior: MOTION ? "smooth" : "auto", block: "center" });
    updateWordCount();
    refreshWorkflowUI();
    scheduleSave();

    // Log continuous provenance to Decision Ledger
    const lvlInfo = AUTHORITY_LEVELS[level] || AUTHORITY_LEVELS[1];
    liveLedgerEvents.unshift({
      task: promptNote || `Inserted content in ${activeSectionTopic}`,
      hal: level,
      author: lvlInfo.decisionAuthor,
      execution: lvlInfo.executionOwner,
      approval: "Human (Queued for Verify)",
      status: "Logged Live",
      badgeClass: "const",
      time: formatAwstNow()
    });
    showToast(`Inserted under HAL ${level} provenance — logged to Decision Ledger`);
  }

  function replaceGeminiSelection(text, level) {
    if (!geminiSelectionRange || !docContent.contains(geminiSelectionRange.commonAncestorContainer)) {
      insertAiParagraph(text, level, lastAiPrompt);
      return;
    }
    aiSegmentCounter++;
    const span = document.createElement("span");
    span.className = "ai-segment doc-inserted";
    span.dataset.aiId = `ai-seg-${aiSegmentCounter}`;
    span.dataset.aiLevel = String(level);
    span.dataset.aiStatus = "unverified";
    span.dataset.aiPrompt = lastAiPrompt || `L${level} refinement`;
    span.dataset.aiTime = formatAwstNow();
    span.dataset.aiSources = "Human-selected refinement";
    span.textContent = text;

    geminiSelectionRange.deleteContents();
    geminiSelectionRange.insertNode(span);
    geminiSelectionRange = null;
    selectedTextContext = "";
    contextBadge.classList.remove("active");

    updateWordCount();
    refreshWorkflowUI();
    scheduleSave();
    showToast(`Selection refined under L${level} provenance`);
  }

  responseContent.addEventListener("click", async (e) => {
    // L2 Option selection button
    const l2Btn = e.target.closest("[data-select-l2]");
    if (l2Btn) {
      const opt = L2_OPTIONS.find((o) => o.id === l2Btn.dataset.selectL2);
      if (opt) {
        insertAiParagraph(
          `${opt.label}: ${opt.text}`,
          2,
          `Human selected ${opt.label} from L2 comparative staging alternatives`,
          opt.citations
        );
      }
      return;
    }

    const actBtn = e.target.closest("[data-gem-act]");
    if (!actBtn) return;
    const act = actBtn.dataset.gemAct;
    const lvl = parseInt(actBtn.dataset.gemLevel || String(activeConstLevel), 10);

    if (act === "insert-doc" && lastAiText) {
      insertAiParagraph(lastAiText, lvl, lastAiPrompt, [
        { docId: "mrwa-src-her-007", clauseId: "her-2-1" }
      ]);
    } else if (act === "replace-sel" && lastAiText) {
      replaceGeminiSelection(lastAiText, lvl);
    } else if (act === "open-excel") {
      openSourcePane("mrwa-src-bud-2026", "cell-d8");
      showToast("Opened Finance Excel workbook (MRWA-SRC-BUD-2026.xlsx)");
    } else if (act === "cite-d8") {
      const doc = SOURCE_DOCS["mrwa-src-bud-2026"];
      insertCitationChipIntoDoc(doc, "MRWA-SRC-BUD-2026.xlsx · D8", "cell-d8");
    } else if (act === "open-as5100") {
      openSourcePane("as-5100-bridge", "as5100-5-1");
    } else if (act === "open-marine") {
      openSourcePane("mrwa-src-mar-012", "mar-3-1");
    } else if (act === "copy-text" && lastAiText) {
      try { await navigator.clipboard.writeText(lastAiText); } catch (err) {}
      showToast("Copied to clipboard");
    }
  });

  // ============================================================
  // GLOBAL DISMISS & KEYBOARD SHORTCUTS
  // ============================================================
  document.addEventListener("click", (e) => {
    if (currentAppView !== "document") return;

    if (!e.target.closest(".liquid-popover") && !e.target.closest(".liquid-toolbar") && !e.target.closest("#selectionPill")) {
      closeAllPopovers();
    }

    if (slashOpen && !slashMenu.contains(e.target)) {
      closeSlashMenu();
    }

    if (
      geminiExpanded &&
      !geminiAnchor.contains(e.target) &&
      !e.target.closest("#selRefineBtn") &&
      !e.target.closest(".const-level-pill") &&
      !e.target.closest(".wf-step[data-wf-step='create']") &&
      !e.target.closest("#slashMenu") &&
      !e.target.closest("#sourcePane")
    ) {
      // Keep Gemini open when working inside the document or source pane; collapse only if explicitly clicking outside backdrop or Close button
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (isAnyPopoverOpen()) {
        closeAllPopovers();
      } else if (slashOpen) {
        closeSlashMenu();
      } else if (geminiExpanded) {
        setGeminiExpanded(false);
      } else if (document.body.classList.contains("split-active")) {
        closeSourcePane();
      }
    }
  });

  window.addEventListener("resize", () => {
    if (geminiExpanded) syncGeminiHeightVar();
    if (isAnyPopoverOpen() || slashOpen || selectionPill.classList.contains("visible")) {
      closeAllPopovers();
      closeSlashMenu();
      hideSelectionPill();
    }
  });

  // ============================================================
  // INITIALIZATION
  // ============================================================
  initHaWorkspace();
  renderHierarchyLayer();
  renderAuthorityMatrix();
  renderScopeMatrix();
  initSocraticDiscovery();
  renderLedgerView();
  syncChecklists();
  updateWordCount();
  refreshWorkflowUI();
  syncGeminiConstitutionUI();
})();
