/* ==========================================================================
   Step-by-Step Interactive Simulation & Cell-Trace Engine (sim-engine.js)
   Faithfully implements namiai.tech/matrix/ interaction philosophy:
   - Play / Step / Reset cell-by-cell & tick-by-tick animations
   - Click ANY output cell or distributed node to trace exact formula & inputs
   ========================================================================== */

(function () {
  let activeTimers = [];

  function clearAllTimers() {
    activeTimers.forEach((fn) => fn());
    activeTimers = [];
  }

  function el(tag, cls, html) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html !== undefined && html !== null) node.innerHTML = html;
    return node;
  }

  /* ========================================================================
     Widget Type A: 交互矩阵 / 向量时钟 / 分片账本推演台 (Matrix Trace Widget)
     点击输出矩阵任意一格 (r, c)，自动高亮输入矩阵对应依赖格并输出一步步算式
     ======================================================================== */
  function buildMatrixView(mDef, isOut, onSelectCell) {
    const fig = el("figure", "m");
    fig.style.setProperty("--c", mDef.color || "#2563eb");

    const capHtml = mDef.note
      ? `${mDef.name}<small>${mDef.note}</small>`
      : mDef.name;
    fig.appendChild(el("figcaption", "", capHtml));

    const rows = mDef.data.length;
    const cols = mDef.data[0].length;
    const cellClassExtra = mDef.cellSize ? ` ${mDef.cellSize}` : "";

    if (mDef.colLabels && mDef.colLabels.length) {
      const head = el("div", "mx-head");
      if (mDef.rowLabels && mDef.rowLabels.length) {
        const spacer = el("div", "");
        spacer.style.width = "40px";
        spacer.style.flex = "none";
        head.appendChild(spacer);
      }
      mDef.colLabels.forEach((lbl) => {
        const d = el("div", "", lbl);
        if (mDef.cellSize === "wide") d.style.width = "calc(var(--cw) * 1.38)";
        if (mDef.cellSize === "xwide") d.style.width = "calc(var(--cw) * 1.75)";
        head.appendChild(d);
      });
      fig.appendChild(head);
    }

    const wrap = el("div", "mx-rows");
    if (mDef.rowLabels && mDef.rowLabels.length) {
      const rl = el("div", "mx-rl");
      mDef.rowLabels.forEach((lbl) => rl.appendChild(el("div", "", lbl)));
      wrap.appendChild(rl);
    }

    const body = el("div", "mx-body");
    body.style.gridTemplateColumns = `repeat(${cols}, auto)`;

    const cells = [];
    for (let i = 0; i < rows; i++) {
      const rowArr = [];
      for (let j = 0; j < cols; j++) {
        const val = mDef.data[i][j];
        const c = el(
          "div",
          `cell${cellClassExtra}${isOut ? " out" : ""}`,
          typeof val === "object" && val !== null
            ? `<span>${val.v}</span>${val.sub ? `<small>${val.sub}</small>` : ""}`
            : String(val)
        );
        if (typeof val === "object" && val !== null && val.status) {
          c.classList.add(val.status);
        }
        if (isOut && onSelectCell) {
          c.tabIndex = 0;
          c.setAttribute("role", "button");
          c.addEventListener("click", () => onSelectCell(i, j));
          c.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelectCell(i, j);
            }
          });
        }
        body.appendChild(c);
        rowArr.push(c);
      }
      cells.push(rowArr);
    }

    wrap.appendChild(body);
    fig.appendChild(wrap);
    return { fig, cells, rows, cols };
  }

  function createMatrixWidget(w) {
    const box = el("section", "widget");
    const head = el("div", "widget-head");
    head.appendChild(
      el(
        "h3",
        "widget-title",
        `✨ ${w.title}${w.sub ? `<span>${w.sub}</span>` : ""}`
      )
    );
    box.appendChild(head);

    const board = el("div", "board");
    const eq = el("div", "eq");

    const inViews = (w.inputs || []).map((inp) => buildMatrixView(inp, false));
    let outView = null;

    let totalCells = w.output.data.length * w.output.data[0].length;
    let revealedCount = totalCells; // 默认全部显示并聚焦第一格，点播放从第1格逐格演算
    let curFlat = 0;
    let playing = false;
    let timerId = null;

    function stopPlay() {
      playing = false;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      bPlay.textContent = "▶ 一格一格播放";
    }

    activeTimers.push(stopPlay);

    outView = buildMatrixView(w.output, true, (r, c) => {
      stopPlay();
      revealedCount = totalCells;
      curFlat = r * outView.cols + c;
      paint();
    });

    (w.layout || []).forEach((item) => {
      if (typeof item === "number") {
        eq.appendChild(inViews[item].fig);
      } else if (item.op) {
        eq.appendChild(el("div", "op", item.op));
      } else if (item.fn) {
        eq.appendChild(el("div", "fn-tag", item.fn));
      }
    });
    eq.appendChild(el("div", "op", "→"));
    eq.appendChild(outView.fig);

    board.appendChild(eq);
    box.appendChild(board);

    /* 控制栏 */
    const ctrls = el("div", "controls");
    const bPlay = el("button", "btn", "▶ 一格一格播放");
    const bStep = el("button", "btn ghost", "单步 →");
    const bReset = el("button", "btn ghost", "重置");
    const indicator = el("span", "step-indicator", "");

    ctrls.append(bPlay, bStep, bReset, indicator);
    box.appendChild(ctrls);

    const calc = el("div", "calc", "");
    box.appendChild(calc);

    function paint() {
      const cols = outView.cols;
      const r = Math.floor(curFlat / cols);
      const c = curFlat % cols;

      inViews.forEach((v) =>
        v.cells.flat().forEach((cell) => cell.classList.remove("rel", "focus"))
      );

      for (let i = 0; i < outView.rows; i++) {
        for (let j = 0; j < outView.cols; j++) {
          const idx = i * cols + j;
          const cell = outView.cells[i][j];
          cell.classList.remove("cur", "blank");
          if (idx >= revealedCount) {
            cell.classList.add("blank");
          }
        }
      }

      if (revealedCount > 0 && curFlat < revealedCount) {
        outView.cells[r][c].classList.add("cur");
        if (typeof w.trace === "function") {
          const tr = w.trace(r, c);
          (tr.highlights || []).forEach(([inIdx, coords, focusCoords]) => {
            const v = inViews[inIdx];
            if (!v) return;
            (coords || []).forEach(([ri, ci]) => {
              if (v.cells[ri] && v.cells[ri][ci]) v.cells[ri][ci].classList.add("rel");
            });
            (focusCoords || []).forEach(([ri, ci]) => {
              if (v.cells[ri] && v.cells[ri][ci]) v.cells[ri][ci].classList.add("focus");
            });
          });
          calc.innerHTML = tr.html;
        }
        indicator.textContent = `当前聚焦：第 ${r + 1} 行 · 第 ${c + 1} 列（点击输出格可任意溯源）`;
      } else {
        calc.innerHTML = `<span class="hint">点击「▶ 一格一格播放」或「单步 →」，看着每一格数据如何算出。</span>`;
        indicator.textContent = `待开始（共 ${totalCells} 格）`;
      }
    }

    bPlay.addEventListener("click", () => {
      if (playing) {
        stopPlay();
        return;
      }
      if (revealedCount >= totalCells) {
        revealedCount = 0;
        curFlat = 0;
      }
      playing = true;
      bPlay.textContent = "⏸ 暂停";
      const tick = () => {
        if (revealedCount < totalCells) {
          curFlat = revealedCount;
          revealedCount++;
          paint();
          if (revealedCount >= totalCells) {
            stopPlay();
          }
        } else {
          stopPlay();
        }
      };
      tick();
      if (playing) {
        timerId = setInterval(tick, w.speed || 580);
      }
    });

    bStep.addEventListener("click", () => {
      stopPlay();
      if (revealedCount >= totalCells) {
        curFlat = (curFlat + 1) % totalCells;
      } else {
        curFlat = revealedCount;
        revealedCount++;
      }
      paint();
    });

    bReset.addEventListener("click", () => {
      stopPlay();
      revealedCount = 0;
      curFlat = 0;
      paint();
    });

    paint();
    return box;
  }

  /* ========================================================================
     Widget Type B: 分布式集群状态机时间线推演台 (Cluster State Timeline Widget)
     展示节点角色 (Leader/Follower/Down)、任期/时钟/日志寄存器与网络消息帧，支持点击节点溯源
     ======================================================================== */
  function createClusterWidget(w) {
    const box = el("section", "widget");
    const head = el("div", "widget-head");
    head.appendChild(
      el(
        "h3",
        "widget-title",
        `🐰 ${w.title}${w.sub ? `<span>${w.sub}</span>` : ""}`
      )
    );
    box.appendChild(head);

    const stage = el("div", "cluster-stage");
    const nodesRow = el("div", "nodes-row");
    const msgBus = el("div", "msg-bus");
    stage.append(nodesRow, msgBus);
    box.appendChild(stage);

    const frames = w.frames || [];
    let fIdx = 0;
    let selectedNodeIdx = null;
    let playing = false;
    let timerId = null;

    function stopPlay() {
      playing = false;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      bPlay.textContent = "▶ 播放状态演化";
    }
    activeTimers.push(stopPlay);

    const ctrls = el("div", "controls");
    const bPlay = el("button", "btn", "▶ 播放状态演化");
    const bPrevF = el("button", "btn ghost", "← 上一拍");
    const bNextF = el("button", "btn ghost", "下一拍 →");
    const bReset = el("button", "btn ghost", "重置");
    const indicator = el("span", "step-indicator", "");
    ctrls.append(bPlay, bPrevF, bNextF, bReset, indicator);
    box.appendChild(ctrls);

    const calc = el("div", "calc", "");
    box.appendChild(calc);

    function renderFrame() {
      const f = frames[fIdx];
      nodesRow.innerHTML = "";
      f.nodes.forEach((nd, idx) => {
        const card = el("div", `node-card ${nd.state || ""}`);
        if (selectedNodeIdx === idx || (selectedNodeIdx === null && nd.focus)) {
          card.classList.add("active-focus");
        }
        const kvHtml = (nd.kv || [])
          .map(([k, v]) => `<span>${k}: <b>${v}</b></span>`)
          .join("");
        card.innerHTML = `
          <div class="node-top">
            <span class="node-name">${nd.icon || "🖥️"} ${nd.name}</span>
            <span class="node-role">${nd.role || "Node"}</span>
          </div>
          <div class="node-kv">${kvHtml}</div>
        `;
        card.addEventListener("click", () => {
          stopPlay();
          selectedNodeIdx = idx;
          renderFrame();
        });
        nodesRow.appendChild(card);
      });

      msgBus.innerHTML = `<b style="font-size:12px;color:var(--muted);margin-right:4px">📡 网络信道：</b>`;
      if (!f.msgs || f.msgs.length === 0) {
        msgBus.innerHTML += `<span style="color:var(--muted);font-size:12.5px">（静默 / 无在途数据包）</span>`;
      } else {
        f.msgs.forEach((m) => {
          msgBus.appendChild(el("span", `msg-pill ${m.type || ""}`, m.text));
        });
      }

      indicator.textContent = `时刻 T${fIdx + 1} / 共 ${frames.length} 拍 · ${f.label || ""}`;
      bPrevF.disabled = fIdx === 0;

      if (selectedNodeIdx !== null && f.nodes[selectedNodeIdx] && f.nodes[selectedNodeIdx].detail) {
        calc.innerHTML = `<b>[${f.nodes[selectedNodeIdx].name} 节点状态溯源]</b>：${f.nodes[selectedNodeIdx].detail}`;
      } else {
        calc.innerHTML = f.explain + ` <span class="hint">（提示：点击上方任意节点卡片可查看其内部寄存器转换原因）</span>`;
      }
    }

    bPlay.addEventListener("click", () => {
      if (playing) {
        stopPlay();
        return;
      }
      if (fIdx >= frames.length - 1) fIdx = 0;
      selectedNodeIdx = null;
      playing = true;
      bPlay.textContent = "⏸ 暂停";
      renderFrame();
      timerId = setInterval(() => {
        if (fIdx < frames.length - 1) {
          fIdx++;
          selectedNodeIdx = null;
          renderFrame();
        } else {
          stopPlay();
        }
      }, w.speed || 1250);
    });

    bPrevF.addEventListener("click", () => {
      stopPlay();
      selectedNodeIdx = null;
      fIdx = Math.max(0, fIdx - 1);
      renderFrame();
    });

    bNextF.addEventListener("click", () => {
      stopPlay();
      selectedNodeIdx = null;
      fIdx = (fIdx + 1) % frames.length;
      renderFrame();
    });

    bReset.addEventListener("click", () => {
      stopPlay();
      selectedNodeIdx = null;
      fIdx = 0;
      renderFrame();
    });

    renderFrame();
    return box;
  }

  /* ========================================================================
     Widget Type C: 实时公式参数滑块实验台 (Interactive Formula Calculator)
     ======================================================================== */
  function createCalculatorWidget(w) {
    const box = el("section", "widget");
    const head = el("div", "widget-head");
    head.appendChild(
      el(
        "h3",
        "widget-title",
        `🧮 ${w.title}${w.sub ? `<span>${w.sub}</span>` : ""}`
      )
    );
    box.appendChild(head);

    const panel = el("div", "interactive-panel");
    const slidersGrid = el("div", "sliders-grid");
    const metricsRow = el("div", "metrics-row");
    const calc = el("div", "calc", "");

    const values = {};
    (w.sliders || []).forEach((s) => {
      values[s.key] = s.value;
      const row = el("div", "slider-row");
      const valSpanId = `sv-${s.key}-${Math.random().toString(36).slice(2, 7)}`;
      const lbl = el(
        "label",
        "",
        `<span>${s.label}</span><b id="${valSpanId}">${s.format ? s.format(s.value) : s.value}</b>`
      );
      const inp = document.createElement("input");
      inp.type = "range";
      inp.min = s.min;
      inp.max = s.max;
      inp.step = s.step || 1;
      inp.value = s.value;

      inp.addEventListener("input", () => {
        values[s.key] = Number(inp.value);
        lbl.querySelector("b").textContent = s.format ? s.format(values[s.key]) : values[s.key];
        updateResult();
      });

      row.append(lbl, inp);
      slidersGrid.appendChild(row);
    });

    panel.append(slidersGrid, metricsRow);
    box.append(panel, calc);

    function updateResult() {
      const res = w.compute(values);
      metricsRow.innerHTML = (res.metrics || [])
        .map(
          (m) => `
          <div class="metric-chip ${m.highlight ? "highlight" : ""}">
            <small>${m.label}</small>
            <b>${m.value}</b>
          </div>`
        )
        .join("");
      calc.innerHTML = res.explain;
    }

    updateResult();
    return box;
  }

  /* ========================================================================
     章节页面统一挂载器 mountChapterPage(config)
     ======================================================================== */
  window.mountChapterPage = function (config) {
    const chapters = config.chapters || [];
    const navEl = document.getElementById("chapters");
    const stageEl = document.getElementById("stage");
    const bPrev = document.getElementById("prev");
    const bNext = document.getElementById("next");

    let cur = 0;

    chapters.forEach((ch, idx) => {
      const btn = el(
        "button",
        "",
        `<i>${String(idx + 1).padStart(2, "0")}</i><span>${ch.short}</span>`
      );
      btn.type = "button";
      btn.addEventListener("click", () => go(idx, true));
      navEl.appendChild(btn);
    });

    function buildWidget(w) {
      if (w.type === "matrix") return createMatrixWidget(w);
      if (w.type === "cluster") return createClusterWidget(w);
      if (w.type === "calculator") return createCalculatorWidget(w);
      return el("div", "", "");
    }

    function go(idx, pushHash) {
      clearAllTimers();
      cur = Math.max(0, Math.min(chapters.length - 1, idx));
      const ch = chapters[cur];

      [...navEl.children].forEach((b, j) => {
        if (j === cur) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });

      const activeBtn = navEl.children[cur];
      if (activeBtn && navEl.scrollWidth > navEl.clientWidth) {
        navEl.scrollLeft =
          activeBtn.offsetLeft - navEl.clientWidth / 2 + activeBtn.offsetWidth / 2;
      }

      stageEl.innerHTML = "";
      stageEl.appendChild(
        el("div", "count", `第 ${cur + 1} 步 / 共 ${chapters.length} 步`)
      );
      stageEl.appendChild(el("h2", "", ch.title));
      if (ch.formula) stageEl.appendChild(el("p", "formula", ch.formula));
      if (ch.shape) stageEl.appendChild(el("div", "shape", ch.shape));
      stageEl.appendChild(el("div", "prose", ch.prose));

      if (ch.rule) {
        stageEl.appendChild(
          el("div", `rule-card ${ch.ruleWarn ? "warn" : ""}`, ch.rule)
        );
      }

      if (ch.read && ch.read.length) {
        const readBar = el(
          "div",
          "read",
          "📖 权威原典延伸：" +
            ch.read
              .map(
                ([t, u]) =>
                  `<a href="${u}" target="_blank" rel="noopener noreferrer">${t} ↗</a>`
              )
              .join("")
        );
        stageEl.appendChild(readBar);
      }

      const ws = typeof ch.widgets === "function" ? ch.widgets() : ch.widgets || [];
      ws.forEach((w) => stageEl.appendChild(buildWidget(w)));

      bPrev.disabled = cur === 0;
      if (cur === chapters.length - 1) {
        if (config.nextModule) {
          bNext.disabled = false;
          bNext.textContent = `进入下一章：${config.nextModule.title} →`;
          bNext.onclick = () => {
            window.location.href = config.nextModule.href;
          };
        } else {
          bNext.disabled = false;
          bNext.textContent = "🎉 完成全部学习 · 返回总览 →";
          bNext.onclick = () => {
            window.location.href = "../index.html";
          };
        }
      } else {
        bNext.disabled = false;
        bNext.textContent = `下一步：${chapters[cur + 1].short} →`;
        bNext.onclick = () => go(cur + 1, true);
      }

      if (pushHash) {
        history.replaceState(null, "", `#${cur + 1}`);
        const workTop =
          document.querySelector(".work").getBoundingClientRect().top +
          window.scrollY -
          56;
        if (window.scrollY > workTop) {
          window.scrollTo({ top: Math.max(0, workTop), behavior: "smooth" });
        }
      }
    }

    bPrev.addEventListener("click", () => go(cur - 1, true));
    window.addEventListener("hashchange", () => {
      const n = parseInt(location.hash.slice(1), 10);
      if (n && n - 1 !== cur) go(n - 1, false);
    });

    const initStep = (parseInt(location.hash.slice(1), 10) || 1) - 1;
    go(initStep, false);
  };
})();
