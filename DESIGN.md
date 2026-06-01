# TimeCompass · 可执行开发规格

版本：v0.3  
状态：Phase 2 基础设施已完成，Phase 3/4 产品面建设中  
目标读者：负责实现 TimeCompass 的开发者 / Agent

---

## 0. 产品定义

TimeCompass 是一个自生长的 RPG 式生活记录系统。用户只输入自己实际做了什么，系统将行为拆解为原子活动，并映射到一棵会随记录生长的技能树上。

系统不设置任务、不追踪打卡、不催促用户完成目标。它只把用户已经发生的行为整理成可观察的结构，让用户看见自己正在把时间投向哪里。

### 0.1 核心原则

1. **诚实记录**：只记录已经发生的行为，不创建待办、不生成目标。
2. **结构生长**：除一级域之外，分类树由用户行为和 AI 分析逐步生成。
3. **主分类 + 标签**：每个原子活动必须有一个唯一主分类，同时允许多个标签表达跨域属性。
4. **只反映，不评价**：系统输出事实、趋势和问题，不给建议、不鼓励、不责备。
5. **用户拥有配置权**：用户可以输入自己的 API Key / API URL / 模型名，系统通过 OpenAI 兼容格式调用模型。

---

## 1. 当前工程基线

### 1.1 当前项目状态

- 技术栈：React + Vite
- 当前数据：Supabase 已接入；无登录 / 无配置时仍保留 `localStorage` mock 数据
- 当前 AI：Supabase Edge Function 调用用户配置的 OpenAI 兼容模型；本地模式保留关键词 mock 分析
- 当前 UI：暗色结构化工作台，包含工作台、日志、技能树、周报、设置五个视图

### 1.2 已验证状态

- `npm run build`：通过
- `npm run lint`：通过
- `src/App.jsx` 已拆分并保持在 120 行以内
- 样式已从入口 CSS 拆到 `styles/` 与 `styles/features/`
- `package.json` 已声明 `lucide-react`、`recharts`、`@supabase/supabase-js`

### 1.3 当前完成度

已完成：

- Supabase 项目配置、数据库 migration、RLS 基础策略
- 邮箱登录 / 注册
- LLM 设置保存、模型列表拉取
- 日志解析 Edge Function 第一版
- 前端工作台、日志、技能树、周报、设置基础视图
- API Key 加密保存
- Vercel 生产部署基础配置

未完成：

- 待确认节点的接受 / 重命名 / 合并 Edge Function 与真实前端操作
- `analyze-log` JSON Schema 严格校验与完整失败记录
- `exp_history` 写入、节点总 EXP / 峰值更新
- 节点详情页与估算时间编辑
- 真实周报告生成任务
- 完整浏览器 E2E 验证

---

## 2. MVP 范围

### 2.1 MVP 目标

Phase 2 的目标是把当前本地 mock 原型升级为云端可用版本：

1. 接入 Supabase Auth / Database / Edge Functions。
2. 用户可以配置 OpenAI 兼容模型提供方。
3. 日志提交后由真实 LLM 解析为结构化原子活动。
4. 系统保存原始日志、解析结果、分类节点、经验值、标签和待确认节点。
5. 前端显示技能树、日志流、解析结果和待确认节点操作。

### 2.2 MVP 必须包含

- 邮箱登录 / 注册
- 用户模型配置页
  - API URL
  - API Key
  - 模型名
  - 测试连接 / 拉取模型列表
- 日志输入与提交
- LLM 解析日志
- 主分类 + 标签
- 待确认节点
  - 接受
  - 重命名
  - 合并到已有节点
- 经验值计算
- 技能阶段显示
- 基础技能树视图
- 基础节点详情
- 基础周报告生成

### 2.3 MVP 不做

- 社交、分享、排行榜
- 任务系统、目标系统、打卡系统
- 移动端原生 App
- 多人协作
- 复杂通知系统
- 自动购买或托管 LLM Key

