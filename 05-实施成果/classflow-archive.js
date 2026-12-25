/* ===========================================================
   ClassFlow Archive · 课堂全过程数据归档模块（A5 / 加分项）
   职责：把名单考勤 / 弹幕 / 题目 / 答卷结构化脱敏后归档到 GitHub 仓库。
   约束：
     1. 学号仅保留后 6 位（FR-09 数据最小必要）；
     2. 先写本地缓存再提交，失败间隔 3 秒重试 3 次（FR-10 / R01）；
     3. 不写线上生产数据；演示可用 mock 模式（仅本地，不联网）。
   依赖：window.ClassFlowCloud（云端四表读取）、浏览器 fetch/localStorage。
   =========================================================== */
(function(){
  "use strict";

  var CACHE_KEY = "isad_classflow_archive_cache_v1";
  var LOG_KEY   = "isad_classflow_archive_log_v1";
  var REPO_KEY  = "isad_classflow_repo_v1";   // 格式：owner/repo
  var BRANCH    = "main";
  var ARCHIVE_DIR = "classroom-archive";

  function trim(v){ return String(v == null ? "" : v).trim(); }
  function stamp(){
    var d = new Date(), p = function(n){ return ("0" + n).slice(-2); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes());
  }
  function maskSid(sid){
    var s = String(sid || "");
    return s.length <= 6 ? s : "******" + s.slice(-6);
  }
  function maskName(name){
    var s = String(name || "");
    return s ? s.charAt(0) + "*".repeat(Math.max(0, s.length - 1)) : "";
  }
  function repoOf(){
    try { return trim(localStorage.getItem(REPO_KEY)) || "3429432241-sudo/666"; }
    catch(e){ return "3429432241-sudo/666"; }
  }
  function setRepo(repo){
    try { localStorage.setItem(REPO_KEY, trim(repo)); } catch(e){}
  }
  function log(entry){
    try {
      var arr = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
      entry.ts = Date.now();
      arr.push(entry);
      if(arr.length > 200) arr = arr.slice(-200);
      localStorage.setItem(LOG_KEY, JSON.stringify(arr));
    } catch(e){}
  }
  function logs(){ try { return JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch(e){ return []; } }

  // 收集并脱敏：考勤(名单) / 弹幕 / 题目 / 答卷
  function collect(){
    var cloud = window.ClassFlowCloud || {};
    var roster = {课程:"", 学生:[]};
    try {
      var raw = JSON.parse(localStorage.getItem("isad_classflow_roster_v1") || "null");
      if(raw && Array.isArray(raw.学生)) roster = raw;
    } catch(e){}
    var attendance = roster.学生.map(function(s){
      return {sid:maskSid(s.学号), name:maskName(s.姓名), major:s.专业 || "未填写", status:s.状态 || "正常", note:s.备注 || ""};
    });

    var room = (cloud.getIdentity && cloud.getIdentity() && cloud.getIdentity().room) || "ISAD";
    var safeFetch = function(fn, fallback){ return Promise.resolve().then(fn).catch(function(){ return fallback; }); };

    return Promise.all([
      safeFetch(function(){ return cloud.fetchDanmaku ? cloud.fetchDanmaku(0, 100) : []; }, []),
      safeFetch(function(){ return cloud.fetchQuestions ? cloud.fetchQuestions(0) : []; }, [])
    ]).then(function(res){
      var danmaku = (res[0] || []).map(function(r){
        return {id:r.id, sid:maskSid(r.student_id || r.sid), nickname:maskName(r.nickname), content:String(r.content || "").slice(0,200), visible:r.visible !== false, ts:r.created_at || null};
      });
      var questions = (res[1] || []).map(function(q){
        return {id:q.id, stem:q.stem, options:q.options, answer_index:q.answer_index, published:q.published !== false, ts:q.created_at || null};
      });
      // 答卷需按题目逐题拉取
      return Promise.all(questions.map(function(q){
        return safeFetch(function(){ return cloud.fetchAnswers ? cloud.fetchAnswers(q.id) : []; }, []);
      })).then(function(answerSets){
        var answers = [];
        answerSets.forEach(function(set, i){
          (set || []).forEach(function(a){
            answers.push({qid:questions[i].id, sid:maskSid(a.student_id || a.sid), name:maskName(a.display_name), choice:a.choice, ts:a.created_at || null});
          });
        });
        return {
          meta:{课程:roster.课程 || "信息系统分析与设计", 课堂号:room, 归档时间:new Date().toISOString(), 版本:"1.1", 脱敏规则:"学号仅保留后6位，姓名保留姓氏"},
          attendance:attendance, danmaku:danmaku, questions:questions, answers:answers
        };
      });
    });
  }

  // 写入本地缓存（断网兜底）
  function cache(snapshot){
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot)); return true; } catch(e){ return false; }
  }

  function toBase64(str){
    var bytes = new TextEncoder().encode(str), bin = "", i;
    for(i = 0; i < bytes.length; i += 0x8000){
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  // 提交到 GitHub Contents API；retry 失败则间隔 3 秒重试，最多 3 次
  function pushToGitHub(repo, token, path, text, retry){
    var url = "https://api.github.com/repos/" + repo + "/contents/" + encodeURIComponent(path);
    var headers = {"Authorization":"Bearer " + token, "Accept":"application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28", "Content-Type":"application/json"};
    var attempt = 0, max = retry || 3;
    function run(){
      attempt++;
      // 先取 sha（已存在时更新需要）
      return fetch(url + "?ref=" + BRANCH, {headers:headers}).then(function(r){
        if(r.status === 404) return null;
        if(r.status === 401) throw new Error("令牌无效或已过期");
        if(r.status === 403) throw new Error("无写权限或触发限流");
        if(r.status >= 400) throw new Error("HTTP " + r.status);
        return r.json().then(function(j){ return j.sha || null; });
      }).then(function(sha){
        var payload = {message:"ClassFlow: 归档课堂过程数据 " + stamp(), content:toBase64(text), branch:BRANCH};
        if(sha) payload.sha = sha;
        return fetch(url, {method:"PUT", headers:headers, body:JSON.stringify(payload)});
      }).then(function(r){
        return r.json().then(function(j){
          if(r.status >= 400) throw new Error(j.message || ("HTTP " + r.status));
          return j;
        });
      }).catch(function(e){
        log({type:"ARCHIVE", ok:false, attempt:attempt, error:String(e.message || e)});
        if(attempt < max) return new Promise(function(res){ setTimeout(res, 3000); }).then(run);
        throw e;
      });
    }
    return run();
  }

  // 主入口：collect -> 脱敏 -> 本地缓存 -> 提交（mock 模式仅缓存并预览）
  function archive(token, mock){
    var repo = repoOf();
    return collect().then(function(snapshot){
      cache(snapshot); // 先本地缓存兜底
      var text = JSON.stringify(snapshot, null, 2);
      var path = ARCHIVE_DIR + "/" + stamp() + ".json";
      if(mock || !token){
        log({type:"ARCHIVE", ok:true, mode:"mock", path:path});
        return {ok:true, mode:"mock", path:path, preview:text, repo:repo};
      }
      return pushToGitHub(repo, token, path, text, 3).then(function(res){
        log({type:"ARCHIVE", ok:true, mode:"github", path:path});
        return {ok:true, mode:"github", path:path, url:res.html_url, preview:text, repo:repo};
      });
    });
  }

  window.ClassFlowArchive = {
    repoOf: repoOf,
    setRepo: setRepo,
    collect: collect,
    archive: archive,
    logs: logs,
    cache: function(){ try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch(e){ return null; } },
    maskSid: maskSid
  };
})();
