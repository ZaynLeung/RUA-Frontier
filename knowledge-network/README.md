# RUA 可视化

[打开 GitHub Pages](https://zaynleung.github.io/RUA-Frontier/) · [返回中文目录](../README.md)

下载或克隆仓库后直接用浏览器打开 [index.html](index.html)，无需联网加载站点资源，也不需要后端、安装包或构建。离线时原始论文与招聘来源仍需联网。

- **运行闭环**：点击「观察、决策、执行、反馈」查看分工；下方并列行动接口，不表示性能排名或直接传承。
- **研究时间线**：检索项目、机构或技术点，按研究范围和时间排序；展开证据限制后再引用指标。
- **岗位档案**：按快照、公司、状态和技能缩小范围。每张卡是某次核验的观察，岗位发布日期不会用核验日期补缺。跨公司岗位不构成同一系统。

## 更新

1. 先改 [研究笔记](../research/notes.md) 或追加 [岗位快照](../careers/README.md)。保持表头与稳定的岗位 ID；正表与职责表通过 ATS 发布 ID 配对。无法确认或人才库的记录放在 `## 其他状态：无法确认在招／人才库`，沿用在招来源表的六列表头，写出如 `C · 无法确认在招：具体证据` 的状态，不进职责表；无对应记录时省略该节。运行闭环是本库解释图，若概念发生变化，先改正文，再更新 [app.js](app.js) 的示意数据。
2. 在仓库根运行 `node knowledge-network/build-data.cjs`，重新生成 [data.js](data.js)；不要手改生成文件。随后运行 `node knowledge-network/validate.cjs` 检查语法、源数据同步、本地链接与接口。
3. 用浏览器预览搜索、空结果、状态筛选、键盘按钮与窄屏；项目还提供 `node knowledge-network/browser-smoke.cjs <Chromium 浏览器可执行文件路径>`（Node.js 22+）做无依赖冒烟检查。GitHub Pages 走 [工作流](../.github/workflows/knowledge-network.yml)，只发布站点文件。Markdown 原文仍在 GitHub 仓库，由图谱链接回原文。

任何指标或状态以正文和原始证据为准；图谱是阅读入口，不是实时监控器。
