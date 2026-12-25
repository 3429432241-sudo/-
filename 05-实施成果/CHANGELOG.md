# CHANGELOG

## [1.1.0] - 2026-12-11

### Added
- A1 名单导入健壮性：学号 8-12 位数字校验、重复学号检测、专业缺省填充「未填写」、导入成功/跳过统计。
- A5 课堂全过程数据归档模块 `classflow-archive.js`：考勤/弹幕/题目/答卷结构化脱敏归档，本地缓存兜底、失败重试 3 次。
- 审计日志 `writeAudit()`：记录鉴权、导入、归档操作结果，不含凭据明文。
- 自动化测试脚本 `test/run-tests.js`（17 项，覆盖 A1/A3/A5 与功能回归）。
- 悬浮条新增「归档」工具入口与归档预览弹窗。

### Changed
- A3 教师鉴权：移除明文口令比对，改为 SHA-256 摘要不可逆校验（源码仅存摘要）。
- 上传目标仓库配置为学生自建仓库 `3429432241-sudo/666`（用户提供地址，公开仓库；考试禁止写教师仓库 DSDH-ar/ISAD，写自建仓库合规；演示可用 mock 离线模式）。
- 互动入口 UI 增加安全边界说明。
- 归档数据学号仅保留后 6 位，姓名仅保留姓氏。

### Removed
- `classflow-cloud.js` 中明文口令常量 `teacherCode: "isad-teacher-2026"`。

### Fixed
- P01 名单异常数据无校验、无统计。
- P02 前端明文口令鉴权安全问题。
- P03 课堂过程数据无持久化归档。

### 验证命令与结果
- `node --check classflow.js` → 通过
- `node --check classflow-cloud.js` → 通过
- `node --check classflow-archive.js` → 通过
- `node test/run-tests.js` → 17 通过 / 0 失败
- 本地静态服务器 `python -m http.server 8765` → 入口页与三个 JS 均 HTTP 200

## [1.0.0] - 教师发放原型

- 名单导入、考勤标记、选课名单上传、弹幕、练习五大核心功能。
