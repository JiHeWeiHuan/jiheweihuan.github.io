/* ==========================================================================
   模块 05 · 大规模批流分布式计算：GFS、MapReduce、Spark RDD、Flink 与 Ray (6 步)
   ========================================================================== */

(function () {
  const C = window.cite;

  const CHAPTERS = [
    {
      short: "GFS / HDFS 架构",
      title: "分布式文件系统 GFS / HDFS：64MB 大块与控制流数据流解耦",
      formula: "Master 内存元数据 = (文件总大小 ÷ 64 MB) × 64 Bytes  ⟹  1 PB 数据仅占 ~1 GB Master 内存!",
      shape: "单 Master 元数据管控 + ChunkServer 链式网络拓扑流水线写入 3 副本",
      prose: `
        <p>大数据分布式计算的第一块基石，是如何在成千上万台随时可能坏硬盘的廉价机器上存下 PB 级文件。2003 年 Google 发表开山之作 ${C("gfs-2003", "《The Google File System》(SOSP'03)")}（开源实现即 Apache HDFS），做出了两个极具洞察的反传统设计：</p>
        <p>第一，Linux 本地文件系统块大小通常是 <code>4 KB</code>，而 GFS 直接把固定块（Chunk）放大了 16,384 倍设为 <b><code>64 MB</code></b>（HDFS 2.x 默认 <code>128 MB</code>）！这样每个 64MB 大块在 Master 内存中仅需约 <code>64 Bytes</code> 元数据——<b>管理整整 1 PB 的海量数据，单台 Master 内存仅消耗约 1 GB</b>，让客户端缓存一次块位置就能长时间连续读写，彻底消除了 Master 元数据瓶颈。第二，<b>控制流与数据流彻底解耦</b>：客户端写文件时只向 Master 问一次“该写哪 3 台 ChunkServer”，随后把沉重的数据沿着距离最近的网络拓扑<b>链式流水线（Pipelined: Client → S1 → S2 → S3）</b>全速推过去，充分利用每台机器的出向网卡带宽！</p>
      `,
      widgets: () => [
        {
          type: "cluster",
          title: "GFS 控制流与链式数据流水线 + 租约落盘四步解剖",
          sub: "观察为什么客户端绝不把大块数据发给 Master，也不由单点扇出同时发 3 份",
          frames: [
            {
              label: "1. 控制流：询问元数据 (极轻量几十字节)",
              nodes: [
                { name: "Client", icon: "💻", role: "写入客户端", focus: true, kv: [["文件", "log.dat"], ["块号", "Chunk #0"]], detail: "仅向 Master 发送文件名与块偏移下标，请求副本节点列表。" },
                { name: "GFS Master", icon: "🧠", role: "元数据主控", state: "leader", kv: [["块大小", "64 MB"], ["Primary租约", "授 S1 (60s)"]], detail: "在内存中查出 Chunk #0 的 3 个副本 [S1, S2, S3]，授权 S1 为 60 秒租约 Primary。" },
                { name: "S1 (Primary)", icon: "🗄️", role: "主副本", kv: [["缓冲", "空"]], detail: "持有 Primary 写入定序租约。" },
                { name: "S2 / S3", icon: "🗄️", role: "次副本×2", kv: [["缓冲", "空"]], detail: "与 S1 处于相邻机架。" }
              ],
              msgs: [{ text: "🔍 GetChunkLocations(log.dat, idx=0) ↔ 返回 [Primary=S1, S2, S3]", type: "ok" }],
              explain: "第 1 步（轻量控制流）：Client 向 Master 查询块位置并缓存，此后连续写完 64MB 都<b>无需再打扰 Master</b>。"
            },
            {
              label: "2. 数据流：链式拓扑流水线全速推送缓存 (Client→S1→S2→S3)",
              nodes: [
                { name: "Client", icon: "💻", role: "仅发 1 份出网!", focus: true, kv: [["出网流量", "1× 64MB"]], detail: "客户端网卡只需把数据发给离自己最近的副本，无需承受 3 倍上传带宽压力！" },
                { name: "GFS Master", icon: "🧠", role: "旁路零负载", kv: [["数据流量", "0 MB ✨"]], detail: "海量数据完全绕过 Master 直连 ChunkServer，Master 绝不成为带宽瓶颈。" },
                { name: "S1 (Primary)", icon: "🗄️", role: "边收边转 S2", state: "quorum", kv: [["LRU缓存", "已收齐"]], detail: "收到第一个网络包立刻流水线转发给最近的 S2，无需等整块收完再转！" },
                { name: "S2 → S3", icon: "🗄️", role: "链式接力落缓存", state: "quorum", kv: [["LRU缓存", "已收齐"]], detail: "S2 边收边转给 S3，3 台机器内存缓冲几乎同时填满。" }
              ],
              msgs: [{ text: "🚀 链式全双工数据流：Client ⟹ S1 ⟹ S2 ⟹ S3 (写进内存 Buffer)", type: "ok" }],
              explain: "第 2 步（数据推送与写入控制分离）：数据沿网络拓扑做成<b>链式流水线</b>先推入 3 台机器的内存缓冲区，单块传输耗时近似等于仅传 1 台的时间外加极小的流水线启动延迟！"
            },
            {
              label: "3. Primary 定序落盘 + Secondary 确认闭环",
              nodes: [
                { name: "Client", icon: "💻", role: "收到成功 ACK", state: "quorum", kv: [["状态", "写入完成 ✓"]], detail: "收到 Primary 汇总的成功响应；若有任一副本写盘失败，客户端会自动重试。" },
                { name: "GFS Master", icon: "🧠", role: "旁路静默", kv: [["块版本", "v1"]], detail: "定期通过 HeartBeat 巡检副本健康度。" },
                { name: "S1 (Primary)", icon: "👑", role: "分配连续偏移号", state: "leader", focus: true, kv: [["定序", "Offset #104"], ["磁盘", "已落盘 ✓"]], detail: "当多个客户端并发 Record Append 同一文件块时，由 Primary S1 统一拍板字节偏移顺序并下令 S2、S3 按完全相同的偏移写盘！" },
                { name: "S2 / S3", icon: "🗄️", role: "按序刷盘回ACK", state: "quorum", kv: [["偏移", "Offset #104"], ["磁盘", "已落盘 ✓"]], detail: "按 Primary 指定的精确偏移刷盘后向 S1 回复 ACK。" }
              ],
              msgs: [{ text: "✅Client 发 Write 指令 → S1 定序刷盘并令 S2,S3 刷盘 → 汇总 ACK 回 Client", type: "ok" }],
              explain: "第 3 步（定序提交）：数据就位后，Client 发一条极短的 Write 控制令给 <b>Primary S1</b>；S1 决定多客户端并发追加的唯一字节偏移顺序，待 S1、S2、S3 全部按同一偏移落盘后返回成功。"
            }
          ]
        }
      ]
    },

    {
      short: "MapReduce 洗牌矩阵",
      title: "MapReduce：移动计算而非移动数据，一格格算完 Shuffle",
      formula: "Map(k<sub>1</sub>, v<sub>1</sub>) → list(k<sub>2</sub>, v<sub>2</sub>)  ⟹  Partition(hash(k<sub>2</sub>) % R) & Sort  ⟹  Reduce(k<sub>2</sub>, list(v<sub>2</sub>))",
      shape: "3 个输入分片 (Map) × 2 个归约分区 (Reduce) 完整词频 Shuffle 矩阵 + 长尾备份任务",
      prose: `
        <p>数据已经以 64MB 块散落在上千台机器上了，如果把 1 TB 数据全拉到一台中心计算节点处理，光网卡传输就要好几十分钟。2004 年 Jeff Dean 与 Sanjay Ghemawat 发表 ${C("mapreduce-2004", "《MapReduce》(OSDI'04)")}，确立了分布式计算黄金法则——<b>把几 MB 的计算程序调度到存有数据块的那台机器本地去跑（Data Locality）</b>！</p>
        <p>论文 Section 5 记录了载入史册的真实基准测试：在由 <b>1,800 台商用机器</b>（双核 2GHz Xeon, 4GB 内存）组成的集群上，对 10<sup>10</sup> 条 100 字节记录（整整 <b>1 TB 数据</b>）完成分布式全排序，连同启动与三副本落盘全程仅耗时 <b><code>891 秒</code></b>！更绝的是对抗<b>长尾落后节点（Stragglers）</b>的巧思：千台机器里总有几台因为坏盘重试或同机 CPU 抢占慢如蜗牛；当作业接近尾声时，Master 自动为最后几个仍在跑的在途任务在其他空闲节点启动<b>备份任务（Backup Tasks）</b>，谁先跑完用谁——论文实测若关掉备份任务，总耗时将恶化暴增 <b>44%</b>！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "MapReduce 词频统计 + Shuffle 分区洗牌逐格推演",
          sub: "3 台本地 Mapper 处理文档分片，经本地 Combiner 与 hash(word)%2 洗牌送入 2 台 Reducer",
          layout: [0, { fn: "Shuffle & Sort" }, 1],
          inputs: [
            {
              name: "Map + 本地 Combiner 输出",
              note: "3 个数据分片本地统计",
              color: "#2563eb",
              rowLabels: ["Split 0 ('猫 吃 猫')", "Split 1 ('猫 吃 鱼')", "Split 2 ('鱼 吃 鱼')"],
              colLabels: ["'猫' (→R0)", "'吃' (→R1)", "'鱼' (→R0)"],
              data: [
                [2, 1, 0],
                [1, 1, 1],
                [0, 1, 2]
              ]
            },
            {
              name: "分区路由掩码",
              note: "hash(词) mod 2",
              color: "#7c3aed",
              rowLabels: ["'猫'", "'吃'", "'鱼'"],
              colLabels: ["归 Reducer 0", "归 Reducer 1"],
              data: [
                [1, 0],
                [0, 1],
                [1, 0]
              ]
            }
          ],
          output: {
            name: "Reduce 汇总输出 & 网络拉取字节数",
            note: "点任意格查看它从哪几台 Mapper 拉取",
            color: "#16a34a",
            cellSize: "xwide",
            rowLabels: ["Reducer 0 账本", "Reducer 1 账本"],
            colLabels: ["负责的 Key 聚合结果", "合计词频", "跨网拉取来源"],
            data: [
              ["猫:3, 鱼:3", "6 次", "拉取 Split0,1,2 的第1,3列"],
              ["吃:3", "3 次", "拉取 Split0,1,2 的第2列"]
            ]
          },
          trace: (r, c) => {
            if (r === 0) {
              return {
                highlights: [
                  [0, [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]], [[0, 0], [2, 2]]],
                  [1, [[0, 0], [2, 0]], [[0, 0], [2, 0]]]
                ],
                html: `<b>Reducer 0（负责 <code>hash(w)%2 == 0</code> 的键：'猫' 与 '鱼'）</b>：<br>① 先亏得各 Mapper 在本地内存做了预聚合 <b>Combiner</b>（如 Split 0 把两条 <code>('猫',1)</code> 合并成了单条 <code>('猫',2)</code> 写本地磁盘，直接砍半跨机网卡流量）；<br>② Shuffle 阶段 Reducer 0 通过 HTTP 从 3 台 Mapper 拉取第 0 分区文件并做外排归并：<code>'猫' = 2 + 1 + 0 = 3</code>，<code>'鱼' = 0 + 1 + 2 = 3</code>（该分区合计 6 次）。`
              };
            }
            return {
              highlights: [
                [0, [[0, 1], [1, 1], [2, 1]], [[0, 1], [1, 1], [2, 1]]],
                [1, [[1, 1]], [[1, 1]]]
              ],
              html: `<b>Reducer 1（负责 <code>hash(w)%2 == 1</code> 的键：'吃'）</b>：<br>仅拉取 3 台 Mapper 落盘的分区 1 数据块，归约求和：<code>'吃' = 1 (Split0) + 1 (Split1) + 1 (Split2) = 3</code>。全集群 Map 与 Reduce 阶段完全并行互不干扰！`
            };
          }
        }
      ]
    },

    {
      short: "Spark RDD 与血统",
      title: "Apache Spark RDD：宽窄依赖切分与血统（Lineage）免复制容错",
      formula: "窄依赖 (Narrow: 1父分区→≤1子分区，同机流水线)  vs  宽依赖 (Wide: 1父→多子，Shuffle 切 Stage)",
      shape: "UC Berkeley Matei Zaharia NSDI'12 论文：内存迭代提速 20×–100× 的秘密",
      prose: `
        <p>MapReduce 有一个严重制约机器学习与图算法迭代的痛点：每跑完一轮 MapReduce，哪怕下一轮迭代马上还要读同一份中间状态，也必须老老实实把全部结果<b>序列化并写入 HDFS 三副本磁盘</b>，导致 90% 的时间花在磁盘 I/O 与网络复制上。</p>
        <p>那为什么不能直接把中间结果留在内存里？因为<b>千台机器跑内存计算，万一某台机器掉电，内存分片丢了怎么容错</b>？如果每次改内存都走跨网多副本同步，速度又慢回去了！2012 年 UC Berkeley 团队发表荣获最佳论文的 ${C("spark-rdd-2012", "《Spark RDD》(NSDI'12)")} 给出神来之笔：把数据集定义为<b>只读不可变的弹性分布式数据集（RDD）</b>，只允许粗粒度确定性批量算子（<code>map / filter / join / reduceByKey</code>）。这样我们根本不需要为内存中间数据存多份副本，只需用几百字节记下它的<b>血统有向无环图（Lineage DAG：我是从哪个父分片经过哪两个函数算出来的）</b>！平时全速跑在内存里（论文实测 100GB 迭代逻辑回归比 Hadoop 快 <b>20× 以上，内存缓存后最高快达 100×</b>）；万一节点 2 宕机丢了分区 P2，调度器只需顺着 Lineage 仅重算丢失的那 1 个分片即可瞬间恢复！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "RDD DAG 宽窄依赖 Stage 划分与单节点故障血统局部重算",
          sub: "流水线：HDFS 块 → map → filter (Stage 1 内存直通) ⟹ Shuffle(reduceByKey) ⟹ Stage 2",
          layout: [0],
          inputs: [
            {
              name: "DAG 算子依赖链",
              note: "3 个并行分区 P0, P1, P2",
              color: "#4f46e5",
              cellSize: "wide",
              rowLabels: ["Worker 0 (P0)", "Worker 1 (P1 宕机!)", "Worker 2 (P2)"],
              colLabels: ["RDD1: HDFS读", "RDD2: map(窄)", "RDD3: filter(窄)", "RDD4: reduceByKey(宽)"],
              data: [
                ["Block 0", "P0' (内存)", "P0'' (Shuffle写)", "拉取全网归约 K0"],
                ["Block 1", "💥 内存丢失!", "💥 内存丢失!", "💥 节点掉电!"],
                ["Block 2", "P2' (内存)", "P2'' (Shuffle写)", "拉取全网归约 K2"]
              ]
            }
          ],
          output: {
            name: "Spark DAGScheduler 调度与故障恢复决策",
            note: "点击任意格查看为什么这么快",
            color: "#d97706",
            cellSize: "xwide",
            rowLabels: ["窄依赖 (map→filter)", "宽依赖 (reduceByKey)", "Worker 1 掉电恢复开销"],
            colLabels: ["Stage 切分策略", "网络/磁盘开销", "故障重算范围"],
            data: [
              ["合并进同一 Stage 1!", "零网络·纯CPU寄存器流水线", "仅重算丢失的 P1 一条链!"],
              ["切断为新 Stage 2 边界", "Map端落Shuffle文件防全图回退", "拉取幸存P0'',P2''+重算的P1''"],
              [
                { v: "无需多副本写盘!", status: "ok" },
                { v: "仅占总工作量 1/3", status: "ok" },
                { v: "秒级局部血统自愈 ✨", status: "ok" }
              ]
            ]
          },
          trace: (r, c) => {
            const items = [
              "<b>窄依赖（Narrow Dependency：<code>map</code> / <code>filter</code> / 同分区 <code>union</code>）</b>：每个父 RDD 分区最多只被 1 个子 RDD 分区使用！因此 Worker 可以在同一线程内对每一条记录做连续函数调用 <code>filter(map(record))</code>，<b>零落盘、零跨网传输</b>；当 Worker 1 宕机时，只需在替补机器上重读 HDFS Block 1 跑一遍 P1，完全不牵连 P0 和 P2！",
              "<b>宽依赖（Wide Dependency：<code>reduceByKey</code> / 非协同分区 <code>join</code>）</b>：每个父分区的输出会按 Key 散射给所有子分区。Spark 以此作为切分 <b>Stage 1 与 Stage 2 的天然边界</b>，并在 Shuffle 发送端自动把溢出文件持久化到本地磁盘——这样下游 Stage 2 挂掉时只需重拉 Shuffle 文件，无需从头重跑 Stage 1！（对于超长迭代链如 PageRank 跑 100 轮，再定期调 <code>checkpoint()</code> 截断过长的血统链）。",
              "<b>血统（Lineage）容错精髓</b>：用“确定性函数图 + 按需局部重算”替代了“每次内存写都同步复制到 3 台机器”的高昂正常态税负，让无故障常态（99.9% 时间）跑满纯内存带宽！"
            ];
            return {
              highlights: [[0, r === 0 ? [[0, 1], [0, 2], [1, 1], [1, 2]] : [[0, 3], [1, 3], [2, 3]], [[1, r === 0 ? 1 : 3]]]],
              html: items[r]
            };
          }
        }
      ]
    },

    {
      short: "事件时间与水位线",
      title: "流式计算乱序难题：事件时间（Event Time）与 Watermark 水位线",
      formula: "Watermark(t) = maxSeenEventTime − maxOutOfOrderness； 当 Watermark ≥ WindowEnd 时触发窗口关闭",
      shape: "Google Dataflow 模型 (VLDB'15)：解耦「事情发生的时间」与「服务器收到的时间」",
      prose: `
        <p>批处理的数据集是有界的，而物联网传感器、支付流水与点击流是<b>永不结束的无界流（Unbounded Stream）</b>。假如用户上午 <code>10:04:55</code> 在进地铁电梯前点了一笔支付，手机信号断了 20 秒，出电梯后日志在 <code>10:05:15</code> 才送到流处理服务器——按服务器本地收到时间（Processing Time）算，它会被错分进 <code>[10:05, 10:06)</code> 窗口；想算准真实的每分钟营收，必须按日志自带的<b>事件时间（Event Time）</b>统计！</p>
        <p>可网络延迟没有硬上限，系统到底该等多久才能拍板说“<code>[10:00, 10:05)</code> 这个 5 分钟窗口的数据已经到齐、可以输出报表了”？2015 年 Google 团队在 ${C("dataflow-2015", "《The Dataflow Model》(VLDB'15)")} 中将其抽象为单调递增的逻辑进度尺——<b>水位线（Watermark）</b>：当流里流过一条时间戳为 <i>W</i> 的水位线时，意味着系统断言“事件时间早于 <i>W</i> 的消息大概率都已到达”。最常用的有界乱序生成公式是 <code>W = 当前见过的最大事件时间 − 允许容忍乱序阈值 Δ</code>；即便真有极端迟到超过 Δ 的掉队数据，还可配合 <code>allowedLateness</code> 触发窗口增量修正或导入侧输出流（Side Output）兜底，一举实现流批语义大一统。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "乱序事件流的水位线推进与窗口触发逐包推演",
          sub: "统计窗口 [0s, 10s)，设容忍最大乱序度 Δ = 3s，公式 W = max(EventTime) − 3s",
          layout: [0],
          inputs: [
            {
              name: "依次到达服务器的 5 条乱序数据包",
              note: "按到达先后排列",
              color: "#2563eb",
              cellSize: "wide",
              rowLabels: ["事件时间 e_ts"],
              colLabels: ["包1: t=7s", "包2: t=12s", "包3: t=9s(乱序!)", "包4: t=14s", "包5: t=8s(超迟!)"],
              data: [["7s", "12s", "9s", "14s", "8s"]]
            }
          ],
          output: {
            name: "水位线 W 更新与 [0s, 10s) 窗口状态",
            note: "当 W ≥ 10s 时触发窗口结算!",
            color: "#0d9488",
            cellSize: "xwide",
            rowLabels: ["当前 max(e_ts)", "水位线 W = max−3s", "[0, 10s) 窗口动作"],
            colLabels: ["收包1 (7s)", "收包2 (12s)", "收包3 (9s)", "收包4 (14s)", "收包5 (8s)"],
            data: [
              ["7s", "12s", "12s (不变)", "14s", "14s (不变)"],
              ["4s", "9s (<10s)", "9s (<10s)", "11s (≥10s!) ✨", "11s"],
              [
                "入窗 [7] (攒1条)",
                "12s入下窗; 本窗仍开",
                "✅ 乱序9s成功赶上!",
                "🔔 触发结算 [7, 9]!",
                "⚠️ 迟到包→侧输出/修正"
              ]
            ]
          },
          trace: (r, c) => {
            const steps = [
              "<b>到达第 1 包 (e_ts = 7s)</b>：落入 <code>[0, 10s)</code> 窗口缓冲；当前最大事件时间 <code>7s</code>，水位线 <code>W = 7 − 3 = 4s &lt; 10s</code>，窗口继续等待。",
              "<b>到达第 2 包 (e_ts = 12s)</b>：虽然 12s 已经属于下一个窗口 <code>[10s, 20s)</code>，但算出的水位线 <code>W = 12 − 3 = 9s</code> 仍小于 <code>10s</code>！系统预判可能还有 9s 左右的乱序包在路上，<b>克制住不关窗</b>！",
              "<b>到达第 3 包 (e_ts = 9s，乱序迟到 3s)</b>：多亏上一步 Δ=3s 的宽限，<code>[0, 10s)</code> 窗口还没关！<code>9s</code> 顺利归队进入本窗口（缓冲变为 <code>[7s, 9s]</code>），水位线保持单调不退仍为 <code>9s</code>。",
              "<b>到达第 4 包 (e_ts = 14s) · 窗口触发点</b>：最大事件时间推至 <code>14s</code>，水位线跃升为 <code>W = 14 − 3 = 11s ≥ 窗口右边界 10s</code>！系统立即触发 <code>[0, 10s)</code> 窗口聚合计算，输出准确结果 <code>[7s, 9s]</code>！",
              "<b>到达第 5 包 (e_ts = 8s，严重迟到 6s &gt; Δ)</b>：此时水位线早已越过 10s（<code>W=11s</code>）。若未配额外延迟容忍则路由至 <b>Side Output（侧输出死信流）</b>报警或异步对账；若配置了 <code>allowedLateness(5s)</code> 则触发一次窗口撤回/更新修正（Retraction）！"
            ];
            return {
              highlights: [[0, [[0, c]], [[0, c]]]],
              html: steps[c]
            };
          }
        }
      ]
    },

    {
      short: "Flink 异步屏障快照",
      title: "Apache Flink 精确一次（Exactly-Once）：异步屏障快照 ABS",
      formula: "数据源周期注入 Barrier(n) 随记录有序流动  ⟹  双流算子 Barrier 对齐 + RocksDB 异步写状态快照",
      shape: "将模块一 Chandy-Lamport 全局快照无缝落地到高吞吐无环流图 (Carbone et al. 2015)",
      prose: `
        <p>在每秒处理数百万条支付流的有状态流引擎里，如果某台算子机器突然宕机重启，怎样做到每条记录对累加器的影响<b>既不漏算（At-Least-Once 之上）、也绝不重复多算一次（端到端 Exactly-Once）</b>？</p>
        <p>${C("flink-abs-2015", "Apache Flink 的异步屏障快照 (ABS, 2015)")} 直接继承了我们在模块一学过的 ${C("chandy-lamport-1985", "Chandy-Lamport 算法")}，并利用流计算有向无环图（DAG）特性把它化简到了极致：JobManager 周期性通知所有 Kafka Source 算子把当下的消费偏移量记下来，同时向数据流中插入一个特殊路标 <b><code>Checkpoint Barrier #n</code></b>。当下游多输入算子（如双流合流或 KeyBy 聚合）先从快通道 1 收到 <code>Barrier #n</code> 时，只需把快通道 1 后续提前赶到的属于第 <code>n+1</code> 纪元的数据暂存在输入缓冲里不提前改变算子状态（<b>Barrier Alignment 屏障对齐</b>；在严重反压下还可选 Unaligned Checkpoint 直接连缓冲一起快拍），等慢通道 2 的 <code>Barrier #n</code> 一到齐，瞬间对内存/RocksDB 状态做写时复制（Copy-on-Write）后台异步上传远端存储，同时向下游发出 <code>Barrier #n</code>！宕机恢复时，全图只需把 Kafka Offset 与所有算子状态一起回拨到最近一次完成的 <code>#n</code> 号快照重放，哪怕中途死机十次，最终账目也与从未死机过<b>一模一样</b>！</p>
      `,
      widgets: () => [
        {
          type: "cluster",
          title: "Flink 双输入算子 Barrier 对齐与无停顿状态快拍推演",
          sub: "观察快慢两条输入流如何在不停止上游发包的情况下切出干净的纪元边界",
          frames: [
            {
              label: "1. Source 记下 Offset 并注入屏障 ┃#1┃",
              nodes: [
                { name: "Source A (快流)", icon: "⚡", role: "Kafka 分区0", state: "quorum", kv: [["Offset", "1050"], ["发出", "┃Barrier #1┃"]], detail: "将 Kafka 分区 0 的消费位置 1050 记入快照元数据，紧接着向流里注入 ┃Barrier #1┃。" },
                { name: "Source B (慢流)", icon: "🐢", role: "Kafka 分区1", state: "quorum", kv: [["Offset", "820"], ["发出", "┃Barrier #1┃"]], detail: "记下 Offset=820 并发出 ┃Barrier #1┃，但前面还有两条 #1 纪元旧消息 b1, b2 在排队。" },
                { name: "Stateful Sum", icon: "🧮", role: "有状态聚合算子", kv: [["当前累加", "sum = 100"], ["对齐缓冲", "空"]], detail: "同时接收 A、B 两条流并维护精确状态。" }
              ],
              msgs: [
                { text: "通道A: [a2(新纪元)] → ┃Barrier #1┃ → (即将先到!)", type: "ok" },
                { text: "通道B: ┃Barrier #1┃ → [b2] → [b1] (旧纪元在途)", type: "warn" }
              ],
              explain: "T1 时刻：两个数据源各自定格消费偏移并注入 <code>┃Barrier #1┃</code>，把无界流切分为「快照 #1 之前」与「快照 #1 之后」两个楚河汉界。"
            },
            {
              label: "2. 快流 A 的 ┃#1┃ 先到 → 暂存快流新数据，专等慢流 B 的旧数据算完！",
              nodes: [
                { name: "Source A (快流)", icon: "⚡", role: "照常吐新数据", kv: [["发送中", "a2(+50), a3"]], detail: "上游无需停机，继续往下游发快照后的新纪元记录 a2。" },
                { name: "Source B (慢流)", icon: "🐢", role: "输送尾包中", kv: [["在途", "b1(+10), b2(+20)"]], detail: "属于快照 #1 内部的尾包 b1, b2 正在进入聚合算子。" },
                { name: "Stateful Sum", icon: "🛡️", role: "屏障对齐中…", state: "leader", focus: true, kv: [["实时状态", "100+10+20=130"], ["A侧暂存箱", "[a2(+50)]"]], detail: "因为 A 的 ┃#1┃ 已到而 B 的 ┃#1┃ 未到：来自 A 的 a2(+50) 属于未来纪元，先搁进内存对齐缓冲绝不混入当前 sum；来自 B 的 b1(+10)、b2(+20) 属于本纪元，照常累加进 sum=130！" }
              ],
              msgs: [{ text: "⏸️ 通道 A 新纪元记录 [a2(+50)] 被暂存隔离，等待通道 B ┃Barrier #1┃ 会师", type: "warn" }],
              explain: "T2 时刻（<b>对齐精髓</b>）：快通道 A 的屏障先到，算子把紧随其后的未来数据 <code>a2(+50)</code> 暂存起来不污染当前账本，同时继续把慢通道 B 屏障前的本纪元尾包 <code>b1(+10), b2(+20)</code> 算进状态（<code>sum = 130</code>）。"
            },
            {
              label: "3. 慢流 B 的 ┃#1┃ 到齐会师 → 瞬间定格快照 sum=130 并泄洪缓冲！",
              nodes: [
                { name: "Source A", icon: "⚡", role: "运行中", kv: [["Offset快照", "1050 ✓"]], detail: "已上报 JobManager。" },
                { name: "Source B", icon: "🐢", role: "运行中", kv: [["Offset快照", "820 ✓"]], detail: "已上报 JobManager。" },
                { name: "Stateful Sum", icon: "🎉", role: "异步上传快照#1", state: "quorum", focus: true, kv: [["📸快照#1", "sum = 130 ✓"], ["新实时态", "130+50 = 180"]], detail: "双流 ┃#1┃ 会师瞬间：Copy-on-Write 定格快照 sum=130 交后台线程异步写 S3/HDFS，主线程立刻向下游发出 ┃#1┃ 并把刚才暂存的 a2(+50) 消化掉（sum 变为 180），业务几乎零卡顿！" }
              ],
              msgs: [{ text: "✅ 异步持久化 Checkpoint #1: {OffA:1050, OffB:820, Sum:130} —— 端到端 Exactly-Once!", type: "ok" }],
              explain: "T3 时刻：双流屏障会师！算子瞬间拍下纯净的一致割集 <code>sum = 130</code> 异步上传，紧接着释放暂存区的 <code>a2(+50)</code> 继续狂奔（若配合下游两阶段提交事务 Sink 如 Kafka Transaction，即达成端到端 100% 精确一次）。"
            }
          ]
        }
      ]
    },

    {
      short: "Ray 动态 AI 调度",
      title: "从大数据到 AI 原生运行时：Ray 动态 Task 与有状态 Actor",
      formula: "Spark/Flink (静态粗粒度同构 DAG)  ⟶  Ray (动态嵌套无状态 Task + 有状态 GPU Actor + 共享内存对象存储)",
      shape: "UC Berkeley RISELab 继 Spark 之后的下一代 AI 分布式底座 (OSDI'18)",
      prose: `
        <p>为什么发明了 Spark 的 UC Berkeley 实验室，在 2018 年又重新设计了 ${C("ray-2018", "《Ray》(OSDI'18)")}？因为现代 AI 负载（强化学习仿真、大模型 RLHF 后训练中的异构 Actor/Critic/Reward/Reference 四模型协同、vLLM 多机流水线推理、超参搜索）打破了传统大数据的两个基本假设：① 计算图不再是运行前画好的静态宽窄依赖表，而是运行中根据上一轮得分<b>动态递归派生出成千上万个细粒度毫秒级子任务</b>；② 大量任务必须绑定在<b>有状态的异构硬件（常驻显存里加载好 70B 权重的 GPU 进程）</b>上反复调用！</p>
        <p>Ray 用极简的两大原语统一了天下：<code>@ray.remote</code> 修饰普通函数就是无状态并行 <b>Task</b>（返回立即可传递的 <code>ObjectRef</code> 期约句柄），修饰类就是常驻显存的有状态 <b>Actor</b>。架构上把所有控制状态收归高可用<b>全局控制存储（GCS）</b>，每台机器配备自底向上的本地调度器（优先在本地直接派发，不够再上报全局）与零拷贝共享内存对象存储（Plasma），轻松支撑每秒百万级动态任务调度！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "四代大规模分布式计算引擎架构范式全景对照",
          sub: "点击任意单元格查看从离线批处理到大模型分布式运行时的演进脉络",
          layout: [0],
          inputs: [
            {
              name: "四代代表引擎",
              note: "2004 → 今",
              color: "#16a34a",
              cellSize: "wide",
              rowLabels: ["MapReduce (OSDI'04)", "Spark (NSDI'12)", "Flink (VLDB'15)", "Ray (OSDI'18)"],
              colLabels: ["核心状态抽象"],
              data: [
                ["HDFS 磁盘键值对"],
                ["不可变内存分区 RDD"],
                ["常驻可变流算子 State"],
                ["ObjectRef + GPU Actor"]
              ]
            }
          ],
          output: {
            name: "调度粒度、容错机制与最佳战场",
            note: "点任意格查看架构师选型精要",
            color: "#2563eb",
            cellSize: "xwide",
            rowLabels: ["Hadoop MapReduce", "Apache Spark", "Apache Flink", "Ray (AI Runtime)"],
            colLabels: ["计算图与延迟量级", "核心容错武器", "最核心统治场景"],
            data: [
              ["静态两阶段 (分钟~小时)", "中间落盘 + 重跑 Task", "超大规模离线冷数据归档洗牌"],
              ["静态 Stage DAG (秒~分钟)", "RDD 血统图局部重算", "离线数仓 ETL / 宽表 SQL 联机分析"],
              ["常驻流水线图 (毫秒级)", "异步屏障快照 (ABS)", "实时风控、监控大屏与流批一体"],
              ["动态递归异构图 (亚毫秒)", "对象血统重算 + Actor检查点", "LLM 分布式数据清洗/RLHF/多机推理"]
            ]
          },
          trace: (r, c) => {
            const texts = [
              "<b>MapReduce (2004)</b>：开创了商用集群本地化移动计算与自动抗长尾容错先河，但死板的『一轮 Map + 一轮 Reduce 必刷分布式磁盘』让多轮迭代算法步履维艰。",
              "<b>Apache Spark (2012)</b>：以不可变 RDD 与窄/宽依赖 DAG 将多步运算融合在内存中流水线狂奔，靠 Lineage 血统在零复制成本下兜住节点故障，至今仍是 PB 级数据湖仓批处理与交互式 SQL 分析的中流砥柱。",
              "<b>Apache Flink (2015)</b>：把“无界流”奉为一等公民（批只是流的有界特例），常驻算子不动、数据流过算子，用 Watermark 驯服乱序事件时间，用 Chandy-Lamport 异步屏障快照实现毫秒级低延迟下的端到端 Exactly-Once。",
              "<b>Ray (2018)</b>：打破大数据引擎“所有分区同构同步推进”的枷锁，允许 CPU 数据预处理进程、GPU 推理 Rollout Actor 与训练 Trainer Actor 在同一集群内以 <code>ObjectRef</code> 零拷贝异步编排，成为连接传统分布式系统与下一章<b>大模型分布式并行训练</b>的最佳桥梁！"
            ];
            return {
              highlights: [[0, [[r, 0]], [[r, 0]]]],
              html: texts[r]
            };
          }
        }
      ]
    }
  ];

  window.MOD5_CONFIG = {
    chapters: CHAPTERS,
    nextModule: { title: "06 · 大模型分布式并行计算", href: "../llm-parallel/index.html" }
  };
})();