---

## 3. 用户流程

### 3.1 首次使用

1. 用户注册 / 登录。
2. 系统创建 4 个一级域根节点：
   - 工作
   - 学习
   - 生活
   - 健康
3. 用户进入模型配置页。
4. 用户填写 API URL、API Key、模型名。
5. 用户点击“测试连接”。
6. 测试成功后进入主界面。

### 3.2 日常记录

1. 用户打开 TimeCompass。
2. 主界面显示技能树摘要：
   - 生长中节点
   - 休眠节点
   - 待确认节点
3. 用户输入自然语言日志，例如：

```text
教了6小时雅思阅读课，课间15分钟海贼王练日语听力，晚上30分钟西语语法。
```

4. 前端提交日志到 Edge Function。
5. Edge Function 调用 OpenAI 兼容 LLM。
6. LLM 返回结构化 JSON。
7. 后端校验 JSON。
8. 系统写入：
   - 原始日志
   - 原子活动
   - 分类节点 / 待确认节点
   - 标签
   - 经验值历史
9. 前端显示即时反馈。

### 3.3 待确认节点处理

当系统发现新分类节点时，不直接永久写入技能树，而是创建待确认节点。

用户可以：

- **接受**：节点转为正式节点。
- **重命名**：节点改名后转为正式节点。
- **合并**：把待确认节点合并到一个已有节点。

待确认节点仍然可以承载活动和经验值；合并时，相关活动和经验值迁移到目标节点。

---

## 4. 分类树规格

### 4.1 树结构

```text
根（你的生活）
├── 工作
├── 学习
├── 生活
└── 健康
```

一级域由系统创建，不可删除。二级及以下节点由 AI 提议并经用户确认后成为正式节点。

### 4.2 节点状态

节点状态包括：

| 状态 | 含义 |
|------|------|
| `system` | 系统根节点或一级域 |
| `pending` | AI 创建，等待用户确认 |
| `active` | 已确认且近期有投入 |
| `dormant` | 连续 14 天无投入 |
| `merged` | 已合并到其他节点 |

### 4.3 主分类与标签

每个原子活动必须有：

- 一个 `primary_category_node_id`
- 零个或多个标签

示例：

```json
{
  "activity": "读教学方法书",
  "primary_category_path": ["学习", "阅读输入", "教育方法"],
  "tags": ["教学", "方法论", "阅读"]
}
```

规则：

- 主分类用于经验值归属和技能树生长。
- 标签用于跨域检索、统计和解释。
- 标签不创建树节点，除非同一标签长期稳定出现，并由 AI 提议生成待确认节点。

### 4.4 新节点生成规则

当 LLM 判断某个活动无法落到现有正式节点时：

1. 选择最匹配的一级域。
2. 生成语义明确的二级或三级节点名。
3. 创建 `pending` 节点。
4. 将活动暂时挂到该 `pending` 节点。
5. 在前端提示用户确认。

禁止创建以下节点名：

- 其他
- 杂项
- 未分类
- 一般事务
- 日常

### 4.5 节点合并规则

当用户将节点 A 合并到节点 B：

1. A 的状态变为 `merged`。
2. A 记录 `merged_into_node_id = B.id`。
3. A 下所有活动的主分类迁移到 B。
4. A 的经验历史合并到 B。
5. 系统保存一次分类偏好记录，用于后续 AI 分类参考。

---

## 5. 经验值系统

### 5.1 默认公式

```text
EXP = minutes × quality_multiplier
```

### 5.2 明确默认参数

| 质量 | multiplier | 判断依据 |
|------|------------|----------|
| `deep` | `1.5` | 明确表达沉浸、专注、长时间不受打扰 |
| `normal` | `1.0` | 普通日常投入，无明显质量描述 |
| `fragmented` | `0.75` | 间隙完成、时间短、被打断 |
| `passive` | `0.5` | 被迫、无奈、非主动选择 |

