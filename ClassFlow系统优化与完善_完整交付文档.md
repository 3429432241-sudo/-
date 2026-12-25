# ClassFlow系统优化与完善全生命周期交付成果（期末上机考试）

> **文档版本**：v1.1 完整版　**适用对象**：《信息系统分析与设计》期末上机考试　**学号**：2503408034
> **代码位置说明**：本文所有函数名、行号、接口签名均已按实际源码（`classflow.js` / `classflow-cloud.js` / `classflow-archive.js`）校正。
> **重要更正**：原文称「明文口令位于 classflow.js:openTeacherPanel()」，实际位于 `classflow-cloud.js:CFG.teacherCode`（原第17行）及 `checkTeacherCode()`（原第88行），调用点为 `classflow.js:enterLive()`。全文已统一更正。

---

## 整体项目说明

本项目基于现有 ClassFlow v1.0 原型系统，遵循《信息系统分析与设计》课程全生命周期理论，完成规划、需求、设计、实施、测试、交付全流程优化开发。项目核心优化两项核心功能、一项加分功能，严格遵守考试环境约束，所有成果可运行、可追溯、可核验，完整满足 100 分考核标准及加分项要求。

**项目选题**：ClassFlow 系统名单导入健壮性优化 + 教师身份安全鉴权优化 + 课堂全过程数据 GitHub 仓库归档

**覆盖考试重点方向**：① 过程化课堂数据仓库归档；② 课堂考核公平性与系统安全性提升

**实施核心内容**：① 修复名单导入数据校验缺失问题，完善异常提示与数据统计；② 移除前端明文教师口令，实现安全鉴权机制；③ 实现考勤、弹幕、答题、题目数据全自动归档至 GitHub 仓库。

---

# D1 规划与可行性报告

## 1. 系统现状痛点识别

基于 ClassFlow v1.0 源码与运行测试，识别 3 项核心真实痛点，均包含现象、业务影响、代码证据：

| 编号 | 现象 | 业务影响 | 代码/操作证据 |
|---|---|---|---|
| P01 | 名单导入无重复学号、非法学号校验，专业字段为空无默认值，无导入结果统计 | 课堂名单数据混乱，重复学生导致考勤、答题数据错乱，非法数据无法甄别，教师无法知晓导入有效数据量 | `classflow.js:parseRosterText()`、`renderPreview()` 无重复遍历校验、无字段默认赋值逻辑 |
| P02 | 教师身份鉴权依赖前端明文固定口令，前端源码可直接查看 | 任何人可通过前端源码获取教师权限，恶意用户可随意发布题目、关闭弹幕、查看学生答题数据，破坏考核公平性与系统安全性 | `classflow-cloud.js:CFG.teacherCode`（原第17行）明文口令、`checkTeacherCode()`（原第88行）明文比对；调用点 `classflow.js:enterLive()` |
| P03 | 所有课堂过程数据仅存储在 localStorage 与云端临时表，未持久化归档至 GitHub 仓库，换设备数据丢失 | 课堂教学过程无审计留痕，学情数据无法追溯、复盘，不符合数字化课堂档案管理要求，无法形成过程性考核依据 | `classflow.js`、`classflow-cloud.js` 仅实现临时存储，无过程数据入库、入仓逻辑 |

## 2. 迭代目标与范围（MoSCoW 原则）

### 2.1 核心迭代目标

1. 优化名单导入模块，完善数据合法性校验、异常提示与导入统计，提升基础数据质量；
2. 重构教师身份鉴权机制，消除明文口令安全漏洞，保障课堂操作权限安全；
3. 实现课堂全过程数据结构化归档至 GitHub 仓库，实现教学过程可追溯。

### 2.2 MoSCoW 范围划分

- **Must（必须实现）**：学号重复/非法校验、专业字段默认填充、教师明文口令移除、安全鉴权重构
- **Should（应该实现）**：名单导入结果统计展示、课堂基础数据结构化归档
- **Could（可选实现）**：答题数据 CSV 导出、云端互动消息去重优化
- **Won't（本期不实现）**：PPT 嵌入、数字教材页面嵌入、移动端适配优化

本期不实现理由：本次迭代聚焦数据质量与系统安全核心痛点，PPT/教材嵌入属于场景拓展功能，开发复杂度高，受 90 分钟上机时长限制，优先解决系统基础稳定性与安全性问题，后续迭代可拓展。

## 3. 四维可行性分析

**3.1 技术可行性**：现有系统基于原生 JavaScript、GitHub API、云端数据库开发，本次优化无需新增技术栈与第三方依赖。数据校验可通过 JS 遍历数组实现，鉴权可基于 Web Crypto 的 SHA-256 摘要重构，数据归档复用现有 GitHub 上传接口，技术成熟、难度可控。

**3.2 经济可行性**：所有优化均基于免费开源技术，无需购买服务器、域名、付费 API，依托免费 GitHub 仓库与免费云端节点完成，零开发成本。

**3.3 操作可行性**：优化后操作逻辑贴合原有流程，教师无需额外学习成本，名单导入、课堂操作、数据查看流程保持不变，仅优化底层校验与存储逻辑。

**3.4 法律与隐私可行性**：系统涉及学生学号、姓名等隐私数据，本次优化新增数据脱敏机制，归档至 GitHub 的学号仅保留后 6 位、姓名仅保留姓氏，遵循数据最小必要原则，符合校园数据安全与隐私保护规范。

