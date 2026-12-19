/* ==========================================================================
   模块 01 · 时间、物理时钟、逻辑时钟与全局快照 (6 步完整交互推演)
   ========================================================================== */

(function () {
  const C = window.cite;

  const CHAPTERS = [
    {
      short: "物理钟与 NTP",
      title: "物理时钟漂移与 NTP 四时间戳测算",
      formula: "δ = (T<sub>4</sub> − T<sub>1</sub>) − (T<sub>3</sub> − T<sub>2</sub>)，θ = [(T<sub>2</sub> − T<sub>1</sub>) + (T<sub>3</sub> − T<sub>4</sub>)] ÷ 2",
      shape: "4 个本地时间戳 (T1, T2, T3, T4) → 往返传播延迟 δ 与时钟偏移估计 θ",
      prose: `
        <p>单机程序习惯调用 <code>System.currentTimeMillis()</code> 比较事件先后，但在分布式集群里，每台服务器主板上的石英晶振受温度与老化影响，典型频率漂移率为 ${C("ntp-rfc5905", "10–50 ppm（每天漂移 0.86～4.3 秒）")}。两台机器即使早上刚对过表，晚上本地时间戳就可能差出几百毫秒——足以颠倒跨机因果顺序！</p>
        <p>网络时间协议 ${C("ntp-rfc5905", "NTP v4 (RFC 5905)")} 通过一次请求-响应记录 4 个时间戳：客户端在本地 <b>T<sub>1</sub></b> 发出探测包，服务端在自身时钟 <b>T<sub>2</sub></b> 收到、在 <b>T<sub>3</sub></b> 发回响应，客户端在本地 <b>T<sub>4</sub></b> 收到。假设去程延迟 <i>d<sub>1</sub></i> 与回程延迟 <i>d<sub>2</sub></i> 对称，就能一格一格消去处理耗时，解出客户端与服务端的时钟差 <b>θ</b>。</p>
      `,
      rule: `<b>⚠️ 物理时钟的本质局限：</b>若去程排队阻塞（<i>d<sub>1</sub> ≠ d<sub>2</sub></i>），NTP 偏移估计最多会产生 <b>±δ/2</b> 的固有误差上界。因此普通服务器 NTP 误差通常在几毫秒到几十毫秒级，<b>绝不能直接用本地物理时间戳判定跨机并发事件的严格先后</b>。`,
      ruleWarn: true,
      read: [
        ["IETF RFC 5905 · Network Time Protocol v4", "https://datatracker.ietf.org/doc/html/rfc5905"],
        ["Kleppmann DDIA Ch.8 · Unreliable Clocks", "https://dataintensive.net/"]
      ],
      widgets: () => [
        {
          type: "matrix",
          title: "NTP 四时间戳一格一格对表",
          sub: "单位：ms（点击右侧结果任意一格查看精确推导）",
          layout: [0],
          inputs: [
            {
              name: "Timestamps",
              note: "采样记录 (ms)",
              color: "#2563eb",
              rowLabels: ["轮次A(对称)", "轮次B(拥塞)"],
              colLabels: ["T1(客发)", "T2(服收)", "T3(服发)", "T4(客收)"],
              data: [
                [1000, 1054, 1056, 1020],
                [2000, 2084, 2086, 2030]
              ]
            }
          ],
          output: {
            name: "NTP 测算结果",
            note: "[δ, θ, 误差界 ±δ/2]",
            color: "#0d9488",
            cellSize: "wide",
            rowLabels: ["轮次A", "轮次B"],
            colLabels: ["网络RTT δ", "时钟偏移 θ", "误差上界 ±δ/2"],
            data: [
              ["18 ms", "+45 ms", "±9 ms"],
              ["28 ms", "+70 ms", "±14 ms"]
            ]
          },
          trace: (r, c) => {
            const raw = [
              [1000, 1054, 1056, 1020],
              [2000, 2084, 2086, 2030]
            ][r];
            const [t1, t2, t3, t4] = raw;
            const delta = (t4 - t1) - (t3 - t2);
            const theta = ((t2 - t1) + (t3 - t4)) / 2;
            const name = r === 0 ? "轮次 A（对称链路 d1=9ms, d2=9ms）" : "轮次 B（去程突发排队 d1=39ms, d2=-11? 实际真实偏移仍是+45ms，但去程慢了30ms导致估计偏高！）";
            if (c === 0) {
              return {
                highlights: [[0, [[r, 0], [r, 1], [r, 2], [r, 3]], [[r, 0], [r, 3]]]],
                html: `<b>${name} · 纯网络往返延迟 δ</b>：<br>客户端总耗时 <code>T4 − T1 = ${t4} − ${t1} = ${t4 - t1} ms</code>，减去服务端内部处理耗时 <code>T3 − T2 = ${t3} − ${t2} = ${t3 - t2} ms</code>，得 <b>δ = ${delta} ms</b>。`
              };
            }
            if (c === 1) {
              return {
                highlights: [[0, [[r, 0], [r, 1], [r, 2], [r, 3]], [[r, 1], [r, 2]]]],
                html: `<b>${name} · 服务端相对客户端偏移 θ</b>：<br><code>θ = [(T2 − T1) + (T3 − T4)] ÷ 2 = [(${t2} − ${t1}) + (${t3} − ${t4})] ÷ 2 = (${t2 - t1} + ${t3 - t4}) ÷ 2 = +${theta} ms</code>。${r === 1 ? "注意：若真实时钟差其实仍是 +45ms，只因去程多堵了 25ms，对称假设就会把偏移误算成 +70ms（因此在多轮采样中 NTP 总是采信 <b>δ 最小</b> 的轮次 A）！" : "客户端把本地表拨快 45 ms 即可对齐。"}`
              };
            }
            return {
              highlights: [[0, [[r, 0], [r, 1], [r, 2], [r, 3]], []]],
              html: `<b>单轮对称性误差上界 ±δ/2</b>：<br>由于单程传播时间满足 <code>0 ≤ d1, d2 ≤ δ</code>，真实时钟偏移一定落在 <code>[${theta - delta / 2} ms, ${theta + delta / 2} ms]</code> 区间内，最大不确定度为 <b>±${delta / 2} ms</b>。`
            };
          }
        }
      ]
    },

    {
      short: "Happens-Before",
      title: "不靠手表的先后：Happens-Before 因果偏序",
      formula: "a → b  ⟺  (同进程顺序) ∨ (消息发送 → 接收) ∨ (传递性 a → c ∧ c → b)",
      shape: "事件集合 E 上的严格偏序关系 (Irreflexive Partial Order)",
      prose: `
        <p>1978 年图灵奖得主 Leslie Lamport 在分布式系统奠基论文 ${C("lamport-1978", "《Time, Clocks, and the Ordering of Events》")} 中指出：我们真正关心的不是两个事件在墙上挂钟的哪一毫秒发生，而是<b>事件 A 是否可能影响了事件 B</b>。</p>
        <p>由此定义了著名的 <b>Happens-Before（发生于……之前，记作 <i>a → b</i>）</b> 三条公理：① 同一进程内若 <i>a</i> 先于 <i>b</i> 执行，则 <i>a → b</i>；② 若 <i>a</i> 是发送消息 <i>m</i>，<i>b</i> 是接收同一消息 <i>m</i>，则 <i>a → b</i>（信息不可能超光速倒流）；③ 传递律：若 <i>a → c</i> 且 <i>c → b</i>，则 <i>a → b</i>。</p>
        <p>如果两个事件既不满足 <i>a → b</i>，也不满足 <i>b → a</i>，它们之间没有任何信息通路，称为<b>并发（Concurrent，记作 <i>a ∥ b</i>）</b>。</p>
      `,
      rule: `<b>✨ 核心洞察：</b>全序（Total Order，如自然数大小）要求任意两元素必分高低；而分布式时空天然只是<b>偏序（Partial Order）</b>——“并发”不代表同一物理微秒发生，而是代表<b>彼此互不知情、互无因果</b>。`,
      read: [
        ["Lamport 1978 原论文 PDF", "https://lamport.azurewebsites.net/pubs/time-clocks.pdf"]
      ],
      widgets: () => [
        {
          type: "matrix",
          title: "因果可达性矩阵：谁能影响谁？",
          sub: "节点 A 发消息 m1 给 B(a1→b2)，节点 C 独立做本地事件 c1 后发 m2 给 B(c2→b3)",
          layout: [0],
          inputs: [
            {
              name: "时空轨迹",
              note: "3 节点事件链",
              color: "#6366f1",
              cellSize: "wide",
              rowLabels: ["节点 A", "节点 B", "节点 C"],
              colLabels: ["槽位 1", "槽位 2", "槽位 3"],
              data: [
                ["a1: 发m1", "a2: 本地", "—"],
                ["b1: 本地", "b2: 收m1", "b3: 收m2"],
                ["c1: 本地", "c2: 发m2", "—"]
              ]
            }
          ],
          output: {
            name: "因果关系判定",
            note: "行与列的关系",
            color: "#d97706",
            rowLabels: ["a1", "b1", "c1"],
            colLabels: ["vs a2", "vs b2", "vs b3", "vs c2"],
            data: [
              ["a1 → a2", "a1 → b2", "a1 → b3", "a1 ∥ c2"],
              ["b1 ∥ a2", "b1 → b2", "b1 → b3", "b1 ∥ c2"],
              ["c1 ∥ a2", "c1 ∥ b2", "c1 → b3", "c1 → c2"]
            ]
          },
          trace: (r, c) => {
            const rows = ["a1 (节点A发m1)", "b1 (节点B本地)", "c1 (节点C本地)"];
            const cols = ["a2 (节点A本地)", "b2 (节点B收m1)", "b3 (节点B收m2)", "c2 (节点C发m2)"];
            const map = [
              [
                { in: [[0, 0], [0, 1]], txt: "<b>公理 ① 同进程顺序</b>：<code>a1</code> 与 <code>a2</code> 均在节点 A 上依次执行，因此 <b>a1 → a2</b>。" },
                { in: [[0, 0], [1, 1]], txt: "<b>公理 ② 消息收发</b>：<code>a1</code> 发出消息 m1，<code>b2</code> 接收 m1，故 <b>a1 → b2</b>。" },
                { in: [[0, 0], [1, 1], [1, 2]], txt: "<b>公理 ③ 传递性</b>：<code>a1 → b2</code>（消息 m1）且 <code>b2 → b3</code>（节点 B 本地顺序），传递得 <b>a1 → b3</b>。" },
                { in: [[0, 0], [2, 1]], txt: "<b>并发判定 (a1 ∥ c2)</b>：节点 A 与节点 C 之间没有任何直接或间接消息路径连接 <code>a1</code> 与 <code>c2</code>，二者互不影响，严格并发！" }
              ],
              [
                { in: [[1, 0], [0, 1]], txt: "<b>并发判定 (b1 ∥ a2)</b>：尽管 m1 从 A 发往 B，但 B 从未向 A 发过消息，<code>b1</code> 与 <code>a2</code> 无因果通路。" },
                { in: [[1, 0], [1, 1]], txt: "<b>公理 ① 同进程顺序</b>：节点 B 先执行 <code>b1</code> 再接收 m1 (<code>b2</code>)，故 <b>b1 → b2</b>。" },
                { in: [[1, 0], [1, 2]], txt: "<b>公理 ① 同进程顺序</b>：节点 B 上 <code>b1 → b2 → b3</code>，故 <b>b1 → b3</b>。" },
                { in: [[1, 0], [2, 1]], txt: "<b>并发判定 (b1 ∥ c2)</b>：<code>c2</code> 发出的 m2 在 <code>b3</code> 才被 B 收到，早于此的 <code>b1</code> 与 <code>c2</code> 并发。" }
              ],
              [
                { in: [[2, 0], [0, 1]], txt: "<b>并发判定 (c1 ∥ a2)</b>：节点 C 与节点 A 全程无任何因果链路，故 <b>c1 ∥ a2</b>。" },
                { in: [[2, 0], [1, 1]], txt: "<b>并发判定 (c1 ∥ b2)</b>：C 发出的消息 m2 在 <code>b3</code> 才抵达 B，所以 <code>c1</code> 无法影响 <code>b2</code>，二者并发！" },
                { in: [[2, 0], [2, 1], [1, 2]], txt: "<b>公理 ③ 传递性</b>：节点 C 内 <code>c1 → c2</code>，且 <code>c2 → b3</code>（消息 m2），传递得 <b>c1 → b3</b>。" },
                { in: [[2, 0], [2, 1]], txt: "<b>公理 ① 同进程顺序</b>：节点 C 先执行 <code>c1</code> 后执行 <code>c2</code>，故 <b>c1 → c2</b>。" }
              ]
            ];
            const item = map[r][c];
            return {
              highlights: [[0, item.in, [item.in[0]]]],
              html: `比较 <b>${rows[r]}</b> 与 <b>${cols[c]}</b>：<br>${item.txt}`
            };
          }
        }
      ]
    },

    {
      short: "Lamport 时钟",
      title: "Lamport 逻辑时钟：用一行加法给因果编号",
      formula: "本地事件: L<sub>i</sub> ← L<sub>i</sub> + 1； 收到 (m, t<sub>m</sub>): L<sub>i</sub> ← max(L<sub>i</sub>, t<sub>m</sub>) + 1",
      shape: "每个节点仅维护 1 个整数标量 L ∈ ℕ",
      prose: `
        <p>怎样在代码里给每个事件打上满足 Happens-Before 的整数标签？${C("lamport-1978", "Lamport 逻辑时钟")} 给出了极简的两条规则：每台机器维护一个初始为 <code>0</code> 的整数 <i>L<sub>i</sub></i>；每次发生本地事件或发消息前自增 <code>1</code>（并把新值随消息带走）；每次收到消息 <i>(m, t<sub>m</sub>)</i> 时，更新为 <code>max(L<sub>i</sub>, t<sub>m</sub>) + 1</code>。</p>
        <p>这样保证了单向蕴含性质：<b>只要 <i>a → b</i>，就必然有 <i>L(a) &lt; L(b)</i></b>！如果再附上节点编号打破平局 <i>(L(a), pid<sub>a</sub>)</i>，就能在不依赖任何物理钟的情况下构造出<b>全局一致的全序关系</b>（常用于分布式互斥锁与状态机请求定序）。</p>
      `,
      rule: `<b>🔍 思考陷阱：看到 L(x) = 1 &lt; L(y) = 2，能断定 x → y 吗？</b><br><b>绝对不能！</b>两个完全失联的节点各自独立执行 1 次和 2 次本地操作，也会算出 1 和 2。标量时钟把高维偏序压扁成了一维数字，丢失了“是否并发”的信息——这正是下一步引入<b>向量时钟</b>的原因。`,
      ruleWarn: true,
      widgets: () => [
        {
          type: "cluster",
          title: "三节点 Lamport 标量时钟逐拍演化",
          sub: "点击任意节点卡片，查看其内部计数器 L 的更新算式",
          frames: [
            {
              label: "初始静默",
              nodes: [
                { name: "Node A", icon: "🐱", role: "Worker", kv: [["L_A", "0"]], detail: "初始状态计数器 L_A = 0。" },
                { name: "Node B", icon: "🐰", role: "Worker", kv: [["L_B", "0"]], detail: "初始状态计数器 L_B = 0。" },
                { name: "Node C", icon: "🦊", role: "Worker", kv: [["L_C", "0"]], detail: "初始状态计数器 L_C = 0。" }
              ],
              msgs: [],
              explain: "初始时刻 T1：三台节点尚未发生任何事件，逻辑时钟均为 <code>0</code>。"
            },
            {
              label: "A 与 C 并发本地事件",
              nodes: [
                { name: "Node A", icon: "🐱", role: "发送方", focus: true, kv: [["L_A", "1"], ["事件", "a1:发m1"]], detail: "本地发送前自增：L_A = 0 + 1 = 1，随消息携带 t_m = 1。" },
                { name: "Node B", icon: "🐰", role: "Worker", kv: [["L_B", "0"]], detail: "尚未收到消息，保持 L_B = 0。" },
                { name: "Node C", icon: "🦊", role: "本地计算", kv: [["L_C", "5"], ["事件", "连续5次本地"]], detail: "独立完成 5 次本地写入：L_C 从 0 连续自增至 5（与 A 完全并发）。" }
              ],
              msgs: [{ text: "✉️ m1 (from A → B, t_m = 1)", type: "warn" }],
              explain: "时刻 T2：Node A 发出消息 m1（<code>L_A = 0 + 1 = 1</code>）；与此同时 Node C 独立做了 5 次本地操作（<code>L_C = 5</code>）。注意 <code>L_A(1) &lt; L_C(5)</code>，但二者并无因果关系！"
            },
            {
              label: "B 收到 m1 后转发给 C",
              nodes: [
                { name: "Node A", icon: "🐱", role: "Worker", kv: [["L_A", "1"]], detail: "无新事件，L_A = 1。" },
                { name: "Node B", icon: "🐰", role: "收发更新", state: "quorum", focus: true, kv: [["L_B", "3"], ["收→发", "2 → 3"]], detail: "收 m1 时 L_B = max(0, 1) + 1 = 2；紧接着向 C 发 m2 再自增 L_B = 2 + 1 = 3。" },
                { name: "Node C", icon: "🦊", role: "Worker", kv: [["L_C", "5"]], detail: "当前 L_C = 5，正等待 m2 到达。" }
              ],
              msgs: [{ text: "✉️ m2 (from B → C, t_m = 3)", type: "ok" }],
              explain: "时刻 T3：Node B 收到 <code>t_m=1</code> 的 m1，算出 <code>L_B = max(0, 1) + 1 = 2</code>；随即向 C 发送 m2，自增得 <code>L_B = 3</code>。"
            },
            {
              label: "C 收到 m2（max 规则发威）",
              nodes: [
                { name: "Node A", icon: "🐱", role: "Worker", kv: [["L_A", "1"]], detail: "a1 的时间戳 L(a1)=1。" },
                { name: "Node B", icon: "🐰", role: "Worker", kv: [["L_B", "3"]], detail: "发送 m2 的时间戳 L=3。" },
                { name: "Node C", icon: "🦊", role: "因果汇聚", state: "leader", focus: true, kv: [["L_C", "6"], ["算式", "max(5,3)+1"]], detail: "由于本地 L_C=5 大于消息携带的 t_m=3，取 max(5, 3) + 1 = 6，保证严格大于本地前序事件(5)与消息发送方(3)！" }
              ],
              msgs: [],
              explain: "时刻 T4：Node C 收到 <code>t_m=3</code> 的 m2，执行 <code>L_C = max(5, 3) + 1 = 6</code>。因果链 <code>a1(1) → b_recv(2) → b_send(3) → c_recv(6)</code> 严格单调递增！"
            }
          ]
        }
      ]
    },

    {
      short: "向量时钟",
      title: "向量时钟（Vector Clocks）：精准揪出并发冲突",
      formula: "V(a) &lt; V(b)  ⟺  (∀k: V(a)[k] ≤ V(b)[k]) ∧ (∃j: V(a)[j] &lt; V(b)[j])",
      shape: "N 个节点各维护长度 N 的向量 [v1, v2, ..., vN]，逐分量取 max 合并",
      prose: `
        <p>为了弥补标量时钟无法识别并发的缺陷，${C("fidge-mattern-1988", "Mattern 与 Fidge (1988)")} 独立提出了<b>向量时钟（Vector Clocks）</b>：在 <i>N</i> 节点的系统里，节点 <i>i</i> 维护数组 <i>V<sub>i</sub>[1..N]</i>，其中第 <i>k</i> 格代表「节点 <i>i</i> 目前所知晓的节点 <i>k</i> 已发生的最新事件序号」。</p>
        <p>更新规则只比标量多一步：节点 <i>i</i> 发消息或做本地操作时仅给自己的分量 <code>V_i[i] += 1</code>；收到消息携带的向量 <i>V<sub>m</sub></i> 时，先对<b>每一个分量</b>执行逐位取最大 <code>V_i[k] = max(V_i[k], V_m[k])</code>，再给自己的分量 <code>V_i[i] += 1</code>。</p>
        <p>这带来了黄金充要定理：<b><i>a → b</i> 当且仅当 <i>V(a) &lt; V(b)</i></b>！若两个向量在某一位上你大、另一位上我大（例如 <code>[2, 0, 0]</code> 与 <code>[1, 1, 0]</code>），则立刻100%判定为<b>并发冲突写入</b>（这正是 ${C("dynamo-2007", "Amazon Dynamo")} 购物车合并多版本的底层机制）。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "向量时钟逐分量合并与并发冲突检测",
          sub: "客户端基于版本 v1=[1,0,0] 分别在节点 A、节点 B 并发修改购物车，随后在节点 C 汇总",
          layout: [0, { fn: "逐位 max + 自增" }, 1],
          inputs: [
            {
              name: "分支 A 向量 V_A",
              note: "[A, B, C]",
              color: "#2563eb",
              rowLabels: ["修改1(加书)", "汇总前V_A"],
              colLabels: ["A维", "B维", "C维"],
              data: [
                [1, 0, 0],
                [2, 0, 0]
              ]
            },
            {
              name: "分支 B 向量 V_B",
              note: "[A, B, C]",
              color: "#7c3aed",
              rowLabels: ["源自v1", "修改2(加笔)"],
              colLabels: ["A维", "B维", "C维"],
              data: [
                [1, 0, 0],
                [1, 1, 0]
              ]
            }
          ],
          output: {
            name: "比较 & C 节点合并后 V_C",
            note: "点任意格看推导",
            color: "#16a34a",
            cellSize: "wide",
            rowLabels: ["并发比较(A vs B)", "C 合并解决后"],
            colLabels: ["A 维分量", "B 维分量", "C 维 / 结论"],
            data: [
              ["2 > 1 (A新)", "0 < 1 (B新)", "⚡ 严格并发!"],
              ["max(2,1)=2", "max(0,1)=1", "0+1 = 1"]
            ]
          },
          trace: (r, c) => {
            if (r === 0) {
              if (c === 0) {
                return {
                  highlights: [[0, [[1, 0]], [[1, 0]]], [1, [[1, 0]], [[1, 0]]]],
                  html: `比较第 1 维（A 维）：<code>V_A[0] = 2 &gt; V_B[0] = 1</code>，说明分支 A 包含了分支 B 不知道的节点 A 第二次写入。`
                };
              }
              if (c === 1) {
                return {
                  highlights: [[0, [[1, 1]], [[1, 1]]], [1, [[1, 1]], [[1, 1]]]],
                  html: `比较第 2 维（B 维）：<code>V_A[1] = 0 &lt; V_B[1] = 1</code>，说明分支 B 包含了分支 A 不知道的节点 B 写入。`
                };
              }
              return {
                highlights: [[0, [[1, 0], [1, 1], [1, 2]], [[1, 0], [1, 1]]], [1, [[1, 0], [1, 1], [1, 2]], [[1, 0], [1, 1]]]],
                html: `<b>充要并发判定</b>：因 <code>V_A = [2, 0, 0]</code> 与 <code>V_B = [1, 1, 0]</code> 互不支配（A 维左大、B 维右大），系统拒绝粗暴覆盖，同时保留两个兄弟版本（Siblings）交由客户端合并（书+笔全保留）！`
              };
            }
            if (c === 0) {
              return {
                highlights: [[0, [[1, 0]], [[1, 0]]], [1, [[1, 0]], [[1, 0]]]],
                html: `节点 C 合并解决冲突的第 1 维：<code>V_C[A] = max(V_A[A], V_B[A]) = max(2, 1) = 2</code>。`
              };
            }
            if (c === 1) {
              return {
                highlights: [[0, [[1, 1]], [[1, 1]]], [1, [[1, 1]], [[1, 1]]]],
                html: `节点 C 合并解决冲突的第 2 维：<code>V_C[B] = max(V_A[B], V_B[B]) = max(0, 1) = 1</code>。`
              };
            }
            return {
              highlights: [[0, [[1, 2]], [[1, 2]]], [1, [[1, 2]], [[1, 2]]]],
              html: `节点 C 写入合并后的新版本并在自身维度自增：<code>V_C[C] = max(0, 0) + 1 = 1</code>。合并后新版本 <code>V_C = [2, 1, 1]</code> 同时严格大于 <code>[2,0,0]</code> 与 <code>[1,1,0]</code>，冲突正式消解！`
            };
          }
        }
      ]
    },

    {
      short: "全局一致性快照",
      title: "Chandy-Lamport 全局快照：不按暂停键拍下全景照",
      formula: "一致割集 (Consistent Cut) C：∀e ∈ C, 若 e' → e 则必有 e' ∈ C",
      shape: "节点本地状态快照 + 通道在途消息队列 (In-flight Channel State)",
      prose: `
        <p>假设三台节点共有 <code>$1000</code> 资金在不停互相转账，如何在<b>绝不暂停线上转账业务</b>的前提下，拍下一张总金额一分不少、因果自洽的全局快照（检查点）？如果各节点随便挑一个时刻各自存盘，一旦节点 A 在「扣款 $100 并发出转账包」<b>之前</b>存盘（记 $500），节点 B 却在「收到这 $100」<b>之后</b>存盘（记 $600），快照里就会凭空多出 $100（违反因果割集：包含了“收”却漏掉了“发”）！</p>
        <p>1985 年 ${C("chandy-lamport-1985", "Chandy-Lamport 分布式快照算法")} 给出了教科书级解法：依托 FIFO 有序信道，发起节点先拍下自己本地状态，立即顺着所有出边发送特殊控制包 <b><code>Marker 🔖</code></b>；任何节点首次收到来自某入边的 Marker 时，立刻保存本地状态（该入边在途消息记为空），并向所有出边广播 Marker，同时开始<b>把其他尚未送达 Marker 的入边上后续收到的业务消息记录为「信道在途状态」</b>，直至所有入边的 Marker 全部到齐。30 年后大红大紫的 ${C("flink-abs-2015", "Apache Flink 异步屏障快照")} 正是这一算法在流计算 DAG 上的直接演进！</p>
      `,
      widgets: () => [
        {
          type: "cluster",
          title: "Chandy-Lamport 转账守恒快照四步推演（总额恒为 $1000）",
          sub: "A 初始 $500，B 初始 $500；A 已发出 $100 在途但 B 尚未收到时启动快照",
          frames: [
            {
              label: "转账包在途",
              nodes: [
                { name: "账户 A", icon: "🏦", role: "已扣款", kv: [["余额", "$400"], ["快照", "未记录"]], detail: "A 刚扣减 $100 发往 B，当前实时余额 $400。" },
                { name: "账户 B", icon: "🏦", role: "待收款", kv: [["余额", "$500"], ["快照", "未记录"]], detail: "B 尚未收到在途的 $100，当前实时余额 $500。" }
              ],
              msgs: [{ text: "💸 转账 +$100 (A → B 在途)", type: "ok" }],
              explain: "T1 时刻：A 已扣款至 <code>$400</code> 并将 <code>+$100</code> 放入 FIFO 信道发往 B（B 现为 <code>$500</code>，网络在途 <code>$100</code>，系统真实总额 <code>400 + 500 + 100 = $1000</code>）。"
            },
            {
              label: "A 发起快照并发 Marker",
              nodes: [
                { name: "账户 A", icon: "🏦", role: "已存本地快照", state: "leader", focus: true, kv: [["实时", "$400"], ["📸快照A", "$400"], ["入边B→A", "录制中…"]], detail: "A 保存本地快照 $400，紧跟在 +$100 消息屁股后面发出 Marker(A→B)，并开启对入边 B→A 的在途消息录制。" },
                { name: "账户 B", icon: "🏦", role: "正常运行", kv: [["实时", "$500"], ["快照", "未记录"]], detail: "由于 FIFO 信道保证顺序，+$100 排在 Marker 前面，必先抵达 B。" }
              ],
              msgs: [
                { text: "1️⃣ 💸 转账 +$100 (靠前)", type: "ok" },
                { text: "2️⃣ 🔖 Marker (A → B 紧随其后)", type: "warn" }
              ],
              explain: "T2 时刻：A 触发快照，记录 <code>快照A = $400</code>，并沿 FIFO 信道发出 <code>🔖 Marker</code>（排在在途的 <code>+$100</code> 之后）。"
            },
            {
              label: "B 先收 $100、同时向 A 转 $50，随后收 Marker",
              nodes: [
                { name: "账户 A", icon: "🏦", role: "录制入边中", state: "leader", kv: [["实时", "$400"], ["📸快照A", "$400"], ["入边B→A", "录制中…"]], detail: "A 还没收到 B 发回的 Marker，因此即将到来的 B→A 业务消息将被记入信道快照！" },
                { name: "账户 B", icon: "🏦", role: "收到Marker存盘", state: "quorum", focus: true, kv: [["实时", "$550"], ["📸快照B", "$550"], ["入边A→B", "空 $0"]], detail: "B 先收到 +$100 变 $600，又向 A 转出 $50 变 $550；紧接着首次收到 A 的 Marker，立即拍下快照B = $550，并向 A 回发 Marker！" }
              ],
              msgs: [
                { text: "1️⃣ 💸 转账 +$50 (B → A 拍前发出)", type: "ok" },
                { text: "2️⃣ 🔖 Marker (B → A 拍后发出)", type: "warn" }
              ],
              explain: "T3 时刻：B 先收到 <code>+$100</code>（变 $600），接着正常业务向 A 转出 <code>+$50</code>（变 $550）；紧接着 B 收到 A 的 <code>🔖 Marker</code>，立即定格 <code>快照B = $550</code>（入边 A→B 记为空），并向 A 回发 <code>🔖 Marker</code>。"
            },
            {
              label: "A 捕获在途 $50 并收齐 Marker 闭环！",
              nodes: [
                { name: "账户 A", icon: "🏦", role: "快照完成 ✓", state: "quorum", focus: true, kv: [["实时", "$450"], ["📸快照A", "$400"], ["📸信道B→A", "+$50"]], detail: "A 在收到 B 的 Marker 前收到了 +$50，将其记入信道快照 Channel(B→A) = $50；随后收到 B 的 Marker 停止录制！" },
                { name: "账户 B", icon: "🏦", role: "快照完成 ✓", state: "quorum", kv: [["实时", "$550"], ["📸快照B", "$550"], ["📸信道A→B", "$0"]], detail: "B 本地快照 $550 + 入边 $0。" }
              ],
              msgs: [],
              explain: "T4 时刻闭环核账：<code>全局快照总额 = 快照A($400) + 快照B($550) + 信道A→B($0) + 信道B→A($50) = $1000</code>！一分不差、全程零停机！"
            }
          ]
        }
      ]
    },

    {
      short: "延迟量级沙盘",
      title: "物理世界延迟与时钟漂移总账本（交互计算器）",
      formula: "跨机同步开销 = 往返次数 × RTT + 数据量 ÷ 带宽； 时钟累计偏差 = 漂移率(ppm) × 失联时长",
      shape: "交互调节 RTT、石英钟 ppm 与同步间隔，建立分布式工程直觉",
      prose: `
        <p>为什么我们不能每次读数据都跨洲锁表？为什么 ${C("spanner-2012", "Google Spanner")} 要在机房部署昂贵的 GPS 与铷原子钟来把同步间隔内的时钟不确定度 ε 压在 <code>1–7 ms</code>？用 ${C("dean-latency", "Jeff Dean 延迟基准数据")} 在下方滑块亲手算一算就会豁然开朗。</p>
      `,
      widgets: () => [
        {
          type: "calculator",
          title: "时钟漂移与跨地域 RPC 吞吐交互沙盘",
          sub: "拖动滑块实时观察物理定律对分布式系统设计的硬约束",
          sliders: [
            { key: "ppm", label: "晶振漂移率 (ppm, 百万分之一)", min: 1, max: 100, step: 1, value: 30, format: (v) => `${v} ppm` },
            { key: "syncSec", label: "对表同步间隔 (秒)", min: 10, max: 3600, step: 10, value: 600, format: (v) => `${v} s` },
            { key: "rttMs", label: "节点间网络 RTT (ms)", min: 0.5, max: 200, step: 0.5, value: 0.5, format: (v) => `${v} ms` }
          ],
          compute: ({ ppm, syncSec, rttMs }) => {
            const driftMs = (ppm * 1e-6 * syncSec * 1000);
            const twoNodeWorstMs = driftMs * 2;
            const serialOpsPerSec = Math.floor(1000 / rttMs);
            const regionHint =
              rttMs <= 1.5
                ? "同可用区机房内（万兆/RDMA 局域网）"
                : rttMs <= 35
                ? "同城 / 跨省骨干网（如北京 ↔ 上海）"
                : "跨洲海底光缆（如美西 ↔ 欧洲 / 亚洲）";
            return {
              metrics: [
                { label: "单机累计最大漂移", value: `${driftMs.toFixed(2)} ms` },
                { label: "两机反向对漂最大时差", value: `${twoNodeWorstMs.toFixed(2)} ms`, highlight: true },
                { label: "单连接串行同步上限", value: `${serialOpsPerSec.toLocaleString()} ops/s` }
              ],
              explain: `当前网络形态相当于<b>${regionHint}</b>（单次往返 <code>${rttMs} ms</code>，约为 L1 Cache <code>0.5 ns</code> 的 <b>${Math.round((rttMs * 1e6) / 0.5).toLocaleString()} 倍</b>）。在 <code>${ppm} ppm</code> 晶振漂移下，每过 <code>${syncSec} 秒</code> 不重新同步，一台偏快、一台偏慢的两台服务器本地物理钟最多可拉开 <b>${twoNodeWorstMs.toFixed(2)} ms</b> 时差——${twoNodeWorstMs > rttMs ? "<b>时差已超过单次网络消息传播耗时！</b>若用本地物理时间戳做“最后写入胜出 (LWW)”，晚发出的因果写入反而会被旧时间戳静默丢弃！" : "即便时差小于跨洲 RTT，同机房内高频并发依然无法靠普通石英钟排序。"}`
            };
          }
        }
      ]
    }
  ];

  window.MOD1_CONFIG = {
    chapters: CHAPTERS,
    nextModule: { title: "02 · 数据复制与一致性光谱", href: "../replication/index.html" }
  };
})();
