# 分布式计算图解学习网站（Distributed Computing Visual Lab）严格验收标准 (`standards.md`)

> 本文档确立分布式计算交互式学习网站的设计规范、课程体系、事实与数据真实性准则、悬浮引用（Hoverable Reference）标准及 Firefly 博客无缝嵌入验收清单。所有条目必须 **100% 实测达标** 方可交付。

---

## 一、 工程与无缝嵌入验收标准（Engineering & Blog Integration）

1. **零构建依赖纯静态架构（Zero-Build Pure Static）**
   - 网站放置于新建目录 `E:/Blog/Firefly/public/distributed/`（同时保留结构清晰的独立子目录：`css/`、`js/`、`chapters/`、`assets/`、`standards.md`），无需额外打包器即可直接由浏览器或 Astro 静态服务器直出。
   - 在 Astro（`trailingSlash: "always"`）构建时，`public/distributed/` 原样映射至 `/distributed/` 及各模块子路径（如 `/distributed/consensus/`、`/distributed/map/` 等），**所有内部路径必须使用相对路径或兼容子路径的规范链接**，确保本地预览、`astro dev`、`astro build` 部署到 `https://jiheweihuan.github.io/distributed/` 均零 404、零断链。
2. **Firefly 博客无缝衔接与路由隔离**
   - 在 `E:/Blog/Firefly/src/config/navBarConfig.ts` 导航栏中增加清晰的入口（设置 `external: true` 或独立跳转以绕过博客 Swup 局部容器替换，或同时提供博客导览文章页内嵌预览与全屏入口），并支持从分布式学习站一键返回博客首页 `几何为欢的云站`。
   - 主题联动：默认读取并同步 Firefly 博客与系统深浅色偏好（支持一键切换 Light / Dark 模式，状态持久化且不破坏 Firefly 自身主题存储）。
3. **清晰的模块化目录结构**
   ```text
   E:/Blog/Firefly/public/distributed/
   ├── standards.md                # 本严格验收标准与自检报告
   ├── index.html                  # 课程总览首页 + 6大阶段知识路线图（交互式抽屉详情）
   ├── favicon.svg                 # 可爱极简的分布式节点连接图标
   ├── css/
   │   ├── base.css                # 纳米AI同款古典衬线排版、毛玻璃顶栏、响应式双栏工作区、可爱微交互
   │   ├── widgets.css             # 交互式网格/状态机/时间轴/矩阵控制台中组件样式
   │   ├── reference.css           # 悬浮引用（Hoverable Citation Popover）样式
   │   └── dark.css                # 完整深色模式适配（高对比度、柔和暖黄高亮）
   ├── js/
   │   ├── references.js           # 权威学术论文、经典教材与工业界真实基准数据库（DOI/URL/原文摘录）
   │   ├── core.js                 # 顶部毛玻璃导航、深浅色切换、悬浮引用气泡引擎、章节进度管理
   │   ├── sim-engine.js           # 仿 namiai.tech/matrix/ 的“步进播放 / 上一步 / 点击任意格或节点追根溯源”交互引擎
   │   └── chapters/
   │       ├── mod1-time.js        # 模块一：物理时钟、逻辑时钟与因果序（6步交互推演）
   │       ├── mod2-replication.js # 模块二：复制、Quorum 与一致性光谱（6步交互推演）
   │       ├── mod3-consensus.js   # 模块三：Raft 共识与容错状态机（7步交互推演）
   │       ├── mod4-transactions.js# 模块四：分片、2PC、MVCC 与 Spanner TrueTime（6步交互推演）
   │       ├── mod5-batch-stream.js# 模块五：MapReduce、Spark RDD 与 Flink 流批一体（6步交互推演）
   │       └── mod6-ai-cluster.js  # 模块六：大模型分布式训练与集合通信（AllReduce / ZeRO / 3D并行，7步交互推演）
   ├── time/index.html             # 模块一独立专题页
   ├── replication/index.html      # 模块二独立专题页
   ├── consensus/index.html        # 模块三独立专题页
   ├── transactions/index.html     # 模块四独立专题页
   ├── compute/index.html          # 模块五独立专题页
   └── llm-parallel/index.html     # 模块六独立专题页
   ```

---

## 二、 审美与视觉交互验收标准（Aesthetic & UX — 仿 `namiai.tech/matrix/` 且美观可爱）

