# 10 落地执行计划（1 人 / 国内优先 / 全自建）

> 适用前提：**一个人**、首期主攻**抖音 + 小红书 + 视频号 + 快手**、技术路线**全自建代码**。代码库已提供国内 4 端与海外 3 端的内容适配规则，不代表七个平台已打通发布或指标回传。
> 已有代码库的读者可直接使用文末的 [v0.0.6 命令速查](#12-附录v006-命令速查)和[五组工作流验收表](#五组工作流验收)。下文的技术栈和从零实现样例用于规划。
> 其他配置见 [07-roadmap.md](./07-roadmap.md) 的通用路线。
> 平台规则、API 开放范围、价格与配额变化频繁，文中所有平台相关参数**必须以官方最新文档核验后再写进代码**。

---

## 0. 三条铁律（一人自建最容易翻车的地方）

1. **先单平台跑通，再复制到其他平台。** 四平台同时开工 = 四份半成品。
   建议顺序：抖音（数据工具最成熟）→ 视频号（同素材复用）→ 小红书（图文改写）→ 快手（最后接入）。
2. **先手工跑通流程，再写代码。** 没跑过的流程写出来的代码，一定是在自动化混乱。
3. **自动化只做「重复且可验收」的环节。** 一人团队的瓶颈是判断力，不是手速。
   优先自动化：选题卡生成、脚本初稿、机器质检、指标汇总。
   暂不自动化：发布（合规风险 + API 资质门槛）、危机互动、高风险内容终审。

### 自动化目标

| 阶段 | 目标级别 | 说明 |
|---|---|---|
| 0–1 | L1 → L2 | AI 出草稿，人审后发布 |
| 2 | L2 稳定 | 机器质检 + 人工抽检 |
| 3 | L3（仅低风险） | 抖音单平台低风险内容可自动排队，发布仍建议人工确认 |
| 4 | 数据驱动 | 权重、提示词、结构库自动迭代 |

**90 天内不追求自动发布。** 收益小，风险大。

---

## 1. 技术栈选型

原则：**能用一个库解决就不引入一个服务；能跑在本地就不上云。**

| 环节 | 选型 | 备选 | 选它的理由 |
|---|---|---|---|
| 语言 | Python 3.11+ | TypeScript | LLM/媒体处理生态最好 |
| 依赖管理 | uv 或 venv + requirements.txt | poetry | 轻量 |
| 配置 | pydantic-settings + `.env` | — | 强类型校验，配置错误早暴露 |
| 数据库 | SQLite 起步 → PostgreSQL | — | 一人阶段 SQLite 足够；多并发再迁 |
| ORM | SQLAlchemy 2.x | SQLModel | 迁移方便、生态成熟 |
| 调度 | APScheduler（进程内） | Prefect / Dagster | 不引入独立服务；需要重试/可视化时再上 Prefect |
| 任务队列 | 先用数据库表 + 状态机 | Celery + Redis | 避免早期过度工程 |
| HTTP | httpx | requests | 支持异步与超时控制 |
| LLM / 中枢工具 | 统一中枢工具路由 `hub_router`（OpenAI 兼容 + 外部工具适配） | 各家 SDK | **GrokBot / Muse / DeepSeek** 三工具平级挂载，可切换、互备与赛马 |
| 强主力工具 | **GrokBot / Muse / DeepSeek**（均支持全流程各环节，支持推理与工具调用） | GPT-4o / Claude | 按成本、稳定性与缓存命中率择优或并行对比 |
| 中小模型 | Qwen-Turbo / DeepSeek-VN 等 | — | 分类、抽取、打标签 |
| 检索/查证 | 搜索 API + 网页抓取（仅低频） | — | 事实核查必须能给出可访问来源 |
| 图像生成 | 即梦 / 可灵 / 通义万相（固定一个主用） | Seedream | 已被验证可用；关键是固定参考与参数 |
| 视频生成 | 可灵 / 即梦 / Seedance | — | 只用在可复用镜头，控制成本 |
| TTS | 火山引擎 TTS / CosyVoice | ElevenLabs | 音色稳定、可商用 |
| ASR/字幕 | FunASR（Paraformer）或 Whisper | — | 本地可跑，字幕与对齐 |
| 剪辑合成 | **FFmpeg**（核心）+ 模板脚本 | 剪映（人工兜底） | 可编程、可批量、规格可控 |
| 素材存储 | 本地目录 → 阿里云 OSS / 腾讯云 COS | Cloudflare R2 | 起步本地，量上来再上云 |
| 数据获取 | 平台后台导出 + 第三方数据工具（如蝉妈妈、灰豚） | 官方开放平台 API | **不写爬虫**，账号风险远大于收益 |
| 发布 | 人工发布（起步）→ 抖音开放平台内容发布 API（后续） | — | 需资质审核；其他平台 API 覆盖有限 |
| 告警 | 飞书 / 企业微信机器人 Webhook | 邮件 | 手机能收到 |
| 评测 | pytest + JSONL 评测集 + 自写打分脚本 | promptfoo | 轻量、可进 CI |
| 代码托管 | GitHub（已有仓库） | — | 与知识库同仓或独立仓 |
| 密钥管理 | `.env`（不入库）+ 系统钥匙串 | 1Password | 绝不硬编码 |

### 明确不引入的东西（早期）

- 不上 Airflow / Temporal / Kubernetes
- 不上微服务、不拆多进程服务
- 不自建爬虫体系
- 不自建模型训练/微调（数据量不够，收益低）
- 不做前端后台（用 CLI + Markdown + 表格视图即可）

---

## 2. 系统架构

```text
最高层   Super-Agent                 定目标、授权、裁决
             ↓ 授权 / 裁决  ↑ 升级 / 交付
传输层   内容组协调 Agent  ⇄  质检组协调 Agent
             ↓ 派发 ↑ 回传         ↓ 派发 ↑ 回传
基础层   写稿／补证 Agent       质检 Agent
```

三层各自的输入、权限以及跨组契约见 [03 Agent 角色与编排](./03-agents-and-orchestration.md)。控制面（队列、风险闸门、SQLite、追踪）和三套可替换执行工具是共用底座，不是组织层级。v0.0.6 可运行五组的隔离工作流，保留 v0.0.5 两组演示；以下目录和更广业务能力是路线图，而不是已交付清单。发布与真实指标录入仍人工进行。

### 目录结构

```
ai-media-ops/
├── app/
│   ├── core/            # config.py db.py logging.py models.py ids.py
│   ├── llm/             # client.py（统一封装） schemas.py
│   ├── agents/          # collector.py intel.py scorer.py researcher.py
│   │                    # writer.py visual.py audio.py editor.py qc.py
│   │                    # repack.py packager.py engagement.py analyst.py reviewer.py
│   ├── pipeline/        # tasks.py state.py scheduler.py retry.py
│   ├── media/           # ffmpeg.py subtitle.py cover.py
│   ├── rules/           # scoring_weights.yaml bans.yaml platforms/*.yaml
│   └── cli.py
├── prompts/             # writer_v1.md qc_v1.md scorer_v1.md ...
├── eval/                # writer_cases.jsonl qc_cases.jsonl run_eval.py
├── data/                # app.db  assets/  exports/
├── docs/                # 定位、风格指南、平台规则表
├── scripts/             # 一次性脚本、迁移脚本
├── tests/
├── .env.example
├── .gitignore
├── pyproject.toml
└── README.md
```

**知识库与代码分仓**：本仓库（`ai-media-automation`）放框架与文档；代码放新仓 `ai-media-ops`，在代码仓 README 里反向链接本仓库。

---

## 3. 数据模型（8 张核心表，v0.0.2 升级）

从 0.0.1 的 5 张表扩展至 8 张核心表，补齐「信号源、账号矩阵、A/B 实验与自然/投流隔离」。

### signals（信号与对标增量）

| 字段 | 说明 |
|---|---|
| id | `S-20261206-001` |
| source | `hotlist` / `competitor` / `comment` / `search` / `private_domain` |
| url / title | 信号链接与摘要 |
| topic_tags | JSON 标签数组 |
| heat / novelty | 热度值与 30 天去重相似度（0–1） |
| is_competitor | 是否来自对标矩阵增量追踪（0/1） |
| intent_comment_count | 高意向评论（`★`）数量 |
| captured_at / status | 采集时间与处理状态（`new` / `promoted` / `ignored`） |

### accounts（账号矩阵与流量池）

| 字段 | 说明 |
|---|---|
| id | `acc_douyin_main` |
| platform | `douyin` / `xhs` / `channels` / `kuaishou` |
| handle | 账号昵称 |
| role | `main` / `sub` / `legacy_enterprise` / `shop_live` |
| pool_type | `creator`（达人池）/ `enterprise`（企业池）/ `shop`（店铺池） |
| health_status | `clean` / `restricted` / `legacy_polluted` |
| follower_count / updated_at | 粉丝数与更新时间 |

### topics（选题）

| 字段 | 说明 |
|---|---|
| id | `T-20261206-001` |
| signal_id | 关联信号 ID |
| title / claim / pillar | 标题候选、一句话主张、内容支柱 |
| sweet_spot_tag | 客单/价值锚点标签（如 `3k-8k`） |
| score_rel / score_heat / score_diff / score_exec / score_time | 五维 0–5 |
| score_total | 加权总分（0–5，与 `scoring_weights.yaml` 对齐） |
| risk_level | `low` / `mid` / `high` |
| status | `draft` / `scored` / `approved` / `scheduled` / `dropped` |
| decided_by / decided_at | 终判记录 |

### contents（内容）

| 字段 | 说明 |
|---|---|
| id | `C-20261206-001` |
| topic_id / account_id | 关联选题与发布账号 ID |
| source_content_id / is_repack | 二创原内容 ID 与是否二创标记（防判重追踪） |
| platform / format | `douyin` / `xhs` / `channels` / `kuaishou` / `x` / `tiktok` / `facebook`；`video` / `image_text` / `post` / `long_video` |
| brief_json / script_md | Brief 结构与脚本稿 |
| prompt_version | 生成所用提示词版本 |
| asset_paths | 素材路径列表 |
| qc_report_json / qc_by / qc_at | 质检报告与放行记录 |
| publish_url / published_at | 发布信息 |
| status | `draft` / `in_review` / `approved` / `scheduled` / `published` / `archived` |

### tasks（任务）

| 字段 | 说明 |
|---|---|
| id / idempotency_key | 幂等键 = `hash(topic_id + account_id + platform + step + plan_time)` |
| content_id / account_id / step | 关联内容、账号与环节（`collect / score / brief / write / visual / qc / repack / package / analyze`） |
| traffic_type | `organic` / `paid` / `mixed` |
| state | `queued` / `running` / `awaiting_review` / `approved` / `rejected` / `revising` / `failed` / `dead_letter` |
| attempt / max_attempt | 重试计数 |
| error / cost_tokens / cost_cny | 错误信息与成本记录 |
| created_at / updated_at | 时间戳 |

### metrics（指标）

| 字段 | 说明 |
|---|---|
| content_id / account_id | 关联内容与账号 |
| window / traffic_type / burst_type | `24h`/`72h`/`7d`；`organic`/`paid`/`mixed`；`new_burst`/`long_tail` |
| impressions / clicks / ctr | 曝光与点击 |
| watch_3s / finish_rate | 消费 |
| likes / comments / saves / shares / high_intent_comments | 互动与高意向评论 `★` |
| followers_gained / leads / gmv / ad_spend_cny / refunds | 增长、变现、投流消耗与退货数 |
| source / captured_at | 数据来源与采集时间 |

### experiments（A/B 实验与投流测试）

| 字段 | 说明 |
|---|---|
| id / name | `E-20261206-001` 与实验名称 |
| variable / hypothesis | 测试变量（`title`/`cover`/`hook`/`duration`/`slot`/`ad`）与假设 |
| control_content_id / variant_content_id | 对照组与实验组内容 ID |
| status / winner / conclusion | `running`/`stopped`/`concluded`、胜出方与结论 |
| written_back_at | 回写至规则/提示词的时间 |

### rules（规则与知识，带版本）

| 字段 | 说明 |
|---|---|
| key | `bans.sensitive_words` / `platform.douyin.spec` / `scoring.weights` |
| version | 版本号 |
| value_json | 内容 |
| updated_by / updated_at / reason | 变更留痕 |

**关键点**：权重、禁区、平台规格都进 `rules` 表或 `rules/` 目录，**不写死在代码里**。

---

## 4. 分阶段执行

### 阶段 0：跑通流程（不写业务代码）

目标：把流程走一遍，产出可复用的模板与真实数据。

| 任务 | 动作 | 交付物 | 验收 |
|---|---|---|---|
| 0.1 | 写定位与甜点区：给谁看、解决什么、凭什么信你、主力客单区间 | `docs/positioning.md`（1 页） | 能一句话说清 |
| 0.2 | 定 3 条内容支柱 + 账号矩阵隔离表（达人/企业/店铺池） | `docs/pillars.md` + `docs/matrix.md` | 无同质化撞脸与互 `@` 死循环 |
| 0.3 | 列 5–10 个信息源 + 3 梯队对标监测表 | `docs/sources.md` | 每源写清更新频率与抓取方式 |
| 0.4 | 建 8 张核心表（SQLite） | `data/app.db` + 建表脚本 | 能手工插入账号/信号/选题并查出 |
| 0.5 | 手工做 10 条内容（抖音） | 10 条完整记录 | 每条都有 Brief、脚本、质检、发布链接 |
| 0.6 | 记录每环节耗时与返工原因 | `docs/baseline.md` | 有基线数字 |

**不做**：不写 Agent、不接 LLM、不做调度。

### 阶段 1：自动化三个环节（达到 L2）

优先自动化「最耗时 + 最重复」的三个：**选题卡、脚本初稿、机器质检**。

| 任务 | 动作 | 交付物 | 验收 |
|---|---|---|---|
| 1.1 | 统一 LLM 客户端 | `app/llm/client.py` | 支持超时、重试、JSON 解析失败重试、成本记录 |
| 1.2 | 提示词目录与版本规范 | `prompts/*.md` + 版本号 | 每个提示词可追溯 |
| 1.3 | 采集 Agent（先做「手工导入 + 定时提醒」版） | `agents/collector.py` | 能把信号写成标准信号条目 |
| 1.4 | 选题打分 Agent | `agents/scorer.py` + `rules/scoring_weights.yaml` | 打出五维分 + 总分 + 风险等级 |
| 1.5 | 脚本 Agent | `agents/writer.py` + `prompts/writer_v1.md` | 输出符合平台规格的脚本稿 |
| 1.6 | 质检 Agent（规则 + 模型双层） | `agents/qc.py` + `rules/bans.yaml` | 输出逐项质检报告 |
| 1.7 | 评测集与跑分脚本 | `eval/*.jsonl` + `run_eval.py` | 改提示词后能跑回归 |
| 1.8 | CLI 串联 | `app/cli.py` | 一条命令从选题卡到脚本稿 |

**验收标准**：单条内容人工投入明显下降；脚本初稿审核通过率 ≥ 70%；无高风险内容漏放。

### 阶段 2：任务状态机、闸门与数据回写

| 任务 | 动作 | 交付物 | 验收 |
|---|---|---|---|
| 2.1 | 任务表 + 状态机 + 重试 + 幂等键 | `pipeline/state.py` | 重复执行不产生重复内容 |
| 2.2 | 定时调度（APScheduler） | `pipeline/scheduler.py` | 采集/汇总任务按时跑 |
| 2.3 | 风险闸门与人工审核队列 | `pipeline/gates.py` | 高风险强制人工，低风险可排队 |
| 2.4 | 一键暂停（kill switch） | `scripts/pause.py` | 30 秒内停掉全部自动任务 |
| 2.5 | 告警 Webhook | `core/notify.py` | 失败/异常能推到手机 |
| 2.6 | 指标录入与汇总 | `agents/analyst.py` + 导入脚本 | 后台导出 CSV 能入库 |
| 2.7 | 周复盘报告生成 | `agents/analyst.py` | 自动出 Top/Bottom + 返工原因 |
| 2.8 | 回写机制 | `rules/` 版本更新流程 | 复盘结论能落到权重/提示词 |

**验收标准**：任务失败可见；一键暂停有效；每周复盘报告能自动生成。

### 阶段 3：多平台适配

顺序：抖音 → 视频号 → 小红书 → 快手。每接一个平台，只做三件事：**规格适配、文案改写、发布包差异**。

| 任务 | 动作 | 交付物 |
|---|---|---|
| 3.1 | 平台规格表（比例/时长/字数/封面/话题） | `rules/platforms/*.yaml` |
| 3.2 | 平台改写 Agent（开头、结尾、语态、标签） | `agents/repack.py` |
| 3.3 | 素材规格转换（FFmpeg 批量） | `media/ffmpeg.py` |
| 3.4 | 错峰排期规则 | `pipeline/schedule.py` |
| 3.5 | 跨平台归因口径 | `docs/attribution.md` |

**验收标准**：单条内容的人工投入不随平台数线性增长。

### 阶段 4：数据驱动优化（持续）

- 选题权重按表现校准（人工确认后生效）
- 从高分内容提炼结构，写入结构库
- 标题 / 封面 / 开头常态化 A/B
- 成本优化：模型分层、缓存、批处理
- 评估是否具备 L3 条件（**默认不轻易开启自动发布**）

---

## 5. 第一步操作（今天就能做）

以下 10 步是从零实现的设计样例，保留用于理解阶段 0 的骨架。已有代码仓的读者不要照抄创建目录、覆盖配置或重建数据库；用文末已验证存在的 CLI 入口开始，再做步骤 5 的定位与支柱。

### 步骤 1：建代码仓与目录

```bash
mkdir -p ~/code/ai-media-ops && cd ~/code/ai-media-ops
git init
mkdir -p app/{core,llm,agents,pipeline,media,rules} prompts eval data/{assets,exports} docs scripts tests
```

### 步骤 2：Python 环境与依赖

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install --upgrade pip
pip install pydantic pydantic-settings sqlalchemy apscheduler httpx python-dotenv pyyaml jinja2 pytest
pip freeze > requirements.txt
```

### 步骤 3：`.env` 与 `.gitignore`

```bash
cat > .env.example <<'EOF'
# LLM
LLM_BASE_URL=
LLM_API_KEY=
LLM_MODEL_STRONG=
LLM_MODEL_SMALL=

# 媒体生成
IMAGE_API_KEY=
VIDEO_API_KEY=
TTS_API_KEY=

# 存储
ASSET_DIR=./data/assets

# 告警
NOTIFY_WEBHOOK=

# 预算护栏
DAILY_BUDGET_CNY=20
EOF
cp .env.example .env   # 填入真实密钥，.env 不入库
printf '.env\n.venv/\ndata/app.db\ndata/assets/\n__pycache__/\n*.pyc\n' > .gitignore
```

### 步骤 4：初始化数据库（8 张核心表）

```bash
cat > scripts/init_db.py <<'EOF'
import sqlite3, pathlib
db = pathlib.Path("data/app.db")
db.parent.mkdir(parents=True, exist_ok=True)
con = sqlite3.connect(db)
con.executescript("""
CREATE TABLE IF NOT EXISTS signals (
  id TEXT PRIMARY KEY, source TEXT, url TEXT, title TEXT,
  topic_tags TEXT, heat REAL, novelty REAL,
  is_competitor INTEGER DEFAULT 0, intent_comment_count INTEGER DEFAULT 0,
  captured_at TEXT, status TEXT DEFAULT 'new'
);
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY, platform TEXT, handle TEXT, role TEXT,
  pool_type TEXT DEFAULT 'creator', health_status TEXT DEFAULT 'clean',
  follower_count INTEGER DEFAULT 0, updated_at TEXT
);
CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY, signal_id TEXT, title TEXT, claim TEXT, pillar TEXT,
  sweet_spot_tag TEXT, source_url TEXT, source_note TEXT,
  score_rel REAL, score_heat REAL, score_diff REAL, score_exec REAL, score_time REAL,
  score_total REAL, risk_level TEXT DEFAULT 'low',
  status TEXT DEFAULT 'draft', decided_by TEXT, decided_at TEXT
);
CREATE TABLE IF NOT EXISTS contents (
  id TEXT PRIMARY KEY, topic_id TEXT, account_id TEXT,
  source_content_id TEXT, is_repack INTEGER DEFAULT 0,
  platform TEXT, format TEXT,
  brief_json TEXT, script_md TEXT, prompt_version TEXT, asset_paths TEXT,
  qc_report_json TEXT, qc_by TEXT, qc_at TEXT,
  publish_url TEXT, published_at TEXT, status TEXT DEFAULT 'draft'
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, idempotency_key TEXT UNIQUE, content_id TEXT, account_id TEXT,
  step TEXT, traffic_type TEXT DEFAULT 'organic',
  state TEXT DEFAULT 'queued', attempt INTEGER DEFAULT 0, max_attempt INTEGER DEFAULT 3,
  error TEXT, cost_tokens INTEGER, cost_cny REAL, created_at TEXT, updated_at TEXT
);
CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT, content_id TEXT, account_id TEXT,
  window TEXT, traffic_type TEXT DEFAULT 'organic', burst_type TEXT DEFAULT 'new_burst',
  impressions INTEGER, clicks INTEGER, ctr REAL,
  watch_3s REAL, finish_rate REAL,
  likes INTEGER, comments INTEGER, saves INTEGER, shares INTEGER,
  high_intent_comments INTEGER DEFAULT 0,
  followers_gained INTEGER, leads INTEGER, gmv REAL,
  ad_spend_cny REAL DEFAULT 0.0, refunds INTEGER DEFAULT 0,
  source TEXT, captured_at TEXT
);
CREATE TABLE IF NOT EXISTS experiments (
  id TEXT PRIMARY KEY, name TEXT, variable TEXT, hypothesis TEXT,
  control_content_id TEXT, variant_content_id TEXT,
  status TEXT DEFAULT 'running', winner TEXT, conclusion TEXT, written_back_at TEXT
);
CREATE TABLE IF NOT EXISTS rules (
  key TEXT, version INTEGER, value_json TEXT,
  updated_by TEXT, updated_at TEXT, reason TEXT,
  PRIMARY KEY (key, version)
);
""")
con.commit()
print("db ready:", db)
EOF
python scripts/init_db.py
```

### 步骤 5：写定位与支柱（今天最重要的判断动作）

创建 `docs/positioning.md`，只回答四个问题：

1. 我给谁看？（具体到一类人和他们此刻的处境）
2. 我解决什么问题？（一句话）
3. 凭什么信我？（经历、数据、案例、方法）
4. 关注我之后能得到什么？（关注理由）

再创建 `docs/pillars.md`：3 条内容支柱，每条写 3 个示例选题；并按 [11](./11-strategy-and-matrix.md) 与 [12](./12-monetization-and-traffic.md) 写清 `docs/matrix.md`（账号流量池隔离）和 `docs/monetization.md`（投流止损与私域承接）。**没有支柱与定位，后续所有自动化都会放大偏差。**

### 步骤 6：建规则文件

```bash
cat > app/rules/scoring_weights.yaml <<'EOF'
version: 1
weights:
  relevance: 0.30
  heat: 0.25
  differentiation: 0.20
  executability: 0.15
  timeliness: 0.10
thresholds:
  schedule: 4.0   # 加权后 0-5 分制
  hold: 3.2
EOF

cat > app/rules/bans.yaml <<'EOF'
version: 1
hard_block:            # 命中即拦截
  - 绝对化用语（最、第一、国家级、永久 等，需按最新法规维护）
  - 收益承诺 / 效果承诺
  - 未经核实的数字与机构名
require_human_review:  # 命中则强制人工终审
  - 医疗 / 金融 / 法律 / 教育
  - 时政 / 灾害 / 事故
  - 竞品指名
  - 未成年人相关
EOF
```

### 步骤 7：写第一个 LLM 调用（验证链路）

```bash
cat > scripts/llm_smoke.py <<'EOF'
import os, httpx
r = httpx.post(
    os.environ["LLM_BASE_URL"].rstrip("/") + "/chat/completions",
    headers={"Authorization": f"Bearer {os.environ['LLM_API_KEY']}"},
    json={
        "model": os.environ["LLM_MODEL_STRONG"],
        "messages": [{"role": "user", "content": "用一句话说明什么是内容支柱。"}],
        "temperature": 0.3,
    },
    timeout=60,
)
print(r.status_code, r.json()["choices"][0]["message"]["content"])
EOF
set -a && source .env && set +a && python scripts/llm_smoke.py
```

跑通即说明：网络、密钥、模型名都正确。

### 步骤 8：写第一版脚本提示词

`prompts/writer_v1.md`，按 [08-templates.md](./08-templates.md) 的骨架写，必须包含：

- 角色与单一职责
- 输入字段说明
- 硬约束（字数/时长/结构/禁用表达）
- 输出格式（建议直接输出 Markdown 脚本 + 末尾 JSON 元数据）
- 自检项（3–5 条可判定）
- 1–2 个高质量示例

### 步骤 9：手工跑通第一条全流程

不写自动化，用 CLI/手工把一条内容走完：

1. 插入一条选题（SQLite）
2. 写 Brief（照模板）
3. 用提示词生成脚本初稿 → 人工修改 → 记录改动幅度
4. 素材生产（先用现成工具，不写代码）
5. 质检（照清单逐项打勾）
6. 人工发布到抖音
7. 24h 后录入指标

**记录每一步耗时**，这就是阶段 1 的优化基线。

### 步骤 10：提交并建立节奏

```bash
git add -A && git commit -m "chore: 初始化 ai-media-ops 骨架"
git remote add origin <你的代码仓地址> && git push -u origin main
```

同时定两个固定节奏：

- **每天**：10 分钟看异常（发布、限流、负面评论）
- **每周**：60 分钟复盘（对照 [08-templates.md](./08-templates.md) 的周报模板）

---

## 6. 提示词与评测

### 提示词规范

- 一个 Agent 一个文件，文件名带版本：`writer_v1.md`、`writer_v2.md`
- 每次改动在文件头写：改了什么、为什么、对应哪次复盘
- 输出必须可解析（JSON 或固定 Markdown 结构）
- 约束写可判定的词，不写「有吸引力」

### 评测集

`eval/writer_cases.jsonl`，每行一个用例：

```json
{"id": "w001", "input": {"pillar": "...", "claim": "...", "platform": "douyin", "seconds": 45}, "expect": {"has_hook": true, "has_cta": true, "length_ok": true, "no_banned_words": true}}
```

`eval/run_eval.py` 做三件事：

1. 逐条跑提示词
2. 用规则 + 小模型判定 `expect`
3. 输出通过率与失败用例

**没有评测集，提示词优化就是玄学。** 每个 Agent 先攒 10–20 条用例。

---

## 7. 多平台适配要点（国内 4 端 + 海外 3 端，默认值需核验）

| 维度 | 抖音 | 小红书 | 视频号 | 快手 | X | TikTok | Facebook |
|---|---|---|---|---|---|---|---|
| 主力形式 | 竖屏短视频 | 图文 + 竖屏视频 | 竖屏短视频 | 竖屏短视频 | 短帖 / Thread | 竖屏短视频 | 帖文 / Reels |
| 比例/上限 | 9:16（≤600字） | 3:4 图 / 9:16 | 9:16 | 9:16（≤550字） | ≤280 字符/帖 | 9:16（15–60s） | 4:5 / 9:16 |
| 标题风格 | 强钩子、口语 | 关键词 + 情绪词 | 克制、可信 | 口语、直接 | 结论前置、锐利 | 前 2 秒视觉钩子 | 故事共鸣 + 提问 |
| 导流限制 | 严 | 严 | 中（微信生态） | 严 | 松（可挂外链/置顶） | 中（主页挂链门槛） | 中 |
| AI / 广告标识 | 按平台要求 | 按平台要求 | 按平台要求 | 按平台要求 | 需商业/AI 披露 | 强制 AI 标识开关 | 强制商业/AI 标注 |
| 数据获取 | 后台导出 + 第三方 | 后台导出 | 后台导出 | 后台导出 | 后台导出 / API | Creator Center | Meta Suite |

**落地动作**：当前七端内容规则维护在代码仓的 [`app/rules/platforms.json`](https://github.com/JiaCanZB/ai-media-ops/blob/main/app/rules/platforms.json)。这些是内部适配与质检规则，不是平台 API 接入清单；修改规则时记录核验日期与依据。

**跨平台复用原则**：一稿多平台必须按平台形式（视频时间轴 / 图集 / 短帖）与语言改写开头与结尾，不做原样搬运。

---

## 8. 账号与合规安全（自建特别注意事项）

1. **不要用主账号做自动化发布。** 起步一律人工发布；未来接 API 时用官方接口 + 最小权限。
2. **不写爬虫。** 用后台导出与第三方数据工具，省下的时间远多于风险。
3. **密钥不入库**：`.env` + `.gitignore`，定期轮换。
4. **日志留痕**：每条内容记录提示词版本、质检人、发布时间，出事可追溯。
5. **一键暂停**：`scripts/pause.py` 停调度 + 标记任务暂停，30 秒内生效。
6. **预算护栏**：日预算超限自动停止非必要任务（LLM 调用前检查累计成本）。
7. **高风险内容永不自动发布**：写进代码常量，不靠人记。

---

## 9. 成本控制

```
单条成本 = LLM 调用 + 图像/视频/TTS + 存储 + 数据工具 + 人工时间折算
```

控制手段：

- **模型分层**：分类/抽取用小模型，脚本与复盘用强模型
- **缓存**：相同输入不重复调用；脚本结构、封面模板、音色复用
- **批处理**：一次生成多条候选，人挑最优
- **日预算护栏**：超限降级或暂停
- **成本归因**：把 token 与费用记到 `tasks` 表，才知道该优化哪一步

**先记录 4 周再优化。** 一人团队的真实成本大头通常是时间，不是模型费用。

---

## 10. 一人自建常见坑

| 坑 | 表现 | 对策 |
|---|---|---|
| 过度工程 | 还没发内容就先搭框架 | 阶段 0 不写业务代码 |
| 维护失控 | 平台一改规则就崩 | 规则配置化 + 版本留痕 |
| 账号风险 | 自动化行为触发限流 | 不自动发布、不爬取、不批量 |
| 内容同质化 | AI 味重、结构雷同 | 风格指南 + 结构库 + 人工改写 |
| 无数据闭环 | 产量上去了，效果没提升 | 指标必录 + 每周复盘回写 |
| API 资质卡住 | 想自动发布但拿不到权限 | 人工发布不影响前 90 天目标 |
| 提示词漂移 | 改了说不清为什么 | 版本化 + 评测集回归 |

---

## 11. 阶段验收清单

### 阶段 0
- [ ] 定位、甜点区、3 条内容支柱与矩阵隔离表已成文
- [ ] 8 张核心表建好，能手工插入账号/信号/选题并查询
- [ ] 10 条内容全流程留痕
- [ ] 有每环节耗时基线

### 阶段 1
- [ ] LLM 客户端可用（超时/重试/成本记录）
- [ ] 选题打分、脚本、质检三个 Agent 可用
- [ ] 每个 Agent 有评测集且能跑回归
- [ ] 脚本初稿审核通过率 ≥ 70%

### 阶段 2
- [ ] 任务状态机、幂等键、重试生效
- [ ] 一键暂停实测有效
- [ ] 告警能推到手机
- [ ] 周复盘报告可自动生成并回写规则

### 阶段 3
- [ ] 四个平台规格配置化
- [ ] 单条内容人工投入不随平台数线性增长
- [ ] 跨平台归因口径清晰

---

## 12. 附录：v0.0.6 命令速查

在 [ai-media-ops](https://github.com/JiaCanZB/ai-media-ops) 的根目录运行。第一次上手用 Python 3.10+，不需要安装额外库。`demo` 是模拟业务演示，不是强制离线模式。它会尝试指定工具；若在配置了真实密钥的环境中启动，可能调用远程服务并产生费用。下面在**没有 `.env` 的干净检出**中清空继承的环境变量，再运行 Mock 演示。无需安装额外依赖，也不使用真实密钥。

```bash
(
  if [ -e .env ]; then
    printf '%s\n' '已有 .env：请换到干净检出运行，勿改现有配置。' >&2
    exit 1
  fi
  env -i PATH="$PATH" HOME="$HOME" OPS_TOOL=mock OPS_FALLBACK_TOOL=mock python3 -m app.cli demo
)
```

每次演示使用独立数据库和导出目录，不覆盖工作库数据。

同一个无密钥环境也可执行 `python3 -m app.cli project-demo --scenario normal`、`--scenario low-confidence` 或 `--scenario high-risk`。分别验证正常跨组交接、缺证上报与回派、高风险保留人工审核。命令输出审计文件路径。可加 `--decision-backend laya --decision-case primary-unavailable` 模拟 Laya 超时切到 Jev，换 `jev` 可验证反向。用 `primary-invalid` 验证无效输出切换；用 `both-unavailable`、`uncertain` 或 `human-review` 验证转人工及待审入库。只模拟路由，不加载真实模型。

### 五组工作流验收

在没有 `.env` 的 `ai-media-ops` 根目录运行。下列两个命令分别验证返工成功和审核结论冲突。两次运行各自生成独立目录。

```bash
env -i PATH="$PATH" HOME="$HOME" OPS_TOOL=mock OPS_FALLBACK_TOOL=mock python3 -m app.cli workflow-demo --scenario rework
env -i PATH="$PATH" HOME="$HOME" OPS_TOOL=mock OPS_FALLBACK_TOOL=mock python3 -m app.cli workflow-demo --scenario invalid-audit
```

下表使用默认参数，未启用判断后端。替换 `--scenario` 后的场景名即可逐项验证。即使命令正常退出，也要查看顶层 `status`。所有场景都应有 `auto_publish=false`。

| 场景 | 返工次数 `reworks` | 最终 `status` | 核对结果或转人工原因 `escalate.issue` |
|---|---:|---|---|
| `normal` | 0 | `awaiting_manual_packaging` | 第 1 版通过，待人工打包 |
| `rework` | 1 | `awaiting_manual_packaging` | 第 1 版错图、字幕错误，第 2 版重新审核通过 |
| `rework-exhausted` | 2 | `awaiting_human` | `rework_limit`，第 3 版仍有问题 |
| `high-risk` | 0 | `awaiting_human` | `risk_requires_human`，高风险优先处理 |
| `stale-audit` | 1 | `awaiting_human` | `missing_or_stale_audit`，第 2 版收到第 1 版审核单，`audit_state=stale` |
| `missing-audit` | 0 | `awaiting_human` | `missing_or_stale_audit`，未收到审核单，`audit_state=missing` |
| `invalid-audit` | 0 | `awaiting_human` | `audit_gate_mismatch`，引用匹配但闸门结论冲突，`audit_state=matched` |
| `missing-evidence` | 0 | `awaiting_human` | `missing_evidence`，数据组停止，未产生草稿或验收单 |

**如何核对一次运行**

1. 按终端输出的 `audit` 路径打开 `workflow_trace.json`。在 `artifacts` 中找 `artifact_id=acceptance` 的 `body`，检查 `outcome`、`audit_state`、`draft` 和 `audit`。例如 `rework` 通过时，两条引用的 `revision` 均为 2，审核单的 `parent_refs[0].digest` 等于第 2 版草稿的 `digest`。
2. 如需人工复核，在 `events` 中找 `kind=escalate`，记录 `project_id`、`task_id`、`revision` 和 `issue`。用终端输出的 `database` 路径打开同次运行的 `workflow.db`。下面的只读查询应返回同一任务，`error` 对应 `issue`。正常交付时查询应返回零行。

   ```sql
   SELECT id, state, error FROM tasks
   WHERE step = 'group_v006.manual_review' AND state = 'awaiting_review';
   ```

3. 缺证时补核来源，错版时找回对应稿件和审核单，结论冲突时核对原始问题和闸门。演示使用固定样本，重跑会新建项目，原待审记录不会自动恢复。工作库的 `approve` 只用于规则提案，不能处理这类任务。

**参数边界**　`--max-reworks` 可设 0–10 次，通常默认 1 次，`rework-exhausted` 默认 2 次。`stale-audit` 要先完成一次返工，设为 0 会提前得到 `rework_limit`。可重复传入 `--workers creative=1 --workers audit=1`，每组限 1 或 2 人。`--decision-case` 需同时指定 `--decision-backend laya` 或 `jev`。选择 `uncertain` 会在交审核前转人工，此时没有验收单。

### 日常命令与重新质检

工作环境中的现有入口：

```bash
python3 -m app.cli init                  # 初始化工作库
python3 -m app.cli seed --platform douyin # 仅在测试库生成示例选题和内容；记录输出中的两个 ID
python3 -m app.cli --help                # 查看当前入口和参数
python3 -m app.cli tools                 # 查看工具配置状态
python3 -m app.cli health                # 查看中枢健康报告
python3 -m app.cli tasks                 # 查看队列统计
python3 -m unittest discover -s tests -v   # 建议仍在无密钥的干净检出运行
```

在干净测试库先运行 `init` 和 `seed`。将下面两个示例值替换成刚才输出的真实 ID，再按顺序执行。不要对正式运营库运行 `seed`。

```bash
TOPIC_ID='替换为 seed 输出中的 topic_id'
CONTENT_ID='替换为 seed 输出中的 content_id'
python3 -m app.cli score --topic "$TOPIC_ID"
python3 -m app.cli write --content "$CONTENT_ID"
python3 -m app.cli qc --content "$CONTENT_ID"
python3 -m app.cli report
```

普通 `write` 成功后，稿件回到 `in_review`，旧质检报告、质检工具、时间和闸门结论一并清空。空白或无效正文不会覆盖原稿。重新执行 `qc` 时，只有布尔值 `true`、空问题列表且硬规则通过才算质检合格，仍要看闸门是否要求人审。若提示质检期间稿件或选题已变更，先核对当前脚本、Brief、平台和选题风险，再对该稿重新执行 `qc`。

周报默认统计当前 UTC 周（周一至周日），也可指定历史周，例如 `python3 -m app.cli report --week 2026-W50`。周报只纳入该周的已有记录；`seed` 创建的是选题与内容，不会补入指标。自动采集、跨平台改写命令、独立打包命令、指标导入和实验查询目前不是已交付的 CLI，不在快速上手中执行。

**下一步**：先用 Mock 看清现有流程，再写定位和三条内容支柱；从一个国内平台人工跑通发稿和复盘，再扩展到其他平台。
