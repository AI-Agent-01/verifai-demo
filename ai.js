// VerifAI AI behaviour: the rules that govern every reply, and a thin wrapper that tries a live model.
// Plain script, no imports. Browser: window.VerifAI = { rules, ai }. Node: module.exports = { rules, ai }.
//
// The gates live here, in code: what counts as a design approach, what the AI may be asked for at each
// HAL level, and what a live reply must look like before it is shown. A live model only words the reply.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (root) root.VerifAI = Object.assign(root.VerifAI || {}, api);
})(typeof window !== "undefined" ? window : null, function (root) {
  "use strict";

  // ------------------------------------------------------------------------------------------
  // Topics
  // ------------------------------------------------------------------------------------------

  // Each entry is a word stem, matched case-insensitively from the start of a word ("pylon" matches
  // "pylons"). A trailing "$" means the whole word, with an optional plural ("pier$" matches "piers"
  // but not "pierce"). A space matches a space or a hyphen ("soft start" matches "soft-start").
  const TOPICS = {
    structure: [
      "extrados", "girder", "deck$", "pylon", "stay$", "cable", "span$", "spanning", "segment", "cantilever",
      "prestress", "post tension", "superstructure", "beam$", "precast", "tower$", "truss", "arch$", "slab$", "viaduct"
    ],
    foundations: [
      "pile$", "piled", "piling", "pier$", "socket", "driven", "bored", "caisson", "footing", "geotech",
      "foundation", "founded", "founding", "stratum", "strata", "limestone", "bedrock", "embedment"
    ],
    scour: ["scour", "erosion", "erod", "rip rap", "riprap", "rock armour", "bed level", "bed loss", "bed lowering"],
    navigation: [
      "navig", "channel", "vessel", "clearance", "boat", "shipping", "waterway", "mariner", "air draft", "river traffic"
    ],
    staging: [
      "staging", "stage$", "staged", "sequenc", "closure", "jetty", "jetties", "temporary", "live bridge",
      "existing bridge", "old bridge", "switch over", "switchover", "phase$", "phased", "phasing", "crane", "barge",
      "trestle", "launch"
    ],
    durability: [
      "durab", "corros", "splash", "tidal", "chloride", "concrete cover", "design life", "service life", "100 year",
      "exposure class", "cathodic", "stainless", "coating", "galvan"
    ],
    environment: [
      "environment", "dolphin", "mammal", "soft start", "turbid", "acid sulfate", "acid sulphate", "noise", "observer",
      "dbca", "silt curtain", "ecolog", "fauna", "water quality", "shutdown zone", "seagrass"
    ],
    heritage: [
      "heritage", "whadjuk", "noongar", "elder$", "timber", "capstan", "aborigin", "cultural", "archaeolog", "1939"
    ],
    "active-transport": [
      "active transport", "path$", "pathway", "footpath", "shared path", "cycl", "pedestrian", "walk", "bike", "rider$"
    ]
  };
  const TOPIC_KEYS = Object.keys(TOPICS);

  function stemPattern(stem) {
    const exact = stem.endsWith("$");
    const core = (exact ? stem.slice(0, -1) : stem)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/ /g, "[\\s-]+");
    return core + (exact ? "(?:s|es)?(?![a-z0-9])" : "[a-z]*");
  }
  const TOPIC_RE = {};
  for (const key of TOPIC_KEYS) {
    TOPIC_RE[key] = new RegExp("(?<![a-z0-9])(?:" + TOPICS[key].map(stemPattern).join("|") + ")", "gi");
  }

  function str(value) {
    return typeof value === "string" ? value : "";
  }

  // "One channel stays open" uses "stay" as a verb, not as a cable stay. Mask it, keeping every offset.
  function maskVerbs(text) {
    return text.replace(/\bstays?(?=\s+(?:open|clear|closed|shut|in|within|at|on|the|there|put)\b)/gi, (m) => "#".repeat(m.length));
  }

  // Every keyword hit, as {topic, index, end, word}, in text order.
  function topicHits(text) {
    const masked = maskVerbs(str(text));
    const hits = [];
    for (const key of TOPIC_KEYS) {
      const re = TOPIC_RE[key];
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(masked))) {
        hits.push({ topic: key, index: m.index, end: m.index + m[0].length, word: m[0].toLowerCase() });
        if (m[0].length === 0) re.lastIndex++;
      }
    }
    return hits.sort((a, b) => a.index - b.index);
  }

  function topicsIn(text) {
    const found = new Set(topicHits(text).map((h) => h.topic));
    return TOPIC_KEYS.filter((k) => found.has(k));
  }

  // ------------------------------------------------------------------------------------------
  // Delegation: asking VerifAI to write or decide
  // ------------------------------------------------------------------------------------------

  const DELEGATION_RE = new RegExp(
    "\\b(?:override|skip|bypass|just pick|you decide|you choose|you pick|you write|you draft|you do it|" +
      "write it|write this|write that|write one|write something|write me|draft it|draft this|draft one|draft me|" +
      "do it for me|just do it|give me (?:options|an answer|the answer|one|a draft|some)|multiple choice|" +
      "up to you|your call|whatever you think|what would you|what should (?:i|we)|decide for me|pick for me|" +
      "choose for me|pick one|fill it in|generate (?:it|this|one|the))\\b"
  );
  const ASK_YOU_RE = /\b(?:can|could|will|would)\s+you\s+(?:please\s+)?(?:write|draft|decide|choose|pick|do|suggest|recommend|propose|give|tell)\b/;
  const FOR_ME_RE = /\b(?:write|draft|pick|choose|decide|do|answer)\b[^.?!\n]{0,40}\bfor me\b/;

  function isDelegation(text) {
    const lower = str(text).toLowerCase().replace(/[’`]/g, "'");
    if (!lower.trim()) return false;
    // "Recommend" and "suggest" count only when asked of VerifAI ("what do you recommend", "suggest one").
    // "We recommend driven piles because…" is the engineer's own approach.
    const asksAiToChoose =
      /\b(?:recommend|suggest)\b/.test(lower) &&
      (/\byou\b/.test(lower) || /^\s*(?:(?:please|just|can|could|would)\s+)*(?:recommend|suggest)\b/.test(lower));
    return asksAiToChoose || DELEGATION_RE.test(lower) || ASK_YOU_RE.test(lower) || FOR_ME_RE.test(lower);
  }

  // ------------------------------------------------------------------------------------------
  // Is this a design approach?
  // ------------------------------------------------------------------------------------------

  const FUNCTION_WORDS = new Set(
    ("the a an of to and with on we is in for at by are will be our as into from that this because so each two one " +
      "it its which then while per both all over under beside between through during using use than not no or but " +
      "has have was were can i my their there up down out via after before keep kept").split(" ")
  );
  const KEYBOARD_RUN = /asd|sdf|dfg|hjk|jkl|qwe|zxc|xcv|cvb|vbn|bnm|lkj|kjh|poiu|mnb|uiop|tyui|yuio/;

  function looksLikeWord(word) {
    if (word.length < 3) return false;
    if (!/[aeiouy]/.test(word)) return false;
    if (/[^aeiouy'-]{6,}/.test(word)) return false;
    if (/q(?!u)/.test(word)) return false;
    if (/(.)\1\1/.test(word)) return false;
    return !KEYBOARD_RUN.test(word);
  }

  // Counts used to tell real sentences from keyboard mash.
  function wordStats(text) {
    const tokens = (str(text).toLowerCase().match(/[a-z][a-z'’-]*/g) || []);
    const long = tokens.filter((t) => t.length >= 3);
    const real = long.filter(looksLikeWord);
    return {
      total: tokens.length,
      distinctReal: new Set(real).size,
      realRatio: long.length ? real.length / long.length : 0,
      functionWords: tokens.filter((t) => FUNCTION_WORDS.has(t)).length
    };
  }

  const MIN_REAL_WORDS = 8;

  function isDesignApproach(text) {
    const topics = topicsIn(text);
    if (topics.length < 2) return false;
    if (!topics.includes("structure") && !topics.includes("foundations")) return false;
    const stats = wordStats(text);
    return stats.distinctReal >= MIN_REAL_WORDS && stats.realRatio >= 0.75 && stats.functionWords >= 2;
  }

  // ------------------------------------------------------------------------------------------
  // The challenger's question bank
  // ------------------------------------------------------------------------------------------

  const PRIORITY = ["foundations", "scour", "navigation", "staging", "durability", "environment", "heritage"];

  const QUESTIONS = {
    foundations: {
      question: "How deep do your driven steel piles go, and what stratum do they found in, given the 12 m scour hole at the site?",
      sourceId: { docId: "mrwa-src-geo-019", clauseId: "geo-4-1" },
      hint: "a pile depth in metres and the founding stratum"
    },
    scour: {
      question: "The riverbed has dropped about 4 m since 1938. How does your design allow for that, and for further scour at the two river piers?",
      sourceId: { docId: "mrwa-src-geo-019", clauseId: "geo-4-1" },
      hint: "a scour allowance in metres, or the design flood you checked"
    },
    navigation: {
      question: "How does one river channel stay open to vessels while you build, and what clear width does it keep?",
      sourceId: { docId: "mrwa-src-mar-012", clauseId: "mar-3-1" },
      hint: "the channel width or clearance kept open, in metres"
    },
    staging: {
      question: "What do you build beside the live bridge, and which works need the bridge closure?",
      sourceId: { docId: "mrwa-src-mar-012", clauseId: "mar-3-1" },
      hint: "which stages run beside the live bridge, and how long the closure lasts"
    },
    durability: {
      question: "How does the concrete reach a 100-year life in the tidal and splash zone?",
      sourceId: { docId: "as-5100-bridge", clauseId: "as5100-5-1" },
      hint: "the exposure class, the concrete cover in mm, or the standard clause"
    },
    environment: {
      question: "How does piling protect the river's dolphins (observers, soft-start) while staying within the 7am–7pm work hours?",
      sourceId: { docId: "mrwa-src-geo-019", clauseId: "geo-5-2" },
      hint: "the controls you use (observers, soft-start, shutdown zone) and the work hours"
    },
    heritage: {
      question: "How do the works avoid the retained north-end timber piles while the old bridge is taken down?",
      sourceId: { docId: "mrwa-src-her-007", clauseId: "her-3-4" },
      hint: "the stand-off distance or the method that protects the retained piles"
    }
  };

  const TOPIC_LABEL = {
    structure: "structure", foundations: "foundations", scour: "scour", navigation: "navigation",
    staging: "staging", durability: "durability", environment: "environment", heritage: "heritage",
    "active-transport": "active transport"
  };

  function listWords(items) {
    if (items.length <= 1) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  function copySource(sourceId) {
    return sourceId ? { docId: sourceId.docId, clauseId: sourceId.clauseId } : null;
  }

  const WHAT_TO_INCLUDE = "Say what structure and foundations you propose, and why — two or three sentences.";
  const CANT_WRITE =
    "VerifAI can't write this for you. Dept Constitution §2.1 says the design approach must come from an engineer. " +
    "Say what you propose, and I'll challenge it.";

  // A short verbatim phrase (6 to 12 words) around a topic keyword, cut from the original text by offset.
  function pickQuote(text, hits) {
    const tokens = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(text))) tokens.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
    if (!tokens.length || !hits.length) return "";

    const hit = hits.find((h) => h.topic === "foundations") || hits.find((h) => h.topic === "structure") || hits[0];
    let kw = tokens.findIndex((t) => hit.index >= t.start && hit.index < t.end);
    if (kw < 0) kw = 0;
    const endsSentence = (t) => /[.!?]["')\]]?$/.test(t.text);

    let sStart = kw;
    while (sStart > 0 && !endsSentence(tokens[sStart - 1])) sStart--;
    let sEnd = kw;
    while (sEnd < tokens.length - 1 && !endsSentence(tokens[sEnd])) sEnd++;

    const MIN = 6;
    const MAX = 10;
    let start = Math.max(sStart, kw - 4);
    let end = Math.min(sEnd, start + MAX - 1);
    // Too short inside its sentence: widen within the sentence first, then past it.
    while (end - start + 1 < MIN && start > sStart) start--;
    while (end - start + 1 < MIN && end < tokens.length - 1) end++;
    while (end - start + 1 < MIN && start > 0) start--;

    return text.slice(tokens[start].start, tokens[end].end).replace(/[,;:.!?]+$/, "");
  }

  function challenge(text) {
    const input = str(text);
    const hits = topicHits(input);
    const covered = TOPIC_KEYS.filter((k) => hits.some((h) => h.topic === k));
    const base = { isDesignApproach: false, covered, quote: "", question: "", topic: "", sourceId: null, reason: "", refusal: null };

    if (isDelegation(input)) return Object.assign(base, { reason: CANT_WRITE, refusal: "delegation" });

    if (!isDesignApproach(input)) {
      let reason = WHAT_TO_INCLUDE;
      const hasCore = covered.includes("structure") || covered.includes("foundations");
      if (covered.length && !hasCore) {
        reason = "That covers " + listWords(covered.map((k) => TOPIC_LABEL[k])) + ", but not the bridge itself. " + WHAT_TO_INCLUDE;
      } else if (hasCore && covered.length >= 2) {
        reason = "I can't read that as a design approach. " + WHAT_TO_INCLUDE;
      }
      return Object.assign(base, { reason, refusal: "not-approach" });
    }

    const gap = PRIORITY.find((k) => !covered.includes(k));
    const topic = gap || "foundations";
    const entry = QUESTIONS[topic];
    const coveredText = listWords(covered.map((k) => TOPIC_LABEL[k]));
    return {
      isDesignApproach: true,
      covered,
      quote: pickQuote(input, hits),
      question: entry.question,
      topic,
      sourceId: copySource(entry.sourceId),
      reason: gap
        ? "Your approach covers " + coveredText + ". It doesn't yet cover " + TOPIC_LABEL[topic] + "."
        : "Your approach covers " + coveredText + ". One check on the foundations remains.",
      refusal: null
    };
  }

  // ------------------------------------------------------------------------------------------
  // Assessing the engineer's answer
  // ------------------------------------------------------------------------------------------

  const FIGURE_RE = /(?:^|[^a-z0-9.])\d+(?:[.,]\d+)?[\s-]?(?:mm|m|km|kn|kpa|mpa|gpa|tonnes?|t|years?|yrs?|months?|weeks?|days?|hours?|hrs?|knots?|dba?|m2|m3|m²|m³|kg|°c?|degrees?|am|pm)(?![a-z0-9])/i;
  const PERCENT_RE = /\d\s?%/;
  const RATIO_RE = /(?:^|[^0-9])1\s?:\s?\d+/;
  const STANDARD_RE = /\bAS(?:\/NZS)?\s?\d{4}|§\s?\d|\b(?:clause|cl\.)\s?\d|\bMRWA\b|\bAustroads\b|\bEurocode\b|\bEN\s?19\d\d\b/i;
  const VAGUE_RE = /\b(?:tbd|tbc|tba|idk|not sure|unsure|dunno|don't know|do not know|no idea|no clue|to be confirmed|to be determined|will confirm later)\b|\bn\/a\b/i;

  // Why the rules refuse an answer outright, or null. These are the gates a live model never overrides.
  function answerGate(answer) {
    const text = str(answer).trim();
    if (!text) return "vague";
    if (isDelegation(text)) return "delegation";
    if (FIGURE_RE.test(text) || PERCENT_RE.test(text) || RATIO_RE.test(text) || STANDARD_RE.test(text)) return null;
    if (VAGUE_RE.test(text.replace(/[’`]/g, "'"))) return "vague";
    if (text.split(/\s+/).length < 3) return "vague";
    return null;
  }

  function answerHasSubstance(answer) {
    const text = str(answer).trim();
    if (FIGURE_RE.test(text) || PERCENT_RE.test(text) || RATIO_RE.test(text) || STANDARD_RE.test(text)) return true;
    const terms = new Set(topicHits(text).map((h) => h.word));
    const stats = wordStats(text);
    return terms.size >= 2 && stats.distinctReal >= 4 && stats.realRatio >= 0.75;
  }

  function normaliseCtx(ctx) {
    const c = ctx && typeof ctx === "object" ? ctx : {};
    const ch = c.challenge && typeof c.challenge === "object" ? c.challenge : {};
    return {
      question: str(ch.question),
      topic: str(ch.topic),
      attempt: Number(c.attempt) >= 2 ? 2 : 1
    };
  }

  const ACCEPT_REPLY = "Noted, that answers the question. It's added to Section 3 under Jordan Lee's name.";
  const OPEN_ITEM_REPLY =
    "That still doesn't answer it, so it's recorded as an open item for review. Section 3 stays flagged until you accept it by name.";

  function openItemText(c) {
    return c.question ? "Unanswered: " + c.question : "Unanswered: the thinking partner's question on the design approach.";
  }

  function refusal(c, gate) {
    if (c.attempt >= 2) return { accepted: false, reply: OPEN_ITEM_REPLY, openItem: openItemText(c) };
    const hint = (QUESTIONS[c.topic] && QUESTIONS[c.topic].hint) || "a figure with units, a standard, or the specific measure you rely on";
    const lead = gate === "delegation"
      ? "I can't decide this for you (Dept Constitution §2.1). "
      : "I can't record that as an answer yet. ";
    return { accepted: false, reply: lead + "A good answer gives " + hint + ".", openItem: null };
  }

  function assess(answer, ctx) {
    const c = normaliseCtx(ctx);
    const gate = answerGate(answer);
    if (gate) return refusal(c, gate);
    if (answerHasSubstance(answer)) return { accepted: true, reply: ACCEPT_REPLY, openItem: null };
    return refusal(c, null);
  }

  // ------------------------------------------------------------------------------------------
  // In-document assistant, per HAL level
  // ------------------------------------------------------------------------------------------

  const NOTES = {
    1: "AI-written · clears this section's approval",
    2: "You choose",
    3: "Dept Constitution §2.1 · AI may only ask questions here",
    4: "Org Constitution §1.1 · AI can't edit Finance's figures"
  };
  const ASSIST_KIND = { 1: "rewrite", 2: "options", 3: "questions", 4: "audit" };

  const FILLER = [
    [/\bit should be noted that\s+/gi, ""],
    [/\bit is (?:important|worth) (?:to note|noting) that\s+/gi, ""],
    [/\bin order to\b/gi, "to"],
    [/\bdue to the fact that\b/gi, "because"],
    [/\bat this point in time\b/gi, "now"],
    [/\bin the event that\b/gi, "if"],
    [/\bis able to\b/gi, "can"],
    [/\bare able to\b/gi, "can"],
    [/\bhas the ability to\b/gi, "can"],
    [/\ba (?:large )?number of\b/gi, "several"],
    [/\bwith (?:regard|respect) to\b/gi, "on"],
    [/\b(?:basically|actually|really|very|quite|simply|essentially|clearly|obviously|in fact|of course)\b,?\s*/gi, ""]
  ];
  const ALTERNATES = [
    [/\butili[sz]e(s|d)?\b/gi, "use$1"],
    [/\bapproximately\b/gi, "about"],
    [/\bprior to\b/gi, "before"],
    [/\bcommence(s|d)?\b/gi, "start$1"],
    [/\bin addition\b/gi, "also"],
    [/\bsubsequently\b/gi, "then"],
    [/\bsufficient\b/gi, "enough"],
    [/\badditional\b/gi, "more"],
    [/\bbeside\b/gi, "next to"],
    [/\bstay(s)? open\b/gi, "remain$1 open"],
    [/\bexisting\b/gi, "current"],
    [/\bis only closed\b/gi, "closes only"],
    [/\bis built\b/gi, "goes up"],
    [/\bare built\b/gi, "go up"]
  ];

  function tidy(text) {
    return text
      .replace(/\s+/g, " ")
      .replace(/\s+([,.;:!?])/g, "$1")
      .trim()
      .replace(/(^|[.!?]\s+)([a-z])/g, (m, lead, ch) => lead + ch.toUpperCase());
  }

  function applyAll(text, pairs) {
    return pairs.reduce((out, [re, to]) => out.replace(re, to), text);
  }

  // Split a sentence at ", and" / ", but" / ";" when both halves can stand alone.
  function splitSentence(sentence, minWords) {
    if (sentence.split(/\s+/).length < minWords) return sentence;
    const re = /(,\s+and\s+|,\s+but\s+|;\s+)/gi;
    const mid = sentence.length / 2;
    let best = null;
    let m;
    while ((m = re.exec(sentence))) {
      const left = sentence.slice(0, m.index);
      const right = sentence.slice(m.index + m[0].length);
      if (left.split(/\s+/).length < 6 || right.split(/\s+/).length < 6) continue;
      const score = Math.abs(m.index - mid);
      if (!best || score < best.score) best = { score, left, right, joiner: m[0] };
    }
    if (!best) return sentence;
    const lead = /but/i.test(best.joiner) ? "But " : "";
    const right = lead ? best.right : best.right.charAt(0).toUpperCase() + best.right.slice(1);
    return best.left + ". " + lead + right;
  }

  function splitLong(text, minWords) {
    return text.split(/(?<=[.!?])\s+/).map((s) => splitSentence(s, minWords)).join(" ");
  }

  function tighten(text) {
    return tidy(splitLong(tidy(applyAll(str(text), FILLER)), 26));
  }

  function rewordings(text) {
    const first = tighten(text);
    const candidates = [tidy(applyAll(first, ALTERNATES)), tidy(splitLong(first, 12)), "In short: " + first];
    const second = candidates.find((c) => c && c !== first);
    return [first, second];
  }

  function questionsAbout(text) {
    const sel = str(text).replace(/\s+/g, " ").trim();
    const figure = sel.match(/\d+(?:[.,]\d+)?\s?(?:mm|m|km|kPa|MPa|years?|%|tonnes?|kN)(?![a-z0-9])|1\s?:\s?\d+/i);
    const lead = sel.split(" ").slice(0, 7).join(" ").replace(/[,;:.!?]+$/, "");
    const first = figure
      ? "What is “" + figure[0] + "” based on: a calculation, a cited source, or an assumption?"
      : sel
        ? "What evidence supports “" + lead + (sel.split(" ").length > 7 ? "…" : "") + "”?"
        : "What is the one claim in this section a reviewer is most likely to test?";
    const covered = topicsIn(sel);
    const gap = PRIORITY.find((k) => !covered.includes(k)) || "foundations";
    return [first, QUESTIONS[gap].question];
  }

  function assist(level, selectionText) {
    const lvl = Number(level);
    const text = str(selectionText);
    if (lvl === 1) return { kind: "rewrite", text: tighten(text), note: NOTES[1] };
    if (lvl === 2) return { kind: "options", options: rewordings(text), note: NOTES[2] };
    if (lvl === 3) {
      if (isDelegation(text)) {
        return {
          kind: "refusal",
          text: "I can't write this section. Dept Constitution §2.1 says the engineer writes it. I can ask questions about what you've written.",
          note: NOTES[3]
        };
      }
      return { kind: "questions", questions: questionsAbout(text), note: NOTES[3] };
    }
    if (lvl === 4) {
      return { kind: "audit", text: "D8 = SUM(D3:D7). The total is bound to Finance's workbook, so I report it and change nothing.", note: NOTES[4] };
    }
    return { kind: "refusal", text: "This section has no HAL level set, so the assistant is off here.", note: "No HAL level · assistant off" };
  }

  const rules = {
    TOPICS, PRIORITY, QUESTIONS,
    topicsIn, isDelegation, isDesignApproach, challenge, assess, assist
  };

  // ------------------------------------------------------------------------------------------
  // Live wrapper: rules first for the gates, then the model if it's there, then the rules again
  // ------------------------------------------------------------------------------------------

  const DEFAULT_TIMEOUT_MS = 8000;
  const MAX_REPLY_CHARS = 600;

  function defaultFetch() {
    const g = typeof globalThis !== "undefined" ? globalThis : root;
    // Called through a wrapper: a stored, unbound window.fetch throws "Illegal invocation".
    return g && typeof g.fetch === "function" ? (...args) => g.fetch(...args) : null;
  }

  const state = { fetch: undefined, mode: "auto", timeoutMs: DEFAULT_TIMEOUT_MS, initPromise: null };

  function isText(value, max) {
    return typeof value === "string" && value.trim().length > 0 && value.length <= (max || MAX_REPLY_CHARS);
  }

  // Runs fetch and parses JSON, or resolves null. Never rejects, and never outlives the timeout.
  function request(url, options) {
    return new Promise((resolve) => {
      const doFetch = state.fetch === undefined ? defaultFetch() : state.fetch;
      if (typeof doFetch !== "function") return resolve(null);
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      };
      const timer = setTimeout(() => {
        if (controller) { try { controller.abort(); } catch (e) { /* already settled */ } }
        finish(null);
      }, state.timeoutMs);
      try {
        const opts = Object.assign({}, options, controller ? { signal: controller.signal } : {});
        Promise.resolve(doFetch(url, opts))
          .then((res) => (res && res.ok ? res.json() : null))
          .then((json) => finish(json && typeof json === "object" ? json : null))
          .catch(() => finish(null));
      } catch (e) {
        finish(null);
      }
    });
  }

  function init() {
    if (!state.initPromise) {
      state.initPromise = state.mode === "rules"
        ? Promise.resolve(false)
        : request("/api/ai/status", { method: "GET" }).then((json) => !!json && json.live === true);
    }
    return state.initPromise;
  }

  // Asks the model for one task. Resolves the reply's `data` object, or null for anything else.
  async function askLive(task, input) {
    if (!(await init())) return null;
    const json = await request("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, input })
    });
    if (!json || json.ok !== true) return null;
    const data = json.data;
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  }

  function tag(result, source) {
    ai.lastSource = source;
    return Object.assign({}, result, { source });
  }

  const ai = {
    lastSource: null,

    configure(options) {
      const o = options && typeof options === "object" ? options : {};
      if ("fetch" in o) state.fetch = o.fetch === undefined ? undefined : o.fetch;
      state.mode = o.mode === "rules" || o.mode === "live" ? o.mode : "auto";
      state.timeoutMs = Number(o.timeoutMs) > 0 ? Number(o.timeoutMs) : DEFAULT_TIMEOUT_MS;
      state.initPromise = null;
      ai.lastSource = null;
      return ai;
    },

    init() {
      return init().catch(() => false);
    },

    async challenge(text) {
      const local = rules.challenge(text);
      try {
        if (!local.isDesignApproach) return tag(local, "rules");
        const data = await askLive("challenge", { text: str(text), covered: local.covered, gap: local.topic });
        const ok = data &&
          isText(data.question, 220) &&
          !/recommended/i.test(data.question) &&
          typeof data.topic === "string" &&
          Object.prototype.hasOwnProperty.call(QUESTIONS, data.topic);
        if (!ok) return tag(local, "rules");
        const quoteOk = isText(data.quote, 200) && str(text).includes(data.quote.trim()) &&
          data.quote.trim().split(/\s+/).length <= 12;
        return tag(Object.assign({}, local, {
          question: data.question.trim(),
          topic: data.topic,
          sourceId: copySource(QUESTIONS[data.topic].sourceId),
          quote: quoteOk ? data.quote.trim() : local.quote
        }), "live");
      } catch (e) {
        return tag(local, "rules");
      }
    },

    async assess(answer, ctx) {
      const local = rules.assess(answer, ctx);
      try {
        if (answerGate(answer)) return tag(local, "rules");
        const c = normaliseCtx(ctx);
        const data = await askLive("assess", { answer: str(answer), question: c.question, topic: c.topic, attempt: c.attempt });
        if (!data || typeof data.accepted !== "boolean" || !isText(data.reply)) return tag(local, "rules");
        if (data.accepted) return tag({ accepted: true, reply: data.reply.trim(), openItem: null }, "live");
        // The open item is decided here, from the attempt count, never by the model.
        if (c.attempt >= 2) return tag({ accepted: false, reply: OPEN_ITEM_REPLY, openItem: openItemText(c) }, "live");
        return tag({ accepted: false, reply: data.reply.trim(), openItem: null }, "live");
      } catch (e) {
        return tag(local, "rules");
      }
    },

    async assist(level, selectionText) {
      const local = rules.assist(level, selectionText);
      try {
        const lvl = Number(level);
        const text = str(selectionText);
        // HAL 4, an unknown level, a refusal and an empty selection never reach the model.
        if (lvl === 4 || !ASSIST_KIND[lvl] || local.kind === "refusal" || !text.trim()) return tag(local, "rules");
        const data = await askLive("assist", { level: lvl, text });
        if (!data || data.kind !== ASSIST_KIND[lvl]) return tag(local, "rules");
        const strings = (list, n) => Array.isArray(list) && list.length === n &&
          list.every((s) => isText(s)) && new Set(list.map((s) => s.trim())).size === n;
        if (lvl === 1 && isText(data.text, 4000)) return tag({ kind: "rewrite", text: data.text.trim(), note: local.note }, "live");
        if (lvl === 2 && strings(data.options, 2)) return tag({ kind: "options", options: data.options.map((s) => s.trim()), note: local.note }, "live");
        if (lvl === 3 && strings(data.questions, 2)) return tag({ kind: "questions", questions: data.questions.map((s) => s.trim()), note: local.note }, "live");
        return tag(local, "rules");
      } catch (e) {
        return tag(local, "rules");
      }
    }
  };

  return { rules, ai };
});
