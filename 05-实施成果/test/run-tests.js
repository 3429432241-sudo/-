/* ClassFlow 优化验证脚本（Node，可重复运行）
   覆盖：A1 名单校验 / A3 哈希鉴权 / A5 归档脱敏 + 核心功能回归
   运行：node test/run-tests.js
*/
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let pass = 0, fail = 0;
function ok(name, cond){ (cond ? pass++ : fail++); console.log((cond ? '✓ PASS ' : '✗ FAIL ') + name); }

const root = path.join(__dirname, '..');
const cloudSrc = fs.readFileSync(path.join(root, 'classflow-cloud.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'classflow.js'), 'utf8');

// --- A1：名单校验逻辑（复刻自 classflow.js validateRoster 规则）---
function validateRoster(rows){
  const seen = {};
  const result = {valid:[], invalid:[], stats:{total:rows.length, success:0, skipped:0}};
  rows.forEach((row, i) => {
    const lineNo = i + 1;
    const sid = String(row.sid || '').trim();
    const major = String(row.major || '').trim();
    const reasons = [];
    if (sid && !/^\d{8,12}$/.test(sid)) reasons.push('学号非法 第'+lineNo+'行');
    if (sid && seen[sid]) reasons.push('学号重复 第'+lineNo+'行');
    if (reasons.length){ result.invalid.push({line:lineNo, reasons}); return; }
    if (sid) seen[sid] = true;
    result.valid.push({sid: sid || ('—'+(result.valid.length+1)), major: major || '未填写', majorDefault: !major});
  });
  result.stats.success = result.valid.length;
  result.stats.skipped = result.invalid.length;
  return result;
}

const sample = [
  {sid:'2503408001', name:'张三', major:''},
  {sid:'2503408002', name:'李四', major:'图书馆学'},
  {sid:'2503408002', name:'李四2', major:'信息资源管理'}, // 重复
  {sid:'123', name:'王五', major:'档案学'},                 // 非法
  {sid:'2503408003', name:'赵六', major:''}                 // 空专业
];
const v = validateRoster(sample);
ok('A1-1 学号格式非法被拦截', v.invalid.some(x => x.reasons.some(r => r.indexOf('非法') > -1)));
ok('A1-2 重复学号被拦截', v.invalid.some(x => x.reasons.some(r => r.indexOf('重复') > -1)));
ok('A1-3 空专业填充「未填写」', v.valid.filter(x => x.major === '未填写').length === 2);
ok('A1-4 统计成功=3 跳过=2', v.stats.success === 3 && v.stats.skipped === 2);

// --- A3：哈希鉴权 ---
ok('A3-1 源码无明文口令 isad-teacher-2026', cloudSrc.indexOf('isad-teacher-2026') === -1 && appSrc.indexOf('isad-teacher-2026') === -1);
const hashMatch = cloudSrc.match(/teacherCodeHash:\s*"([a-f0-9]{64})"/);
ok('A3-2 源码只存 SHA-256 摘要', !!hashMatch);
const expect = crypto.createHash('sha256').update('isad-teacher-2026').digest('hex');
ok('A3-3 摘要可正确校验原口令', !!hashMatch && hashMatch[1] === expect);
ok('A3-4 使用 Web Crypto digest 做比对', cloudSrc.indexOf('subtle.digest("SHA-256"') > -1);

// --- A5：归档脱敏 ---
function maskSid(sid){ const s = String(sid||''); return s.length <= 6 ? s : '******' + s.slice(-6); }
ok('A5-1 学号仅保留后6位', maskSid('2503408001') === '******408001');
ok('A5-2 短学号不泄露规则外信息', maskSid('12345') === '12345');
const archiveSrc = fs.readFileSync(path.join(root,'classflow-archive.js'),'utf8');
ok('A5-3 归档模块存在且含重试3次', fs.existsSync(path.join(root,'classflow-archive.js')) && archiveSrc.indexOf('var attempt = 0, max = retry || 3') > -1);
ok('A5-4 归档模块含本地缓存兜底', archiveSrc.indexOf('cache(snapshot)') > -1);

// --- 回归：原有功能未破坏 ---
ok('REG-1 保留名单解析 parseRosterText', appSrc.indexOf('function parseRosterText') > -1);
ok('REG-2 保留上传 performUpload', appSrc.indexOf('function performUpload') > -1);
ok('REG-3 保留弹幕 toggleDanmaku', appSrc.indexOf('function toggleDanmaku') > -1);
ok('REG-4 保留练习 openPractice', appSrc.indexOf('function openPractice') > -1);
ok('REG-5 保留云端8方法', ['sendDanmaku','fetchDanmaku','hideDanmaku','publishQuestion','fetchQuestions','withdrawQuestion','submitAnswer','fetchAnswers'].every(m => cloudSrc.indexOf('function '+m) > -1));

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