### 5.3 时间推断规则

LLM 必须优先提取用户明确写出的时间。

当用户没有写时间时：

- `minutes_estimation_type = "inferred"`
- 默认估算值为 `25`
- `confidence` 必须低于 `0.7`
- 前端必须显示“估算时间”，允许用户编辑

### 5.4 衰减规则

默认参数：

| 参数 | 默认值 |
|------|--------|
| 衰减触发 | 连续 14 天无活动 |
| 普通节点衰减率 | 每日当前经验值 `0.5%` |
| 主业节点衰减率 | 每日当前经验值 `0.25%` |
| 经验值下限 | 历史峰值的 `20%` |
| 暂停衰减 | 用户手动设置日期区间 |

主业节点定义：

- 默认无主业节点。
- 用户可以手动把一个或多个节点标记为主业。
- 主业标记不由 AI 自动决定。

### 5.5 阶段标识

| 阶段 | 条件 |
|------|------|
| 萌芽 | `total_exp < 100` |
| 生长 | `100 <= total_exp < 500` |
| 茁壮 | `500 <= total_exp < 2000` |
| 精通 | `total_exp >= 2000` |
| 休眠 | 连续 14 天无投入 |
| 复苏 | 休眠后重新出现投入，持续 7 天内显示 |

阶段用于视觉呈现，不作为奖励。

---

## 6. AI 调用规格

### 6.1 OpenAI 兼容配置

用户配置项：

| 字段 | 示例 | 说明 |
|------|------|------|
| `api_base_url` | `https://api.openai.com/v1` | OpenAI 兼容 API 根地址 |
| `api_key` | `sk-...` | 用户自有 Key |
| `model` | `gpt-4.1-mini` | 用于日志解析的模型 |

要求：

- API Key 不写入前端代码。
- API Key 不进入 Git。
- 前端只把用户输入提交到后端保存。
- 后端调用模型时使用用户自己的配置。
- 生产环境中 API Key 必须加密存储。
- API Key 在 UI 中默认脱敏显示。
- API Key 不写入前端日志、后端日志或错误详情。

### 6.1.1 API URL 安全边界

由于 `api_base_url` 由用户输入，后端必须校验：

- 只允许 `https://` URL。
- 禁止访问 localhost、内网 IP、link-local 地址和 metadata 地址。
- 禁止跟随重定向到非 HTTPS 或内网地址。
- 请求超时默认 `30s`。
- 响应体大小必须有限制，默认不超过 `2MB`。
- 失败时返回明确错误，不重试隐藏失败。

### 6.2 拉取模型列表

后端提供接口：

```text
POST /api/llm/models
```

请求：

```json
{
  "api_base_url": "https://api.openai.com/v1",
  "api_key": "sk-..."
}
```

行为：

1. 请求 `{api_base_url}/models`。
2. 使用 `Authorization: Bearer <api_key>`。
3. 返回模型 ID 列表。
4. 如果 provider 不支持 `/models`，返回明确错误，不静默降级。

### 6.3 日志解析接口

后端提供接口：

```text
POST /api/logs/analyze
```

请求：

```json
{
  "raw_text": "教了6小时雅思阅读课，课间15分钟海贼王练日语听力。",
  "timezone": "Asia/Shanghai"
}
```

响应：

```json
{
  "log_entry_id": "uuid",
  "activities": [
    {
      "activity": "教授雅思阅读课",
      "minutes": 360,
      "minutes_estimation_type": "explicit",
      "quality": "normal",
      "quality_multiplier": 1,
      "exp_awarded": 360,
      "primary_category_path": ["工作", "教学执行", "雅思阅读"],
      "primary_category_status": "pending",
      "tags": ["雅思", "教学", "阅读"],
      "confidence": 0.91
    }
  ],
  "pending_nodes": [
    {
      "path": ["工作", "教学执行", "雅思阅读"],
      "reason": "现有技能树中没有雅思阅读教学节点"
    }
  ]
}
```

