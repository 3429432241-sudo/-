# ClassFlow v1.1 · 系统优化与完善

《信息系统分析与设计》期末上机考试成果。基于教师发放的 ClassFlow v1.0 原型，完成三项核心优化：名单导入健壮性（A1）、教师身份安全鉴权（A3）、课堂全过程数据 GitHub 归档（A5）。

## 运行方式（必须走 HTTP，不能双击 HTML）

```bash
cd classflow-v11
python -m http.server 8765
# 浏览器打开 http://127.0.0.1:8765/html教材/index.html
```

或用 VS Code 的 Live Server 打开 `html教材/index.html`。

## 语法检查（考试明确要求）

```bash
node --check classflow.js
node --check classflow-cloud.js
node --check classflow-archive.js
```

## 自动化测试（加分项）

```bash
node test/run-tests.js
# 预期：17 通过 / 0 失败
```

## 功能与入口

| 功能 | 位置 | 说明 |
|---|---|---|
| A1 名单健壮性 | 悬浮条 → 名单 → 解析并预览 | 非法/重复学号标红并跳过、专业空填「未填写」、成功/跳过统计 |
| A3 安全鉴权 | 悬浮条 → 互动 → 身份选教师 | SHA-256 摘要比对，源码无明文口令；原演示口令仍可用 |
| A5 数据归档 | 悬浮条 → 归档 | 本地预览（不联网）或提交到自己的 GitHub 仓库 |

## 待你补全的配置（重要）

1. **仓库地址**：已按你提供的 `https://github.com/3429432241-sudo/666` 配置为 `3429432241-sudo/666`（`classflow.js:16` 与 `classflow-archive.js:33`，你的公开仓库）。现场归档可用「本地预览」离线模式演示，也可配 PAT 真实提交到这个自建仓库；⚠️ 禁止写教师仓库 `DSDH-ar/ISAD`。
2. **GitHub 令牌**：正式提交归档时输入对该仓库有 Contents 写权限的 PAT。令牌只在本次会话内存中使用，不写入源码、不随名单上传。
3. **演示口令**：教师口令沿用原演示口令（SHA-256 摘要为 `ff2cb24…c93a`），输入原口令即可通过鉴权。

## 隐私与安全说明

- 归档数据学号仅保留后 6 位，姓名仅保留姓氏（数据最小必要原则）。
- 前端仅保存口令摘要，源码/控制台无明文凭据。
- 验证阶段不写线上生产数据；本地预览模式完全离线。

## 交付文档

- `ClassFlow系统优化与完善_完整交付文档.md` — **完整版 D1～D8**（推荐主文档，代码位置已全部校正）
- `交付文档_续写.md` — D3 第4节起～D8 的续写部分（供对照）
- `CHANGELOG.md` — 版本变更日志

## 文件说明

- `classflow.js` — 主逻辑（名单、考勤、上传、互动、归档入口）
- `classflow-cloud.js` — 云端互动数据层（鉴权改造在此文件）
- `classflow-archive.js` — 课堂数据归档模块（新增）
- `style.css` — 样式（末尾追加优化项样式）
- `html教材/index.html` — 运行入口页
- `index.html` — 门户跳转页（自动跳到 html教材/index.html）
- `vendor/` — 本地内置库（云端 SDK、xlsx 解析库，不依赖 CDN）
- `pages/appendix.html` — 教材附录页（入口页链接目标）
- `选课名单.json` — 名单数据文件
- `test/run-tests.js` — 自动化测试脚本
- `exam-design.md` — 考试设计原文（参考）
