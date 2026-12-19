/* ==========================================================================
   Authoritative Academic & Industrial Reference Registry (references.js)
   100% Real Papers, Textbooks, RFCs & Hardware Whitepapers with Direct URLs
   ========================================================================== */

window.DIST_REFS = {
  "lamport-1978": {
    tag: "CACM'78",
    venue: "Communications of the ACM, Vol. 21, No. 7",
    year: "1978",
    title: "Time, Clocks, and the Ordering of Events in a Distributed System",
    authors: "Leslie Lamport (SRI International)",
    fact: "定义了分布式系统偏序关系 Happens-Before (a → b) 与逻辑时钟条件：若 a → b 则 C(a) < C(b)，反之不成立（需向量时钟才能充要判定并发）。",
    url: "https://lamport.azurewebsites.net/pubs/time-clocks.pdf"
  },
  "ntp-rfc5905": {
    tag: "RFC5905",
    venue: "IETF Standards Track RFC 5905",
    year: "2010",
    title: "Network Time Protocol Version 4: Protocol and Algorithms Specification",
    authors: "David L. Mills, J. Martin, J. Burbank, W. Kasch",
    fact: "标准四时间戳公式：往返网络传播延迟 δ = (T4 − T1) − (T3 − T2)，客户端相对于服务端时钟偏移估计值 θ = [(T2 − T1) + (T3 − T4)] / 2；石英晶振典型漂移率为 10–50 ppm（每天 0.86–4.3 秒）。",
    url: "https://datatracker.ietf.org/doc/html/rfc5905"
  },
  "fidge-mattern-1988": {
    tag: "WDAG'88",
    venue: "Parallel and Distributed Algorithms / ACSC",
    year: "1988",
    title: "Virtual Time and Global States of Distributed Systems",
    authors: "Friedemann Mattern & Colin J. Fidge",
    fact: "提出长度为 N 的向量时钟 V：事件因果偏序满足 a → b 当且仅当 V(a) < V(b)（充要条件）；若既非 V(a) ≤ V(b) 亦非 V(b) ≤ V(a)，则两事件严格并发 a ∥ b。",
    url: "https://courses.cs.washington.edu/courses/cse552/15sp/papers/mattern88virtual.pdf"
  },
  "chandy-lamport-1985": {
    tag: "TOCS'85",
    venue: "ACM Transactions on Computer Systems, 3(1), 63–75",
    year: "1985",
    title: "Distributed Snapshots: Determining Global States of Distributed Systems",
    authors: "K. Mani Chandy & Leslie Lamport",
    fact: "无需暂停系统（Stop-the-World），依靠在 FIFO 信道上传播 Marker 控制消息记录节点本地状态与传输中消息，即可捕获满足因果一致割集（Consistent Cut）的全局快照；这也是 Apache Flink 异步屏障快照的理论源头。",
    url: "https://lamport.azurewebsites.net/pubs/chandy.pdf"
  },
  "dean-latency": {
    tag: "Stanford'12",
    venue: " Jeff Dean Google Talks & UC Berkeley Interactive Latency Benchmarks",
    year: "2012",
    title: "Latency Numbers Every Programmer Should Know",
    authors: "Jeff Dean & Peter Norvig / Colin Scott",
    fact: "经典真实延迟量级：L1 Cache 约 0.5–1 ns，主存 DRAM 约 100 ns，机房内千兆/万兆网络单次往返 RTT 约 500 μs (0.5 ms)，跨洲（美西 CA → 欧洲 NL）光纤往返 RTT 约 150 ms（相差近 8 个数量级）。",
    url: "https://colin-scott.github.io/personal_website/research/interactive_latency.html"
  },
  "ddia-kleppmann": {
    tag: "DDIA'17",
    venue: "O'Reilly Media (ISBN 978-1449373320)",
    year: "2017",
    title: "Designing Data-Intensive Applications",
    authors: "Martin Kleppmann (University of Cambridge)",
    fact: "第 5–9 章系统梳理了单主/多主/无主复制、Fencing Token 防脑裂机制（Ch.8 p.304）、快照隔离写偏序（Write Skew, Ch.7）以及线性一致性与共识的等价性。",
    url: "https://dataintensive.net/"
  },
  "mit-65840": {
    tag: "MIT-6.5840",
    venue: "MIT CSAIL Graduate Course (formerly 6.824)",
    year: "2024",
    title: "MIT 6.5840: Distributed Computer Systems Engineering",
    authors: "Robert Morris & Frans Kaashoek",
    fact: "国际公认最经典的分布式系统工程课，涵盖 MapReduce、GFS、Raft 共识容错 KV、分片事务（ShardKV）、Spanner 与 FaRM 等全套实验与讲义。",
    url: "https://pdos.csail.mit.edu/6.824/schedule.html"
  },
  "dynamo-2007": {
    tag: "SOSP'07",
    venue: "21st ACM Symposium on Operating Systems Principles",
    year: "2007",
    title: "Dynamo: Amazon's Highly Available Key-value Store",
    authors: "Giuseppe DeCandia, Werner Vogels et al. (Amazon)",
    fact: "无主复制开山之作：采用一致性哈希、Sloppy Quorum (W + R > N) 与向量时钟冲突检测；生产常用配置 (N=3, R=2, W=2)，服务 SLA 严控在 P99.9 延迟 < 300 ms（Section 2.1 & Section 6）。",
    url: "https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf"
  },
  "linearizability-1990": {
    tag: "TOPLAS'90",
    venue: "ACM Transactions on Programming Languages and Systems, 12(3)",
    year: "1990",
    title: "Linearizability: A Correctness Condition for Concurrent Objects",
    authors: "Maurice P. Herlihy & Jeannette M. Wing (CMU)",
    fact: "线性一致性（强一致性）要求每个读写操作在其调用（Invocation）与响应（Response）之间的某个实时瞬时点原子生效；且一旦某读操作返回新值，后续所有按物理时间发生的读操作绝不能返回旧值。",
    url: "https://cs.brown.edu/~mph/HerlihyW90/p463-herlihy.pdf"
  },
  "crdt-2011": {
    tag: "SSS'11",
    venue: "13th International Symposium on Stabilization, Safety, and Security of Distributed Systems",
    year: "2011",
    title: "Conflict-Free Replicated Data Types",
    authors: "Marc Shapiro, Nuno Preguiça, Carlos Baquero, Marek Zawirski",
    fact: "证明当状态合并算子 ⊔ 构成满足交换律、结合律与幂等律的半格（Join-Semilattice）时，无需任何跨节点共识协调，副本即可数学保证强最终一致性（SEC）。",
    url: "https://inria.hal.science/inria-00609399v1/document"
  },
  "cap-gilbert-lynch": {
    tag: "SIGACT'02",
    venue: "ACM SIGACT News, 33(2), 51–59",
    year: "2002",
    title: "Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services",
    authors: "Seth Gilbert & Nancy Lynch (MIT)",
    fact: "对 Eric Brewer 2000 年 PODC 猜想给出严格形式化证明：在异步网络发生分区（P）时，任何分布式读写存储不可能同时保证原子线性一致性（C）与所有非故障节点 100% 响应可用性（A）。",
    url: "https://users.ece.cmu.edu/~adrian/731-sp04/readings/GL-cap.pdf"
  },
  "pacelc-2012": {
    tag: "IEEE'12",
    venue: "IEEE Computer, Vol. 45, No. 2, pp. 37–42",
    year: "2012",
    title: "Consistency Tradeoffs in Modern Distributed Database System Design: CAP is Only Part of the Story",
    authors: "Daniel J. Abadi (Yale University)",
    fact: "补完 CAP 的盲区：即便无网络分区（Else），分布式系统仍必须在低延迟（Latency）与强一致性（Consistency）之间做权衡；例如 Spanner 属于 PC/EC，Dynamo 默认属于 PA/EL。",
    url: "https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf"
  },
  "flp-1985": {
    tag: "JACM'85",
    venue: "Journal of the ACM, Vol. 32, No. 2, pp. 374–382",
    year: "1985",
    title: "Impossibility of Distributed Consensus with One Faulty Process",
    authors: "Michael J. Fischer, Nancy A. Lynch, Michael S. Paterson",
    fact: "分布式计算基石定理（获 Dijkstra 奖）：在完全异步网络模型下，哪怕最多只有 1 个进程可能发生非拜占庭宕机（Crash），也不存在任何确定性共识算法能同时保证安全性（Safety）与活性（Liveness / 必然终止）。工程上通过随机化超时（如 Raft）或部分同步假设绕过。",
    url: "https://groups.csail.mit.edu/tds/papers/Lynch/jacm85.pdf"
  },
  "pbft-1999": {
    tag: "OSDI'99",
    venue: "3rd USENIX Symposium on Operating Systems Design and Implementation",
    year: "1999",
    title: "Practical Byzantine Fault Tolerance",
    authors: "Miguel Castro & Barbara Liskov (MIT)",
    fact: "当节点可能伪造、篡改或恶意共谋（拜占庭故障）时，容忍 f 个恶意节点至少需要 N ≥ 3f + 1 个副本（两个 2f+1 多数派交集至少含 f+1 个节点，保证至少 1 个诚实节点见证），而普通宕机容错（CFT，如 Raft/Paxos）仅需 N ≥ 2f + 1。",
    url: "https://pmg.csail.mit.edu/papers/osdi99.pdf"
  },
  "raft-2014": {
    tag: "ATC'14",
    venue: "2014 USENIX Annual Technical Conference, pp. 305–319",
    year: "2014",
    title: "In Search of an Understandable Consensus Algorithm (Extended Version)",
    authors: "Diego Ongaro & John Ousterhout (Stanford University)",
    fact: "Section 5.6 给出可用性时序不等式：broadcastTime (0.5ms–20ms) ≪ electionTimeout (150ms–300ms) ≪ MTBF；Section 5.4.2（Figure 8）证明新 Leader 绝不能靠统计副本数直接提交旧 Term 日志，必须先在当前 Term 提交至少一条日志以间接提交前置日志。",
    url: "https://raft.github.io/raft.pdf"
  },
  "consistent-hashing-1997": {
    tag: "STOC'97",
    venue: "29th Annual ACM Symposium on Theory of Computing, pp. 654–663",
    year: "1997",
    title: "Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web",
    authors: "David Karger, Eric Lehman, Tom Leighton et al. (MIT)",
    fact: "将哈希空间组织为 [0, 2^32 - 1] 闭环：当节点数从 N 扩缩至 N±1 时，仅需迁移约 K/N 的键（传统取模 hash(k) % N 会导致接近 100% 键失效）；引入 O(log N) 级虚拟节点（Virtual Nodes）可将负载标准差压低至 5%–10% 以内。",
    url: "https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf"
  },
  "gray-2pc-1978": {
    tag: "LNCS'78",
    venue: "Operating Systems: An Advanced Course, Springer LNCS Vol. 60",
    year: "1978",
    title: "Notes on Data Base Operating Systems",
    authors: "Jim Gray (IBM Research, Turing Award Laureate)",
    fact: "提出两阶段提交（2PC）原子提交协议：Phase 1（Prepare 落盘 Redo/Undo 日志并锁定资源）与 Phase 2（Commit/Abort）；致命缺陷在于协调者在参与者投出 Yes 后宕机时，参与者处于 In-Doubt 状态，必须一直持有锁阻塞直至协调者恢复。",
    url: "https://jimgray.azurewebsites.net/papers/NotesOnDBOS.pdf"
  },
  "percolator-2010": {
    tag: "OSDI'10",
    venue: "9th USENIX Symposium on Operating Systems Design and Implementation",
    year: "2010",
    title: "Large-scale Incremental Processing Using Distributed Transactions and Notifications",
    authors: "Daniel Peng & Frank Dabek (Google)",
    fact: "在无跨行事务的 Bigtable 之上构建分布式 ACID 快照隔离事务：从写集合任选一个 Primary Lock 作为提交锚点，Prewrite 阶段锁定所有键，Commit 阶段仅原子翻转 Primary Lock 为 Write 记录即可去中心化容错（TiDB 事务模型核心原型）。",
    url: "https://research.google/pubs/large-scale-incremental-processing-using-distributed-transactions-and-notifications/"
  },
  "spanner-2012": {
    tag: "OSDI'12",
    venue: "10th USENIX Symposium on Operating Systems Design and Implementation",
    year: "2012",
    title: "Spanner: Google's Globally-Distributed Database",
    authors: "James C. Corbett, Jeffrey Dean, Michael Epstein et al. (Google)",
    fact: "利用数据中心内 GPS 接收机 + 铷原子钟提供 TrueTime API TT.now() = [earliest, latest]，生产环境误差上界 ε 通常保持在 1 ms ~ 7 ms（Section 5.3）；读写事务分配时间戳 s = TT.now().latest 并执行 Commit Wait 直到 TT.now().earliest > s（平均等待约 2ε），实现全球外部一致性（线性一致快照读完全无锁）。",
    url: "https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf"
  },
  "calvin-2012": {
    tag: "SIGMOD'12",
    venue: "ACM SIGMOD International Conference on Management of Data, pp. 1–12",
    year: "2012",
    title: "Calvin: Fast Distributed Transactions for Partitioned Database Systems",
    authors: "Alexander Thomson, Thaddeus Diamond, Daniel J. Abadi (Yale)",
    fact: "确定性数据库代表作：在事务执行前先通过共识定序层（Sequencer）确立全局确定性执行顺序，从而在执行期彻底消除两阶段提交（2PC）的网络往返锁等待。",
    url: "https://cs.yale.edu/homes/thomson/publications/calvin-sigmod12.pdf"
  },
  "gfs-2003": {
    tag: "SOSP'03",
    venue: "19th ACM Symposium on Operating Systems Principles, pp. 29–43",
    year: "2003",
    title: "The Google File System",
    authors: "Sanjay Ghemawat, Howard Gobioff, Shun-Tak Leung (Google)",
    fact: "针对大文件顺序追加设计：默认固定 Chunk 大小为 64 MB（大幅缩减单 Master 内存元数据，每 64MB 块仅占 64 Bytes 元数据），默认 3 副本存储，并创新性地将控制流（Master 租约授权 Primary）与链式流水线数据流解耦。",
    url: "https://static.googleusercontent.com/media/research.google.com/en//archive/gfs-sosp2003.pdf"
  },
  "mapreduce-2004": {
    tag: "OSDI'04",
    venue: "6th Symposium on Operating Systems Design and Implementation, pp. 137–150",
    year: "2004",
    title: "MapReduce: Simplified Data Processing on Large Clusters",
    authors: "Jeffrey Dean & Sanjay Ghemawat (Google)",
    fact: "移动计算而非移动数据：Section 5 实测在 1,800 台商用机器（双核 2GHz Xeon, 4GB RAM）集群上，对 10^10 条 100 字节记录（共 1 TB 数据）执行分布式排序（TeraSort），包含启动与落盘全流程耗时仅 891 秒，开启备份任务（Backup Tasks）对抗长尾落后节点（Stragglers），若关闭备份任务耗时将暴增 44%。",
    url: "https://static.googleusercontent.com/media/research.google.com/en//archive/mapreduce-osdi04.pdf"
  },
  "spark-rdd-2012": {
    tag: "NSDI'12",
    venue: "9th USENIX Symposium on Networked Systems Design and Implementation",
    year: "2012",
    title: "Resilient Distributed Datasets: A Fault-Tolerant Abstraction for In-Memory Cluster Computing",
    authors: "Matei Zaharia, Mosharaf Chowdhury, Ion Stoica et al. (UC Berkeley)",
    fact: "区分窄依赖（Narrow，流水线内存计算）与宽依赖（Wide，跨节点 Shuffle 切分 Stage），通过记录只读分区粗粒度转换血统图（Lineage）替代昂贵的多副本写盘容错；论文实测在 100 GB 迭代机器学习任务上比 Hadoop MapReduce 快 20× 以上（内存驻留迭代最高达 100×）。",
    url: "https://www.usenix.org/system/files/conference/nsdi12/nsdi12-final138.pdf"
  },
  "dataflow-2015": {
    tag: "VLDB'15",
    venue: "Proceedings of the VLDB Endowment, Vol. 8, No. 12, pp. 1792–1803",
    year: "2015",
    title: "The Dataflow Model: A Practical Approach to Balancing Correctness, Latency, and Cost in Massive-Scale, Unbounded, Out-of-Order Data Processing",
    authors: "Tyler Akidau, Robert Bradshaw et al. (Google)",
    fact: "严格分离事件时间（Event Time）与处理时间（Processing Time），提出水位线（Watermark）、窗口（Windowing）、触发器（Trigger）与迟到累积修正四维流批统一语义。",
    url: "https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf"
  },
  "flink-abs-2015": {
    tag: "arXiv'15",
    venue: "arXiv:1506.08603 / VLDB Lightweight Asynchronous Snapshots",
    year: "2015",
    title: "Lightweight Asynchronous Snapshots for Distributed Dataflows",
    authors: "Paris Carbone, Gyula Fóra, Stephan Ewen, Seif Haridi, Kostas Tzoumas",
    fact: "将 Chandy-Lamport 快照算法改造为无环流图的异步屏障快照（ABS）：数据源注入 Checkpoint Barrier 随数据流推进，多输入算子执行屏障对齐（或非对齐快照），在不中断流式吞吐的前提下达成端到端精确一次（Exactly-Once）状态一致性。",
    url: "https://arxiv.org/pdf/1506.08603"
  },
  "ray-2018": {
    tag: "OSDI'18",
    venue: "13th USENIX Symposium on Operating Systems Design and Implementation",
    year: "2018",
    title: "Ray: A Distributed Framework for Emerging AI Applications",
    authors: "Philipp Moritz, Robert Nishihara, Stephanie Wang, Ion Stoica et al. (UC Berkeley RISELab)",
    fact: "统一无状态 Task 与有状态 Actor 动态计算图，依托全局控制存储（GCS）与每节点共享内存对象存储（Plasma），支持每秒百万级毫秒低延迟动态任务调度，现已成为 RLHF / vLLM 多机推理的核心分布式底座。",
    url: "https://www.usenix.org/system/files/osdi18-moritz.pdf"
  },
  "ring-allreduce-2009": {
    tag: "JPDC'09",
    venue: "Journal of Parallel and Distributed Computing, 69(2), 117–124",
    year: "2009",
    title: "Bandwidth Optimal All-reduce Algorithms for Clusters of Workstations",
    authors: "Pitch Patarasuk & Xin Yuan (Florida State University)",
    fact: "N 张卡对大小 K 字节梯度做逻辑环切分（每块 K/N）：经 N−1 步 Scatter-Reduce 与 N−1 步 AllGather，每张卡总发送字节数精确等于 2·(N−1)/N · K；当卡数 N 增大时，单卡通信量恒定收敛于 2K（与集群规模无关，达成理论带宽最优上界）。",
    url: "https://www.cs.fsu.edu/~xyuan/paper/09jpdc.pdf"
  },
  "zero-2020": {
    tag: "SC'20",
    venue: "ACM/IEEE Supercomputing Conference (SC20), Article 20",
    year: "2020",
    title: "ZeRO: Memory Optimizations Toward Training Trillion Parameter Models",
    authors: "Samyam Rajbhandari, Jeff Rasley, Olatunji Ruwase, Yuxiong He (Microsoft DeepSpeed)",
    fact: "Section 3 精确显存账本：FP16/BF16 混合精度 + Adam 优化器下，参数量为 Ψ 的模型静态显存为 2Ψ (FP16 参数) + 2Ψ (FP16 梯度) + 12Ψ (FP32 主副本 4Ψ + Momentum 4Ψ + Variance 4Ψ) = 16Ψ 字节（7B 模型即 112 GB）；N_d 路数据并行下，ZeRO-1 切优化器降至 (4 + 12/N_d)Ψ，ZeRO-2 切梯度降至 (2 + 14/N_d)Ψ，ZeRO-3 全切降至 16Ψ/N_d（通信量仅从 2Ψ 增至 3Ψ）。",
    url: "https://arxiv.org/pdf/1910.02054"
  },
  "megatron-lm-2019": {
    tag: "arXiv'19",
    venue: "arXiv:1909.08053 / SC'21 Efficient Large-Scale Language Model Training",
    year: "2019",
    title: "Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism",
    authors: "Mohammad Shoeybi, Mostofa Patwary, Raul Puri, Bryan Catanzaro et al. (NVIDIA)",
    fact: "精巧利用矩阵分块乘法：MLP 第一层权重 A 按列切分（Column-Parallel）独立过 GeLU 非线性，第二层权重 B 按行切分（Row-Parallel），使得整个 MLP（同理 Multi-Head Attention）前向仅需 1 次 All-Reduce、反向仅需 1 次 All-Reduce，完全无需在激活函数前同步。",
    url: "https://arxiv.org/pdf/1909.08053"
  },
  "gpipe-1f1b-2019": {
    tag: "NeurIPS'19",
    venue: "Advances in Neural Information Processing Systems 32 (GPipe) & PipeDream-Flush (1F1B)",
    year: "2019",
    title: "GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism",
    authors: "Yanping Huang, Youlong Cheng et al. (Google Brain) / Narayanan et al.",
    fact: "将模型按层切为 p 个 Stage，并将每个 Mini-batch 拆为 m 个 Micro-batch 流水推进：流水线空转气泡占比（Bubble Fraction）精确等于 (p − 1) / (m + p − 1)；采用 1F1B（One-Forward-One-Backward）调度在保持相同气泡率的同时，将峰值在途激活显存从 O(m) 压低至 O(p)。",
    url: "https://arxiv.org/pdf/1811.06965"
  },
  "h100-nvlink": {
    tag: "NVIDIA'22",
    venue: "NVIDIA H100 Tensor Core GPU Architecture Whitepaper",
    year: "2022",
    title: "NVIDIA H100 Tensor Core GPU Architecture",
    authors: "NVIDIA Corporation",
    fact: "真实集群物理带宽鸿沟：H100 SXM5 第四代 NVLink 提供 900 GB/s 机内双向总带宽，而机间 NDR InfiniBand 单网卡速率为 400 Gb/s（即 50 GB/s），机内带宽高达单口跨机带宽的 18×；这直接决定了 3D 并行黄金铁律：通信最密集的张量并行（TP ≤ 8）必须锁在机内 NVLink 域，跨机走流水线并行（PP）与数据并行（DP/ZeRO）。",
    url: "https://resources.nvidia.com/en-us-tensor-core"
  }
};