### 6.4 LLM 输出 JSON Schema

LLM 必须输出可解析 JSON，不允许输出 Markdown。

```json
{
  "type": "object",
  "required": ["activities"],
  "properties": {
    "activities": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": [
          "activity",
          "minutes",
          "minutes_estimation_type",
          "quality",
          "primary_category_path",
          "tags",
          "confidence"
        ],
        "properties": {
          "activity": { "type": "string" },
          "minutes": { "type": "number", "minimum": 1 },
          "minutes_estimation_type": {
            "type": "string",
            "enum": ["explicit", "inferred"]
          },
          "quality": {
            "type": "string",
            "enum": ["deep", "normal", "fragmented", "passive"]
          },
          "primary_category_path": {
            "type": "array",
            "minItems": 2,
            "items": { "type": "string" }
          },
          "tags": {
            "type": "array",
            "items": { "type": "string" }
          },
          "confidence": {
            "type": "number",
            "minimum": 0,
            "maximum": 1
          }
        }
      }
    }
  }
}
```

### 6.5 解析失败规则

不允许静默成功。

当 LLM 调用失败、JSON 解析失败、Schema 校验失败时：

1. 后端返回明确错误。
2. 前端显示失败原因。
3. 原始日志可保存为 `analysis_status = "failed"`。
4. 不写入虚假的活动、经验值或节点。

---

## 7. 数据库规格

### 7.1 表结构

#### `profiles`

```text
id uuid primary key references auth.users(id)
email text
timezone text not null default 'Asia/Shanghai'
created_at timestamptz not null default now()
```

#### `llm_settings`

```text
id uuid primary key
user_id uuid not null references profiles(id)
api_base_url text not null
api_key_encrypted text not null
model text not null
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
```

#### `category_nodes`

```text
id uuid primary key
user_id uuid not null references profiles(id)
parent_id uuid references category_nodes(id)
name text not null
level int not null
status text not null -- system | pending | active | dormant | merged
is_primary_work boolean not null default false
merged_into_node_id uuid references category_nodes(id)
first_activity_at timestamptz
last_activity_at timestamptz
total_exp numeric not null default 0
peak_exp numeric not null default 0
created_at timestamptz not null default now()
updated_at timestamptz not null default now()
```

#### `log_entries`

```text
id uuid primary key
user_id uuid not null references profiles(id)
raw_text text not null
analysis_status text not null -- pending | succeeded | failed
analysis_error text
llm_raw_response jsonb
created_at timestamptz not null default now()
```

#### `atomic_activities`

```text
id uuid primary key
user_id uuid not null references profiles(id)
log_entry_id uuid not null references log_entries(id)
primary_category_node_id uuid not null references category_nodes(id)
activity_description text not null
minutes numeric not null
minutes_estimation_type text not null -- explicit | inferred
quality text not null -- deep | normal | fragmented | passive
quality_multiplier numeric not null
exp_awarded numeric not null
confidence numeric not null
activity_at timestamptz not null
created_at timestamptz not null default now()
```

#### `activity_tags`

```text
id uuid primary key
user_id uuid not null references profiles(id)
atomic_activity_id uuid not null references atomic_activities(id)
tag text not null
created_at timestamptz not null default now()
```

#### `exp_history`

```text
id uuid primary key
user_id uuid not null references profiles(id)
category_node_id uuid not null references category_nodes(id)
date date not null
exp_gained numeric not null default 0
exp_decayed numeric not null default 0
net_exp numeric not null
created_at timestamptz not null default now()
unique(user_id, category_node_id, date)
```

#### `category_preferences`

```text
id uuid primary key
user_id uuid not null references profiles(id)
source_node_id uuid references category_nodes(id)
target_node_id uuid references category_nodes(id)
pattern text not null
created_at timestamptz not null default now()
```

#### `achievements`

