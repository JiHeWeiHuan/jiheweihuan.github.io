/* ==========================================================================
   Core Shell: Top Glass Navbar, Light/Dark Sync, Learning Path & Hover Citations
   ========================================================================== */

(function () {
  const MODULES = [
    { id: "home", num: 0, short: "课程总览", title: "路线图与总览", path: "index.html" },
    { id: "time", num: 1, short: "时间与因果", title: "物理时钟与逻辑时钟", path: "time/index.html" },
    { id: "replication", num: 2, short: "复制与一致性", title: "复制、Quorum 与 CAP", path: "replication/index.html" },
    { id: "consensus", num: 3, short: "Raft 共识", title: "从 FLP 到 Raft 共识", path: "consensus/index.html" },
    { id: "transactions", num: 4, short: "分布式事务", title: "分片、2PC 与 Spanner", path: "transactions/index.html" },
    { id: "compute", num: 5, short: "批流计算", title: "MapReduce、Spark 与 Flink", path: "compute/index.html" },
    { id: "llm-parallel", num: 6, short: "大模型并行", title: "AllReduce、ZeRO 与 3D 并行", path: "llm-parallel/index.html" }
  ];

  /* 1. 主题初始化（兼容 Firefly 博客的 localStorage theme 习惯） */
  function getInitialTheme() {
    try {
      const saved = localStorage.getItem("dist-lab-theme") || localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try {
      localStorage.setItem("dist-lab-theme", t);
    } catch (_) {}
  }

  applyTheme(getInitialTheme());

  /* 2. 渲染全站统一毛玻璃顶部导航 + 主题切换按钮 + 系列路径条 */
  window.initDistShell = function (opts) {
    const activeId = (opts && opts.activeId) || "home";
    const rootPrefix = (opts && opts.rootPrefix) || "./";
    const blogRoot = (opts && opts.blogRoot) || "../";

    /* Top nav */
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "主导航");

    const backLink = document.createElement("a");
    backLink.href = blogRoot;
    backLink.className = "blog-back";
    backLink.innerHTML = "🍀 几何为欢博客";
    backLink.title = "返回 Firefly 主博客";
    nav.appendChild(backLink);

    MODULES.forEach((m) => {
      const a = document.createElement("a");
      a.href = rootPrefix + m.path;
      a.textContent = m.num === 0 ? "✦ 分布式总览" : `0${m.num}·${m.short}`;
      if (m.id === activeId) a.setAttribute("aria-current", "page");
      nav.appendChild(a);
    });

    document.body.prepend(nav);

    /* Theme toggle button */
    const btn = document.createElement("button");
    btn.className = "theme-toggle";
    btn.type = "button";
    btn.setAttribute("aria-label", "切换浅色/深色主题");
    btn.title = "切换浅色 / 深色阅读模式";
    btn.innerHTML = `
      <svg class="i-moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/>
      </svg>
      <svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>
        <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/>
      </svg>
    `;
    btn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(cur);
    });
    document.body.appendChild(btn);

    /* Path progress pills inside .head if container exists */
    const pathBox = document.getElementById("series-path");
    if (pathBox) {
      pathBox.className = "path";
      let html = `<span class="k">学习路径</span>`;
      const courseMods = MODULES.filter((m) => m.num > 0);
      courseMods.forEach((m, idx) => {
        const curAttr = m.id === activeId ? ` aria-current="page"` : "";
        html += `<a href="${rootPrefix + m.path}"${curAttr}><b>${m.num}</b>${m.short}</a>`;
        if (idx < courseMods.length - 1) html += `<span class="sep">→</span>`;
      });
      pathBox.innerHTML = html;
    }

    initCitationPopovers();
  };

  /* 3. 辅助生成带真实超链接与悬浮元数据的引用标签 cite(refKey, text) */
  window.cite = function (refKey, labelText) {
    const ref = (window.DIST_REFS || {})[refKey];
    if (!ref) return labelText;
    return `<a class="cite" href="${ref.url}" target="_blank" rel="noopener noreferrer" data-ref="${refKey}">${labelText}<sup class="ref-tag">${ref.tag}</sup></a>`;
  };

  /* 4. 悬浮引用气泡引擎（鼠标悬停在引用词或移入气泡内均平滑保持，可一键跳转原论文） */
  let popEl = null;
  let hideTimer = null;
  let activeAnchor = null;

  function ensurePopover() {
    if (popEl) return popEl;
    popEl = document.createElement("aside");
    popEl.className = "ref-popover";
    popEl.setAttribute("role", "tooltip");
    popEl.addEventListener("mouseenter", () => {
      if (hideTimer) clearTimeout(hideTimer);
    });
    popEl.addEventListener("mouseleave", () => {
      scheduleHide();
    });
    document.body.appendChild(popEl);
    return popEl;
  }

  function showPopoverFor(anchor) {
    const key = anchor.getAttribute("data-ref");
    const ref = (window.DIST_REFS || {})[key];
    if (!ref) return;
    if (hideTimer) clearTimeout(hideTimer);
    activeAnchor = anchor;

    const pop = ensurePopover();
    pop.innerHTML = `
      <div class="ref-pop-head">
        <span class="ref-pop-venue">📚 ${ref.tag} · ${ref.venue.split(",")[0]}</span>
        <span class="ref-pop-year">${ref.year}</span>
      </div>
      <div class="ref-pop-title">${ref.title}</div>
      <div class="ref-pop-authors">${ref.authors}</div>
      <div class="ref-pop-fact">${ref.fact}</div>
      <a class="ref-pop-link" href="${ref.url}" target="_blank" rel="noopener noreferrer">
        阅读原始论文 / 权威文档 ↗
      </a>
    `;

    pop.classList.add("visible");

    /* 智能定位：优先置于文字上方，空间不足时自动翻转至下方，左右防溢出 */
    const rect = anchor.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const margin = 10;

    let top = rect.top - popRect.height - 8;
    if (top < 56) {
      top = rect.bottom + 8;
    }
    let left = rect.left + rect.width / 2 - popRect.width / 2;
    left = Math.max(margin, Math.min(window.innerWidth - popRect.width - margin, left));

    pop.style.top = `${Math.round(top)}px`;
    pop.style.left = `${Math.round(left)}px`;
  }

  function scheduleHide() {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (popEl) popEl.classList.remove("visible");
      activeAnchor = null;
    }, 180);
  }

  function initCitationPopovers() {
    document.addEventListener("mouseover", (e) => {
      const a = e.target.closest && e.target.closest("a.cite[data-ref]");
      if (a) showPopoverFor(a);
    });
    document.addEventListener("mouseout", (e) => {
      const a = e.target.closest && e.target.closest("a.cite[data-ref]");
      if (a && a === activeAnchor) scheduleHide();
    });
    document.addEventListener("focusin", (e) => {
      const a = e.target.closest && e.target.closest("a.cite[data-ref]");
      if (a) showPopoverFor(a);
    });
    document.addEventListener("focusout", (e) => {
      const a = e.target.closest && e.target.closest("a.cite[data-ref]");
      if (a) scheduleHide();
    });
    window.addEventListener(
      "scroll",
      () => {
        if (popEl && popEl.classList.contains("visible")) {
          popEl.classList.remove("visible");
        }
      },
      { passive: true }
    );
  }
})();
