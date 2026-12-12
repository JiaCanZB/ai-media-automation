# Changelog

All notable changes to `ai-media-automation` will be documented in this file.

## [0.0.6] - 2026-12-10

### Super-Agent 裁决（2026-12-12）
- 人工参与限于下达任务、接收结果和紧急干预。五组与两组演示将常规异常交最高层处理。新增 `emergency` 演练，保留人工发布权限。
- 工作流完成状态从 `awaiting_manual_packaging` 改为 `ready_for_acceptance`。无法解决的普通异常记为 `super_blocked`。只有紧急事件使用 `awaiting_human`。
- 普通质检以 `gate.can_deliver` 判断交付资格。旧调用方需更新判断条件，不能根据 `require_human=false` 推断已经通过。

### 五组工作流与复检
- 三层五组分别负责数据、创意、生产、审核与验收。每组有一个传输 Agent 和可配置的执行 Agent，沿用 Laya/Jev 离线判断与三套工具配置。
- 用合成裸石样本验证版本和摘要绑定、限次返工与重新验收。缺单补审、错版取回匹配报告、结论矛盾重做，证据不足时不交付。
- 普通写稿成功后清空旧质检结论，拒绝无效正文和迟到的旧稿结果。两组演示在补证重写后使用正确修订号。
- 区分追踪文件和任务库，补充回归验证与提案审批提示。

## [0.0.5] - 2026-12-09

### Added
- 补充 Laya/Jev 离线判断：主备可以互换，超时或返回无效时只切换一次；低置信、明确要求人审或两边失败时记录人工待审任务。保留证据检查和质检闸门，不接真实模型。
- 重组 README、编排契约和落地计划为三层多组；明确跨组交接、上报回派和人工闸门。
- 明确已跑通两组离线示例；Laya/Jev 与既有三工具继续保持各自的平行可替换定位。

## [0.0.4] - 2026-12-08

### Documentation
- 在首页区分运营框架蓝图与代码库已实现功能。
- 落地计划改用现有 CLI；分开说明四端首期顺序、七端规则覆盖和实际平台接入状态。
- 补充 Laya 与 Jev 平行、可替换的结构化判断层及适用场景、接入与降级边界；仅文档，不改变现有三工具或运行逻辑。

### Fixed
- 补齐空测试库的 `seed`、ID 传递和质检步骤，说明演示数据隔离及周报按 UTC ISO 周筛选，不将过关误写为自动打包。

## [0.0.3] - 2026-12-07

### Added & Changed
- **融入 DeepSeek Super-Agent 设计架构（`03`、`10`、`README.md`）**：
  - 引入 **Router-Worker 两层编排**、**快慢路径事件分流**、**线程上下文直通（Thread Pass-Through）**、**计算/状态/环境三分离**，以及 **Watchdog 自动恢复与执行 Trace 追踪**。
- **三套平级中枢 AI 工具矩阵（`03`、`09`、`10`）**：
  - 明确 **GrokBot**、**Muse** 与 **DeepSeek** 作为三套平级全栈 AI 工具挂载在中枢核心位置（非分工，均覆盖全流程），支持单选切换、熔断互备与对照赛马。
  - 补充 **前缀缓存（Context Caching）友好提示词结构**（静态规则前置、动态数据后置）与多轮工具调用保留 `reasoning_content` 的工程规范。

- **补充海外平台适配规范（`02`、`10`）**：将平台矩阵由国内 4 端扩展至「抖音 / 小红书 / 视频号 / 快手 + X / TikTok / Facebook」7 端，补全 `post` 贴文形式、X 280 字符限制及海外 AI/广告披露规范。

## [0.0.2] - 2026-12-07

### Added
- **`11-strategy-and-matrix.md`**：补齐战略层与矩阵分发体系，包含一页纸定位与甜点价格带校准、人设边界与视觉锤、完整叙事闭环原则、三类流量池隔离（达人池 / 企业池 / 店铺池）与防内耗规则、三梯队对标增量追踪 SOP、以及二创防判重 5 维硬标准。
- **`12-monetization-and-traffic.md`**：补齐商业变现闭环 SOP，包含三段式投流测试与止损熔断闸门、短直联动货盘与流量匹配规范、私域四步转化与防退货预期管理、以及后端成交/退货回写前端选题机制。
- **`08-templates.md`**：新增 7 套模板（`9. 战略定位与人设边界卡`、`10. 账号矩阵与流量池隔离表`、`11. 对标账号增量追踪与爆款拆解卡`、`12. 多模态视觉资产与参考锚定卡`、`13. 二创适配与防判重检查表`、`14. A/B 实验与投流复盘卡`、`15. 危机事件处置与复盘单`）。
- **`VERSION` & `CHANGELOG.md`**：建立版本标识与迭代记录规范。

### Changed
- **修复跨文档一致性**：
  - 统一 `02-content-pipeline.md`、`08-templates.md` 与 `10-execution-plan.md` 的选题评分阈值口径为 0–5 加权分制（`≥ 4.0` 进排期，`3.2–3.99` 待定，`< 3.2` 丢弃；对应百分制 `80 / 64`）。
  - 对齐 `03-agents-and-orchestration.md` 与 `10-execution-plan.md` 的 Agent 代码标识（补全 `repack`、`packager`、`intel`、`chief_editor`、`editor`、`engagement`、`reviewer` 等），增加跨表状态映射（`topics` / `contents` / `tasks`），并统一长文本脚本「Markdown + 末尾结构化 JSON 元数据」输出规范。
- **升级 `10-execution-plan.md` 数据模型**：从 5 张核心表升级为 **8 张核心表**（新增 `signals`、`accounts`、`experiments`，并在 `tasks`/`metrics` 中补全 `account_id`、`traffic_type`、`burst_type`、`high_intent_comments`、`ad_spend_cny`、`refunds` 等字段）与配套 `scripts/init_db.py`。
- **增强 `01`、`04`、`05`、`06`、`07`、`09`、`README.md`**：串联战略/矩阵隔离、多模态视觉参考锚定、自然/投流与新发/长尾双隔离归因、高意向评论 `★` 信号、冷启动导流红线、污染账号识别与私域防退货闭环。

## [0.0.1] - 2026-12-06

### Added
- 初始化 AI 全自动化自媒体运营框架知识库（`README.md` 与 `01`–`10` 核心文档）。