```text
id uuid primary key
user_id uuid not null references profiles(id)
achievement_type text not null
category_node_id uuid references category_nodes(id)
triggered_at timestamptz not null default now()
description text not null
```

#### `weekly_reports`

```text
id uuid primary key
user_id uuid not null references profiles(id)
week_start date not null
week_end date not null
report_json jsonb not null
created_at timestamptz not null default now()
unique(user_id, week_start)
```

### 7.2 权限要求

所有用户数据表必须启用 Row Level Security。

基础规则：

- 用户只能读写 `user_id = auth.uid()` 的记录。
- Edge Function 在需要服务端权限时使用 service role，但必须显式校验目标用户。
- 不允许跨用户读取技能树、日志、设置或报告。

---

## 8. 后端任务

### 8.1 Edge Functions / API

| 名称 | 用途 |
|------|------|
| `save-llm-settings` | 保存用户模型配置 |
| `list-llm-models` | 使用用户 API URL / Key 拉取模型列表 |
| `analyze-log` | 调用 LLM 分析日志并写入数据库 |
| `confirm-category-node` | 接受 / 重命名 / 合并待确认节点 |
| `apply-exp-decay` | 每日经验衰减 |
| `generate-weekly-report` | 生成周结构报告 |

### 8.2 定时任务

| 任务 | 默认频率 | 行为 |
|------|----------|------|
| 经验值衰减 | 每日 04:00 | 对连续 14 天无活动节点应用衰减 |
| 休眠检测 | 每日 04:00 | 将符合条件的节点标记为 `dormant` |
| 周报告 | 每周日 22:00 | 生成上一个自然周报告 |
| 成就检测 | 每日 04:20 | 检测行为模式并写入成就 |

---

## 9. 前端架构规划

下一步开发前必须拆分 `src/App.jsx`。禁止继续在入口组件中堆叠业务逻辑、mock 数据、工具函数和多个页面组件。

### 9.1 目标目录

```text
src/
  app/
    App.jsx
    routes.js
  components/
    layout/
      Sidebar.jsx
      MainLayout.jsx
    journal/
      JournalInput.jsx
      AnalysisResult.jsx
      JournalList.jsx
    tree/
      SkillTreeView.jsx
      PendingNodePanel.jsx
      NodeDetail.jsx
    reports/
      WeeklyReportView.jsx
    shared/
      EmptyState.jsx
      Button.jsx
  pages/
    DashboardPage.jsx
    JournalPage.jsx
    SkillTreePage.jsx
    SettingsPage.jsx
    WeeklyReportPage.jsx
  services/
    supabaseClient.js
    llmSettingsService.js
    logService.js
    categoryService.js
    reportService.js
  utils/
    exp.js
    dates.js
    quality.js
    errors.js
  types/
    domain.js
  styles/
    tokens.css
    layout.css
    components.css
```

### 9.2 拆分原则

- 页面组件只负责编排，不包含业务计算。
- API 调用集中在 `services/`。
- 经验值、阶段、衰减等纯逻辑集中在 `utils/`。
- 类型和枚举集中在 `types/`。
- 单个文件目标不超过 300 行。
- 单个函数目标不超过 50 行。

### 9.3 第一轮重构验收

完成拆分后：

- `src/App.jsx` 不超过 120 行。
- 无未使用 import / 变量。
- 不存在空 `catch`。
- `npm run lint` 通过。
- `npm run build` 通过。
- `package.json` 明确声明所有运行时依赖。

---

## 10. UI 规格

### 10.1 主要视图

| 视图 | 必须展示 |
|------|----------|
| Dashboard | 技能树摘要、活跃节点、休眠节点、快速日志输入 |
| Journal | 日志输入、历史日志、解析状态、原子活动 |
| Skill Tree | 树状节点、阶段、休眠状态、待确认节点 |
| Node Detail | 节点经验趋势、近期活动、标签分布 |
| Settings | API URL、API Key、模型名、测试连接、拉取模型 |
| Weekly Report | 活跃线、休眠线、结构观察、一个问题 |

