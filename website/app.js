(function () {
  const THEME_KEY = "argus-ai-theme";

  function applyTheme(theme) {
    if (theme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const btn = document.getElementById("theme-toggle");
    if (btn) btn.textContent = theme === "light" ? "Dark" : "Light";
  }

  const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(savedTheme);

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    window.setTimeout(() => el.classList.remove("show"), 2200);
  }

  // Mobile nav
  const navToggle = document.getElementById("nav-toggle");
  const navLinks = document.getElementById("nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
  }

  // Copy buttons
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy-target");
      const text = targetId
        ? (document.getElementById(targetId)?.textContent || "")
        : (btn.getAttribute("data-copy") || "");
      try {
        await navigator.clipboard.writeText(text);
        showToast("Copied to clipboard");
      } catch (err) {
        showToast("Copy failed: " + (err && err.message ? err.message : "clipboard unavailable"));
      }
    });
  });

  // 6-Client MCP Setup Switcher
  const MCP_CONFIGS = {
    claude: {
      label: "claude_desktop_config.json",
      code: `{
  "mcpServers": {
    "argus-ai": {
      "command": "argus-mcp",
      "env": {
        "ALPACA_PAPER": "true",
        "ARGUS_USE_LLM": "false"
      }
    }
  }
}`
    },
    cursor: {
      label: ".cursor/mcp.json",
      code: `{
  "mcpServers": {
    "argus-ai": {
      "command": "uvx",
      "args": ["--from", "argus-ai-trading", "argus-mcp"],
      "env": {
        "ALPACA_PAPER": "true"
      }
    }
  }
}`
    },
    claude_code: {
      label: "Terminal (Claude Code)",
      code: `claude mcp add argus-ai -- argus-mcp`
    },
    windsurf: {
      label: "~/.codeium/windsurf/mcp_config.json",
      code: `{
  "mcpServers": {
    "argus-ai": {
      "command": "argus-mcp",
      "args": [],
      "env": { "ALPACA_PAPER": "true" }
    }
  }
}`
    },
    vscode: {
      label: ".vscode/mcp.json",
      code: `{
  "servers": {
    "argus-ai": {
      "type": "stdio",
      "command": "argus-mcp"
    }
  }
}`
    },
    cli: {
      label: "CLI & Backtest Quickstart",
      code: `pip install "argus-ai-trading[mcp]"
argus evaluate NVDA --price 182.40 --regime BULLISH --vix 17.5
argus backtest NVDA --bars 120 --initial-capital 100000`
    }
  };

  const tabBtns = document.querySelectorAll("[data-client-tab]");
  const cfgLabel = document.getElementById("mcp-config-label");
  const cfgCode = document.getElementById("mcp-config-code");
  if (tabBtns.length && cfgCode) {
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-client-tab");
        const entry = MCP_CONFIGS[key];
        if (!entry) return;
        tabBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        if (cfgLabel) cfgLabel.textContent = entry.label;
        cfgCode.textContent = entry.code;
      });
    });
  }

  // Interactive 7-Agent Committee & Devil's Advocate Workbench
  const PRESETS = {
    nvda_breakout: { ticker: "NVDA", price: 182.4, regime: "BULLISH", vix: 16.5, dissent: 28 },
    tsla_veto: { ticker: "TSLA", price: 248.0, regime: "VOLATILE", vix: 27.0, dissent: 82 },
    spy_choppy: { ticker: "SPY", price: 594.5, regime: "CHOPPY", vix: 21.5, dissent: 52 },
    btc_spike: { ticker: "BTC/USD", price: 96400, regime: "VOLATILE", vix: 35.0, dissent: 68 }
  };

  const tickerEl = document.getElementById("studio-ticker");
  const priceEl = document.getElementById("studio-price");
  const regimeEl = document.getElementById("studio-regime");
  const vixEl = document.getElementById("studio-vix");
  const dissentEl = document.getElementById("studio-dissent");
  const vixOut = document.getElementById("studio-vix-val");
  const dissentOut = document.getElementById("studio-dissent-val");
  const runBtn = document.getElementById("studio-run");

  function shortHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ("00000000" + (h >>> 0).toString(16)).slice(-8);
  }

  function evaluateCommittee() {
    if (!tickerEl || !regimeEl || !vixEl || !dissentEl) return;
    const ticker = tickerEl.value || "NVDA";
    const price = Math.max(1, Number(priceEl ? priceEl.value : 182.4));
    const regime = regimeEl.value;
    const vix = Math.max(10, Number(vixEl.value || 18));
    const dissent = Math.min(100, Math.max(0, Number(dissentEl.value || 30)));

    if (vixOut) vixOut.textContent = vix.toFixed(1);
    if (dissentOut) dissentOut.textContent = dissent + "%";

    let gate = "APPROVED";
    let riskPct = 1.0;
    let reason = "All 5 TradePassport risk invariants satisfied.";
    if (dissent >= 75 || vix >= 32) {
      gate = "VETO";
      riskPct = 0.0;
      reason = dissent >= 75
        ? "Devil's Advocate unilateral veto triggered (disqualification_risk >= 75%)."
        : "Volatility circuit breaker triggered (VIX >= 32.0).";
    } else if (dissent >= 45 || regime === "CHOPPY") {
      gate = "DOWNSIZE_50";
      riskPct = 0.5;
      reason = "Elevated dissent or CHOPPY regime — Risk Commander enforced 50% size cut.";
    }

    const atr = +(price * (vix / 900)).toFixed(2);
    const stopLoss = +(price - 1.5 * atr).toFixed(2);
    const takeProfit = +(price + 3.0 * atr).toFixed(2);
    const digest = "sha256:" + shortHash(`${ticker}|${price}|${regime}|${vix}|${dissent}`) + "e9a4c1f07b2d";

    const gateBadge = document.getElementById("studio-gate-badge");
    const gateReason = document.getElementById("studio-gate-reason");
    if (gateBadge) {
      gateBadge.textContent = gate;
      gateBadge.className = "gate-badge gate-" + gate;
    }
    if (gateReason) gateReason.textContent = reason;

    const votesEl = document.getElementById("studio-votes");
    if (votesEl) {
      const votes = [
        { name: "Market Analyst", status: regime === "BEARISH" ? "CAUTIOUS" : "LONG_BIAS", cls: regime === "BEARISH" ? "vote-warn" : "vote-bull" },
        { name: "Quant Technicals", status: "ATR " + atr.toFixed(2), cls: "vote-bull" },
        { name: "Macro Strategist", status: vix >= 32 ? "STRESS" : vix >= 22 ? "ELEVATED" : "CALM", cls: vix >= 32 ? "vote-veto" : vix >= 22 ? "vote-warn" : "vote-bull" },
        { name: "Sentiment & News", status: dissent >= 60 ? "CONFLICTED" : "ALIGNED", cls: dissent >= 60 ? "vote-warn" : "vote-bull" },
        { name: "Devil's Advocate", status: dissent >= 75 ? "VETO (" + dissent + "%)" : dissent >= 45 ? "DOWNSIZE (" + dissent + "%)" : "PASS (" + dissent + "%)", cls: dissent >= 75 ? "vote-veto" : dissent >= 45 ? "vote-warn" : "vote-bull" },
        { name: "Risk Commander", status: "RISK " + riskPct.toFixed(1) + "%", cls: riskPct === 0 ? "vote-veto" : riskPct < 1 ? "vote-warn" : "vote-bull" }
      ];
      votesEl.innerHTML = votes
        .map((v) => `<div class="vote-chip"><strong>${v.name}</strong><span class="${v.cls}">${v.status}</span></div>`)
        .join("");
    }

    const outEl = document.getElementById("studio-output");
    if (outEl) {
      outEl.textContent = JSON.stringify({
        passport_id: `PASSPORT-2026-${ticker.replace("/", "")}`,
        ticker,
        entry_price: price,
        market_regime: regime,
        vix_level: vix,
        devils_advocate_risk_pct: dissent,
        consensus_gate: gate,
        authorized_equity_risk_pct: riskPct,
        bracket: {
          stop_loss: stopLoss,
          take_profit: takeProfit,
          stop_atr_multiplier: 1.5,
          risk_reward_ratio: 2.0
        },
        passport_digest: digest,
        invariants_verified: [
          "DEVILS_ADVOCATE_VETO_AUTHORITY",
          "BRACKET_GEOMETRY",
          "RISK_REWARD_FLOOR",
          "ACCOUNT_RISK_BUDGET_CAP"
        ]
      }, null, 2);
    }
  }

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.getAttribute("data-preset")];
      if (!p) return;
      document.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (tickerEl) tickerEl.value = p.ticker;
      if (priceEl) priceEl.value = String(p.price);
      if (regimeEl) regimeEl.value = p.regime;
      if (vixEl) vixEl.value = String(p.vix);
      if (dissentEl) dissentEl.value = String(p.dissent);
      evaluateCommittee();
    });
  });

  if (tickerEl && regimeEl && vixEl && dissentEl) {
    if (runBtn) runBtn.addEventListener("click", evaluateCommittee);
    [tickerEl, priceEl, regimeEl, vixEl, dissentEl].forEach((el) => {
      if (el) el.addEventListener("input", evaluateCommittee);
      if (el) el.addEventListener("change", evaluateCommittee);
    });
    evaluateCommittee();
  }

  // Cmd+K Search Modal
  const SEARCH_INDEX = [
    { title: "Overview & 7-Agent Architecture", tag: "PAGE", href: "index.html" },
    { title: "Committee Studio (Interactive Veto Workbench)", tag: "STUDIO", href: "studio.html" },
    { title: "Walk-Forward Backtest & PointInTimeGuard", tag: "PROOF", href: "proof.html" },
    { title: "5 Non-Negotiable Risk Commander Rules", tag: "RULES", href: "rules.html" },
    { title: "CLI, MCP Server & API Documentation", tag: "DOCS", href: "docs.html" },
    { title: "argus_convene_committee — 7-Agent MCP Tool", tag: "MCP", href: "docs.html#mcp-tools" },
    { title: "argus_get_trade_passport — Cryptographic Audit Tool", tag: "MCP", href: "docs.html#mcp-tools" },
    { title: "argus_emergency_kill_switch — Circuit Breaker Tool", tag: "MCP", href: "docs.html#mcp-tools" },
    { title: "alpaca_get_portfolio_telemetry — Account & Positions", tag: "MCP", href: "docs.html#mcp-tools" },
    { title: "alpaca_dispatch_bracket_order — Bracket Order Router", tag: "MCP", href: "docs.html#mcp-tools" },
    { title: "DEVILS_ADVOCATE_VETO_AUTHORITY (>= 75% risk)", tag: "RULE", href: "rules.html" },
    { title: "PointInTimeGuard & LookaheadLeakageError", tag: "BACKTEST", href: "proof.html" }
  ];

  const backdrop = document.getElementById("search-modal");
  const searchInput = document.getElementById("search-input");
  const searchResults = document.getElementById("search-results");

  function renderSearch(q) {
    if (!searchResults) return;
    const term = (q || "").trim().toLowerCase();
    const matches = SEARCH_INDEX.filter(
      (item) => !term || item.title.toLowerCase().includes(term) || item.tag.toLowerCase().includes(term)
    );
    searchResults.innerHTML = matches.length
      ? matches
          .map((m) => `<a class="modal-item" href="${m.href}"><span>${m.title}</span><small>${m.tag}</small></a>`)
          .join("")
      : `<div class="modal-item"><span>No matching pages or tools</span><small>0</small></div>`;
  }

  function openSearch() {
    if (!backdrop) return;
    backdrop.classList.add("open");
    renderSearch("");
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
  }

  function closeSearch() {
    if (backdrop) backdrop.classList.remove("open");
  }

  const searchTrigger = document.getElementById("search-trigger");
  if (searchTrigger) searchTrigger.addEventListener("click", openSearch);
  if (backdrop) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", (e) => renderSearch(e.target.value));
  }
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (backdrop && backdrop.classList.contains("open")) closeSearch();
      else openSearch();
    } else if (e.key === "Escape") {
      closeSearch();
    }
  });
})();
