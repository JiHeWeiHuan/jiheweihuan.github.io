/* ==========================================================================
   模块 04 · 分布式事务、水平分片与全球数据库 NewSQL (6 步完整交互推演)
   ========================================================================== */

(function () {
  const C = window.cite;

  const CHAPTERS = [
    {
      short: "一致性哈希与分片",
      title: "水平分片（Sharding）与一致性哈希环虚拟节点",
      formula: "取模路由 hash(k) mod N 扩容迁移率 ≈ (N−1)/N； 一致性哈希环迁移率 ≈ 1/(N+1)",
      shape: "[0, 2^32 − 1] 环形哈希空间 + O(log N) 虚拟节点负载均衡",
      prose: `
        <p>当单组 Raft 共识集群的数据量突破百 GB / TB 或是写入 QPS 触及单主上限时，必须把键空间切分成多个<b>分片（Shard / Region / Tablet）</b>分散到不同机器上。如果用天真的 <code>hash(key) % N</code>，当节点数从 <code>N=3</code> 扩容到 <code>N=4</code> 时，大约 <b>75%（3/4）的键都会算到全新的余数</b>，引发缓存雪崩与全量数据搬迁！</p>
        <p>1997 年 MIT Karger 等人提出 ${C("consistent-hashing-1997", "一致性哈希 (STOC'97)")}：把哈希值首尾相接围成 <code>0..359°</code>（实为 <code>0..2^32−1</code>）圆环，数据和机器同时映射到环上，每个键顺时针归属遇到的第一台机器。此时新增第 4 台节点，<b>仅需从它顺时针下一台邻居手里接管约 1/4 的弧段，其余 3/4 数据纹丝不动</b>！再配合每台物理机在环上撒上百个<b>虚拟节点（Virtual Nodes）</b>，既消除了节点少时弧段长短不均的数据倾斜，又能让异构高配机器多领虚拟节点多干活。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "0°–359° 哈希环顺时针路由与新节点扩容迁移对账",
          sub: "原环有 A(90°)、B(210°)、C(330°)；现插入新节点 D(150°)，点击输出格查看哪几个键需要搬家",
          layout: [0],
          inputs: [
            {
              name: "4 个数据键的环角度",
              note: "顺时针找首个 ≥ 自己的节点",
              color: "#2563eb",
              cellSize: "wide",
              rowLabels: ["键哈希位置"],
              colLabels: ["k1 @ 45°", "k2 @ 120°", "k3 @ 195°", "k4 @ 350°"],
              data: [["45°", "120°", "195°", "350°"]]
            }
          ],
          output: {
            name: "扩容前后路由归属对比 (新增 D @ 150°)",
            note: "仅 1/4 键发生迁移!",
            color: "#16a34a",
            cellSize: "wide",
            rowLabels: ["扩容前 {A90,B210,C330}", "扩容后 +D(150°)", "是否触发数据迁移"],
            colLabels: ["k1 (45°)", "k2 (120°)", "k3 (195°)", "k4 (350°)"],
            data: [
              ["归 Node A", "归 Node B", "归 Node B", "归 Node A"],
              ["归 Node A", "归 Node D ✨", "归 Node B", "归 Node A"],
              [
                { v: "不动 (0开销)", status: "ok" },
                { v: "📦 B → D 迁移!", status: "ok" },
                { v: "不动 (0开销)", status: "ok" },
                { v: "不动 (0开销)", status: "ok" }
              ]
            ]
          },
          trace: (r, c) => {
            const keys = [
              { k: "k1 (45°)", old: "顺时针遇到首个节点 A(90°)", nw: "仍先遇到 A(90°)，早于 D(150°)", mv: "归属不变，<b>零网络搬迁</b>。" },
              { k: "k2 (120°)", old: "越过 A(90°)，顺时针归属 B(210°)", nw: "在 (90°, 150°] 弧段内被新节点 <b>D(150°)</b> 截胡接管！", mv: "<b>唯一需要迁移的分段</b>：仅需把 (90°, 150°] 区间从 B 流式拷贝给新节点 D（精确占全环约 1/4）！" },
              { k: "k3 (195°)", old: "位于 195° ≤ 210°，顺时针归属 B(210°)", nw: "越过 D(150°)，依然顺时针归属 B(210°)", mv: "归属不变，B 保留 (150°, 210°] 区间。" },
              { k: "k4 (350°)", old: "越过 C(330°) 跨过 0° 归属环首节点 A(90°)", nw: "跨过 0° 后仍先遇到 A(90°)", mv: "环形绕回逻辑丝毫不受 150° 处新增节点影响，<b>零搬迁</b>！" }
            ][c];
            return {
              highlights: [[0, [[0, c]], [[0, c]]]],
              html: `<b>数据键 ${keys.k}</b>：<br>• 扩容前：${keys.old}；<br>• 插入 D(150°) 后：${keys.nw}；<br>• 结论：${keys.mv}`
            };
          }
        }
      ]
    },

    {
      short: "两阶段提交 2PC",
      title: "跨分片原子事务：两阶段提交（2PC）与致命阻塞窗口",
      formula: "Decision = Commit  ⟺  ∀Participant<sub>i</sub> ∈ Shards: Vote<sub>i</sub> == YES； 任一 NO 或超时 ⇒ Abort",
      shape: "Jim Gray (1978) 协调者 Coordinator + 多分片参与者 Participants 两轮同步屏障",
      prose: `
        <p>注意区分<b>共识（Raft）</b>与<b>原子提交（2PC）</b>：Raft 里少数节点挂了多数派照样推进；而跨分片转账（分片 A 扣 $100、分片 B 加 $100）要求<b>所有参与者要么全部提交、要么全部回滚，哪怕 1 个分片说 No 也必须全盘取消</b>！</p>
        <p>图灵奖得主 ${C("gray-2pc-1978", "Jim Gray (1978)")} 定义了经典的<b>两阶段提交（Two-Phase Commit, 2PC）</b>：第一阶段（Prepare）协调者询问各分片能否提交，参与者检查约束、上行锁并将 Redo/Undo 日志<b>强制刷盘</b>后投出 <code>YES</code>（注意：投出 YES 即立下军令状，放弃单方面反悔权！）；第二阶段（Commit）协调者收齐全部 YES 后先把最终决议落盘，再广播 <code>COMMIT</code> 让各分片释放锁。2PC 最大的阿喀琉斯之踵在于：<b>一旦某参与者投完 YES，协调者紧接着宕机失联，该参与者既不敢擅自提交（万一别的分片投了 NO），也不敢擅自回滚（万一协调者死前已给别人发了 COMMIT），只能一直死死抱着行锁阻塞线上读写</b>！工业界解决之道是把协调者本身也放进 Raft/Paxos 共识组实现高可用。</p>
      `,
      widgets: () => [
        {
          type: "cluster",
          title: "跨分片转账 2PC 协议与 In-Doubt 阻塞窗口逐拍解剖",
          sub: "点击处于 In-Doubt 状态的参与者卡片，看清为什么它不敢自己解锁",
          frames: [
            {
              label: "Phase 1: 协调者广播 Prepare",
              nodes: [
                { name: "Coordinator", icon: "🎩", role: "协调者", state: "leader", kv: [["TxID", "#801"], ["阶段", "Prepare"]], detail: "向涉及本笔跨行转账的分片 A 和分片 B 并发发送 Prepare(#801)。" },
                { name: "Shard A (扣$100)", icon: "🗄️", role: "参与者1", kv: [["余额", "$500≥100"], ["锁", "加排他锁"]], detail: "校验余额充足，锁定账户行，将 Prepare + Undo/Redo 日志 fsync 刷入磁盘。" },
                { name: "Shard B (加$100)", icon: "🗄️", role: "参与者2", kv: [["账户", "有效"], ["锁", "加排他锁"]], detail: "锁定目标账户行，刷盘 Prepare 日志。" }
              ],
              msgs: [{ text: "📋 Phase 1: Prepare(Tx #801) → Shard A, Shard B", type: "warn" }],
              explain: "第 1 拍（准备阶段）：协调者请求所有分片准备就绪；各分片加锁并将预备日志持久化落盘。"
            },
            {
              label: "参与者投出 YES → 进入危险的 In-Doubt 不确定窗口！",
              nodes: [
                { name: "Coordinator", icon: "💥", role: "突然断网宕机!", state: "down", focus: true, kv: [["收票", "2 YES"], ["故障", "发决议前死机"]], detail: "若协调者在广播 Phase 2 决议前瞬间死机（单点无共识备份），所有投了 YES 的参与者都会被悬在半空！" },
                { name: "Shard A (扣$100)", icon: "🔒", role: "In-Doubt 阻塞!", state: "quorum", kv: [["已投票", "YES"], ["行锁", "死锁持有中…"]], detail: "Shard A 已经承诺 YES，但它不知道 Shard B 投了 YES 还是 NO，只能一直锁住该用户账户等待协调者复活！" },
                { name: "Shard B (加$100)", icon: "🔒", role: "In-Doubt 阻塞!", state: "quorum", kv: [["已投票", "YES"], ["行锁", "死锁持有中…"]], detail: "同样处于不确定态（In-Doubt），无法单独安全释放锁。" }
              ],
              msgs: [{ text: "✅ Vote YES × 2 已送达，但协调者崩溃未发出 Phase 2!", type: "drop" }],
              explain: "第 2 拍（<b>2PC 阻塞痛点</b>）：一旦投出 <code>YES</code>，参与者就进入了<b>不确定窗口（In-Doubt）</b>。若单机协调者此时宕机，参与者必须无限期持锁等待！"
            },
            {
              label: "Raft 高可用协调者接管 → Phase 2 Commit 释放锁",
              nodes: [
                { name: "HA Coordinator", icon: "👑", role: "Raft 恢复主", state: "leader", kv: [["Tx日志", "COMMITTED"], ["阶段", "Phase 2"]], detail: "在现代 NewSQL 中，协调者状态存于 Raft 组，毫秒级切主后读取多数派日志继续下发 COMMIT！" },
                { name: "Shard A", icon: "✅", role: "已提交解锁", state: "quorum", kv: [["新余额", "$400"], ["锁", "已释放"]], detail: "收到 COMMIT，正式生效并释放行锁。" },
                { name: "Shard B", icon: "✅", role: "已提交解锁", state: "quorum", kv: [["新余额", "$600"], ["锁", "已释放"]], detail: "收到 COMMIT，正式生效并释放行锁，总额 $1000 严格原子守恒！" }
              ],
              msgs: [{ text: "🎉 Phase 2: Commit(Tx #801) → 全分片原子生效并放锁", type: "ok" }],
              explain: "第 3 拍（工程破局）：将协调者的 Commit 决断记录在 <b>Raft/Paxos 共识日志</b>上（如 Spanner / Percolator 主锁），彻底消除单点协调者永久阻塞！"
            }
          ]
        }
      ]
    },

    {
      short: "MVCC 与写偏序",
      title: "MVCC 快照隔离（Snapshot Isolation）与写偏序异象",
      formula: "快照读规则：读取 start_ts 之前已提交的最新版本 (commit_ts < start_ts)； 提交冲突：First-Committer-Wins",
      shape: "读写互不阻塞的多版本链 + 并发医生值班表 Write Skew 经典反例",
      prose: `
        <p>现代分布式数据库几乎全员采用 <b>MVCC（多版本并发控制）</b>：每次更新不原地覆盖旧数据，而是追加一个带提交时间戳 <code>commit_ts</code> 的新版本。事务在 <code>start_ts</code> 启动时拿到一张一致性历史快照，<b>读操作永远不阻塞写，写操作也永远不阻塞读</b>！</p>
        <p>但在广泛使用的<b>快照隔离（Snapshot Isolation, SI）</b>级别下，藏着一个极易被忽视的并发漏洞——${C("ddia-kleppmann", "写偏序（Write Skew，DDIA Ch.7）")}：医院规定「同一晚至少留 1 名值班医生在岗」。当前 Alice 和 Bob 都在岗（共 2 人），两人同时点击请假：两个事务在同一张快照里都看到在岗人数 <code>count = 2 ≥ 2</code>，随后 Alice 只修改 <code>Alice=休假</code>，Bob 只修改 <code>Bob=休假</code>。因为两人修改的是<b>不同的两行</b>，MVCC 的行级写写冲突检测（First-Committer-Wins）完全放行，结果两人双双请假成功，医院空无一人！要堵住写偏序，必须升级到<b>可串行化（Serializable，如 <code>SELECT FOR UPDATE</code> 显式物化加锁或 SSI 可串行化快照隔离）</b>。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "MVCC 快照隔离下的「双医生同时请假」写偏序推演表",
          sub: "业务不变量约束：on_call_count ≥ 1；点击右侧结果格看为何行级冲突检测失效",
          layout: [0],
          inputs: [
            {
              name: "MVCC 版本表演化",
              note: "初始 ts=10 两人在岗",
              color: "#4f46e5",
              cellSize: "xwide",
              rowLabels: ["Row: Alice", "Row: Bob"],
              colLabels: ["版本 @ ts=10", "Tx1(start=20)写", "Tx2(start=21)写"],
              data: [
                ["在岗 (true)", "休假 @ commit=30", "— (未触碰此行)"],
                ["在岗 (true)", "— (未触碰此行)", "休假 @ commit=32"]
              ]
            }
          ],
          output: {
            name: "事务推进与全局约束审计",
            note: "写集无交集 ⇒ 逃过 SI 检测",
            color: "#e11d48",
            cellSize: "xwide",
            rowLabels: ["Tx1 (Alice请假)", "Tx2 (Bob请假)", "ts=35 最终排班表"],
            colLabels: ["快照读在岗人数", "行级写冲突检查", "生效状态"],
            data: [
              ["读 ts=10: 共 2 人", "WriteSet={Alice} 无冲突", "✅ Commit @ ts=30"],
              ["读 ts=10: 共 2 人", "WriteSet={Bob} 无冲突!", "✅ Commit @ ts=32"],
              [
                { v: "在岗 = 0 人!", status: "err" },
                { v: "写集 {A}∩{B}=∅", status: "err" },
                { v: "💥 写偏序违背约束!", status: "err" }
              ]
            ]
          },
          trace: (r, c) => {
            const notes = [
              "<b>Tx1 (Alice, start_ts=20)</b>：读取 <code>ts ≤ 20</code> 的最新快照，见 Alice 与 Bob 均为 true（共 2 人 ≥ 2），判断自己请假后还剩 Bob 1 人，于是更新 <code>Alice = false</code> 并在 <code>ts=30</code> 成功提交。",
              "<b>Tx2 (Bob, start_ts=21)</b>：因 <code>start_ts(21) &lt; Tx1.commit_ts(30)</code>，MVCC 快照读<b>看不见 Tx1 尚未提交的改动</b>，也读到共 2 人在岗！提交时检查自己的写集 <code>{Bob}</code> 自 ts=21 以来无人改过（Tx1 改的是 <code>{Alice}</code>），居然也合法提交了！",
              "<b>ts=35 事故现场（Write Skew）</b>：两个单独看都合法的事务，因<b>读取了相交的前提集（读集 {Alice, Bob}）、却写入了不相交的目标行（写集 {Alice} vs {Bob}）</b>，在 Snapshot Isolation 下打破了跨行全局不变量！解法：对读集加悲观锁 <code>SELECT ... FOR UPDATE</code> 或启用 SSI 读写反依赖环检测。"
            ];
            return {
              highlights: [[0, [[0, 0], [1, 0], [0, 1], [1, 2]], [[r < 2 ? r : 0, r === 0 ? 1 : 2]]]],
              html: notes[r]
            };
          }
        }
      ]
    },

    {
      short: "Percolator 主锁事务",
      title: "Google Percolator：用「主锁锚点」实现无中心协调者 2PC",
      formula: "事务状态唯一真相源 = Primary Lock 是否已原子翻转为 Write(commit_ts) 记录",
      shape: "Bigtable/TiKV 三列族模型：Data 列(存值) + Lock 列(指向 Primary) + Write 列(提交时间戳映射)",
      prose: `
        <p>如果客户端驱动跨分片 2PC 时客户端自己崩溃了，谁来帮参与者收尾？2010 年 Google 发表 ${C("percolator-2010", "《Percolator》(OSDI'10)")}（也是开源分布式数据库 <b>TiDB / TiKV</b> 事务引擎的直接蓝本），把协调者的持久化状态极其聪明地“寄生”在了某一行数据自己的<b>主锁（Primary Lock）</b>上！</p>
        <p>具体流程只有两步：① <b>Prewrite</b>：从待修改的所有键里随便挑第一个键当 <b>Primary</b>，其余全部当 <b>Secondaries</b>（它们的锁里都写上指针 <code>primary = Key_A</code>），先从全局授时器 TSO 拿 <code>start_ts</code> 给所有键写上 Data 与 Lock；② <b>Commit</b>：再向 TSO 拿 <code>commit_ts</code>，<b>只需要对 Primary 这一行做单行原子操作：擦除 Primary Lock 并写下 <code>Write(commit_ts → start_ts)</code></b>！一旦这单行原子落盘成功，整笔跨百个分片的分布式事务在数学上就已经 100% 提交了！哪怕客户端此刻断电，任何后续读到 Secondary 残留锁的事务只需顺着指针去查一眼 Primary：见 Primary 已提交就帮忙异步清理提交（Roll-forward），见 Primary 未提交且超时就直接帮忙回滚（Roll-back）！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "Percolator / TiDB 三列族跨行转账一格一格落盘追踪",
          sub: "Alice (选为 Primary) 向 Bob (Secondary) 转账 $100：start_ts=10, commit_ts=15",
          layout: [0],
          inputs: [
            {
              name: "两阶段推进动作",
              note: "TSO 授时 10 → 15",
              color: "#7c3aed",
              cellSize: "xwide",
              rowLabels: ["① Prewrite(ts=10)", "② Commit Primary(15)", "③ Async 清理从锁"],
              colLabels: ["核心原子语义"],
              data: [
                ["写 Data@10 + 挂 Lock(指向Primary)"],
                ["仅原子翻转 Alice 一行的 Lock→Write@15!"],
                ["后台异步把 Bob 的 Lock 换成 Write@15"]
              ]
            }
          ],
          output: {
            name: "KV 存储底层三列族快照 (Commit 刚完成瞬间)",
            note: "点任意格查看并发读如何处理",
            color: "#0d9488",
            cellSize: "xwide",
            rowLabels: ["Alice (Primary)", "Bob (Secondary)"],
            colLabels: ["Data 列族 (@start_ts)", "Lock 列族 (锁状态)", "Write 列族 (@commit_ts)"],
            data: [
              ["@10: '$400'", "— (已原子擦除!)", "@15 → 指向 Data@10"],
              ["@10: '$600'", "🔒 Lock@10 (pri=Alice)", "— (异步清理在途…)"]
            ]
          },
          trace: (r, c) => {
            if (r === 0) {
              const a = [
                "<b>Alice 的 Data 列族</b>：在 Prewrite 阶段就已经按 <code>start_ts=10</code> 写好了新余额 <code>$400</code>，对外部尚未可见，静待 Write 列挂牌。",
                "<b>Alice 的 Lock 列族（全事务生死锚点）</b>：在 Commit 阶段利用底层单行原子性，一把擦除 Lock 并同时在右侧 Write 列写入 <code>@15</code>——<b>这一纳秒起全事务不可逆转地正式生效</b>！",
                "<b>Alice 的 Write 列族</b>：记录 <code>commit_ts=15 → data_ts=10</code>。任何 <code>read_ts ≥ 15</code> 的事务看到此指针，再去左侧 Data 列取出 <code>@10: '$400'</code>。"
              ][c];
              return { highlights: [[0, [[0, 0], [1, 0]], [[1, 0]]]], html: a };
            }
            const b = [
              "<b>Bob 的 Data 列族</b>：同样已在 Prewrite 阶段写入 <code>@10: '$600'</code>。",
              "<b>Bob 的残留 Secondary Lock（并发读自愈精髓）</b>：假如客户端刚提交完 Alice 就死机了，Bob 身上还挂着 <code>Lock@10(primary='Alice')</code>。此时若有新读者 <code>read_ts=20</code> 读 Bob 撞上这把锁怎么办？读者顺着指针去查 <b>Alice</b>，发现 Alice 在 <code>@15</code> 已经提交了！读者当场替死掉的客户端把 Bob 这把锁翻转为 <code>Write@15</code> 并开心读出 <code>$600</code>，<b>零阻塞死锁</b>！",
              "<b>Bob 的 Write 列族</b>：无论是客户端正常走完第 ③ 步异步清理，还是被并发读者顺手推进，最终都会落成 <code>@15 → Data@10</code>。"
            ][c];
            return { highlights: [[0, [[1, 0], [2, 0]], [[2, 0]]]], html: b };
          }
        }
      ]
    },

    {
      short: "Spanner 与 TrueTime",
      title: "Google Spanner：GPS + 原子钟如何打破全球线性一致魔咒",
      formula: "TT.now() = [earliest, latest], 误差半径 ε = (latest − earliest)/2； 外部一致性保证：s<sub>1</sub> < s<sub>2</sub>  (通过 Commit Wait ≥ 2ε)",
      shape: "OSDI'12 全球外部一致性（External Consistency）时间戳不重叠证明",
      prose: `
        <p>Percolator 依赖中心化单点授时器（TSO）：同机房内拿个时间戳只要 0.5ms，可如果数据库横跨美洲、欧洲、亚洲呢？每次开事务都去太平洋彼岸找中心 TSO 拿时间戳，光网络往返就要 150ms！但如果不找中心 TSO、让全球各机房用本地时钟各自盖戳，时钟快慢偏差又会让后发生的因果事务拿到更小的时间戳，破坏线性一致性！</p>
        <p>2012 年 Google 发表惊世之作 ${C("spanner-2012", "《Spanner》(OSDI'12)")}：在每个数据中心部署 <b>GPS 接收机 + 铷原子钟</b>双冗余时间大师，向软件暴露诚实面对不确定性的 <b>TrueTime API</b>——它不返回一个假装精确的时间点，而是返回一个<b>物理真实时间 <i>t<sub>abs</sub></i> 100% 落在其中的区间 <code>[earliest, latest]</code></b>（生产环境半宽误差 <b><code>ε</code> 通常仅 1 ms ~ 7 ms</b>）。Spanner 的魔法只有两行：① 事务准备提交时，取区间上界赋值提交戳 <code>s = TT.now().latest</code>；② <b>提交等待（Commit Wait）</b>：协调者硬憋着不释放锁、也不给客户端回成功，直到再次调用 <code>TT.now().earliest &gt; s</code>（平均只需在本地原地等 <b><code>2ε ≈ 2–14 ms</code></b>，远快于跨洋 150ms RPC！）才对外宣告完成。这就从物理上保证了：事务 T1 提交返回那一刻，真实绝对时间必然已经大于 <i>s<sub>1</sub></i>；此后地球另一端发起的任何事务 T2，拿到的 <code>s2 = TT.now().latest ≥ t_abs &gt; s1</code>，严格满足 <b><i>s<sub>1</sub> &lt; s<sub>2</sub></i></b>，由此全球任意快照读<b>无需加一把锁就能获得严格的外部线性一致性</b>！</p>
      `,
      widgets: () => [
        {
          type: "calculator",
          title: "Spanner TrueTime Commit-Wait (2ε) vs 中心 TSO 跨洋授时对决",
          sub: "调节原子钟不确定度 ε 与跨洲光缆 RTT，见证物理硬件如何赋能软件协议",
          sliders: [
            { key: "eps", label: "TrueTime 误差半径 ε (ms, 论文典型 1~7ms)", min: 0.5, max: 15, step: 0.5, value: 3, format: (v) => `±${v} ms` },
            { key: "wanRtt", label: "跨洲中心 TSO 往返 RTT (ms)", min: 5, max: 200, step: 5, value: 140, format: (v) => `${v} ms` }
          ],
          compute: ({ eps, wanRtt }) => {
            const commitWait = 2 * eps;
            const tsoCost = 2 * wanRtt; // start_ts + commit_ts 两次跨洲授时
            const speedup = (tsoCost / commitWait).toFixed(1);
            return {
              metrics: [
                { label: "TrueTime 平均 Commit Wait (2ε)", value: `${commitWait.toFixed(1)} ms`, highlight: true },
                { label: "跨洋中心 TSO 两次取戳网络耗时", value: `${tsoCost} ms` },
                { label: "授时阶段延迟缩减倍数", value: `${speedup}× 提速` }
              ],
              explain: `<b>因果不重叠数学核验</b>：设美西事务 T1 在绝对时间 <code>t1 = 100 ms</code> 准备提交，当时美西 TrueTime 偏慢最大 ε，读出区间 <code>[${100 - 2 * eps}, ${100}]</code> 或偏快读出 <code>[100, ${(100 + 2 * eps).toFixed(1)}]</code>，取上界盖戳 <code>s1 = ${(100 + eps).toFixed(1)} ms</code>；随后执行 <b>Commit Wait <code>2ε = ${commitWait.toFixed(1)} ms</code></b>，确保放行返回时真实绝对时间已走到 <code>t_abs &gt; s1</code>。紧接着东京事务 T2 启动，哪怕东京本地钟慢到极限 <code>-ε</code>，它的区间上界 <code>TT.now().latest ≥ t_abs &gt; s1</code>，<b>100% 保证 <code>s2 &gt; s1</code></b>！相比跨洋往返中心 TSO 请求 start_ts 与 commit_ts（需 <code>2 × ${wanRtt} = ${tsoCost} ms</code>），TrueTime 把授时同步开销压低了 <b>${speedup} 倍</b>！`
            };
          }
        }
      ]
    },

    {
      short: "确定性事务 Calvin",
      title: "另一条大道：Calvin 确定性数据库（先定序、零 2PC 执行）",
      formula: "共识输入日志定序 (Sequencer)  ⟹  所有副本分片按同一确定性顺序加锁执行 (No 2PC Prepare Wait!)",
      shape: "Yale Daniel Abadi 团队 SIGMOD'12 确定性分布式事务范式对比",
      prose: `
        <p>有没有不买原子钟、甚至连 2PC 两阶段锁等待都彻底干掉的分布式事务架构？同年（2012）耶鲁大学团队发表 ${C("calvin-2012", "《Calvin》(SIGMOD'12)")} 提出了颠覆性的<b>确定性数据库（Deterministic Database）</b>思路。</p>
        <p>回想传统数据库之所以需要 2PC，是因为各分片在执行中途随时可能因死锁、节点宕机或并发抢锁顺序不同而产生非确定性 Abort。Calvin 把顺序反过来：在事务真正碰数据<b>之前</b>，先在前端定序层（Sequencer，用 Paxos/Raft 复制输入事务批处理日志）把接下来 10ms 要跑的所有事务排定一个<b>铁板钉钉的全局编号序列</b>！一旦输入顺序通过共识落盘，后端所有存储分片都严格按完全相同的编号顺序授予读写锁并确定性跑完代码（若某分片在执行期宕机，备机重放同一份输入序列必然算出分毫不差的结果；唯一的业务级 Abort 如“余额不足”也是确定性的，所有分片算完都知道要取消），从而在执行期<b>彻底消灭了昂贵的跨分片 2PC Prepare 持锁往返</b>！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "三大现代分布式事务流派终极对照矩阵",
          sub: "点击任意单元格查看各流派的优劣边界与代表系统",
          layout: [0],
          inputs: [
            {
              name: "流派代表",
              note: "工业界选型",
              color: "#2563eb",
              cellSize: "wide",
              rowLabels: ["Percolator / TiDB", "Google Spanner", "Calvin / FaunaDB"],
              colLabels: ["核心授时与协调"],
              data: [
                ["中心 TSO + 主锁 2PC"],
                ["GPS原子钟 TrueTime + 2PC"],
                ["前置共识定序 + 确定性执行"]
              ]
            }
          ],
          output: {
            name: "架构特征与适用边界对比",
            note: "点任意格查看深度点评",
            color: "#d97706",
            cellSize: "xwide",
            rowLabels: ["Percolator (TiDB)", "Spanner (Cockroach*)", "Calvin 确定性架构"],
            colLabels: ["硬件依赖", "跨分片提交协议", "最擅长场景 / 局限"],
            data: [
              ["普通商用服务器", "主锁两阶段提交", "同城/单区 HTAP 极成熟"],
              ["专用 GPS + 铷原子钟", "Paxos + 2PC + 2ε等待", "全球多活交互式 SQL 王者"],
              ["普通商用服务器", "✨ 零 2PC! 前置批定序", "极高热点争用吞吐 / 需预知读写集"]
            ]
          },
          trace: (r, c) => {
            const desc = [
              "<b>Percolator / TiDB 架构</b>：无需任何定制硬件，靠高可用 PD 节点每秒百万级批量分配 TSO 单调时间戳，配合标准交互式 SQL（无需预先知道事务会改哪些行），在单地域或同城多中心下性价比极高；仅在跨大洲部署时受限于中心 TSO 往返 RTT。",
              "<b>Google Spanner 架构</b>（注：CockroachDB 用软件混合逻辑时钟 HLC 近似模拟但跨大时钟偏移时需重启读）：依托 TrueTime 硬件将 ε 压到几毫秒内，支持任意复杂交互式 SQL 的同时实现全球外部一致性无锁快照读。",
              "<b>Calvin 确定性架构</b>：把共识放到了事务执行前，省去了持锁期间跨广域网跑 2PC 的漫长阻塞，因此在超高冲突热点账户场景下吞吐惊人！但它有一个苛刻前提：<b>必须在定序前预先确定事务的读写键集合（Read/Write Set，如存储过程或预分析阶段）</b>，不支持边读边由客户端动态决定下一步改哪行的自由交互式长事务。"
            ];
            return {
              highlights: [[0, [[r, 0]], [[r, 0]]]],
              html: desc[r]
            };
          }
        }
      ]
    }
  ];

  window.MOD4_CONFIG = {
    chapters: CHAPTERS,
    nextModule: { title: "05 · 大规模批流分布式计算", href: "../compute/index.html" }
  };
})();