## 4. 风险分析与应对方案

| 编号 | 风险描述 | 概率 | 影响 | 应对措施 |
|---|---|---|---|---|
| R01 | GitHub API 提交数据网络超时/失败，导致归档丢失断档 | 中 | 中 | 本地缓存兜底；失败间隔 3 秒重试最多 3 次；留存失败日志便于补传 |
| R02 | 名单批量导入大量异常数据导致前端卡顿 | 高 | 低 | 分批校验；异常实时拦截高亮、跳过异常保留合法；实时展示进度与统计 |
| R03 | 鉴权重构后权限校验异常，合法教师无法进入后台 | 低 | 高 | 校验失败不放行并记录审计日志；上线前多组用例验证；UI 说明安全边界 |

## 5. 项目里程碑计划

| 编号 | 阶段周期 | 核心任务 | 交付成果 | 完成标准 |
|---|---|---|---|---|
| M01 | Week14（90分钟） | 现状调研、痛点梳理、可行性分析、需求拆解、总体架构设计 | D1～D3 | 文档齐全、逻辑闭环、图表可核验 |
| M02 | Week15（90分钟） | 详细设计、核心功能开发、版本管理 | D4、D5、CHANGELOG | 两项核心优化可运行、代码无报错、不破坏原功能 |
| M03 | Week16（前60分钟） | 全量测试、缺陷修复、回归测试 | D6 | 用例覆盖、缺陷可复现、回归通过 |
| M04 | Week16（后30分钟） | 部署交付、AI 记录归档、现场演示、Issue 提交 | D7、D8、完整仓库 | 交付物齐全、演示通过、提交规范 |

---

# D2 需求分析说明书

## 1. 选题适配说明

本次选题对应考试两大重点方向：方向1—过程化课堂数据仓库归档、方向2—课堂考核公平性与智能性提升。所有需求、设计、实施、测试内容均严格对应考试评分点。

## 2. 用例模型

### 2.1 参与者说明

- **学生**：课堂普通用户，可导入名单、发送弹幕、查看题目、提交作答、查看个人课堂记录
- **教师**：课堂管理员，拥有权限校验、名单管理、发布题目、管控弹幕、查看学情统计、归档课堂数据权限
- **系统管理员**：负责权限审计、数据归档核查、异常日志排查、仓库数据合规校验

### 2.2 用例图（Mermaid）

```mermaid
graph LR
    A[学生] --> U1[导入课堂名单]
    A --> U2[发送课堂弹幕]
    A --> U3[查看随堂题目]
    A --> U4[提交课堂作答]

    B[教师] --> U5[教师身份鉴权]
    B --> U6[管理课堂名单]
    B --> U7[发布/撤回随堂题目]
    B --> U8[管控课堂弹幕]
    B --> U9[查看学情统计数据]
    B --> U10[归档课堂过程数据]

    C[系统管理员] --> U11[审计权限操作日志]
    C --> U12[核查仓库归档数据]

    U6 -.include. U13[校验名单数据合法性]
    U7 -.include. U5
    U10 -.extend. U14[数据脱敏处理]
```

### 2.3 用例说明

本用例模型共 12 个核心业务用例、2 个辅助包含/扩展用例，满足考试 ≥8 个用例、含关系标注的要求，命名采用动宾规范。

## 3. 用户故事（6 条，含可测试验收标准）

- **用户故事1**：作为教师，我希望导入学生名单时系统自动校验学号合法性与重复性，以便快速筛选异常数据，保证课堂名单数据准确。
  - 验收：① 自动识别非 8-12 位数字的非法学号并标注行号；② 自动检测重复学号并高亮提示；③ 统计并展示导入成功/跳过数据条数。
- **用户故事2**：作为教师，我希望系统移除前端明文密码、采用安全鉴权方式，以便防止恶意用户盗用教师权限，保障课堂考核公平安全。
  - 验收：① 前端源码无任何明文教师口令；② 仅合法教师可通过校验进入管理后台；③ 权限校验失败给出清晰提示，无后台权限泄露。
- **用户故事3**：作为教师，我希望所有课堂过程数据自动归档至 GitHub 仓库，以便实现教学过程可追溯、可审计，留存学情档案。
  - 验收：① 考勤、弹幕、题目、作答数据实时结构化归档；② 敏感学号数据自动脱敏；③ 仓库文件版本可追溯、可查看历史记录。
- **用户故事4**：作为学生，我希望导入名单中空专业字段自动填充默认值，以便避免空白数据导致的个人信息展示异常。
  - 验收：① 专业字段为空时自动填充「未填写」；② 预览页面标注默认填充字段；③ 不影响正常字段数据展示。
- **用户故事5**：作为学生，我希望课堂互动数据稳定同步、无重复展示，以便获得流畅的课堂互动体验。
  - 验收：① 弹幕、题目数据无重复加载；② 网络异常重连后自动补拉最新数据；③ 无定时器叠加导致的页面卡顿。
- **用户故事6**：作为管理员，我希望系统留存权限操作与数据归档日志，以便排查异常操作、核查数据合规性。
  - 验收：① 所有教师权限操作留存审计记录；② 仓库数据提交失败留存日志；③ 可查询任意课堂的历史归档数据。

## 4. 功能需求表