1. **排版与色彩灵魂复刻**
   - **字体栈**：正文与标题采用古典衬线字体栈 `"Iowan Old Style", Charter, "Palatino Linotype", Palatino, Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "Noto Serif SC", STSong, serif`；公式采用 `"Times New Roman", Georgia, serif`；延迟数字、任期号、矩阵/寄存器采用 `tabular-nums` 等宽数字对齐。
   - **配色体系**：纯净纸白底 `#ffffff` + 炭黑墨色 `#202020` + 柔和灰 `#6b6b6b` + 细分割线 `#e6e6e6`；焦点与当前计算步骤采用**标志性暖黄高亮 `#ffe14d` 与琥珀描边 `#f2a900`**；辅以柔和马卡龙语义色（节点蓝 `#3b82f6`、多数派翠绿 `#16a34a`、网络分区/故障珊瑚红 `#e11d48`、消息紫 `#8b5cf6`）。
   - **可爱与精致感（Cute & Tactile Details）**：
     - 分布式节点采用圆润可爱的微拟物小方块/胶囊徽章（带状态小表情或呼吸灯点：Leader 👑、Follower 🌱、Candidate 🗳️、Crashed 💤），绝不花哨刺眼，保持克制优雅的“学术手账感”。
     - 顶部 48px 半透明毛玻璃固定导航栏（`backdrop-filter: saturate(180%) blur(20px)`）+ 顶部系列学习路径胶囊条（带圆圈序号 1→2→3→4→5→6）+ 左侧 Sticky 章节步进栏（当前步左侧 `3px solid #f2a900` + `#fff7d1` 暖黄底）。
2. **“一格一格算清楚”的核心交互范式**
   - 每个专题页均拆解为 **6～7 个由浅入深的步骤（Step）**。
   - 每个步骤配备专属交互实验台（Widget）：
     - 支持 **「▶ 播放 / ⏸ 暂停」**、**「单步 →」**、**「重置」** 胶囊按钮。
     - **可点击溯源**：点击输出矩阵/向量时钟/日志槽位/GPU 分片中的**任意一格**，自动高亮其依赖的上游输入节点与消息，并在下方暖黄左边框公式推导栏（`.calc`）中打印出该格数值是如何一步步算出来的！

---

## 三、 课程体系与权威参考源验收标准（Curriculum & Academic Rigor）

