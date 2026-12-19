/* ==========================================================================
   模块 02 · 数据复制、脑裂防护、Quorum 与一致性光谱 (6 步完整交互推演)
   ========================================================================== */

(function () {
  const C = window.cite;

  const CHAPTERS = [
    {
      short: "主从同步与半同步",
      title: "主从复制：全同步、全异步与工业界半同步权衡",
      formula: "全同步延迟 = max(RTT<sub>1</sub>..RTT<sub>N−1</sub>)； 半同步 (Semi-sync) = min<sub>k</sub>(至少 1 个从库落盘 ACK)",
      shape: "1 Leader + 2 Followers 写入确认流水线",
      prose: `
        <p>为什么数据要存多份副本（Replication）？① 让数据离用户地理更近以降低读延迟；② 单机硬盘损坏或机房断电时服务不中断；③ 水平扩展读吞吐。${C("ddia-kleppmann", "Kleppmann 在《DDIA》第 5 章")} 指出，最直观的架构是<b>单主复制（Leader-Based Replication）</b>：所有写请求只发给主节点（Leader），主节点将变更写入本地日志后，把数据流发往各从节点（Followers）。</p>
        <p>但何时给客户端返回「写入成功」？若<b>全同步</b>等待所有从库确认，哪怕<b>只有 1 台从库断网或卡顿</b>，整个集群写服务就被 100% 阻塞；若<b>全异步</b>主库落盘即返回，一旦主库紧接着磁盘损毁且尚未发给从库，客户端收到“已成交”的订单就会永久蒸发！因此 MySQL Group Replication / Kafka (<code>acks=all</code> + <code>min.insync.replicas</code>) 普遍采用<b>半同步复制</b>：始终保持至少 1 个同步从库与主库实时对齐，其余从库异步追赶。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "三种复制模式的延迟与持久性对账表",
          sub: "假设 Leader 本地写盘 1ms，从库 F1 同机房 RTT=1ms，从库 F2 跨城抖动 RTT=85ms（偶发超时）",
          layout: [0],
          inputs: [
            {
              name: "节点耗时输入",
              note: "单次写请求 (ms)",
              color: "#2563eb",
              rowLabels: ["正常态", "F2 断网态"],
              colLabels: ["Leader写盘", "F1往返+落盘", "F2往返+落盘"],
              data: [
                ["1 ms", "+2 ms", "+85 ms"],
                ["1 ms", "+2 ms", "∞ (超时)"]
              ]
            }
          ],
          output: {
            name: "客户端感知写延迟 & 主库暴毙丢数风险",
            note: "点击任意格溯源",
            color: "#0d9488",
            cellSize: "xwide",
            rowLabels: ["全异步 (Async)", "半同步 (Semi-sync)", "全同步 (All-Sync)"],
            colLabels: ["正常态写耗时", "F2 断网时表现", "Leader 损毁 RPO"],
            data: [
              ["1 ms ⚡", "1 ms (不受影响)", "❌ 可能丢最新写"],
              ["3 ms ✨", "3 ms (F1兜底可用)", "✅ 零丢数据 (RPO=0)"],
              ["86 ms 🐢", "🚫 全局阻塞/报错", "✅ 零丢数据 (RPO=0)"]
            ]
          },
          trace: (r, c) => {
            const modes = ["全异步复制", "半同步复制 (1 同步从库 + 1 异步从库)", "全同步复制"];
            const details = [
              [
                { hi: [[0, 0]], t: "Leader 本地 WAL 写盘 <code>1 ms</code> 后立即向客户端返回 ACK，后台慢慢发给 F1、F2。" },
                { hi: [[1, 0]], t: "F2 断网完全不影响主库响应，写耗时依然是 <code>1 ms</code>。" },
                { hi: [[0, 0], [0, 1]], t: "<b>致命软肋</b>：若在 1ms～3ms 窗口内主库主板烧毁，F1 与 F2 都还没收到刚才那笔已向用户承诺成功的写入，数据永久丢失（<code>RPO &gt; 0</code>）！" }
              ],
              [
                { hi: [[0, 0], [0, 1]], t: "Leader 写盘 <code>1 ms</code> + 并行发往 F1/F2，只要最快的 1 台从库（F1 耗时 <code>2 ms</code>）确认即返回：<code>1 + min(2, 85) = 3 ms</code>！" },
                { hi: [[1, 0], [1, 1]], t: "即使 F2 断网，F1 仍在同步队列（ISR）内正常确认，耗时保持 <code>3 ms</code>；若 F1 挂了，系统自动把 F2 提升为同步从库。" },
                { hi: [[0, 0], [0, 1]], t: "任一时刻数据至少同时存在于 Leader 与 1 台同步 Follower 磁盘上，单机损毁 <b>零数据丢失（RPO = 0）</b>！" }
              ],
              [
                { hi: [[0, 0], [0, 1], [0, 2]], t: "木桶效应：必须等最慢的 F2 返回，总延迟 = <code>1 + max(2, 85) = 86 ms</code>，长尾节点直接拖慢全站。" },
                { hi: [[1, 2]], t: "一旦任一从库 F2 宕机或网络抖动，<code>max(..., ∞)</code> 导致所有写事务卡死或被迫失败，可用性反而比单机还脆弱！" },
                { hi: [[0, 0], [0, 1], [0, 2]], t: "所有存活节点均有完整副本，<code>RPO = 0</code>，但因牺牲可用性过大，生产环境几乎从不采用 N 节点 100% 全同步。" }
              ]
            ];
            const item = details[r][c];
            return {
              highlights: [[0, item.hi, item.hi]],
              html: `<b>${modes[r]}</b> · ${item.t}`
            };
          }
        }
      ]
    },

    {
      short: "脑裂与防护令牌",
      title: "脑裂（Split-Brain）与 Fencing Token 单调防护令牌",
      formula: "存储层准入谓词：AcceptWrite(token)  ⟺  token ≥ maxSeenToken",
      shape: "锁服务颁发单调递增序号 token = 33, 34, ... 在资源侧彻底屏蔽假死旧主",
      prose: `
        <p>当主节点因长达 15 秒的 JVM 垃圾回收暂停（GC Stop-The-World）或短暂网络拥塞失联时，集群会自动选出新主节点对外服务。可怕的事情发生在第 16 秒：旧主从 GC 暂停中醒来，它<b>还以为自己是合法的 Leader</b>（本地计时器甚至没感知到流逝），继续拿着手里准备好的旧数据直接覆写共享存储——这就是分布式存储头号噩梦<b>脑裂（Split-Brain）</b>！</p>
        <p>${C("ddia-kleppmann", "Kleppmann《DDIA》第 8 章 (p.304)")} 给出了根治方案 <b>Fencing Token（防护令牌）</b>：锁/选主服务每次授予主节点租约时，必须附带一个严格单调递增的整数（如旧主拿 <code>Token #33</code>，新主拿 <code>Token #34</code>）；后端存储服务器记住自己见过的最大令牌号 <code>maxSeen = 34</code>，此后任何携带 <code>token &lt; 34</code> 的“僵尸主节点”写请求，在存储入口被当场退回！</p>
      `,
      widgets: () => [
        {
          type: "cluster",
          title: "GC 假死旧主苏醒后的 Fencing Token 拦截推演",
          sub: "观察存储节点如何靠一行比大小挡住僵尸写入",
          frames: [
            {
              label: "Leader 1 获锁但突发 GC STW",
              nodes: [
                { name: "旧主 Node 1", icon: "😵", role: "GC 假死中", state: "down", focus: true, kv: [["持牌", "Token #33"], ["待写", "val='旧A'"]], detail: "拿到租约 Token #33 准备写盘前，突然进入长达 20s 的 Full GC 冻结，线程停在网卡发包前一行！" },
                { name: "新主 Node 2", icon: "🌱", role: "待命备机", kv: [["持牌", "无"]], detail: "正在监听 Node 1 心跳超时。" },
                { name: "共享存储 / 磁盘", icon: "🗄️", role: "Storage", kv: [["maxToken", "32"], ["当前值", "'初始'"]], detail: "存储层记录的最高令牌号尚为 32。" }
              ],
              msgs: [{ text: "⏱️ Node 1 租约超时倒计时归零…", type: "warn" }],
              explain: "T1 时刻：旧主 Node 1 领到 <code>Token #33</code> 后刚要发写请求，进程突然发生 Full GC 彻底冻结，租约随之过期。"
            },
            {
              label: "Node 2 接任新主拿到 Token #34 并写入成功",
              nodes: [
                { name: "旧主 Node 1", icon: "😵", role: "仍在冻结", state: "down", kv: [["持牌", "Token #33"], ["待写", "val='旧A'"]], detail: "依然卡在 GC 暂停中，浑然不知自己已被罢免。" },
                { name: "新主 Node 2", icon: "👑", role: "新 Leader", state: "leader", focus: true, kv: [["持牌", "Token #34"], ["写入", "val='新B'"]], detail: "选主服务将全局序号 +1 发出 Token #34，Node 2 携带 #34 成功写入存储。" },
                { name: "共享存储 / 磁盘", icon: "🗄️", role: "已更新水位", state: "quorum", kv: [["maxToken", "34"], ["当前值", "'新B'"]], detail: "检查 34 ≥ 32 通过！落盘 '新B' 并永久抬高水位 maxToken = 34。" }
              ],
              msgs: [{ text: "✅ Write(val='新B', token=34) → 存储验收落盘", type: "ok" }],
              explain: "T2 时刻：备机 Node 2 晋升为新主，领到更高令牌 <code>Token #34</code> 并写入 <code>'新B'</code>；存储侧将准入水位提升至 <code>maxToken = 34</code>。"
            },
            {
              label: "僵尸旧主苏醒发包 → 被存储侧精准拦截！",
              nodes: [
                { name: "旧主 Node 1", icon: "🧟", role: "苏醒被拒!", focus: true, kv: [["持牌", "Token #33"], ["状态", "退位归零"]], detail: "GC 结束发出迟到的 Write(token=33)，收到存储返回 StaleTokenError(33 < 34)，立刻意识到失权并主动退位！" },
                { name: "新主 Node 2", icon: "👑", role: "合法 Leader", state: "leader", kv: [["持牌", "Token #34"]], detail: "业务毫发无损。" },
                { name: "共享存储 / 磁盘", icon: "🛡️", role: "成功拦截!", state: "quorum", kv: [["maxToken", "34"], ["当前值", "'新B' (完好)"]], detail: "校验 33 < maxToken(34)，直接拒绝僵尸覆写，彻底杜绝数据损坏！" }
              ],
              msgs: [{ text: "🛑 Write(val='旧A', token=33) 因 33 < 34 被当场驳回!", type: "drop" }],
              explain: "T3 时刻：旧主 Node 1 苏醒并发出滞留的 <code>Write(token=33)</code>。存储层执行一行 <code>33 &lt; 34</code> 判断直接拒之门外——<b>脑裂脏写被 100% 物理终结</b>！（ZooKeeper 的 <code>zxid</code> 与 Raft 的 <code>term</code> 本质上都扮演了 Fencing Token）。"
            }
          ]
        }
      ]
    },

    {
      short: "Quorum 鸽巢交集",
      title: "无主复制与 Quorum 抽屉原理：W + R > N",
      formula: "写入确认副本数 W + 读取查询副本数 R > 总副本数 N  ⟹  |S<sub>W</sub> ∩ S<sub>R</sub>| ≥ W + R − N ≥ 1",
      shape: "Amazon Dynamo / Cassandra 参数空间 (N, W, R) 实时权衡",
      prose: `
        <p>如果去掉单主瓶颈，让客户端直接并发向所有 <i>N</i> 个副本发写请求呢？2007 年 Amazon 发表著名的 ${C("dynamo-2007", "《Dynamo》(SOSP'07)")}，掀起了无主复制（Leaderless）热潮：写请求只要收到 <b>W</b> 个副本成功确认就算完成；读请求同时发给 <b>R</b> 个副本，取其中版本号（或向量时钟）最新的一份返回，并顺手对落后副本触发<b>读修复（Read Repair）</b>。</p>
        <p>由鸽巢原理（抽屉原理）：只要满足 <b><code>W + R &gt; N</code></b>，任意 <i>W</i> 个写入节点构成的集合与任意 <i>R</i> 个读取节点构成的集合，<b>至少存在 <code>W + R − N</code> 个重叠节点</b>——从而保证读集合里必有至少 1 台机器见过最新写入！在 Dynamo 生产集群中，常设 ${C("dynamo-2007", "(N=3, W=2, R=2)")}，将 **99.9%（P99.9）** 请求延迟严控在 <code>300 ms</code> 以内。</p>
      `,
      widgets: () => [
        {
          type: "calculator",
          title: "Quorum (N, W, R) 交集与容错度交互实验器",
          sub: "滑动 N、W、R，实时检验强读交集、写容错与读容错",
          sliders: [
            { key: "N", label: "总副本数 N", min: 3, max: 9, step: 1, value: 3 },
            { key: "W", label: "写法定人数 W", min: 1, max: 9, step: 1, value: 2 },
            { key: "R", label: "读法定人数 R", min: 1, max: 9, step: 1, value: 2 }
          ],
          compute: ({ N, W, R }) => {
            const effW = Math.min(W, N);
            const effR = Math.min(R, N);
            const overlap = Math.max(0, effW + effR - N);
            const strong = effW + effR > N;
            const writeFaultTol = N - effW;
            const readFaultTol = N - effR;
            return {
              metrics: [
                { label: "最少重叠副本数 (W+R−N)", value: `${overlap} 台`, highlight: strong },
                { label: "写操作可容忍宕机", value: `${writeFaultTol} 台` },
                { label: "读操作可容忍宕机", value: `${readFaultTol} 台` }
              ],
              explain: `当前有效参数 <code>(N=${N}, W=${effW}, R=${effR})</code>，<code>W + R = ${effW + effR} ${strong ? "&gt;" : "≤"} N(${N})</code>：<br>${
                strong
                  ? `✅ <b>满足强 Quorum 交集！</b>写集合与读集合至少重叠 <b>${overlap} 台</b>副本，读取总能拿到最新版本号${effW === 1 ? "（读多写少极端偏置：写超快但挂 1 台即阻塞读）" : effR === 1 ? "（写慢读极快配置：适合高频读取缓存）" : "（均衡高可用多数派配置）"}。注意：即使 <code>W+R&gt;N</code>，若并发写依赖客户端时钟 LWW 或写中途部分失败且未回滚，纯粹 Quorum 仍不等价于严格的线性一致性（需 CAS/共识或同步读修复补齐）。`
                  : `⚠️ <b>弱 Quorum（最终一致模式）</b>：写集合（${effW} 台）与读集合（${effR} 台）可能<b>零交集</b>！客户端读响应极快且高可用，但可能短暂读到旧值（Stale Read），需依靠后台反熵（Anti-Entropy Merkle Tree）异步追平。`
              }`
            };
          }
        }
      ]
    },

    {
      short: "线性一致性",
      title: "线性一致性（Linearizability）：像只有一份数据那样清晰",
      formula: "∀op: ∃t<sub>lin</sub> ∈ [t<sub>inv</sub>(op), t<sub>res</sub>(op)]，且一旦某读返回新值 v<sub>1</sub>，此后一切读必不能退回旧值 v<sub>0</sub>",
      shape: "Herlihy & Wing (1990) 并发对象实时生效点模型",
      prose: `
        <p>大家常说的“强一致性”在学术上有精确名字——${C("linearizability-1990", "线性一致性（Linearizability，Herlihy & Wing 1990）")}。它的直觉非常可爱：虽然底层有好几台副本，但对外表现得<b>就像全世界只有一块原子内存</b>。</p>
        <p>具体而言：每个读写操作从发出调用（<code>Invoke</code>）到收到返回（<code>Response</code>）都有一段耗时区间；线性一致性要求能在每个操作的时间窗内挑出一个瞬时<b>生效点（Linearization Point）</b>，把所有操作排成一条合法的串行读写历史。最直观的推论是<b>实时新鲜度（Recency）与单调读</b>：只要客户端 B 的一次读取已经看见了新值 <code>x=1</code>，此后（按物理时间晚于 B 读返回的）客户端 C 发起读取，<b>绝不允许再读回旧值 <code>x=0</code></b>！</p>
      `,
      rule: `<b>💡 区分「线性一致性」与「顺序一致性 (Sequential Consistency)」：</b><br>顺序一致性（Lamport 1979，如多核 CPU 内存模型与 ZooKeeper 异步普通 <code>read</code>）只要求所有节点看到相同的操作顺序且不违背单线程程序序，<b>不要求遵循跨客户端的物理实时先后</b>（允许读到滞后一拍的快照）；而线性一致性（如 etcd 默认读 / ZooKeeper <code>sync+read</code>）则严格锚定物理时间窗！`,
      widgets: () => [
        {
          type: "matrix",
          title: "时间轴法庭：哪一次读取违法了线性一致性？",
          sub: "初始 x = 0；Client A 在 [T1..T4] 执行 Write(x=1)，观察 B、C、D 的三次读取",
          layout: [0],
          inputs: [
            {
              name: "并发操作物理时间窗",
              note: "T1 → T6 实时轴",
              color: "#4f46e5",
              cellSize: "wide",
              rowLabels: ["Client A (写)", "Client B (读)", "Client C (读)", "Client D (读)"],
              colLabels: ["T1–T2", "T2–T3", "T3–T4", "T5–T6"],
              data: [
                ["[发 Write(1)…", "…主从复制中…", "…Write(1) 返]", "—"],
                ["—", "[Read() → 1]", "—", "—"],
                ["—", "—", "[Read() → 0]", "—"],
                ["—", "—", "—", "[Read() → 1]"]
              ]
            }
          ],
          output: {
            name: "线性一致性逐项审判结果",
            note: "点击每一格查看判词",
            color: "#e11d48",
            cellSize: "xwide",
            rowLabels: ["审计结论"],
            colLabels: ["A 写入生效点", "Client B 读出 1", "Client C 读出 0", "Client D 读出 1"],
            data: [
              [
                { v: "✅ 合法", sub: "生效于 [T1,T3]" },
                { v: "✅ 合法", sub: "重叠期内见新值" },
                { v: "❌ 违背线性一致!", sub: "晚于B却退回旧0" },
                { v: "✅ 合法", sub: "写返回后必为 1" }
              ]
            ]
          },
          trace: (r, c) => {
            const cases = [
              {
                hi: [[0, 0], [0, 1], [0, 2]],
                t: "<b>Client A 的 Write(x=1)</b> 调用横跨 <code>T1 → T4</code>。由于 Client B 在 <code>T3</code> 结束前就已经读到了 <code>1</code>，因此 A 的原子生效点 <i>t<sub>lin</sub>(A)</i> 必然已经被钉死在 <code>[T1, T3]</code> 之间！"
              },
              {
                hi: [[1, 1], [0, 1]],
                t: "<b>Client B 在 [T2, T3] 读出 1</b>：与 Write(1) 时间窗重叠，只要 <i>t<sub>lin</sub>(Write) &lt; t<sub>lin</sub>(Read_B) ≤ T3</i> 即完全合法（比如 B 恰好命中了已更新的 Leader）。"
              },
              {
                hi: [[2, 2], [1, 1]],
                t: "<b>🚨 抓获违规点！Client C 在 [T3, T4] 读出旧值 0</b>：注意 C 的调用发生在 B 收到返回值 <code>1</code> <b>之后</b>（<i>T3</i> 之后）！既然物理世界在 T3 前已经生效为 <code>1</code>，C 却因命中了异步滞后的 Follower 读回 <code>0</code>，发生了“时光倒流”，<b>直接破坏线性一致性</b>！"
              },
              {
                hi: [[3, 3], [0, 2]],
                t: "<b>Client D 在 [T5, T6] 读出 1</b>：发生在 Write(1) 彻底返回（T4）之后，返回新值 <code>1</code> 完全符合实时新鲜度要求。"
              }
            ];
            return {
              highlights: [[0, cases[c].hi, [cases[c].hi[0]]]],
              html: cases[c].t
            };
          }
        }
      ]
    },

    {
      short: "CRDT 免协调收敛",
      title: "CRDT 无冲突复制数据类型：数学半格保证的自动合流",
      formula: "合并算子 ⊔ 满足：交换律 (A⊔B = B⊔A) ∧ 结合律 ∧ 幂等律 (A⊔A = A)",
      shape: "PN-Counter 正负双向量计数器：IncrementVector P[1..N] − DecrementVector N[1..N]",
      prose: `
        <p>如果手机备忘录在飞机断网时修改、平板也在断网时修改，甚至连点赞计数器都在全球几十个边缘节点离线狂点，怎样在重连瞬间<b>零共识锁、零人工介入、100% 不丢数地收敛到同一结果</b>？2011 年 ${C("crdt-2011", "Shapiro 等人形式化提出的 CRDT (SSS'11)")} 给出了优雅的代数答案。</p>
        <p>以最经典的分布式加减计数器 <b>PN-Counter</b> 为例：如果各节点直接互相发 <code>+1 / -1</code> 操作包，网络重传会导致重复累加（不幂等）！CRDT 改让每个节点 <i>i</i> 独占正计数槽 <code>P[i]</code>（只增）与负计数槽 <code>N[i]</code>（只增）；同步时无论乱序还是重复投递多少次，接收方只需对两张表逐格取 <b><code>max</code></b>，总数值恒为 <code>∑P[k] − ∑N[k]</code>。因为 <code>max</code> 天然满足交换律、结合律与幂等律（<code>max(5,5)=5</code>），数学上构成<b>上确界半格（Join-Semilattice）</b>，保证强最终一致性（SEC）！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "三地离线并发点赞/取消赞：PN-Counter 半格自动合流",
          sub: "东京(0)、法兰克福(1)、弗吉尼亚(2) 断网各自读写后乱序交换状态",
          layout: [0, { op: "⊔" }, 1],
          inputs: [
            {
              name: "东京副本状态 (P, N)",
              note: "各槽累计值",
              color: "#2563eb",
              rowLabels: ["P (点赞+)", "N (取消−)"],
              colLabels: ["东京槽", "法兰槽", "美东槽"],
              data: [
                [12, 4, 0],
                [2, 1, 0]
              ]
            },
            {
              name: "法兰克福副本状态 (P, N)",
              note: "各槽累计值",
              color: "#7c3aed",
              rowLabels: ["P (点赞+)", "N (取消−)"],
              colLabels: ["东京槽", "法兰槽", "美东槽"],
              data: [
                [8, 9, 5],
                [1, 3, 1]
              ]
            }
          ],
          output: {
            name: "半格合并后状态 = max(左, 右)",
            note: "全局净赞数 = ∑P − ∑N = 20",
            color: "#16a34a",
            cellSize: "wide",
            rowLabels: ["合并后 P*", "合并后 N*"],
            colLabels: ["东京槽(0)", "法兰槽(1)", "美东槽(2)"],
            data: [
              ["max(12,8)=12", "max(4,9)=9", "max(0,5)=5"],
              ["max(2,1)=2", "max(1,3)=3", "max(0,1)=1"]
            ]
          },
          trace: (r, c) => {
            const left = [[12, 4, 0], [2, 1, 0]][r][c];
            const right = [[8, 9, 5], [1, 3, 1]][r][c];
            const m = Math.max(left, right);
            const rowName = r === 0 ? "正向累加向量 P" : "反向扣减向量 N";
            const dc = ["东京节点(0)", "法兰克福节点(1)", "美东弗吉尼亚节点(2)"][c];
            return {
              highlights: [[0, [[r, c]], [[r, c]]], [1, [[r, c]], [[r, c]]]],
              html: `<b>${rowName} · ${dc} 分量合并</b>：<br>取上确界 <code>max(${left}, ${right}) = ${m}</code>。即便网络把同一状态包重发 100 次，<code>max(${m}, ${m}) = ${m}</code>（严格幂等，绝不多算一票）！全部合并后 <code>∑P* = 12 + 9 + 5 = 26</code>，<code>∑N* = 2 + 3 + 1 = 6</code>，全球最终一致净赞数 = <b>26 − 6 = 20</b>。`
            };
          }
        }
      ]
    },

    {
      short: "CAP 与 PACELC",
      title: "CAP 定理真相与 PACELC 全景坐标系",
      formula: "if Partition (P) → choose Availability (A) vs Consistency (C);  Else (E) → choose Latency (L) vs Consistency (C)",
      shape: "Gilbert & Lynch (2002) 形式化证明 + Daniel Abadi (2012) PACELC 扩展",
      prose: `
        <p>“CAP 三选二”是面试里被误解最多的口号。${C("cap-gilbert-lynch", "Gilbert 与 Lynch (2002)")} 的严格证明其实说的是：在广域/局域物理网络里，光缆被挖断或交换机丢包导致的<b>网络分区（Partition）是客观物理事实，你根本没资格选“不要 P”</b>！当分区真的发生时，失联孤岛节点收到客户端请求只有两条路：要么为了防止返回过期脏数据而直接报错拒绝（保 <b>CP</b>，如 Raft/etcd/HBase），要么允许孤岛各自读写返回响应、等网络恢复再合并冲突（保 <b>AP</b>，如 Dynamo/Cassandra）。</p>
        <p>2012 年耶鲁大学 Daniel Abadi 进一步提出 ${C("pacelc-2012", "PACELC 定理")}：网络 99.9% 的正常时间并<b>没有分区（Else）</b>，此时系统依然必须在<b>低延迟（Latency，不跨地域等多数派直接就近返回）</b>与<b>强一致性（Consistency，跨副本共识复制）</b>之间做出架构抉择！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "主流分布式存储系统的 PACELC 基因图谱",
          sub: "点击任意格查看该工业系统在断网时与正常态下的真实工程取舍",
          layout: [0],
          inputs: [
            {
              name: "系统架构底座",
              note: "复制协议",
              color: "#6366f1",
              cellSize: "wide",
              rowLabels: ["Spanner / TiDB", "Dynamo / Cassandra", "MongoDB (默认配置)", "PNUTS (Yahoo)"],
              colLabels: ["核心机制"],
              data: [
                ["Paxos/Raft + TrueTime"],
                ["无主哈希环 + Sloppy Quorum"],
                ["单主 Primary + 可调 WriteConcern"],
                ["分片记录级单主异步时间线"]
              ]
            }
          ],
          output: {
            name: "PACELC 分类与工程表现",
            note: "点任意格查看剖析",
            color: "#d97706",
            cellSize: "xwide",
            rowLabels: ["Spanner / TiDB", "Dynamo / Cassandra", "MongoDB(majority)", "Yahoo! PNUTS"],
            colLabels: ["分区时 (P → A / C)", "正常态 (E → L / C)", "总标签"],
            data: [
              ["选 C (少数派停写)", "选 C (跨机房多数派)", "PC / EC"],
              ["选 A (Hinted Handoff)", "选 L (本地快速响应)", "PA / EL"],
              ["选 C (失联旧主退位)", "选 C (等待多数派落盘)", "PC / EC"],
              ["选 C (远端无主禁写)", "选 L (就近本地域主库)", "PC / EL"]
            ]
          },
          trace: (r, c) => {
            const sys = [
              ["Google Spanner / PingCAP TiDB", "分区发生时，凑不够 Paxos/Raft 多数派的少数派分区立即拒绝读写，严守线性一致性（<b>PC</b>）。", "正常无分区时，依然坚持跨机房跑完多数派日志同步与 TrueTime Commit Wait，宁可付出几毫秒至几十毫秒延迟也要保证外部强一致（<b>EC</b>）。", "金融级全球分布式数据库标杆：<b>PC / EC</b>。"],
              ["Amazon Dynamo / Apache Cassandra", "分区发生时启用 Sloppy Quorum 与临时托管（Hinted Handoff），只要活着的节点都能继续接单写入购物车（<b>PA</b>）。", "正常无分区时，通过调小 R/W 或异步复制优先把 P99.9 延迟压到最低（<b>EL</b>）。", "永远在线的高可用海量 KV 代表：<b>PA / EL</b>。"],
              ["MongoDB (w:'majority', readConcern:'linearizable')", "旧 Primary 一旦发现自己失联于多数派，立即自动降级为 Secondary 停止接写（<b>PC</b>）。", "开启 majority 读写关注后，正常态每次操作也必须等待多数派节点确认才返回（<b>EC</b>；若改为默认异步从库读则退化为 EL）。", "现代文档数据库安全配置：<b>PC / EC</b>。"],
              ["Yahoo! PNUTS", "每条用户记录归属特定地理区域为主库，若主库所在区断网，其他区宁可拒绝写也不产生多版本冲突（<b>PC</b>）。", "但在平时无分区时，允许客户端直接读本地异步副本以换取极低洲际读延迟（<b>EL</b>）——证明 P 与 E 的选择完全可以交叉组合！", "混合交叉象限经典案例：<b>PC / EL</b>。"]
            ];
            return {
              highlights: [[0, [[r, 0]], [[r, 0]]]],
              html: `<b>${sys[r][0]}</b>：<br>${sys[r][c + 1]}`
            };
          }
        }
      ]
    }
  ];

  window.MOD2_CONFIG = {
    chapters: CHAPTERS,
    nextModule: { title: "03 · 共识算法：从 FLP 到 Raft", href: "../consensus/index.html" }
  };
})();