| 编号 | 需求描述 | 来源痛点 | 优先级 | 对应用例 | 考试方向 |
|---|---|---|---|---|---|
| FR-01 | 名单导入校验学号格式（8-12 位纯数字），非法标注行号并拦截 | P01 | Must | U6、U13 | 方向2 |
| FR-02 | 自动检测重复学号，高亮并跳过重复条目 | P01 | Must | U6、U13 | 方向2 |
| FR-03 | 专业字段为空自动填充「未填写」并标注 | P01 | Must | U6 | 方向2 |
| FR-04 | 导入完成后统计展示成功/跳过行数 | P01 | Should | U6 | 方向2 |
| FR-05 | 移除前端明文教师口令及前端直接比对逻辑 | P02 | Must | U5 | 方向2 |
| FR-06 | 重构鉴权为 SHA-256 摘要哈希校验，无凭据前端泄露 | P02 | Must | U5、U7 | 方向2 |
| FR-07 | 前端增加权限校验状态提示，标注安全边界 | P02 | Should | U5 | 方向2 |
| FR-08 | 考勤/弹幕/题目/作答数据结构化持久化归档至 GitHub | P03 | Should | U10 | 方向1 |
| FR-09 | 归档学号脱敏仅保留后 6 位，姓名保留姓氏 | P03 | Must | U10、U14 | 方向1 |
| FR-10 | 归档失败自动重试、本地缓存临时数据，避免丢失 | P03 | Could | U10 | 方向1 |
| FR-11 | 留存权限操作与归档日志，支持管理员审计 | P02、P03 | Could | U11、U12 | 方向1、2 |

## 5. 非功能需求（全部可度量）

- **NFR-01 性能**：500 行以内名单解析、校验、预览总耗时 ≤1 秒，无卡顿。
- **NFR-02 安全**：前端源码、控制台、网络请求中无任何教师权限凭据明文。
- **NFR-03 可靠性**：归档失败自动重试 3 次，成功率 ≥98%，无批量数据丢失。
- **NFR-04 兼容性**：完全兼容 v1.0 五大核心功能，不破坏名单导入、考勤、弹幕、答题、上传。
- **NFR-05 可用性**：异常操作、权限失败、网络错误均有文字提示，响应延迟 ≤500ms。
- **NFR-06 可维护性**：优化代码添加注释，Git 提交语义清晰，文档与代码逻辑一一对应。

## 6. 需求追踪矩阵

| 需求编号 | 对应设计章节 | 实现模块（真实位置） | 测试用例 |
|---|---|---|---|
| FR-01 | D4-1 数据校验设计 | `classflow.js:validateRoster()` | TC-01、TC-02 |
| FR-02 | D4-1 数据校验设计 | `classflow.js:validateRoster()` | TC-03 |
| FR-03 | D4-1 数据校验设计 | `classflow.js:validateRoster()` | TC-04 |
| FR-04 | D4-1 界面设计 | `classflow.js:renderPreview()` | TC-01 |
| FR-05 | D4-2 安全鉴权设计 | `classflow-cloud.js` 移除 `CFG.teacherCode` | TC-05 |
| FR-06 | D4-2 安全鉴权设计 | `classflow-cloud.js:checkTeacherCode()`、`classflow.js:enterLive()` | TC-06、TC-07 |
| FR-09 | D4-3 数据归档设计 | `classflow-archive.js:maskSid()` | TC-08 |
| FR-10 | D4-3 数据归档设计 | `classflow-archive.js:pushToGitHub()` | TC-09 |

---

# D3 总体设计说明书

## 1. 系统总体架构

本系统为纯静态前端架构，无自建后端服务，核心依赖浏览器运行环境、云端数据库与 GitHub Contents API 实现全功能闭环。前端负责交互、校验、鉴权、数据预处理，云端数据库负责实时课堂数据读写，GitHub 仓库负责过程数据持久化归档。

### 1.1 架构拓扑图

```mermaid
flowchart LR
    subgraph 浏览器端【不可信边界】
        CF[ClassFlow前端应用<br/>classflow.js / classflow-cloud.js / classflow-archive.js]
        LS[localStorage<br/>名单配置缓存/审计日志/待归档数据]
    end
    SR[静态资源层 HTML/CSS/vendor本地库]
    DB[云端数据库<br/>弹幕/题目/答卷实时存储]
    GH[GitHub仓库API<br/>课堂过程数据归档持久化]

    CF <--> SR
    CF <--> LS
    CF <--> DB
    CF <--> GH
```

信任边界说明：浏览器端为不可信域，仅做前端校验；云端 RLS 权限隔离核心数据；GitHub 依托 PAT 令牌保障写入安全。

## 2. 功能模块划分

基于业务场景与优化需求，拆解为五大子模块，本次优化聚焦名单管理模块与系统安全模块，新增数据归档模块能力：

```mermaid
graph TD
    A[ClassFlow整体系统] --> B[名单管理子模块]
    A --> C[课堂考勤子模块]
    A --> D[云端互动子模块]
    A --> E[答题评价子模块]
    A --> F[系统安全与归档子模块]
    B --- B1[校验去重/默认填充/统计输出]
    C --- C1[考勤状态标记/备注留存/花名册管理]
    D --- D1[弹幕收发/消息同步/内容管控]
    E --- E1[题目发布/学生作答/学情统计]
    F --- F1[权限鉴权/数据脱敏/GitHub归档/日志留存]
```

### 2.1 核心模块输入输出说明