### 10.2 交互要求

- 日志提交时显示处理中状态。
- LLM 失败时显示明确错误。
- 待确认节点必须可见，不埋在设置页。
- 估算时间必须可编辑。
- 用户确认节点前，不阻断继续记录。

### 10.3 语气要求

系统文案遵守：

- 冷静
- 精确
- 不煽情
- 不鼓励
- 不评判
- 不给建议

允许的问题形式：

```text
这条线已经 14 天没有新记录。它现在在你的生活里处于什么位置？
```

禁止的建议形式：

```text
建议你每天抽 15 分钟继续练习。
```

---

## 11. 周报告规格

周报告包含：

```json
{
  "active_lines": [
    {
      "node_id": "uuid",
      "name": "日语听力",
      "exp_gained": 120,
      "minutes": 90
    }
  ],
  "dormant_lines": [
    {
      "node_id": "uuid",
      "name": "西语口语",
      "days_inactive": 14
    }
  ],
  "new_nodes": [
    {
      "node_id": "uuid",
      "name": "雅思阅读"
    }
  ],
  "observation": "本周记录主要集中在工作和语言输入。",
  "question": "这些记录反映的是阶段性需求，还是长期结构正在改变？"
}
```

规则：

- 只描述事实和结构。
- 不给行动建议。
- 不设置下周目标。
- 不比较用户与他人。

---

## 12. 成就规格

成就不弹窗、不奖励，只作为历史标记。

| 成就 | 触发条件 |
|------|----------|
| 深耕者 | 某正式节点连续 30 天有投入 |
| 觉醒 | 某休眠节点重新获得活动 |
| 破界 | 一级域下出现新的正式二级节点 |
| 密集突袭 | 单日在某节点投入超过 180 分钟 |
| 跨域者 | 用户将节点合并 / 移动到不同一级域 |
| 均衡日 | 单日在 3 个以上一级域有投入 |
| 千时碑 | 某节点累积经验超过 60000 |

---

## 13. 开发阶段

### Phase 2：数据层 + 真实 AI

- [x] 拆分 `src/App.jsx`
- [x] 修复 lint 问题
- [x] 补齐运行时依赖声明
- [x] 创建 Supabase 项目配置
- [x] 建立数据库迁移
- [x] 配置 Auth
- [x] 实现 LLM 设置保存
- [x] 实现模型列表拉取
- [x] 实现日志解析 Edge Function
- [ ] 实现待确认节点流程
- [x] 实现主分类 + 标签存储

### Phase 3：经验值 + 技能树

- [x] 实现经验值计算
- [x] 实现技能阶段
- [ ] 实现衰减任务
- [x] 实现技能树视图
- [ ] 实现节点详情页
- [ ] 实现估算时间编辑

### Phase 4：报告 + 成就

- [ ] 实现周报告生成
- [x] 实现周报告页面
- [ ] 实现休眠检测
- [ ] 实现成就检测
- [ ] 实现分类偏好学习

### Phase 5：上线准备

- [ ] RLS 审计
- [x] API Key 加密存储
- [ ] PWA 配置
- [ ] 移动端优化
- [ ] 性能优化
- [x] Vercel 部署
- [ ] Supabase 生产环境配置

---

## 14. Done Criteria

任一开发阶段完成必须满足：

- 对应功能可在浏览器中手动走通。
- `npm run lint` 通过。
- `npm run build` 通过。
- 数据写入真实 Supabase 表。
- 失败路径有可见错误。
- 不存在静默吞错。
- 不存在把新功能继续塞进 `src/App.jsx` 的情况。

---

## 15. 非目标

TimeCompass 不做：

- 任务管理器
- OKR 工具
- 番茄钟
- 习惯打卡
- AI 教练
- 社交成长社区

它是一套行为记录和结构映射系统。
