# Robot-Use Agent（RUA）研究笔记

**核验日期：2026-12-25（Asia/Shanghai），适用于下列各条。** 时间线按来源所标日期：预印本取 arXiv v1 投稿日，不把修订日、宣传日或搜索索引时间倒填为首发。按本库规则：**A**＝一手正式来源；**B**＝一手预印本、技术报告、项目页或作者文章；**C**＝二手线索或当前无法直接复核的原页。分级针对所引证据，不代表结果已独立复现；作者栏列代表性具名作者，完整名单见原文。

## 1. 术语与命名证据

- **[TERM-ISOLA] `Robot-Use Agents`（复数）｜2026-09-07（搜索索引展示的署名日期，原页未直接核验）｜Phillip Isola，MIT 个人主页｜C（原文章是作者一手随笔，但本次直接抓取受限）。** 索引显示作者类比 *computer-use agent*：语言模型可以把机器人当作工具。直接抓取 MIT 原页两次获 HTTP 403，无法核对全文、网页历史或是否还有更早用例；[Hao AI Lab 技术文章](https://haoailab.com/blogs/ora/#ref-isola)、[清华／伯克利预印本](https://arxiv.org/html/2611.01560v2#bib.bib14)及 [Cléo 作者页](https://cleo.blog/#ref-1)均独立引用这篇随笔，但不是首发日的独立存档。来源：[MIT 原页](https://web.mit.edu/phillipi/www/writing/robot-use-agents.html)。结论仅是**目前查到的较早、可定位的明确命名线索**，不认定作者首创词语，也不将 9 月 7 日当作技术起点。
- **[TERM-RUA] `Robot-Use Agent`（单数）／`robot-use agents (RUAs)`（复数）｜2026-11-01（v1；11-03 v2）及 2026-12-15（RUABench v1）｜清华大学、UC Berkeley：Jiarui Yuan、Yuxin Zuo、Xiaoyu Huang 等；RUABench 联合团队（含清华等）：Yixian Zhang、Peihong Wang、Shengbang Liu 等｜B。** 前者摘要明确展开复数缩写；后者摘要明确把 `RUABench` 展开为 `Robot-Use Agent Benchmark`。来源：[uni-robot-agent v1](https://arxiv.org/abs/2611.01560v1)、[uni-robot-agent v2](https://arxiv.org/html/2611.01560v2)、[RUABench v1](https://arxiv.org/abs/2612.25287v1)。这些是清楚的用词实例，不是标准组织定义，也不声明是缩写的最早一次出现。未加连字符的 `Robot Use Agent` 适合作搜索变体；引用时保留原文题名。

**本库工作定义：** “机器人使用智能体”指在任务执行中将机器人当作可操作对象的基础模型智能体：接收相机图像／机器人状态等观测，选择技能、位姿、程序或动作，读取物理执行反馈，再决定后续行为。宽口径容纳高层技能编排；比较系统时另标“模型是否在运行时决定具体操作”“是否借助学习型执行器”“模型是否后训练”。**是否零样本、是否有工具框架、是否开权重、是否真机，是独立维度，不是定义门槛。** “机器人智能体／具身 AI”是更宽的领域；VLA/WAM 是策略或模型设计，可作为 RUA 下层，也可单独运行。`OpenRUA`、`ORA`、`RobotUse`、`uni-robot-agent` 是不同项目，不是术语的几种拼写。以 `RUA-Frontier` 和该术语组合检索，未找到本库对应的外部运行时项目；未检出不等于不存在。

## 2. 概念谱系（不是术语的首发史）

路径有三条，时间上重叠：① 语言规划与闭环反馈；② 代码作为策略与部署时工具使用；③ 从视觉语言模型到可快速执行动作的学习策略。下列是本库按接口归类的前置或相邻节点，不声称有直接继承关系；后文中的项目引用仅证明作者有引用。

| 首发／类型 | 项目、发布机构与具名作者 | 贡献／与 RUA 的关系 | 一手来源、可信度与限制 |
|---|---|---|---|
| 2022-04-04／技能规划 | SayCan；Google Robotics 等；Michael Ahn、Anthony Brohan、Brian Ichter 等 | 用语言模型评价技能符合指令的程度，用技能价值函数估计当前环境下的可执行性；下层仍是既有技能。 | [arXiv v1](https://arxiv.org/abs/2204.01691v1) · **B**；原论文特定机器人与技能库，不证明通用模型能逐动作操作。 |
| 2022-05-12／通用策略 | Gato；DeepMind；Scott Reed、Konrad Żołna、Emilio Parisotto 等 | 多任务模型统一表示观测与动作，涵盖物理机器人等不同任务。 | [arXiv v1](https://arxiv.org/html/2205.06175v1) · **B**；通用策略参照，不等于用工具反复推理的 RUA。 |
| 2022-07-12／在线反馈 | Inner Monologue；Robotics at Google；Wenlong Huang、Fei Xia、Ted Xiao 等 | 将场景与成败反馈转为语言供 LLM 重新规划；不是只生成一次计划。 | [arXiv](https://arxiv.org/abs/2207.05608)、[作者正文](https://ar5iv.labs.arxiv.org/html/2207.05608) · **B**；反馈与低层技能按实验设置提供，不能直接推广至开放环境。 |
| 2022-09-16／代码策略 | Code as Policies；Robotics at Google；Jacky Liang、Wenlong Huang、Fei Xia 等 | LLM 写调用感知和控制原语的代码；反馈可以在代码中闭环，而不是每次都回到 LLM。 | [arXiv v1](https://arxiv.org/html/2209.07753v1) · **B**；依赖所给 API，代码闭环不等于大模型逐轮重规划。 |
| 2022-10-06／通用智能体机制 | ReAct；普林斯顿大学、Google Research；Shunyu Yao、Jeffrey Zhao、Dian Yu、Yuan Cao 等 | 交替产生推理与动作，把环境观测反馈给模型；是后续 RUA 常借鉴的运行循环。 | [arXiv v1](https://arxiv.org/abs/2210.03629v1)、[Google Research](https://research.google/blog/react-synergizing-reasoning-and-acting-in-language-models/) · **B**；一般交互范式，不是机器人低层控制论文。 |
| 2022-12-13／动作策略 | RT-1；Google Robotics；Anthony Brohan、Noah Brown、Justice Carbajal 等 | 从图像与任务指令预测动作，展示大规模真机训练的策略。 | [arXiv v1](https://arxiv.org/abs/2212.06817v1) · **B**；特定数据与实验设置，无逐轮工具智能体。 |
| 2023-03-06／多模态具身规划 | PaLM-E；Robotics at Google、Google Research、TU Berlin；Danny Driess、Fei Xia、Mehdi S. M. Sajjadi 等 | 图像与连续状态进入语言模型；机器人示例包含多步操作规划。 | [arXiv v1](https://arxiv.org/abs/2303.03378v1)、[作者项目页](https://palm-e.github.io/) · **B**；感知进模型不代表模型生成高频动作。 |
| 2023-07-28／VLA | RT-2；Google DeepMind 等；Anthony Brohan、Noah Brown、Justice Carbajal 等 | 将动作表示为 token，联合利用网络图文与机器人示范的数据训练。 | [arXiv v1](https://arxiv.org/html/2307.15818v1) · **B**；模型实证不等同于 RUA 命名或工具调用。 |
| 2024-06-13／开源 VLA | OpenVLA；Stanford、UC Berkeley、Toyota Research Institute 等；Moo Jin Kim、Karl Pertsch、Siddharth Karamcheti 等 | 发布可复用的学习型视觉—动作策略。 | [arXiv v1](https://arxiv.org/abs/2406.09246v1)、[作者项目页](https://openvla.github.io/) · **B**；训练和适配条件不能与冻结通用模型的零样本直接等同。 |
| 2024-10-31／连续动作 VLA | π₀；Physical Intelligence；Kevin Black、Noah Brown、Danny Driess 等 | 用 flow matching 生成连续动作序列；专用执行策略的代表。 | [arXiv v1](https://arxiv.org/abs/2410.24164v1) · **B**；不是 π₀.₅，论文配置不能互换。 |
| 2025-09-25／混合与分层 | Gemini Robotics 1.5；Google DeepMind；Carolina Parada（署名） | 官方将 VLA（视觉／指令到动作）与 ER 模型（具身推理、计划与工具）分列，说明两路线可组合。 | [官方发布](https://deepmind.google/blog/gemini-robotics-15-brings-ai-agents-into-the-physical-world/) · **B**；厂商发布，不是统一第三方实测。 |
| 2026-02-17／WAM | DreamZero；NVIDIA；Seonghyeon Ye、Yunhao Ge、Kaiyuan Zheng 等 | 世界动作模型联合建模未来视觉和动作，对比直接预测动作的路线。 | [arXiv v1](https://arxiv.org/abs/2602.15922v1) · **B**；WAM 的零样本按本文训练分布与评测定义，不等于冻结通用模型的零样本。 |
| 2026-03-23／具身编码基准 | CaP-X；NVIDIA、UC Berkeley、Stanford 等；Letian Fu、Justin Yu、Karim El-Refai 等 | 系统研究以代码为策略的智能体，体现明确术语流行前已存在的机制。 | [arXiv 版本史](https://arxiv.org/abs/2603.22435)、[作者项目页](https://capgym.github.io/) · **B**；此处锚定预印本日期，不以作者页的会议信息代替会议论文集核验。 |
| 2026-06-17／技能积累 | RATs / *Playful Agentic Robot Learning*；UC Berkeley、Impossible Research；Junyi Zhang、Jiaxin Ge、Hanjun Yoo 等 | 具身编码智能体主动探索、运行并修改控制程序，让可复用技能在下游任务前积累。 | [arXiv v1](https://arxiv.org/html/2606.19419v1) · **B**；有前置探索／技能记忆，不等于每个目标任务仅靠固定模型和空白上下文。 |

## 3. 代表性 RUA、框架和评测

| 首发日期／类型 | 项目、发布机构与具名作者 | 接口、决策与反馈 | 一手来源、可信度与查证限制 |
|---|---|---|---|
| 2026-07-05（arXiv v1，UTC）／评测 | **RoboDojo**；MMLab@香港大学、北京大学、清华大学等；Tianxing Chen、Yue Chen、Zixuan Li 等 | 项目包含 42 项仿真、18 项真机任务；比较通用操作策略，不只评 RUA。 | [arXiv v1](https://arxiv.org/abs/2607.04434v1)、[官方文档](https://robodojo-benchmark.com/doc/) · **B**；全成功率与包含部分完成的 Score 不可互换。 |
| 2026-09-09／语义动作接口 | **Show-Harness**；新加坡国立大学 Show Lab；Yanzhe Chen、Zechen Bai、Zhijun Cao、Mike Zheng Shou 等 | VLM 选择离散语义动作，本体适配解释器将其转为局部动作；使用同一接口讨论闭源模型零样本及小开源模型微调。 | [arXiv v1](https://arxiv.org/abs/2609.10522v1)、[作者项目页](https://showlab.github.io/Show-Harness/) · **B**；两种模型条件应分开，跨本体泛化是作者在所选配置中的报告。 |
| 2026-09-11／运行时编码 | **Agent as Policy（AGP）**；圣母大学、UC San Diego、San Diego State University；Mengzhao Jia、Yang Lin、Xixin Zhang、Zhihan Zhang、Meng Jiang 等 | 通用编码智能体在任务中看图、现场写代码、发运动命令并依据真机反馈改计划。 | [arXiv v1](https://arxiv.org/abs/2609.12541v1)、[修订 v4](https://arxiv.org/html/2609.12541v4) · **B**；是特定接口和实验场景的真机验证，不等于取消控制器或普适部署。 |
| 2026-09-21／模型评测（12-10 v3） | **RoboProbe / GPT-6 Astra on RoboDojo**；RoboProbe、RoboDojo、香港大学、清华大学等；Wenbo Zhang、Kaixuan Wang、Yutao Ouyang、Xiaoyu Huang 等 | 冻结 LLM 通过固定非学习后处理选择可执行运动目标；不是外挂学习型 VLA 代做动作。 | [arXiv v1](https://arxiv.org/abs/2609.24170v1)、[v3](https://arxiv.org/html/2609.24170v3) · **B**；对比对应测试协议和排行榜快照；仿真成绩不代表同样的真机或实时表现。 |
| 2026-10-01／原生接口框架 | **OpenRUA**；University College London、Carnegie Mellon University；Zhaoyang Chu、Earl T. Barr、Claire Le Goues、Peter O’Hearn、Mark Harman、Federica Sarro、He Ye | 编码智能体通过 ROS 2 原生接口读传感器、写／运行控制程序；工作区只提供文档和基本工具，不强制专有代理流程。 | [arXiv](https://arxiv.org/abs/2610.02459)、[作者仓库 terminalworld/OpenRUA](https://github.com/terminalworld/OpenRUA) · **B**；“零抽象”不表示没有 ROS 2、说明、控制栈或运行环境；文中的零样本不等于无基础模型预训练。 |
| 2026-10-04／控制接口与持续记忆（10-06 v2） | **RobotUse**；KAIST、Seoul National University 等；Junhoo Lee、Injun Baek、Seungyeon Kim 等 | 模型挑选视觉目标和位姿，后端处理几何与运动；子智能体保留局部细节，持续更新操作手册。 | [arXiv](https://arxiv.org/abs/2610.04929)、[作者项目页](https://robotuse-team.github.io/) · **B**；作者有 RoboLab 和真机实验，持久经验使其不同于无历史的零样本协议；专名不是 RUA 的标准扩写。 |
| 2026-10-14／第三方真机研究预览 | **AA-Robotics v0.1**；Artificial Analysis；可见摘要仅见机构署名，个人未核验 | 8 项六轴桌面机械臂任务，用编码环境连接相机与机器人，考察从理解到执行。 | [机构英文原页](https://artificialanalysis.ai/articles/aa-robotics)（抓取失败）、[同机构索引页面](https://artificialanalysis.ai/ko/articles/aa-robotics?aa-robotics-run-task=shape-matching-challenge)（索引可见，抓取失败） · **C**；留作待核，不采用媒体转载的更新分数，也不声称做过独立复现。 |
| 2026-10-15／技术发布；2026-11-18／v0.1.0 | **ORA**（Open Robot-Use Agents）；Hao AI Lab @ UC San Diego；Yuanbo Yang、Siyi Chen、Jun Gao、Hao Zhang（官网引文署名） | 开权重模型逐步调用结构化感知与有界运动工具，控制器执行、模型读反馈；新版增加写程序模式。 | [实验室技术文章](https://haoailab.com/blogs/ora/)、[发布变更记录（固定提交）](https://github.com/fast-rua/ORA/blob/ccd1801ebec262ad5764af163519c14260c943a4/CHANGELOG.md) · **B**；10 月文章作者报告 DeepSeek-V4.1-Flash 在 RoboTwin C2R 的 250 个仿真实例上达 69.2%、LIBERO-Pro 的 800 个仿真实例上达 81.4%（官方成功判定）；对照方法可能用不同工具、记忆和种子口径，作者亦指出判定可能高估任务完成，真机为初步。 |
| 2026-11-01／统一框架（11-03 v2） | **uni-robot-agent**；清华大学、UC Berkeley；Jiarui Yuan、Yuxin Zuo、Xiaoyu Huang、Pieter Abbeel、Ning Ding 等 | 共享感知／动作工具、调度器、机器人／仿真适配器、统一反馈；允许交换模型与后端，并收集训练轨迹。 | [arXiv v1](https://arxiv.org/abs/2611.01560v1)、[v2 实验设置](https://arxiv.org/html/2611.01560v2#S3)、[作者仓库 Open-RUA/uni-robot-agent](https://github.com/Open-RUA/uni-robot-agent) · **B**；作者报 Qwen3.8-Flash-Next 在 42 项 RoboDojo 仿真、252 episodes 的 **Score 31.39**（非成功率），与已发表 Astra–RoboProbe 的 28.97 比较是不同完整系统；每 episode 预算可达 3 小时，不能解读为实时。 |
| 2026-11-13／原生动作后训练（11-20 v2） | **PEAR**／Robot-Use Reinforcement Learning；MIT、Inco AI、UC Berkeley、UC San Diego、NVIDIA 等；Jiaming Tang、Zhuoyang Zhang、Junxian Guo、Fangzhou Zhao、Song Han 等 | 27B 推理模型用仿真交互强化学习，无示范；看环境、推理并直接给出下一末端位姿，不经额外感知／技能工具。 | [arXiv v2](https://arxiv.org/abs/2611.18562v2)、[MIT HAN Lab](https://mit-han-lab.github.io/pear-blog/) · **B**；作者报 LIBERO 仿真从基础模型 1.6% 到 74.4%；另有真实双臂试验，但非大规模工业可靠性证据。 |
| 2026-12-01／蒸馏与原生动作后训练 | **Neso**；MolinX Team；Kehan Li、Kun Xiang、Zesen Cheng、Mingxiu Chen 等（具名见 arXiv 元数据） | 27B 在仿真强化学习，4B 蒸馏成功轨迹并强化学习；图像／本体状态到末端命令。 | [arXiv v1](https://arxiv.org/abs/2612.02557v1) · **B**；作者报 LIBERO-Spatial 仿真 27B 70.6%、4B 71.6%，不是完整 LIBERO 数字；27B 在四项未见 OpenARM 真机任务成功 12/40，样本与任务有限；开放权重与仓库许可证不是一回事。 |
| 2026-12-04／相邻：开发期智能体 | **Cléo**；UC Berkeley、Carnegie Mellon University、Magenta Labs / Impossible Inc.；Junyi Zhang、Wenli Xiao、Zihan Wang、Haiwen Feng 等 | 智能体在开发期建仿真、生成训练数据并改进策略；部署时独立策略控制真机，不等待开发智能体。 | [arXiv](https://arxiv.org/abs/2612.07934)、[作者项目及限制](https://cleo.blog/#limitations) · **B**；按运行时定义属于 robot-dev 而非直接 RUA；作者指出纸绳变形等仿真迁移、复杂任务零样本困难。 |
| 2026-12-08／运行时调度 | **FlashRUA**；上海交通大学、中关村学院；Lin Yao | 初版将动作执行和视觉停止信号拆开；后续版本加入可抢占队列、反射监测及可选队列训练。 | [arXiv 初版（原题）](https://arxiv.org/html/2612.13580v1)、[arXiv 修订版](https://arxiv.org/abs/2612.13580) · **B**；修订后题名变化，不能将新版题名/机制回填初版；论文机制不等于真机安全认证。 |
| 2026-12-09／并行推测执行 | **SpecRUA**；南京大学、UC San Diego；Yu-Yang Qian、Xinghao Xie、Yuanbo Yang、Peng Zhao 等 | 推测提前并行处理只读操作，或在机械执行时预备后续调用；涉及新状态时等实际观测。 | [arXiv v1](https://arxiv.org/abs/2612.14929v1) · **B**；论文作者在 LIBERO-Pro/RoboTwin 模拟基准报告端到端最多降 19.0%、输出 token 最多降 20.3%；“最多”不是平均或所有任务。 |
| 2026-12-14／小模型原生 RUA | **TurboRUA**；上海交通大学、南京大学、复旦大学；Dengming Zhang、Jun-Tao Tang、Kengyi Wang、Mingda Chen 等 | 4B VLM 用轨迹监督微调、在线强化学习与运行时上下文管理；不调用额外辅助工具。 | [arXiv v1](https://arxiv.org/abs/2612.21840v1)、[作者项目页](https://littleor.github.io/TurboRUA/) · **B**；作者报 LIBERO 仿真 74.7%，文内对照 PEAR 74.4%，训练为 344 A100 GPU 小时；单一基准的 0.3 百分点不是统计显著性证明，不可外推到真机。 |
| 2026-12-15／动态仿真评测 | **RUABench**；RUABench Team（含清华大学、Striding AI、Infinigence AI 等）；Yixian Zhang、Peihong Wang、Shengbang Liu 等 | 73 项动态任务配置、4 种机器人配置与 4 档时间，仿真时钟与墙钟推理时间绑定，测量延迟对闭环成效的影响。 | [arXiv v1](https://arxiv.org/abs/2612.25287v1)、[项目页](https://ruabench.github.io/) · **B**；这是模拟动态任务，不是现场节拍认证；评分、机器人和时间模式必须一起报告。 |
| 2026-12-16／流式运行时 | **StreamRUA**；上海交通大学、中关村学院；Lin Yao、Jian Ma、Junbiao Zhang、Shizhao Sun 等 | 让文本生成与执行重叠，但提交每条缓冲动作前根据新观测再检查，避免动作队列过时。 | [arXiv v1](https://arxiv.org/html/2612.26902v1) · **B**；作者基于 FlashRUA 的执行设施并保留可用的既有策略接口，不应归为完全无工具的原生动作模型；时序结果受任务和控制栈限制。 |
| 2026-12-20／免训练几何落地 | **Free-RUA**；电子科技大学智能协同计算实验室；Yansong Lin、Zheng Zhou、Jielei Wang、Guoming Lu | 冻结 VLM 决定动作、目标及几何类型；控制器用深度信息求取空间运动目标，并根据反馈调整。 | [arXiv v1](https://arxiv.org/html/2612.32974v1) · **B**；LIBERO 系列仿真，免训练是指不针对该方案另训 VLM，不表示无传感器依赖；真机泛化未核验。 |

## 4. 方法对照与阅读顺序（本库编辑判断）

| 路线 | 模型运行时决定什么／谁执行 | 为什么选它 | 不宜据此推出 |
|---|---|---|---|
| 技能编排（SayCan / Inner Monologue） | 模型选择下一项技能，高频动作由技能控制器或策略完成。 | 控制边界较易界定，便于分离语言计划与运动。 | 泛化离不开技能库和反馈；成功不能全归给语言模型。 |
| 生成代码（Code as Policies / AGP / OpenRUA） | 模型写程序，可按物理反馈改写；程序可以独立跑多个动作并有自己的局部反馈。 | 可复用组合动作，减少模型往返；代码可检查和回放。 | 程序的分支不会自动覆盖未知情况；程序闭环不是每步模型闭环。 |
| 有界工具循环（ORA / uni-robot-agent / RobotUse / Free-RUA） | 模型反复给工具指令或空间目标；工具负责量测、几何、规划和运动，反馈给模型。 | 清楚规定动作／观测接口，易记录、限幅、复验。 | 不能把工具提供的感知、几何与恢复收益全归给基础模型；同步循环不等于实时。 |
| 原生末端动作（PEAR / Neso / TurboRUA） | 模型读观测与状态并给下一动作目标；机器人下层仍负责执行。 | 可把决策能力内化到模型，减少额外工具往返。 | “tool-free”不等于无机器人控制器、无基础设施或无训练；动作目标也不是电机伺服。 |
| 端到端 VLA／WAM 与异步混合 | VLA/WAM 从观测与指令产生动作／动作块；混合系统让慢推理器分工，快策略或控制器维持响应。 | 在精细或动态任务中减少高频调用通用模型的等待；对延迟敏感宜采用实时基准。 | 不能仅看模型标签推断其是否有反馈、是否实时，或是否比 RUA 更差。 |

**建议阅读顺序：** 先对照 Isola 用词线索与 uni-robot-agent 的明示缩写；再并读 ORA、OpenRUA、PEAR 的接口分工；最后用 RoboDojo 与 RUABench 检查任务覆盖和时延口径。若要复核指标，至少锁定模型与框架版本、是否后训练／有示范或任务记忆、观测是否含仿真特权状态、机器人类型、任务与种子、全成功率或部分得分、超时预算与墙钟耗时。尤其不能把 **RoboDojo Score**、**LIBERO 全成功率**、**LIBERO-Spatial 子集率**和 **RUABench 动态分数**混排行。未运行作者代码或复现实验，未系统核验许可证、所有修订、生产可靠性或同行评审状态；不作武器用途推断。

**工具和覆盖限制：** 使用 `web_search` 搜索大小写、单复数、连字符、早期时间过滤与项目名，再用 `web_fetch` 核对关键 arXiv 页面、实验室或作者页。MIT 原页 403；Artificial Analysis 正文抓取失败；RUABench 未固定版本地址首次抓取失败，固定 `v1` 后 HTTP 200。搜索索引可过时或混用版本，未把新闻日期当作预印本首发；查无更早确切用例不等于不存在。**本次新增**术语证据、方法对照与代表项目；**核验到**明确缩写及多种控制接口；**仍未知**术语的绝对首用、第三方真机预览后续得分及大量项目的独立复现。