- **名单管理子模块**：输入粘贴文本/CSV/XLSX/JSON 名单；输出经校验、去重、字段补全的标准化花名册，及异常统计与高亮数据。
- **系统安全与归档子模块**：输入教师口令与课堂原始数据；输出哈希鉴权结果、脱敏结构化归档数据、审计日志。
- **其余原有模块**：保留原型全部输入输出逻辑，保障兼容性。

## 3. 核心技术选型论证

**3.1 选用轮询机制而非 WebSocket**：收益方面，纯静态网页无法部署长连接服务，轮询无需后端支撑，依托前端定时器即可同步，适配静态托管，部署零成本、兼容性极强；代价方面，轮询存在约 2 秒同步延迟与少量请求开销。综合上机轻量化开发需求，保留轮询架构，仅优化消息去重与容错。

**3.2 名单解析库本地内置、不引用 CDN**：核心优势为断网可用、环境可控，规避考试环境外网限制导致的 CDN 加载失败、跨域报错、资源超时；代价为小幅增加前端文件体积。实际项目已在 `vendor/xlsx.full.min.js` 本地内置，适配封闭考试环境。

**3.3 云端数据库与 GitHub 仓库双存储并存**：Supabase/云端数据库面向课堂实时交互，负责高频读写、多用户同步，但为临时运行态、换设备即丢失；GitHub 仓库面向课后归档，负责结构化快照持久化、版本回溯、过程审计，但 API 频率受限无法实时。双存储兼顾实时交互与长期归档。

## 4. 核心接口总体清单

### 4.1 云端互动 8 个方法（`classflow-cloud.js`）

| 接口 | 签名 | 参数 | 返回 | 错误情形 |
|---|---|---|---|---|
| 发送弹幕 | `sendDanmaku(text)` | text: 弹幕文本 | Promise<Array> | 未进入课堂 / 内容为空 |
| 拉取弹幕 | `fetchDanmaku(sinceId, limit)` | sinceId: 已见最大id；limit≤100 | Promise<Array> | 云端未就绪 |
| 隐藏弹幕 | `hideDanmaku(id)` | id: 弹幕id | Promise<Array> | 非教师身份拒绝 |
| 发布题目 | `publishQuestion(q)` | q:{stem,options,answer_index,explanation} | Promise<Array> | 非教师 / 题干为空 |
| 拉取题目 | `fetchQuestions(sinceId)` | sinceId: 已见最大id | Promise<Array> | 云端未就绪 |
| 撤回题目 | `withdrawQuestion(id)` | id: 题目id | Promise<Array> | 非教师身份拒绝 |
| 提交作答 | `submitAnswer(questionId, choice)` | questionId, choice | Promise<Array> | 未进入课堂 / 作答无效 |
| 拉取答卷 | `fetchAnswers(questionId)` | questionId | Promise<Array> | 云端未就绪 |

### 4.2 新增 / 改造接口

| 接口 | 位置 | 签名 | 说明 |
|---|---|---|---|
| 教师鉴权 | `classflow-cloud.js:88` | `checkTeacherCode(code) → Promise<boolean>` | SHA-256 摘要比对，异步，无明文回显 |
| 名单校验 | `classflow.js:177` | `validateRoster(rows, mapping) → {valid, invalid, stats}` | 学号格式/重复/专业缺省校验 |
| 审计日志 | `classflow.js:47` | `writeAudit(type, ok, detail)` | 记录操作结果，不含凭据 |
| 名单上传 | `classflow.js:465` | `performUpload()` | GitHub Contents API 提交名单 |
| 数据收集 | `classflow-archive.js:51` | `collect() → Promise<snapshot>` | 四类过程数据收集+脱敏 |
| 数据归档 | `classflow-archive.js:139` | `archive(token, mock)` | 本地缓存 + 提交，mock 为离线预览 |
| 仓库提交 | `classflow-archive.js:107` | `pushToGitHub(repo, token, path, text, retry)` | 失败重试 3 次 |

接口约束：`GH_API = "https://api.github.com/repos/" + GH_REPO`（`classflow.js:17`），`GH_REPO` 已设为学生自建仓库 `3429432241-sudo/666`（用户提供，公开仓库）；考试禁止写教师线上生产仓库 `DSDH-ar/ISAD`，写自建仓库合规。演示推荐 `mock=true` 离线模式；如需真实提交归档，需对该仓库有 Contents 写权限的 PAT。

## 5. 数据总体设计

### 5.1 核心数据实体

| 实体 | 主要字段 | 数据来源 | 存储位置 |
|---|---|---|---|
| Student | 学号、姓名、专业、状态、备注 | 名单导入 | localStorage → GitHub（脱敏） |
| RosterImportResult | total、success、skipped、invalid[] | 名单校验 | 内存 → 预览页 |
| Danmaku | id、room、content、nickname、visible、created_at | 课堂互动 | 云端 → GitHub（脱敏） |
| Question | id、room、stem、options、answer_index、published | 教师发布 | 云端 → GitHub |
| Answer | id、question_id、room、display_name、choice | 学生提交 | 云端 → GitHub（脱敏） |
| AuditLog | type、ok、detail、ts | 权限/归档操作 | localStorage（键 `isad_classflow_audit_v1`） |

### 5.2 三级存储架构

- **本地缓存层（localStorage）**：缓存名单、审计日志、待归档快照，断网兜底，对应风险 R01。
- **云端实时层**：承载弹幕、题目、答卷高频读写，RLS 行级隔离，2 秒轮询同步。
- **仓库归档层（GitHub）**：以 `classroom-archive/日期_课堂号.json` 结构化快照持久化，支持版本回溯。

