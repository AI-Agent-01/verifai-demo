// ============================================================
// VERIFAI TENDER CONTENT (VerifTender)
// The three-page tender, as blocks built from the session.
// Plain script: attaches window.VerifTender in the browser, module.exports in Node.
//
// What is real and what is invented:
// - Public facts about Main Roads WA's Swan River Crossings project carry a `fact`
//   tag (a claim id from docs/research/2026-12-06-swan-river-crossings.md) and cite
//   a clause of the `public-src` document.
// - The tenderer, the people, the prices and the text of the MRWA-SRC documents
//   are invented for the demo and marked illustrative.
// ============================================================
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root && typeof root === "object") root.VerifTender = api;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const HER = "mrwa-src-her-007";
  const MAR = "mrwa-src-mar-012";
  const GEO = "mrwa-src-geo-019";
  const BUD = "mrwa-src-bud-2026";
  const STD = "as-5100-bridge";
  const PUB = "public-src";
  const cite = (docId, clauseId) => ({ docId, clauseId });
  const pub = (n) => cite(PUB, "pub-" + n);
  const ILLUSTRATIVE = "Illustrative document written for this demo.";

  // ---- Public facts ----------------------------------------------------
  // One place for every statement taken from public information. `claims` are the
  // research note's claim ids (docs/research/2026-12-06-swan-river-crossings.md) and
  // `src` the note's source numbers: [S4] is clause pub-4 of `public-src`.
  // Wording follows the note's "corrected wording" column.
  const FACTS = {
    scope: { claims: ["C1", "C3"], src: [1], text: "The project replaces the Fremantle Traffic Bridge, opened in 1939, on the existing alignment with Australia's first extradosed bridge." },
    deck: { claims: ["C9", "C7"], src: [4, 9], text: "The new bridge has two traffic lanes each way, paths up to four metres wide on both sides in place of a single 1.7 m path, and two piers in the river instead of 24." },
    heritage: { claims: ["C7", "C13"], src: [14, 6], text: "The Whadjuk Elders' Advisory Group highlighted the importance of minimising piers to keep the water flowing. Four rows of the old bridge's piles at the northern end and the Ferry Capstan base are kept." }
  };
  // Design basis rows: [item, basis, claim id or null, public source number or null].
  // Rows without a claim id are this tender's own assumptions, not project facts (the
  // note found no public source for the design standards or a formal design life).
  const BASIS = [
    ["Standards", "Tender assumption: AS 5100:2017 and AS 2159", null, null],
    ["Design life", "Tender assumption: 100 years", null, null],
    ["Loads", "Tender assumption: SM1600 traffic, vessel collision, flood, scour, earthquake", null, null],
    ["Structure", "Extradosed; 166 precast, match-cast edge-beam segments, epoxy-jointed and post-tensioned", "C4", 5],
    ["Foundations", "Hollow steel piles, impact-driven about 60 m into the riverbed", "C8", 3],
    ["River piers", "Two in the river; the old bridge had 24", "C7", 9],
    ["Clearance", "Nine metres above the water; designed for 900 mm sea-level rise", "C10", 4],
    ["Durability", "Tender assumption: tidal and splash zone concrete; protected stays", null, null],
    ["Scour", "Riverbed down almost four metres since 1938; a growing scour hole", "C15", 12],
    ["Deck", "Precast T-Roff beams, fixed into the edge beams by post-tensioning bars", "C6", 6]
  ];
  // Labels on Figure 1 that state public facts (C10 clearance, C12 open channel).
  const FIGURE_NOTES = { clearance: ["9 m", "clearance"], channel: "At least one channel open during construction" };
  const FIGURE_FACTS = ["C10", "C12"];
  const FIGURE_SRC = [9, 3];
  const OPENING_SENTENCE = "The bridge opened as Walyalup Bridge on 1 November 2026."; // C18, [S13]
  // Which claim each HAL 2 option's text and staging rows rest on. Options A and B are
  // invented alternatives; only the kept north-end piles (C13) are public there.
  const OPTION_FACTS = { "opt-c": ["C12"] };
  const STAGE_FACTS = { "opt-a": { 2: "C13" }, "opt-b": { 2: "C13" }, "opt-c": { 0: "C8", 1: "C12", 2: "C13", 3: "C6" } };

  // ---- Price (illustrative) ---------------------------------------------
  // Integer tenths of $M, so the rows add up exactly. Every string below is built from these.
  const PRICE_ROWS = [
    { row: 3, code: "WBS-10", pkg: "Extradosed superstructure", short: "the extradosed superstructure", est: 1500, amt: 1486, status: "Priced", formula: "=SUM(SUPER!G4:G28)" },
    { row: 4, code: "WBS-20", pkg: "Foundations and marine works", short: "foundations and marine works", est: 920, amt: 964, status: "Priced", formula: "=SUM(MARINE!F3:F19)" },
    { row: 5, code: "WBS-30", pkg: "Demolition and heritage", short: "demolition and heritage works", est: 300, amt: 318, status: "Priced", formula: "=SUM(DEMO!E2:E14)" },
    { row: 6, code: "WBS-40", pkg: "Approaches and paths", short: "approaches and paths", est: 460, amt: 447, status: "Priced", formula: "=SUM(CIVIL!E2:E24)" },
    { row: 7, code: "WBS-90", pkg: "P80 risk reserve", short: "the P80 risk reserve", est: 320, amt: 309, status: "P80 reserve", formula: "=ROUND(SUM(D3:D6)*0.096,1)" }
  ];
  const sum = (k) => PRICE_ROWS.reduce((n, r) => n + r[k], 0);
  const TOTAL = { row: 8, isTotal: true, code: "TOTAL", pkg: "Tender price", short: "the tender price", est: sum("est"), amt: sum("amt"), status: "Finance sign-off", formula: "=SUM(D3:D7)" };
  const ALL_ROWS = PRICE_ROWS.concat([TOTAL]);
  const fmt = (tenths) => "$" + (tenths / 10).toFixed(1) + "M";
  const fmtDelta = (tenths) => (tenths < 0 ? "-" : "+") + fmt(Math.abs(tenths));
  const pct = (r) => ((r.amt / TOTAL.amt) * 100).toFixed(1) + "%";
  const price = {};
  ALL_ROWS.forEach((r) => { price["d" + r.row] = fmt(r.amt); });

  const budgetDoc = {
    id: BUD,
    kind: "excel",
    illustrative: true,
    shortLabel: "TenderPrice.xlsx",
    code: "MRWA-SRC-BUD-2026.xlsx",
    title: "Swan River Crossings Tender Price Register (AUD)",
    sheetName: "SwanRiver_Tender_Price",
    filePath: "SharePoint / Commercial / MRWA-Tenders / MRWA-SRC-BUD-2026.xlsx",
    revision: "v9.4 · Finance locked 05 Dec 2026",
    owner: "Commercial Finance (R. Singh, CPA)",
    standardRef: "HAL 4 Human execution · AUD excl. GST",
    summary: "Illustrative Finance workbook for this demo. It builds the " + fmt(TOTAL.amt) + " tender price from five packages. The figures are invented and are not the project's costs.",
    excelColumns: [
      { key: "code", letter: "A", label: "WBS", num: false },
      { key: "pkg", letter: "B", label: "Price package", num: false },
      { key: "baseline", letter: "C", label: "Estimate ($M)", num: true },
      { key: "tender", letter: "D", label: "Tender price ($M)", num: true },
      { key: "variance", letter: "E", label: "Delta ($M)", num: true }
    ],
    excelRows: ALL_ROWS.map((r) => {
      const out = {
        row: r.row, code: r.code, pkg: r.pkg,
        baseline: fmt(r.est), tender: fmt(r.amt), variance: fmtDelta(r.amt - r.est), status: r.status,
        formula: { C: r.isTotal ? "=SUM(C3:C7)" : "=" + (r.est / 10).toFixed(1), D: r.formula, E: "=D" + r.row + "-C" + r.row }
      };
      if (r.isTotal) out.isTotal = true;
      return out;
    }),
    clauses: ALL_ROWS.map((r) => ({
      id: "cell-d" + r.row,
      ref: "D" + r.row,
      row: r.row,
      col: "D",
      citeLabel: "MRWA-SRC-BUD-2026.xlsx · D" + r.row,
      title: r.pkg + " (Cell D" + r.row + (r.isTotal ? " · =SUM(D3:D7))" : ")"),
      value: fmt(r.amt),
      formula: r.formula,
      text: r.isTotal
        ? "Cell D8 totals the tender price at " + fmt(r.amt) + " (AUD, excl. GST), the sum of cells D3 to D7. Illustrative figure."
        : "Cell D" + r.row + " prices " + r.short + " at " + fmt(r.amt) + " (" + pct(r) + " of the tender price). Illustrative figure.",
      quote: r.isTotal
        ? fmt(r.amt) + " tender price, the sum of D3 to D7"
        : fmt(r.amt) + " for " + r.short + " (" + pct(r) + " of the tender price)"
    }))
  };

  // ---- Source documents (merged over data.js sourceDocs at load) ------------
  const sources = {
    [GEO]: {
      id: GEO,
      kind: "internal",
      illustrative: true,
      shortLabel: "MRWA-SRC-GEO-019",
      code: "MRWA-SRC-GEO-019",
      title: "Swan River Geotechnical & Marine Pile Interpretive Report",
      revision: "Rev 3 · 14 Nov 2026",
      owner: "Geotechnical Team (D. Okafor, CPEng)",
      standardRef: "AS 5100.3:2017 · AS 2159",
      summary: ILLUSTRATIVE + " Ground conditions and pile type at the two river piers.",
      clauses: [
        {
          id: "geo-4-1",
          ref: "§4.1",
          citeLabel: "MRWA-SRC-GEO-019 §4.1",
          title: "Driven Steel Piles at the River Piers",
          text: "Ground conditions at the river pier positions favour driven piles over bored sockets. The two river piers are founded on hollow steel tube piles, impact-driven to design toe level and verified by dynamic testing to AS 2159. The design allows for long-term riverbed lowering and local scour at the piers.",
          quote: "The two river piers are founded on hollow steel tube piles, impact-driven to design toe level, allowing for riverbed lowering and local scour."
        },
        {
          id: "geo-5-2",
          ref: "§5.2",
          citeLabel: "MRWA-SRC-GEO-019 §5.2",
          title: "Piling & Riverbed Controls",
          text: "Piling starts with a soft-start sequence and stops while marine mammals are inside the shut-down zone. Water quality is tested and sediment plumes are watched for during works on the riverbed, and disturbed sediments are handled as potential acid sulfate soils.",
          quote: "Piling uses soft-start and marine mammal shut-down zones, with water quality testing and acid sulfate soil handling."
        }
      ]
    },
    [MAR]: {
      id: MAR,
      kind: "internal",
      illustrative: true,
      shortLabel: "MRWA-SRC-MAR-012",
      code: "MRWA-SRC-MAR-012",
      title: "Navigation & Construction Staging Specification",
      revision: "Rev 2 · 22 Nov 2026",
      owner: "Marine & Traffic Staging (M. Patel, RPEQ)",
      standardRef: "AS 5100.2:2017 · WA Department of Transport Marine",
      summary: ILLUSTRATIVE + " Navigation during construction, temporary works in the river and the closure of the existing bridge.",
      clauses: [
        {
          id: "mar-3-1",
          ref: "§3.1",
          citeLabel: "MRWA-SRC-MAR-012 §3.1",
          title: "Navigation During Construction",
          text: "At least one navigation channel stays open to river traffic throughout construction. Temporary works, cranes and barges keep outside the open channel, and each change of channel is published by notice to mariners.",
          quote: "At least one navigation channel stays open to river traffic throughout construction."
        },
        {
          id: "mar-4-2",
          ref: "§4.2",
          citeLabel: "MRWA-SRC-MAR-012 §4.2",
          title: "Temporary Works in the River & Bridge Closure",
          text: "Temporary works in the river are limited to those needed to build alongside the live bridge, and are removed on completion. The existing bridge stays open to traffic while piles, pylons and edge beams are built. It then closes so that it can be removed from barges and the new deck installed.",
          quote: "The existing bridge stays open while piles, pylons and edge beams are built, then closes to be removed from barges and the new deck installed."
        }
      ]
    },
    [HER]: {
      id: HER,
      kind: "internal",
      illustrative: true,
      shortLabel: "MRWA-SRC-HER-007",
      code: "MRWA-SRC-HER-007",
      title: "Heritage, Active Transport & Urban Integration Plan",
      revision: "Rev 4 · 28 Nov 2026",
      owner: "Urban Design & Heritage (L. Nguyen)",
      standardRef: "Main Roads WA Cultural Heritage · Austroads",
      summary: ILLUSTRATIVE + " Lanes and paths on the new bridge, Whadjuk Noongar advice and the retained parts of the old bridge.",
      clauses: [
        {
          id: "her-2-1",
          ref: "§2.1",
          citeLabel: "MRWA-SRC-HER-007 §2.1",
          title: "Traffic Lanes & Active Transport Paths",
          text: "The new bridge carries two traffic lanes in each direction and a path for walking and cycling on each side, both wider than the single path on the 1939 bridge.",
          quote: "Two traffic lanes in each direction and a path for walking and cycling on each side."
        },
        {
          id: "her-3-4",
          ref: "§3.4",
          citeLabel: "MRWA-SRC-HER-007 §3.4",
          title: "Whadjuk Noongar Advice & Retained Heritage",
          text: "Whadjuk Noongar Elders advised minimising the number of piers in the river to maintain the flow of water. Rows of the old bridge's piles at the northern end are retained for heritage interpretation, and removal works keep clear of them.",
          quote: "Elders advised minimising the number of piers in the river. Rows of the old bridge's piles at the northern end are retained."
        }
      ]
    },
    [BUD]: budgetDoc,
    [PUB]: {
      id: PUB,
      kind: "public",
      shortLabel: "Public sources",
      code: "Public sources",
      title: "Public information about the Swan River Crossings project",
      revision: "Read 6 December 2026",
      owner: "Main Roads Western Australia and other publishers",
      // `quote` holds only words the research note gives in quotation marks; elsewhere it is empty.
      summary: "Published sources for the project facts stated in this tender, numbered as in the research note. Each entry links to the page it comes from.",
      clauses: [
        { id: "pub-1", ref: "[S1]", citeLabel: "Main Roads WA project page", title: "Walyalup Bridge (Swan River Crossings) project page, Main Roads Western Australia", text: "Main Roads WA's project page. Cited here for: the new bridge replaces the Fremantle Traffic Bridge (opened 1939) on the existing alignment, and is described as Australia's first extradosed bridge.", quote: "", url: "https://www.mainroads.wa.gov.au/projects-initiatives/all-projects/metropolitan/swan-river-crossings/" },
        { id: "pub-2", ref: "[S2]", citeLabel: "WA Government project page", title: "Swan River Crossings project page, Building for Tomorrow (WA Government)", text: "The WA Government's page for the project. Listed for completeness; not cited in this tender.", quote: "", url: "https://www.buildingfortomorrow.wa.gov.au/projects/swan-river-crossings/" },
        { id: "pub-3", ref: "[S3]", citeLabel: "Staging fact sheet, 2024", title: "Fact sheet \"Building the new Fremantle Traffic Bridge\" (construction staging), July 2024, Main Roads WA", text: "Main Roads WA fact sheet on construction staging. Cited here for: four crawler cranes on four temporary jetties, the old bridge open during building, at least one navigational channel open, and hollow steel piles driven approximately 60 m.", quote: "", url: "https://www.mainroads.wa.gov.au/4a141a/globalassets/projects-initiatives/projects/metro/swan-river-crossings/swan-river-crossings-construction-staging-fact-sheet-july-2024.pdf" },
        { id: "pub-4", ref: "[S4]", citeLabel: "Main Roads WA FAQ, 2024", title: "Swan River Crossings – Fremantle Traffic Bridge, Frequently Asked Questions, November 2024, Main Roads WA", text: "Main Roads WA's frequently asked questions. Cited here for: two traffic lanes each way, paths on both sides, the old bridge's single 1.7 m path, the nine-metre clearance and the design for a 900 mm sea level rise.", quote: "up to four metres wide", url: "https://www.mainroads.wa.gov.au/4acc9d/globalassets/projects-initiatives/projects/metro/swan-river-crossings/swan-river-crossings-faqs.pdf" },
        { id: "pub-5", ref: "[S5]", citeLabel: "Edge beam fact sheet, 2025", title: "Fact sheet \"Bridge Edge Beam Segment Installation\", September 2025, Main Roads WA", text: "Main Roads WA fact sheet on the edge beams. Cited here for: 166 precast, match-cast segments joined with epoxy and post-tensioned.", quote: "Australia's first extradosed bridge", url: "https://www.mainroads.wa.gov.au/4a7672/globalassets/projects-initiatives/projects/metro/swan-river-crossings/fact-sheet-edge-beam-installation-september-2025.pdf" },
        { id: "pub-6", ref: "[S6]", citeLabel: "Bridge removal fact sheet, 2026", title: "Fact sheet \"Fremantle Traffic Bridge Removal Process\", February 2026, Main Roads WA", text: "Main Roads WA fact sheet on removing the old bridge. Cited here for: piles cut at riverbed level from a barge, four rows of north-end piles and the Ferry Capstan base kept, and precast T-Roff beams forming the new deck.", quote: "", url: "https://www.mainroads.wa.gov.au/48ff17/globalassets/projects-initiatives/projects/metro/swan-river-crossings/fact-sheet-bridge-removal-process-february-2026.pdf" },
        { id: "pub-7", ref: "[S7]", citeLabel: "WA Government statement, 2023", title: "Media statement \"New iconic bridge on the way for Fremantle\", 16 November 2023, WA Government", text: "WA Government media statement announcing the revised design. Listed for completeness; not cited in this tender.", quote: "", url: "https://www.wa.gov.au/government/media-statements/Cook%20Labor%20Government/New-iconic-bridge-on-the-way-for-Fremantle--20231116" },
        { id: "pub-8", ref: "[S8]", citeLabel: "Arup project page", title: "Project page \"Swan River Crossings: Fremantle Traffic Bridge\", Arup", text: "Arup's page for the project, describing balanced cantilever precast segmental construction. Listed for completeness; not cited in this tender.", quote: "", url: "https://www.arup.com/projects/swan-river-crossings-fremantle-traffic-bridge/" },
        { id: "pub-9", ref: "[S9]", citeLabel: "River users fact sheet, 2023", title: "Fact sheet \"Making river journeys safer\" (river users and navigation), November 2023, Main Roads WA", text: "Main Roads WA fact sheet for river users. Cited here for: the old bridge had 24 piers in the water and the new one has two, and the nine-metre height clearance.", quote: "", url: "https://www.mainroads.wa.gov.au/globalassets/projects-initiatives/projects/metro/swan-river-crossings/fact-sheet-src-river-users-and-navigation-nov-2023.pdf" },
        { id: "pub-10", ref: "[S10]", citeLabel: "Environment fact sheet, 2024", title: "Fact sheet \"Managing the Environment\", July 2024, Main Roads WA", text: "Main Roads WA fact sheet on environmental controls, including Marine Mammal Observers, shut-down zones and soft-start piling. Listed for completeness; not cited in this tender.", quote: "", url: "https://www.mainroads.wa.gov.au/4a09a2/globalassets/projects-initiatives/projects/metro/swan-river-crossings/swan-river-crossings-managing-environmental-impacts-fact-sheet.pdf" },
        { id: "pub-11", ref: "[S11]", citeLabel: "Alliance sustainability report", title: "Swan River Crossings: Project Annual Sustainability Report 2024/2025, Fremantle Bridges Alliance", text: "The Fremantle Bridges Alliance's 2024/25 sustainability report. Listed for completeness; not cited in this tender.", quote: "", url: "https://www.mainroads.wa.gov.au/4ab618/globalassets/projects-initiatives/projects/metro/swan-river-crossings/swan-river-crossings-annual-sustainability-report-2024-2025.pdf" },
        { id: "pub-12", ref: "[S12]", citeLabel: "Bridge condition fact sheet, 2021", title: "Fact sheet \"Fremantle Traffic Bridge Condition\", February 2021, Main Roads WA", text: "Main Roads WA fact sheet on the old bridge's condition. Cited here for: riverbed levels have fallen by almost four metres since 1938, and scour has made a hole in the riverbed.", quote: "12 metres and growing", url: "https://www.mainroads.wa.gov.au/globalassets/projects-initiatives/projects/metro/swan-river-crossings/swan-river-crossings-fremantle-traffic-bridge-condition-fact-sheet.pdf" },
        { id: "pub-13", ref: "[S13]", citeLabel: "WA Government statement, 2026", title: "Joint media statement \"Walyalup Bridge opened ahead of schedule\", 1 November 2026, WA Government", text: "WA Government joint media statement. Cited here for: Walyalup Bridge opened on 1 November 2026.", quote: "", url: "https://www.wa.gov.au/government/media-statements/Cook%20Labor%20Government/Joint-media-statement---Walyalup-Bridge-opened-ahead-of-schedule-20261101" },
        { id: "pub-14", ref: "[S14]", citeLabel: "Heritage fact sheet, 2023", title: "Fact sheet \"Celebrating heritage in design\", November 2023, Main Roads WA", text: "Main Roads WA fact sheet on heritage. Cited here for: the Whadjuk Elders' Advisory Group highlighted the importance of minimising piers to maintain the flow of water.", quote: "", url: "https://www.mainroads.wa.gov.au/globalassets/projects-initiatives/projects/metro/swan-river-crossings/src-heritage-fact-sheet-nov-2023.pdf" }
      ]
    }
  };

  // ---- HAL 2 options (same ids and shape as data.js l2Options) ---------------
  const l2Options = [
    {
      id: "opt-a",
      label: "Option A · Barge-mounted cranes",
      badge: "Fewest temporary works",
      text: "Crane barges build the pylons and lift the edge-beam segments. No temporary jetties are piled into the riverbed. Lifts depend on wind, tide and vessel wash, the open channel is restricted during lifts, and the old bridge is closed for longer.",
      citations: [cite(MAR, "mar-3-1"), cite(STD, "as5100-2-11")]
    },
    {
      id: "opt-b",
      label: "Option B · Steel girders launched from the abutments",
      badge: "Fastest deck erection",
      text: "Steel girders are launched from both abutments over temporary supports in the river. The deck goes up quickly and mostly from land. The supports add piling in the riverbed, narrow the open channel for longer, and replace the concrete edge beams with a steel design.",
      citations: [cite(MAR, "mar-4-2"), cite(STD, "as5100-2-11")]
    },
    {
      id: "opt-c",
      label: "Option C · Temporary jetties and crawler cranes",
      badge: "Shortest bridge closure",
      text: "Four crawler cranes on four temporary jetties build the piles, pylons and edge beams alongside the live bridge, on the same alignment, with at least one river channel always open. The old bridge then closes for its removal and the new deck. The jetties need their own piles, driven under the piling controls.",
      citations: [pub(3), cite(MAR, "mar-3-1"), cite(GEO, "geo-5-2")]
    }
  ];

  // The old bridge is removed during the closure, before the new deck goes in.
  const REMOVAL = "old bridge removed from barges; north-end piles kept";
  const STAGES = {
    "opt-a": [
      ["1", "River pier piling from barges", "Channel restricted during piling; old bridge open"],
      ["2", "Pylons and edge beams lifted by crane barges alongside the live bridge", "Channel restricted during lifts"],
      ["3", "Longer closure: " + REMOVAL, "Road closed"],
      ["4", "Deck beams lifted from barges; switch-over to the new bridge", "Road reopens"]
    ],
    "opt-b": [
      ["1", "Temporary river supports and river pier piling", "Channel narrowed; old bridge open"],
      ["2", "Pylons built; steel girders launched from the abutments alongside the live bridge", "Channel narrowed"],
      ["3", "Closure: " + REMOVAL, "Road closed"],
      ["4", "Remaining girders and deck; switch-over to the new bridge", "Road reopens"]
    ],
    "opt-c": [
      ["1", "Four temporary jetties; steel piles driven for the river piers", "One channel open; old bridge open"],
      ["2", "Pylons and edge beams built alongside the live bridge", "One channel open; old bridge open"],
      ["3", "Closure: " + REMOVAL, "Road closed"],
      ["4", "T-Roff deck beams placed; switch-over to the new bridge", "Road reopens"]
    ]
  };

  // ---- Figure 1 ------------------------------------------------------------
  function figureSvg() {
    const INK = "currentColor";
    const GREY = "#6b7280";
    const TEAL = "#0f766e";
    const text = (x, y, s, anchor, fill) => `<text x="${x}" y="${y}" font-size="13" text-anchor="${anchor || "middle"}" fill="${fill || INK}">${s}</text>`;
    const pier = (x) => [
      // stays, low over the deck
      [40, 46], [65, 52], [90, 58]].map(([d, y]) => `<path d="M${x - d} 92 L${x} ${y} L${x + d} 92" fill="none" stroke="${GREY}" stroke-width="1.2"/>`).join("") +
      `<rect x="${x - 4}" y="40" width="8" height="52" fill="${INK}"/>` + // pylon
      `<rect x="${x - 7}" y="100" width="14" height="54" fill="${INK}"/>` + // pier
      `<rect x="${x - 18}" y="152" width="36" height="8" fill="${INK}"/>` + // pile cap
      [[-12, -15], [0, 0], [12, 15]].map(([a, b]) => `<path d="M${x + a} 160 L${x + b} 234" fill="none" stroke="${INK}" stroke-width="2.4"/>`).join("") +
      text(x, 32, "Pylon");
    const channel = FIGURE_NOTES.channel ? text(350, 16, FIGURE_NOTES.channel, "middle", TEAL) : "";
    return `<svg viewBox="0 0 700 240" role="img" aria-label="Schematic elevation of the bridge: two river piers with pylons and low stays, on driven piles" font-family="inherit">` +
      // ground and riverbed, with a scour dip at the first river pier
      `<path d="M0 120 L45 120 L100 170 L215 174 Q250 204 285 174 L420 172 Q450 184 480 172 L600 170 L655 120 L700 120 L700 240 L0 240 Z" fill="#e5e7eb" stroke="${GREY}" stroke-width="1.2"/>` +
      // water level
      `<path d="M77 148 L623 148" fill="none" stroke="${TEAL}" stroke-width="1.4" stroke-dasharray="7 4"/>` +
      // abutments
      `<rect x="38" y="92" width="24" height="60" fill="${GREY}"/>` +
      `<rect x="638" y="92" width="24" height="60" fill="${GREY}"/>` +
      pier(250) + pier(450) +
      // edge-beam deck
      `<rect x="40" y="92" width="620" height="8" fill="${INK}"/>` +
      // navigation clearance, between the water and the deck
      `<path d="M350 102 L350 146 M344 102 L356 102 M344 146 L356 146" fill="none" stroke="${TEAL}" stroke-width="1.4"/>` +
      text(358, 122, FIGURE_NOTES.clearance[0], "start", TEAL) +
      text(358, 138, FIGURE_NOTES.clearance[1], "start", TEAL) +
      channel +
      text(50, 82, "Abutment") +
      text(650, 82, "Abutment") +
      text(318, 52, "Low stays", "start") +
      text(150, 116, "Edge-beam deck") +
      text(264, 138, "River pier", "start") +
      text(540, 142, "Water level", "middle", TEAL) +
      text(360, 194, "Riverbed") +
      `<path d="M184 198 L226 185" fill="none" stroke="${GREY}" stroke-width="1"/>` +
      text(180, 204, "Scour dip", "end") +
      text(474, 224, "Driven steel piles", "start") +
      `</svg>`;
  }

  // ---- Sections -------------------------------------------------------------
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  // Adds `fact` (first claim id) and `facts` (all of them) when any are confirmed.
  function withFacts(obj, claims) {
    const list = claims.filter(Boolean).filter((c, i, a) => a.indexOf(c) === i);
    if (list.length) { obj.fact = list[0]; obj.facts = list; }
    return obj;
  }
  function factPart(id, keys, internal) {
    const facts = keys.map((k) => FACTS[k]);
    const srcs = [];
    let claims = [];
    facts.forEach((f) => {
      f.src.forEach((n) => { if (srcs.indexOf(n) < 0) srcs.push(n); });
      claims = claims.concat(f.claims);
    });
    return withFacts({ id, author: "ai", text: facts.map((f) => f.text).join(" "), cites: srcs.map(pub).concat(internal) }, claims);
  }

  function overview() {
    return [{
      type: "p",
      id: "ov-p",
      parts: [
        factPart("ov-1", ["scope", "deck"], [cite(HER, "her-2-1")]),
        {
          id: "ov-claim",
          author: "ai",
          planted: true,
          text: "A community survey found 92% of Fremantle residents support the new alignment.",
          cites: [cite(HER, "her-5-2")] // deliberately not a clause of HER-007
        },
        factPart("ov-2", ["heritage"], [cite(HER, "her-3-4")])
      ]
    }];
  }

  function marine(session) {
    const opt = l2Options.find((o) => o.id === session.marineOptId);
    if (!opt) {
      return [{ type: "p", id: "mar-p", parts: [{ id: "mar-wait", author: "pending", text: "Waiting for Jordan Lee to choose a staging option." }] }];
    }
    return [
      {
        type: "p",
        id: "mar-p",
        parts: [
          { id: "mar-choice", author: "engineer", decision: true, html: `Chosen by Jordan Lee: <strong>${escapeHtml(opt.label)}</strong>.`, cites: [] },
          withFacts({ id: "mar-1", author: "ai", text: opt.text, cites: opt.citations.map((c) => cite(c.docId, c.clauseId)) }, OPTION_FACTS[opt.id] || [])
        ]
      },
      {
        type: "table",
        id: "mar-stages",
        author: "ai",
        caption: "Table 1 — Construction staging",
        columns: ["Stage", "Works", "River and road"],
        rows: STAGES[opt.id].map((r) => r.slice()),
        cites: (opt.id === "opt-c" ? [pub(3)] : []).concat([pub(6), cite(MAR, "mar-4-2")]),
        rowFacts: Object.assign({}, STAGE_FACTS[opt.id])
      }
    ];
  }

  function structural(session) {
    if (!session.humanApproach) {
      return [{ type: "p", id: "st-p", parts: [{ id: "st-wait", author: "pending", text: "Waiting for Jordan Lee's approach." }] }];
    }
    const cellCites = {};
    const rowFacts = {};
    BASIS.forEach((r, i) => {
      if (r[3]) cellCites[i + ":1"] = pub(r[3]);
      if (r[2]) rowFacts[i] = r[2];
    });
    const basis = {
      type: "table",
      id: "st-basis",
      author: "ai",
      caption: "Table 2 — Design basis",
      columns: ["Item", "Basis"],
      rows: BASIS.map((r) => [r[0], r[1]]),
      cites: [cite(STD, "as5100-5-1"), cite(GEO, "geo-4-1")],
      cellCites,
      rowFacts
    };
    const blocks = [
      { type: "p", id: "st-p", parts: [{ id: "st-human", author: "engineer", text: String(session.humanApproach), cites: [] }] },
      {
        type: "p",
        id: "st-evidence",
        parts: [
          { id: "st-ai-1", author: "ai", text: "Design basis: the tender assumes a 100-year design life in the tidal and splash zone under SM1600 traffic loading.", cites: [cite(STD, "as5100-5-1")] },
          withFacts({ id: "st-ai-2", author: "ai", text: "The published piling method drives hollow steel piles for the two river piers; the geotechnical report covers the ground conditions there.", cites: [cite(GEO, "geo-4-1"), pub(3)] }, ["C8"])
        ]
      },
      basis,
      withFacts({
        type: "figure",
        id: "st-fig1",
        author: "ai",
        caption: "Figure 1 — General arrangement, schematic elevation (not to scale)",
        svg: figureSvg(),
        cites: FIGURE_SRC.map(pub)
      }, FIGURE_FACTS)
    ];
    const ch = session.challenge;
    if (ch && ch.answer) {
      blocks.push({ type: "p", id: "st-response", parts: [{ id: "st-answer", author: "engineer", text: "Design response: " + ch.answer, cites: [] }] });
    } else if (ch && ch.openItem) {
      blocks.push({ type: "p", id: "st-response", parts: [{ id: "st-open", author: "engineer", text: "Open item: " + ch.openItem, cites: [] }] });
    }
    return blocks;
  }

  function budget() {
    const cellCites = {};
    ALL_ROWS.forEach((r, i) => { cellCites[i + ":2"] = cite(BUD, "cell-d" + r.row); });
    return [
      {
        type: "p",
        id: "bud-p",
        parts: [
          { id: "bud-1", author: "finance", text: "The tender price is " + price.d8 + " (AUD, excl. GST).", cites: [cite(BUD, "cell-d8")] },
          { id: "bud-2", author: "finance", text: "It includes " + price.d3 + " for the extradosed superstructure", cites: [cite(BUD, "cell-d3")] },
          { id: "bud-3", author: "finance", text: "and a " + price.d7 + " P80 risk reserve.", cites: [cite(BUD, "cell-d7")] }
        ]
      },
      {
        type: "table",
        id: "bud-price",
        author: "finance",
        caption: "Table 3 — Price summary (AUD, excl. GST; illustrative figures)",
        columns: ["Cell", "Package", "Amount"],
        rows: ALL_ROWS.map((r) => ["D" + r.row, r.pkg, fmt(r.amt)]),
        cites: [],
        cellCites
      }
    ];
  }

  function sections(session) {
    const s = session || {};
    return { overview: overview(), marine: marine(s), structural: structural(s), budget: budget() };
  }

  // ---- References -----------------------------------------------------------
  const GROUPS = { public: "public", internal: "internal", standard: "standard", excel: "workbook" };

  function defaultDocs() {
    const base = root && root.CONSTITUTION_DATA && root.CONSTITUTION_DATA.sourceDocs;
    return Object.assign({}, base || {}, sources);
  }
  // "her-5-2" -> "§5.2": the reference a citation claims when its clause is missing.
  function claimedRef(clauseId) {
    const nums = String(clauseId).match(/\d+/g);
    return nums ? "§" + nums.join(".") : String(clauseId);
  }
  function cellOrder(a, b) {
    const x = a.split(":").map(Number);
    const y = b.split(":").map(Number);
    return x[0] - y[0] || x[1] - y[1];
  }

  // Every citation in reading order, each source once, numbered from 1.
  // `sourceDocs` is optional: by default data.js's sourceDocs (when loaded) with VerifTender.sources over them.
  function references(secs, sourceDocs) {
    const docs = sourceDocs || defaultDocs();
    const out = [];
    const seen = {};
    const add = (c) => {
      const key = c.docId + "/" + c.clauseId;
      if (seen[key]) return;
      seen[key] = true;
      const doc = docs[c.docId];
      const clause = doc && (doc.clauses || []).find((x) => x.id === c.clauseId);
      const ref = {
        n: out.length + 1,
        docId: c.docId,
        clauseId: c.clauseId,
        label: clause ? clause.citeLabel : (doc ? doc.shortLabel + " " + claimedRef(c.clauseId) : c.docId + " " + c.clauseId),
        group: doc ? (GROUPS[doc.kind] || "internal") : (/^as-/.test(c.docId) ? "standard" : "internal")
      };
      if (clause && clause.url) ref.url = clause.url;
      if (!clause) ref.missing = true;
      out.push(ref);
    };
    ["overview", "marine", "structural", "budget"].forEach((key) => {
      ((secs && secs[key]) || []).forEach((b) => {
        if (b.type === "p") b.parts.forEach((p) => (p.cites || []).forEach(add));
        else {
          (b.cites || []).forEach(add);
          Object.keys(b.cellCites || {}).sort(cellOrder).forEach((pos) => add(b.cellCites[pos]));
        }
      });
    });
    return out;
  }

  const meta = {
    tenderer: "Tidewater Civil Alliance (fictional tenderer)",
    client: "Main Roads Western Australia",
    project: "Swan River Crossings: Walyalup Bridge, replacing the Fremantle Traffic Bridge",
    ref: "MRWA-TND-2026-SRC-01",
    date: "6 December 2026",
    framing: "Illustrative tender scenario, based on public information about Main Roads WA's Swan River Crossings project." + (OPENING_SENTENCE ? " " + OPENING_SENTENCE : ""),
    fact: OPENING_SENTENCE ? "C18" : null, // the opening date, from public-src pub-13
    factSource: OPENING_SENTENCE ? pub(13) : null
  };

  return {
    meta,
    titles: { overview: "1. Project understanding", marine: "2. Delivery & staging", structural: "3. Technical design", budget: "4. Price summary" },
    pages: [
      { n: 1, items: ["title", "overview", "marine"] },
      { n: 2, items: ["structural"] },
      { n: 3, items: ["budget", "approvals", "references"] }
    ],
    sections,
    l2Options,
    sources,
    price,
    references,
    wordBudget: { page1: 330, page2: 300, page3: 220 }
  };
});
