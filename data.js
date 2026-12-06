// ============================================================
// VERIFAI ORGANISATIONAL CONSTITUTION & SWAN RIVER CROSSINGS DATA
// "Automate the work. Preserve the judgement."
// ============================================================

window.CONSTITUTION_DATA = {
  brand: {
    name: "VerifAI",
    tagline: "Automate the work. Preserve the judgement.",
    pillars: [
      { key: "Govern", desc: "Hierarchical constitutional boundaries establish where AI operates autonomously and where human judgement is preserved." },
      { key: "Orchestrate", desc: "Task-level Human Agency Levels (HAL 1–4) dynamically distribute work across four degrees of human ownership." },
      { key: "Adapt", desc: "Decision provenance, auditing, and human-approved amendments continually improve responsibility distribution." }
    ]
  },

  project: {
    client: "Main Roads Western Australia",
    name: "Swan River Crossings (Walyalup Bridge) Construction Tender",
    ref: "MRWA-TND-2026-SRC-01",
    url: "https://www.mainroads.wa.gov.au/projects-initiatives/all-projects/metropolitan/swan-river-crossings/"
  },

  // Section 2: Hierarchical Constitution Layer (Inherit + Extend; child cannot weaken mandatory parent rules)
  constitutionHierarchy: [
    {
      id: "org",
      tier: "Organisational Constitution",
      badge: "Primary authority",
      scope: "Corporate policies · Legal obligations · Risk tolerances · Ethical standards",
      locked: true,
      rules: [
        "AI must never independently make binding financial commitments or modify approved CapEx ceilings (mandatory HAL 4).",
        "Every consequential deliverable must log full Decision Provenance distinguishing Authorship from Approval.",
        "Constitutional amendments may be recommended by the Learning Engine, but require explicit human owner approval."
      ]
    },
    {
      id: "dept",
      tier: "Department Constitution",
      badge: "Inherit + extend · Civil & Commercial",
      scope: "Engineering standards (AS 5100) · Core competencies · CPEng accountability",
      locked: true,
      rules: [
        "CPEng engineers must independently author novel structural design theses before AI refinement (mandatory HAL 3).",
        "Commercial managers & Finance own pricing strategy and painshare/gainshare risk caps.",
        "Routine HAL 1 compilation tasks may execute automatically and consolidate into batch verification."
      ]
    },
    {
      id: "team",
      tier: "Team / Project Constitution",
      badge: "Inherit + extend · Swan River Crossings",
      scope: "Main Roads WA tender format · Whadjuk heritage brief · Finance Excel binding",
      locked: false,
      rules: [
        "All tender CapEx numbers must bind directly to Finance's locked workbook (MRWA-SRC-BUD-2026.xlsx).",
        "Marine navigational staging alternatives must cite AS 5100.2 & MRWA-SRC-MAR-012 (currently HAL 2).",
        "Whadjuk Noongar Waugyl & Naval Store heritage narrative must cite MRWA-SRC-HER-007 (HAL 1 batch review)."
      ]
    }
  ],

  // Section 3: Four Human Agency Levels (HAL 1 - HAL 4)
  authorityLevels: {
    1: {
      level: 1,
      hal: "HAL 1",
      name: "Human approval",
      short: "HAL 1 · Human approval",
      lane: "AI-led work",
      description: "AI formulates and implements the solution. The human retains the ability to review, modify or reject it.",
      quote: '"Compile and format corridor & heritage documentation for batch review."',
      decisionAuthor: "AI",
      executionOwner: "AI",
      approvalOwner: "Human (batch review)",
      aiCan: "Draft complete prose, synthesize corridor context, and consolidate into batch verification.",
      aiRestricted: "Cannot self-verify or approve; every AI passage is logged in the Decision Ledger and verified before sign-off.",
      recoveryTool: "Batch Verify Inspector + one-click Verify & Next against linked internal briefs.",
      geminiModeLabel: "HAL 1 · Human Approval — Routine AI drafting permitted (batch Verify)",
      geminiPlaceholder: "Ask VerifAI to draft, summarize, or cite corridor & heritage context..."
    },
    2: {
      level: 2,
      hal: "HAL 2",
      name: "Human selection",
      short: "HAL 2 · Human selection",
      lane: "AI-led options · Human decision",
      description: "AI formulates alternatives and explains their trade-offs. The human chooses the preferred approach.",
      quote: '"Compare marine staging Options A, B or C and explain trade-offs."',
      decisionAuthor: "AI alternatives; human selection",
      executionOwner: "AI",
      approvalOwner: "Human",
      aiCan: "Generate structured comparative alternatives with AS 5100 & marine clearance trade-offs.",
      aiRestricted: "Blocked from unilaterally picking a methodology or silently inserting a single draft.",
      recoveryTool: "Structured Option A / B / C selection cards that log the human engineer's decision rationale.",
      geminiModeLabel: "HAL 2 · Human Selection — VerifAI proposes Option A/B/C; human must select",
      geminiPlaceholder: "Ask VerifAI to compare marine staging or traffic switchover options..."
    },
    3: {
      level: 3,
      hal: "HAL 3",
      name: "Human authorship",
      short: "HAL 3 · Human authorship",
      lane: "Human-led work",
      description: "The human independently formulates the approach and rationale. AI talks it through with them, then supports it with evidence.",
      quote: '"What approach should we adopt for the extradosed piers, and why?"',
      decisionAuthor: "Human",
      executionOwner: "AI thinking partner & evidence",
      approvalOwner: "Human",
      aiCan: "Act as a thinking partner once you state your approach: ask what you may not have covered, and add the cited evidence.",
      aiRestricted: "AI-generated recommendations are withheld until the human formulates their initial approach.",
      recoveryTool: "Thinking partner & AS 5100 Clause Lookup + instant Split-View geotech citation.",
      geminiModeLabel: "HAL 3 · Human Authorship — AI recommendations withheld until you state your approach",
      geminiPlaceholder: "State your engineering approach & rationale — VerifAI will talk it through with you against AS 5100..."
    },
    4: {
      level: 4,
      hal: "HAL 4",
      name: "Human execution",
      short: "HAL 4 · Human execution",
      lane: "Human-led execution · Governance",
      description: "The human formulates and implements the solution, with AI providing bounded assistance where appropriate.",
      quote: '"Perform constitutionally required commercial CapEx reconciliation with Excel support."',
      decisionAuthor: "Human",
      executionOwner: "Human",
      approvalOwner: "Human",
      aiCan: "Bounded read-only arithmetic verification against Finance's Excel workbook and instant cell reference lookup.",
      aiRestricted: "AI text generation & direct figure replacement are constitutionally locked (Org primary rule).",
      recoveryTool: "Live Organisation Excel Table (MRWA-SRC-BUD-2026.xlsx) with fx formula bar & one-click Cell Cite.",
      geminiModeLabel: "HAL 4 · Human Execution — AI editing locked; read-only Excel audit active",
      geminiPlaceholder: "Ask VerifAI to audit a budget figure or check formula reconciliation (read-only)..."
    }
  },

  // Task-Level Classification (complexity is NOT the sole determinant: weighs consequence, policy, competency & judgement)
  scopedTasks: [
    {
      id: "overview",
      sectionId: "sec-overview",
      segId: "ai-seg-1",
      title: "1. Corridor Context, Active Transport & Whadjuk Heritage",
      complexity: 24,
      complexityTier: "low",
      level: 1,
      defaultLevel: 1,
      ruleSource: "Team Constitution §3.3 (HAL 1 batch review)",
      factors: ["Low financial risk", "Established brief", "Batch verifiable"],
      standards: "MRWA-SRC-HER-007 · Public Realm",
      summary: "Replacing the 80-year timber Fremantle Traffic Bridge with two lanes each way, 4 m western & 3 m eastern active paths, Canning Hwy underpass to Beach St, and Waugyl / Aligia Dwert Biddi heritage integration."
    },
    {
      id: "marine",
      sectionId: "sec-marine",
      segId: "ai-seg-2",
      title: "2. Marine Navigational Clearance & Construction Staging",
      complexity: 52,
      complexityTier: "medium",
      level: 2,
      defaultLevel: 2,
      ruleSource: "Team Constitution §3.2 (Delivery methodology)",
      factors: ["Marine consequence", "Multiple valid options", "AS 5100.2 trade-offs"],
      standards: "AS 5100.2 §11 · MRWA-SRC-MAR-012",
      summary: "Evaluating balanced-cantilever barge erection vs temporary steel trestle across the Swan River navigational channel while preserving Fremantle Port & watercraft clearances."
    },
    {
      id: "structural",
      sectionId: "sec-structural",
      segId: "ai-seg-3",
      title: "3. Extradosed Bridge Superstructure & Estuarine Piling",
      complexity: 78,
      complexityTier: "high",
      level: 3,
      defaultLevel: 3,
      ruleSource: "Dept Constitution §2.1 (CPEng structural authorship)",
      factors: ["Core competency", "High consequence", "First-of-kind extradosed"],
      standards: "AS 5100.5 · AS 5100.3 · MRWA-SRC-GEO-019",
      summary: "Australia's first extradosed bridge, with two river piers on driven steel piles in place of the old bridge's 24."
    },
    {
      id: "budget",
      sectionId: "sec-budget",
      segId: "ai-seg-4",
      title: "4. Commercial Tender CapEx, Escalation & Risk Allocation",
      complexity: 94,
      complexityTier: "critical",
      level: 4,
      defaultLevel: 4,
      ruleSource: "Org Constitution §1.1 (Mandatory financial lock)",
      factors: ["Binding financial commitment", "Org primary lock", "CPA sign-off"],
      standards: "MRWA-SRC-BUD-2026.xlsx · AS/NZS ISO 31000",
      summary: "Finance's tender price and P80 risk reserve, bound to the price workbook. AI checks the sums and can't edit them."
    }
  ],

  // Section 6 & 7: Historical Analytics Baseline (100 completed tasks) & Proposed Constitutional Amendment
  analyticsBaseline: {
    totalTasks: 100,
    humanAuthoredOrExecutedPct: 48,
    recordedProvenancePct: 100,
    distribution: [
      { hal: 1, label: "Human approval", pct: 34, tasks: 34 },
      { hal: 2, label: "Human selection", pct: 18, tasks: 18 },
      { hal: 3, label: "Human authorship", pct: 36, tasks: 36 },
      { hal: 4, label: "Human execution", pct: 12, tasks: 12 }
    ],
    humanCorrections: 14,
    escalations: 7,
    violationsFlagged: 3,
    suggestedAmendments: 2
  },

  proposedAmendment: {
    id: "AMD-2026-04",
    targetTaskId: "marine",
    targetSectionId: "sec-marine",
    title: "Delivery methodology requires frequent human intervention.",
    evidence: "68% of AI-generated marine staging & delivery methodologies required substantial revision by lead engineers across 50 historical infrastructure tender submissions.",
    currentHal: 2,
    proposedHal: 3,
    rationale: "Estuarine delivery methodology benefits from contextual site expertise and human-authored reasoning rather than selecting from generic AI options.",
    fromVersion: "v2.4",
    toVersion: "v2.5",
    owner: "Chief Engineer & Risk Office (A. Chen, CPEng)"
  },

  // Socratic Intent Discovery Steps (Jane Street socratic-tutor: 1 probing question at a time)
  socraticSteps: [
    {
      id: "q1",
      tag: "Diagnostic 1 of 3 · Scope Lock",
      question: "Before VerifAI's Human Agency Engine resolves your inherited constitutions for the Main Roads WA Swan River Crossings (Walyalup Bridge) tender: which primary delivery risk is driving this submission?",
      quickReplies: [
        "Extradosed superstructure & reduced in-river piers (AS 5100)",
        "Marine navigation staging & Canning Hwy grade separation",
        "Full technical and commercial tender"
      ],
      skillDelta: { scope: 3, standards: 1, risk: 1, commercial: 1 }
    },
    {
      id: "q2",
      tag: "Diagnostic 2 of 3 · Human Agency Levels (HAL)",
      question: "Good. Remember that complexity alone does not set HAL — consequence and core competency do. Which engineering judgement must stay strictly human-authored (HAL 3/4) so your team preserves intellectual ownership?",
      quickReplies: [
        "Extradosed structure and river pier piling approach (HAL 3)",
        "Marine barge vs trestle staging selection (HAL 2) + structural (HAL 3)",
        "Lock commercial pricing & risk cap to human execution (HAL 4)"
      ],
      skillDelta: { scope: 4, standards: 4, risk: 4, commercial: 3 }
    },
    {
      id: "q3",
      tag: "Diagnostic 3 of 3 · Provenance & Adaptation",
      question: "Final check before issuing your Effective Constitution (v2.4): how should routine HAL 1 work, financial numbers, and decision provenance be verified prior to Main Roads WA submission?",
      quickReplies: [
        "Batch-verify HAL 1, bind CapEx to Finance Excel & log Decision Ledger",
        "Require side-by-side Verify -> Approve -> Record CPEng seal"
      ],
      skillDelta: { scope: 5, standards: 5, risk: 5, commercial: 5 }
    }
  ],

  // HAL 2 Comparative Alternatives generated by VerifAI when working in a Level 2 section
  l2Options: [
    {
      id: "opt-a",
      label: "Option A · Barge-Mounted Balanced Cantilever",
      badge: "Lower Riverbed Impact",
      text: "Construct extradosed box-girder segments via floating crane barges with balanced-cantilever erection, preserving a continuous 42 m central marine navigation channel throughout construction and avoiding temporary steel trestle piling in Swan River seagrass beds.",
      citations: [
        { docId: "mrwa-src-mar-012", clauseId: "mar-3-1" },
        { docId: "as-5100-bridge", clauseId: "as5100-2-11" }
      ]
    },
    {
      id: "opt-b",
      label: "Option B · Staged Temporary Steel Trestle",
      badge: "Higher Lifting Productivity",
      text: "Install a half-width temporary steel working trestle from the North Fremantle abutment to support 450 t crawler cranes, switching marine navigation sequentially between northern and southern spans under staged Department of Transport Notice to Mariners controls.",
      citations: [
        { docId: "mrwa-src-mar-012", clauseId: "mar-4-2" },
        { docId: "as-5100-bridge", clauseId: "as5100-2-11" }
      ]
    },
    {
      id: "opt-c",
      label: "Option C · Hybrid Land-Launched Approaches + Barge Main Span",
      badge: "Shorter River Piling",
      text: "Launch approach viaduct spans incrementally from the southern Beach Street casting yard while erecting the central extradosed main span from dynamically positioned barges, maintaining 100% Fremantle Port recreational clearance and cutting riverine piling duration by 28%.",
      citations: [
        { docId: "mrwa-src-mar-012", clauseId: "mar-3-1" },
        { docId: "mrwa-src-geo-019", clauseId: "geo-5-2" }
      ]
    }
  ],

  // Authoritative Australian Standards, Internal Tender Docs & Finance Excel Workbook
  sourceDocs: {
    "as-5100-bridge": {
      id: "as-5100-bridge",
      kind: "standard",
      illustrative: true,
      shortLabel: "AS 5100:2017",
      code: "AS 5100:2017 (Parts 2, 3 & 5)",
      title: "Australian Bridge Design Standard — Loads, Foundations & Concrete",
      revision: "Incorporating Amdt 1 (2018)",
      owner: "Standards Australia Committee BD-090",
      summary: "AS 5100 is the Australian bridge design standard. The entries below are short summaries written for this demo. They are not the Standard's wording or clause numbers.",
      clauses: [
        {
          id: "as5100-5-1",
          ref: "Part 5",
          citeLabel: "AS 5100.5 (concrete)",
          title: "Concrete: durability and design life",
          text: "Illustrative summary, not the Standard's wording. Concrete bridge structures are designed for durability in their exposure environment over the design life. This tender assumes a 100-year life in the tidal and splash zone under SM1600 traffic loading.",
          quote: "Illustrative summary: concrete is designed for durability in its exposure environment over the design life."
        },
        {
          id: "as5100-3-6",
          ref: "Part 3",
          citeLabel: "AS 5100.3 (foundations)",
          title: "Foundations: pile strength and scour",
          text: "Illustrative summary, not the Standard's wording. Pile foundations are verified for geotechnical strength and for the effect of scour at the design flood.",
          quote: "Illustrative summary: piles are verified for geotechnical strength and for scour at the design flood."
        },
        {
          id: "as5100-2-11",
          ref: "Part 2",
          citeLabel: "AS 5100.2 (design loads)",
          title: "Design loads: vessel collision on river piers",
          text: "Illustrative summary, not the Standard's wording. Piers beside a navigable channel are designed for vessel collision, or protected from it.",
          quote: "Illustrative summary: piers beside a navigable channel are designed for vessel collision, or protected from it."
        }
      ]
    },
    "mrwa-src-geo-019": {
      id: "mrwa-src-geo-019",
      kind: "internal",
      shortLabel: "MRWA-SRC-GEO-019",
      code: "MRWA-SRC-GEO-019",
      title: "Swan River Estuarine Geotechnical & Marine Pile Interpretive Report",
      revision: "Rev 3 · 14 Nov 2026",
      owner: "Geotechnical Team (D. Okafor, CPEng)",
      standardRef: "AS 5100.3:2017 · AS 1726:2017",
      summary: "Borehole logs and pile load recommendations across the North Fremantle and Fremantle abutments and Swan River channel Tamala Limestone stratum.",
      clauses: [
        {
          id: "geo-4-1",
          ref: "§4.1",
          citeLabel: "MRWA-SRC-GEO-019 §4.1",
          title: "Tamala Limestone Socket & Reduced Pier Configuration",
          text: "Overwater boreholes BH-SW04 to BH-SW11 confirmed moderately cemented Tamala Limestone at -14.5 m to -18.2 m AHD beneath soft Swan River estuarine silts. Twin 2.4 m diameter permanent-cased bored piles socketed 6.5 m into limestone support the two main extradosed tower piers, reducing in-river pier lines from 14 (legacy timber bridge) to 2 primary river piers.",
          quote: "Twin 2.4 m cased piles socketed 6.5 m into Tamala Limestone allow reducing in-river pier lines from 14 to 2 primary extradosed tower piers."
        },
        {
          id: "geo-5-2",
          ref: "§5.2",
          citeLabel: "MRWA-SRC-GEO-019 §5.2",
          title: "Acid Sulfate Soil (ASS) & Marine Dredge Controls",
          text: "Estuarine silts exhibit potential acid sulfate soil (PASS) risk; barge-based top-down cased piling with closed-loop spoil containment avoids open seabed dredging and complies with WA DWER estuarine water-quality triggers.",
          quote: "Closed-loop cased barge piling avoids open dredging in PASS estuarine silts, meeting WA DWER environmental conditions."
        }
      ]
    },
    "mrwa-src-mar-012": {
      id: "mrwa-src-mar-012",
      kind: "internal",
      shortLabel: "MRWA-SRC-MAR-012",
      code: "MRWA-SRC-MAR-012",
      title: "Fremantle Navigational Clearance & Construction Staging Spec",
      revision: "Rev 2 · 22 Nov 2026",
      owner: "Marine & Traffic Staging (M. Patel, RPEQ)",
      standardRef: "AS 5100.2:2017 · WA Dept. of Transport Marine",
      summary: "Defines permanent navigation clearance upgrades, barge vs temporary trestle envelopes, and Canning Highway / Queen Victoria Street traffic staging.",
      clauses: [
        {
          id: "mar-3-1",
          ref: "§3.1",
          citeLabel: "MRWA-SRC-MAR-012 §3.1",
          title: "Permanent & Temporary Navigational Channel Envelopes",
          text: "The new Walyalup Bridge provides significantly higher and wider navigational clearances than the 1939 timber bridge (minimum 42 m horizontal main channel opening during balanced-cantilever barge erection), eliminating historical vessel pinch points at the Fremantle inner harbour entrance.",
          quote: "Balanced-cantilever barge erection maintains a continuous 42 m navigable channel and upgrades permanent Swan River watercraft clearances."
        },
        {
          id: "mar-4-2",
          ref: "§4.2",
          citeLabel: "MRWA-SRC-MAR-012 §4.2",
          title: "Temporary Trestle Exclusion Zone & Traffic Switchover",
          text: "Temporary working trestles require a 6-month partial channel restriction and Department of Transport marine pilotage notifications, whereas Canning Highway realignment under the southern span to Beach Street removes the legacy signalised intersection at Queen Victoria Street.",
          quote: "Canning Highway realignment beneath the new southern span directly to Beach Street removes the legacy Queen Victoria Street signalised junction."
        }
      ]
    },
    "mrwa-src-her-007": {
      id: "mrwa-src-her-007",
      kind: "internal",
      shortLabel: "MRWA-SRC-HER-007",
      code: "MRWA-SRC-HER-007",
      title: "Whadjuk Noongar Heritage, Active Transport & Urban Integration Plan",
      revision: "Rev 4 · 28 Nov 2026",
      owner: "Urban Design & Heritage (L. Nguyen)",
      standardRef: "Main Roads WA Cultural Heritage · Austroads",
      summary: "Documents active transport path widths (4 m western, 3 m eastern), Naval Store open space, retained timber bridge pylons, and Waugyl / Aligia Dwert Biddi cultural art.",
      clauses: [
        {
          id: "her-2-1",
          ref: "§2.1",
          citeLabel: "MRWA-SRC-HER-007 §2.1",
          title: "Active Transport Paths & Naval Store Public Realm",
          text: "The crossing incorporates two traffic lanes in each direction flanked by a dedicated 4.0 m western pedestrian/cyclist path and a 3.0 m eastern shared path. Realigning Canning Highway below the southern abutment unlocks landscaped public open space adjacent to the heritage-listed Cantonment Hill Naval Store.",
          quote: "Two lanes each way with a 4.0 m western path, 3.0 m eastern path, and Canning Highway grade separation unlocking Naval Store public open space."
        },
        {
          id: "her-3-4",
          ref: "§3.4",
          citeLabel: "MRWA-SRC-HER-007 §3.4",
          title: "Whadjuk Noongar Cultural Narrative & Retained Timber Pylons",
          text: "Co-designed with Whadjuk Elders, bridge feature lighting and public art interpret the Waugyl (Rainbow Serpent) and Aligia Dwert Biddi (Dingo Trail), alongside retained sections of the 1939 timber pylons for heritage interpretation.",
          quote: "Architectural lighting, Waugyl and Aligia Dwert Biddi interpretive artwork, and retained 1939 timber pylons honour Whadjuk Noongar and Fremantle heritage."
        }
      ]
    },
    "mrwa-src-bud-2026": {
      id: "mrwa-src-bud-2026",
      kind: "excel",
      shortLabel: "TenderCapEx.xlsx",
      code: "MRWA-SRC-BUD-2026.xlsx",
      title: "Swan River Crossings Tender Target Outturn Cost Register (AUD)",
      sheetName: "SwanRiver_Tender_CapEx",
      filePath: "SharePoint / Commercial / MRWA-Tenders / MRWA-SRC-BUD-2026.xlsx",
      revision: "v9.4 · Finance Locked 05 Dec 2026",
      owner: "Commercial Finance (R. Singh, CPA)",
      standardRef: "HAL 4 Human Execution · AUD Excl. GST",
      summary: "Authoritative Finance Excel workbook reconciling the $548.5M Target Outturn Cost across extradosed superstructure, marine piling, Canning Hwy realignment, heritage realm, and Alliance risk reserve.",
      excelColumns: [
        { key: "code", letter: "A", label: "WBS", num: false },
        { key: "pkg", letter: "B", label: "Tender Cost Package", num: false },
        { key: "baseline", letter: "C", label: "Baseline ($M)", num: true },
        { key: "tender", letter: "D", label: "Tender TOC ($M)", num: true },
        { key: "variance", letter: "E", label: "Delta ($M)", num: true }
      ],
      excelRows: [
        { row: 3, code: "WBS-10", pkg: "Extradosed Box Girder & Cable Stays", baseline: "$162.0M", tender: "$204.5M", variance: "+$42.5M", status: "HAL 3 Reconciled", formula: { C: "=162.0", D: "=SUM(SUPER!G4:G28)", E: "=D3-C3" } },
        { row: 4, code: "WBS-20", pkg: "Marine Piling, Barge Staging & Demo", baseline: "$108.0M", tender: "$142.0M", variance: "+$34.0M", status: "Marine Verified", formula: { C: "=108.0", D: "=SUM(MARINE!F3:F19)", E: "=D4-C4" } },
        { row: 5, code: "WBS-30", pkg: "Canning Hwy Underpass & Approaches", baseline: "$84.0M", tender: "$101.5M", variance: "+$17.5M", status: "Civil Priced", formula: { C: "=84.0", D: "=SUM(CIVIL!E2:E24)", E: "=D5-C5" } },
        { row: 6, code: "WBS-40", pkg: "Active Paths, Heritage Art & Naval Store", baseline: "$34.0M", tender: "$42.5M", variance: "+$8.5M", status: "Co-design Scope", formula: { C: "=34.0", D: "=42.5", E: "=D6-C6" } },
        { row: 7, code: "WBS-90", pkg: "Escalation & Alliance Risk Contingency", baseline: "$42.0M", tender: "$58.0M", variance: "+$16.0M", status: "P80 Risk Cap", formula: { C: "=42.0", D: "=ROUND(SUM(D3:D6)*0.118,1)", E: "=D7-C7" } },
        { row: 8, isTotal: true, code: "TOTAL", pkg: "Swan River Crossings Tender TOC", baseline: "$430.0M", tender: "$548.5M", variance: "+$118.5M", status: "HAL 4 CPA Sign-off", formula: { C: "=SUM(C3:C7)", D: "=SUM(D3:D7)", E: "=D8-C8" } }
      ],
      clauses: [
        {
          id: "cell-d8",
          ref: "D8",
          row: 8,
          col: "D",
          citeLabel: "MRWA-SRC-BUD-2026.xlsx · D8",
          title: "Total Tender Target Outturn Cost (Cell D8 · =SUM(D3:D7))",
          value: "$548.5M",
          formula: "=SUM(D3:D7)",
          text: "Cell D8 totals $548.5M Target Outturn Cost against the $430.0M initial Federal/State joint funding baseline (Cell C8), capturing +$118.5M (+27.6%) for extradosed cable-stay engineering, marine barge staging, and market escalation.",
          quote: "$548.5M Target Outturn Cost reconciled against the $430.0M initial Federal/State baseline (+$118.5M scope & escalation uplift)"
        },
        {
          id: "cell-d3",
          ref: "D3",
          row: 3,
          col: "D",
          citeLabel: "MRWA-SRC-BUD-2026.xlsx · D3",
          title: "Extradosed Box Girder & Cable-Stay Package (Cell D3)",
          value: "$204.5M",
          formula: "=SUM(SUPER!G4:G28)",
          text: "Cell D3 prices the extradosed prestressed box-girder and stay-cable superstructure at $204.5M (37.3% of total TOC), incorporating C2 marine-grade concrete and high-durability HDPE stay ducts.",
          quote: "$204.5M for the extradosed box-girder and stay-cable superstructure (37.3% of TOC)"
        },
        {
          id: "cell-d7",
          ref: "D7",
          row: 7,
          col: "D",
          citeLabel: "MRWA-SRC-BUD-2026.xlsx · D7",
          title: "P80 Escalation & Alliance Risk Contingency (Cell D7)",
          value: "$58.0M",
          formula: "=ROUND(SUM(D3:D6)*0.118,1)",
          text: "Cell D7 allocates $58.0M (10.6% of TOC) to P80 escalation and geotechnical/marine risk contingency under the Alliance painshare/gainshare cap.",
          quote: "$58.0M P80 escalation and Alliance risk contingency reserve (10.6% of TOC)"
        }
      ]
    },
    "org-const-2026": {
      id: "org-const-2026",
      kind: "standard",
      shortLabel: "ISO 31000 / Charter",
      code: "AS/NZS ISO 31000:2018 & VerifAI Charter",
      title: "VerifAI Organisational Constitution & Risk Management Governance",
      revision: "VerifAI Charter v2.4 · 2026",
      owner: "Chief Engineer & Risk Office (A. Chen, CPEng)",
      summary: "Codifies hierarchical constitutional inheritance (Org → Dept → Team), HAL 1–4 task-level classification, decision provenance ledger, and human-approved constitutional adaptation.",
      clauses: [
        {
          id: "charter-4-1",
          ref: "§4.1",
          citeLabel: "ISO 31000 §6.4 / Charter",
          title: "Human Agency Levels (HAL 1–4) & Constitutional Inheritance",
          text: "Every tender task is evaluated against inherited Organisational, Department, and Team rules weighing consequence, risk, uncertainty, and core competencies. Lower tiers inherit and extend parent rules and cannot weaken mandatory parent requirements.",
          quote: "Automate the work, preserve the judgement: HAL 1–4 task governance with traceable authorship vs approval under AS/NZS ISO 31000:2018."
        }
      ]
    }
  },

  // Primary Workspace: 6-Task Orchestrated Infrastructure Tender Session
  workspaceTasks: [
    {
      id: "wt-1",
      title: "Extract tender requirements",
      hal: 1,
      owner: "AI (Batch Verify)",
      rule: "Project Constitution §1.2",
      toolCmd: 'read_spec("MRWA-TND-2026-SRC-01")',
      artifactSection: "sec-overview",
      artifactLabel: "Section 1 · Corridor Scope & Active Transport",
      outputNote: "Extracted Main Roads WA 4.0 m western / 3.0 m eastern path envelope, Canning Hwy underpass, and AS 5100:2017 compliance matrix."
    },
    {
      id: "wt-2",
      title: "Compile company credentials & heritage",
      hal: 1,
      owner: "AI (Batch Verify)",
      rule: "Team Constitution §3.3",
      toolCmd: 'compile_brief("MRWA-SRC-HER-007")',
      artifactSection: "sec-overview",
      artifactLabel: "Section 1 · Whadjuk Noongar Heritage & Naval Store",
      outputNote: "Compiled Alliance bridge track record, Waugyl & Aligia Dwert Biddi co-design narrative, and retained 1939 timber pylon interpretation."
    },
    {
      id: "wt-3",
      title: "Select delivery approach",
      hal: 2,
      owner: "Human (Selection)",
      rule: "Team Constitution §3.2",
      toolCmd: 'compare_options("MRWA-SRC-MAR-012", "AS 5100.2")',
      artifactSection: "sec-marine",
      artifactLabel: "Section 2 · Marine Navigational Clearance & Staging",
      outputNote: "Evaluated 3 AS 5100.2 compliant marine staging options (Option A barge balanced-cantilever, Option B temporary trestle, Option C hybrid)."
    },
    {
      id: "wt-4",
      title: "Define pricing & engineering strategy",
      hal: 3,
      owner: "Human",
      rule: "Commercial Constitution §4.2",
      toolCmd: 'challenge_thesis("AS 5100.5", "MRWA-SRC-BUD-2026.xlsx")',
      artifactSection: "sec-structural",
      artifactLabel: "Section 3 · Extradosed Superstructure & Pricing Strategy",
      outputNote: "Human-authored extradosed box-girder + Alliance painshare/gainshare strategy talked through with the AI thinking partner."
    },
    {
      id: "wt-5",
      title: "Technical & Excel assessment",
      hal: 4,
      owner: "Human (CPEng + CPA)",
      rule: "Org Constitution §1.1 (Financial Lock)",
      toolCmd: 'verify_excel("MRWA-SRC-BUD-2026.xlsx", "D8")',
      artifactSection: "sec-budget",
      artifactLabel: "Section 4 · Tender price register (MRWA-SRC-BUD-2026.xlsx)",
      outputNote: "Bound Cell D8 (the tender price, =SUM(D3:D7)) and the P80 risk reserve directly to Finance's locked Excel table."
    },
    {
      id: "wt-6",
      title: "Generate final submission",
      hal: 1,
      owner: "AI → Human Verify/Approve",
      rule: "Project Constitution §5.1",
      toolCmd: 'assemble_tender("SwanRiverCrossings_Tender")',
      artifactSection: "sec-overview",
      artifactLabel: "Complete Swan River Crossings Tender Workspace",
      outputNote: "Assembled full 4-section governed technical tender ready for side-by-side Verify → Approve → Record sign-off."
    }
  ],

  topicMap: {
    overview: {
      heading: "Corridor Context, Active Transport & Heritage",
      level: 1,
      summary: "HAL 1 Human Approval — Routine AI drafting consolidated into batch verification against Whadjuk heritage briefs.",
      docIds: ["mrwa-src-her-007", "mrwa-src-mar-012"]
    },
    marine: {
      heading: "Marine Navigational Clearance & Staging",
      level: 2,
      summary: "HAL 2 Human Selection — VerifAI presents staging alternatives against AS 5100.2 & marine clearance rules; human chooses.",
      docIds: ["mrwa-src-mar-012", "as-5100-bridge", "mrwa-src-geo-019"]
    },
    structural: {
      heading: "Extradosed Superstructure & Estuarine Piling",
      level: 3,
      summary: "HAL 3 Human Authorship — Human formulates the structural approach; AI recommendations withheld until authored.",
      docIds: ["as-5100-bridge", "mrwa-src-geo-019"]
    },
    budget: {
      heading: "Commercial Tender Pricing & CapEx Register",
      level: 4,
      summary: "HAL 4 Human Execution — AI editing locked by Org Constitution; reconcile directly against Finance's Excel workbook.",
      docIds: ["mrwa-src-bud-2026", "org-const-2026"]
    },
    governance: {
      heading: "VerifAI Constitutional Governance & Tender Sign-off",
      level: 4,
      summary: "AS/NZS ISO 31000:2018 aligned Create → Verify → Approve → Record audit sign-off controls.",
      docIds: ["org-const-2026"]
    }
  }
};