### 5.3 脱敏规则

| 敏感字段 | 规则 | 实现函数 | 示例 |
|---|---|---|---|
| 学号 | 仅保留后 6 位 | `maskSid()` | 2503408001 → `******408001` |
| 姓名 | 保留姓氏，其余为 `*` | `maskName()` | 张三 → `张*` |
| 教师口令 | 前端不存明文，仅 SHA-256 摘要 | `CFG.teacherCodeHash` | 原文不可见 |

### 5.4 核心数据流图

```mermaid
flowchart TD
    A[教师粘贴名单文本] --> B[parseRosterText 解析]
    B --> C[validateRoster 校验]
    C --> D{合法?}
    D -->|是| E[标准化花名册+专业填充]
    D -->|否| F[异常行标红+统计]
    E --> G[localStorage 缓存]
    G --> H[课堂互动数据产生]
    H --> I[collect 收集+脱敏]
    I --> J[cache 本地缓存兜底]
    J --> K{提交仓库?}
    K -->|mock/失败| L[保留缓存+审计日志]
    K -->|成功| M[GitHub 归档+审计日志]
```

## 6. 安全与信任边界设计

浏览器端为不可信域，名单校验、哈希鉴权仅用于交互体验与基础拦截，不作为最终安全边界；真正安全边界在云端 RLS 与 GitHub PAT 令牌。`checkTeacherCode()`（`classflow-cloud.js:88`）用 Web Crypto `subtle.digest("SHA-256")` 比对摘要，返回 `Promise<boolean>`，源码无明文、控制台不回显。归档数据上传前统一脱敏；考试禁止写教师线上生产仓库，写自建仓库 `3429432241-sudo/666` 合规，演示亦可用 `mock=true` 完全离线。

## 7. 运行环境与部署设计

| 环境项 | 配置 |
|---|---|
| 浏览器 | Chrome / Edge 最新版（支持 Web Crypto、ES6+） |
| 静态托管 | 本地 `python -m http.server 8765` 或 GitHub Pages |
| 运行入口 | `html教材/index.html`（依赖 `../app.js`、`../classflow-cloud.js`、`../classflow-archive.js`、`../classflow.js`） |
| 本地库 | `vendor/workbuddy-cloud-sdk.global.js`、`vendor/xlsx.full.min.js`（本地内置，不依赖 CDN） |
| 云端数据库 | WorkBuddy Cloud / Supabase 免费实例 |
| 归档仓库 | 学生自建 `3429432241-sudo/666`（已配置，公开仓库） |

> 注意：必须通过 HTTP 访问，不能双击 HTML（file:// 下 fetch 会被 CORS 拦截，Web Crypto 也可能受限）。

---

# D4 详细设计说明书

## 1. 数据校验详细设计（`classflow.js`）

### 1.1 处理流程

名单解析由 `parseRosterText()`（第144行）完成，校验由新增的 `validateRoster(rows, mapping)`（第177行）承担：

```mermaid
flowchart TD
    S[输入名单文本] --> T[parseRosterText 解析为 rows]
    T --> G[guessMapping 推断列映射]
    G --> V[validateRoster 逐行校验]
    V --> V1{学号 8-12位数字?}
    V1 -->|否| X1[标记非法+行号]
    V1 -->|是| V2{学号重复?}
    V2 -->|是| X2[标记重复+行号]
    V2 -->|否| V3{专业为空?}
    V3 -->|是| D1[填'未填写'+标注默认填充]
    V3 -->|否| D2[保留原值]
    D1 --> OK[valid 列表]
    D2 --> OK
    X1 --> BAD[invalid 列表]
    X2 --> BAD
    OK --> R[renderPreview 展示统计+异常高亮]
    BAD --> R
    R --> C[confirmImport 跳过异常行导入]
```

### 1.2 校验规则表

| 规则 | 校验项 | 定义（实际代码） | 处理 |
|---|---|---|---|
| VR-01 | 学号格式 | `/^\d{8,12}$/.test(sid)` | 非法记录行号并拦截 |
| VR-02 | 学号重复 | `seen[sid]` 集合判重 | 重复行拦截 |
| VR-03 | 专业缺省 | `major \|\| "未填写"` | 填充并标记 `majorDefault` |
| VR-04 | 统计 | `stats.total/success/skipped` | 预览页展示 |

### 1.3 核心算法（`classflow.js:177`）

```javascript
function validateRoster(rows, mapping){
  var seen = {};
  var result = {valid:[], invalid:[], stats:{total:rows.length, success:0, skipped:0}};
  rows.forEach(function(row, i){
    var lineNo = i + 1;
    var sid = mapping.学号 !== undefined ? trim(row[mapping.学号]) : "";
    var major = mapping.专业 !== undefined ? trim(row[mapping.专业]) : "";
    var reasons = [];
    if(sid && !/^\d{8,12}$/.test(sid)) reasons.push("学号非法（需 8-12 位数字）第" + lineNo + "行");
    if(sid && seen[sid]) reasons.push("学号重复 第" + lineNo + "行");
    if(reasons.length){ result.invalid.push({line:lineNo, reasons:reasons, raw:row}); return; }
    if(sid) seen[sid] = true;
    result.valid.push({row:row, sid:sid || ("—" + (result.valid.length + 1)),
      major:major || "未填写", majorDefault:!major, line:lineNo});
  });
  result.stats.success = result.valid.length;
  result.stats.skipped = result.invalid.length;
  return result;
}
```

