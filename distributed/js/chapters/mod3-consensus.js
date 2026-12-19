/* ==========================================================================
   模块 03 · 共识算法：从 FLP、拜占庭 3f+1 到 Raft 全状态机推演 (7 步精讲)
   ========================================================================== */

(function () {
  const C = window.cite;

  const CHAPTERS = [
    {
      short: "FLP 与容错边界",
      title: "共识的理论天花板：FLP 不可能定理与 2f+1 vs 3f+1",
      formula: "宕机容错 (CFT): N ≥ 2f + 1； 拜占庭容错 (BFT): N ≥ 3f + 1",
      shape: "任意两个法定人数集合 Q1, Q2 的交集必须包含至少 1 个诚实存活节点",
      prose: `
        <p>怎样让一群没有共享内存的机器就某个值达成不可撤销的一致决议（Consensus）？必须同时满足三条性质：<b>一致性（Agreement，所有非故障节点决定同一值）</b>、<b>有效性（Validity，决定的值必由某节点提议）</b>与<b>终止性（Termination，所有非故障节点最终必做出决定）</b>。</p>
        <p>1985 年 Fischer、Lynch、Paterson 证明了震撼计算机界的 ${C("flp-1985", "FLP 不可能定理 (JACM'85)")}：在<b>完全异步网络</b>（无法区分一个节点是彻底死机还是仅仅网络超级慢）下，哪怕全网最多只允许 <b>1 台机器宕机</b>，也不存在任何<b>确定性</b>算法能同时 100% 保证安全性与必然终止！工程界（Paxos / Raft）破局之道是：<b>绝对死守安全性（Safety 永不妥协）</b>，并用<b>随机化超时或部分同步假设</b>在现实网络中以概率 1 达成活性（Liveness）。</p>
        <p>那容忍 <i>f</i> 台故障节点最少要几台机器？在普通崩溃故障（CFT，节点只宕机不撒谎）中需要 <b><code>N = 2f + 1</code></b>；而在节点可能伪造签名、对不同人说不同假话的 ${C("pbft-1999", "拜占庭故障 (PBFT, OSDI'99)")} 中，最少需要 <b><code>N = 3f + 1</code></b>！下面用一步集合算式把它彻底算透。</p>
      `,
      widgets: () => [
        {
          type: "calculator",
          title: "为什么 CFT 要 2f+1，而 BFT 必须要 3f+1？（交集推导器）",
          sub: "滑动最大容忍故障节点数 f，实时验算最坏情况下的法定人数交集",
          sliders: [
            { key: "f", label: "最大容忍故障/作恶节点数 f", min: 1, max: 5, step: 1, value: 1 }
          ],
          compute: ({ f }) => {
            const cftN = 2 * f + 1;
            const cftQ = f + 1;
            const bftN = 3 * f + 1;
            const bftQ = 2 * f + 1;
            return {
              metrics: [
                { label: "CFT 最小总节点 N (2f+1)", value: `${cftN} 台 (多数派 ${cftQ})` },
                { label: "BFT 最小总节点 N (3f+1)", value: `${bftN} 台 (法定 ${bftQ})`, highlight: true },
                { label: "BFT 任意两法定集最少重叠", value: `${f + 1} 台 (必含≥1诚实)` }
              ],
              explain: `当最多有 <b>f = ${f}</b> 台故障节点时：<br>① <b>宕机容错 (Raft/Paxos)</b>：为了在 ${f} 台真死机时不卡死，法定人数最多只能定为 <code>Q = N − ${f}</code>；同时任意两次决议集合 Q1、Q2 必须至少重叠 1 台知情节点：<code>2Q − N ≥ 1 ⇒ 2(N − ${f}) − N ≥ 1 ⇒ <b>N ≥ ${cftN}</b></code>（例如容忍 1 台死机需 <b>3 台</b>，容忍 2 台需 <b>5 台</b>）。<br>② <b>拜占庭容错 (PBFT/HotStuff)</b>：${f} 台叛徒可能故意装死逼我们将法定人数上限锁在 <code>Q = N − ${f}</code>；更险恶的是，叛徒在 Q1 和 Q2 里会<b>两面派撒谎</b>！因此 Q1 与 Q2 的交集不能只有 ${f} 台（否则交集可能全由叛徒组成！），必须满足 <code>|Q1 ∩ Q2| ≥ 2Q − N ≥ ${f} + 1 ⇒ 2(N − ${f}) − N ≥ ${f} + 1 ⇒ <b>N ≥ ${bftN}</b></code>（例如容忍 1 个叛徒至少要 <b>4 台</b>将军）！`
            };
          }
        }
      ]
    },

    {
      short: "任期与随机选举",
      title: "Raft 任期（Term）与随机化选举超时",
      formula: "broadcastTime (0.5–20 ms)  ≪  electionTimeout (150–300 ms)  ≪  MTBF (数月)",
      shape: "5 节点状态转换：Follower 🌱 → Candidate 🗳️ → Leader 👑",
      prose: `
        <p>Multi-Paxos 以晦涩难懂、工程实现千差万别著称；2014 年斯坦福 Diego Ongaro 与 John Ousterhout 发表了专为可理解性设计的 ${C("raft-2014", "《Raft 共识算法》(USENIX ATC'14)")}，如今已成为 etcd（Kubernetes 大脑）、TiKV、CockroachDB、Consul 的统一工业标准。</p>
        <p>Raft 把时间切成单调递增的<b>任期（Term，充当全局逻辑时钟）</b>。所有节点启动时都是 <b>Follower 🌱</b>，各自在 ${C("raft-2014", "[150 ms, 300 ms]")} 区间内随机抽一个选举倒计时。只要在超时前收到现任 Leader 的心跳（空的 <code>AppendEntries</code>），倒计时就清零；一旦倒计时归零，最先超时的节点立刻将 <code>currentTerm + 1</code>，转变为 <b>Candidate 🗳️</b>，先投自己一票，再并行向全网发出 <code>RequestVote</code>。得益于随机错开的超时窗口，绝大多数情况下只有 1 台机器率先冲线拿齐多数派（5 台里的 3 票）加冕 <b>Leader 👑</b>，巧妙绕开了 FLP 活锁！</p>
      `,
      widgets: () => [
        {
          type: "cluster",
          title: "5 节点 Raft 集群任期切换与选票汇聚逐拍推演",
          sub: "观察 S1 (Term 1 Leader) 宕机后，随机超时最短的 S2 如何在 Term 2 赢得多数派 3/5 选票",
          frames: [
            {
              label: "Term 1 稳态心跳",
              nodes: [
                { name: "S1", icon: "👑", role: "Leader", state: "leader", kv: [["Term", "1"], ["心跳", "每50ms"]], detail: "Term 1 现任 Leader，周期性广播心跳压制所有 Follower 的选举计时器。" },
                { name: "S2", icon: "🌱", role: "Follower", kv: [["Term", "1"], ["超时窗", "165ms"]], detail: "本轮随机抽到较短超时 165ms。" },
                { name: "S3", icon: "🌱", role: "Follower", kv: [["Term", "1"], ["超时窗", "230ms"]], detail: "本轮随机抽到超时 230ms。" },
                { name: "S4", icon: "🌱", role: "Follower", kv: [["Term", "1"], ["超时窗", "275ms"]], detail: "本轮随机抽到超时 275ms。" },
                { name: "S5", icon: "🌱", role: "Follower", kv: [["Term", "1"], ["超时窗", "290ms"]], detail: "本轮随机抽到超时 290ms。" }
              ],
              msgs: [{ text: "💓 AppendEntries(term=1) 心跳广播 S1 → S2..S5", type: "ok" }],
              explain: "T1 时刻：S1 在 <code>Term 1</code> 正常每 50ms 发送心跳，远小于 <code>150–300ms</code> 选举超时，集群稳如泰山。"
            },
            {
              label: "S1 断电，S2(165ms) 率先超时起义",
              nodes: [
                { name: "S1", icon: "💤", role: "Crashed", state: "down", kv: [["Term", "1"], ["状态", "断电失联"]], detail: "S1 电源故障停止发包。" },
                { name: "S2", icon: "🗳️", role: "Candidate", state: "leader", focus: true, kv: [["Term", "2 (+1)"], ["得票", "1/5 (自投)"]], detail: "165ms 率先到期！将 currentTerm 升为 2，votedFor=S2，并发发送 RequestVote(term=2)。" },
                { name: "S3", icon: "🌱", role: "Follower", kv: [["Term", "1"], ["剩余", "65ms"]], detail: "倒计时还剩 65ms，尚未变为 Candidate。" },
                { name: "S4", icon: "🌱", role: "Follower", kv: [["Term", "1"], ["剩余", "110ms"]], detail: "倒计时还剩 110ms。" },
                { name: "S5", icon: "🌱", role: "Follower", kv: [["Term", "1"], ["剩余", "125ms"]], detail: "倒计时还剩 125ms。" }
              ],
              msgs: [{ text: "🗳️ RequestVote(term=2, candidate=S2) → S3, S4, S5", type: "warn" }],
              explain: "T2 时刻：S1 宕机满 <code>165ms</code>，随机超时最短的 <b>S2</b> 率先醒来：<code>Term: 1 → 2</code>，自投 1 票并向全网索票。"
            },
            {
              label: "S3、S4 授票（每个任期先到先得一票），S2 满 3 票当选！",
              nodes: [
                { name: "S1", icon: "💤", role: "Crashed", state: "down", kv: [["Term", "1"]], detail: "仍处于宕机。" },
                { name: "S2", icon: "👑", role: "新 Leader!", state: "leader", focus: true, kv: [["Term", "2"], ["得票", "3/5 (过半!)"]], detail: "收到 S3、S4 赞成票（加上自投共 3 票 ≥ ⌊5/2⌋+1），无需等慢吞吞的 S5，立即晋升 Term 2 Leader 并广播镇压心跳！" },
                { name: "S3", icon: "🌱", role: "已投 S2", state: "quorum", kv: [["Term", "2"], ["votedFor", "S2"]], detail: "见 2 > 1 升级 Term=2，本任期尚未投票且 S2 日志够新，投赞成票并重置计时器。" },
                { name: "S4", icon: "🌱", role: "已投 S2", state: "quorum", kv: [["Term", "2"], ["votedFor", "S2"]], detail: "升级 Term=2，将本任期唯一选票投给 S2。" },
                { name: "S5", icon: "🌱", role: "Follower", kv: [["Term", "2"], ["在途", "延迟中"]], detail: "哪怕 S5 的选票还在路上甚至丢包，S2 也已经凑够 3/5 多数派！" }
              ],
              msgs: [
                { text: "✅ VoteGranted(term=2) from S3, S4 → S2", type: "ok" },
                { text: "👑 S2 立即广播 Term 2 权威心跳防止 S3..S5 再超时", type: "ok" }
              ],
              explain: "T3 时刻：S3、S4 遵循「同 Term 单票先到先得 + 日志至少一样新」原则投出赞成票；S2 集齐 <b>3 / 5 多数派</b>当场登基，全程仅耗时约 <code>~170 ms</code>！"
            }
          ]
        }
      ]
    },

    {
      short: "投票日志新旧校验",
      title: "选举安全性：为什么日志落后的节点永远当不上 Leader？",
      formula: "UpToDate(C, V)  ⟺  (lastTerm<sub>C</sub> > lastTerm<sub>V</sub>) ∨ (lastTerm<sub>C</sub> == lastTerm<sub>V</sub> ∧ lastIdx<sub>C</sub> ≥ lastIdx<sub>V</sub>)",
      shape: "字典序比较二元组 (lastLogTerm, lastLogIndex)",
      prose: `
        <p>Paxos 允许任何节点赢下选举后再去向别人同步缺失的已提交日志；而 ${C("raft-2014", "Raft (Section 5.4.1)")} 做了一个极其清爽的设计决策：<b>日志永远只从 Leader 单向流向 Follower，Leader 绝不覆盖或删除自己已有的日志！</b></p>
        <p>这就要求<b>新选出的 Leader 身上必须天生已经拥有集群所有已提交（Committed）的日志</b>。怎么做到的？只靠投票时的一行字典序比较：投票者 <i>V</i> 检查候选人 <i>C</i> 带来的最后一条日志 <code>(lastLogTerm, lastLogIndex)</code>——先比最后一条日志的任期号，任期号大的更新；任期号相同时，日志更长的更新。因为已提交日志必然存在于某个多数派集合 <i>Q<sub>1</sub></i> 中，候选人想凑齐多数派选票 <i>Q<sub>2</sub></i>，<i>Q<sub>1</sub> ∩ Q<sub>2</sub></i> 里至少有 1 台见过全部已提交日志的投票者会一票否决任何落后的候选人！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "选票资格审查矩阵：候选人 C 能否拿到投票者 V 的赞成票？",
          sub: "点击右侧任意判定格，查看 Raft 字典序 (lastTerm, lastIndex) 的严格比对过程",
          layout: [0, { fn: "UpToDate?" }, 1],
          inputs: [
            {
              name: "候选人 C 末尾日志",
              note: "(lastTerm, lastIdx)",
              color: "#d97706",
              cellSize: "wide",
              rowLabels: ["候选人 C1", "候选人 C2", "候选人 C3"],
              colLabels: ["末尾状态"],
              data: [
                ["(Term 2, Idx 9)"],
                ["(Term 3, Idx 4)"],
                ["(Term 3, Idx 6)"]
              ]
            },
            {
              name: "投票者 V 末尾日志",
              note: "本机已有最新日志",
              color: "#2563eb",
              cellSize: "wide",
              rowLabels: ["对比基准"],
              colLabels: ["V1:(T2,Idx8)", "V2:(T3,Idx5)", "V3:(T4,Idx2)"],
              data: [["(T2,8)", "(T3,5)", "(T4,2)"]]
            }
          ],
          output: {
            name: "投票者 V 是否授票给 C",
            note: "先比 Term，再比 Index",
            color: "#16a34a",
            cellSize: "wide",
            rowLabels: ["C1 (T2, Idx9)", "C2 (T3, Idx4)", "C3 (T3, Idx6)"],
            colLabels: ["V1 (T2, Idx8)", "V2 (T3, Idx5)", "V3 (T4, Idx2)"],
            data: [
              [
                { v: "✅ 授票", status: "ok" },
                { v: "❌ 拒票", status: "err" },
                { v: "❌ 拒票", status: "err" }
              ],
              [
                { v: "✅ 授票", status: "ok" },
                { v: "❌ 拒票", status: "err" },
                { v: "❌ 拒票", status: "err" }
              ],
              [
                { v: "✅ 授票", status: "ok" },
                { v: "✅ 授票", status: "ok" },
                { v: "❌ 拒票", status: "err" }
              ]
            ]
          },
          trace: (r, c) => {
            const C_list = [
              { name: "C1", t: 2, i: 9 },
              { name: "C2", t: 3, i: 4 },
              { name: "C3", t: 3, i: 6 }
            ];
            const V_list = [
              { name: "V1", t: 2, i: 8 },
              { name: "V2", t: 3, i: 5 },
              { name: "V3", t: 4, i: 2 }
            ];
            const cand = C_list[r];
            const voter = V_list[c];
            let reason = "";
            if (cand.t > voter.t) {
              reason = `候选人末尾任期 <code>lastTerm(${cand.t}) &gt; 投票者(${voter.t})</code>！即便候选人日志总长度(${cand.i})比投票者(${voter.i})短（说明投票者身上长出来的那截是旧任期未提交的废日志），依然判定候选人更新 → <b>✅ 投赞成票</b>！`;
            } else if (cand.t < voter.t) {
              reason = `候选人末尾任期 <code>lastTerm(${cand.t}) &lt; 投票者(${voter.t})</code>！哪怕候选人日志拉得再长（Idx ${cand.i} vs Idx ${voter.i}），任期落后一票否决 → <b>❌ 拒绝授票</b>！`;
            } else if (cand.i >= voter.i) {
              reason = `双方末尾任期相同（均为 <code>Term ${cand.t}</code>），继续比长度：<code>lastIdx(${cand.i}) ≥ 投票者(${voter.i})</code>，候选人日志至少一样完整 → <b>✅ 投赞成票</b>！`;
            } else {
              reason = `双方末尾任期相同（均为 <code>Term ${cand.t}</code>），但候选人日志长度 <code>lastIdx(${cand.i}) &lt; 投票者(${voter.i})</code>，缺少第 ${cand.i + 1}..${voter.i} 号日志 → <b>❌ 拒绝授票</b>！`;
            }
            return {
              highlights: [[0, [[r, 0]], [[r, 0]]], [1, [[0, c]], [[0, c]]]],
              html: `<b>${cand.name} (${cand.t}, ${cand.i}) 求票于 ${voter.name} (${voter.t}, ${voter.i})</b>：<br>${reason}`
            };
          }
        }
      ]
    },

    {
      short: "日志复制与对齐",
      title: "日志复制与 prevLog 一致性归纳修复",
      formula: "Log Matching 定理：若两节点在相同 Index 处的日志具有相同 Term，则从头到该 Index 的全部日志 100% 相同",
      shape: "Leader 为每个 Follower 维护 nextIndex[] 与 matchIndex[] 指针回退对齐",
      prose: `
        <p>选出 Leader 后，客户端每一笔写命令都被追加到 Leader 日志末尾，封装为 <code>AppendEntries(term, prevLogIndex, prevLogTerm, entries[])</code> 发给全体 Follower。Follower 在追加前只做一件事：看看自己本地在 <code>prevLogIndex</code> 槽位上是不是也恰好躺着一条任期等于 <code>prevLogTerm</code> 的日志？如果不是，直接返回 <code>false</code>！</p>
        <p>Leader 收到 <code>false</code> 后，将该 Follower 对应的发送游标 <code>nextIndex[f]</code> 递减（工程中按冲突任期整段回跳加速），直到找到双方最后一条吻合的公共祖先日志，随后一把<b>截断 Follower 后面所有分叉冲突的未提交脏日志</b>并补齐 Leader 的权威日志。由数学归纳法，${C("raft-2014", "Log Matching 不变量")} 在全集群时刻成立。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "分叉 Follower 日志回退探测与截断修复矩阵",
          sub: "Index 1..5 槽位上括号内数字表示该日志写入时的 Term",
          layout: [0],
          inputs: [
            {
              name: "修复前集群日志槽位 (Term, Cmd)",
              note: "Leader 在 Term 4 执政",
              color: "#2563eb",
              cellSize: "wide",
              rowLabels: ["👑 Leader", "🌱 Follower A", "🌱 Follower B"],
              colLabels: ["Idx 1", "Idx 2", "Idx 3", "Idx 4", "Idx 5"],
              data: [
                ["T1: x=1", "T2: y=2", "T2: x=3", "T4: z=9", "T4: y=8"],
                ["T1: x=1", "T2: y=2", "— (缺失)", "—", "—"],
                ["T1: x=1", "T2: y=2", "T3: k=0(脏)", "T3: m=1(脏)", "—"]
              ]
            }
          ],
          output: {
            name: "nextIndex 对齐探测与修复动作",
            note: "点任意格看 RPC 交互细节",
            color: "#0d9488",
            cellSize: "xwide",
            rowLabels: ["对 Follower A", "对 Follower B"],
            colLabels: ["首轮探测 (prev=4)", "回退锁定分叉点", "最终截断覆盖结果"],
            data: [
              ["❌ 缺 Idx 4，回退", "✅ prev=(Idx2,T2) 吻合!", "补齐 Idx 3, 4, 5"],
              ["❌ Idx4 为 T3≠T4", "✅ 回退至 (Idx2,T2) 吻合!", "砍掉脏 T3，覆写 Idx3..5"]
            ]
          },
          trace: (r, c) => {
            if (r === 0) {
              const s = [
                { hi: [[0, 3], [1, 3]], t: "Leader 初始乐观假设 <code>nextIndex[A] = 5</code>，携带 <code>prevLog=(Idx 4, Term 4)</code> 发送 Idx 5；Follower A 本地只有 2 条日志，在 Idx 4 处为空，返回 <code>false</code>。" },
                { hi: [[0, 1], [1, 1]], t: "Leader 将游标回退至 <code>nextIndex[A] = 3</code>（即检查 <code>prevLog=(Idx 2, Term 2)</code>）；Follower A 核对本地 Idx 2 确为 <code>Term 2</code>，一致性检查通过！" },
                { hi: [[0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4]], t: "Follower A 从 Idx 3 开始一口气追加 <code>[T2:x=3, T4:z=9, T4:y=8]</code>，并回报 <code>matchIndex[A] = 5</code>，完全追平 Leader！" }
              ][c];
              return { highlights: [[0, s.hi, [s.hi[0]]]], html: s.t };
            }
            const s = [
              { hi: [[0, 3], [2, 3]], t: "Follower B 曾是旧任期 Term 3 的孤岛旧主，在 Idx 3、4 写了未提交日志。Leader 探测 <code>prevLog=(Idx 4, Term 4)</code>，B 发现本地 Idx 4 是 <code>Term 3 ≠ Term 4</code>，严词拒绝！" },
              { hi: [[0, 1], [2, 1], [2, 2]], t: "继续回退探测 Idx 3（Leader 是 T2，B 是 T3，仍冲突）；再退一步至 <code>prevLog=(Idx 2, Term 2)</code> —— 终于对上公共历史前缀！" },
              { hi: [[0, 2], [0, 3], [0, 4], [2, 2], [2, 3], [2, 4]], t: "Follower B <b>直接原地删除</b>本地 Idx 3、4 上与新主冲突的 <code>T3</code> 脏日志，换上 Leader 的 <code>[T2:x=3, T4:z=9, T4:y=8]</code>，全集群字节级一致！" }
            ][c];
            return { highlights: [[0, s.hi, [s.hi[0]]]], html: s.t };
          }
        }
      ]
    },

    {
      short: "Figure 8 提交陷阱",
      title: "Raft 最微妙的生死线：为什么绝不能直接提交旧任期日志？",
      formula: "Commit 合法条件：matchIndex ≥ N 的节点过半  ∧  <b>log[N].term == currentTerm</b>",
      shape: "复现 Ongaro & Ousterhout ATC'14 论文著名的 Figure 8 覆写反例",
      prose: `
        <p>每一个自己动手写 MIT 6.5840 Lab 2B 的同学都会在这里踩坑：假设一条旧任期（比如 <code>Term 2</code>）遗留下来的日志已经被现任 <code>Term 4</code> 的新 Leader 顺手复制到了 <b>3 / 5 多数派节点</b>上，Leader 能现在就把它标为已提交（<code>commitIndex</code> 前推）并应用到状态机吗？</p>
        <p>${C("raft-2014", "Raft 论文 Section 5.4.2 (Figure 8)")} 给出了振聋发聩的答案：<b>绝对不行！否则已提交的数据会被后续选出的 Leader 合法覆盖抹除！</b>为什么？请点击下方 4 拍推演：若 S1 在 Term 4 还没来得及写入任何一条属于 Term 4 自己的日志就宕机了，另一台只拥有 <code>Term 3</code> 日志的 S5，凭着 <code>lastTerm(3) &gt; lastTerm(2)</code> 竟然能<b>合法赢下 S2、S3、S4 的选票当选 Term 5 Leader</b>，然后用 Term 3 的日志把刚才那 3 台机器上的 Term 2 日志全部推平！因此 Raft 铁律规定：<b>Leader 只能通过统计副本数提交「当前任期（currentTerm）」的日志</b>（一旦当前任期新日志提交，根据 Log Matching 前面所有旧任期日志也就自动安全地间接提交了；工程上新主上任常立刻写一条空的 <code>no-op</code> 日志加速闭环）。</p>
      `,
      rule: `<b>🚨 Figure 8 黄金铁律（写代码必查）：</b><br><code>if count(matchIndex ≥ N) &gt; Peers/2 <span style="color:#b45309">&& log[N].term == currentTerm</span> { commitIndex = N }</code> —— 漏掉后半句，你的 Raft 就不是共识算法！`,
      ruleWarn: true,
      widgets: () => [
        {
          type: "cluster",
          title: "论文 Figure 8 灾难现场逐拍复现（5 节点 S1..S5）",
          sub: "见证一条已复制到 3/5 多数派的旧任期日志 (Idx2:Term2) 是如何被合法覆写的",
          frames: [
            {
              label: "(a) S1 在 Term 2 写 Idx2 后断连",
              nodes: [
                { name: "S1", icon: "👑", role: "T2 Leader", state: "leader", kv: [["日志", "[T1, T2]"]], detail: "S1 在 Term 2 将 Idx2(T2) 复制给 S2 后突然网络闪断。" },
                { name: "S2", icon: "🌱", role: "Follower", kv: [["日志", "[T1, T2]"]], detail: "已收到 Idx2(T2)。" },
                { name: "S3", icon: "🌱", role: "Follower", kv: [["日志", "[T1]"]], detail: "仅有 Idx1(T1)。" },
                { name: "S4", icon: "🌱", role: "Follower", kv: [["日志", "[T1]"]], detail: "仅有 Idx1(T1)。" },
                { name: "S5", icon: "🌱", role: "Follower", kv: [["日志", "[T1]"]], detail: "仅有 Idx1(T1)。" }
              ],
              msgs: [],
              explain: "阶段 (a)：S1 作为 <code>Term 2</code> Leader 把日志 <code>Idx2(T2)</code> 复制给了 S2（共 2 台），随即失联。"
            },
            {
              label: "(b) S5 在 Term 3 当选并独自写 Idx2(T3) 后宕机",
              nodes: [
                { name: "S1", icon: "💤", role: "隔离中", state: "down", kv: [["日志", "[T1, T2]"]], detail: "网络隔离中。" },
                { name: "S2", icon: "🌱", role: "Follower", kv: [["日志", "[T1, T2]"]], detail: "没给 S5 投票，仍保有 [T1, T2]。" },
                { name: "S3", icon: "🌱", role: "已投 S5", kv: [["日志", "[T1]"], ["Term", "3"]], detail: "S3 本地只有 [T1]，S5 也是 [T1]，一样新，故投票助 S5 当选 Term 3 Leader。" },
                { name: "S4", icon: "🌱", role: "已投 S5", kv: [["日志", "[T1]"], ["Term", "3"]], detail: "投票助 S5 当选 Term 3 Leader。" },
                { name: "S5", icon: "👑", role: "T3 Leader后挂", state: "down", focus: true, kv: [["日志", "[T1, T3]"]], detail: "靠 S3+S4+S5 三票当选 Term 3 Leader，在本地 Idx2 写入新请求 (Term 3) 后尚未发出去就断电了！" }
              ],
              msgs: [],
              explain: "阶段 (b)：S5 靠 S3、S4、S5 三票当选 <code>Term 3</code> Leader，在自己本地 <code>Idx2</code> 写入一条 <code>Term 3</code> 日志后立刻闪断。"
            },
            {
              label: "(c) S1 在 Term 4 重掌政权，把旧日志 Idx2(T2) 铺满 3 台多数派！",
              nodes: [
                { name: "S1", icon: "👑", role: "T4 Leader", state: "leader", focus: true, kv: [["Term", "4"], ["日志", "[T1, T2]"]], detail: "S1 末尾是 T2 > S3/S4 的 T1，靠 S1+S2+S3 当选 Term 4 Leader，并把旧日志 Idx2(T2) 继续同步给 S3！" },
                { name: "S2", icon: "🌱", role: "已存 T2", state: "quorum", kv: [["Term", "4"], ["日志", "[T1, T2]"]], detail: "拥有 Idx2(T2) —— 第 2 份副本。" },
                { name: "S3", icon: "🌱", role: "刚收 T2", state: "quorum", kv: [["Term", "4"], ["日志", "[T1, T2]"]], detail: "拥有 Idx2(T2) —— 第 3 份副本（已满 3/5 多数派！但此时绝不可提交！）。" },
                { name: "S4", icon: "🌱", role: "Follower", kv: [["Term", "4"], ["日志", "[T1]"]], detail: "尚未同步到 Idx2。" },
                { name: "S5", icon: "💤", role: "刚恢复待选", kv: [["日志", "[T1, T3]"]], detail: "S5 醒来，注意它末尾日志任期是 T3 > T2！" }
              ],
              msgs: [{ text: "⚠️ Idx2(Term 2) 已存在于 S1, S2, S3 (3/5 多数派)！假如此刻错误提交…", type: "warn" }],
              explain: "阶段 (c) <b>生死抉择点</b>：S1 在 <code>Term 4</code> 当选，把旧日志 <code>Idx2(Term 2)</code> 复制到了 S1、S2、S3（<b>整整 3/5 多数派</b>）！假如此刻 S1 错误地把它标记为 Committed 并接着宕机，请点下一拍看惨剧！"
            },
            {
              label: "(d) S1 宕机，S5 凭 T3 > T2 合法当选 Term 5 并推平 S2、S3！",
              nodes: [
                { name: "S1", icon: "💤", role: "Crashed", state: "down", kv: [["日志", "[T1, T2]"]], detail: "S1 再次宕机。" },
                { name: "S2", icon: "🌱", role: "被合法覆写!", kv: [["Term", "5"], ["日志", "[T1, T3]"]], detail: "因 S5 末尾日志 Term 3 > S2 本地末尾 Term 2，按选举规则 S2 必须给 S5 投赞成票，随后本地 T2 被 S5 的 T3 覆盖！" },
                { name: "S3", icon: "🌱", role: "被合法覆写!", kv: [["Term", "5"], ["日志", "[T1, T3]"]], detail: "同理 Term 3 > Term 2，S3 也乖乖投票并被覆写为 [T1, T3]！" },
                { name: "S4", icon: "🌱", role: "被同步 T3", kv: [["Term", "5"], ["日志", "[T1, T3]"]], detail: "投票并同步 [T1, T3]。" },
                { name: "S5", icon: "👑", role: "T5 Leader!", state: "leader", focus: true, kv: [["Term", "5"], ["日志", "[T1, T3]"]], detail: "S5 末尾 (T3, Idx2) 严格新于 S2/S3/S4 的 (T2, Idx2)，全票当选 Term 5 Leader 并把所有人的 Idx2 刷成 T3！" }
              ],
              msgs: [{ text: "💥 若阶段(c)提前提交了 T2，此刻已提交数据就被 T3 彻底抹掉了！", type: "drop" }],
              explain: "阶段 (d) 真相大白：S5 末尾任期 <code>Term 3 &gt; Term 2</code>，完全合法地拿到 S2、S3、S4 选票当选 <code>Term 5 Leader</code> 并用 <code>T3</code> 覆盖了全网的 <code>Idx2</code>！反之，倘若阶段 (c) 中 S1 先追加并复制了一条 <code>Idx3(Term 4)</code> 到 S1..S3，那么 S5 的 <code>T3 &lt; T4</code> 就永远拿不到 S2、S3 的选票，<code>Idx2(T2)</code> 才真正固若金汤！"
            }
          ]
        }
      ]
    },

    {
      short: "网络分区与愈合",
      title: "网络分区隔离与自动愈合：两个 Leader 同时在场也不乱",
      formula: "少数派旧 Leader (2/5) 永远凑不齐 Quorum (3)  ⟹  commitIndex 冻结； 愈合见高 Term 立即退位回滚",
      shape: "5 节点裂成 [S1, S2] (2节点少数派) 与 [S3, S4, S5] (3节点多数派)",
      prose: `
        <p>如果机房核心交换机故障把 5 台 Raft 节点劈成两半：原 Leader S1 与 S2 被关在 2 节点小黑屋，S3、S4、S5 组成 3 节点另一半。此时系统里真的会<b>同时出现两台自认为是 Leader 的机器</b>（S1 认为自己是 Term 1 Leader，S3 被选为 Term 2 Leader）！</p>
        <p>但 Raft 依然稳若磐石：客户端发给旧主 S1 的任何写请求只能复制到 S1、S2（2 票 &lt; 3），永远无法 Commit 返回成功；而多数派一侧的新主 S3 凑齐 3 票正常提交对外服务。当光缆修好、两边重连的第一个毫秒，S1 收到 S3 发来的 <code>Term 2 &gt; Term 1</code> 心跳，当场无条件退位变回 Follower，并用 S3 的日志截断回滚自己在断网期间攒下的未提交废日志。</p>
      `,
      widgets: () => [
        {
          type: "cluster",
          title: "2 vs 3 网络分区对抗与零损愈合推演",
          sub: "点击少数派旧主 S1 或多数派新主 S3 查看各自客户端感知状态",
          frames: [
            {
              label: "交换机故障：网络劈为 [S1,S2] | [S3,S4,S5]",
              nodes: [
                { name: "S1 (少数派侧)", icon: "👑", role: "旧 Leader(T1)", state: "down", focus: true, kv: [["Term", "1"], ["未提交", "x=99(2/5)"]], detail: "客户端向 S1 写 x=99，S1 只能同步给 S2（2/5 < 3），无法 Commit，客户端一直等待直至超时，绝不会收到伪成功确认！" },
                { name: "S2 (少数派侧)", icon: "🌱", role: "Follower(T1)", state: "down", kv: [["Term", "1"], ["未提交", "x=99"]], detail: "跟随 S1 存了未提交日志 x=99。" },
                { name: "S3 (多数派侧)", icon: "👑", role: "新 Leader(T2)", state: "leader", kv: [["Term", "2"], ["已提交", "x=42(3/5)"]], detail: "超时重选晋升 Term 2 Leader，写入 x=42 获 S3+S4+S5 三台落盘确认，正常向客户端返回成功！" },
                { name: "S4 (多数派侧)", icon: "🌱", role: "Follower(T2)", state: "quorum", kv: [["Term", "2"], ["已提交", "x=42"]], detail: "已提交 x=42。" },
                { name: "S5 (多数派侧)", icon: "🌱", role: "Follower(T2)", state: "quorum", kv: [["Term", "2"], ["已提交", "x=42"]], detail: "已提交 x=42。" }
              ],
              msgs: [
                { text: "🧱 防火墙/光缆中断：[S1, S2] ✕ [S3, S4, S5]", type: "drop" },
                { text: "✅ 多数派侧 Commit(x=42) 正常服务", type: "ok" }
              ],
              explain: "分区期间：少数派旧主 S1 虽头顶王冠但<b>丧失提交权</b>（<code>x=99</code> 卡在未提交态）；多数派新主 S3 在 <code>Term 2</code> 正常提交 <code>x=42</code>。"
            },
            {
              label: "网络愈合：高任期降维打击，全网瞬间统一为 x=42",
              nodes: [
                { name: "S1", icon: "🌱", role: "自动退位(T2)", state: "quorum", focus: true, kv: [["Term", "2"], ["已对齐", "x=42"]], detail: "见到 S3 的 Term 2 > 1，立即摘掉王冠变回 Follower，丢弃未提交的 x=99，换上权威已提交的 x=42！" },
                { name: "S2", icon: "🌱", role: "已对齐(T2)", state: "quorum", kv: [["Term", "2"], ["已对齐", "x=42"]], detail: "截断 x=99，同步为 x=42。" },
                { name: "S3", icon: "👑", role: "唯一 Leader", state: "leader", kv: [["Term", "2"], ["已提交", "x=42(5/5)"]], detail: "统领全部 5 台节点，无任何已提交数据丢失或分叉。" },
                { name: "S4", icon: "🌱", role: "Follower(T2)", state: "quorum", kv: [["Term", "2"], ["已提交", "x=42"]], detail: "保持 x=42。" },
                { name: "S5", icon: "🌱", role: "Follower(T2)", state: "quorum", kv: [["Term", "2"], ["已提交", "x=42"]], detail: "保持 x=42。" }
              ],
              msgs: [{ text: "🌈 AppendEntries(term=2, x=42) S3 → S1, S2 完成自愈对齐", type: "ok" }],
              explain: "分区愈合：<code>Term 2 &gt; Term 1</code> 一招制敌，S1 退位并洗掉未提交脏日志，全集群 5 台副本无缝收敛至 <code>x=42</code>。"
            }
          ]
        }
      ]
    },

    {
      short: "快照压缩与成员变更",
      title: "日志压缩（InstallSnapshot）与在线安全增删节点",
      formula: "联合共识 C<sub>old,new</sub> 法定人数 = Majority(C<sub>old</sub>) ∧ Majority(C<sub>new</sub>)  (或每次仅增删 1 节点)",
      shape: "将百万条历史操作日志折叠为 (lastIncludedIndex, lastIncludedTerm, KV快照) + 尾部增量日志",
      prose: `
        <p>在真实生产系统（如 etcd / TiKV）里，Raft 日志不能无限膨胀撑爆磁盘并拖慢重启回放。每当日志积累超过阈值（如几万条），各节点独立把 <code>commitIndex</code> 之前的内存状态机序列化为一份<b>快照（Snapshot）</b>，记录锚点 <code>(lastIncludedIndex, lastIncludedTerm)</code> 后直接斩断丢弃前面所有历史日志；当新加入或落后太久的 Follower 索要已被删掉的旧日志时，Leader 直接走 <code>InstallSnapshot RPC</code> 发送快照块一步到位。</p>
        <p>另一个工程险滩是<b>在线扩容（比如从 3 节点扩到 5 节点）</b>：如果直接下发新配置，由于各节点收到配置的时间有先后，可能在同一时刻分裂出「按旧 3 节点算的 2 票多数派」与「按新 5 节点算的 3 票多数派」且二者<b>毫无交集</b>，选出双主脑裂！${C("raft-2014", "Raft Section 6")} 给出两种严密解法：① <b>联合共识（Joint Consensus）</b>先过渡到同时要求新旧两个配置都过半的中间态 <i>C<sub>old,new</sub></i>；② <b>单节点增删（Single-Server Change）</b>：每次只允许加 1 台或减 1 台机器——数学可证新旧任意两个多数派必然至少重叠 1 台机器！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "为什么直接从 3 节点跳到 5 节点会脑裂，而每次 +1 节点绝对安全？",
          sub: "点击右侧对比格查看新旧多数派集合是否必然相交",
          layout: [0],
          inputs: [
            {
              name: "配置变更方案",
              note: "旧集群 {S1,S2,S3}",
              color: "#7c3aed",
              cellSize: "wide",
              rowLabels: ["危险：直接 3→5", "安全：单步 3→4", "安全：联合共识"],
              colLabels: ["旧配置法定集", "新配置法定集"],
              data: [
                ["2 / 3 (如 S1,S2)", "3 / 5 (如 S3,S4,S5)"],
                ["2 / 3 (如 S1,S2)", "3 / 4 (任意3台)"],
                ["2 / 3", "(2/3) ∧ (3/5)"]
              ]
            }
          ],
          output: {
            name: "并发选主安全性验算",
            note: "交集决定生死",
            color: "#16a34a",
            cellSize: "xwide",
            rowLabels: ["直接跳变 3→5", "单节点步进 3→4", "Joint C_old,new"],
            colLabels: ["最坏情况交集", "脑裂风险结论"],
            data: [
              [
                { v: "{S1,S2}∩{S3,S4,S5} = ∅", status: "err" },
                { v: "💥 双 Leader 脑裂!", status: "err" }
              ],
              [
                { v: "|Q_old ∩ Q_new| ≥ 1", status: "ok" },
                { v: "✅ 绝对互斥安全", status: "ok" }
              ],
              [
                { v: "同时征得新旧多数派", status: "ok" },
                { v: "✅ 任意步长安全", status: "ok" }
              ]
            ]
          },
          trace: (r, c) => {
            const rows = [
              "<b>危险反例（一次性从 3 台扩到 5 台）</b>：尚未收到新配置的 S1、S2 按旧 3 节点规则凑够 <code>{S1, S2} (2/3)</code> 选出 S1 为主；同一瞬间已收到新配置的 S3、S4、S5 按新 5 节点规则凑够 <code>{S3, S4, S5} (3/5)</code> 选出 S3 为主——两个集合<b>零交集</b>，同一任期诞生两个合法 Leader！",
              "<b>单节点变更（3 台 → 4 台 → 5 台分两步走）</b>：旧 3 节点多数派需 2 台（如 <code>{S1, S2}</code>），新 4 节点多数派需 3 台（从 <code>{S1,S2,S3,S4}</code> 任取 3 台必至少撞上 S1 或 S2 之一！），一票不能两投，物理上绝无可能同时选出双主！",
              "<b>联合共识（Joint Consensus）</b>：先写入过渡日志 <i>C<sub>old,new</sub></i>，规定任何选主与日志提交必须<b>同时在旧集群拿 ≥2/3 票 且 在新集群拿 ≥3/5 票</b>，待 <i>C<sub>old,new</sub></i> 提交后再切入纯 <i>C<sub>new</sub></i>，完美消除重叠真空期。"
            ];
            return {
              highlights: [[0, [[r, 0], [r, 1]], [[r, c]]]],
              html: rows[r]
            };
          }
        }
      ]
    }
  ];

  window.MOD3_CONFIG = {
    chapters: CHAPTERS,
    nextModule: { title: "04 · 分布式事务、分片与 NewSQL", href: "../transactions/index.html" }
  };
})();