课程结构对标国际顶尖课程与经典名著，由浅入深覆盖分布式系统与现代分布式计算全貌：
- **核心对标课程与教材**：
  1. **MIT 6.5840 (原 6.824)**: *Distributed Systems* (Robert Morris, Frans Kaashoek)
  2. **Martin Kleppmann**: *Designing Data-Intensive Applications (DDIA)* (Cambridge / O'Reilly, 2017) & Cambridge Distributed Systems Lecture Notes
  3. **CMU 15-440 / 15-445**: *Distributed Systems & Database Systems* (Andy Pavlo)
  4. **UC Berkeley CS162 / RiseLab** & **Stanford CS244B** (David Mazières)
- **六大递进模块（共 38 个精讲交互步骤）**：
  - **01 · 时间、时钟与因果序**（物理时钟漂移 → NTP 四时间戳测算 → Happens-Before 关系 → Lamport 逻辑时钟 → 向量时钟并发检测 → Chandy-Lamport 全局快照）
  - **02 · 数据复制与一致性光谱**（主从异步/半同步复制 → 脑裂与 Fencing Token → 读写 Quorum 交集推导 $W+R>N$ → 线性一致性 vs 顺序一致性 → 最终一致性与 CRDT 无冲突合并 → CAP 与 PACELC 定理）
  - **03 · 共识算法：从 FLP 到 Raft**（FLP 不可能定理与拜占庭容错边界 → Raft 任期与心跳选举 → 投票安全性限制 → 日志复制与一致性检查 → 提交规则：为何不能直接提交旧任期日志 → 网络分区愈合与日志覆盖 → 成员变更联合共识与日志压缩快照）
  - **04 · 分布式事务、分片与 NewSQL**（一致性哈希与虚拟节点负载均衡 → 两阶段提交 2PC 阻塞剖析 → MVCC 与快照隔离写偏序 → Percolator 两阶段锁与主锁原子提交 → Google Spanner TrueTime $[\text{earliest}, \text{latest}]$ 提交等待 → Calvin / 确定性事务）
  - **05 · 大规模批流分布式计算**（GFS/HDFS 块架构与流水线写入 → MapReduce 词频统计与 Shuffle 排序全矩阵推演 → Spark RDD 宽窄依赖与血统容错重算 → Watermark 事件时间与乱序窗口 → Flink 异步屏障快照 ABS 精确一次语义 → 参数服务器与 Ray Actor 动态任务图）
  - **06 · 大模型分布式并行计算**（单卡显存墙精确账本：参数/梯度/Adam状态/激活值 → 数据并行与 Ring-AllReduce 带宽最优证明与分步推演 → ZeRO-1/2/3 分片显存削减实算 → Megatron-LM 张量并行列切与行切矩阵验证 → GPipe / 1F1B 流水线并行气泡率推导 → 3D 并行通信拓扑：NVLink 机内 vs InfiniBand/RoCE 机间）

---

## 四、 事实准确性、数据真实性与悬浮引用（Hoverable Reference）验收标准

1. **严禁编造基准数据，所有硬核数字 100% 溯源至原始论文或官方文档**
   - 例如：
     - **物理硬件与网络延迟数量级**：Jeff Dean / Colin Scott *Latency Numbers Every Programmer Should Know*（L1 Cache `~0.5-1 ns`，主存 `~100 ns`，同机房 RTT `~0.5 ms (500 μs)`，跨洋美西-欧洲 RTT `~150 ms`；石英钟典型漂移率 `10~50 ppm`，即每天约 `0.86~4.3 秒`）。
     - **Google GFS (SOSP 2003)**：默认 Chunk 大小 `64 MB`（HDFS 2.x 默认 `128 MB`），默认 `3 副本`。
     - **Google MapReduce (OSDI 2004)**：论文 Section 5 集群规模 `1,800 台机器`（2 GHz Xeon, 4 GB RAM），`10^10` 条 100-byte 记录（约 `1 TB`）TeraSort 耗时 `891 秒`（含启动开销）。
     - **Apache Spark (NSDI 2012)**：RDD 内存迭代逻辑回归相比 Hadoop 提速最高超 `20×~100×`（论文实测 100GB 数据迭代机器学习快 `20×` 以上，交互查询亚秒级），节点故障仅按 Lineage 重算丢失分区。
     - **Raft (ATC 2014, Ongaro & Ousterhout)**：经典建议广播时间、选举超时与 MTBF 关系 `broadcastTime (0.5ms–20ms) ≪ electionTimeout (150ms–300ms) ≪ MTBF`；5 节点集群在广域/局域网故障下最短约 `~150–300 ms` 完成重选。
     - **Google Spanner (OSDI 2012, Corbett et al.)**：GPS + 原子钟构成的 TrueTime API 误差上界 $\varepsilon$ 通常维持在 `1 ms ~ 7 ms`（GPS 故障漂移率上限 `200 μs/sec`），Commit Wait 等待 $2\varepsilon$。
     - **Amazon Dynamo (SOSP 2007)**：生产默认配置常采用 $(N, R, W) = (3, 2, 2)$，SLA 目标为 **99.9%（P99.9）** 请求延迟在 `300 ms` 以内。
     - **大模型分布式训练**：
       - **Mixed Precision & ZeRO (Rajbhandari et al., SC 2020)**：FP16/BF16 混合精度 Adam 训练下，每个参数静态显存占用为 `2 (FP16 参数) + 2 (FP16 梯度) + 12 (FP32 主权重 4 + Momentum 4 + Variance 4) = 16 Bytes`（即 $\Psi$ 参数模型需 $16\Psi$ 字节，7B 模型静态状态即需 `112 GB`，超过单张 80GB H100/A100）。ZeRO-1 降至 $4 + \frac{12}{N_d}$ 字节/参数，ZeRO-2 降至 $2 + \frac{14}{N_d}$，ZeRO-3 降至 $\frac{16}{N_d}$。
       - **Ring-AllReduce (Patarasuk & Yuan, JPDC 2009 / Baidu Ring-AllReduce)**：$N$ 个节点传输总数据量 $K$ 字节，Scatter-Reduce 与 AllGather 各走 $N-1$ 步，每卡发送总量 $2 \frac{N-1}{N} K$，随 $N \to \infty$ 恒定收敛于 $2K$（带宽最优，与卡数无关）。
       - **流水线气泡率 (GPipe NeurIPS 2019 / Megatron-LM SC 2021)**：$p$ 个 Stage、$m$ 个 Micro-batch 的流水线气泡比例为 $\frac{p-1}{m+p-1}$。
       - **GPU 互联真实带宽 (NVIDIA H100 SXM5 Whitepaper)**：第四代 NVLink 双向总带宽 `900 GB/s`，NDR InfiniBand 网卡单口 `400 Gb/s (50 GB/s)`，机内带宽约为单口跨机带宽的 `18×`，由此决定张量并行（TP）优先置于机内 NVLink 域。
2. **悬浮引用（Hoverable Citation Hyperlinks）交互规范**
   - 页面中**每一处核心定理、算法出处、关键性能/工程数据**，均必须包裹在带有虚线下划线与可爱迷你角标（如 `[SOSP'03]`、`[ATC'14]`、`[OSDI'12]`）的超链接 `<a class="cite" href="真实直达链接" target="_blank" rel="noopener" data-ref="ref-key">...</a>` 中。
   - **鼠标悬浮（Hover）或键盘聚焦（Focus）时**：在文字/数据正上方或下方平滑弹出精美的引用卡片（Popover），卡片内清晰展示：
     1. 文献/文档标题、作者、发表会议/年份（徽章标记）
     2. **关键事实与原始数据核对摘要**（说明该数字在论文哪一节或哪个公式）
     3. **可点击的真实外部直达超链接**（USENIX / ACM / arXiv / 官方白皮书 / MIT 6.5840 讲义 URL），且鼠标移入气泡内部不会闪烁消失，可直接点击跳转原论文；移动端支持轻触展开卡片、二次点击跳转。
   - **引用完整性校验**：自动化脚本检查所有 `data-ref` 必须在 `references.js` 中 100% 命中，且每个引用 URL 均为真实有效的 `https://` 权威链接，零死链、零空引用。

---

## 五、 交付前逐项自检清单（Self-Inspection Checklist）

| 编号 | 验收维度 | 验收细则 | 状态 |
| :--- | :--- | :--- | :---: |
| S-01 | 目录与静态嵌入 | `E:/Blog/Firefly/public/distributed/` 结构清晰（含 `css/`、`js/chapters/`、6 个模块子目录、`standards.md`），零外部构建依赖即可运行 | ✅ 已通过 |
| S-02 | 博客无缝集成 | Firefly `navBarConfig.ts` 新增「分布式计算」下拉直达菜单（8 个 Material Symbols 图标全部经 Iconify 包校验与 Biome 检查通过），并新增置顶导览文章 `distributed-computing-lab.md` 支持内嵌互动与全屏跳转 | ✅ 已通过 |
| S-03 | 视觉风格还原 | 古典衬线字体栈、留白比例、`#ffe14d` 暖黄格高亮、毛玻璃顶栏、系列路径胶囊条、左侧 Sticky 步进目录与 `namiai.tech/matrix/` 神韵一致且节点徽章圆润可爱 | ✅ 已通过 |
| S-04 | 深色模式 | 一键切换 Light/Dark 并与本地偏好同步，矩阵格子、节点徽章、悬浮引用气泡在深色下对比度舒适清晰 | ✅ 已通过 |
| S-05 | 课程深度与广度 | 首页交互式知识图谱（38 个侧滑知识点详情抽屉）+ 6 大核心专题模块（共 38 个推演步骤、38 个交互实验台），由浅入深完整闭环 | ✅ 已通过 |
| S-06 | 可点击一格格推演 | 全部矩阵推演台、集群状态机时间线与参数滑块沙盘均通过 Node 自动化遍历校验，「播放/单步/重置」与「点击任意输出格/节点卡片展示精确计算式」零异常 | ✅ 已通过 |
| S-07 | 数据真实性 | 所有延迟量级（Jeff Dean）、NTP RFC 5905、GFS 64MB、MapReduce 1800 机 891s、Spark 20×–100×、Raft 150–300ms、Spanner 1–7ms、ZeRO $16\Psi$、Ring-AllReduce $2\frac{N-1}{N}K$、H100 900GB/s vs 50GB/s 等数据 100% 核实无误 | ✅ 已通过 |
| S-08 | 悬浮引用超链接 | 共注册 31 篇顶会论文/RFC/权威白皮书，正文 45+ 处关键数据与定理均带悬浮摘要气泡与真实可跳转的 `https://` 原典超链接，自动化核验零断链 | ✅ 已通过 |