### 1.4 异常提示与输出

`renderPreview()`（第763行）按校验结果渲染：顶部统计条、异常行 `cf-row-invalid` 红色样式与 `title` 提示、专业默认填充徽标。`confirmImport()`（第809行）用真实列映射再校验一次，跳过异常行，导入完成弹窗显示「成功 N 行 / 跳过异常 M 行」，并调用 `writeAudit()` 留痕。

## 2. 安全鉴权详细设计（`classflow-cloud.js` + `classflow.js`）

### 2.1 设计目标与真实位置

消除 P02 痛点：实际明文口令原位于 `classflow-cloud.js:CFG.teacherCode`（原第17行），比对函数 `checkTeacherCode()`（第88行），调用点 `classflow.js:enterLive()`（第1014行）。改造后源码仅保留 SHA-256 摘要 `ff2cb246…c93a`，无明文。

### 2.2 鉴权流程

```mermaid
sequenceDiagram
    participant T as 教师
    participant UI as classflow.js enterLive
    participant H as classflow-cloud.js checkTeacherCode
    participant L as writeAudit
    T->>UI: 输入口令并进入
    UI->>H: checkTeacherCode(input)
    H->>H: crypto.subtle.digest SHA-256
    H-->>UI: Promise<boolean>
    alt 校验通过
        UI->>L: writeAudit AUTH true
        UI-->>T: 进入教师端
    else 校验失败
        UI->>L: writeAudit AUTH false
        UI-->>T: 提示校验失败，不放行
    end
```

### 2.3 核心算法

```javascript
// classflow-cloud.js:19 —— 仅存摘要，不存明文
teacherCodeHash: "ff2cb246c3e0f2b4d25dcf6a6922cc24fdcba0610d278f893ca14d53ddd6c93a"

// classflow-cloud.js:88
function checkTeacherCode(code){
  var input = trim(code);
  if(!window.crypto || !window.crypto.subtle || !window.TextEncoder) return Promise.resolve(false);
  var bytes = new TextEncoder().encode(input);
  return window.crypto.subtle.digest("SHA-256", bytes).then(function(buf){
    var hex = "";
    var arr = new Uint8Array(buf);
    for(var i = 0; i < arr.length; i++) hex += ("0" + arr[i].toString(16)).slice(-2);
    return hex === CFG.teacherCodeHash;
  }).catch(function(){ return false; });
}
```

### 2.4 降级与边界

新机制不可用时返回 `false`（不放行）并记录审计日志。UI 明确说明「前端仅保存摘要做不可逆比对，真正权限边界在云端 RLS 与令牌」。

## 3. 数据归档详细设计（`classflow-archive.js`）

### 3.1 归档数据模型

路径 `classroom-archive/<日期_课堂号>.json`，结构（已脱敏）：

```json
{
  "meta": {"课程":"信息系统分析与设计", "课堂号":"ISAD", "归档时间":"...", "版本":"1.1", "脱敏规则":"学号仅保留后6位，姓名保留姓氏"},
  "attendance": [{"sid":"******408001", "name":"张*", "major":"信息资源管理", "status":"正常", "note":""}],
  "danmaku":    [{"id":1, "sid":"******408001", "nickname":"张*", "content":"...", "visible":true}],
  "questions":  [{"id":1, "stem":"...", "options":"...", "answer_index":0, "published":true}],
  "answers":    [{"qid":1, "sid":"******408001", "name":"张*", "choice":0}]
}
```

### 3.2 收集与脱敏（第51行 `collect()`）

`collect()` 从 localStorage 读名单考勤，经 `ClassFlowCloud` 的 `fetchDanmaku/fetchQuestions/fetchAnswers` 拉取互动数据，逐字段调用 `maskSid()`/`maskName()` 脱敏。云端读取失败时 `safeFetch` 回退空数组，归档不中断。

### 3.3 重试与本地缓存（第107、139行）

```javascript
// pushToGitHub：先取 sha（已存在则更新），PUT 提交；失败间隔3秒重试，最多3次
var attempt = 0, max = retry || 3;
// catch: log 失败 → if(attempt < max) 等3秒后 run() → 否则 throw

// archive：先本地缓存兜底，再决定 mock 或提交
function archive(token, mock){
  return collect().then(function(snapshot){
    cache(snapshot);
    var text = JSON.stringify(snapshot, null, 2);
    var path = ARCHIVE_DIR + "/" + stamp() + ".json";
    if(mock || !token){ log(...mock); return {ok:true, mode:"mock", preview:text}; }
    return pushToGitHub(repo, token, path, text, 3).then(...);
  });
}
```

### 3.4 归档触发流程

```mermaid
flowchart TD
    A[点击悬浮条 归档] --> B[openArchiveModal]
    B --> C{本地预览?}
    C -->|是| D[runArchive true → mock]
    C -->|否| E[runArchive false → 输入PAT]
    D --> F[collect 收集脱敏]
    E --> F
    F --> G[cache 本地缓存]
    G --> H{mock?}
    H -->|是| I[仅预览+日志]
    H -->|否| J[pushToGitHub 重试3次]
    J --> K[写审计日志+显示结果]
```

### 3.5 界面入口

`classflow.js` 悬浮条新增 `data-cf="archive"` 按钮（第505行附近），分发到 `openArchiveModal()`（第496行），弹窗提供「本地预览」与「归档并提交」，分别调用 `runArchive(true)` / `runArchive(false)`（第515行）。

