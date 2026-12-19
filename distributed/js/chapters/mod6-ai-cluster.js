/* ==========================================================================
   模块 06 · 大模型分布式并行计算：显存墙、Ring-AllReduce、ZeRO、Megatron 与 3D 并行 (7 步)
   ========================================================================== */

(function () {
  const C = window.cite;

  const CHAPTERS = [
    {
      short: "16Ψ 显存墙账本",
      title: "单卡显存墙：为什么 7B 大模型训练光静态状态就要 112 GB？",
      formula: "静态模型状态显存 M<sub>model</sub> = 2Ψ (FP16 参数) + 2Ψ (FP16 梯度) + (4Ψ + 4Ψ + 4Ψ) (FP32 Adam 状态) = 16Ψ Bytes",
      shape: "Microsoft DeepSpeed ZeRO (SC'20) Section 3 混合精度训练精确显存拆分公式",
      prose: `
        <p>很多刚接触大模型的同学会疑惑：一个 <code>7B</code>（70 亿参数）的大模型，用半精度 <code>BF16 / FP16</code>（每个数占 2 字节）存下来不才 <code>7 × 2 = 14 GB</code> 吗？为什么一张 80 GB 显存的顶级 H100/A100 跑全参数训练还是会瞬间 <code>CUDA Out Of Memory</code>？</p>
        <p>${C("zero-2020", "Rajbhandari 等人在《ZeRO》(SC'20)")} 中把这笔账算得清清楚楚：在现代标准的混合精度 + AdamW 优化器训练中，前向与反向传播虽然使用 2 字节的 <code>FP16/BF16 参数 (2Ψ)</code> 和 <code>FP16/BF16 梯度 (2Ψ)</code>，但为了防止极小的学习率更新量在半精度下发生下溢归零（<code>w + (-1e-5) == w</code>），优化器必须在显存里常驻一份 4 字节的 <b>FP32 主权重副本（Master Weights, 4Ψ）</b>，外加 Adam 的 <b>FP32 一阶动量 Momentum (4Ψ)</b> 与 <b>FP32 二阶方差 Variance (4Ψ)</b>！仅这五项静态模型状态加起来就高达 <b><code>2 + 2 + 4 + 4 + 4 = 16Ψ</code> 字节</b>（<code>7B × 16 = 112 GB</code>，还没算随 Batch Size 和序列长度暴涨的前向激活值 Activations！），单张 80GB GPU 连静态状态都装不下，这正是大模型必须走向<b>分布式并行计算</b>的根本物理动因。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "混合精度 + AdamW 训练单参数 16 Bytes 显存解剖表（以 Ψ = 7B 为例）",
          sub: "点击右侧任意显存分项格，查看其精度字节数与不可省去的数值原因",
          layout: [0],
          inputs: [
            {
              name: "模型规模输入",
              note: "Ψ = 7×10^9 参数",
              color: "#2563eb",
              cellSize: "wide",
              rowLabels: ["7B 模型", "70B 模型"],
              colLabels: ["参数量 Ψ"],
              data: [["7 × 10⁹"], ["70 × 10⁹"]]
            }
          ],
          output: {
            name: "五部分静态显存精确占用 (10⁹ Bytes ≈ GB)",
            note: "合计 = 16Ψ (占大头75%的是Adam!)",
            color: "#e11d48",
            cellSize: "wide",
            rowLabels: ["7B 模型 (112 GB)", "70B 模型 (1120 GB)"],
            colLabels: ["FP16参数(2Ψ)", "FP16梯度(2Ψ)", "FP32主权(4Ψ)", "FP32动量m(4Ψ)", "FP32方差v(4Ψ)"],
            data: [
              ["14 GB", "14 GB", "28 GB", "28 GB", "28 GB"],
              ["140 GB", "140 GB", "280 GB", "280 GB", "280 GB"]
            ]
          },
          trace: (r, c) => {
            const psi = r === 0 ? 7 : 70;
            const items = [
              `<b>① FP16 / BF16 模型参数 (2 Bytes × ${psi}B = ${2 * psi} GB)</b>：供 Tensor Core 高速执行前向（Forward）与反向（Backward）矩阵乘法。`,
              `<b>② FP16 / BF16 梯度张量 (2 Bytes × ${psi}B = ${2 * psi} GB)</b>：反向传播算出的 <code>∂L/∂W</code>，随后需要在数据并行节点间做 All-Reduce 平均。`,
              `<b>③ FP32 Master Weights 主权重副本 (4 Bytes × ${psi}B = ${4 * psi} GB)</b>：因为学习率乘梯度 <code>lr·g ≈ 1e-5</code> 远小于 FP16 尾数精度分辨率，必须在 FP32 主副本上做完加法更新后再 Cast 回 FP16 参数！`,
              `<b>④ FP32 Adam 一阶动量 m<sub>t</sub> (4 Bytes × ${psi}B = ${4 * psi} GB)</b>：历史梯度指数移动平均 <code>m = β1·m + (1−β1)·g</code>，占总静态显存 25%。`,
              `<b>⑤ FP32 Adam 二阶方差 v<sub>t</sub> (4 Bytes × ${psi}B = ${4 * psi} GB)</b>：历史梯度平方指数移动平均 <code>v = β2·v + (1−β2)·g²</code>。注意 ③+④+⑤ 优化器状态合计 <b>12Ψ（${12 * psi} GB，整整占了静态显存的 75%！）</b>——这正是第 3 步 ZeRO 首先拿优化器开刀的原因！`
            ];
            return {
              highlights: [[0, [[r, 0]], [[r, 0]]]],
              html: items[c]
            };
          }
        }
      ]
    },

    {
      short: "Ring-AllReduce",
      title: "Ring-AllReduce：把 N 张 GPU 围成环，通信量竟与总卡数无关！",
      formula: "单卡总发送数据量 = (N − 1)/N · K [Scatter-Reduce] + (N − 1)/N · K [AllGather] = 2 · (N − 1)/N · K  (N→∞ 时恒收敛于 2K!)",
      shape: "4 张 GPU 对长度 4 的梯度向量分 4 块：3 步散射归约 + 3 步全收集",
      prose: `
        <p>在数据并行（Data Parallelism）中，<i>N</i> 张 GPU 各跑一批不同的样本算出各自的梯度向量（总大小 <i>K</i> 字节），下一步必须把所有卡的梯度逐元素加起来同步给每一张卡（<b>All-Reduce</b>）。如果让大家都发给 0 号主卡求和再广播回来（Parameter Server / 单根星型拓扑），0 号卡网卡瞬间要吞吐 <code>2(N−1)K</code> 数据，卡越多越堵死！</p>
        <p>${C("ring-allreduce-2009", "Patarasuk & Yuan (JPDC'09)")} 证明并由百度与 NVIDIA NCCL 发扬光大的 <b>Ring-AllReduce</b> 做到了数学上的<b>绝对带宽最优</b>：把 <i>N</i> 张卡连成单向逻辑环 <code>GPU0 → GPU1 → … → GPU(N−1) → GPU0</code>，同时把梯度切成 <i>N</i> 等份（每份 <code>K/N</code>）。第一阶段跑 <code>N−1</code> 步 <b>Scatter-Reduce（边传边加）</b>：每步每张卡只向右手邻居发 1 小块、同时从左手邻居收 1 小块累加，<code>N−1</code> 步后每张卡恰好各自攥着 <b>1 小块集齐了全网所有卡之和的完整梯度</b>！第二阶段再沿环跑 <code>N−1</code> 步 <b>AllGather（只传不加直接覆盖）</b>，所有卡就拿齐了全部 <i>N</i> 块完整梯度！每步只发 <code>K/N</code>，共 <code>2(N−1)</code> 步，单卡总通信量恒为 <b><code>2(N−1)/N · K &lt; 2K</code></b>——哪怕从 8 卡扩到 1,024 卡，单卡网卡负担也不会随卡数线性爆炸！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "4 卡 Ring-AllReduce 梯度分块逐格验算台",
          sub: "4 张 GPU 各有 4 个梯度分块，点击右侧结果矩阵任意一格查看它在环上的接力累加路径",
          layout: [0, { fn: "3步ScatterReduce + 3步AllGather" }],
          inputs: [
            {
              name: "各 GPU 本地原始梯度 G",
              note: "行=GPU0..3, 列=Chunk0..3",
              color: "#2563eb",
              rowLabels: ["GPU 0", "GPU 1", "GPU 2", "GPU 3"],
              colLabels: ["块 c0", "块 c1", "块 c2", "块 c3"],
              data: [
                [1, 2, 3, 4],
                [10, 20, 30, 40],
                [100, 200, 300, 400],
                [1000, 2000, 3000, 4000]
              ]
            }
          ],
          output: {
            name: "Ring-AllReduce 完成后各卡显存 (全员一致)",
            note: "对角线紫色格为第1阶段各卡主责归约块",
            color: "#16a34a",
            cellSize: "wide",
            rowLabels: ["GPU 0 终态", "GPU 1 终态", "GPU 2 终态", "GPU 3 终态"],
            colLabels: ["块 c0", "块 c1", "块 c2", "块 c3"],
            data: [
              [1111, 2222, 3333, { v: "4444 ★", sub: "GPU0主责收官" }],
              [{ v: "1111 ★", sub: "GPU1主责收官" }, 2222, 3333, 4444],
              [1111, { v: "2222 ★", sub: "GPU2主责收官" }, 3333, 4444],
              [1111, 2222, { v: "3333 ★", sub: "GPU3主责收官" }, 4444]
            ]
          },
          trace: (r, c) => {
            const vals = [
              [1, 10, 100, 1000],
              [2, 20, 200, 2000],
              [3, 30, 300, 3000],
              [4, 40, 400, 4000]
            ][c];
            const sum = vals.reduce((a, b) => a + b, 0);
            const ownerGpu = (c + 1) % 4; // e.g., c0 starts at GPU2 -> GPU3 -> GPU0 -> GPU1 (3 hops finishes at GPU1)
            const startGpu = (ownerGpu + 1) % 4;
            const hop1 = (startGpu + 1) % 4;
            const hop2 = (startGpu + 2) % 4;
            return {
              highlights: [
                [
                  0,
                  [[0, c], [1, c], [2, c], [3, c]],
                  [[ownerGpu, c]]
                ]
              ],
              html: `<b>GPU ${r} 上的梯度分块 c${c} = ${sum} 环路溯源</b>：<br>① <b>Scatter-Reduce 阶段（3 步接力求和）</b>：从 <code>GPU${startGpu}</code> 出发，依次沿环 <code>GPU${startGpu}(${vals[startGpu]}) → GPU${hop1}(+${vals[hop1]}) → GPU${hop2}(+${vals[hop2]}) → GPU${ownerGpu}(+${vals[ownerGpu]} = <b>${sum}</b>)</code>，第 3 步恰好在主责卡 <b>GPU ${ownerGpu} ★</b> 手里汇成完整总和 <code>${sum}</code>；<br>② <b>AllGather 阶段（3 步环路广播）</b>：主责卡 <b>GPU ${ownerGpu}</b> 把算好的 <code>${sum}</code> 顺着环再传 3 拍铺满其余 3 张卡（抵达当前点击的 <code>GPU ${r}</code>）。全过程每张卡仅发送 <code>2 × (3/4)K = 1.5K</code> 数据，所有双向链路 100% 满载无空闲！`
            };
          }
        }
      ]
    },

    {
      short: "DeepSpeed ZeRO 分片",
      title: "DeepSpeed ZeRO (Stage 1/2/3)：消灭数据并行的显存冗余",
      formula: "ZeRO-1: (4 + 12/N<sub>d</sub>)Ψ  →  ZeRO-2: (2 + 14/N<sub>d</sub>)Ψ  →  ZeRO-3 (FSDP): 16Ψ / N<sub>d</sub> Bytes",
      shape: "用最多 1.5× 的通信换取随 GPU 卡数 N_d 线性下降的显存占用 (SC'20)",
      prose: `
        <p>朴素数据并行（DDP）最浪费的地方在于：假如我们有 64 张 GPU，每张卡居然都在自己显存里一模一样地存了整套 <code>16Ψ</code> 的参数、梯度与优化器状态（63 份纯冗余）！${C("zero-2020", "Microsoft DeepSpeed ZeRO (Zero Redundancy Optimizer, SC'20)")}（PyTorch 官方对应实现为 <b>FSDP</b>）分三级手术刀式地切掉了所有冗余：</p>
        <ul>
          <li><b>ZeRO-1（切优化器状态 P<sub>os</sub>）</b>：每张卡只负责维护和更新 <code>1/N<sub>d</sub></code> 份 FP32 优化器状态（12Ψ 被均摊），反向传播改做 Reduce-Scatter 让每张卡只收自己负责那 1/N<sub>d</sub> 的梯度更新权重，再做一次 AllGather 同步最新 FP16 参数——<b>通信量依然是 <code>2Ψ</code>（零额外通信税！），显存立砍近 4 倍</b>！</li>
          <li><b>ZeRO-2（切优化器 + 梯度 P<sub>os+g</sub>）</b>：每层反向算完梯度立刻边算边 Reduce-Scatter 释放非本卡负责的梯度分片，通信量仍保持 <code>2Ψ</code>，显存降至近 <b>1/8</b>。</li>
          <li><b>ZeRO-3 / PyTorch FSDP（参数 + 梯度 + 优化器全切 P<sub>os+g+p</sub>）</b>：每张卡平时连 FP16 模型参数也只存 <code>1/N<sub>d</sub></code>！前向和反向计算到第 <i>l</i> 层前瞬间通过 AllGather 凑齐该层完整权重，算完该层当场释放！总通信量仅从 <code>2Ψ</code> 温和增加 1.5 倍至 <b><code>3Ψ</code></b>，而单卡模型静态显存直接暴降为 <b><code>16Ψ / N<sub>d</sub></code></b>，让千亿/万亿参数训练成为现实！</li>
        </ul>
      `,
      widgets: () => [
        {
          type: "calculator",
          title: "ZeRO-1 / 2 / 3 (FSDP) 显存削减与单步通信开销实时精算器",
          sub: "调节模型参数规模 Ψ (Billion) 与数据并行 GPU 数量 N_d，验算能否装入 80GB H100",
          sliders: [
            { key: "psiB", label: "模型参数量 Ψ (十亿 / Billion)", min: 1, max: 175, step: 1, value: 7, format: (v) => `${v}B` },
            { key: "nd", label: "数据并行 GPU 卡数 N_d", min: 1, max: 128, step: 1, value: 8, format: (v) => `${v} 张 GPU` }
          ],
          compute: ({ psiB, nd }) => {
            const ddp = 16 * psiB;
            const z1 = (4 + 12 / nd) * psiB;
            const z2 = (2 + 14 / nd) * psiB;
            const z3 = (16 / nd) * psiB;
            const fit = (gb) => (gb <= 65 ? "✅ 轻松装入80G" : gb <= 80 ? "⚠️ 紧贴80G边缘" : "❌ OOM爆显存");
            return {
              metrics: [
                { label: `朴素 DDP (${fit(ddp)})`, value: `${ddp.toFixed(1)} GB` },
                { label: `ZeRO-1 切优化器 (${fit(z1)})`, value: `${z1.toFixed(2)} GB` },
                { label: `ZeRO-2 切优+梯 (${fit(z2)})`, value: `${z2.toFixed(2)} GB` },
                { label: `ZeRO-3 / FSDP 全切 (${fit(z3)})`, value: `${z3.toFixed(2)} GB`, highlight: true }
              ],
              explain: `对于 <b>${psiB}B</b> 模型在 <b>N<sub>d</sub> = ${nd} 卡</b>上训练：<br>• <b>朴素 DDP</b> 每卡独占 <code>16 × ${psiB} = ${ddp.toFixed(1)} GB</code>（单步通信量约 <code>2 × 2Ψ = ${(4 * psiB).toFixed(1)} GB</code>）；<br>• <b>ZeRO-1 / ZeRO-2</b> 在<b>完全不增加任何总通信字节数（仍为 ${(4 * psiB).toFixed(1)} GB）</b>的前提下，将单卡静态显存压低至 <b>${z1.toFixed(2)} GB</b> 与 <b>${z2.toFixed(2)} GB</b>；<br>• <b>ZeRO-3 (FSDP)</b> 将静态显存压至极致的 <b>${z3.toFixed(2)} GB</b>（削减了 <b>${nd} 倍</b>！留出充裕空间给长序列 KV/Activation），代价仅是前向+反向多做两次按需参数 AllGather（总通信量变为 <code>3 × 2Ψ = ${(6 * psiB).toFixed(1)} GB</code>，仅比 DDP 多 50%）。`
            };
          }
        }
      ]
    },

    {
      short: "Megatron 张量并行",
      title: "Megatron-LM 张量并行（TP）：列切 × 行切为什么能省一半同步？",
      formula: "Y = GeLU(X · [A<sub>1</sub> | A<sub>2</sub>]) · [B<sub>1</sub>; B<sub>2</sub>] = GeLU(XA<sub>1</sub>)·B<sub>1</sub> + GeLU(XA<sub>2</sub>)·B<sub>2</sub>  ⟹  AllReduce(Z<sub>1</sub> + Z<sub>2</sub>)",
      shape: "NVIDIA Megatron-LM 分块矩阵乘法黄金组合：中间激活函数零跨卡通信!",
      prose: `
        <p>当单层权重矩阵大到单卡算不过来、或者需要把单步延迟压到极致时，就要把<b>同一个矩阵乘法拆到多张 GPU 上协同算</b>——这就是 ${C("megatron-lm-2019", "NVIDIA《Megatron-LM》(2019)")} 提出的<b>张量并行（Tensor Parallelism, TP）</b>。</p>
        <p>假设 Transformer 的 FFN 两层计算是 <code>Z = GeLU(X · A) · B</code>。如果第一层矩阵 <i>A</i> 傻傻地按<b>行</b>切分，算完 <i>X<sub>1</sub>A<sub>1</sub> + X<sub>2</sub>A<sub>2</sub></i> 就必须<b>在进非线性函数 <code>GeLU</code> 之前立刻做一次跨卡 AllReduce 求和</b>（因为 <code>GeLU(u + v) ≠ GeLU(u) + GeLU(v)</code>！）。Megatron-LM 的精妙之处在于<b>「第一层按列切（Column-Parallel），第二层按行切（Row-Parallel）」</b>：① 把 <i>A</i> 竖着劈成左右两半 <code>[A1 | A2]</code> 分放 GPU0、GPU1，输入 <i>X</i> 相同，两张卡各自算出左半列与右半列，<b>由于 GeLU 是逐元素独立运算，<code>GeLU([XA1 | XA2]) == [GeLU(XA1) | GeLU(XA2)]</code>，中间完全不需要任何跨卡通信</b>！② 紧接着把第二层矩阵 <i>B</i> 横着劈成上下两半 <code>[B1 ; B2]</code>，根据分块矩阵乘法定理，GPU0 拿自己的左半激活乘上半权重得 <code>Z1 = Y1·B1</code>，GPU1 拿右半激活乘下半权重得 <code>Z2 = Y2·B2</code>，最后只需做 <b>1 次 AllReduce 把 <code>Z1 + Z2</code> 加起来</b>，结果与单卡全量矩阵乘法<b>逐位 100% 严格相等</b>！（Multi-Head Attention 同理：按注意力头天然列切 QKV，输出投影 <i>W<sub>O</sub></i> 按行切，整个 Transformer 层前向仅需 2 次 AllReduce）。</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "Megatron-LM 列切 × 行切分块矩阵等价性一格一格验算",
          sub: "X(2×2) · [A1|A2](2×4) → ReLU → [Y1|Y2] · [B1;B2](4×2) → Z1 + Z2 = Z (2张GPU协同)",
          layout: [0, { op: "+" }, 1],
          inputs: [
            {
              name: "GPU 0 局部输出 Z₁ = ReLU(XA₁)B₁",
              note: "仅持左半列A₁与上半行B₁",
              color: "#2563eb",
              rowLabels: ["Token 0", "Token 1"],
              colLabels: ["维 d0", "维 d1"],
              data: [
                [5, 2],
                [8, 3]
              ]
            },
            {
              name: "GPU 1 局部输出 Z₂ = ReLU(XA₂)B₂",
              note: "仅持右半列A₂与下半行B₂",
              color: "#7c3aed",
              rowLabels: ["Token 0", "Token 1"],
              colLabels: ["维 d0", "维 d1"],
              data: [
                [7, 4],
                [6, 9]
              ]
            }
          ],
          output: {
            name: "1 次 AllReduce 求和后 Z = Z₁ + Z₂",
            note: "与单卡不切分计算 100% 一致!",
            color: "#16a34a",
            cellSize: "wide",
            rowLabels: ["Token 0", "Token 1"],
            colLabels: ["输出维 d0", "输出维 d1"],
            data: [
              [12, 6],
              [14, 12]
            ]
          },
          trace: (r, c) => {
            const z1 = [[5, 2], [8, 3]][r][c];
            const z2 = [[7, 4], [6, 9]][r][c];
            return {
              highlights: [
                [0, [[r, c]], [[r, c]]],
                [1, [[r, c]], [[r, c]]]
              ],
              html: `<b>Token ${r} · 第 d${c} 维分块归约验算</b>：<br>GPU 0 在本地独立过完非线性激活并乘完上半块 <i>B<sub>1</sub></i> 得到部分和 <code>Z₁[${r},${c}] = ${z1}</code>；GPU 1 在本地独立过完非线性激活并乘完下半块 <i>B<sub>2</sub></i> 得到部分和 <code>Z₂[${r},${c}] = ${z2}</code>。两卡在层尾执行一次 All-Reduce 相加：<code>${z1} + ${z2} = <b>${z1 + z2}</b></code>（中间激活层省掉整整一次高延迟同步；反向传播则在层头变成一次共轭算子 <i>g</i> All-Reduce）。`
            };
          }
        }
      ]
    },

    {
      short: "流水线并行与气泡",
      title: "流水线并行（Pipeline Parallelism）：GPipe、1F1B 与气泡率公式",
      formula: "流水线空转气泡占比 Bubble Fraction = (p − 1) ÷ (m + p − 1)   (p = Stage 卡数, m = Micro-batch 切分数)",
      shape: "按层纵向切分模型：微批次 m 越大空泡越少，1F1B 调度将峰值在途激活显存从 O(m) 压至 O(p)",
      prose: `
        <p>张量并行（TP）每层都要做两次全量激活 AllReduce，一旦跨出单机 NVLink 走普通机间网卡就会慢成幻灯片。那跨机器怎么切模型？最自然的方法是<b>按层纵向切分（Pipeline Parallelism, PP）</b>：比如 32 层模型分给 <code>p = 4</code> 台机器，每台只装连续的 8 层，机器之间只需点对点（P2P Send/Recv）传递层边界很小的激活张量！</p>
        <p>但朴素按层接力会导致同一时刻只有 1 台机器在干活、其余 3 台全在干等（GPU 利用率惨跌至 25%）。${C("gpipe-1f1b-2019", "Google《GPipe》(NeurIPS'19)")} 将一个 Mini-batch 进一步拆成 <b><i>m</i> 个微批次（Micro-batches）</b>像工厂传送带一样连续塞进流水线：此时单轮总时间槽为 <code>m + p − 1</code>（前向加反向对称折算），头尾填满与排空流水线的空泡槽固定为 <code>p − 1</code>，因此<b>空转气泡占比精确等于 <code>(p − 1) / (m + p − 1)</code></b>！随后 PipeDream-Flush / Megatron 进一步推出工业界标配的 <b>1F1B（One-Forward-One-Backward）</b>稳态调度：一旦流水线热身填满，每做完 1 个微批次的反向就立刻释放其激活显存再去接下 1 个微批次的前向，在保持气泡率不变的前提下，把峰值缓存激活份数从 <code>m</code> 份骤降至最多 <code>p</code> 份！</p>
      `,
      widgets: () => [
        {
          type: "calculator",
          title: "流水线并行（GPipe vs 1F1B）气泡率与峰值激活显存计算器",
          sub: "拖动流水线级数 p 与微批次数 m，看看为什么工程上通常要求 m ≥ 4p",
          sliders: [
            { key: "p", label: "流水线切分级数 p (Stages)", min: 2, max: 16, step: 1, value: 4, format: (v) => `${v} 级` },
            { key: "m", label: "Micro-batch 微批切分数 m", min: 1, max: 64, step: 1, value: 16, format: (v) => `${v} 批` }
          ],
          compute: ({ p, m }) => {
            const bubble = ((p - 1) / (m + p - 1)) * 100;
            const util = 100 - bubble;
            const gpipeAct = m;
            const f1bAct = Math.min(m, p);
            return {
              metrics: [
                { label: "流水线空转气泡率", value: `${bubble.toFixed(1)}%`, highlight: bubble <= 18 },
                { label: "理论有效算力利用率", value: `${util.toFixed(1)}%` },
                { label: "Stage0 峰值在途激活份数", value: `GPipe:${gpipeAct} → 1F1B:${f1bAct}份` }
              ],
              explain: `在 <b>p = ${p} 级流水线</b>、拆分为 <b>m = ${m} 个 Micro-batches</b> 时：<br>• <b>气泡占比</b> = <code>(${p} − 1) / (${m} + ${p} − 1) = ${p - 1} / ${m + p - 1} = <b>${bubble.toFixed(1)}%</b></code>${m === 1 ? "（m=1 退化为纯串行接力，3/4 算力白白空转！）" : m >= 4 * p ? "（满足工程经验 <code>m ≥ 4p</code>，空泡已压制在 20% 以下；若进一步采用 Interleaved 1F1B 虚拟 Stage 还能把气泡再除以 v 倍！）" : "（继续增大微批次数 m 可进一步摊薄头尾启动气泡）"}；<br>• <b>1F1B 显存红利</b>：GPipe 必须把全部 <code>m = ${gpipeAct}</code> 个微批次的前向激活都憋在显存里等集中反向，而 <b>1F1B 交错调度</b>让 Stage 0 最多只需同时驻留 <code>min(m, p) = <b>${f1bAct} 份</b></code>激活（节省了 <b>${((1 - f1bAct / gpipeAct) * 100).toFixed(0)}%</b> 的在途激活显存）！`
            };
          }
        }
      ]
    },

    {
      short: "集合通信原语全景",
      title: "分布式集合通信（Collective Communication）原语家族一图通",
      formula: "AllReduce(∑)  ≡  Reduce-Scatter(∑)  +  All-Gather；  MoE 专家路由核心  ≡  All-to-All",
      shape: "NCCL / MPI 八大核心通信算子输入输出映射矩阵（以 3 卡 3 分块为例）",
      prose: `
        <p>不管是传统高性能计算（MPI）还是大模型训练推理（NVIDIA NCCL / 华为 HCCL），所有跨卡协作最终都归结为几个标准化的<b>集合通信原语（Collectives）</b>。很多初学者容易把 <code>AllGather</code>、<code>ReduceScatter</code>、<code>AllReduce</code> 与 MoE 架构专用的 <code>AllToAll</code> 搞混——其实只要把每张卡的数据排成矩阵行，看清变换前后的坐标位置，30 秒就能终生不忘！</p>
      `,
      widgets: () => [
        {
          type: "matrix",
          title: "四大高频集合通信原语输入 → 输出精确映射对比",
          sub: "设 3 张 GPU 初始持有分块：GPU0=[a0,a1,a2], GPU1=[b0,b1,b2], GPU2=[c0,c1,c2]",
          layout: [0],
          inputs: [
            {
              name: "3 张 GPU 初始显存矩阵",
              note: "行=卡号, 列=分块0..2",
              color: "#2563eb",
              rowLabels: ["GPU 0", "GPU 1", "GPU 2"],
              colLabels: ["槽 0", "槽 1", "槽 2"],
              data: [
                ["a0", "a1", "a2"],
                ["b0", "b1", "b2"],
                ["c0", "c1", "c2"]
              ]
            }
          ],
          output: {
            name: "执行不同集合通信原语后各卡拿到的结果",
            note: "点击任意格查看在大模型中的对应角色",
            color: "#d97706",
            cellSize: "xwide",
            rowLabels: ["GPU 0 所得", "GPU 1 所得", "GPU 2 所得"],
            colLabels: ["Reduce-Scatter(∑)", "All-Gather(拿第i槽)", "All-Reduce(∑)", "All-to-All(矩阵转置!)"],
            data: [
              ["仅持 [a0+b0+c0]", "[a0, b1, c2]", "[∑0, ∑1, ∑2]", "[a0, b0, c0]"],
              ["仅持 [a1+b1+c1]", "[a0, b1, c2]", "[∑0, ∑1, ∑2]", "[a1, b1, c1]"],
              ["仅持 [a2+b2+c2]", "[a0, b1, c2]", "[∑0, ∑1, ∑2]", "[a2, b2, c2]"]
            ]
          },
          trace: (r, c) => {
            const prims = [
              {
                hi: [[0, r], [1, r], [2, r]],
                t: `<b>Reduce-Scatter (归约并散射 → GPU ${r})</b>：把全网第 ${r} 列的 <code>a${r} + b${r} + c${r}</code> 求和后<b>只交给 GPU ${r} 一人保管</b>（其余列不存）！应用场景：<b>ZeRO / FSDP 反向梯度分片聚合</b>、Megatron 序列并行（Sequence Parallelism）层尾归约。`
              },
              {
                hi: [[0, 0], [1, 1], [2, 2]],
                t: `<b>All-Gather (全收集 → GPU ${r})</b>：假设每张卡各自拿自己独有的一块（GPU0 拿 a0、GPU1 拿 b1、GPU2 拿 c2）拼成全集发给所有人，于是 GPU ${r} 凑齐完整 <code>[a0, b1, c2]</code>。应用场景：<b>ZeRO-3 / FSDP 前向计算前按需拼齐完整层权重</b>。`
              },
              {
                hi: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
                t: `<b>All-Reduce (全归约 → GPU ${r})</b>：等价于先做一次 <code>Reduce-Scatter</code> 再紧跟一次 <code>All-Gather</code>！每张卡最终都拿到全量求和向量 <code>[a0+b0+c0, a1+b1+c1, a2+b2+c2]</code>。应用场景：<b>标准 DDP 梯度同步</b>、<b>Megatron 张量并行（TP）行切层输出求和</b>。`
              },
              {
                hi: [[0, r], [1, r], [2, r]],
                t: `<b>All-to-All (全交换 / 分布式矩阵转置 → GPU ${r})</b>：仔细看！不求和，而是把输入矩阵直接跨卡<b>转置</b>——GPU 0 把 a1 发给 GPU 1、把 a2 发给 GPU 2，最终 GPU ${r} 收齐所有卡发来的第 ${r} 号专属包 <code>[a${r}, b${r}, c${r}]</code>！应用场景：<b>DeepSeek / Mixtral 等 MoE（混合专家模型）的 Token Dispatch & Combine 专家并行（EP）路由</b>！`
              }
            ];
            return {
              highlights: [[0, prims[c].hi, [[r, r]]]],
              html: prims[c].t
            };
          }
        }
      ]
    },

    {
      short: "3D 并行拓扑映射",
      title: "千卡超算终极拼图：3D 并行（TP × PP × DP）与硬件带宽映射铁律",
      formula: "总 GPU 数 N = TP × PP × DP； 机内 NVLink (900 GB/s) 承载 TP，机间 InfiniBand/RoCE (50 GB/s) 承载 PP 与 DP",
      shape: "NVIDIA H100 SXM5 真实物理带宽 18× 鸿沟决定的三维并行切分法则",
      prose: `
        <p>走到全站最后一课，让我们把前面学到的所有武器合体：给定一个拥有 1,024 张 H100 GPU（每台服务器装 8 张卡，共 128 台节点）的真实超算集群训练千亿大模型，架构师究竟该如何分配 <b>TP（张量并行）× PP（流水线并行）× DP/ZeRO（数据并行）</b> 的三维乘积？</p>
        <p>答案完全写在物理硬件的数据手册里！查阅 ${C("h100-nvlink", "《NVIDIA H100 架构白皮书》")}：单台 DGX H100 机器内部的 8 张 GPU 通过第四代 <b>NVLink Switch</b> 全互联，每卡双向通信带宽高达惊人的 <b><code>900 GB/s</code></b>；而一旦跨出机箱走机间 400Gb/s NDR InfiniBand 网卡，单口带宽骤降至 <b><code>50 GB/s</code></b>（即便满配 8 网卡单卡对应 1 口也相差整整 <b>18 倍</b>，且延迟更高）！因此超算架构师严守三条铁律：</p>
        <ol>
          <li><b>TP（张量并行）锁死在单机内部（通常 <code>TP ≤ 8</code>）</b>：因为 TP 在每层前向反向都要同步阻塞等待 AllReduce（无法与计算完全重叠），必须吃满机内 900 GB/s NVLink 高速公路；</li>
          <li><b>PP（流水线并行）跨机器纵向铺开</b>：跨机器传递层间激活值仅需极小的点对点（P2P）流量，机间 IB/RoCE 游刃有余；</li>
          <li><b>DP / ZeRO 在最外圈横向复制扩展吞吐</b>：它的梯度 Reduce-Scatter 可以与反向逐层算梯度<b>异步重叠掩盖（Communication-Computation Overlap）</b>，吃满大规模集群线性扩展性！</li>
        </ol>
      `,
      widgets: () => [
        {
          type: "calculator",
          title: "千卡集群 3D 并行 (TP × PP × DP) 拓扑规划沙盘",
          sub: "基于 H100 (机内 8 卡 NVLink 900GB/s, 机间单口 IB 50GB/s) 验证你的并行切分方案是否健康",
          sliders: [
            { key: "tp", label: "张量并行度 TP (建议 1,2,4,8)", min: 1, max: 16, step: 1, value: 8, format: (v) => `TP = ${v}` },
            { key: "pp", label: "流水线并行度 PP (Stages)", min: 1, max: 16, step: 1, value: 4, format: (v) => `PP = ${v}` },
            { key: "dp", label: "数据并行度 DP (ZeRO-1)", min: 1, max: 64, step: 1, value: 16, format: (v) => `DP = ${v}` }
          ],
          compute: ({ tp, pp, dp }) => {
            const totalGpus = tp * pp * dp;
            const totalNodes = (totalGpus / 8).toFixed(1);
            const tpCrossNode = tp > 8;
            const modelCards = tp * pp;
            // For a 70B model (1120 GB static states), with TP*PP model shard + ZeRO-1 across DP:
            // Params+Grads per GPU = 4 * 70 / (tp*pp), Opt states per GPU = 12 * 70 / (tp*pp*dp)
            const psi = 70;
            const memPerGpu = (4 * psi) / modelCards + (12 * psi) / (modelCards * dp);
            return {
              metrics: [
                { label: "集群总 GPU 规模 (TP×PP×DP)", value: `${totalGpus} 卡 (${totalNodes} 机)` },
                { label: "70B 模型单卡静态显存 (含ZeRO-1)", value: `${memPerGpu.toFixed(2)} GB`, highlight: memPerGpu <= 45 && !tpCrossNode },
                { label: "TP 通信域物理链路", value: tpCrossNode ? "🚨 跨机 IB (50GB/s 瓶颈!)" : "✅ 机内 NVLink (900GB/s)" }
              ],
              explain: `当前 3D 切分方案 <code>(TP=${tp}, PP=${pp}, DP=${dp})</code> 共调度 <b>${totalGpus} 张 H100</b>（单个完整 70B 模型副本横跨 <code>TP×PP = ${modelCards} 张卡</code>）：<br>${
                tpCrossNode
                  ? `⚠️ <b>拓扑反模式警告</b>：你将 <code>TP = ${tp}</code> 设超过了单机 8 卡上限！这会迫使每层不可掩盖的高频 TP AllReduce 跌落到 <code>50 GB/s</code> 跨机网卡上（比机内 <code>900 GB/s</code> 慢 18 倍），算力利用率 MFU 会断崖式暴跌！请将 TP 收回 ≤ 8，改增大 PP 或 DP。`
                  : `✅ <b>黄金拓扑匹配</b>：<code>TP = ${tp} ≤ 8</code> 完全驻留在单机 <code>900 GB/s</code> NVLink 域内高速运转；跨机走 <code>PP = ${pp}</code> 轻量点对点传激活 + <code>DP = ${dp}</code> 异步重叠梯度归约。在此配置下，<b>70B 大模型</b>在每张卡上的静态状态显存从单卡不可能装下的 <code>1,120 GB</code> 精准摊薄至仅 <b>${memPerGpu.toFixed(2)} GB</b>，留出超过 ${Math.max(0, 80 - memPerGpu).toFixed(0)} GB 显存给长上下文激活值，满血跑通千亿级分布式训练！`
              }`
            };
          }
        }
      ]
    }
  ];

  window.MOD6_CONFIG = {
    chapters: CHAPTERS,
    nextModule: null
  };
})();