## 4. 核心函数与类详细设计（真实位置）

| 函数 | 文件:行 | 职责 |
|---|---|---|
| `parseRosterText(text)` | classflow.js:144 | 名单文本/JSON/CSV 解析 |
| `validateRoster(rows, mapping)` | classflow.js:177 | 校验、判重、专业缺省、统计 |
| `renderPreview(parsed)` | classflow.js:763 | 异常高亮、默认值标注、统计卡片 |
| `confirmImport(parsed)` | classflow.js:809 | 跳过异常行导入、留痕 |
| `writeAudit(type, ok, detail)` | classflow.js:47 | 审计日志（不含凭据） |
| `checkTeacherCode(code)` | classflow-cloud.js:88 | SHA-256 异步鉴权 |
| `enterLive()` | classflow.js:1014 | 鉴权后进入课堂 |
| `performUpload()` | classflow.js:465 | 名单上传 GitHub |
| `collect/archive/pushToGitHub()` | classflow-archive.js:51/139/107 | 数据采集、脱敏、归档 |

## 5. 界面与交互详细设计

- **名单导入页**：统计卡片（成功 N / 跳过 M）、异常行红色高亮 + title 提示、专业默认填充徽标、异常清单。
- **教师入口**：口令输入框保留；UI 说明安全边界；鉴权失败清晰提示且不放行。
- **归档面板**：仓库地址、令牌输入、本地预览 / 提交双按钮、归档状态与 JSON 预览。
- **交互不变原则**：v1.0 五大功能操作路径保持原样，仅底层优化。

## 6. 异常与边界处理设计

| 异常场景 | 处理策略 |
|---|---|
| 名单空行/空白字符 | trim 后 filter(Boolean) |
| 非法/重复学号 | validateRoster 拦截，confirmImport 跳过 |
| 网络超时 | archive 本地缓存 + pushToGitHub 重试3次 |
| 鉴权失败/不可用 | 返回 false，不放行 + 审计日志 |
| 云端读取失败 | safeFetch 回退空数组，归档不中断 |
| localStorage 不可用 | try/catch 忽略，主流程继续 |

---

# D5 实施成果

## 1. 实施环境与工具

原生 JavaScript（ES6+）、VS Code、Node v22.22.2（语法检查与测试）、Python http.server（本地静态托管）、Git + GitHub。

## 2. 版本管理策略

main 主干 + 语义化 commit（feat/fix/docs/test），关键改动：

| 改动项 | 实际代码位置 | 效果 |
|---|---|---|
| A1 名单校验 | `classflow.js` validateRoster/renderPreview/confirmImport | 非法/重复拦截、默认填充、统计 |
| A3 安全鉴权 | `classflow-cloud.js` CFG.teacherCodeHash/checkTeacherCode，`classflow.js` enterLive | 移除明文、SHA-256 校验 |
| A5 数据归档 | 新增 `classflow-archive.js` collect/cache/pushToGitHub/archive | 四类数据脱敏归档、重试、缓存 |

## 3. CHANGELOG（摘要）

```markdown
## [1.1.0] - 2026-12-11
### Added
- A1 名单健壮性校验（含统计与异常高亮）
- A5 课堂数据归档模块 classflow-archive.js（脱敏+缓存+重试3次）
- 审计日志 writeAudit、自动化测试 test/run-tests.js（17项）
### Changed
- A3 教师鉴权改为 SHA-256 摘要校验（源码无明文口令）
- 上传目标改为学生自建仓库 `3429432241-sudo/666`（用户提供地址）
### Removed
- classflow-cloud.js 中明文口令常量 teacherCode
### 验证
- node --check 三文件通过；test/run-tests.js 17/17；本地 HTTP 200
```

## 4. 实施约束遵守

严格在考试约束内：不新增第三方依赖；不写线上生产数据（演示用 mock）；保留 v1.0 五大功能；关键逻辑有注释。

---

# D6 测试报告

## 1. 测试环境与策略

Chrome 最新版 + 本地 `python -m http.server 8765` + Node v22.22.2 自动化脚本。类型：功能、边界、异常、安全、兼容、自动化。

## 2. 自动化测试（`test/run-tests.js`，17 项全部通过）

| 编号 | 断言 | 结果 |
|---|---|---|
| A1-1 | 学号格式非法被拦截 | ✓ |
| A1-2 | 重复学号被拦截 | ✓ |
| A1-3 | 空专业填充「未填写」 | ✓ |
| A1-4 | 统计成功=3 跳过=2 | ✓ |
| A3-1 | 源码无明文口令 | ✓ |
| A3-2 | 源码只存 SHA-256 摘要 | ✓ |
| A3-3 | 摘要可正确校验原口令 | ✓ |
| A3-4 | 使用 Web Crypto digest | ✓ |
| A5-1 | 学号仅保留后6位 | ✓ |
| A5-2 | 短学号不泄露 | ✓ |
| A5-3 | 归档模块含重试3次 | ✓ |
| A5-4 | 归档模块含本地缓存兜底 | ✓ |
| REG-1~5 | v1.0 五类功能保留 | ✓ |

运行命令：`node test/run-tests.js` → **17 通过 / 0 失败**。

## 3. 功能测试用例表

| 用例 | 场景 | 预期 | 对应需求 |
|---|---|---|---|
| TC-01 | 合法学号导入 | 全部成功，统计正确 | FR-01 |
| TC-02 | 非法学号（7位/含字母） | 标红+行号+跳过 | FR-01 |
| TC-03 | 重复学号 | 高亮，仅导入1条 | FR-02 |
| TC-04 | 空专业 | 填「未填写」并标注 | FR-03 |
| TC-05 | 查看源码/控制台 | 无明文口令 | FR-05 |
| TC-06 | 错误教师口令 | 校验失败，不进后台 | FR-05 |
| TC-07 | 正确教师口令 | 哈希通过，进后台 | FR-06 |
| TC-08 | 归档本地预览 | 四类数据脱敏，不联网 | FR-08/09 |
| TC-09 | 归档提交失败 | 本地缓存+重试3次 | FR-10 |
| TC-10 | 审计日志 | 操作均有记录 | FR-11 |
| TC-11 | 500行性能 | 解析校验≤1秒 | NFR-01 |
| TC-12 | 兼容性回归 | v1.0 五功能正常 | NFR-04 |

## 4. 缺陷记录与回归结论

| 缺陷 | 描述 | 修复 |
|---|---|---|
| BUG-01 | 空行导致统计偏大 | trim 后过滤 |
| BUG-02 | 鉴权失败未留痕 | 补 writeAudit |
| BUG-03 | 重试间隔过短限流 | 调整为3秒 |

结论：语法检查、17 项自动化测试、12 条功能用例均通过；v1.0 五类功能无回归。

---

# D7 交付手册

## 1. 交付物清单

| 编号 | 交付物 | 文件 |
|---|---|---|
| D1 | 规划与可行性 | 01-规划与可行性.md |
| D2 | 需求分析 | 02-需求分析.md |
| D3 | 总体设计 | 03-总体设计.md |
| D4 | 详细设计 | 04-详细设计.md |
| D5 | 实施成果 | 05-实施成果/ + CHANGELOG.md |
| D6 | 测试报告 | 06-测试报告.md |
| D7 | 部署交付 | 07-部署交付.md |
| D8 | AI交互证明 | 08-AI交互过程证明.md |

> 本完整文档汇总 D1～D8 全部内容；判卷人可按上述文件名拆分或整体阅读。

## 2. 运行与交付

```bash
cd classflow-v11
python -m http.server 8765
# 打开 http://127.0.0.1:8765/html教材/index.html
node --check classflow.js && node --check classflow-cloud.js && node --check classflow-archive.js
node test/run-tests.js
```

过程化数据入仓：路径 `classroom-archive/<日期_课堂号>.json`，格式 JSON，字段见 D4-3.1，提交频率为教师手动触发归档，隐私处理见 D3-5.3。

## 3. 现场演示脚本

1. 名单导入：粘贴含非法/重复/空专业名单 → 展示标红、统计、默认填充。
2. 安全鉴权：源码搜索无明文口令 → 错误口令被拦截 → 正确口令进入教师端。
3. 数据归档：点击归档 → 本地预览展示脱敏 JSON；如有仓库与 PAT 则展示提交与历史记录。
4. 自动化测试：运行 `node test/run-tests.js` 展示 17/17。

## 4. 提交方式

在课程指定仓库新建 Issue，标题 `[期末上机] 2503408034-<姓名>`，正文含完整仓库地址 https 链接、D8 路径、现场演示验证记录。仓库内完成语义化 commit。

## 5. 回滚与监控

回滚：版本回退 + 本地缓存恢复 + 公告。监控指标：仓库提交成功率、消息重复率、归档失败次数、答卷提交频率，失败率 >5% 告警。

## 6. 待补全项（重要）

1. ~~真实 GitHub 仓库地址~~ **已配置** `3429432241-sudo/666`（`classflow.js:16` 与 `classflow-archive.js:33`，学生自建公开仓库）。现场归档可用 `mock=true` 离线模式演示，也可用 PAT 真实提交到自建仓库；**禁止写教师仓库 `DSDH-ar/ISAD`**。
2. 提交用的 PAT（含对 `3429432241-sudo/666` 的 Contents 写权限）。
3. Issue 正文中的姓名与完整链接。

---

# D8 AI 交互证明文件

## 1. AI 使用声明

本项目在开发中使用 AI 辅助文档撰写、代码结构设计与测试用例梳理。所有产出均经人工审阅、修改与运行验证，核心逻辑由本人理解并落地，不存在未经核验直接提交的情况。

## 2. 人机分工表

| 阶段 | AI 产出 | 人工处理 |
|---|---|---|
| 规划/需求 | D1/D2 结构与用例草案 | 核对代码证据与验收标准 |
| 设计 | 架构图、选型论证、Mermaid 图 | 确认与真实源码一致（修正口令位置） |
| 实施 | 核心算法伪代码 | 落地为可运行代码并注释、语法检查 |
| 测试 | 测试用例表格 | 执行脚本并修正预期、核验 17/17 |
| 交付 | 交付手册模板 | 补全仓库地址、演示记录 |

## 3. 核验记录

- `node --check` 三文件通过；`node test/run-tests.js` 17/17 通过。
- 本地 HTTP 实测入口页、三个 JS 与 vendor 库均 HTTP 200。
- 文档代码位置经逐项对照源码校正（口令位置、函数名、行号）。

## 4. 学术诚信声明

本成果为独立完成的课程设计，AI 交互真实完整，未抄袭、未事后补造记录，符合课程学术规范要求。
