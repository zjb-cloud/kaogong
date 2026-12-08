/* 考公政治常识 · 每日刷题 + 四级核心 2000 词  v2 */
(function () {
  'use strict';

  var appEl = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var LETTERS = 'ABCDEFGH';

  /* ===== 数据变量（按需加载板块数据后由 refreshGlobals() 统一刷新赋值） ===== */
  var ISSUES = [], PLAN = [], VBATCH = [], NEWS = [], BRIEFS = [];
  var MORPH = {};   /* 词素拆解 / 词族联想：{词: {morph:[{p,k,c}], sum, family:[{w,cn}]}} */
  var GROUPS = [];  /* 分组滚动复习：[{g, tag, n, words:[{w,cn}]}]（组固定、词固定） */
  var SYN = [];     /* 一意多词（近义词义群）：[{k,p,t,n,w:[{w,cn,ph,in}]}]（浏览用，不参与复习计数） */
  var WPH = {};     /* 按单词索引的高频短语搭配：{word: [{p,cn,eg}]} */
  var VBATCH_SIZE = 50;
  var VBATCH_START = '2026-09-27';
  var DEADLINE = '2026-11-15';

  /* ================= 静态全量真题题库 + 申论素材（本地静态数据） ================= */
  var BANK = { v: 1, modules: [], questions: [] };
  var SHENLUN = { v: 1, cats: [], calendar: [] };
  var PAPER = { v: 1, papers: [] };
  var PAPERQ = {}, BANKQ = {}, BANKMOD = {};
  var LEX = [];   /* 预备词库：四六级/考研/托福/SAT 合并 1.4 万+ 词，拓展词都能查中文 */
  var HF300 = []; /* 四级高频 300（轻量版，独立数据，不进 ①②③） */
  var hfState = { w: {} };

  function refreshGlobals() {
    ISSUES = (window.KG_ISSUES || []).slice().sort(function (a, b) { return b.issue - a.issue; });
    PLAN = (window.KG_VOCAB_PLAN || []).slice().sort(function (a, b) { return a.n - b.n; });
    LEX = (window.KG_LEXICON || []);   /* 预备词库：四六级/考研/托福/SAT 合并 1.4 万+ 词，拓展词都能查中文 */
    VBATCH = window.KG_VOCAB || [];
    NEWS = (window.KG_NEWS || []).slice().sort(function (a, b) { return b.id - a.id; });
    BRIEFS = (window.KG_BRIEF || []).slice().sort(function (a, b) { return b.id - a.id; });
    BANK = (window.KG_BANK || { v: 1, modules: [], questions: [] });
    SHENLUN = (window.KG_SHENLUN || { v: 1, cats: [], calendar: [] });
    PAPER = (window.KG_PAPER || { v: 1, papers: [] });
    PAPERQ = {};
    (PAPER.papers || []).forEach(function (p) { PAPERQ[p.id] = p; });
    BANKQ = {}; BANKMOD = {};
    (BANK.questions || []).forEach(function (q) { BANKQ[q.id] = q; });
    (BANK.modules || []).forEach(function (m) {
      var t = m.topics || [], n = 0;
      t.forEach(function (x) { n += x.n || 0; });
      BANKMOD[m.mod] = { name: m.name, topics: t, n: n };
    });
    if (window.KG_OUTLINE) OLN = (window.KG_OUTLINE || { cats: [] });
    if (window.KG_IDIOMS) IDIOMS = (window.KG_IDIOMS || []).slice().sort(function (a, b) { return b.set - a.set; });
    if (window.KG_CALC) CALCS = (window.KG_CALC || []).slice().sort(function (a, b) { return b.set - a.set; });
    if (window.KG_XC) XCS = (window.KG_XC || []).slice().sort(function (a, b) { return b.set - a.set; });
    if (window.KG_LJ) LJS = (window.KG_LJ || []).slice().sort(function (a, b) { return b.set - a.set; });
    if (window.KG_LJDRILL) LJDRILL = (window.KG_LJDRILL || []).slice();
    if (window.KG_WEEKEND) WEEKS = (window.KG_WEEKEND || []).slice().sort(function (a, b) { return b.id - a.id; });
    if (window.KG_PHRASES) PHRASES = (window.KG_PHRASES || []).slice().sort(function (a, b) { return (a.set || 0) - (b.set || 0); });
    if (window.KG_IDIOMFILL) FILLS = (window.KG_IDIOMFILL || []).slice().sort(function (a, b) { return b.set - a.set; });
    if (window.KG_MORPH) MORPH = (window.KG_MORPH || {});
    if (window.KG_GROUPS) GROUPS = (window.KG_GROUPS || []);
    if (window.KG_HF300) HF300 = (window.KG_HF300 || []);
    if (window.KG_SYN) SYN = (window.KG_SYN || []);
    if (window.KG_WORD_PHRASES) WPH = (window.KG_WORD_PHRASES || {});
  }
  refreshGlobals();

  /* ===== 🧩 词素拆解 / 词族联想 渲染块（背单词学习页 & 完整学习页共用） ===== */
  function morphBlock(word) {
    var M = MORPH || window.KG_MORPH;   /* 防御：数据已加载但 refreshGlobals 未刷新时直接读全局 */
    if (!M) return '';
    var m = M[String(word || '').toLowerCase()] || M[String(word || '')];
    if (!m) return '';
    var out = '<div class="wblock"><div class="relk">🧩 词素拆解 · 词族联想</div>';
    if (m.morph && m.morph.length) {
      out += '<div class="morphline">' + m.morph.map(function (p) {
        return '<span class="mchip"><b>' + h(p.p) + '</b><i>' + h(p.c) + '</i></span>';
      }).join('<span class="mplus">＋</span>') + '</div>';
      if (m.sum) out += '<div class="small muted" style="margin-top:6px;line-height:1.6">' + h(m.sum) + '</div>';
    } else {
      out += '<div class="small muted">该词为独立词根 / 基础词，无常见前后缀拆解，用下方同族词联想记忆。</div>';
    }
    if (m.family && m.family.length) {
      out += '<div class="famline">同族联想：' + m.family.map(function (f) {
        return '<span class="famchip">' + h(f.w) + (f.cn ? '（' + h(f.cn) + '）' : '') + '</span>';
      }).join('、') + '</div>';
    }
    out += '</div>';
    return out;
  }

  /* ================= 按需加载：打开只出页面框架 + 统计（本地记录），点进板块才加载对应数据 =================
     统计 / 进度永远来自 localStorage，不依赖题库文件；题库文件加载失败也不影响统计显示。 */
  var KG_LOADED = {}, KG_FAILED = {};
  var SUBJECT_DATA = {
    quiz:    ['issues', 'weekend', 'drills'],
    vocab:   ['vocab', 'vocab_plan', 'phrases', 'word_phrases', 'lexicon'],
    news:    ['news'],
    brief:   ['brief'],
    gold:    ['news'],
    diary:   [],
    idiom:   ['idioms', 'idiomfill'],
    calc:    ['calc'],
    xc:      ['xc', 'calc'],
    lj:      ['lj', 'ljdrill'],
    bank:    ['bankq'],
    daily:   ['bankq'],
    sl:      ['shenlun', 'shenlun_paper'],
    outline: ['outline'],
    study:   []
  };
  var VIEW_DATA = {
    exam: ['issues'], examq: ['issues'], examdone: ['issues'],
    learn: ['issues'], review: ['issues'], revdone: ['issues'], batchdone: ['issues'], result: ['issues'],
    wrong: ['issues'], wredo: ['issues'],
    wkhome: ['weekend'], wkq: ['weekend'], wkdone: ['weekend'],
    phq: ['phrases'], phdone: ['phrases'],
    dict: ['vocab', 'vocab_plan'], dictdone: ['vocab', 'vocab_plan'],
    syn: ['vocab', 'vocab_plan', 'synwords'],
    vgroups: ['synwords'], glist: ['synwords'],
    hf: ['hf300'], hflearn: ['hf300'], hfdone: ['hf300'],
    drill: ['drills'],
    sbook: ['shenlun'], sbrev: ['shenlun'], sbdone: ['shenlun'],
    paper: ['shenlun_paper'], paperview: ['shenlun_paper'],
    bankq: ['bankq'], bk: ['bankq'], wb: ['bankq'],
    ohome: ['outline'], ocat: ['outline'],
    iwrong: ['idioms'], filldone: ['idioms', 'idiomfill'], idiomdone: ['idioms', 'idiomfill'],
    calcdone: ['calc'], xcdone: ['xc', 'calc'], ljdone: ['lj', 'ljdrill'], ljdrill: ['lj', 'ljdrill'],
    read: ['news']
  };
  var SUBJECT_NAMES = { quiz: '考公刷题', vocab: '英语角', news: '每日新闻', brief: '每日简报', gold: '申论金句', diary: '学习日志', idiom: '词语速记', calc: '速算训练', xc: '行测加练', lj: '逻辑判断', bank: '静态真题题库', daily: '每日薄弱突破', sl: '申论素材', outline: '常识提纲', viz: '可视化', study: '毕设打卡', tech: '技术学习打卡', topic: '空调 RL 课题路线' };
  /* ===== 板块注册表（data/boards.js）：隐藏 / 合并成大入口 ===== */
  var BOARD_DEF = {
    quiz:    { t: '📕 考公刷题', act: 'tab-quiz', sub: 'quiz', desc: '政治常识每日 2 期，每期 10 题' },
    idiom:   { t: '📖 词语速记', act: 'tab-idiom', sub: 'idiom', desc: '成语释义 + 同源填空 + 错词本' },
    calc:    { t: '🧮 速算训练', act: 'tab-calc', sub: 'calc', desc: '资料分析速算，一天一批' },
    xc:      { t: '🎯 行测加练', act: 'tab-xc', sub: 'xc', desc: '科推/数量/判断/图形，每日 2 批' },
    lj:      { t: '🧩 逻辑判断', act: 'tab-lj', sub: 'lj', desc: '往年国考省考逻辑真题' },
    vocab:   { t: '🎤 英语角', act: 'tab-vocab', sub: 'vocab', desc: '四级词汇精读 + 文章 + 词形词族' },
    news:    { t: '📰 每日新闻', act: 'tab-news', sub: 'news', desc: '当日要闻精读 + 申论金句' },
    brief:   { t: '📋 每日简报', act: 'tab-brief', sub: 'brief', desc: '每天一份世界简报，一键复制' },
    gold:    { t: '💎 申论金句', act: 'tab-gold', sub: 'gold', desc: '按主题归类的金句库' },
    diary:   { t: '📔 学习日志', act: 'tab-diary', sub: 'diary', desc: '每天记一笔，进度看得见' },
    outline: { t: '🧾 常识提纲', act: 'tab-outline', sub: 'outline', desc: '常识考点提纲检索' },
    bank:    { t: '📚 静态真题题库', act: 'tab-bank', sub: 'bank', hub: 1, desc: '静态真题按模块刷' },
    daily:   { t: '⚡ 每日薄弱突破', act: 'tab-daily', sub: 'daily', hub: 1, desc: '按错题生成今日小卷' },
    sl:      { t: '✍️ 申论时事素材', act: 'tab-sl', sub: 'sl', hub: 1, desc: '时事素材 + 真题' },
    viz:     { t: '📐 可视化', act: 'tab-viz', sub: 'viz', desc: '平抛 / 斜抛运动可视化' },
    study:   { t: '🎓 毕设打卡', act: 'tab-study', sub: 'study', desc: '62 天毕设技术学习，每天打卡' },
    tech:    { t: '💻 技术学习打卡', act: 'tab-tech', sub: 'tech', desc: 'Ubuntu + EnergyPlus + 深度学习 · 64 天' },
    topic:   { t: '🧊 空调 RL 课题路线', act: 'tab-topic', sub: 'topic', desc: 'EnergyPlus + MADDPG / 相对熵 / 安全机制 · 70 天' }
  };
  function boardHidden(id) {
    var r = window.KG_BOARDS;
    return !!(r && r.hidden && r.hidden.length && r.hidden.indexOf(id) >= 0);
  }
  function boardGroups() { var r = window.KG_BOARDS; return (r && r.groups) || []; }
  function groupOf(id) {
    var gs = boardGroups();
    for (var i = 0; i < gs.length; i++) if ((gs[i].boards || []).indexOf(id) >= 0) return gs[i];
    return null;
  }
  /* 一级导航：板块 + 大入口（合并后的组），隐藏的不出现 */
  function topItems() {
    var r = window.KG_BOARDS || {};
    var order = (r.order && r.order.length) ? r.order.slice()
      : ['quiz', 'idiom', 'calc', 'xc', 'lj', 'vocab', 'news', 'gold', 'diary', 'outline'];
    boardGroups().forEach(function (g) { if (order.indexOf('grp:' + g.id) < 0) order.push('grp:' + g.id); });
    if (order.indexOf('viz') < 0) order.push('viz');
    if (order.indexOf('study') < 0) order.push('study');   /* 板块管理台还没登记时也不会漏掉 */
    if (order.indexOf('tech') < 0) order.push('tech');      /* 技术学习打卡：排在最后，和可视化凑成一行 */
    if (order.indexOf('topic') < 0) order.push('topic');    /* 空调 RL 课题路线：排在技术打卡之后 */
    var out = [], seen = {};
    order.forEach(function (key) {
      if (seen[key]) return; seen[key] = 1;
      if (key.indexOf('grp:') === 0) {
        var gid = key.slice(4), g = null;
        boardGroups().forEach(function (x) { if (x.id === gid) g = x; });
        if (!g) return;
        var mem = (g.boards || []).filter(function (b) { return BOARD_DEF[b] && !boardHidden(b); });
        if (mem.length) out.push({ kind: 'grp', id: g.id, name: g.name || g.id, emoji: g.emoji || '📂', members: mem });
        return;
      }
      if (!BOARD_DEF[key] || boardHidden(key)) return;
      if (groupOf(key)) return;                 /* 已并入大入口：一级不再单独显示 */
      out.push({ kind: 'board', id: key });
    });
    return out;
  }
  function openBoard(id) {
    var d = BOARD_DEF[id];
    if (!d) return;
    if (id === 'calc' && !CALC_ON) return;
    if (id === 'outline') return goOutline(null);
    if (id === 'bank') return goBank();
    if (id === 'daily') return goDaily();
    if (id === 'sl') return goSl();
    if (id === 'idiom') {
      S.subject = 'idiom'; S.view = 'home'; S.iMode = 'set'; S.iMix = null; S.iList = null;
      syncHash(); return render();
    }
    S.subject = d.sub; S.view = 'home'; syncHash(); return render();
  }
  function renderGroupHome() {
    var it = null;
    topItems().forEach(function (x) { if (x.kind === 'grp' && x.id === S.ggid) it = x; });
    if (!it) {
      appEl.innerHTML = tabsHtml() + '<div class="card center muted">这个大入口下没有可用板块（可能都被隐藏了）</div>';
      dropFooter(); return;
    }
    var cards = it.members.map(function (b, i) {
      var d = BOARD_DEF[b];
      return '<button class="issue" data-act="grp-board" data-bid="' + b + '">' +
        '<span class="idx">' + (i + 1) + '</span>' +
        '<span class="meta"><h3>' + d.t + '</h3><p>' + h(d.desc || '') + '</p></span>' +
        '<span class="side">进入 ›</span></button>';
    }).join('');
    appEl.innerHTML = tabsHtml() +
      '<div class="topbar"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow"><b>' + h((it.emoji || '📂') + ' ' + it.name) + '</b></span></div>' +
      '<div class="card small muted" style="margin:0 0 12px">共 ' + it.members.length + ' 个板块，点进去用</div>' +
      cards;
    dropFooter();
  }

  function dataNeed() {
    var need;
    if (S.view === 'hf' || S.view === 'hflearn' || S.view === 'hfdone') need = VIEW_DATA[S.view] || [];
    else need = (SUBJECT_DATA[S.subject] || []).concat(VIEW_DATA[S.view] || []);
    var out = [], seen = {};
    need.forEach(function (f) { if (!seen[f]) { seen[f] = 1; if (!KG_LOADED[f] && !KG_FAILED[f]) out.push(f); } });
    return out;
  }
  function dataAllFailed(files) {
    var list = files || (SUBJECT_DATA[S.subject] || []).concat(VIEW_DATA[S.view] || []);
    var any = 0, fail = 0, seen = {};
    list.forEach(function (f) { if (!seen[f]) { seen[f] = 1; if (KG_LOADED[f]) any = 1; else if (KG_FAILED[f]) fail++; else return; } });
    return !any && fail > 0;
  }
  function loadDataFiles(files, done, fail) {
    var left = files.length;
    if (!left) { done(); return; }
    var ver = '';
    var ap = document.querySelector('script[src*="app.js"]');
    if (ap) { var m = (ap.src || '').match(/app\.js(\?.*)?$/); if (m && m[1]) ver = m[1]; }
    files.forEach(function (f) {
      if (KG_LOADED[f] || KG_FAILED[f]) { left--; if (!left) (KG_FAILED[f] ? fail : done)(); return; }
      var s = document.createElement('script');
      s.src = 'data/' + f + '.js' + ver;
      s.onload = function () { KG_LOADED[f] = 1; left--; if (!left) done(); };
      s.onerror = function () { KG_FAILED[f] = 1; left--; if (!left) fail(); };
      document.head.appendChild(s);
    });
  }
  function showWm(text) {
    var el = document.getElementById('wmload'), t = document.getElementById('wmtext');
    if (t) t.textContent = text || '正在加载…';
    if (el) el.style.display = 'flex';
  }
  function hideWm() {
    var el = document.getElementById('wmload');
    if (el) el.style.display = 'none';
  }
  function bankModQs(mod) { return (BANK.questions || []).filter(function (q) { return q.mod === mod; }); }
  function bankTopicQs(mod, topic) { return bankModQs(mod).filter(function (q) { return q.topic === topic; }); }
  function bankRealQs(mod) { return bankModQs(mod).filter(function (q) { return q.kind === 'real'; }); }
  function bankQuestion(id) { return BANKQ[id] || null; }
  function bankModName(mod) { return (BANKMOD[mod] && BANKMOD[mod].name) || mod; }

  /* ================= 档案（多用户） ================= */
  var PS_KEY = 'kg_profiles', CU_KEY = 'kg_current';
  var PID = null;

  function loadProfiles() {
    try { var a = JSON.parse(localStorage.getItem(PS_KEY)); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function saveProfiles(a) { try { localStorage.setItem(PS_KEY, JSON.stringify(a)); } catch (e) {} }
  function curProfile() {
    var ps = loadProfiles();
    for (var i = 0; i < ps.length; i++) if (ps[i].id === PID) return ps[i];
    return null;
  }
  function lsKey(base) { return base + '::' + (PID || 'anon'); }

  /* ================= 存储 ================= */
  var store = { p: {} };
  var vstore = { w: {} };
  var wrong = { w: {}, grad: 0 };   /* 错题本：{ "<期>|<题号>": {n 错次, ok 连对数, d 首次, u 最近} } + grad 已毕业数 */
  var exam = { e: {} };             /* 模考记录：{ "<时间戳>": {at,d,score,total,used,mods} } */
  var drill = { d: {} };            /* 申论动笔：{ "YYYY-MM-DD": {t 正文, u 时间, s 自评分} } */
  var istore = { p: {} };           /* 词语速记：{ "<期>": {ans:{"<题号>":{pick,ok,ts}}, updated} } */
  var cstore = { p: {} };           /* 速算训练：结构同上 */
  var CALC_ON = false;              /* 速算训练板块总开关（2026-10-12 西瓜要求暂时关闭；改 true 即可恢复，数据与逻辑都保留） */
  var xstore = { p: {} };           /* 行测加练（科学推理/数量/判断）：结构同上 */
  var ljstore = { p: {} };          /* 逻辑判断（国省考真题）：结构同 istore */
  var ifstore = { p: {} };          /* 填空选词（词语速记的反向模式）：结构同 istore */
  var wkstore = { p: {} };          /* 周末测试：{ "<期>": {ans:{"<题号>":{pick/wr,ts}}, self:{"<题号>":[踩分点序号]}, done:{at,xz,sl,total}, u} } */
  var iwrong = { w: {}, grad: 0 };  /* 错词本（成语/四字词语）：{ "<期>|<题号>": {n 错次, ok 连对数, d 首次, u 最近} } + grad 已毕业数 */
  var sbook = { w: {} };            /* 📕 生词本：{ "<小写词>": {w,cn,eg,src,t,ok,n,gone,u} } 自己收藏的英文词/短语 */
  var nread = { n: {} };            /* 📰 新闻已读：{ "<期号>": {u 时间} } —— 用于「读完的沉下去」 */
  var bstore = { ans: {}, daily: {}, reports: {} };  /* 静态题库统一记录（全板块共用同一套）：
        ans{"<qid>": {n 总答, ok 答对, con 连续答对, last 0/1, pick 最近选择, ts 最近时间, mod, topic, src, u}}
        daily{"YYYY-MM-DD": {qids[], gen, done, weak, u}}
        reports{"YYYY-MM-DD": {at, wrongs[], mods{}, weak, suggest, u}} */
  var gstate = { ver: 0, w: {}, c: [], gcnt: {}, gcntV: 3, cpoolV: 2, bcnt: {} };  /* 滚动复习三轮状态：
        w{"<小写词>": {g 原组号, st a=①待背/b=②已复习/c=③终极/d=已毕业, n ②内连续认识次数}}
        c=[终极池乱序词表]（st==='c' 的词，乱序固定）
        gcnt{组号: 这组在②滚过几遍}  gcntV=2 → 旧版失真计数已清零的标记
        bcnt{块号: 这块在「分块总背」整块过完几遍}
        cpoolV=2 → 已执行过「③全部归回②、连对次数与遍数清零」的一次性迁移 */
  function loadAll() {
    try { var o = JSON.parse(localStorage.getItem(lsKey('kg_quiz_v2'))); store = (o && o.p) ? o : { p: {} }; } catch (e) { store = { p: {} }; }
    try { var v = JSON.parse(localStorage.getItem(lsKey('kg_vocab_v1'))); vstore = (v && v.w) ? { w: v.w, t: v.t || {}, ph: v.ph || {}, pt: v.pt || {} } : { w: {}, t: {}, ph: {}, pt: {} }; } catch (e) { vstore = { w: {}, t: {}, ph: {}, pt: {} }; }
    try { var w2 = JSON.parse(localStorage.getItem(lsKey('kg_wrong_v1'))); wrong = (w2 && w2.w) ? { w: w2.w, grad: w2.grad || 0 } : { w: {}, grad: 0 }; } catch (e) { wrong = { w: {}, grad: 0 }; }
    try { var e2 = JSON.parse(localStorage.getItem(lsKey('kg_exam_v1'))); exam = (e2 && e2.e) ? e2 : { e: {} }; } catch (e) { exam = { e: {} }; }
    try { var d2 = JSON.parse(localStorage.getItem(lsKey('kg_drill_v1'))); drill = (d2 && d2.d) ? d2 : { d: {} }; } catch (e) { drill = { d: {} }; }
    try { var i2 = JSON.parse(localStorage.getItem(lsKey('kg_idiom_v1'))); istore = (i2 && i2.p) ? i2 : { p: {} }; } catch (e) { istore = { p: {} }; }
    try { var c2 = JSON.parse(localStorage.getItem(lsKey('kg_calc_v1'))); cstore = (c2 && c2.p) ? c2 : { p: {} }; } catch (e) { cstore = { p: {} }; }
    try { var x2 = JSON.parse(localStorage.getItem(lsKey('kg_xc_v1'))); xstore = (x2 && x2.p) ? x2 : { p: {} }; } catch (e) { xstore = { p: {} }; }
    try { var l2 = JSON.parse(localStorage.getItem(lsKey('kg_lj_v1'))); ljstore = (l2 && l2.p) ? l2 : { p: {} }; } catch (e) { ljstore = { p: {} }; }
    try { var if2 = JSON.parse(localStorage.getItem(lsKey('kg_ifill_v1'))); ifstore = (if2 && if2.p) ? if2 : { p: {} }; } catch (e) { ifstore = { p: {} }; }    try { var iw2 = JSON.parse(localStorage.getItem(lsKey('kg_iwrong_v1'))); iwrong = (iw2 && iw2.w) ? { w: iw2.w, grad: iw2.grad || 0 } : { w: {}, grad: 0 }; } catch (e) { iwrong = { w: {}, grad: 0 }; }
    try { var wk2 = JSON.parse(localStorage.getItem(lsKey('kg_weekend_v1'))); wkstore = (wk2 && wk2.p) ? wk2 : { p: {} }; } catch (e) { wkstore = { p: {} }; }
    try { var sbook2 = JSON.parse(localStorage.getItem(lsKey('kg_sbook_v1'))); sbook = (sbook2 && sbook2.w) ? sbook2 : { w: {} }; } catch (e) { sbook = { w: {} }; }
    try { var hf2 = JSON.parse(localStorage.getItem(lsKey('kg_hf300_v2'))); hfState = (hf2 && hf2.w) ? hf2 : { w: {} }; } catch (e) { hfState = { w: {} }; }
    try { var gs2 = JSON.parse(localStorage.getItem(lsKey('kg_gstate_v1'))); gstate = (gs2 && gs2.w) ? gs2 : { ver: 0, w: {}, c: [], gcnt: {}, gcntV: 3, cpoolV: 2, bcnt: {} }; if (!gstate.gcnt) gstate.gcnt = {}; if (!gstate.bcnt) gstate.bcnt = {}; } catch (e) { gstate = { ver: 0, w: {}, c: [], gcnt: {}, gcntV: 3, cpoolV: 2, bcnt: {} }; }
    /* 一次性校正：旧版 gcnt 把①初学也算成一轮、且完成页每渲染一次就+1，数字已失真 → 清零重计 */
    if ((gstate.gcntV || 1) < 2) {
      gstate.gcnt = {};
      gstate.gcntV = 2;
      try { localStorage.setItem(lsKey('kg_gstate_v1'), JSON.stringify(gstate)); } catch (e4) {}
    }
    /* 一次性校正：③ 终极池全部归回 ②（st c→b、连对次数归 0、已滚遍数清零），③ 机制保留 */
    if ((gstate.cpoolV || 1) < 2) {
      Object.keys(gstate.w || {}).forEach(function (k) {
        var e = gstate.w[k];
        if (e && e.st === 'c') { e.st = 'b'; e.n = 0; }
      });
      gstate.c = [];
      gstate.gcnt = {};
      gstate.gcntV = 3;
      gstate.cpoolV = 2;
      try { localStorage.setItem(lsKey('kg_gstate_v1'), JSON.stringify(gstate)); } catch (e5) {}
    }
    try { var nr2 = JSON.parse(localStorage.getItem(lsKey('kg_nread_v1'))); nread = (nr2 && nr2.n) ? nr2 : { n: {} }; } catch (e) { nread = { n: {} }; }
    try { var b2 = JSON.parse(localStorage.getItem(lsKey('kg_bank_v1'))); bstore = (b2 && b2.ans) ? b2 : { ans: {}, daily: {}, reports: {} }; } catch (e) { bstore = { ans: {}, daily: {}, reports: {} }; }
  sbImportLevels();
  migrateGState();
  }
  function saveStore() { try { localStorage.setItem(lsKey('kg_quiz_v2'), JSON.stringify(store)); } catch (e) {} scheduleSync(); }
  function saveVStore() { try { localStorage.setItem(lsKey('kg_vocab_v1'), JSON.stringify(vstore)); } catch (e) {} scheduleSync(); }
  function saveWrong() { try { localStorage.setItem(lsKey('kg_wrong_v1'), JSON.stringify(wrong)); } catch (e) {} scheduleSync(); }
  function saveExam() { try { localStorage.setItem(lsKey('kg_exam_v1'), JSON.stringify(exam)); } catch (e) {} scheduleSync(); }
  function saveDrill() { try { localStorage.setItem(lsKey('kg_drill_v1'), JSON.stringify(drill)); } catch (e) {} scheduleSync(); }
  function saveIStore() { try { localStorage.setItem(lsKey('kg_idiom_v1'), JSON.stringify(istore)); } catch (e) {} scheduleSync(); }
  function saveCStore() { try { localStorage.setItem(lsKey('kg_calc_v1'), JSON.stringify(cstore)); } catch (e) {} scheduleSync(); }
  function saveXStore() { try { localStorage.setItem(lsKey('kg_xc_v1'), JSON.stringify(xstore)); } catch (e) {} scheduleSync(); }
  function saveIFStore() { try { localStorage.setItem(lsKey('kg_ifill_v1'), JSON.stringify(ifstore)); } catch (e) {} scheduleSync(); }
  function saveWK() { try { localStorage.setItem(lsKey('kg_weekend_v1'), JSON.stringify(wkstore)); } catch (e) {} scheduleSync(); }
  function saveIWrong() { try { localStorage.setItem(lsKey('kg_iwrong_v1'), JSON.stringify(iwrong)); } catch (e) {} scheduleSync(); }
  function saveSBook() { try { localStorage.setItem(lsKey('kg_sbook_v1'), JSON.stringify(sbook)); } catch (e) {} scheduleSync(); }
  function saveNRead() { try { localStorage.setItem(lsKey('kg_nread_v1'), JSON.stringify(nread)); } catch (e) {} scheduleSync(); }
  function saveBank() { try { localStorage.setItem(lsKey('kg_bank_v1'), JSON.stringify(bstore)); } catch (e) {} scheduleSync(); }
  function saveGState() { try { localStorage.setItem(lsKey('kg_gstate_v1'), JSON.stringify(gstate)); } catch (e) {} scheduleSync(); }
  /* 从词状态表重建终极池列表（st==='c' 的词，保持原列表顺序、新词尾插） */
  function gsCList(w) {
    var seen = {}, out = [];
    (gstate.c || []).forEach(function (k) { if (w[k] && w[k].st === 'c' && !seen[k]) { seen[k] = 1; out.push(k); } });
    Object.keys(w || {}).forEach(function (k) { if (w[k].st === 'c' && !seen[k]) { seen[k] = 1; out.push(k); } });
    return out;
  }
  function newsRead(id) { return !!(nread.n || {})[String(id)]; }
  function newsMarkRead(id) {
    if (!id) return;
    if (!nread.n) nread.n = {};
    var k = String(id);
    if (!nread.n[k]) { nread.n[k] = { u: Date.now() }; saveNRead(); }
  }
  /* 通用：「做完的沉下去、没做完的浮上来」；组内按 keyOf 从新到旧
     返回 [{x, done}]，调用方自己拼 HTML（可在 done 边界插一条分隔） */
  function sinkRows(list, isDone, keyOf) {
    var todo = [], done = [];
    (list || []).forEach(function (x) { (isDone(x) ? done : todo).push(x); });
    var byNew = function (a, b) { return (keyOf(b) || 0) - (keyOf(a) || 0); };
    todo.sort(byNew); done.sort(byNew);
    return todo.map(function (x) { return { x: x, done: false }; })
      .concat(done.map(function (x) { return { x: x, done: true }; }));
  }
  function doneHead(n, unit) {
    return '<div class="wkhead"><span>✅ 已完成</span><span class="small muted">' + n + (unit || '') + '</span></div>';
  }
  function progOf(id) { if (!store.p[id]) store.p[id] = { ans: {}, updated: Date.now() }; return store.p[id]; }

  /* ================= 账号 / 云同步（ID + 密码，全设备互联） =================
     存储：textdb.dev 公开 KV（免注册、CORS 全开）
       kg-accounts     注册表 {v:1, ids:{ "<小写ID>": {id, pwd:"salt$hash", created, dk} }}
       kg-u-<dk>       该 ID 的全部数据 {v:1, id, updated, accounts:[], data:{ pid:{quiz,vocab,diary} } }
     规则：ID 唯一（建过就不能再注册）、一个 ID 一个密码、一个 ID 对应这一份数据。
     合并：逐条目按时间戳取新（答题记录 / 单词掌握度 / 日记），删除写时间戳墓碑，所以不会互相覆盖。
     ⚠️ 老实话：密码校验跑在浏览器里，KV 也没有写权限控制 → 这套是「够用级的门」，挡不住技术高手。
        别用和你其他账号相同的密码，也别放敏感内容。要真安全必须上后端。 */
  var SYNC_API = 'https://textdb.dev/api/data/';
  var ACC_REG = 'kg-accounts';
  var ACCT = { id: null, dk: null, status: '', at: 0, busy: false };
  var pushTimer = null;
  var GATE = { mode: 'login', err: '', busy: false };

  function apiGet(key) {
    return fetch(SYNC_API + key + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('GET ' + r.status);
      return r.text();
    }).then(function (t) {
      t = (t || '').trim();
      if (!t || t === 'null' || t === '[]' || t.charAt(0) !== '{') return null;
      return JSON.parse(t);
    });
  }
  function apiPut(key, obj) {
    return fetch(SYNC_API + key, {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(obj)
    }).then(function (r) { if (!r.ok) throw new Error('POST ' + r.status); return true; });
  }

  function normId(s) { return String(s == null ? '' : s).replace(/[\s\u3000]/g, '').slice(0, 16); }
  function simpleHash(s) {
    var h1 = 0x811c9dc5, h2 = 5381;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 = ((h1 ^ c) * 16777619) >>> 0;
      h2 = ((h2 * 33) ^ c) >>> 0;
    }
    return ('0000000' + h1.toString(16)).slice(-8) + ('0000000' + h2.toString(16)).slice(-8);
  }
  function dkOf(id) { return 'kg-u-' + simpleHash(normId(id).toLowerCase()); }
  function randSalt() { return Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8); }
  function fallbackHash(salt, pwd) {
    var x = String(salt) + '|' + String(pwd);
    for (var i = 0; i < 300; i++) x = simpleHash(x + salt + i);
    return x;
  }
  function shaHash(salt, pwd, cb) {
    try {
      if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest) || !window.TextEncoder) return cb(null);
      var enc = new TextEncoder();
      (function step(acc, n) {
        return window.crypto.subtle.digest('SHA-256', enc.encode(acc)).then(function (buf) {
          var b = new Uint8Array(buf), hex = '';
          for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2);
          if (n >= 60) return cb(hex.slice(0, 48));
          return step(String(salt) + hex, n + 1);
        });
      })(String(salt) + '|' + String(pwd), 1)['catch'](function () { cb(null); });
    } catch (e) { cb(null); }
  }
  /* 优先 SHA-256（https 环境），失败则用内置兜底哈希（局域网 http 等非安全上下文） */
  function hashPwd(pwd, salt, cb) { shaHash(salt, pwd, function (h) { cb(h || fallbackHash(salt, pwd)); }); }
  function pwdOk(pwd, salt, stored) {
    if (!stored) return false;
    var s = String(stored);
    if (fallbackHash(salt, pwd) === s) return true;
    return false;
  }

  function saveSession() { try { localStorage.setItem('kg_session', JSON.stringify({ id: ACCT.id, dk: ACCT.dk, at: Date.now() })); } catch (e) {} }
  function loadSession() {
    try {
      var o = JSON.parse(localStorage.getItem('kg_session') || 'null');
      if (o && o.id) { ACCT.id = o.id; ACCT.dk = o.dk || dkOf(o.id); }
    } catch (e) {}
  }
  function clearSession() {
    ACCT.id = null; ACCT.dk = null; ACCT.status = ''; ACCT.at = 0;
    try { localStorage.removeItem('kg_session'); } catch (e) {}
  }

  function ensureProfile(id, isAcct) {
    var ps = loadProfiles(), old = null;
    for (var i = 0; i < ps.length; i++) if (ps[i].name === id || ps[i].id === id) old = ps[i];
    /* 只在「本机这个孤档明确是离线档（acc===0）」时，才把它的数据带进新 ID（离线档 → 注册账号的迁移）。
       账号档案（acc:1）以及老版本留下的、没打过标记的档案，一律不抄 —— 否则会出现：
       本机登过账号 A，再登/注册 B 时把 A 的数据抄进 B → 两个账号数据一模一样。 */
    if (!old && ps.length === 1 && ps[0].acc === 0) old = ps[0];
    if (old && old.id !== id) {
      ['kg_quiz_v2', 'kg_vocab_v1', 'kg_diary_v1', 'kg_wrong_v1', 'kg_exam_v1', 'kg_drill_v1', 'kg_idiom_v1', 'kg_calc_v1', 'kg_xc_v1', 'kg_lj_v1', 'kg_iwrong_v1', 'kg_weekend_v1', 'kg_ifill_v1', 'kg_sbook_v1', 'kg_nread_v1', 'kg_bank_v1', 'kg_gstate_v1'].forEach(function (b) {
        try {
          var v = localStorage.getItem(b + '::' + old.id);
          if (v && !localStorage.getItem(b + '::' + id)) localStorage.setItem(b + '::' + id, v);
        } catch (e) {}
      });
    }
    saveProfiles([{ id: id, name: id, acc: isAcct ? 1 : 0, created: (old && old.created) || new Date().toISOString() }]);
    try { localStorage.setItem(CU_KEY, id); } catch (e) {}
  }

  /* 只取「当前账号自己」的那一份空间：本地其它档案一律不带出去。
     病根：同一设备上若存在两个档案，旧代码把整个 localSpace()（含所有档案）合并后
     上传到当前账号的云端 key → A、B 两个账号的数据互相污染、变得一模一样。 */
  function acctSpace(id) {
    var data = {}, acc = null, ps = loadProfiles();
    data[id] = readLocal(id);
    for (var i = 0; i < ps.length; i++) if (ps[i].id === id) acc = ps[i];
    if (!acc) acc = { id: id, name: id };
    return { v: 1, updated: Date.now(), accounts: [acc], data: data };
  }
  /* 合并后只保留当前账号这一份，再写回云端 / 应用到本机 —— 旧记录里的其它档案也顺手清掉 */
  function onlyAccount(sp, id) {
    var keep = (sp.data && sp.data[id]) || readLocal(id);
    var acc = null;
    ((sp.accounts) || []).forEach(function (p) { if (p && p.id === id) acc = p; });
    if (!acc) { var ps = loadProfiles(); for (var i = 0; i < ps.length; i++) if (ps[i].id === id) acc = ps[i]; }
    if (!acc) acc = { id: id, name: id };
    acc = { id: acc.id, name: acc.name || acc.id, acc: 1, created: acc.created };
    var data = {}; data[id] = keep;
    return { v: 1, id: id, updated: Date.now(), accounts: [acc], data: data };
  }

  function acctSync(then) {
    if (!ACCT.id) { if (then) then(); return; }
    if (ACCT.busy) { if (then) then(); return; }
    ACCT.busy = true; ACCT.status = '同步中…';
    if (S.view === 'sync') render();
    var acctId = ACCT.id;
    var local = acctSpace(acctId), key = normId(acctId).toLowerCase();
    apiGet(ACC_REG).then(function (reg) {
      if (reg && reg.ids && !reg.ids[key]) { accountGone(); return null; }
      return apiGet(ACCT.dk).then(function (remote) {
        var merged = onlyAccount(mergeSpace(local, remote), acctId);
        merged.id = acctId; merged.updated = Date.now();
        applySpace(merged);
        return apiPut(ACCT.dk, merged).then(function () {
          ACCT.busy = false; ACCT.at = Date.now(); ACCT.status = '已同步';
          loadAll();
          wBackfill();
          if (S.view === 'sync' || S.view === 'home' || S.view === 'stat') render();
          if (then) then();
        });
      });
    })['catch'](function () {
      ACCT.busy = false; ACCT.status = '离线：连不上服务器，改动先存在本机';
      if (S.view === 'sync') render();
      if (then) then();
    });
  }

  /* 云端账号已不存在（被清空/删除）→ 退出登录，但本机数据保留，重新注册可再带上去 */
  function accountGone() {
    ACCT.busy = false; ACCT.id = null; ACCT.dk = null; ACCT.status = '';
    clearSession();
    try { localStorage.removeItem(CU_KEY); } catch (e) {}
    PID = null;
    if (S.view === 'sync' || S.view === 'stat') S.view = 'home';
    GATE.mode = 'register'; GATE.busy = false;
    GATE.err = '服务器上这个 ID 已经不存在了（账号被清空），请重新注册一个 ID。';
    location.hash = '';
    renderGate();
    window.scrollTo(0, 0);
  }

  /* 彻底清空本机数据（云端不动） */
  function wipeLocal() {
    if (!window.confirm('彻底清空本机数据？\n\n会删掉：本机档案、刷题进度、生词本、学习日志、登录状态。\n云端数据不受影响。\n\n确定要清吗？')) return;
    try {
      var ks = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('kg_') === 0) ks.push(k); }
      ks.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
    ACCT.id = null; ACCT.dk = null; ACCT.status = ''; ACCT.busy = false; ACCT.at = 0;
    PID = null; S.view = 'home'; S.subject = 'quiz';
    GATE.mode = 'register'; GATE.busy = false;
    GATE.err = '本机数据已清空 ✅ 注册一个新 ID 就能从零开始。';
    location.hash = '';
    renderGate();
    window.scrollTo(0, 0);
  }

  function scheduleSync() {
    if (!ACCT.id) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { acctSync(); }, 1800);
  }

  function doRegister() {
    var id = normId(valOf('accid')), p1 = valOf('accpwd'), p2 = valOf('accpwd2');
    if (GATE.busy) return;
    if (id.length < 2) return gateErr('ID 至少 2 个字');
    if (!p1 || p1.length < 4) return gateErr('密码至少 4 位');
    if (p1 !== p2) return gateErr('两次输入的密码不一样');
    GATE.busy = true; GATE.err = ''; GATE.mode = 'register'; renderGate();
    apiGet(ACC_REG).then(function (reg) {
      reg = (reg && reg.ids) ? reg : { v: 1, ids: {} };
      var key = id.toLowerCase();
      if (reg.ids[key]) {
        GATE.busy = false;
        return gateErr('「' + id + '」这个 ID 已经被注册了 —— 换一个，或者直接去登录');
      }
      var salt = randSalt();
      hashPwd(p1, salt, function (ph) {
        reg.ids[key] = { id: id, pwd: salt + '$' + ph, created: Date.now(), dk: dkOf(id) };
        apiPut(ACC_REG, reg).then(function () {
          GATE.busy = false;
          ACCT.id = id; ACCT.dk = dkOf(id); ACCT.status = '首次同步…';
          saveSession(); ensureProfile(id, true);
          PID = id; loadAll();
          location.hash = '#/'; applyHash(); render();
          acctSync(function () { toast('注册成功，以后换设备用「' + id + '」+ 密码登录就行 ✅'); });
        })['catch'](function () {
          GATE.busy = false;
          gateErr('注册没成功：连不上服务器（可能网络不通），稍后再试');
        });
      });
    })['catch'](function () {
      GATE.busy = false;
      gateErr('连不上服务器：检查网络后重试');
    });
  }

  function doLogin() {
    var id = normId(valOf('accid')), p1 = valOf('accpwd');
    if (GATE.busy) return;
    if (!id) return gateErr('先填 ID');
    if (!p1) return gateErr('先填密码');
    GATE.busy = true; GATE.err = ''; GATE.mode = 'login'; renderGate();
    apiGet(ACC_REG).then(function (reg) {
      var e = (reg && reg.ids) ? reg.ids[id.toLowerCase()] : null;
      if (!e) { GATE.busy = false; return gateErr('没有「' + id + '」这个 ID，先去注册一个吧'); }
      var parts = String(e.pwd || '').split('$');
      hashPwd(p1, parts[0], function (ph) {
        if (ph !== parts[1] && !pwdOk(p1, parts[0], parts[1])) { GATE.busy = false; return gateErr('密码不对，再想想（密码找不回来，只能重新注册）'); }
        GATE.busy = false;
        ACCT.id = e.id; ACCT.dk = e.dk || dkOf(e.id); ACCT.status = '正在拉取云端数据…';
        saveSession(); ensureProfile(e.id, true);
        PID = e.id; loadAll();
        location.hash = ''; applyHash(); S.view = 'home'; S.subject = 'quiz';
        render(); syncHash();
        acctSync(function () { toast('欢迎回来，' + e.id + '（数据已和其他设备对齐）'); });
      });
    })['catch'](function () {
      GATE.busy = false;
      gateErr('连不上服务器：检查网络后重试');
    });
  }

  function doLogout() {
    if (!window.confirm('退出登录？本机保留数据，换设备用同一个 ID + 密码登录即可看到同一份数据。')) return;
    clearSession();
    PID = null; store = { p: {} }; vstore = { w: {} };
    try { localStorage.removeItem(CU_KEY); } catch (e) {}
    try { localStorage.removeItem('kg_profiles'); } catch (e) {}
    location.hash = '';
    GATE.mode = 'login'; GATE.err = '';
    renderGate();
  }

  function gateErr(msg) { GATE.err = msg; renderGate(); }
  function valOf(id) { var el = document.getElementById(id); return el ? String(el.value || '') : ''; }

  /* 连不上服务器时的兜底：先用本机，数据不丢，之后注册/登录会把本机数据带上去 */
  function offlineGo() {
    var id = normId(valOf('accid')) || '本机用户';
    ACCT.id = null; ACCT.dk = null; ACCT.status = '';
    try { localStorage.removeItem('kg_session'); } catch (e) {}
    ensureProfile(id, false);
    PID = id; loadAll();
    location.hash = ''; S.view = 'home'; S.subject = 'quiz';
    render(); syncHash();
    toast('已进入离线模式：数据只存本机，之后可在「账号与同步」里登录并上传');
  }
  function goGate() {
    PID = null;
    try { localStorage.removeItem(CU_KEY); } catch (e) {}
    location.hash = '';
    GATE.mode = 'login'; GATE.err = ''; GATE.busy = false;
    renderGate();
    window.scrollTo(0, 0);
  }



  function readLocal(p) {
    var q = null, v = null, d = null, w = null, e = null, dr = null, ii = null, cc = null, xx = null, lj = null, iw = null, wkk = null, iff = null, sf = null, nr = null, bn = null, gst = null;
    try { q = JSON.parse(localStorage.getItem('kg_quiz_v2::' + p) || 'null'); } catch (e2) {}
    try { v = JSON.parse(localStorage.getItem('kg_vocab_v1::' + p) || 'null'); } catch (e2) {}
    try { d = JSON.parse(localStorage.getItem('kg_diary_v1::' + p) || 'null'); } catch (e2) {}
    try { w = JSON.parse(localStorage.getItem('kg_wrong_v1::' + p) || 'null'); } catch (e2) {}
    try { e = JSON.parse(localStorage.getItem('kg_exam_v1::' + p) || 'null'); } catch (e2) {}
    try { dr = JSON.parse(localStorage.getItem('kg_drill_v1::' + p) || 'null'); } catch (e2) {}
    try { ii = JSON.parse(localStorage.getItem('kg_idiom_v1::' + p) || 'null'); } catch (e2) {}
    try { cc = JSON.parse(localStorage.getItem('kg_calc_v1::' + p) || 'null'); } catch (e2) {}
    try { xx = JSON.parse(localStorage.getItem('kg_xc_v1::' + p) || 'null'); } catch (e2) {}
    try { lj = JSON.parse(localStorage.getItem('kg_lj_v1::' + p) || 'null'); } catch (e2) {}
    try { iw = JSON.parse(localStorage.getItem('kg_iwrong_v1::' + p) || 'null'); } catch (e2) {}
    try { wkk = JSON.parse(localStorage.getItem('kg_weekend_v1::' + p) || 'null'); } catch (e2) {}
    try { iff = JSON.parse(localStorage.getItem('kg_ifill_v1::' + p) || 'null'); } catch (e2) {}
    try { sf = JSON.parse(localStorage.getItem('kg_sbook_v1::' + p) || 'null'); } catch (e2) {}
    try { nr = JSON.parse(localStorage.getItem('kg_nread_v1::' + p) || 'null'); } catch (e2) {}
    try { bn = JSON.parse(localStorage.getItem('kg_bank_v1::' + p) || 'null'); } catch (e2) {}
    try { gst = JSON.parse(localStorage.getItem('kg_gstate_v1::' + p) || 'null'); } catch (e2) {}
    return {
      quiz: (q && q.p) ? q : { p: {} },
      vocab: (v && v.w) ? { w: v.w, t: v.t || {}, ph: v.ph || {}, pt: v.pt || {} } : { w: {}, t: {}, ph: {}, pt: {} },
      diary: (d && typeof d === 'object') ? d : {},
      wrong: (w && w.w) ? { w: w.w, grad: w.grad || 0 } : { w: {}, grad: 0 },
      exam: (e && e.e) ? e : { e: {} },
      drill: (dr && dr.d) ? dr : { d: {} },
      idiom: (ii && ii.p) ? ii : { p: {} },
      calc: (cc && cc.p) ? cc : { p: {} },
      xc: (xx && xx.p) ? xx : { p: {} },
      lj: (lj && lj.p) ? lj : { p: {} },
      iwrong: (iw && iw.w) ? { w: iw.w, grad: iw.grad || 0 } : { w: {}, grad: 0 },
      weekend: (wkk && wkk.p) ? wkk : { p: {} },
      ifill: (iff && iff.p) ? iff : { p: {} },
      sbook: (sf && sf.w) ? sf : { w: {} },
      nread: (nr && nr.n) ? nr : { n: {} },
      bank: (bn && bn.ans) ? bn : { ans: {}, daily: {}, reports: {} },
      gstate: (gst && gst.w) ? (function(g){ if(!g.gcnt) g.gcnt={}; if(!g.gcntV) g.gcntV=1; if(!g.cpoolV) g.cpoolV=1; if(!g.bcnt) g.bcnt={}; return g; })(gst) : { ver: 0, w: {}, c: [], gcnt: {}, gcntV: 3, cpoolV: 2, bcnt: {} }
    };
  }

  function localSpace() {
    var accs = loadProfiles(), data = {};
    accs.forEach(function (p) { data[p.id] = readLocal(p.id); });
    if (PID && !data[PID]) { data[PID] = { quiz: store, vocab: { w: vstore.w, t: vstore.t || {}, ph: vstore.ph || {}, pt: vstore.pt || {} }, diary: loadDiary(), wrong: wrong, exam: exam, drill: drill, idiom: istore, calc: cstore, xc: xstore, lj: ljstore, iwrong: iwrong, weekend: wkstore, ifill: ifstore, sbook: sbook, nread: nread, bank: bstore, gstate: gstate }; }
    return { v: 1, updated: Date.now(), accounts: accs, data: data };
  }

  /* 通用：带时间戳的 map 合并（每个 key 取更新的那份，用于错题本 / 模考记录 / 申论动笔） */
  /* gstate.w 专用合并：毕业(d)不可逆最高优先；否则按阶段 c>b>a，同阶段比 n（连对次数）大的赢 */
  function mergeGStateW(a, b) {
    a = a || {}; b = b || {};
    var out = {}, ks = {}, stOrder = { a: 1, b: 2, c: 3, d: 4 };
    Object.keys(a).forEach(function (k) { ks[k] = 1; });
    Object.keys(b).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) {
      var x = a[k], y = b[k];
      if (!x) { out[k] = y; return; }
      if (!y) { out[k] = x; return; }
      var xs = stOrder[x.st || 'a'] || 1, ys = stOrder[y.st || 'a'] || 1;
      if (xs > ys) out[k] = x;
      else if (ys > xs) out[k] = y;
      else out[k] = ((x.n || 0) >= (y.n || 0)) ? x : y;
    });
    return out;
  }
  /* gcnt（②滚过几遍）合并：带 gcntV 版本号。旧版(v1)计数已失真，v2 一方清零后必须压过旧数据 */
  function mergeGcnt(ga, gb) {
    ga = ga || {}; gb = gb || {};
    var va = ga.gcntV || 1, vb = gb.gcntV || 1;
    if (va > vb) return { v: va, gcnt: Object.assign({}, ga.gcnt || {}) };
    if (vb > va) return { v: vb, gcnt: Object.assign({}, gb.gcnt || {}) };
    return { v: (va > vb ? va : vb), gcnt: Object.assign({}, ga.gcnt || {}, gb.gcnt || {}) };
  }
  /* ③ 归零迁移的合并保护：低版本(cpoolV<2)一方的 st='c' 词按「已退回②」投影，
     否则旧设备/云端旧快照会把刚清空的终极池原样带回来 */
  function demoteC(w) {
    var out = {};
    Object.keys(w || {}).forEach(function (k) {
      var e = w[k];
      if (e && e.st === 'c') out[k] = { g: e.g, st: 'b', n: 0 };
      else out[k] = e;
    });
    return out;
  }
  /* bcnt（分块总背整块过完几遍）合并：遍数只增不减，取两边大的 */
  function mergeBcnt(a, b) {
    a = a || {}; b = b || {};
    var out = {};
    Object.keys(a).forEach(function (k) { out[k] = a[k] || 0; });
    Object.keys(b).forEach(function (k) { if ((b[k] || 0) > (out[k] || 0)) out[k] = b[k] || 0; });
    return out;
  }
  function mergeGS(xa, xb) {
    var ca = (xa.cpoolV || 1), cb = (xb.cpoolV || 1);
    var cv = ca > cb ? ca : cb;
    var ga = mergeGcnt(xa, xb);
    return {
      ver: 1,
      w: mergeGStateW(ca < cv ? demoteC(xa.w) : xa.w, cb < cv ? demoteC(xb.w) : xb.w),
      c: [],
      gcnt: ga.gcnt,
      gcntV: ga.v,
      cpoolV: cv,
      bcnt: mergeBcnt(xa.bcnt, xb.bcnt)
    };
  }
  function mergeMap(a, b) {
    a = a || {}; b = b || {};
    var out = {}, ks = {};
    Object.keys(a).forEach(function (k) { ks[k] = 1; });
    Object.keys(b).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) {
      var x = a[k], y = b[k];
      if (x == null) { out[k] = y; return; }
      if (y == null) { out[k] = x; return; }
      var tx = x.u || x.at || 0, ty = y.u || y.at || 0;
      out[k] = (ty > tx) ? y : x;
    });
    return out;
  }

  function mergeQuizObj(a, b) {
    a = a || { p: {} }; b = b || { p: {} };
    var out = { p: {} }, ids = {};
    Object.keys(a.p || {}).forEach(function (k) { ids[k] = 1; });
    Object.keys(b.p || {}).forEach(function (k) { ids[k] = 1; });
    Object.keys(ids).forEach(function (k) {
      var la = (a.p || {})[k] || { ans: {}, updated: 0 }, lb = (b.p || {})[k] || { ans: {}, updated: 0 };
      /* 「重做」墓碑：del[题号] = 清空那一刻的时间戳。比它旧的作答一律丢掉，
         否则云端/备份按条目合并时会把已经重置掉的答案又合回来（只重置了第一题的现象） */
      var del = {};
      [la.del, lb.del].forEach(function (m) {
        Object.keys(m || {}).forEach(function (i) { if ((m[i] || 0) > (del[i] || 0)) del[i] = m[i]; });
      });
      var ans = {}, keys = {};
      Object.keys(la.ans || {}).forEach(function (i) { keys[i] = 1; });
      Object.keys(lb.ans || {}).forEach(function (i) { keys[i] = 1; });
      Object.keys(keys).forEach(function (i) {
        var ea = (la.ans || {})[i], eb = (lb.ans || {})[i];
        var win = !ea ? eb : (!eb ? ea : (((eb.ts || 0) > (ea.ts || 0)) ? eb : ea));
        if (!win) return;
        if ((win.ts || 0) <= (del[i] || 0)) return;   /* 清空之后没再作答 → 丢弃 */
        ans[i] = win;
      });
      out.p[k] = { ans: ans, updated: Math.max(la.updated || 0, lb.updated || 0) };
      if (Object.keys(del).length) out.p[k].del = del;
    });
    return out;
  }
  function mergeVocabObj(a, b) {
    a = a || { w: {}, t: {} }; b = b || { w: {}, t: {} };
    var w = {}, t = {}, ph = {}, pt = {};
    [a, b].forEach(function (src) {
      Object.keys(src.w || {}).forEach(function (k) {
        var ts = (src.t || {})[k] || 0;
        if (!(k in w) || ts > (t[k] || 0)) { w[k] = src.w[k]; t[k] = ts; }
      });
      Object.keys(src.ph || {}).forEach(function (k) {
        var ts2 = (src.pt || {})[k] || 0;
        if (!(k in ph) || ts2 > (pt[k] || 0)) { ph[k] = src.ph[k]; pt[k] = ts2; }
      });
    });
    return { w: w, t: t, ph: ph, pt: pt };
  }
  function mergeDiaryObj(a, b) {
    a = a || {}; b = b || {};
    var out = {}, ks = {};
    Object.keys(a).forEach(function (k) { ks[k] = 1; });
    Object.keys(b).forEach(function (k) { ks[k] = 1; });
    Object.keys(ks).forEach(function (k) {
      var x = normEntry(a[k]), y = normEntry(b[k]);
      if (!y) { out[k] = x; return; }
      if (!x) { out[k] = y; return; }
      out[k] = (y.u || 0) > (x.u || 0) ? y : x;
    });
    return out;
  }
  function normEntry(v) {
    if (v == null) return null;
    if (typeof v === 'string') return { t: v, u: 0 };
    if (typeof v === 'object') return { t: String(v.t || ''), u: v.u || 0 };
    return null;
  }
  function mergeSpace(a, b) {
    var out = { v: 1, updated: Date.now(), accounts: [], data: {} };
    var byId = {};
    [a, b].forEach(function (sp) {
      if (!sp) return;
      (sp.accounts || []).forEach(function (p) {
        if (!p || !p.id) return;
        if (!byId[p.id]) { byId[p.id] = p; out.accounts.push(p); }
      });
    });
    var ids = {};
    [a, b].forEach(function (sp) { if (sp) Object.keys(sp.data || {}).forEach(function (k) { ids[k] = 1; }); });
    Object.keys(ids).forEach(function (pid) {
      var da = ((a || {}).data || {})[pid] || {}, db = ((b || {}).data || {})[pid] || {};
      out.data[pid] = {
        quiz: mergeQuizObj(da.quiz, db.quiz),
        vocab: mergeVocabObj(da.vocab, db.vocab),
        diary: mergeDiaryObj(da.diary, db.diary),
        wrong: { w: mergeMap((da.wrong || {}).w, (db.wrong || {}).w), grad: Math.max(((da.wrong || {}).grad) || 0, ((db.wrong || {}).grad) || 0) },
        exam: { e: mergeMap((da.exam || {}).e, (db.exam || {}).e) },
        drill: { d: mergeMap((da.drill || {}).d, (db.drill || {}).d) },
        idiom: mergeQuizObj(da.idiom, db.idiom),
        calc: mergeQuizObj(da.calc, db.calc),
        xc: mergeQuizObj(da.xc, db.xc),
        lj: mergeQuizObj(da.lj, db.lj),
        iwrong: { w: mergeMap((da.iwrong || {}).w, (db.iwrong || {}).w), grad: Math.max(((da.iwrong || {}).grad) || 0, ((db.iwrong || {}).grad) || 0) },
        weekend: { p: mergeMap((da.weekend || {}).p, (db.weekend || {}).p) },
        ifill: mergeQuizObj(da.ifill, db.ifill),
        sbook: { w: mergeMap((da.sbook || {}).w, (db.sbook || {}).w) },
        nread: { n: mergeMap((da.nread || {}).n, (db.nread || {}).n) },
        bank: { ans: mergeMap((da.bank || {}).ans, (db.bank || {}).ans), daily: mergeMap((da.bank || {}).daily, (db.bank || {}).daily), reports: mergeMap((da.bank || {}).reports, (db.bank || {}).reports) },
        gstate: mergeGS(da.gstate || {}, db.gstate || {})
      };
    });
    out.updated = Math.max((a && a.updated) || 0, (b && b.updated) || 0, Date.now());
    return out;
  }

  function applySpace(sp) {
    if (!sp) return;
    var ps = loadProfiles(), changed = false;
    (sp.accounts || []).forEach(function (p) {
      var hit = null;
      for (var i = 0; i < ps.length; i++) if (ps[i].id === p.id) hit = ps[i];
      if (!hit) { ps.push(p); changed = true; }
    });
    if (changed) saveProfiles(ps);
    Object.keys(sp.data || {}).forEach(function (pid) {
      var cur = readLocal(pid), nx = sp.data[pid];
      var q = mergeQuizObj(cur.quiz, nx.quiz), v = mergeVocabObj(cur.vocab, nx.vocab), d = mergeDiaryObj(cur.diary, nx.diary);
      var w = { w: mergeMap((cur.wrong || {}).w, (nx.wrong || {}).w), grad: Math.max(((cur.wrong || {}).grad) || 0, ((nx.wrong || {}).grad) || 0) };
      var ex = { e: mergeMap((cur.exam || {}).e, (nx.exam || {}).e) };
      var dr = { d: mergeMap((cur.drill || {}).d, (nx.drill || {}).d) };
      var idm = mergeQuizObj(cur.idiom, nx.idiom), clc = mergeQuizObj(cur.calc, nx.calc), xcc = mergeQuizObj(cur.xc, nx.xc), ljc = mergeQuizObj(cur.lj, nx.lj);
      var iw = { w: mergeMap((cur.iwrong || {}).w, (nx.iwrong || {}).w), grad: Math.max(((cur.iwrong || {}).grad) || 0, ((nx.iwrong || {}).grad) || 0) };
      var wkx = { p: mergeMap((cur.weekend || {}).p, (nx.weekend || {}).p) };
      var ifl = mergeQuizObj(cur.ifill, nx.ifill);
      var sfb = { w: mergeMap((cur.sbook || {}).w, (nx.sbook || {}).w) };
      var nrx = { n: mergeMap((cur.nread || {}).n, (nx.nread || {}).n) };
      var bnk = { ans: mergeMap((cur.bank || {}).ans, (nx.bank || {}).ans), daily: mergeMap((cur.bank || {}).daily, (nx.bank || {}).daily), reports: mergeMap((cur.bank || {}).reports, (nx.bank || {}).reports) };
      var gsx = mergeGS(cur.gstate || {}, nx.gstate || {});
      gsx.c = gsCList(gsx.w);
      try {
        localStorage.setItem('kg_quiz_v2::' + pid, JSON.stringify(q));
        localStorage.setItem('kg_vocab_v1::' + pid, JSON.stringify(v));
        localStorage.setItem('kg_diary_v1::' + pid, JSON.stringify(d));
        localStorage.setItem('kg_wrong_v1::' + pid, JSON.stringify(w));
        localStorage.setItem('kg_exam_v1::' + pid, JSON.stringify(ex));
        localStorage.setItem('kg_drill_v1::' + pid, JSON.stringify(dr));
        localStorage.setItem('kg_idiom_v1::' + pid, JSON.stringify(idm));
        localStorage.setItem('kg_calc_v1::' + pid, JSON.stringify(clc));
        localStorage.setItem('kg_xc_v1::' + pid, JSON.stringify(xcc));
        localStorage.setItem('kg_lj_v1::' + pid, JSON.stringify(ljc));
        localStorage.setItem('kg_iwrong_v1::' + pid, JSON.stringify(iw));
        localStorage.setItem('kg_weekend_v1::' + pid, JSON.stringify(wkx));
        localStorage.setItem('kg_ifill_v1::' + pid, JSON.stringify(ifl));
        localStorage.setItem('kg_sbook_v1::' + pid, JSON.stringify(sfb));
        localStorage.setItem('kg_nread_v1::' + pid, JSON.stringify(nrx));
        localStorage.setItem('kg_bank_v1::' + pid, JSON.stringify(bnk));
        localStorage.setItem('kg_gstate_v1::' + pid, JSON.stringify(gsx));
      } catch (e) {}
    });
  }

  function syncNow(then) { acctSync(then); }

  /* ================= 状态 ================= */
  var S = {
    view: 'home', subject: 'cover', issueId: null, idx: 0, picked: [], judged: false,
    batch: 1, vIdx: 0, revealed: false, rev: null, newsId: null, brfId: null, brfTopic: null, brfOpen: {}, brfAll: false, goldCat: '全部',
    idioId: null, calcId: null, xcId: null,
    diaryYm: null, diaryDate: null,
    /* 错题重做 */
    wIdx: 0, wPicked: [], wJudged: false, wList: null,
    /* 词语速记 · 错词复习 / 混入 */
    iMode: 'set', iMix: null, iList: null, iEd: null, iPrev: null,
    /* 模考 */
    ex: null, exTimer: null,
    /* 周末测试 */
    wkId: null, wkI: 0,
    /* 听写 */
    dict: null, dcnt: 0,
    /* 申论动笔 */
    drillDs: null, drillOpen: false,
    /* 常识提纲 */
    oCat: null, oOpen: null, oQ: '',
    /* 静态真题题库 / 每日突破 / 申论素材 / 统一错题本 */
    bank: null, bkId: null, slCat: '全部', slQ: '', wbMod: '全部', dailyShow: null, paperId: null,
    /* 滚动复习 · 大组别内部列表 */
    gcol: 1,
    /* 一意多词（近义词义群）· 纯浏览 */
    synQ: '', synMin3: false, synSort: 'size', synPage: 1,
    /* 分块总背 */
    blk: null
  };

  function currentIssue() {
    for (var i = 0; i < ISSUES.length; i++) if (ISSUES[i].issue === S.issueId) return ISSUES[i];
    return null;
  }
  function isRight(item, picked) {
    var a = asArr(item.q.answer).sort().join('');
    var p = asArr(picked).sort().join('');
    return a === p && p.length > 0;
  }

  /* ================= 错题本（答错自动收 · 隔 3/7 天回收 · 连对两次毕业） ================= */
  var DAY = 86400000;
  function wkey(i, x) { return i + '|' + x; }
  function wEntry(i, x) { return wrong.w[wkey(i, x)] || null; }
  function wInt(e) { return ((e && e.ok) >= 1) ? 7 * DAY : 3 * DAY; }
  function wDueAt(e) { return (e.u || e.d || 0) + wInt(e); }
  function wIsDue(e, now) { return (!e.gone) && wDueAt(e) <= (now || Date.now()); }
  function wMark(issue, idx, ok) {
    var k = wkey(issue, idx), e = wrong.w[k], now = Date.now();
    if (!ok) {
      wrong.w[k] = { n: (((e && !e.gone) ? e.n : 0) || 0) + 1, ok: 0, d: (e && e.d) || now, u: now };
      saveWrong(); return;
    }
    if (!e || e.gone) return;
    var nok = (e.ok || 0) + 1;
    if (nok >= 2) { wrong.w[k] = { gone: 1, u: now }; wrong.grad = (wrong.grad || 0) + 1; }
    else wrong.w[k] = { n: e.n || 1, ok: nok, d: e.d || now, u: now };
    saveWrong();
  }
  function wAll() {
    var out = [];
    Object.keys(wrong.w).forEach(function (k) {
      var e = wrong.w[k]; if (!e || e.gone) return;
      var p = k.split('|');
      out.push({ issue: parseInt(p[0], 10), idx: parseInt(p[1], 10), e: e });
    });
    out.sort(function (a, b) { return wDueAt(a.e) - wDueAt(b.e); });
    return out;
  }
  function wDue() { var n = Date.now(); return wAll().filter(function (x) { return wIsDue(x.e, n); }); }
  function wItem(x) {
    var it = null;
    ISSUES.forEach(function (v) { if (v.issue === x.issue) it = v; });
    if (!it) return null;
    var item = (it.items || [])[x.idx];
    return item ? { issue: x.issue, idx: x.idx, item: item } : null;
  }
  function wDaysTxt(e) {
    if (!e) return '';
    var n = Math.round((wDueAt(e) - Date.now()) / DAY);
    if (n > 0) return n + ' 天后回来';
    if (n === 0) return '今天该重做';
    return '已到期 ' + (-n) + ' 天';
  }
  function wOpts(q, picked, judged) {
    return (q.options || []).map(function (o, i) {
      var L = 'ABCD'[i], on = picked.indexOf(L) >= 0, cls = 'opt' + (on ? ' on' : '');
      if (judged) cls = 'opt' + (((q.answer || []).indexOf(L) >= 0) ? ' right' : (on ? ' wrong' : ''));
      return '<button class="' + cls + '" data-wopt="' + L + '"><b>' + L + '</b><span>' + h(o) + '</span></button>';
    }).join('');
  }
  function renderWrongHome() {
    var all = wAll(), due = wDue(), nxt = null;
    all.forEach(function (x) { if (!nxt && !wIsDue(x.e)) nxt = x; });
    var list = all.map(function (x) {
      var it = wItem(x); if (!it) return '';
      var q = it.item.q, st = String(q.stem || '');
      return '<div class="wq"><div class="wqhead"><span class="tag gray">第 ' + x.issue + ' 期 · 第 ' + (x.idx + 1) + ' 题</span>' +
        '<span class="tag ' + (wIsDue(x.e) ? 'warn2' : 'gray') + '">' + wDaysTxt(x.e) + '</span></div>' +
        '<div class="small">' + h(st.slice(0, 46)) + (st.length > 46 ? '…' : '') + '</div>' +
        '<div class="small muted">错过 ' + (x.e.n || 1) + ' 次' + (x.e.ok ? ' · 已连对 ' + x.e.ok + ' 次' : '') + '</div></div>';
    }).join('');
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small"><b>🧯 错题本</b><div class="muted" style="font-size:12px">答错自动收 · 隔 3 / 7 天回来重做</div></span></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + due.length + '</b><span>今天该重做</span></div>' +
      '<div class="stat"><b>' + all.length + '</b><span>在错题本里</span></div>' +
      '<div class="stat"><b>' + (wrong.grad || 0) + '</b><span>已毕业</span></div></div>' +
      '<div class="card small muted">规则：答错 → 立刻进错题本；<b>隔 3 天</b>回来重做；做对后<b>隔 7 天</b>再做一次；<b>连对两次</b>才算毕业（移出去）。中途再错就重新计时。</div>' +
      (due.length ? '<button class="btn grow" data-act="w-start" style="margin-bottom:12px">开始重做（' + due.length + ' 道）</button>'
        : '<div class="card center muted">今天没有到期的错题 🎉 ' + (nxt ? '下一批 ' + wDaysTxt(nxt.e) : '（错题本是空的）') + '</div>') +
      (list ? '<div class="block-title">错题清单（' + all.length + '）</div>' + list : '') +
      '<div style="height:20px"></div>';
    dropFooter();
  }
  function wStart() {
    S.wList = wDue().map(function (x) { return wItem(x); }).filter(Boolean);
    if (!S.wList.length) { toast('今天没有到期的错题'); return; }
    S.wIdx = 0; S.wPicked = []; S.wJudged = false; S.subject = 'quiz'; S.view = 'wredo';
    syncHash(); render();
  }
  function renderWrongQ() {
    var x = (S.wList || [])[S.wIdx];
    if (!x) { S.view = 'wrong'; return renderWrongHome(); }
    var q = x.item.q, picked = S.wPicked, fb = '';
    if (S.wJudged) {
      var ok = isRight(x.item, picked);
      fb = '<div class="card ' + (ok ? 'okcard' : 'badcard') + '"><div class="block-title">' + (ok ? '✅ 这次对了' : '❌ 还是错') + '</div>' +
        '<div class="small">正确答案：<b>' + (q.answer || []).join('') + '</b>　你选：<b>' + (picked.join('') || '—') + '</b></div>' +
        (q.explain ? '<div class="small muted" style="margin-top:6px">' + h(q.explain) + '</div>' : '') +
        '<div class="small muted" style="margin-top:6px">' + (ok ? '再对一次就毕业；否则 7 天后回来。' : '已重新计时：3 天后回来。') + '</div></div>';
    }
    var wPrev = (S.wIdx > 0 ? '<button class="btn ghost" data-act="w-prev">‹ 上一个</button>' : '');
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="w-back">‹</button>' +
      '<span class="grow small"><b>错题重做 ' + (S.wIdx + 1) + '/' + S.wList.length + '</b><div class="muted" style="font-size:12px">第 ' + x.issue + ' 期 · 第 ' + (x.idx + 1) + ' 题 · ' + typeName(q.type) + '</div></span></div>' +
      '<div class="card"><div class="qstem">' + h(q.stem) + '</div>' + wOpts(q, picked, S.wJudged) + '</div>' + fb +
      '<div class="row" style="gap:10px;margin-bottom:20px">' + wPrev +
      (S.wJudged ? '<button class="btn grow" data-act="w-next">' + (S.wIdx + 1 >= S.wList.length ? '完成 🎉' : '下一题 →') + '</button>'
        : '<button class="btn grow" data-act="w-judge">提交答案</button>') + '</div>';
    dropFooter();
  }
  function wPick(key) {
    if (S.wJudged) return;
    var x = (S.wList || [])[S.wIdx]; if (!x) return;
    if (x.item.q.type === 'multi') {
      var k = S.wPicked.indexOf(key);
      if (k >= 0) S.wPicked.splice(k, 1); else S.wPicked.push(key);
      render();
    } else { S.wPicked = [key]; wJudgeNow(); }
  }
  function wJudgeNow() {
    var x = (S.wList || [])[S.wIdx]; if (!x || !S.wPicked.length) return;
    var ok = isRight(x.item, S.wPicked);
    wMark(x.issue, x.idx, ok);
    S.wJudged = true;
    S.wRec = S.wRec || {}; S.wRec[S.wIdx] = { picked: S.wPicked.slice(), judged: true };
    toast(ok ? '连对 +1' : '已重新计时');
    render();
  }
  function wNext() {
    S.wIdx++; S.wPicked = []; S.wJudged = false;
    if (S.wIdx >= (S.wList || []).length) { S.view = 'wrong'; S.wList = null; toast('这一轮清完了'); syncHash(); return render(); }
    render();
  }

  /* 把历史上答错的题补进错题本（这个功能上线前做错的也不漏） */
  function wBackfill() {
    var changed = false, now = Date.now();
    ISSUES.forEach(function (it) {
      var p = store.p[it.issue]; if (!p) return;
      Object.keys(p.ans || {}).forEach(function (k) {
        var a = p.ans[k];
        if (!a || a.ok !== false) return;
        var kk = wkey(it.issue, parseInt(k, 10));
        if (!wrong.w[kk]) { wrong.w[kk] = { n: 1, ok: 0, d: a.ts || now, u: a.ts || now, bf: 1 }; changed = true; }
      });
    });
    if (changed) saveWrong();
  }

  /* ================= 周末测试（一周一张卷：行测客观 + 申论主观） =================
     规则：答题过程中不给答案、不给解析；全部做完交卷后，才统一给出答案、踩分点与做题技巧。
     数据：kaogong/data/weekend-NNN.json（window.KG_WEEKEND）
     进度：kg_weekend_v1（整卷按时间戳取新合并，所以在其它设备上做完/重做都不会互相覆盖） */
  function weekOf(id) {
    for (var i = 0; i < WEEKS.length; i++) if (WEEKS[i].id === id) return WEEKS[i];
    return null;
  }
  function wkAll(w) { return (w.xz || []).concat(w.sl || []); }
  function wkProg(id) {
    if (!wkstore.p[id]) wkstore.p[id] = { ans: {}, self: {}, u: Date.now() };
    var p = wkstore.p[id];
    if (!p.ans) p.ans = {};
    if (!p.self) p.self = {};
    return p;
  }
  function wkIsXz(w, i) { return i < (w.xz || []).length; }
  function wkItemAt(w, i) { return wkAll(w)[i] || null; }
  function wkRight(item, pick) {
    var a = asArr(item.answer).sort().join('');
    var p = asArr(pick).sort().join('');
    return a === p && p.length > 0;
  }
  function wkAnswered(w, p, i) {
    var a = p.ans[i];
    if (!a) return false;
    return wkIsXz(w, i) ? !!(a.pick && a.pick.length) : !!a.wr;
  }
  function wkDoneN(w, p) { var n = 0; wkAll(w).forEach(function (_, i) { if (wkAnswered(w, p, i)) n++; }); return n; }
  function wkXzScore(w, p) {
    var n = 0;
    (w.xz || []).forEach(function (it, i) { var a = p.ans[i]; if (a && wkRight(it, a.pick)) n++; });
    return n;
  }
  function wkSlFull(w) { var t = 0; (w.sl || []).forEach(function (it) { (it.points || []).forEach(function (x) { t += x.n || 0; }); }); return t; }
  function wkSlScore(w, p) {
    var t = 0;
    (w.sl || []).forEach(function (it, k) {
      var j = (w.xz || []).length + k, sel = p.self[j] || [];
      (it.points || []).forEach(function (x, q) { if (sel.indexOf(q) >= 0) t += x.n || 0; });
    });
    return t;
  }
  function wkTouch(id) { var p = wkProg(id); p.u = Date.now(); saveWK(); return p; }
  function wkFirstOpen(w, p) {
    var items = wkAll(w);
    for (var i = 0; i < items.length; i++) if (!wkAnswered(w, p, i)) return i;
    return 0;
  }
  function goWeekend() { S.view = 'wkhome'; S.wkId = null; S.wkI = 0; dropFooter(); syncHash(); render(); }
  function goWkEnter(id) {
    if (!isWeekend()) { toast('周末测试只在周末（周六 · 周日）开放 · 下一次 ' + nextWeekendTxt()); return goWeekend(); }
    var w = weekOf(id); if (!w) return goWeekend();
    var p = wkProg(id);
    S.subject = 'quiz'; S.wkId = id;
    if (p.done) { S.view = 'wkdone'; S.wkI = 0; } else { S.view = 'wkq'; S.wkI = wkFirstOpen(w, p); }
    dropFooter(); syncHash(); render(); window.scrollTo(0, 0);
  }
  function goWkQ(id, i) {
    if (!isWeekend()) return goWeekend();
    var w = weekOf(id); if (!w) return goWeekend();
    S.subject = 'quiz'; S.wkId = id;
    S.wkI = Math.min(Math.max(i || 0, 0), wkAll(w).length - 1);
    S.view = wkProg(id).done ? 'wkdone' : 'wkq';
    syncHash(); render();
  }
  function goWkDone(id) { S.subject = 'quiz'; S.wkId = id; S.view = 'wkdone'; syncHash(); render(); }
  function wkPick(key) {
    if (S.view !== 'wkq') return;
    var w = weekOf(S.wkId); if (!w || !wkIsXz(w, S.wkI)) return;
    var item = wkItemAt(w, S.wkI), p = wkProg(S.wkId), a = p.ans[S.wkI] || {};
    var pick = (a.pick || []).slice();
    if (item.type === 'multi') {
      var k = pick.indexOf(key);
      if (k >= 0) pick.splice(k, 1); else pick.push(key);
    } else pick = [key];
    p.ans[S.wkI] = { pick: pick, ts: Date.now() };
    wkTouch(S.wkId); render();
  }
  function wkWrite() {
    var p = wkTouch(S.wkId), a = p.ans[S.wkI] || {};
    a.wr = !a.wr; a.ts = Date.now();
    p.ans[S.wkI] = a; saveWK(); render();
  }
  function wkNav(d) {
    var w = weekOf(S.wkId); if (!w) return;
    var n = wkAll(w).length, i = S.wkI + d;
    if (i < 0 || i > n - 1) return;
    S.wkI = i; syncHash(); render(); window.scrollTo(0, 0);
  }
  function wkSubmit() {
    var w = weekOf(S.wkId); if (!w) return;
    var p = wkProg(w.id), n = wkAll(w).length, dn = wkDoneN(w, p);
    if (dn < n && !window.confirm('还有 ' + (n - dn) + ' 题没作答。\n\n交卷后本期才显示答案、踩分点和做题技巧，也不能再改答案了。确定现在交卷？')) return;
    var xz = wkXzScore(w, p), sl = wkSlScore(w, p);
    p.done = { at: Date.now(), xz: xz, sl: sl, total: xz + sl };
    wkTouch(w.id);
    toast('已交卷');
    goWkDone(w.id);
  }
  function wkRedo() {
    var id = S.wkId; if (!id) return goWeekend();
    if (!window.confirm('重做这一期？\n\n本期已作答的记录和自评都会清空。')) return;
    wkstore.p[id] = { ans: {}, self: {}, u: Date.now() };
    saveWK();
    S.wkI = 0; S.view = 'wkq'; syncHash(); render(); window.scrollTo(0, 0);
    toast('已重置，重新开始');
  }
  function wkSelf(j, q) {
    var w = weekOf(S.wkId); if (!w) return;
    var p = wkTouch(w.id), sel = (p.self[j] || []).slice();
    var k = sel.indexOf(q);
    if (k >= 0) sel.splice(k, 1); else sel.push(q);
    p.self[j] = sel;
    if (p.done) { p.done.sl = wkSlScore(w, p); p.done.total = p.done.xz + p.done.sl; }
    saveWK(); render();
  }

  function wkHomeTag() {
    if (!isWeekend()) return ' · 周末开放';
    var o = ' · 开放中 ✅';
    if (!WEEKS.length) return o + '（还没出卷）';
    var w = WEEKS[0], p = wkProg(w.id), n = wkAll(w).length, dn = wkDoneN(w, p);
    if (p.done) return o + ' · 第 ' + w.id + ' 期已交卷 ' + p.done.total + ' 分';
    if (dn) return o + ' · 第 ' + w.id + ' 期进行中 ' + dn + '/' + n;
    return o + ' · 第 ' + w.id + ' 期未开始';
  }
  function renderWeekendHome() {
    /* 周末测试只在周末（周六·周日）开放，跟限时模考同一把锁（西瓜 2026-09-29 定） */
    if (!isWeekend()) {
      var nx = 0, d0 = new Date();
      while (!isWeekend(d0)) { d0.setDate(d0.getDate() + 1); nx++; }
      var openDay = (d0.getMonth() + 1) + '月' + d0.getDate() + '日';
      appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="tab-quiz">‹</button>' +
        '<span class="grow small"><b>📝 周末测试</b><div class="muted" style="font-size:12px">一周一张卷 · 行测客观 ＋ 申论主观</div></span></div>' +
        '<div class="card center"><div class="kptitle">🔒 今天不是周末</div>' +
        '<div class="small muted" style="margin-top:6px">周末测试只在<b>周末（周六 · 周日）</b>开放，下一次：<b>' + nx + ' 天后（' + openDay + '）</b></div>' +
        '<div class="small muted" style="margin-top:6px">一次一整张卷，行测客观题自动判、申论按踩分点自评；两天之内做完就算。</div></div>' +
        '<div class="card small muted">平时先刷每天的考公两期和错题本，周末上来考整卷效果最好。</div>' +
        '<div style="height:20px"></div>';
      dropFooter();
      return;
    }
    var wkOrd = sinkRows(WEEKS, function (w) { return !!wkProg(w.id).done; }, function (w) { return w.id; });
    var wkDoneN2 = wkOrd.filter(function (r) { return r.done; }).length, wkSeen = false;
    var list = wkOrd.map(function (r) {
      var w = r.x, pre = '';
      if (r.done && !wkSeen) { wkSeen = true; pre = doneHead(wkDoneN2, ' 期'); }
      var p = wkProg(w.id), n = wkAll(w).length, dn = wkDoneN(w, p);
      var pct = n ? Math.round(dn / n * 100) : 0;
      var badge = p.done ? '<span class="tag ok">已交卷 ' + p.done.total + ' 分</span>'
        : (dn ? '<span class="tag">进行中 ' + dn + '/' + n + '</span>' : '<span class="tag gray">未开始</span>');
      return pre + '<button class="issue" data-wk="' + w.id + '"><span class="idx">第<br>' + w.id + '期</span>' +
        '<span class="meta"><h3>' + h(w.title || '') + '</h3>' +
        '<p>' + (w.range ? '覆盖 ' + h(w.range) + ' · ' : '') + '行测 ' + (w.xz || []).length + ' 题 ＋ 申论 ' + (w.sl || []).length + ' 题</p>' +
        '<span class="bar"><i style="width:' + pct + '%"></i></span></span>' +
        '<span class="side">' + badge + '<div class="small muted" style="margin-top:6px">' + n + ' 题</div></span></button>';
    }).join('');
    if (!WEEKS.length) list = '<div class="card center muted">还没有周末测试卷，等更新后刷新本页～</div>';
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="tab-quiz">‹</button>' +
      '<span class="grow small"><b>📝 周末测试</b><div class="muted" style="font-size:12px">一周一张卷 · 行测客观 ＋ 申论主观</div></span></div>' +
      '<div class="card"><div class="kptitle">做完才给答案</div>' +
      '<div class="small muted" style="margin-top:6px">以<b>本周学习内容</b>为主（考公各期考点 ＋ 本周成语 ＋ 速算技巧 ＋ 新闻素材），另加下周拓展。答题过程中<b>不显示对错、不给解析</b>；全部做完交卷后，统一出<b>答案、解析、踩分点、做题技巧</b>。</div>' +
      '<div class="small muted" style="margin-top:8px">申论是主观题：交卷后按踩分点逐条对照自评（勾一勾我答到的点），自动算分。</div></div>' +
      list +
      '<div class="card small muted">行测每题 1 分自动判分；申论按踩分点自评。建议一次做完一整张卷（约 60 分钟）。</div>';
    dropFooter();
  }

  function renderWeekendQ() {
    var w = weekOf(S.wkId); if (!w) return goWeekend();
    var p = wkProg(w.id), items = wkAll(w), n = items.length, i = S.wkI;
    var item = items[i];
    if (!item) { S.wkI = 0; return renderWeekendQ(); }
    var isXz = wkIsXz(w, i), dn = wkDoneN(w, p), body = '';
    if (isXz) {
      var a = p.ans[i] || {}, pick = a.pick || [];
      var opts = (item.options || []).map(function (o, k) {
        var L = LETTERS[k];
        return '<button class="opt' + (pick.indexOf(L) >= 0 ? ' on' : '') + '" data-wkopt="' + L + '"><b>' + L + '</b><span>' + h(o) + '</span></button>';
      }).join('');
      body = (item.data ? '<div class="card small"><div class="block-title">资料</div><div>' + h(item.data) + '</div></div>' : '') +
        '<div class="card">' + (item.type === 'multi' ? '<div class="small muted">多选题（可多选）</div>' : '') +
        '<div class="qstem">' + h(item.stem) + '</div>' + opts + '</div>';
    } else {
      var wr = !!(p.ans[i] && p.ans[i].wr);
      body = '<div class="card"><div class="block-title">材料</div><div class="small" style="white-space:pre-wrap;line-height:1.7">' + h(item.stem) + '</div></div>' +
        '<div class="card"><div class="block-title">' + h(item.mod) + '</div>' +
        '<div class="small" style="line-height:1.7">' + h(item.req || '') + (item.limit ? '（' + h(item.limit) + '）' : '') + '</div>' +
        '<div class="small muted" style="margin-top:10px">在纸上写好后回来点一下标记；交卷前可以反复改。</div>' +
        '<div class="row" style="margin-top:12px"><button class="btn ' + (wr ? '' : 'ghost') + ' grow" data-act="wk-write">' + (wr ? '✅ 我已动笔作答' : '标记：我已动笔作答') + '</button></div></div>';
    }
    var last = (i + 1 >= n);
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="wk-back">‹</button>' +
      '<span class="grow small"><b>第 ' + (i + 1) + ' / ' + n + ' 题</b><div class="muted" style="font-size:12px">' + (isXz ? '行测 · ' : '申论 · ') + h(item.mod) + (item.from ? ' · ' + h(item.from) : '') + '</div></span>' +
      '<span class="small muted">已答 ' + dn + '/' + n + '</span></div>' +
      body +
      '<div class="row" style="gap:10px">' +
      '<button class="btn ghost' + (i === 0 ? ' dis' : '') + '" data-act="wk-prev">‹ 上一题</button>' +
      '<button class="btn grow" data-act="wk-next">' + (last ? '交卷 ✓' : '下一题 →') + '</button></div>' +
      '<div class="row" style="gap:10px;margin-bottom:22px"><button class="btn ghost grow" data-act="wk-submit">✅ 交卷（出答案）</button></div>' +
      '<div class="card small muted">考场模式：不给对错、不给解析；交卷后统一给答案、踩分点和做题技巧。</div>';
    dropFooter();
  }

  function renderWeekendDone() {
    var w = weekOf(S.wkId); if (!w) return goWeekend();
    var p = wkProg(w.id);
    if (!p.done) { S.view = 'wkq'; return renderWeekendQ(); }
    var xzN = (w.xz || []).length, slFull = wkSlFull(w), full = xzN + slFull;
    var xzS = p.done.xz || 0, slS = p.done.sl || 0, tot = xzS + slS;
    var pct = full ? Math.round(tot / full * 100) : 0;
    var xzRows = (w.xz || []).map(function (it, i) {
      var a = p.ans[i] || {}, pick = (a.pick || []).slice(), pts = pick.join('') || '—', ok = wkRight(it, pick);
      var opts = (item0Opts(it, pick));
      return '<div class="card">' +
        '<div class="between"><b>' + (ok ? '✅' : (pts === '—' ? '⚪' : '❌')) + ' 第 ' + (it.no || i + 1) + ' 题 · ' + h(it.mod) + '</b>' +
        '<span class="small muted">你 ' + pts + ' ／正确 ' + (it.answer || []).join('') + '</span></div>' +
        (it.from ? '<div class="small muted">' + h(it.from) + '</div>' : '') +
        (it.data ? '<div class="small muted" style="margin-top:6px">资料：' + h(it.data) + '</div>' : '') +
        '<div class="qstem" style="margin-top:8px">' + h(it.stem) + '</div>' + opts +
        '<div class="block-title" style="margin-top:10px">解析</div><div class="small" style="line-height:1.7">' + h(it.explain || '') + '</div>' +
        (it.tip ? '<div class="small" style="margin-top:8px"><b>📝 做题技巧</b>：' + h(it.tip) + '</div>' : '') +
        (it.key ? '<div class="small muted" style="margin-top:6px">🧠 一句话记住：' + h(it.key) + '</div>' : '') +
        '</div>';
    }).join('');
    var slRows = (w.sl || []).map(function (it, k) {
      var j = xzN + k, sel = p.self[j] || [], got = 0, f = 0;
      var pts = (it.points || []).map(function (x, q) {
        var on = sel.indexOf(q) >= 0; f += x.n || 0; if (on) got += x.n || 0;
        return '<button class="opt' + (on ? ' on' : '') + '" data-wkpt="' + j + '-' + q + '"><b>' + (on ? '✓' : '○') + '</b><span>' + h(x.pt) + '　<b>(' + (x.n || 0) + ' 分)</b></span></button>';
      }).join('');
      return '<div class="card">' +
        '<div class="between"><b>第 ' + (it.no || k + 1) + ' 题 · ' + h(it.mod) + '</b><span class="small muted">自评 ' + got + '/' + f + ' 分</span></div>' +
        (it.from ? '<div class="small muted">' + h(it.from) + '</div>' : '') +
        '<div class="block-title" style="margin-top:8px">材料</div><div class="small" style="white-space:pre-wrap;line-height:1.7">' + h(it.stem) + '</div>' +
        '<div class="small" style="margin-top:8px"><b>要求</b>：' + h(it.req || '') + (it.limit ? '（' + h(it.limit) + '）' : '') + '</div>' +
        '<div class="block-title" style="margin-top:12px">🎯 踩分点（对照勾选我答到的）</div>' + pts +
        '<div class="block-title" style="margin-top:12px">参考答案</div><div class="small" style="white-space:pre-wrap;line-height:1.7">' + h(it.sample || '') + '</div>' +
        (it.tip ? '<div class="small" style="margin-top:10px"><b>📝 做题技巧</b>：' + h(it.tip) + '</div>' : '') +
        '</div>';
    }).join('');
    var tip = pct >= 85 ? '这份卷子拿得稳，保持这个手感 🎯' : (pct >= 60 ? '基本盘有了，把踩分点漏掉的地方补上就是一档' : '先别急：把错题的解析和技巧读一遍，下周重点攻它');
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="wk-back">‹</button>' +
      '<span class="grow small"><b>成绩与答案 · 第 ' + w.id + ' 期</b><div class="muted" style="font-size:12px">' + h(w.title || '') + '</div></span></div>' +
      '<div class="card center"><div class="bigpct">' + tot + ' / ' + full + '</div>' +
      '<div class="small muted">行测 ' + xzS + '/' + xzN + ' 分 · 申论自评 ' + slS + '/' + slFull + ' 分</div>' +
      '<div class="small muted" style="margin-top:4px">' + tip + '</div></div>' +
      '<div class="block-title">行测（客观题 · 已判分）</div>' + xzRows +
      '<div class="block-title">申论（主观题 · 自评踩分）</div>' + slRows +
      '<div class="row" style="gap:10px;margin-bottom:24px">' +
      '<button class="btn ghost grow" data-act="wk-redo">🔄 重做这一期</button>' +
      '<button class="btn grow" data-act="wk">回周末测试</button></div>';
    dropFooter();
  }
  function item0Opts(it, pick) {
    return (it.options || []).map(function (o, k) {
      var L = LETTERS[k], okA = (it.answer || []).indexOf(L) >= 0, mine = (pick || []).indexOf(L) >= 0;
      var cls = okA ? 'okc' : (mine ? 'badc' : '');
      return '<div class="small ' + cls + '">' + L + '. ' + h(o) + (okA ? ' ✓' : (mine ? ' （你选的）' : '')) + '</div>';
    }).join('');
  }

  /* ================= 限时模考（仅每周末开放：周六、周日） ================= */
  function isWeekend(d) { var k = (d || new Date()).getDay(); return k === 6 || k === 0; }
  function nextWeekendTxt() {
    var d = new Date(), n = 0;
    while (!isWeekend(d)) { d.setDate(d.getDate() + 1); n++; }
    if (n === 0) return '就是今天';
    return n + ' 天后（' + (d.getMonth() + 1) + '月' + d.getDate() + '日）';
  }
  function examPool() {
    var pool = [];
    ISSUES.forEach(function (it) {
      (it.items || []).forEach(function (item, i) {
        pool.push({ issue: it.issue, idx: i, item: item, mod: (item.kp && item.kp.module) || '综合' });
      });
    });
    return pool;
  }
  function examRecs() {
    var out = [];
    Object.keys(exam.e).forEach(function (k) { var r = exam.e[k]; if (r && !r.gone) out.push(r); });
    out.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    return out;
  }
  function clockTxt(s) { var m = Math.floor(s / 60), x = s % 60; return ('0' + m).slice(-2) + ':' + ('0' + x).slice(-2); }
  function examStart(mode) {
    if (!isWeekend()) { toast('模考只在周末（周六/周日）开放 · 下一次 ' + nextWeekendTxt()); return; }
    var pool = shuffle(examPool());
    var n = (mode === 'full') ? Math.min(pool.length, 30) : Math.min(pool.length, 20);
    var list = pool.slice(0, n);
    if (!list.length) { toast('题库还没有内容'); return; }
    var total = (mode === 'full') ? 7200 : Math.round(n * 2 * 60);
    S.ex = { list: list, i: 0, picked: {}, mods: {}, total: total, left: total, mode: mode || 'quick', lastT: Date.now() };
    S.subject = 'quiz'; S.view = 'examq';
    syncHash(); render(); exTick();
  }
  function exTick() {
    if (S.exTimer) { clearInterval(S.exTimer); S.exTimer = null; }
    if (!S.ex) return;
    S.exTimer = setInterval(function () {
      if (!S.ex) { clearInterval(S.exTimer); S.exTimer = null; return; }
      S.ex.left--;
      if (S.ex.left <= 0) { S.ex.left = 0; clearInterval(S.exTimer); S.exTimer = null; examSubmit(true); return; }
      var el = document.getElementById('exclock');
      if (el) { el.textContent = clockTxt(S.ex.left); el.className = 'exclock' + (S.ex.left <= 300 ? ' red' : ''); }
    }, 1000);
  }
  function exBank() {
    var ex = S.ex; if (!ex) return;
    var cur = ex.list[ex.i], now = Date.now();
    var used = Math.max(0, Math.round((now - (ex.lastT || now)) / 1000));
    ex.mods[cur.mod] = ex.mods[cur.mod] || { n: 0, sec: 0, ok: 0 };
    ex.mods[cur.mod].sec += used;
    ex.lastT = now;
  }
  function renderExamQ() {
    var ex = S.ex;
    if (!ex) { S.view = 'exam'; return renderExamHome(); }
    var cur = ex.list[ex.i], q = cur.item.q, pick = ex.picked[ex.i] || [];
    var opts = (q.options || []).map(function (o, i) {
      var L = 'ABCD'[i];
      return '<button class="opt' + (pick.indexOf(L) >= 0 ? ' on' : '') + '" data-eopt="' + L + '"><b>' + L + '</b><span>' + h(o) + '</span></button>';
    }).join('');
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="ex-quit">‹</button>' +
      '<span class="grow small"><b>第 ' + (ex.i + 1) + ' / ' + ex.list.length + ' 题</b><div class="muted" style="font-size:12px">' + h(cur.mod) + ' · ' + typeName(q.type) + ' · 第 ' + cur.issue + ' 期</div></span>' +
      '<span class="exclock' + (ex.left <= 300 ? ' red' : '') + '" id="exclock">' + clockTxt(ex.left) + '</span></div>' +
      '<div class="card"><div class="qstem">' + h(q.stem) + '</div>' + opts + '</div>' +
      '<div class="row" style="gap:10px">' +
      '<button class="btn ghost' + (ex.i === 0 ? ' dis' : '') + '" data-act="ex-prev">‹ 上一题</button>' +
      '<button class="btn grow" data-act="ex-next">' + (ex.i + 1 >= ex.list.length ? '交卷' : '下一题 →') + '</button></div>' +
      '<div class="card small muted">考场模式：不显示对错、不给解析。已答 ' + Object.keys(ex.picked).length + ' / ' + ex.list.length + ' 题，额定 ' + Math.round(ex.total / ex.list.length) + ' 秒/题。剩 5 分钟倒计时变红，到点自动交卷。</div>';
    dropFooter();
  }
  function exPick(key) {
    var ex = S.ex; if (!ex) return;
    var cur = ex.list[ex.i], q = cur.item.q, pick = (ex.picked[ex.i] || []).slice();
    if (q.type === 'multi') {
      var k = pick.indexOf(key);
      if (k >= 0) pick.splice(k, 1); else pick.push(key);
    } else pick = [key];
    ex.picked[ex.i] = pick;
    render();
  }
  function exNav(d) {
    var ex = S.ex; if (!ex) return;
    exBank();
    var i = ex.i + d;
    if (i < 0) return;
    if (i >= ex.list.length) return examSubmit();
    ex.i = i; render();
  }
  function exQuit() {
    if (!S.ex) { S.view = 'exam'; return render(); }
    if (!window.confirm('中途退出算放弃，这次不计入记录。确定退出？')) return;
    if (S.exTimer) { clearInterval(S.exTimer); S.exTimer = null; }
    S.ex = null; S.view = 'exam'; syncHash(); render();
  }
  function examSubmit(auto) {
    var ex = S.ex; if (!ex) return;
    if (!auto && !window.confirm('确定交卷？剩余时间 ' + clockTxt(ex.left) + '。')) return;
    exBank();
    if (S.exTimer) { clearInterval(S.exTimer); S.exTimer = null; }
    var right = 0, rows = [];
    ex.list.forEach(function (x, i) {
      var pick = ex.picked[i] || [], ok = isRight(x.item, pick);
      if (ok) right++;
      var m = ex.mods[x.mod] = ex.mods[x.mod] || { n: 0, sec: 0, ok: 0 };
      m.n++; if (ok) m.ok++;
      rows.push({ i: i + 1, issue: x.issue, idx: x.idx, mod: x.mod, ok: ok, pick: pick.join('') || '—', ans: (x.item.q.answer || []).join('') });
      if (!ok) wMark(x.issue, x.idx, false);
    });
    var used = Math.max(0, ex.total - Math.max(ex.left, 0));
    var rec = { at: Date.now(), d: ymd(), score: right, total: ex.list.length, used: used, limit: ex.total, mode: ex.mode, mods: ex.mods, rows: rows };
    exam.e[String(rec.at)] = rec;
    saveExam();
    S.exResult = rec; S.ex = null; S.view = 'examdone';
    syncHash(); render();
  }
  function renderExamDone() {
    var r = S.exResult || examRecs()[0];
    if (!r) { S.view = 'exam'; return renderExamHome(); }
    var pct = Math.round(r.score / Math.max(r.total, 1) * 100);
    var mods = Object.keys(r.mods || {}).map(function (k) {
      var m = r.mods[k];
      return '<div class="wrow"><b>' + h(k) + '</b><span class="small muted">' + m.ok + '/' + m.n + ' · 用时 ' + Math.round((m.sec || 0) / 60) + ' 分</span></div>';
    }).join('');
    var rows = (r.rows || []).map(function (x) {
      return '<div class="wrow"><b class="' + (x.ok ? 'okc' : 'badc') + '">' + (x.ok ? '✅' : '❌') + ' ' + x.i + '</b>' +
        '<span class="small muted">' + h(x.mod) + ' · 第 ' + x.issue + ' 期 · 你 ' + x.pick + ' ／正确 ' + x.ans + '</span></div>';
    }).join('');
    var recs = examRecs().slice(0, 8).map(function (x) {
      var p = Math.round(x.score / Math.max(x.total, 1) * 100);
      return '<div class="wrow"><b>' + h(x.d) + '</b><span class="small muted">' + x.score + '/' + x.total + '（' + p + '%）· 用时 ' + Math.round(x.used / 60) + ' 分</span></div>';
    }).join('');
    var tip = pct >= 80 ? '这个水平稳住，考场不慌 💪' : (pct >= 60 ? '及格偏上，把错题啃掉就能上一档' : '分不高是好消息：现在暴露，比考场上暴露便宜多了');
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="exam">‹</button>' +
      '<span class="grow small"><b>模考成绩</b><div class="muted" style="font-size:12px">' + h(r.d) + ' · ' + (r.mode === 'full' ? '全真卷' : '快速卷') + ' · 额定 ' + Math.round((r.limit || 0) / 60) + ' 分钟</div></span></div>' +
      '<div class="card center"><div class="bigpct">' + pct + '%</div>' +
      '<div class="small muted">答对 ' + r.score + ' / ' + r.total + ' 题 · 实际用时 ' + Math.round(r.used / 60) + ' 分钟</div>' +
      '<div class="small muted" style="margin-top:4px">' + tip + '</div></div>' +
      (mods ? '<div class="card"><div class="block-title">分模块得分 / 用时</div>' + mods + '</div>' : '') +
      (rows ? '<div class="card"><div class="block-title">逐题结果</div>' + rows + '</div>' : '') +
      (recs ? '<div class="card"><div class="block-title">模考记录（最近 8 次）</div>' + recs + '</div>' : '') +
      '<div class="row" style="gap:10px;margin-bottom:24px"><button class="btn ghost grow" data-act="wrong">🧯 去错题本</button>' +
      '<button class="btn grow" data-act="exam">回到模考</button></div>';
    dropFooter();
  }
  function renderExamHome() {
    var recs = examRecs(), open = isWeekend(), pool = examPool(), best = 0;
    recs.forEach(function (r) { var p = Math.round(r.score / Math.max(r.total, 1) * 100); if (p > best) best = p; });
    var list = recs.slice(0, 10).map(function (r) {
      var p = Math.round(r.score / Math.max(r.total, 1) * 100);
      return '<button class="issue" data-exrec="' + r.at + '"><span class="idx">模<br>' + (r.mode === 'full' ? '全' : '快') + '</span>' +
        '<span class="meta"><h3>' + h(r.d) + ' · ' + (r.mode === 'full' ? '全真卷' : '快速卷') + '</h3>' +
        '<p>用时 ' + Math.round(r.used / 60) + ' 分钟 · ' + r.total + ' 题</p>' +
        '<span class="bar"><i style="width:' + p + '%"></i></span></span>' +
        '<span class="side"><span class="tag ' + (p >= 70 ? 'ok' : (p >= 50 ? '' : 'gray')) + '">' + p + '%</span>' +
        '<div class="small muted" style="margin-top:6px">' + r.score + '/' + r.total + '</div></span></button>';
    }).join('');
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small"><b>⏱️ 限时模考</b><div class="muted" style="font-size:12px">每周末开放（周六 · 周日）· 考场模式，到点自动交卷</div></span></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + (open ? '开放中' : '未开放') + '</b><span>本周末</span></div>' +
      '<div class="stat"><b>' + recs.length + '</b><span>已考次数</span></div>' +
      '<div class="stat"><b>' + (best ? best + '%' : '—') + '</b><span>最好成绩</span></div></div>' +
      (open ? '<div class="card"><div class="kptitle">🔓 今天是周末，模考开放中</div>' +
        '<div class="small muted" style="margin-top:6px">题库现有 ' + pool.length + ' 题，选一种卷子开考（中途退出算放弃）。周六、周日两天都能考，这两天之内考完就行。</div>' +
        '<div class="row" style="gap:10px;margin-top:14px">' +
        '<button class="btn grow" data-act="ex-start" data-mode="quick">快速卷 ' + Math.min(pool.length, 20) + ' 题 / ' + Math.round(Math.min(pool.length, 20) * 2) + ' 分钟</button>' +
        '<button class="btn ghost grow" data-act="ex-start" data-mode="full">全真卷 ' + Math.min(pool.length, 30) + ' 题 / 120 分钟</button></div></div>'
        : '<div class="card center"><div class="kptitle">🔒 今天不是周末</div>' +
        '<div class="small muted" style="margin-top:6px">模考只在<b>周末（周六、周日）</b>开放，下一次：<b>' + nextWeekendTxt() + '</b></div>' +
        '<div class="small muted" style="margin-top:6px">一次模考胜过三次刷题 —— 周末上来考一场，两天内考完就算。</div></div>') +
      '<div class="card small muted">考场规则：不显示对错、不给解析；剩 5 分钟倒计时变红；到点自动交卷。交卷后给总分、分模块用时、逐题对错，做错的自动进错题本。</div>' +
      (list ? '<div class="block-title">模考记录</div>' + list : '<div class="card center muted">还没考过，周末来第一场 🏁</div>') +
      '<div style="height:20px"></div>';
    dropFooter();
  }

  /* ================= 备份：导出 / 导入 ================= */
  function backupExport() {
    var id = ACCT.id || (curProfile() ? curProfile().id : 'anon');
    var o = { app: 'kaogong', v: 1, at: Date.now(), id: id, space: localSpace() };
    try {
      var blob = new Blob([JSON.stringify(o)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'kaogong-backup-' + ymd() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('备份已下载');
    } catch (e) { toast('导出失败：' + e.message); }
  }
  function backupImport(txt) {
    var o = null;
    try { o = JSON.parse(txt); } catch (e) { return toast('这个文件不是备份文件（解析失败）'); }
    var sp = o && o.space;
    if (!sp || !sp.data || !sp.accounts) return toast('备份内容不对，少数据');
    var before = localSpace();
    var merged = mergeSpace(before, sp);
    applySpace(merged); loadAll(); wBackfill(); iBackfill();
    toast('导入完成，已合并');
    render();
    scheduleSync();
  }
  function backupPick() {
    var inp = document.getElementById('bkpfile');
    if (inp) { inp.value = ''; inp.click(); }
  }

  /* ================= 英语听写（听发音拼单词） ================= */
  function dictStart(b) {
    b = (b === undefined || b === null) ? S.batch : b;
    var ws = mergeWords(b);
    if (!ws.length) { toast('这天还没有内容'); return; }
    S.batch = b;
    S.dict = { list: ws, i: 0, right: 0, wrong: [], just: '', typed: '' };
    S.subject = 'vocab'; S.view = 'dict';
    syncHash(); render(); speak(ws[0].w);
  }
  function dictCheck() {
    var d = S.dict; if (!d) return;
    var el = document.getElementById('dinput');
    var typed = el ? el.value : '';
    d.typed = typed;
    if (!String(typed).trim()) { toast('先拼一个再检查'); return; }
    var w = d.list[d.i];
    var ok = String(typed).trim().toLowerCase() === String(w.w).trim().toLowerCase();
    if (ok) {
      d.right++;
      if (!((vstore.w[w.w] || 0) >= 1)) setLvl(w.w, 1);
    } else {
      d.wrong.push(w.w);
      setLvl(w.w, 0);
      sbAdd(w.w, w.cn, w.eg || '', '拼写练习 · 拼错自动收录', true);
    }
    d.just = ok ? 'ok' : 'no';
    d.rec = d.rec || {}; d.rec[d.i] = d.just;
    render();
  }
  function dictNext() {
    var d = S.dict; if (!d) return;
    d.i++; d.just = ''; d.typed = '';
    if (d.i < d.list.length) speak(d.list[d.i].w);
    render();
  }
  function renderDict() {
    var d = S.dict;
    if (!d) { S.view = 'day'; return renderDay(); }
    if (d.i >= d.list.length) return renderDictDone();
    var w = d.list[d.i], fb = '';
    if (d.just === 'ok') fb = '<div class="card okcard"><div class="block-title">✅ 拼对了</div><div class="small muted">' + h(w.w) + ' /' + h(String(w.ph || '').replace(/^\/|\/$/g, '')) + '/ ' + h(w.cn || '') + '</div></div>';
    if (d.just === 'no') fb = '<div class="card badcard"><div class="block-title">❌ 拼错了：' + h(w.w) + '</div><div class="small muted">' + h(w.cn || '') + ' · 已自动加进生词本，明天复习它</div></div>';
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="dict-exit">‹</button>' +
      '<span class="grow small"><b>听写 ' + (d.i + 1) + ' / ' + d.list.length + '</b><div class="muted" style="font-size:12px">听发音拼单词 · 已拼对 ' + d.right + ' 个</div></span>' +
      '<button class="iconbtn" data-act="dict-say" title="再听一遍">🔊</button></div>' +
      '<div class="card center"><div class="small muted" style="margin-bottom:8px">听发音，把单词拼出来（' + h(w.cn || '') + '）</div>' +
      '<input id="dinput" class="dinput" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="在这里拼写…" value="' + h(d.typed || '') + '">' +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      (d.i > 0 ? '<button class="btn ghost" data-act="dict-prev">‹ 上一个</button>' : '') +
      '<button class="btn ghost" data-act="dict-say">🔊 再听</button>' +
      (d.just ? '<button class="btn grow" data-act="dict-next">' + (d.i + 1 >= d.list.length ? '看结果' : '下一个 →') + '</button>'
        : '<button class="btn grow" data-act="dict-check">检查（回车）</button>') +
      '</div></div>' + fb +
      '<div class="card small muted">错了会自动进生词本 → 明天在「复习」里以选择题形式考你。</div>';
    dropFooter();
    var el = document.getElementById('dinput');
    if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }
  }
  function renderDictDone() {
    var d = S.dict, n = d.list.length, pct = Math.round(d.right / Math.max(n, 1) * 100);
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="dict-exit">‹</button>' +
      '<span class="grow small"><b>听写完成</b><div class="muted" style="font-size:12px">' + fmtDate(vDateOf(S.batch)) + ' 这 ' + n + ' 词</div></span></div>' +
      '<div class="card center"><div class="bigpct">' + pct + '%</div><div class="small muted">拼对 ' + d.right + ' / ' + n + ' 个</div>' +
      '<div class="small muted" style="margin-top:4px">' + (pct >= 80 ? '拼写基本过关，听力也顺了 👍' : '拼错的都在生词本里了，明天回来收拾它们') + '</div></div>' +
      (d.wrong.length ? '<div class="card"><div class="block-title">这些拼错了（已进生词本）</div>' + d.wrong.map(function (w) { return '<div class="wrow"><b class="sayw" data-say="' + h(w) + '">' + h(w) + '</b></div>'; }).join('') + '</div>' : '') +
      '<div class="row" style="gap:10px;margin-bottom:24px">' +
      '<button class="btn ghost grow" data-act="dict-again">再听写一遍</button>' +
      '<button class="btn grow" data-act="open-day">回到这天</button></div>';
    dropFooter();
  }

  /* ================= 申论动笔 ================= */
  function drills() { return (window.KG_DRILLS && window.KG_DRILLS.length) ? window.KG_DRILLS : []; }
  function drillOfDay(ds) {
    var n = drills(); if (!n.length) return null;
    var day = Math.floor((new Date(ds + 'T00:00:00').getTime() - new Date('2026-09-27T00:00:00').getTime()) / DAY);
    return n[((day % n.length) + n.length) % n.length];
  }
  function drillRec(ds) { return drill.d[ds] || null; }
  function drillSave(silent) {
    var ds = S.drillDs || ymd();
    var el = document.getElementById('drtext');
    var txt = el ? String(el.value || '') : '';
    var rec = drillRec(ds) || { hits: [] };
    if (!txt.trim()) { drill.d[ds] = { t: '', u: Date.now() }; saveDrill(); render(); if (!silent) toast('已清空这天的动笔'); return; }
    drill.d[ds] = { t: txt, u: Date.now(), hits: rec.hits || [] };
    saveDrill();
    if (!silent) toast('已保存（自动同步）');
    render();
  }
  function drillHit(i) {
    var ds = S.drillDs || ymd(), rec = drillRec(ds) || { t: '', hits: [] };
    rec.hits = rec.hits || [];
    rec.hits[i] = !rec.hits[i];
    rec.u = Date.now();
    drill.d[ds] = rec;
    saveDrill();
    render();
  }
  function renderDrill() {
    var ds = S.drillDs || ymd(), dl = drillOfDay(ds), rec = drillRec(ds), txt = (rec && rec.t) || '';
    var chars = txt.replace(/\s/g, '').length;
    var hitN = ((rec && rec.hits) || []).filter(Boolean).length;
    var total = dl ? (dl.frame || []).length : 0;
    var score = total ? Math.round(hitN / total * 100) : 0;
    if (!dl) { appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="tab-gold">‹</button><span class="grow small muted">申论动笔</span></div><div class="card center muted">题库还没准备好，等下次更新。</div>'; dropFooter(); return; }
    var frame = S.drillOpen ? '<div class="card"><div class="block-title">🧭 参考框架（对照着改）</div>' +
      (dl.frame || []).map(function (f, i) {
        var on = ((rec && rec.hits) || [])[i];
        return '<button class="hitrow' + (on ? ' on' : '') + '" data-hit="' + i + '"><span class="hitbox">' + (on ? '✓' : '') + '</span><div><b>' + h(f.k) + '</b><div class="small muted">' + h(f.d || '') + '</div></div></button>';
      }).join('') +
      '<div class="small muted" style="margin-top:8px">写到了就点一下勾上 → 自动算自评分（' + hitN + '/' + total + '）</div>' +
      (dl.words && dl.words.length ? '<div class="small" style="margin-top:8px">关键词：' + dl.words.map(function (w) { return '<span class="tag gray">' + h(w) + '</span>'; }).join(' ') + '</div>' : '') + '</div>' : '';
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="tab-gold">‹</button>' +
      '<span class="grow small"><b>✍️ 申论动笔</b><div class="muted" style="font-size:12px">' + fmtDate(ds) + ' · 每天一道小题</div></span>' +
      (score ? '<span class="tag ok">自评 ' + score + '%</span>' : '') + '</div>' +
      '<div class="card"><div class="rtags"><span class="tag">' + h(dl.topic || '申论') + '</span>' + (dl.type ? '<span class="tag gray">' + h(dl.type) + '</span>' : '') + (dl.score ? '<span class="tag gray">' + dl.score + ' 分</span>' : '') + '</div>' +
      '<div class="block-title" style="margin-top:8px">📄 材料</div><div class="small" style="line-height:1.75">' + h(dl.mat || '') + '</div>' +
      '<div class="block-title" style="margin-top:12px">✏️ 作答要求</div><div class="small" style="line-height:1.75">' + h(dl.req || '') + '</div></div>' +
      '<div class="card"><div class="block-title">你自己写</div>' +
      '<textarea id="drtext" class="dtext" placeholder="在材料里找点、按「总—分—总」写要点；写不动先列 3 条关键词也行。">' + h(txt) + '</textarea>' +
      '<div class="row between" style="margin-top:8px"><span class="small muted" id="drcnt">' + chars + ' 字</span>' +
      '<span class="small muted">Ctrl/⌘ + Enter 保存</span></div>' +
      '<div class="row" style="gap:10px;margin-top:10px">' +
      '<button class="btn grow" data-act="drill-save">保存</button>' +
      '<button class="btn ghost grow" data-act="drill-key">' + (S.drillOpen ? '收起参考框架' : '看参考框架') + '</button></div>' +
      (txt ? '<button class="btn ghost ghost-danger small" data-act="drill-del" style="margin-top:10px">清空这天</button>' : '') +
      '</div>' + frame +
      '<div class="card small muted">申论提分靠<b>动笔 + 对照</b>，不是靠看。写完先自己勾踩分点，再回去看一眼参考框架里你漏掉的那一条 —— 漏掉的那类点，就是你下次考试的失分点。</div>' +
      '<div style="height:24px"></div>';
    dropFooter();
    var el = document.getElementById('drtext');
    if (el && !txt) el.focus();
  }

  /* ================= 工具 ================= */
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }
  function fmtDate(d) {
    if (!d) return '';
    var p = String(d).split('-'); if (p.length < 3) return d;
    return parseInt(p[1], 10) + '月' + parseInt(p[2], 10) + '日';
  }
  function nDow(d) { if (!d) return ''; return '周' + DOWS[new Date(String(d) + 'T00:00:00').getDay()]; }
  function typeName(t) { return t === 'multi' ? '多选' : '单选'; }
  function daysLeft() {
    var now = new Date(), end = new Date(DEADLINE + 'T23:59:59');
    return Math.max(0, Math.ceil((end - now) / 86400000));
  }
  function pickEnVoice() {
    try {
      var vs = speechSynthesis.getVoices() || [];
      return vs.find(function(v){ return /en[-_]US/i.test(v.lang) && /female|samantha|zira|google/i.test(v.name); })
          || vs.find(function(v){ return /en[-_]US/i.test(v.lang); })
          || vs.find(function(v){ return /^en/i.test(v.lang); })
          || null;
    } catch(e){ return null; }
  }
  function speak(w, onDone) {
    try {
      if (!window.speechSynthesis) { if (onDone) onDone(); return toast('这个浏览器不支持发音'); }
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(w);
      u.lang = 'en-US'; u.rate = 0.9;
      var v = pickEnVoice(); if (v) u.voice = v;
      if (onDone) u.onend = onDone;
      speechSynthesis.speak(u);
    } catch (e) { if (onDone) onDone(); }
  }
  /* 朗读：只读单词，不读例句（例句朗读已去掉） */
  function speakWordAndExample(word, example) {
    if (!word) return;
    speak(word);
  }
  /* 自动朗读：每开始背一个新单词就自动读一遍（可在背单词页用 🔈 开关） */
  function autoSayOn() { try { return localStorage.getItem('kg_autosay') !== '0'; } catch (e) { return true; } }
  function autoSaySet(v) { try { localStorage.setItem('kg_autosay', v ? '1' : '0'); } catch (e) {} }
  function autoSayWord(key, word, example) {
    if (!autoSayOn() || !word) return;
    if (S._saidKey === key) return;
    S._saidKey = key;
    speakWordAndExample(word, example || '');
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ================= 背单词 · 数据 ================= */
  function planTotal() { return PLAN.length; }
  function batchCount() { return Math.max(1, Math.ceil(planTotal() / VBATCH_SIZE)); }
  function batchWords(b) {
    var s = (b - 1) * VBATCH_SIZE;
    return PLAN.slice(s, s + VBATCH_SIZE).map(function (r) { return { n: r.n, w: r.w, ph: r.ph, cn: r.cn }; });
  }
  function batchContent(b) {
    for (var i = 0; i < VBATCH.length; i++) if (VBATCH[i].batch === b) return VBATCH[i];
    return null;
  }
  function mergeWords(b) {
    var list = batchWords(b), c = batchContent(b);
    if (!c) return list;
    var map = {};
    (c.words || []).forEach(function (x) { map[String(x.w).toLowerCase()] = x; });
    return list.map(function (x) {
      var e = map[String(x.w).toLowerCase()];
      if (!e) return x;
      return { n: x.n, w: e.w || x.w, ph: e.ph || x.ph, cn: e.cn || x.cn, eg: e.eg, egCn: e.egCn, rel: e.rel || {}, relCn: e.relCn || {}, forms: e.forms || {} };
    });
  }
  function lvlOf(w) { var v = vstore.w[String(w).toLowerCase()]; return (v === 0 || v === 1 || v === 2) ? v : null; }
  function setLvl(w, lv) { var k = String(w).toLowerCase(); vstore.w[k] = lv; vstore.t = vstore.t || {}; vstore.t[k] = Date.now(); saveVStore(); scheduleSync(); }
  /* 某一天里第一个还没标记过的词（跳过已背过的，从断点续读）；全部背完返回 ws.length（交给 renderLearn 显示完成页） */
  function firstOpenIdx(b) {
    var ws = mergeWords(b);
    for (var i = 0; i < ws.length; i++) if (lvlOf(ws[i].w) === null) return i;
    return ws.length;
  }
  function vocabStats() {
    var known = 0, fuzzy = 0, no = 0;
    Object.keys(vstore.w).forEach(function (k) {
      var v = vstore.w[k];
      if (v === 2) known++; else if (v === 1) fuzzy++; else if (v === 0) no++;
    });
    return { known: known, fuzzy: fuzzy, no: no, done: known + fuzzy + no, total: planTotal() };
  }
  function nextBatch() {
    for (var b = 1; b <= batchCount(); b++) {
      var ws = batchWords(b), ok = 0;
      for (var i = 0; i < ws.length; i++) if (lvlOf(ws[i].w) !== null) ok++;
      if (ok < ws.length) return b;
    }
    return batchCount();
  }
  function dueWords() {
    var out = [];
    PLAN.forEach(function (r) {
      var v = vstore.w[String(r.w).toLowerCase()];
      if (v === 0 || v === 1) out.push(r);
    });
    return out;
  }

  /* ================= 档案门 ================= */
  function renderGate() {
    var isReg = (GATE.mode === 'register');
    var busy = GATE.busy;
    var err = GATE.err ? '<div class="gateerr">' + h(GATE.err) + '</div>' : '';
    var body = '<div class="card">' +
      '<div class="gtabs">' +
      '<button class="gtab' + (!isReg ? ' on' : '') + '" data-act="gate-login">登录</button>' +
      '<button class="gtab' + (isReg ? ' on' : '') + '" data-act="gate-register">注册新 ID</button>' +
      '</div>' +
      '<label class="fld"><span>ID</span><input id="accid" maxlength="16" autocomplete="username" placeholder="如：西瓜" value="' + h(GATE.lastId || '') + '"></label>' +
      '<label class="fld"><span>密码</span><input id="accpwd" type="password" autocomplete="' + (isReg ? 'new-password' : 'current-password') + '" placeholder="' + (isReg ? '至少 4 位' : '') + '"></label>' +
      (isReg ? '<label class="fld"><span>再输一遍</span><input id="accpwd2" type="password" autocomplete="new-password" placeholder="确认密码"></label>' : '') +
      err +
      '<button class="btn lg block" data-act="' + (isReg ? 'register' : 'login') + '">' +
      (busy ? '处理中…' : (isReg ? '注册并开始' : '登录')) + '</button>' +
      '<div class="summary-box small muted" style="margin-top:14px">' +
      (isReg
        ? '📌 <b>ID 是唯一的</b>：注册过的 ID 别人（包括你）都注册不了第二次。<b>一个 ID 对应一份数据</b> —— 手机、平板、电脑都登同一个 ID，看到的就是同一份进度、同一本生词本、同一本日志。'
        : '📌 用你注册时那个 ID + 密码登录，数据会自动和云端对齐。<b>密码丢了就找不回来</b>（没有后台也没有客服），只能换个 ID 重新开始。') +
      '</div>' +
      '<div class="small muted" style="margin-top:10px">⚠️ 说句实话：密码校验是在浏览器里做的，数据放在免费的公开存储上 —— 这是一扇「够用的门」，挡得住顺手的人，挡不住技术高手。别用你其他账号的密码，也别放敏感内容。</div>' +
      '</div>' +
      '<div class="row center" style="justify-content:center;margin:14px 0 24px">' +
      '<button class="btn ghost small" data-act="offline">连不上网？先离线用（数据只存本机）</button></div>';
    appEl.innerHTML = '<div class="gate">' +
      '<div class="hero"><h1>学习工作台 🧠</h1>' +
      '<div class="sub">考公政治常识 ｜ 四级 2000 词 ｜ 每日新闻 ｜ 学习日志</div></div>' + body + '</div>';
    dropFooter();
  }

  function syncCopy() {
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(ACCT.id);
      toast('ID 已复制：' + ACCT.id);
    } catch (e) { toast('你的 ID：' + ACCT.id); }
  }


  /* ================= 首页 ================= */
  /* ---------- 考试倒计时（省考 / 四六级） ---------- */
  var CDEF = [
    { k: 'shengkao', id: '省考', ico: '🏛', date: '2026-12-05', note: '省考笔试：12 月第一个周末（西瓜给的，先按周六；若是周日就改成 12-06）' },
    { k: 'cet', id: '四六级', ico: '📘', date: '2026-12-12', note: 'CET 下半年考试：12 月 12 日（西瓜确认）' }
  ];
  function cdKeyOf(k) { return 'kg_cd_' + k; }
  function cdDateOf(def) {
    try { var v = localStorage.getItem(cdKeyOf(def.k)); if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v; } catch (e) {}
    return def.date;
  }
  function cdDaysTo(ds) {
    var a = new Date(ymd() + 'T00:00:00');
    var b = new Date(ds + 'T00:00:00');
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }
  function cdText(n) {
    if (n > 0) return n + ' 天';
    if (n === 0) return '就是今天';
    return '已过 ' + (-n) + ' 天';
  }
  function cdHtml() {
    var items = CDEF.map(function (d) {
      var ds = cdDateOf(d), n = cdDaysTo(ds);
      var cls = 'cdchip' + (n >= 0 && n <= 30 ? ' soon' : '') + (n < 0 ? ' past' : '');
      return '<button class="' + cls + '" data-cd="' + d.k + '" title="' + d.id + '：' + ds + '（点一下改日期）">' +
        d.ico + ' ' + d.id + ' <b>' + cdText(n) + '</b></button>';
    });
    return '<div class="cdbar">' + items.join('') + '</div>';
  }
  function editCd(k) {
    var def = null;
    CDEF.forEach(function (d) { if (d.k === k) def = d; });
    if (!def) return;
    var cur = cdDateOf(def);
    var v = window.prompt(def.id + ' 考试日期（格式 YYYY-MM-DD）\n' + def.note, cur);
    if (v == null) return;
    v = String(v).replace(/[\/\.]/g, '-').replace(/\s/g, '');
    var m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) { toast('日期格式不对，例：' + cur); return; }
    var nv = m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    try { localStorage.setItem(cdKeyOf(k), nv); } catch (e) {}
    toast(def.id + ' 已改为 ' + nv);
    render();
  }
  function cloudDot() {
    if (!ACCT.id) return '';
    if (ACCT.busy) return '<span class="cdot busy" title="同步中">☁</span>';
    if (ACCT.status && ACCT.status.indexOf('离线') === 0) return '<span class="cdot off" title="离线：改动存在本机">⚠</span>';
    return '<span class="cdot on" title="已同步">☁</span>';
  }
  function tabsHtml(hideTabs) {
    var p = curProfile() || { name: (ACCT.id || '?') };
    var items = topItems(), hubBtns = '', tabBtns = '';
    items.forEach(function (it) {
      if (it.kind === 'grp') {
        var onG = (S.view === 'grp' && S.ggid === it.id) ? ' on' : '';
        tabBtns += '<button class="tab grptab' + onG + '" data-act="grp" data-gid="' + h(it.id) + '">' +
          (it.emoji || '📂') + ' ' + h(it.name) + '</button>';
        return;
      }
      var d = BOARD_DEF[it.id];
      if (!d) return;
      if (it.id === 'calc' && !CALC_ON) return;
      var on = (S.subject === d.sub && S.view === 'home') ? ' on' : '';
      var btn = d.hub
        ? '<button class="hub' + on + '" data-act="' + d.act + '">' + d.t + '</button>'
        : '<button class="tab' + on + '" data-act="' + d.act + '">' + d.t + '</button>';
      if (d.hub) hubBtns += btn; else tabBtns += btn;
    });
    return '<div class="topbar solid">' +
      '<span class="pav sm">' + h((p.name || '?').slice(0, 1)) + '</span>' +
      '<span class="grow small"><b>' + h(p.name) + '</b>' + cloudDot() + '</span>' +
      '<button class="iconbtn" data-act="sync" title="账号与同步">☁</button>' +
      '<button class="iconbtn" data-act="logout" title="退出登录">⇄</button></div>' +
      cdHtml() +
      (hubBtns ? '<div class="hub3">' + hubBtns + '</div>' : '') +
      (hideTabs ? '' : '<div class="tabs">' + tabBtns + '</div>');
  }

  /* 板块被管理台隐藏后：连首页视图也不给进（深链回落考公刷题） */
  function subHidden(sub) {
    for (var k in BOARD_DEF) if (BOARD_DEF[k].sub === sub && boardHidden(k)) return true;
    return false;
  }

  /* ============ 封面页：4 个大板块 + 考公小入口（点进去才加载数据） ============ */
  function renderCover() {
    var items = topItems(), grp = null, others = [];
    items.forEach(function (it) {
      if (it.kind === 'grp') { if (!grp) grp = it; }
      else others.push(it);
    });
    var html = '';
    /* 大板块（考公打头） */
    html += '<div class="coverbig">';
    if (grp) {
      html += '<button class="issue" data-act="coverscroll">' +
        '<span class="meta"><h3>' + (grp.emoji || '📂') + ' ' + h(grp.name) + '</h3></span></button>';
    }
    others.forEach(function (it) {
      var d = BOARD_DEF[it.id];
      if (!d) return;
      if (it.id === 'calc' && !CALC_ON) return;
      html += '<button class="issue" data-act="cover-open" data-bid="' + h(it.id) + '">' +
        '<span class="meta"><h3>' + d.t + '</h3></span></button>';
    });
    html += '</div>';
    /* 考公下面：小入口（只有名字，不带期号/正确率） */
    if (grp && grp.members.length) {
      html += '<div class="coversec">' + (grp.emoji || '📂') + ' ' + h(grp.name) + ' · 小板块</div>';
      html += '<div class="coversub">';
      grp.members.forEach(function (b) {
        var d = BOARD_DEF[b];
        if (!d) return;
        if (b === 'calc' && !CALC_ON) return;
        html += '<button class="issue" data-act="cover-open" data-bid="' + h(b) + '">' +
          '<span class="meta"><h3>' + d.t + '</h3></span></button>';
      });
      html += '</div>';
    }
    /* 站点使用情况：只有总号（西瓜）能看到 */
    if (isOwner()) {
      html += '<button class="statentry" data-act="stat">📊 站点使用情况（只有你能看）</button>';
    }
    if (!ACCT.id) {
      html += '<button class="offlinebar" data-act="go-gate">⚠️ 还没登录账号：数据只在这台设备 · 点这里登录 / 注册</button>';
    }
    return html;
  }

  function renderHome() {
    if (subHidden(S.subject)) S.subject = 'quiz';
    var owner = '';
    if (S.subject !== 'cover') {
      if (isOwner()) {
        owner = '<button class="statentry" data-act="stat">📊 站点使用统计（总号专属）</button>';
      }
      if (!ACCT.id) {
        owner = '<button class="offlinebar" data-act="go-gate">⚠️ 还没登录账号：数据只在这台设备 · 点这里登录 / 注册，开启全设备同步</button>' + owner;
      }
    }
    var body;
    if (S.subject === 'cover') body = renderCover();
    else if (S.subject === 'vocab') body = renderVocabHome();
    else if (S.subject === 'news') body = renderNewsHome();
    else if (S.subject === 'brief') body = renderBriefHome();
    else if (S.subject === 'gold') body = renderGoldHome();
    else if (S.subject === 'diary') body = renderDiary();
    else if (S.subject === 'idiom') body = renderIdiomHome();
    else if (S.subject === 'calc') body = renderCalcHome();
    else if (S.subject === 'xc') body = renderXcHome();
    else if (S.subject === 'lj') body = renderLjHome();
    else if (S.subject === 'bank') body = renderBankHome();
    else if (S.subject === 'daily') body = renderDailyHome();
    else if (S.subject === 'sl') body = renderSlHome();
    else if (S.subject === 'viz') body = renderVizHome();
    else if (S.subject === 'study') body = renderStudyHome();
    else if (S.subject === 'tech') body = renderTechHome();
    else if (S.subject === 'topic') body = renderTopicHome();
    else body = renderQuizHome();
    appEl.innerHTML = tabsHtml(S.subject === 'cover') + owner + body;
    dropFooter();
    if (S.subject === 'viz') vizMount();
    if (S.subject === 'study') studyMount();
    if (S.subject === 'tech') techMount();
    if (S.subject === 'topic') topicMount();
  }

  /* ================= 毕设打卡（62 天技术学习计划） =================
     进度以“天次”为准推进：今天学第几天由自己定，允许补卡、跳天；
     开始日期只用来提示“按计划今天该学第几天”。
     记录存在本机 localStorage（按账号隔离），可导出 / 导入备份。 */

  var STUDY_PHASES = [
    { name: '阶段一 · Ubuntu 与命令行', from: 1, to: 5 },
    { name: '阶段二 · EnergyPlus 本体', from: 6, to: 15 },
    { name: '阶段三 · Python 数据处理', from: 16, to: 20 },
    { name: '阶段四 · SketchUp + OpenStudio', from: 21, to: 27 },
    { name: '阶段五 · Gym 环境封装', from: 28, to: 37 },
    { name: '阶段六 · 强化学习', from: 38, to: 52 },
    { name: '阶段七 · 实验与论文', from: 53, to: 62 }
  ];

  var STUDY_PLAN = [
    { t: '认识终端，知道“我在哪”', how: '打开终端，依次敲 pwd、ls、ls -l；看懂哪一列是权限、哪个是文件名；在桌面新建一个文件夹，再用 ls 找到它。', ok: '能说出自己在哪个目录，能指出刚建的那个文件夹。' },
    { t: '建目录、复制、移动、改名', how: 'mkdir -p study/ep 建两级目录并进入；用 cp 复制文件、mv 改名；把文件移到上一级再移回来。', ok: 'study/ep 建好，改名移动后文件内容没丢。' },
    { t: '删除，以及“手别抖”', how: '分清 rm 和 rm -r；先拿测试文件练手，再删一个空目录；记住终端删掉没有回收站。', ok: '能说清两者差别，删错知道只能重做。' },
    { t: '看文件内容与搜关键字', how: 'cat 看小文件、less 翻大文件（q 退出）；grep 关键字 文件名；管道写法 命令 | grep 关键字。', ok: '能在日志里搜出含 error 的那几行。' },
    { t: '装软件，建 Python 环境', how: 'sudo apt update 后装工具；conda create -n ep python=3.10；只在激活的环境里用 pip。', ok: 'conda env list 里能看到 ep，python -V 有版本号。' },
    { t: '装 EnergyPlus', how: '官网下 Linux 包，解压到 ~/ep；确认有 energyplus 可执行文件，必要时 chmod +x。', ok: './energyplus --version 能打印版本号。' },
    { t: '跑通第一个仿真', how: '去 ExampleFiles 找 5ZoneAirCooled.idf，配自带 epw；用 energyplus -w 天气.epw -d out 模型.idf（参数以官方文档为准）。', ok: 'out 里出现 eplusout.csv 和 err，err 里没有 Severe。' },
    { t: '学会看 err 和 end', how: '打开 err 认识 Warning / Severe / Fatal；再打开 eplusout.end 找 Completed Successfully。', ok: '能指出哪一行是警告、哪一行是致命错误。' },
    { t: 'IDF 到底是什么', how: '用文本编辑器打开：对象 = 类型 + 字段，逗号分隔、分号结尾；分别找出分区、风机、冷机三段。', ok: '能说出哪段是分区、哪段是风机、哪段是冷机。' },
    { t: '改一个参数再跑一次', how: '把设定温度 24 改成 22，或改房间面积，重跑；对比两次的用电列。', ok: '两次结果不一样，能解释为什么。' },
    { t: '气象文件 EPW', how: '打开 epw 看城市、纬度、逐时干球温度；分别用南方和北方城市的天气各跑一次。', ok: '两次全年耗电差异明显，能说清原因。' },
    { t: '加输出变量', how: 'IDF 末尾加 Output:Variable，变量名去 eplusout.rdd 里查；加 Zone Mean Air Temperature，按小时输出。', ok: '新的 csv 里多出室温这一列。' },
    { t: '时间步与输出频率', how: '找到 Timestep 对象；把 Reporting Frequency 从 Hourly 改成 Daily 再跑一次。', ok: '输出行数从 8760 变成 365，能解释为什么。' },
    { t: '算全年电耗', how: '找到 Electricity:Facility 列逐时求和；先确认单位是 J 还是 kWh，再换算。', ok: '算出全年 kWh，换算过程能写下来。' },
    { t: '阶段复盘：把链条画出来', how: '纸上画：输入（IDF + EPW）→ 引擎 → 输出（csv / err）；合上资料自己讲一遍。', ok: '不看资料能讲清整条链。' },
    { t: 'Python 最小语法', how: '只学变量、列表、字典、for、if；写一个脚本打印 1 到 10。', ok: '脚本能跑，打印出 1 到 10。' },
    { t: 'pandas 读 csv', how: 'import pandas as pd；用 read_csv 读文件，head() 看前几行、columns 看列名，再取出某一列。', ok: '能打印出室温列的前 5 行。' },
    { t: '时间索引与按月汇总', how: '把时间列转成 datetime 并设成索引，按月份分组求和。', ok: '输出 12 个月的用电量。' },
    { t: '画三条曲线', how: '用 matplotlib 画室外温度、室内温度、功率；加图例和轴标签，存成 png。', ok: '图片能打开，三条线分得清。' },
    { t: '小项目 analyze.py', how: '输入 eplusout.csv，输出三个数：全年 kWh、超 26℃ 的小时数、峰值功率。', ok: '三个数字与手算一致。' },
    { t: '装 SketchUp 和 OpenStudio 插件', how: '先查官方兼容版本表，再装对应版本；装完看 SketchUp 里有没有 OpenStudio 菜单。', ok: '菜单里出现 OpenStudio 的相关项。' },
    { t: '画一个房间', how: '矩形工具画地面，推拉工具拉起 3 米层高；用卷尺工具量尺寸。', ok: '得到一个闭合、有厚度的房间。' },
    { t: '画两个相邻房间', how: '复制房间贴边排列；注意两面墙不能重叠。', ok: '两个房间共用一个墙面，没有重叠。' },
    { t: '交给 OpenStudio', how: '在插件里把房间转成 space，再建 thermal zone，逐个起名。', ok: '模型树里能看到两个 zone。' },
    { t: '挂空调系统', how: '给 zone 配风机盘管或 VAV，再连到冷源。', ok: '环路图里 zone 和机组连上了。' },
    { t: '导出 IDF 并跑通', how: '从 OpenStudio 导出 IDF，用第 7 天那条命令跑一次。', ok: 'err 里没有 Severe。' },
    { t: '故意犯错，再看报错', how: '故意留墙缝或让 zone 重叠，导出再跑，看报错怎么写。', ok: '能定位到是哪个面出的错。' },
    { t: 'Gym 是什么', how: '只看四样：Env 类、reset()、step(action)、两个 space；画一张智能体—环境来回的图。', ok: '能说清 reset 返回什么、step 返回几个值。' },
    { t: '写一个假环境 FakeAC', how: '状态只有室温，动作只有设定温度；室温按“设定越低电越多、降得越快”编公式。', ok: '随机动作连跑 100 步不报错。' },
    { t: '加奖励', how: 'reward = 负用电 减 10 倍越限温度；系数先写死，每步打印 reward。', ok: '温度超 26 时 reward 明显更负。' },
    { t: '接 EnergyPlus 入口', how: '设 PYTHONPATH 指向安装目录；from pyenergyplus.api import EnergyPlusAPI；建 state。', ok: '能启动一次仿真不报错。' },
    { t: '每步读数据', how: '用回调在每一步读分区温度，打印“时间 + 温度”。', ok: '能连续打印出逐时温度。' },
    { t: '写执行器改设定值', how: 'get_actuator_handle 拿到句柄，再用 set_actuator_value 写值。', ok: '设 22 和 24 各跑一次，电耗不一样。' },
    { t: '拼成 step', how: '动作 → 写执行器 → 推进一个时间步 → 读新状态 → 算 reward。', ok: '连续 10 步不崩，状态确实在变。' },
    { t: '归一化与 episode 长度', how: '把温度、功率缩到 0~1；episode 改成典型一周，不跑全年。', ok: '步数固定，能重复出同样结果。' },
    { t: '用 Sinergym 对照', how: '装 Sinergym，按文档配好 EnergyPlus 版本，跑自带 demo。', ok: 'gym.make 能出环境，能 step。' },
    { t: '阶段复盘：谁先动、谁等谁', how: '画智能体—EnergyPlus 的时序图：一步里谁先动、谁等谁、一步多长。', ok: '能讲清同步关系。' },
    { t: 'MDP 五要素', how: '用你的空调写全：状态、动作、奖励、转移、折扣因子。', ok: '五项都能落到具体变量名上。' },
    { t: '回报与折扣', how: '回报 = 往后每步奖励的加权和；取 γ = 0.9，手算 3 步。', ok: '手算结果与公式一致。' },
    { t: 'Q 值是什么', how: '一句话：某状态做某动作以后大概能拿多少分；用它来挑动作。', ok: '能解释为什么 Q 大更该选。' },
    { t: '策略与探索', how: '策略 = 看到状态选动作；要留一点随机去试新动作。', ok: '能说清为什么不能一开始就只用最好动作。' },
    { t: '神经网络复习', how: '只学 nn.Linear、forward、loss、optimizer；用两层网络拟合一条正弦曲线。', ok: '训练后曲线能贴合。' },
    { t: '判断过拟合', how: '看训练损失与验证损失两条线，一条降一条升就是过拟合。', ok: '能指出哪张图过拟合。' },
    { t: 'SAC 结构', how: '画图：actor 出动作、critic 打分、target 稳定、双 Q 防高估。', ok: '能指着图说出四个部件。' },
    { t: 'PPO 结构', how: '知道它限制每次更新幅度；知道它与 SAC 的差别在于“用不用旧数据”。', ok: '能说清你自己的问题为什么选 SAC。' },
    { t: 'sb3 入门', how: 'pip 装 stable-baselines3；跑 CartPole；学会 save 和 load。', ok: '模型能存能读。' },
    { t: 'Pendulum 一万步', how: '换连续动作任务 Pendulum，跑 1 万步，画出回报曲线。', ok: '曲线整体是上升的。' },
    { t: '调超参', how: '只动学习率、γ、batch 各一次，看曲线怎么变。', ok: '能说出每次改动带来的影响。' },
    { t: '看训练日志', how: '打开 TensorBoard；认识回报、熵、价值损失三条线。', ok: '能判断是发散还是正常。' },
    { t: '接到假环境', how: '用 sb3 训练第 29 天写的 FakeAC。', ok: '5000 步不崩，reward 有上升趋势。' },
    { t: '接到真环境', how: '用第 34 天做的 EnergyPlus 环境跑一个小 episode。', ok: '跑完 1 个 episode 有 reward 记录。' },
    { t: '写清楚为什么选它', how: '写 500 字：动作连续、样本贵、要稳，所以选 SAC。', ok: '逻辑自洽，能被追问三层。' },
    { t: '三条基线', how: '固定 24℃、时间表开关、PID 控温，各跑一遍。', ok: '三条都有能耗和温度结果。' },
    { t: '奖励权重对比', how: '舒适度惩罚系数取三个值，各跑一次。', ok: '能出一张三行的对比表。' },
    { t: '指标口径', how: '三个指标写清定义：总 kWh、温度越限时长、峰值功率。', ok: '每个都有计算式和来源。' },
    { t: '重复实验', how: '换三个随机种子各跑一次。', ok: '三次结果差异在可接受范围。' },
    { t: '出图', how: '训练曲线、能耗对比柱状图、典型日温度曲线。', ok: '三张图能直接进论文。' },
    { t: '消融实验', how: '去掉舒适度惩罚再跑，看温度会飙到多少。', ok: '有冲到 28℃ 的证据。' },
    { t: '论文骨架', how: '背景、方法、实验、结论四章；目录写到三级。', ok: '目录定稿。' },
    { t: '写方法与实验两章', how: '方法写环境怎么搭、状态动作奖励怎么定；实验写基线、指标、结果。', ok: '别人照着能复现。' },
    { t: '图表规范', how: '图表编号连续、单位标全、图注放在图下面。', ok: '全文没有跳号。' },
    { t: '答辩自测', how: '三个问题各讲 1 分钟：为什么用 RL、为什么选 SAC、节能率怎么算。', ok: '不看稿能讲完。' }
  ];

  var STUDY = { cur: 1, start: '', rec: {}, loaded: 0, key: '' };

  function stPad(n) { return (n < 10 ? '0' : '') + n; }
  function stFmt(dt) { return dt.getFullYear() + '-' + stPad(dt.getMonth() + 1) + '-' + stPad(dt.getDate()); }
  function stToday() { var d = new Date(); d.setHours(0, 0, 0, 0); return stFmt(d); }

  /* 第 day 天对应的日期（只作参考显示） */
  function stDayDate(day) {
    var d = new Date((STUDY.start || stToday()) + 'T00:00:00');
    d.setDate(d.getDate() + day - 1);
    return d;
  }
  /* 按开始日期推算：今天“该”学到第几天 */
  function stPlanDay() {
    if (!STUDY.start) return 1;
    var t0 = new Date(STUDY.start + 'T00:00:00').getTime();
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var n = Math.floor((now.getTime() - t0) / 86400000) + 1;
    if (n < 1) n = 1;
    if (n > STUDY_PLAN.length) n = STUDY_PLAN.length;
    return n;
  }
  function stEnsure() {
    var k = lsKey('kg_study_v1');
    if (STUDY.loaded && STUDY.key === k) return;
    STUDY.key = k; STUDY.loaded = 1;
    STUDY.cur = 1; STUDY.start = stToday(); STUDY.rec = {};
    try {
      var raw = localStorage.getItem(k);
      var o = raw ? JSON.parse(raw) : null;
      if (o && o.rec) {
        STUDY.cur = parseInt(o.cur, 10) || 1;
        STUDY.start = o.start || stToday();
        STUDY.rec = o.rec;
      }
    } catch (e) {}
    if (STUDY.cur < 1 || STUDY.cur > STUDY_PLAN.length) STUDY.cur = 1;
  }
  function stSave() {
    try {
      localStorage.setItem(lsKey('kg_study_v1'), JSON.stringify({ cur: STUDY.cur, start: STUDY.start, rec: STUDY.rec }));
    } catch (e) {}
  }
  /* 把还没落盘的输入框内容先存起来（点按钮前调用，避免重渲染丢字） */
  function stPending() {
    var m = document.getElementById('st-min'), n = document.getElementById('st-note');
    var r = STUDY.rec[STUDY.cur] || (STUDY.rec[STUDY.cur] = {});
    if (m) { var v = parseInt(m.value, 10); if (!isNaN(v) && v >= 0) r.min = v; }
    if (n) r.note = n.value;
    stSave();
  }
  /* 统计：已完成天数（按天次）、累计分钟、连续打卡（按打卡日期） */
  function stStat() {
    var done = 0, mins = 0, dates = {}, k;
    for (k in STUDY.rec) {
      var r = STUDY.rec[k];
      if (!r || !r.ok) continue;
      done++;
      mins += parseInt(r.min, 10) || 0;
      if (r.at) dates[r.at] = 1;
    }
    var streak = 0, d = new Date(); d.setHours(0, 0, 0, 0);
    if (!dates[stFmt(d)]) d.setDate(d.getDate() - 1);
    while (dates[stFmt(d)]) { streak++; d.setDate(d.getDate() - 1); }
    return { done: done, mins: mins, streak: streak };
  }

  function renderStudyHome() {
    stEnsure();
    var total = STUDY_PLAN.length;
    var stat = stStat();
    var cur = STUDY.cur;
    var it = STUDY_PLAN[cur - 1];
    var rec = STUDY.rec[cur] || {};
    var pct = Math.round(stat.done / total * 100);
    var plan = stPlanDay(), gap = plan - cur;
    var hint;
    if (gap > 0) hint = '按开始日期算，今天该学第 ' + plan + ' 天；你现在停在第 ' + cur + ' 天，落后 ' + gap + ' 天（可以补卡，也可以直接跳到当天）。';
    else if (gap < 0) hint = '按开始日期算，今天该学第 ' + plan + ' 天；你已经学到第 ' + cur + ' 天，超前 ' + (-gap) + ' 天。';
    else hint = '按开始日期算，今天正好该学第 ' + plan + ' 天。';

    var phName = '';
    for (var i = 0; i < STUDY_PHASES.length; i++) {
      if (cur >= STUDY_PHASES[i].from && cur <= STUDY_PHASES[i].to) phName = STUDY_PHASES[i].name;
    }

    var html = '<div class="hero"><h1>毕设打卡</h1><div class="sub">EnergyPlus 仿真环境 + 强化学习部署 · 62 天</div></div>';

    html += '<div class="card st-stat">' +
      '<div class="st-nums">' +
      '<div><b>' + stat.done + '</b><span>已完成 / ' + total + '</span></div>' +
      '<div><b>' + stat.streak + '</b><span>连续打卡天</span></div>' +
      '<div><b>' + (stat.mins / 60).toFixed(1) + '</b><span>累计小时</span></div>' +
      '</div>' +
      '<div class="st-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="st-hint">' + h(hint) + '</div></div>';

    html += '<div class="card st-today">' +
      '<div class="st-top"><span class="st-day">第 ' + cur + ' 天</span>' +
      '<span class="st-phase">' + h(phName) + '</span>' +
      '<span class="st-phase">预计 ' + h(stFmt(stDayDate(cur))) + '</span></div>' +
      '<h3>' + h(it.t) + '</h3>' +
      '<div class="st-blk"><em>怎么学</em><p>' + h(it.how) + '</p></div>' +
      '<div class="st-blk ok"><em>做到什么算过关</em><p>' + h(it.ok) + '</p></div>' +
      '<label class="st-field"><span>实际用时（分钟）</span>' +
      '<input id="st-min" type="number" min="0" max="1440" step="5" value="' + (rec.min ? rec.min : '') + '" placeholder="例如 90"></label>' +
      '<label class="st-field"><span>卡在哪了 / 今天的备注</span>' +
      '<textarea id="st-note" placeholder="例：EnergyPlus 报 Severe，卡在天气文件路径">' + h(rec.note || '') + '</textarea></label>' +
      '<div class="st-acts">' +
      (rec.ok
        ? '<button class="st-btn main undo" data-act="st-undo">已打卡 · 点此撤销</button>'
        : '<button class="st-btn main" data-act="st-done">今天完成（打勾）</button>') +
      '<button class="st-btn" data-act="st-prev">‹ 上一天</button>' +
      '<button class="st-btn" data-act="st-next">下一天 ›</button>' +
      '</div></div>';

    html += '<div class="card st-set"><span>开始日期</span>' +
      '<input type="date" id="st-start" value="' + h(STUDY.start) + '">' +
      '<span class="st-mini"><button data-act="st-export">导出备份</button>' +
      '<button data-act="st-importopen">导入</button></span></div>';

    html += '<details class="card st-io" id="st-io"><summary>备份：导出 / 导入打卡记录</summary>' +
      '<div class="st-field"><span>下面这段就是你的全部记录，复制走存好；换设备就粘回这里点导入</span>' +
      '<textarea id="st-io-text" placeholder="把以前导出的内容粘到这里"></textarea></div>' +
      '<div class="st-acts"><button class="st-btn" data-act="st-copy">复制这段</button>' +
      '<button class="st-btn main" data-act="st-doimport">导入这段</button></div></details>';

    html += '<div class="card"><div class="st-lhead">全部 ' + total + ' 天 · 点任意一天跳过去</div>';
    for (var p = 0; p < STUDY_PHASES.length; p++) {
      var ph = STUDY_PHASES[p], rows = '', dd = 0;
      for (var d = ph.from; d <= ph.to; d++) {
        var r = STUDY.rec[d] || {};
        if (r.ok) dd++;
        rows += '<button class="st-item' + (d === cur ? ' on' : '') + '" data-act="st-jump" data-d="' + d + '">' +
          '<span class="dn">' + d + '</span>' +
          '<span class="dt">' + h(STUDY_PLAN[d - 1].t) + '</span>' +
          '<span class="ds">' + (r.ok ? '✓' : '') + '</span></button>';
      }
      var open = (cur >= ph.from && cur <= ph.to) ? ' open' : '';
      html += '<details class="st-phasebox"' + open + '>' +
        '<summary><b>' + h(ph.name) + '</b><span class="st-pn">' + dd + '/' + (ph.to - ph.from + 1) + '</span></summary>' +
        rows + '</details>';
    }
    html += '</div>';
    return html;
  }

  /* 页面重建后挂载：备注与用时即时存，开始日期改了要重算提示 */
  function studyMount() {
    if (S.subject !== 'study') return;
    var m = document.getElementById('st-min');
    if (m) m.addEventListener('change', function () {
      var v = parseInt(this.value, 10); if (isNaN(v) || v < 0) v = 0;
      var r = STUDY.rec[STUDY.cur] || (STUDY.rec[STUDY.cur] = {});
      r.min = v; stSave();
    });
    var n = document.getElementById('st-note'), timer = null;
    if (n) n.addEventListener('input', function () {
      var self = this, day = STUDY.cur;   /* 记住当时的第几天：延迟保存期间可能已经跳到下一天 */
      clearTimeout(timer);
      timer = setTimeout(function () {
        var r = STUDY.rec[day] || (STUDY.rec[day] = {});
        r.note = self.value; stSave();
      }, 400);
    });
    var s = document.getElementById('st-start');
    if (s) s.addEventListener('change', function () {
      if (!this.value) return;
      STUDY.start = this.value; stSave(); render();
    });
  }

  /* ================= 技术学习打卡（62 天：Ubuntu → EnergyPlus → 深度学习） =================
     和「毕设打卡」同一套玩法：进度按天次推进，可补卡、可跳天、可随时连学好几天。
     每天只写“学什么 / 怎么学 / 做到什么算过关”，详细资料找助手要，网页不塞长文。
     记录存本机 localStorage（按账号隔离），可导出 / 导入备份。 */

  var TECH_PHASES = [
    { name: '阶段一 · Ubuntu 工程底座', from: 1, to: 12 },
    { name: '阶段二 · Shell 与开发工具链', from: 13, to: 20 },
    { name: '阶段三 · EnergyPlus 深度实操', from: 21, to: 37 },
    { name: '阶段四 · 深度学习基础', from: 38, to: 58 },
    { name: '阶段五 · ROS2 Humble（可选，不强制）', from: 59, to: 64, opt: 1 }
  ];

  var TECH_PLAN = [
    /* ---- 阶段一：Ubuntu ---- */
    { t: '终端与路径：先搞清楚“我在哪”', how: 'cd ~ 回家目录；pwd 看当前路径；ls -l 看详情。分别用绝对路径和相对路径进同一个目录。看 ls -l 九位权限，指出哪一位是所有者权限。', ok: '能靠 ls -l 说出一个文件谁能读、谁能写，能解释 ~ 和 .. 是什么。' },
    { t: '文件与目录：建、复制、移动、删', how: 'mkdir -p a/b/c 建三级；touch 建文件；cp 复制、mv 改名并移动；用 * 通配符一次复制多个；最后 rm -r 删掉测试目录。', ok: '能用一条带通配符的命令批量改名，删除前知道自己在删哪个目录。' },
    { t: '写文件与读文件', how: 'echo "文本" > f.txt 覆盖写入、>> 追加写入；nano 编辑保存（Ctrl+O 存、Ctrl+X 退）；cat 看全文、less 翻页（q 退）。', ok: '能说清 > 和 >> 的区别，能用一个命令把一段日志追加到文件末尾。' },
    { t: 'grep：从一堆输出里捞有用的', how: 'grep 关键字 文件；加 -n 显示行号、-i 忽略大小写、-r 递归搜目录；再练 命令 | grep 关键字 的管道写法。', ok: '能在日志里搜出所有含 error 的行并带行号。' },
    { t: '统计与切片：head/tail/wc/cut/sort/uniq', how: 'head -n 5 看前五行、tail -n 5 看后五行、tail -f 跟日志；wc -l 数行数；cut -d 分隔符 -f 字段 取某列；sort | uniq -c 做次数统计。', ok: '能统计一个日志里某类报错出现了多少次。' },
    { t: '权限：rwx 与 chmod', how: 'ls -l 认九位权限；chmod 755 文件、chmod u+x 脚本；chown 改属主；umask 是什么。给一个脚本加可执行权限再运行。', ok: '能给脚本加执行权限并解释 755 每一位什么意思。' },
    { t: 'find：按条件找文件', how: 'find . -name "*.csv"；-type f / -d 区分文件目录；-mtime -1 找一天内改过的；find . -name "*.log" -exec ls -lh {} \\; 批量处理。', ok: '能在整个工作目录里找出所有 csv，并按修改时间排出来。' },
    { t: '打包与压缩：备份一次', how: 'tar -czf 备份.tar.gz 目录 打包；tar -xzf 解压；tar -tzf 先看内容；zip / unzip 对照。把上一次练习的目录打包，再解压到新位置。', ok: '能打包解压不出错，知道 -c -x -z -f 各管什么。' },
    { t: '进程：看谁在跑，谁卡住了', how: 'ps aux 看全部进程，认 USER/PID/%CPU/COMMAND；top 实时看（P 按 CPU 排、M 按内存排、q 退）；pgrep 名字 直接拿 PID。', ok: '能查到某个程序占了多少 CPU、PID 是多少。' },
    { t: '杀进程与后台任务', how: 'kill PID 温和终止、kill -9 强杀；命令后面加 & 丢后台；jobs / fg %1 / bg %1；Ctrl+Z 暂停、Ctrl+C 终止；nohup 命令 > 日志 2>&1 & 关终端也不停。', ok: '能起一个后台任务、找到它、杀掉它，并说明 Ctrl+Z 和 Ctrl+C 的区别。' },
    { t: '环境变量与 shell 配置', how: 'echo $PATH 看搜索路径；export 临时设变量；把 alias ll="ls -l" 写进 ~/.bashrc 再 source 生效。装一个命令后它能被直接敲出来，靠的就是 PATH。', ok: '能自己加一个 alias 并让它立刻生效，能解释为什么有的命令要写全路径。' },
    { t: '阶段复盘：写一个一键脚本', how: '写 backup.sh：建目录、打包、按日期命名、打印结果；chmod +x 后运行。再用 bash -x 看它每一步执行了什么。', ok: '脚本跑一次就能出备份文件，文件名带日期。' },

    /* ---- 阶段二：Shell 与工具链 ---- */
    { t: 'apt 包管理：装、卸、查', how: 'sudo apt update、apt search 关键字、sudo apt install 包名、sudo apt remove 包名；装 build-essential 和 git，确认能敲出版本号。', ok: '能装一个软件并说明 update 和 upgrade 的区别。' },
    { t: '网络排查：连得上吗、端口占没占', how: 'ip a 看网卡 IP；ping -c 4 目标；curl -I 网址 看响应头；wget 下载文件；ss -tulnp 看谁占了端口。', ok: '能查出某个端口被哪个程序占用。' },
    { t: '磁盘与软链接', how: 'df -h 看各分区剩余；du -sh 目录 看目录多大；find . -size +100M 找大文件；ln -s 目标 链接名 做软链接，对比和硬链接的区别。', ok: '能找出占空间最大的目录，能建一个软链接并说明它和复制的区别。' },
    { t: 'Shell 脚本入门', how: '首行 #!/bin/bash；变量赋值不加空格；$变量 取值；echo 输出；$1 $2 收参数；$? 看上一条命令成功没。写一个脚本接收两个参数并打印。', ok: '脚本能接收参数跑通，能用 $? 判断上一条命令成不成。' },
    { t: '判断与分支：if / test / case', how: '[ -f 文件 ] 存在且是文件、[ -d 目录 ]、[ -z 字符串 ] 为空；if...then...else...fi；case 做多分支。脚本里先判断文件在不在，不在就提示退出。', ok: '脚本能判断文件不存在时给出提示，而不是继续乱跑。' },
    { t: '循环：批量干活', how: 'for f in *.csv; do echo $f; done；while read 行 逐行处理；配合 find 遍历。写脚本批量统计当前目录下每个 csv 的行数。', ok: '一条命令跑完目录里所有文件，各自输出统计结果。' },
    { t: '函数与日志输出', how: 'function 名(){ ... } 定义函数；写 log(){ echo "[$(date +%H:%M:%S)] $*"; } 统一打日志；return 返回状态码。', ok: '脚本里所有输出都带时间戳，能看出每步跑了多久。' },
    { t: '阶段复盘：批量跑任务的启动脚本', how: '写 run_all.sh：接收参数（如工况名）、for 循环跑多组、每组结果单独存目录、日志写进文件、失败就跳过并记录。', ok: '给不同参数跑一遍能自动分目录存结果，日志能看出哪组失败了。' },

    /* ---- 阶段三：EnergyPlus ---- */
    { t: '装 EnergyPlus 并验证', how: '下 Linux 版压缩包，解压到 ~/ep；把可执行文件加入 PATH 或写全路径；./energyplus --version 看版本。', ok: '能打印出版本号，说明装好了。' },
    { t: '跑通第一个仿真', how: '在 ExampleFiles 里找 5ZoneAirCooled.idf，配 Weather 里的 epw；energyplus -w 天气.epw -d out 模型.idf。', ok: 'out 目录里出现 eplusout.csv 和 eplusout.err，err 里没有 Severe。' },
    { t: '看懂输出目录', how: 'eplusout.err 看 Warning/Severe/Fatal；eplusout.end 最后一行看 Completed Successfully；eplusout.csv 是结果表；.rdd 是可用输出变量清单。', ok: '能指出哪行是警告、哪行是致命错误、结果成功与否看哪个文件。' },
    { t: 'IDF 到底是什么', how: '用编辑器打开：一个对象 = 类型 + 若干字段，逗号分隔、分号结尾；分别找出 Zone、风机、冷机这三段。', ok: '能指出哪段是分区、哪段是风机、哪段是冷机，并说出字段用逗号分隔。' },
    { t: '改一个参数再跑一次', how: '把某 Zone 的设定温度 24 改成 22，或改面积；重跑，对比两次的用电列。', ok: '两次结果不一样，能说清是哪个参数导致的。' },
    { t: '气象文件 EPW', how: '打开 epw 看城市、纬度、逐时干球温度；用南方城市和北方城市的天气各跑一次同样的模型。', ok: '两次全年耗电差异明显，能解释为什么。' },
    { t: '加输出变量', how: '在 eplusout.rdd 里查变量名；在 IDF 末尾加 Output:Variable 对象，如 Zone Mean Air Temperature；按 Hourly 输出。', ok: '新的 csv 里多出室温这一列，能对上时间。' },
    { t: '时间步与输出频率', how: '找 Timestep 对象；把 Reporting Frequency 从 Hourly 改成 Daily 再跑；对比行数。', ok: '输出行数从 8760 变成 365，能说清为什么。' },
    { t: '结果文件结构：csv 里都是什么', how: '读 eplusout.csv 的表头：Date/Time 加各变量列；确认单位是 J 还是 W；找出 Electricity:Facility 那一列。', ok: '能指出哪一列是总电耗、单位是什么。' },
    { t: '算全年电耗与峰值', how: '把逐时电耗求和；确认 J→kWh 的换算（1 kWh = 3.6e6 J）；再找出峰值功率出现在哪一小时。', ok: '能算出全年 kWh 和峰值功率，换算过程写得出来。' },
    { t: 'Python 读仿真结果', how: 'import pandas as pd；read_csv 读文件；看 columns、head；取出室温列和电耗列；按月 groupby 求和。', ok: '能打印出 12 个月的用电量。' },
    { t: '画图：三条曲线', how: 'matplotlib 画室外温度、室内温度、功率；加图例、轴标签、单位；savefig 存 png。中文乱码就设字体。', ok: '出一张能直接放进报告的图，三条线分得清。' },
    { t: '工程化：analyze.py 出三个数', how: '写脚本输入 eplusout.csv，输出全年 kWh、超 26℃ 的小时数、峰值功率，并自动存图存结果。', ok: '三个数字与手算一致，脚本可重复跑。' },
    { t: 'pyenergyplus：让 Python 接管仿真', how: '设好 PYTHONPATH 指向安装目录；from pyenergyplus.api import EnergyPlusAPI；建 state；启动一次仿真不崩。', ok: 'Python 能启动一次 EnergyPlus 仿真并正常结束。' },
    { t: '回调读数：一步步拿到状态', how: '用 API 注册回调，在每一步读分区温度，打印“时间 + 温度”；认识 callback 和 state 的关系。', ok: '能连续打印出逐时温度，说明拿到了仿真内部状态。' },
    { t: '执行器改设定值：能控了', how: 'get_actuator_handle 拿到句柄，set_actuator_value 写值；设 22 和 24 各跑一次对比电耗。', ok: '两个设定值跑出的电耗不同，说明外部能改仿真参数。' },
    { t: '阶段复盘：一条命令跑完整链路', how: '写 run_ep.sh / run_ep.py：改参数 → 跑仿真 → 解析结果 → 出图 → 存到带日期的目录。', ok: '一条命令能从模型跑到图和数字，中间不用手动。' },

    /* ---- 阶段四：深度学习 ---- */
    { t: 'Python 复习：只复习用得上的', how: '变量、list、dict、for、if、函数、class 最小写法；写一个脚本读文件、处理、打印结果。', ok: '能独立写一个小脚本处理文本数据不报错。' },
    { t: 'numpy：数组是地基', how: 'np.array 建数组；shape/dtype 看形状类型；切片 arr[:, 0]；广播 arr * 2；np.mean/std/max 做统计。', ok: '能把一组实验数据变成数组并算出均值标准差。' },
    { t: 'pandas：表格数据主力', how: 'read_csv / to_csv；df.head()、df.columns、df["列名"]；df[df["温度"]>26] 条件筛选；groupby 汇总；dropna 处理缺失。', ok: '能把仿真 csv 筛出超温时刻并按小时统计。' },
    { t: 'matplotlib：把结果画清楚', how: 'plot 折线、bar 柱状、scatter 散点；title/xlabel/ylabel/legend；subplots 多图；中文字体设置。', ok: '能出一张带图例和单位的多子图，中文不乱码。' },
    { t: 'PyTorch 装好，张量先熟', how: 'pip 装 torch；print(torch.__version__)、torch.cuda.is_available()；张量创建、形状、reshape、和在 CPU/GPU 间移动。', ok: '能打印出版本和 GPU 是否可用，能建一个 3×4 的张量并改形状。' },
    { t: '自动求导：神经网络的核心', how: 'requires_grad=True 建张量；算 y=x**2；y.backward()；看 x.grad；理解计算图和梯度。', ok: '能手算并验证梯度，能解释 backward 之后为什么要 zero_grad。' },
    { t: '线性回归：最小模型', how: 'nn.Linear(1,1)；MSE 损失；SGD 优化器；循环 前进→算损失→清梯度→反向→更新。拟合一条直线。', ok: '损失能明显下降，预测线贴合数据。' },
    { t: '训练循环与数据划分', how: '把数据分 train/val；写 epoch 循环 + batch 循环；每轮记录训练损失和验证损失；画两条曲线。', ok: '能画出两条损失曲线，能说明为什么验证集不能参与训练。' },
    { t: '过拟合与正则', how: '故意把模型做大看它过拟合；再用 dropout、weight_decay、early stopping 处理；对比两次曲线。', ok: '能指出过拟合的曲线特征，能说出三种缓解手段各干什么。' },
    { t: '分类任务：DataLoader 与精度', how: 'Dataset 最小写法；DataLoader 分批；CrossEntropyLoss；算准确率；跑一个手写数字或自建小数据集。', ok: '能训练到准确率明显高于随机猜测。' },
    { t: '保存、加载、推理', how: 'torch.save(model.state_dict())；load_state_dict 恢复；model.eval() + torch.no_grad() 做推理。', ok: '存一次、另开进程读回来，预测结果一致。' },
    { t: '把仿真数据做成时序样本', how: '用滑动窗口把连续数据切成（过去 N 步 → 下一步）的样本；归一化到 0~1；划分训练测试。', ok: '能造出形状正确的 X 和 y，能说清窗口长度的影响。' },
    { t: 'LSTM 预测室温', how: 'nn.LSTM 输入形状 (batch, 序列长度, 特征数)；接一层 Linear 输出预测；训练几个 epoch。', ok: '能训练出预测曲线，形状对、不报错。' },
    { t: '评估指标：别只看损失', how: 'MAE、MSE、RMSE、R² 各算一遍；画“预测 vs 实际”对比图；解释每个指标含义。', ok: '四个指标都能算出来并解释差别。' },
    { t: '调参：改一个看一个', how: '只改学习率、batch、隐藏层大小各一次，记录每次结果；做一张对照表。', ok: '能说出每个超参变大变小对结果的影响。' },
    { t: '强化学习概念：状态、动作、奖励', how: '用空调举例写清五要素；理解策略、回报、折扣因子；画一张“智能体 ↔ 环境”来回的图。', ok: '能用自己的话讲清 reset/step 返回什么，奖励怎么设计。' },
    { t: 'DQN：先跑通一个经典例子', how: '用 CartPole 跑 DQN（自己写或 sb3）；看回报曲线；理解经验回放和目标网络解决什么问题。', ok: '回报曲线整体上升，能说出经验回放的作用。' },
    { t: 'PPO / SAC：连续控制更常用', how: '用 stable-baselines3 跑 Pendulum；对比 PPO 和 SAC 的曲线；理解 on-policy 与 off-policy 的区别。', ok: '能说清两者差别，能指出自己场景该选哪个及理由。' },
    { t: '把 EnergyPlus 包成强化学习环境', how: '写 reset() 启动/复位仿真、step(action) 下发设定值并推进一步、返回 obs/reward/done；动作和观测都要归一化。', ok: '随机动作连续跑 100 步不崩，状态确实在变。' },
    { t: '训练调参：让它真的学起来', how: '学习率、折扣因子、batch 三组对照；观察奖励曲线；处理不收敛、震荡。', ok: '能出一张对照曲线图，说明哪组最好、为什么。' },
    { t: '阶段复盘：仿真→数据→模型全链路', how: '串一遍：EnergyPlus 出数据 → pandas 清洗 → LSTM 预测 → 出图评估；把每一步写成脚本，一条命令能跑完。', ok: '从原始仿真结果到评估图，全流程一条命令跑通。' },

    /* ---- 阶段五：ROS2（可选） ---- */
    { t: 'ROS2 Humble 安装与环境', how: '按官方文档装（Ubuntu 22.04 对应 Humble）；source /opt/ros/humble/setup.bash；ros2 --help 验证；把 source 写进 ~/.bashrc。', ok: '新开终端能直接敲 ros2 命令不报找不到。' },
    { t: '工作空间与 colcon 编译', how: '建 ws/src；colcon build；source install/setup.bash；理解 build/install/log 三个目录各放什么。', ok: '能编译一个空包，能说清 install 目录为什么要 source。' },
    { t: '节点、话题、消息', how: 'ros2 run 跑示例节点；ros2 node list；ros2 topic list / echo / hz；理解发布订阅模型。', ok: '能一边跑 talker 一边用 topic echo 看到消息。' },
    { t: '写一个 Python 发布者和订阅者', how: 'rclpy 最小节点；create_publisher + timer 定时发；create_subscription 收并打印；两个终端对着跑。', ok: '自己写的两个节点能互通，收端能打印发送内容。' },
    { t: 'launch 文件与参数', how: '写 launch.py 一次起两个节点；用 parameters 传参；ros2 launch 跑起来；ros2 param list/get/set。', ok: '一条 launch 命令能把两个节点一起起来并改参数生效。' },
    { t: '阶段复盘：整条链路自己搭一遍', how: '清空重来：建工作空间 → 写包 → 编译 → 写两个节点 → launch 一起起 → 用命令行验证通信；遇到报错自己查。', ok: '不看教程能独立跑通一遍，报错能定位到原因。' }
  ];

  var TECH = { cur: 1, start: '', rec: {}, loaded: 0, key: '' };

  function tgDayDate(day) {
    var d = new Date((TECH.start || stToday()) + 'T00:00:00');
    d.setDate(d.getDate() + day - 1);
    return d;
  }
  function tgPlanDay() {
    if (!TECH.start) return 1;
    var t0 = new Date(TECH.start + 'T00:00:00').getTime();
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var n = Math.floor((now.getTime() - t0) / 86400000) + 1;
    if (n < 1) n = 1;
    if (n > TECH_PLAN.length) n = TECH_PLAN.length;
    return n;
  }
  function tgEnsure() {
    var k = lsKey('kg_tech_v1');
    if (TECH.loaded && TECH.key === k) return;
    TECH.key = k; TECH.loaded = 1;
    TECH.cur = 1; TECH.start = stToday(); TECH.rec = {};
    try {
      var raw = localStorage.getItem(k);
      var o = raw ? JSON.parse(raw) : null;
      if (o && o.rec) {
        TECH.cur = parseInt(o.cur, 10) || 1;
        TECH.start = o.start || stToday();
        TECH.rec = o.rec;
      }
    } catch (e) {}
    if (TECH.cur < 1 || TECH.cur > TECH_PLAN.length) TECH.cur = 1;
  }
  function tgSave() {
    try {
      localStorage.setItem(lsKey('kg_tech_v1'), JSON.stringify({ cur: TECH.cur, start: TECH.start, rec: TECH.rec }));
    } catch (e) {}
  }
  function tgPending() {
    var m = document.getElementById('tg-min'), n = document.getElementById('tg-note');
    var r = TECH.rec[TECH.cur] || (TECH.rec[TECH.cur] = {});
    if (m) { var v = parseInt(m.value, 10); if (!isNaN(v) && v >= 0) r.min = v; }
    if (n) r.note = n.value;
    tgSave();
  }
  function tgStat() {
    var done = 0, mins = 0, dates = {}, k;
    for (k in TECH.rec) {
      var r = TECH.rec[k];
      if (!r || !r.ok) continue;
      done++;
      mins += parseInt(r.min, 10) || 0;
      if (r.at) dates[r.at] = 1;
    }
    var streak = 0, d = new Date(); d.setHours(0, 0, 0, 0);
    if (!dates[stFmt(d)]) d.setDate(d.getDate() - 1);
    while (dates[stFmt(d)]) { streak++; d.setDate(d.getDate() - 1); }
    return { done: done, mins: mins, streak: streak };
  }

  function renderTechHome() {
    tgEnsure();
    var total = TECH_PLAN.length;
    var stat = tgStat();
    var cur = TECH.cur;
    var it = TECH_PLAN[cur - 1];
    var rec = TECH.rec[cur] || {};
    var pct = Math.round(stat.done / total * 100);
    var plan = tgPlanDay(), gap = plan - cur;
    var hint;
    if (gap > 0) hint = '按开始日期算，今天该学第 ' + plan + ' 天；你现在停在第 ' + cur + ' 天，落后 ' + gap + ' 天（可以补卡，也可以直接跳到当天）。';
    else if (gap < 0) hint = '按开始日期算，今天该学第 ' + plan + ' 天；你已经学到第 ' + cur + ' 天，超前 ' + (-gap) + ' 天。';
    else hint = '按开始日期算，今天正好该学第 ' + plan + ' 天。';

    var phName = '';
    for (var i = 0; i < TECH_PHASES.length; i++) {
      if (cur >= TECH_PHASES[i].from && cur <= TECH_PHASES[i].to) phName = TECH_PHASES[i].name;
    }

    var html = '<div class="hero"><h1>技术学习打卡</h1><div class="sub">Ubuntu 打底 · EnergyPlus 深耕 · 深度学习落地 · 64 天</div></div>';

    html += '<div class="card st-stat">' +
      '<div class="st-nums">' +
      '<div><b>' + stat.done + '</b><span>已完成 / ' + total + '</span></div>' +
      '<div><b>' + stat.streak + '</b><span>连续打卡天</span></div>' +
      '<div><b>' + (stat.mins / 60).toFixed(1) + '</b><span>累计小时</span></div>' +
      '</div>' +
      '<div class="st-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="st-hint">' + h(hint) + '</div></div>';

    html += '<div class="card st-today">' +
      '<div class="st-top"><span class="st-day">第 ' + cur + ' 天</span>' +
      '<span class="st-phase">' + h(phName) + '</span>' +
      '<span class="st-phase">预计 ' + h(stFmt(tgDayDate(cur))) + '</span></div>' +
      '<h3>' + h(it.t) + '</h3>' +
      '<div class="st-blk"><em>怎么学</em><p>' + h(it.how) + '</p></div>' +
      '<div class="st-blk ok"><em>做到什么算过关</em><p>' + h(it.ok) + '</p></div>' +
      '<label class="st-field"><span>实际用时（分钟）</span>' +
      '<input id="tg-min" type="number" min="0" max="1440" step="5" value="' + (rec.min ? rec.min : '') + '" placeholder="例如 240"></label>' +
      '<label class="st-field"><span>卡在哪了 / 今天的备注</span>' +
      '<textarea id="tg-note" placeholder="例：pyenergyplus 报 import 找不到模块">' + h(rec.note || '') + '</textarea></label>' +
      '<div class="st-acts">' +
      (rec.ok
        ? '<button class="st-btn main undo" data-act="tg-undo">已打卡 · 点此撤销</button>'
        : '<button class="st-btn main" data-act="tg-done">今天完成（打勾）</button>') +
      '<button class="st-btn" data-act="tg-prev">‹ 上一天</button>' +
      '<button class="st-btn" data-act="tg-next">下一天 ›</button>' +
      '</div></div>';

    html += '<div class="card st-set"><span>开始日期</span>' +
      '<input type="date" id="tg-start" value="' + h(TECH.start) + '">' +
      '<span class="st-mini"><button data-act="tg-export">导出备份</button>' +
      '<button data-act="tg-importopen">导入</button></span></div>';

    html += '<details class="card st-io" id="tg-io"><summary>备份：导出 / 导入打卡记录</summary>' +
      '<div class="st-field"><span>下面这段就是你的全部记录，复制走存好；换设备就粘回这里点导入</span>' +
      '<textarea id="tg-io-text" placeholder="把以前导出的内容粘到这里"></textarea></div>' +
      '<div class="st-acts"><button class="st-btn" data-act="tg-copy">复制这段</button>' +
      '<button class="st-btn main" data-act="tg-doimport">导入这段</button></div></details>';

    html += '<div class="card"><div class="st-lhead">全部 ' + total + ' 天 · 点任意一天跳过去</div>';
    for (var p = 0; p < TECH_PHASES.length; p++) {
      var ph = TECH_PHASES[p], rows = '', dd = 0;
      for (var d = ph.from; d <= ph.to; d++) {
        var r = TECH.rec[d] || {};
        if (r.ok) dd++;
        rows += '<button class="st-item' + (d === cur ? ' on' : '') + '" data-act="tg-jump" data-d="' + d + '">' +
          '<span class="dn">' + d + '</span>' +
          '<span class="dt">' + h(TECH_PLAN[d - 1].t) + '</span>' +
          '<span class="ds">' + (r.ok ? '✓' : '') + '</span></button>';
      }
      var open = (cur >= ph.from && cur <= ph.to) ? ' open' : '';
      html += '<details class="st-phasebox"' + open + '>' +
        '<summary><b>' + h(ph.name) + '</b><span class="st-pn">' + dd + '/' + (ph.to - ph.from + 1) + '</span></summary>' +
        rows + '</details>';
    }
    html += '</div>';
    return html;
  }

  function techMount() {
    if (S.subject !== 'tech') return;
    var m = document.getElementById('tg-min');
    if (m) m.addEventListener('change', function () {
      var v = parseInt(this.value, 10); if (isNaN(v) || v < 0) v = 0;
      var r = TECH.rec[TECH.cur] || (TECH.rec[TECH.cur] = {});
      r.min = v; tgSave();
    });
    var n = document.getElementById('tg-note'), timer = null;
    if (n) n.addEventListener('input', function () {
      var self = this, day = TECH.cur;
      clearTimeout(timer);
      timer = setTimeout(function () {
        var r = TECH.rec[day] || (TECH.rec[day] = {});
        r.note = self.value; tgSave();
      }, 400);
    });
    var s = document.getElementById('tg-start');
    if (s) s.addEventListener('change', function () {
      if (!this.value) return;
      TECH.start = this.value; tgSave(); render();
    });
  }

  /* ================= 空调 RL 课题路线（70 天：环境底座 → 仿真环境 → 算法 → 多智能体 → 稳定性与安全 → 实验论文） =================
     与「技术学习打卡（64 天通用底座）」并列、互不影响：
     数据、进度、备份全部独立（localStorage key: kg_topic_v1），动作前缀 tp-，元素 id 前缀 tp-。 */

  var TOPIC_PHASES = [
    { name: '阶段一 · 环境底座（WSL2 + 文献打底）', from: 1, to: 7 },
    { name: '阶段二 · 仿真环境（EnergyPlus + Gym 封装）', from: 8, to: 21 },
    { name: '阶段三 · 单智能体算法基线', from: 22, to: 28 },
    { name: '阶段四 · 多智能体 CTDE + MADDPG-MSN', from: 29, to: 42 },
    { name: '阶段五 · 稳定性与安全（相对熵正则 + 安全机制）', from: 43, to: 56 },
    { name: '阶段六 · 模型基 / 实验设计 / 论文产出', from: 57, to: 70 }
  ];

  var TOPIC_PLAN = [
    /* ---- 阶段一：环境底座 1-7 ---- */
    { t: '装 WSL2 + Ubuntu 22.04，两边目录互通', how: '管理员 PowerShell 执行 wsl --install -d Ubuntu-22.04（已装就 wsl -l -v 看状态）；进 Ubuntu 终端 ls /mnt/c 看 Windows 的 C 盘；在 Windows 侧建个同名文件夹对照。', ok: 'Ubuntu 里能列出 C 盘文件，两边互相能看到对方建的文件，能说清根目录和 /mnt 的关系。' },
    { t: '目录树、路径、权限：把工作目录定下来', how: 'pwd / ls -l / cd；绝对路径与相对路径各走一遍同一个目录；mkdir -p ~/hvac_rl/{env,algo,configs,results}；chmod 755 一个脚本；umask 看默认权限。', ok: '能指出 ls -l 九位权限里谁读谁写，能说清 ~ 和 .. 的区别，四个工作子目录已建好。' },
    { t: 'conda + Python 3.10 + 编辑器接进来', how: '装 miniconda；conda create -n ep python=3.10；conda activate ep；pip 装 numpy pandas matplotlib；Windows 装 VS Code 加 Remote-WSL 插件，在 WSL 里 code . 打开 ~/hvac_rl。', ok: 'conda env list 里能看到 ep，python -V 是 3.10，VS Code 能直接打开 WSL 里的目录。' },
    { t: '进程与后台任务：关窗口也不停', how: 'ps aux | grep python；kill PID；nohup python test.py > log 2>&1 &；装 tmux，开一个会话跑 10 分钟循环脚本，Ctrl+B D 脱离，再用 tmux attach 回去看。', ok: '关掉终端后 tmux 里的任务还在跑、日志在增长；能说清 Ctrl+Z 和 Ctrl+C 的差别。' },
    { t: '环境变量、SSH、传文件、打包', how: 'echo $PATH；export PYTHONPATH；把 alias 写进 ~/.bashrc 再 source；用 scp / rsync 与服务器互传文件；tar -czf 打包，tar -xzf 还原。', ok: '能把一个目录打包传到别处再解压成功，能解释命令找不到时先查什么。' },
    { t: '文献精读一：搭出整条链路', how: '读 05 的架构部分 + 02 的三层架构 + 01 的第 2 节；白纸上画「IDF/EPW → EnergyPlus → Python API → Gym 环境 → 智能体 → 结果」的箭头图，每个箭头标一个术语。', ok: '不看资料能复述这条链路，能说清 Gym 的 reset/step 落在哪一层。' },
    { t: '文献精读二：抄公式、抄参数', how: '从 01 抄状态 18 维、动作 10 维、奖励 R_T 与 R_P、超参表（15 min 步长、35040 步、100 episodes、actor 1e-4、critic 1e-3、噪声 1.0→0.01、τ=0.01、γ=0.99、batch 1000）；从 06 抄 CTDE 定义、从 07 抄 clip 区间、从 03 抄相对熵公式、从 04 抄安全机制思路，做成一页 A4 文献卡片。', ok: '手上有一页卡片，之后每写一段代码都能对着它改参数。' },

    /* ---- 阶段二：仿真环境 8-21 ---- */
    { t: '装 EnergyPlus，跑通 5Zone', how: '下 Linux 版压缩包解压到 ~/ep；./energyplus --version；到 ExampleFiles 找 5ZoneAirCooled.idf，配 Weather 目录里的 epw：energyplus -w 天气.epw -d out 模型.idf。', ok: 'out 目录里出现 eplusout.csv 与 eplusout.err，err 里没有 Severe。' },
    { t: '看懂输出目录', how: 'eplusout.err 认 Warning / Severe / Fatal；eplusout.end 找 Completed Successfully；eplusout.rdd 查可用输出变量名；eplusout.csv 看表头和单位。', ok: '能指出哪行是警告、成功与否看哪个文件、想输出某变量该去哪查名字。' },
    { t: 'IDF 语法与建筑模型', how: '打开 IDF 认「类型 + 逗号分字段 + 分号结尾」；找出 Zone、BuildingSurface、Construction、Material 四类对象，画出「材料 → 构造 → 表面 → 分区」的关系。', ok: '能改一个 Zone 的名字，并说清哪个表面属于它。' },
    { t: 'HVAC 环路：Air / Plant / Condenser', how: '在 IDF 里找 AirLoopHVAC、ZoneHVAC:EquipmentConnections、Coil、Chiller、CoolingTower；对照 01 里的 DEC / IEC / DXCC / CWCC 四部件，猜你模型里对应哪个对象。', ok: '能说清「送风从哪来、冷量从哪来、热量排到哪去」这三条链。' },
    { t: '时间步：Timestep 与输出频率', how: '找 Timestep 对象改成 6 和 4 各跑一次；Output:Variable 的 Reporting Frequency 从 Hourly 改 Daily 再跑；对比 csv 行数。', ok: '行数从 8760 变成 365，能解释改输出频率不动结果、只动输出。' },
    { t: 'EPW 气象与气候对比', how: '打开 epw 看头部信息与逐时干球温度；用广州和北方某城的两份 epw 各跑一次同一模型。', ok: '两次全年电耗差异明显，能说出差异主要来自哪几个气象量。' },
    { t: '工程化 analyze.py：三个数一张图', how: 'pandas 读 csv，算全年 kWh（J ÷ 3.6e6）、超 24℃ 小时数、峰值功率；matplotlib 画室外温度 / 室温 / 功率三条线；结果存进 results/ 带日期目录。', ok: '三个数字与手算一致，同一份结果重跑数字不变。' },
    { t: 'pyenergyplus：让 Python 接管仿真', how: 'export PYTHONPATH 指向安装目录；from pyenergyplus.api import EnergyPlusAPI；建 api、建 state；用 api.runtime.run_energyplus 跑一次。', ok: 'Python 能启动一次仿真并正常结束，err 里没有 Severe。' },
    { t: '回调读数：拿到仿真内部状态', how: '注册回调（如每个 zone timestep 结束），在回调里用 get_variable_handle 拿句柄、get_variable_value 取室温，打印「时间 + 温度」。', ok: '能连续打印逐时温度，且数值与 csv 里的室温列对得上。' },
    { t: '执行器：从外部改设定温度', how: 'get_actuator_handle 拿设定温度句柄，set_actuator_value 写 22 和 24，各跑一次比电耗；记住句柄要在 warmup 之后取。', ok: '两个设定值跑出的电耗不同，能说明外部确实改进了仿真。' },
    { t: '观测设计：照 01 的 18 维挑变量', how: '列 01 的状态清单（室外温度、两区室温、四个部件温度、两区送风流量、两区湿度、整栋 / IT / HVAC 功率）；在 rdd 里找对应变量名，写 obs() 返回一维数组，再做 min-max 归一化。', ok: 'obs 长度固定、每步都有值、没有 NaN，归一化后都在 0~1。' },
    { t: 'Gymnasium 接口：包装成环境', how: '继承 gym.Env 写 reset / step；step 里下发动作、推进一个 timestep、算 reward、返回 obs, reward, terminated, truncated, info；用 Box 定义观测与动作空间。', ok: 'reset 与 step 返回形状正确，连续 20 步不报错。' },
    { t: '奖励函数：复刻 R_T 与 R_P', how: '照 01 写：R_T = Σ exp(-λ1(T-Tc)² + λ2(max(T-Tu,0)+max(Tl-T,0)))，R_P = exp(-λp(P·rp)²)，总奖励 r = -R_T + λR_P；参数 Tc=23.5、Tu=24、Tl=23、λ1=λ2=1、λp=1e-5、rp=1/50000。', ok: '打印典型日奖励序列，温度在区间内为正、越界变负，功率项量级不压过温度项。' },
    { t: '复盘：随机策略跑 100 步', how: '写 test_env.py，用 np.random 在动作空间采样，跑 100 步，记录每步 obs 变化、奖励、是否结束，最后打印统计。', ok: '100 步不崩、obs 确实在变，能说清 episode 长度被什么限制。' },

    /* ---- 阶段三：单智能体算法 22-28 ---- */
    { t: 'MDP 五要素与 GAE', how: '用空调举例写清 state / action / reward / next-state / done；理解 γ 与回报；读 07 的 GAE 段，抄出一行公式。', ok: '能用自己的话讲清 on-policy 为什么必须边跑边学。' },
    { t: 'PyTorch 复习：朴素写法', how: '张量创建、形状、reshape；requires_grad 加 backward 看梯度；写最小训练循环：前向 → 损失 → zero_grad → 反向 → 更新。', ok: '手算梯度与 backward 一致，能解释 zero_grad 为什么不能省。' },
    { t: 'sb3 跑 CartPole（离散动作）', how: 'pip install stable-baselines3；PPO 跑 CartPole 一万步；TensorBoard 看 ep_rew_mean 曲线。', ok: '回报升到 500 附近，能说清经验回放与目标网络各解决什么。' },
    { t: 'sb3 跑 Pendulum：PPO vs SAC', how: '同一环境各跑 2 万步，对比两条曲线和耗时；理解 on-policy 与 off-policy 的样本成本差。', ok: '能说清两者差别，能给出你场景该选哪个的理由。' },
    { t: '接自己的环境：sb3 训练', how: '用 stable_baselines3 包你的 env（或直接用 Sinergym 的示例环境）；先 check_env 通过；再跑 5000 步看 reward 曲线。', ok: 'check_env 没警告、训练能跑完、日志目录有数据。' },
    { t: '精读 PPO 的 clip', how: '读 07 第 3 节：找出 ratio r_t(θ)、clip 区间 [1-ε, 1+ε]、ε=0.2、为什么取 min；到 sb3 源码里定位 clip_range 用在哪一行。', ok: '能对着代码指出 clip 那一行，解释为什么取 min 而不是 max。' },
    { t: '复盘：三基线 + PPO 对比', how: '基线一固定 24℃；基线二时间表（白天 24、夜间 26）；基线三简单比例控制；再跑 PPO；四条曲线放一张图。', ok: '有一张四条曲线的对照图，能说出 PPO 现在打不打得过基线、差在哪。' },

    /* ---- 阶段四：多智能体 29-42 ---- */
    { t: '读 06：多智能体为什么难', how: '读 06 第 1-3 节，抓三条论证：非平稳性、经验回放失效、策略梯度方差随 agent 数增长；写出 CTDE 的一句话定义。', ok: '能解释为什么不能把单智能体算法复制两份直接用。' },
    { t: 'MADDPG 的结构与软更新', how: '读 06 第 4 节：中心化 critic 吃联合动作、去中心化执行、目标网络软更新 τ=0.01；画出 2 个 agent 的网络结构图。', ok: '能说清「训练时谁看得到谁、执行时各自看什么」。' },
    { t: '拆分双 agent：West / East', how: '照 01 把一个建筑拆成两个分区，每个 agent 管本区设定温度与送风量，共享全局状态；写出 obs 与 action 的维度表。', ok: '两个 agent 的动作互不重叠，全局状态里都含对方的信息。' },
    { t: '写 actor / critic（朴素 PyTorch）', how: 'actor 两层全连接 + tanh 输出；critic 吃「全局状态 + 全体动作」；都用最直白的写法，不套高阶 API。', ok: '前向一次形状对得上，能打印出参数量。' },
    { t: '回放池与训练循环', how: '写 replay buffer（容量 1e4），每步存 (s, a, r, s2, done)；从池里采 batch=1000 更新；目标网络按 τ 软更新。', ok: '跑 1000 步后 critic loss 不再乱跳，能画出 loss 曲线。' },
    { t: '跑通双 agent', how: '完整跑 10 个 episode，记录每个 agent 的回报、温度越限次数；保存模型参数。', ok: '10 个 episode 跑完不崩，回报有变化而不是恒定值。' },
    { t: '调试：不收敛先查这五条', how: '依次查：奖励量级是否被功率项吞掉、obs 有无归一化、探索噪声有没有衰减、done 处理对不对、学习率是否过大。', ok: '能列出排查顺序，知道自己当前卡在哪一条。' },
    { t: 'MSN：多稳定网络', how: '读 01 的 MSN 部分；给每个 agent 一份稳定网络，每 β=10 步把在线参数拷过去；训练用在线网络、评估用稳定网络。', ok: '曲线抖动明显变小，能说清 MSN 和 target network 的区别。' },
    { t: '照 01 抄全套超参', how: 'actor lr 1e-4、critic lr 1e-3、γ=0.99、τ=0.01、噪声 1.0 衰减到 0.01、batch 1000、容量 1e4、步长 15 min、一年 35040 步；全部写进 config.py。', ok: '训练启动时日志能完整打印这套超参。' },
    { t: '缩规模先跑通：单月实验', how: '把一整年缩到一个月（约 2880 步）做快速迭代，收敛了再放回全年。', ok: '单月训练几分钟出结果，能说清缩规模牺牲了什么。' },
    { t: '训练曲线（多随机种子）', how: '三个种子各跑一次，画均值±方差带；横轴 episode，纵轴平均回报。', ok: '图上有阴影带，能看出哪个种子跑崩了。' },
    { t: 'MADDPG vs MADDPG-MSN', how: '同一份数据、同一组超参，只切换 MSN 开关，对比收敛步数与最终回报。', ok: '能给出「MSN 提前多少步达到同一回报」的具体数字。' },
    { t: '加一个单智能体基线', how: '用 DDPG 或独立 PPO 各管一个区，和双 agent MADDPG 对比。', ok: '有一张三方法对比表，能解释多智能体强在哪、弱在哪。' },
    { t: '复盘：与 01 的差异清单', how: '逐项对照 01：建筑模型、状态维度、动作维度、奖励参数、训练规模、基线，列出你实现里所有不同之处。', ok: '有一页差异清单，能说明哪些差异会影响结论可比性。' },

    /* ---- 阶段五：稳定性与安全 43-56 ---- */
    { t: '读 03：相对熵正则', how: '读 03 第 3 节：D_KL(π_i || π̄_i) 的定义、怎么进值函数、Mellowmax 替代 max；理解「多智能体策略更新不一致」是什么意思。', ok: '能写出相对熵那一项，并说清它约束的是什么。' },
    { t: '实现相对熵正则项', how: '朴素实现：维护每个 agent 上一轮策略输出（或对动作取平均当 π̄），在 actor 损失里加 β·KL；β 从 0.5 试起。', ok: '加上后曲线更平滑，能打印 KL 值随训练的变化。' },
    { t: '对比加与不加', how: '只切 β=0 与 β=0.5 两组，各跑三个种子。', ok: '有对照曲线，能说出加正则后收敛快多少或慢多少。' },
    { t: 'Mellowmax 做 soft 值函数', how: '读 03 的 Mellowmax 定义，用 log-sum-exp 型公式替换 critic 里的 max，注意先减最大值保证数值稳定。', ok: '实现不超过五行，跑起来不出 NaN。' },
    { t: '正则系数扫描', how: 'β 取 0 / 0.1 / 0.5 / 1.0 各跑一次，记录最终回报与方差。', ok: '有一张 β 扫描表，能给出你场景的推荐值。' },
    { t: '读 04：安全机制的结构', how: '读 04 的摘要与方法：五个执行变量当多智能体动作、用两个物理量构造安全机制、原始动作与安全修正动作都进回放池。', ok: '能说清「安全机制」和「奖励里加惩罚」的本质区别。' },
    { t: '定义你的安全约束', how: '给空调场景写约束：室温区间 [23, 24]、功率上限、单步动作变化速率上限；写成一个 project(action, state) 函数。', ok: '喂一组越界动作进去，输出全部落在约束内。' },
    { t: '实现动作投影层', how: '在 step 里先投影再下发；记录被修正的比例与幅度，写进日志。', ok: '日志里有修正比例，能看出早期训练修正率很高。' },
    { t: '双动作入池', how: '回放池里同时存原始动作与修正后的动作；训练用修正后动作，奖励用真实执行结果。', ok: '池里两条动作都能取出来，训练不因动作不一致而崩。' },
    { t: '关掉安全层的对照实验', how: '关掉投影跑一次，记录室温最高冲到多少、全年越限多少小时。', ok: '有越限小时数的对照数字，能说明安全层的实际作用。' },
    { t: '三段式消融总表', how: '四组：MADDPG 基线 / +MSN / +相对熵 / +安全；指标：最终回报、收敛步数、越限小时、样本消耗。', ok: '一张四行表格，每个数字都能追溯到日志。' },
    { t: '稳定性体检', how: '五个种子跑同一配置，统计成功率（是否收敛）与回报方差。', ok: '能报出成功率与方差，能指出哪组最不稳。' },
    { t: '写方法对比页', how: '把阶段四、五的结论写成两页：每个改进解决什么问题、代价是什么、适不适合你的场景。', ok: '能不翻论文口述这套方法的取舍逻辑。' },
    { t: '补 08 / 09 的概念', how: '只读 08 与 09 的摘要和图：概率模型 RL、ANF 噪声过滤、MC Dropout、轨迹采样、不确定性过滤；各写三行笔记。', ok: '能说清「模型基方法省的是样本，换的是稳定性风险」。' },

    /* ---- 阶段六：模型基 / 实验 / 论文 57-70 ---- */
    { t: '读 08 的方法', how: '读 08 第 3 节：概率神经网络动力学模型、ANF 按异常维度筛样本、clip 预测值与估值、BatchNorm 提效。', ok: '能画出 SMBPO 的数据流（真实样本 + 模型样本混合训练）。' },
    { t: '读 09 的方法', how: '读 09 第 2-3 节：MC Dropout 估不确定性、拟合误差修正、aleatoric 不确定性过滤、MPC 策略 + CEM 优化。', ok: '能说清 08 和 09 各自解决哪个环节的问题。' },
    { t: '跑一个模型基方法', how: '在 Pendulum 上跑 MBPO（自己写或找现成实现），和 PPO 比样本效率。', ok: '同回报下样本消耗明显更少，数据能画出来。' },
    { t: '空调场景适配判断', how: '评估三点：仿真一步要多久、模型误差多大、约束要不要硬保证；写一页结论「值不值得上模型基」。', ok: '有明确结论：用 / 不用 / 以后再说，并给出理由。' },
    { t: 'MPC 基础（可选）', how: '理解滚动优化：预测 H 步、用 CEM 采样优化、只执行第一步；对着 09 的框架看它怎么接。', ok: '能说清 MPC 和 RL 各自擅长什么。' },
    { t: '复盘：模型基方法卡片', how: '做一张卡片：方法名 / 解决什么 / 需要什么 / 代价 / 你的场景能不能用。', ok: '组里讨论方法选型时能直接拿出来用。' },
    { t: '缓冲日：补欠账、理代码', how: '把前面没跑完的实验补上，或重跑一次完整年度实验；整理代码目录结构，删掉临时脚本。', ok: '目录清晰（env / algo / configs / results），没有乱堆的临时文件。' },
    { t: '指标口径定稿', how: '定死四个指标：全年 kWh、超 24℃ 小时数、峰值功率、舒适度（PMV 或加权越限）；写进 metrics.py，所有实验都走它。', ok: '任一实验结果都能用一条命令算出四个指标。' },
    { t: '实验矩阵设计', how: '设计「方法 × 气候 × 种子」矩阵（如 4 方法 × 2 城市 × 3 种子 = 24 组）；写批跑脚本，用 --output-prefix 分目录，种子写进配置。', ok: '一条命令能排队跑完 24 组，每组都有独立输出目录。' },
    { t: '跑主实验', how: '挂 tmux 跑完整个矩阵，记录耗时、显存、失败原因；每组存 config 快照和代码版本号。', ok: '24 组结果齐全，失败的组也写清原因。' },
    { t: '统计与画图', how: '均值±方差柱状图、训练曲线、典型日温度曲线、峰值对比；每张图都标单位与图例。', ok: '四张图能直接进论文，中文不乱码、单位齐全。' },
    { t: '对比表与消融表', how: '照 01 的表格格式做方法对比表；照 03 / 04 的写法做消融表。', ok: '两张表的数字与图一致，能对着日志复现。' },
    { t: '论文骨架', how: '写大纲：绪论（HVAC 能耗占比、RL 现状）→ 仿真环境搭建 → 算法（MADDPG + MSN + 安全）→ 实验 → 结论；画一张环境架构图。', ok: '每节能写出三句摘要，架构图能讲清数据流。' },
    { t: '复盘：可复现实验包', how: '整理成一个包：代码 + 配置 + 结果 + README（怎么装、怎么跑、跑多久）+ 图表与结论一页。', ok: '换台机器照 README 能复现主实验的关键数字。' }
  ];

  var TOPIC = { cur: 1, start: '', rec: {}, loaded: 0, key: '' };

  function tpDayDate(day) {
    var d = new Date((TOPIC.start || stToday()) + 'T00:00:00');
    d.setDate(d.getDate() + day - 1);
    return d;
  }
  function tpPlanDay() {
    if (!TOPIC.start) return 1;
    var t0 = new Date(TOPIC.start + 'T00:00:00').getTime();
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var n = Math.floor((now.getTime() - t0) / 86400000) + 1;
    if (n < 1) n = 1;
    if (n > TOPIC_PLAN.length) n = TOPIC_PLAN.length;
    return n;
  }
  function tpEnsure() {
    var k = lsKey('kg_topic_v1');
    if (TOPIC.loaded && TOPIC.key === k) return;
    TOPIC.key = k; TOPIC.loaded = 1;
    TOPIC.cur = 1; TOPIC.start = stToday(); TOPIC.rec = {};
    try {
      var raw = localStorage.getItem(k);
      var o = raw ? JSON.parse(raw) : null;
      if (o && o.rec) {
        TOPIC.cur = parseInt(o.cur, 10) || 1;
        TOPIC.start = o.start || stToday();
        TOPIC.rec = o.rec;
      }
    } catch (e) {}
    if (TOPIC.cur < 1 || TOPIC.cur > TOPIC_PLAN.length) TOPIC.cur = 1;
  }
  function tpSave() {
    try {
      localStorage.setItem(lsKey('kg_topic_v1'), JSON.stringify({ cur: TOPIC.cur, start: TOPIC.start, rec: TOPIC.rec }));
    } catch (e) {}
  }
  function tpPending() {
    var m = document.getElementById('tp-min'), n = document.getElementById('tp-note');
    var r = TOPIC.rec[TOPIC.cur] || (TOPIC.rec[TOPIC.cur] = {});
    if (m) { var v = parseInt(m.value, 10); if (!isNaN(v) && v >= 0) r.min = v; }
    if (n) r.note = n.value;
    tpSave();
  }
  function tpStat() {
    var done = 0, mins = 0, dates = {}, k;
    for (k in TOPIC.rec) {
      var r = TOPIC.rec[k];
      if (!r || !r.ok) continue;
      done++;
      mins += parseInt(r.min, 10) || 0;
      if (r.at) dates[r.at] = 1;
    }
    var streak = 0, d = new Date(); d.setHours(0, 0, 0, 0);
    if (!dates[stFmt(d)]) d.setDate(d.getDate() - 1);
    while (dates[stFmt(d)]) { streak++; d.setDate(d.getDate() - 1); }
    return { done: done, mins: mins, streak: streak };
  }

  function renderTopicHome() {
    tpEnsure();
    var total = TOPIC_PLAN.length;
    var stat = tpStat();
    var cur = TOPIC.cur;
    var it = TOPIC_PLAN[cur - 1];
    var rec = TOPIC.rec[cur] || {};
    var pct = Math.round(stat.done / total * 100);
    var plan = tpPlanDay(), gap = plan - cur;
    var hint;
    if (gap > 0) hint = '按开始日期算，今天该学第 ' + plan + ' 天；你现在停在第 ' + cur + ' 天，落后 ' + gap + ' 天（可以补卡，也可以直接跳到当天）。';
    else if (gap < 0) hint = '按开始日期算，今天该学第 ' + plan + ' 天；你已经学到第 ' + cur + ' 天，超前 ' + (-gap) + ' 天。';
    else hint = '按开始日期算，今天正好该学第 ' + plan + ' 天。';

    var phName = '';
    for (var i = 0; i < TOPIC_PHASES.length; i++) {
      if (cur >= TOPIC_PHASES[i].from && cur <= TOPIC_PHASES[i].to) phName = TOPIC_PHASES[i].name;
    }

    var html = '<div class="hero"><h1>空调 RL 课题路线</h1><div class="sub">EnergyPlus 仿真环境 + MADDPG / 相对熵 / 安全机制 · 70 天</div></div>';

    html += '<div class="card st-stat">' +
      '<div class="st-nums">' +
      '<div><b>' + stat.done + '</b><span>已完成 / ' + total + '</span></div>' +
      '<div><b>' + stat.streak + '</b><span>连续打卡天</span></div>' +
      '<div><b>' + (stat.mins / 60).toFixed(1) + '</b><span>累计小时</span></div>' +
      '</div>' +
      '<div class="st-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="st-hint">' + h(hint) + '</div></div>';

    html += '<div class="card st-today">' +
      '<div class="st-top"><span class="st-day">第 ' + cur + ' 天</span>' +
      '<span class="st-phase">' + h(phName) + '</span>' +
      '<span class="st-phase">预计 ' + h(stFmt(tpDayDate(cur))) + '</span></div>' +
      '<h3>' + h(it.t) + '</h3>' +
      '<div class="st-blk"><em>怎么学</em><p>' + h(it.how) + '</p></div>' +
      '<div class="st-blk ok"><em>做到什么算过关</em><p>' + h(it.ok) + '</p></div>' +
      '<label class="st-field"><span>实际用时（分钟）</span>' +
      '<input id="tp-min" type="number" min="0" max="1440" step="5" value="' + (rec.min ? rec.min : '') + '" placeholder="例如 240"></label>' +
      '<label class="st-field"><span>卡在哪了 / 今天的备注</span>' +
      '<textarea id="tp-note" placeholder="例：energyplus 跑完 err 里有 Severe">' + h(rec.note || '') + '</textarea></label>' +
      '<div class="st-acts">' +
      (rec.ok
        ? '<button class="st-btn main undo" data-act="tp-undo">已打卡 · 点此撤销</button>'
        : '<button class="st-btn main" data-act="tp-done">今天完成（打勾）</button>') +
      '<button class="st-btn" data-act="tp-prev">‹ 上一天</button>' +
      '<button class="st-btn" data-act="tp-next">下一天 ›</button>' +
      '</div></div>';

    html += '<div class="card st-set"><span>开始日期</span>' +
      '<input type="date" id="tp-start" value="' + h(TOPIC.start) + '">' +
      '<span class="st-mini"><button data-act="tp-export">导出备份</button>' +
      '<button data-act="tp-importopen">导入</button></span></div>';

    html += '<details class="card st-io" id="tp-io"><summary>备份：导出 / 导入打卡记录</summary>' +
      '<div class="st-field"><span>下面这段就是你的全部记录，复制走存好；换设备就粘回这里点导入</span>' +
      '<textarea id="tp-io-text" placeholder="把以前导出的内容粘到这里"></textarea></div>' +
      '<div class="st-acts"><button class="st-btn" data-act="tp-copy">复制这段</button>' +
      '<button class="st-btn main" data-act="tp-doimport">导入这段</button></div></details>';

    html += '<div class="card"><div class="st-lhead">全部 ' + total + ' 天 · 点任意一天跳过去</div>';
    for (var p = 0; p < TOPIC_PHASES.length; p++) {
      var ph = TOPIC_PHASES[p], rows = '', dd = 0;
      for (var d = ph.from; d <= ph.to; d++) {
        var r = TOPIC.rec[d] || {};
        if (r.ok) dd++;
        rows += '<button class="st-item' + (d === cur ? ' on' : '') + '" data-act="tp-jump" data-d="' + d + '">' +
          '<span class="dn">' + d + '</span>' +
          '<span class="dt">' + h(TOPIC_PLAN[d - 1].t) + '</span>' +
          '<span class="ds">' + (r.ok ? '✓' : '') + '</span></button>';
      }
      var open = (cur >= ph.from && cur <= ph.to) ? ' open' : '';
      html += '<details class="st-phasebox"' + open + '>' +
        '<summary><b>' + h(ph.name) + '</b><span class="st-pn">' + dd + '/' + (ph.to - ph.from + 1) + '</span></summary>' +
        rows + '</details>';
    }
    html += '</div>';
    return html;
  }

  function topicMount() {
    if (S.subject !== 'topic') return;
    var m = document.getElementById('tp-min');
    if (m) m.addEventListener('change', function () {
      var v = parseInt(this.value, 10); if (isNaN(v) || v < 0) v = 0;
      var r = TOPIC.rec[TOPIC.cur] || (TOPIC.rec[TOPIC.cur] = {});
      r.min = v; tpSave();
    });
    var n = document.getElementById('tp-note'), timer = null;
    if (n) n.addEventListener('input', function () {
      var self = this, day = TOPIC.cur;
      clearTimeout(timer);
      timer = setTimeout(function () {
        var r = TOPIC.rec[day] || (TOPIC.rec[day] = {});
        r.note = self.value; tpSave();
      }, 400);
    });
    var s = document.getElementById('tp-start');
    if (s) s.addEventListener('change', function () {
      if (!this.value) return;
      TOPIC.start = this.value; tpSave(); render();
    });
  }

  /* ================= 可视化（物理仿真）板块 =================
     目前收录：平抛 / 斜抛运动。
     设计原则：运行状态全部放在 VIZ 对象里；调整参数只重绘画布，不重新 render 整页，
     否则 innerHTML 重建会把画布和动画一起冲掉。 */

  var VIZ = {
    mode: 'flat',      /* flat = 平抛，slant = 斜抛 */
    v0: 15,
    ang: 45,
    h0: 20,
    g: 9.8,
    n: 3,
    vary: 'v0',        /* 对比变量：v0 = 初速度不同，ang = 角度不同 */
    speed: 1,
    t: 0,
    playing: false,
    dur: 0,
    raf: 0,
    last: 0,
    balls: [],
    showSplit: true,
    showTicks: true
  };
  var VIZ_COLORS = ['#e5484d', '#4a6cf7', '#16a34a', '#b7791f', '#8b5cf6'];

  function vizNum(x, n) {
    var p = Math.pow(10, n == null ? 1 : n);
    return Math.round(x * p) / p;
  }

  /* 生成参与本次发射的球：对比变量为初速度时速度等间隔递增，为角度时角度围绕中心分布 */
  function vizBuild() {
    var list = [], i, v0, ang, rad;
    for (i = 0; i < VIZ.n; i++) {
      v0 = VIZ.v0;
      ang = VIZ.ang;
      if (VIZ.vary === 'v0') {
        v0 = VIZ.v0 + i * 3;
      } else {
        ang = VIZ.ang - (VIZ.n - 1) * 2.5 + i * 5;
        if (ang < 1) ang = 1;
        if (ang > 89) ang = 89;
      }
      if (VIZ.mode === 'flat') ang = 0;
      var b = { idx: i, v0: v0, ang: ang, color: VIZ_COLORS[i % VIZ_COLORS.length] };
      if (VIZ.mode === 'flat') {
        /* 平抛：竖直初速度为 0，落地时间只由抛出高度决定 */
        b.vx0 = v0;
        b.vy0 = 0;
        b.dur = Math.sqrt(2 * VIZ.h0 / VIZ.g);
        b.range = v0 * b.dur;
        b.top = VIZ.h0;
      } else {
        rad = ang * Math.PI / 180;
        b.vx0 = v0 * Math.cos(rad);
        b.vy0 = v0 * Math.sin(rad);
        b.dur = 2 * b.vy0 / VIZ.g;
        if (b.dur <= 0.0001) b.dur = 0.0001;
        b.range = v0 * v0 * Math.sin(2 * rad) / VIZ.g;
        b.top = b.vy0 * b.vy0 / (2 * VIZ.g);
      }
      list.push(b);
    }
    VIZ.balls = list;
    VIZ.dur = 0;
    for (i = 0; i < list.length; i++) if (list[i].dur > VIZ.dur) VIZ.dur = list[i].dur;
    return list;
  }

  /* 某颗球在 t 时刻的位置：高度向上为正，单位米 */
  function vizPos(b, t) {
    if (t > b.dur) t = b.dur;
    var base = (VIZ.mode === 'flat') ? VIZ.h0 : 0;
    return {
      x: b.vx0 * t,
      y: base + b.vy0 * t - 0.5 * VIZ.g * t * t,
      vx: b.vx0,
      vy: b.vy0 - VIZ.g * t
    };
  }

  /* 坐标轴刻度步长：让横轴落在 4~9 格之间 */
  function vizStep(max) {
    var cand = [1, 2, 5, 10, 20, 50, 100, 200], i;
    for (i = 0; i < cand.length; i++) if (max / cand[i] <= 9) return cand[i];
    return 200;
  }

  function vizCanvas() { return document.getElementById('vizcv'); }

  /* 画一只小鸟：圆身 + 白肚 + 眼睛 + 喙，风格统一即可 */
  function vizBird(g, x, y, r, color) {
    g.save();
    g.translate(x, y);
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = color; g.fill();
    g.beginPath(); g.arc(0, r * 0.38, r * 0.58, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
    g.beginPath(); g.arc(r * 0.26, -r * 0.26, r * 0.3, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    g.beginPath(); g.arc(r * 0.34, -r * 0.26, r * 0.14, 0, Math.PI * 2); g.fillStyle = '#1b2233'; g.fill();
    g.beginPath();
    g.moveTo(r * 0.78, -r * 0.08); g.lineTo(r * 1.32, r * 0.1); g.lineTo(r * 0.78, r * 0.28);
    g.closePath(); g.fillStyle = '#f5a623'; g.fill();
    g.restore();
  }

  /* 画弹弓：两根木叉 + 皮筋，斜抛模式用 */
  function vizSlingshot(g, x, groundY, scale) {
    var h = Math.min(52, 40);
    g.strokeStyle = '#8a5a2b'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, groundY); g.lineTo(x, groundY - h); g.stroke();
    g.beginPath(); g.moveTo(x, groundY - h * 0.72); g.lineTo(x - 9, groundY - h - 6); g.stroke();
    g.beginPath(); g.moveTo(x, groundY - h * 0.72); g.lineTo(x + 9, groundY - h - 6); g.stroke();
    g.strokeStyle = '#c0392b'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x - 9, groundY - h - 6); g.lineTo(x, groundY - h + 4); g.stroke();
    g.beginPath(); g.moveTo(x + 9, groundY - h - 6); g.lineTo(x, groundY - h + 4); g.stroke();
  }

  /* 平抛模式的高台 */
  function vizTower(g, x, groundY, topY) {
    g.fillStyle = '#c9d6e8';
    g.fillRect(x - 7, topY, 14, groundY - topY);
    g.fillStyle = '#a9bcd6';
    g.fillRect(x - 12, topY - 5, 24, 6);
  }

  function vizDraw() {
    var cv = vizCanvas();
    if (!cv) { VIZ.playing = false; VIZ.raf = 0; return; }
    var box = cv.parentNode;
    var cw = box.clientWidth || 620;
    var ch = 330;
    var dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
      cv.width = Math.round(cw * dpr);
      cv.height = Math.round(ch * dpr);
    }
    cv.style.width = cw + 'px';
    cv.style.height = ch + 'px';
    var g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cw, ch);

    var padL = 46, padR = 18, padT = 16, padB = 38;
    var i, b, pos, maxX = 6, maxY = 6, step, k, originX, groundY, px, py, s;

    for (i = 0; i < VIZ.balls.length; i++) {
      b = VIZ.balls[i];
      if (b.range > maxX) maxX = b.range;
      if (b.top > maxY) maxY = b.top;
    }
    maxX = maxX * 1.12;
    maxY = maxY * 1.18;

    k = Math.min((cw - padL - padR) / maxX, (ch - padT - padB) / maxY);
    originX = padL;
    groundY = ch - padB;

    function PX(x) { return originX + x * k; }
    function PY(y) { return groundY - y * k; }

    /* 天空 */
    var sky = g.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#dceeff');
    sky.addColorStop(1, '#f4faff');
    g.fillStyle = sky;
    g.fillRect(0, 0, cw, groundY);

    /* 网格与刻度 */
    step = vizStep(maxX);
    g.strokeStyle = '#d9e6f5';
    g.lineWidth = 1;
    g.font = '11px -apple-system,"Microsoft YaHei",sans-serif';
    g.fillStyle = '#8b95a8';
    var gx, gy;
    for (gx = 0; gx <= maxX + 0.001; gx += step) {
      var X = PX(gx);
      g.beginPath(); g.moveTo(X, 0); g.lineTo(X, groundY); g.stroke();
      g.fillText(String(vizNum(gx, 0)), X - 4, groundY + 16);
    }
    for (gy = step; gy <= maxY + 0.001; gy += step) {
      var Y = PY(gy);
      g.beginPath(); g.moveTo(originX, Y); g.lineTo(cw, Y); g.stroke();
      g.fillText(String(vizNum(gy, 0)), 8, Y + 4);
    }
    /* 轴说明 */
    g.fillStyle = '#5a6478';
    g.font = '11px -apple-system,"Microsoft YaHei",sans-serif';
    g.fillText('x / m', cw - 42, groundY + 16);
    g.fillText('y / m', 8, 14);

    /* 地面 */
    g.fillStyle = '#bfe6c3';
    g.fillRect(0, groundY, cw, ch - groundY);
    g.fillStyle = '#9bd4a2';
    g.fillRect(0, groundY, cw, 4);

    /* 发射点 */
    var startX = PX(0);
    if (VIZ.mode === 'flat') {
      vizTower(g, startX, groundY, PY(VIZ.h0));
    } else {
      vizSlingshot(g, startX, groundY, k);
    }

    /* 轨迹与时间点 */
    var dt = VIZ.dur > 1.5 ? 0.2 : 0.1;
    for (i = 0; i < VIZ.balls.length; i++) {
      b = VIZ.balls[i];
      g.beginPath();
      for (s = 0; s <= 64; s++) {
        pos = vizPos(b, b.dur * s / 64);
        if (s === 0) g.moveTo(PX(pos.x), PY(pos.y));
        else g.lineTo(PX(pos.x), PY(pos.y));
      }
      g.strokeStyle = b.color;
      g.globalAlpha = 0.55;
      g.lineWidth = 2;
      g.stroke();
      g.globalAlpha = 1;

      if (VIZ.showTicks) {
        var t;
        for (t = dt; t <= b.dur + 0.0001; t += dt) {
          pos = vizPos(b, t);
          g.beginPath();
          g.arc(PX(pos.x), PY(pos.y), 2.4, 0, Math.PI * 2);
          g.fillStyle = b.color;
          g.globalAlpha = 0.6;
          g.fill();
          g.globalAlpha = 1;
        }
      }
      /* 落点 */
      pos = vizPos(b, b.dur);
      g.beginPath();
      g.arc(PX(pos.x), PY(0), 3, 0, Math.PI * 2);
      g.fillStyle = b.color;
      g.globalAlpha = 0.75;
      g.fill();
      g.globalAlpha = 1;
    }

    /* 当前位置 + 分运动虚线 */
    for (i = 0; i < VIZ.balls.length; i++) {
      b = VIZ.balls[i];
      pos = vizPos(b, VIZ.t);
      var X = PX(pos.x), Y = PY(pos.y);
      if (VIZ.showSplit) {
        g.setLineDash([4, 4]);
        g.strokeStyle = b.color;
        g.globalAlpha = 0.5;
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(X, Y); g.lineTo(X, groundY); g.stroke();
        g.beginPath(); g.moveTo(X, Y); g.lineTo(originX, Y); g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
        /* 分速度箭头：水平恒为 vx，竖直随 t 增大 */
        var ax = 26, ay = Math.min(40, Math.abs(pos.vy) * 1.6 + 6);
        g.strokeStyle = b.color; g.lineWidth = 2;
        g.beginPath(); g.moveTo(X, Y); g.lineTo(X + ax, Y); g.stroke();
        g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y + (pos.vy >= 0 ? -ay : ay)); g.stroke();
      }
      vizBird(g, X, Y, 7, b.color);
    }

    /* 射程标注 */
    if (VIZ.t >= VIZ.dur - 0.001) {
      g.font = '11px -apple-system,"Microsoft YaHei",sans-serif';
      for (i = 0; i < VIZ.balls.length && i < 3; i++) {
        b = VIZ.balls[i];
        g.fillStyle = b.color;
        g.fillText('v₀=' + vizNum(b.v0, 0) + '  R=' + vizNum(b.range, 1) + 'm', originX + 6, 16 + i * 14);
      }
    }
  }

  /* ---------- 可视化的页面与交互 ---------- */

  function renderVizHome() {
    if (S.view === 'vizpt') return vizProjectileHtml();
    return '<div class="hero"><h1>可视化</h1><div class="sub">把公式变成能拖、能看、能对比的画面</div></div>' +
      '<div class="card">' +
      '<div class="between" style="margin-bottom:6px"><b style="font-size:16px">平抛 / 斜抛运动</b><span class="tag">已上线</span></div>' +
      '<div class="small muted" style="margin-bottom:14px">从一点抛出，观察 x 方向匀速、y 方向加速；可同时发射多个做对比。</div>' +
      '<button class="btn block" data-act="viz-pt">进入实验</button>' +
      '</div>' +
      '<div class="card small muted" style="text-align:center">后续会加入：匀速圆周运动、动量守恒、单摆</div>';
  }

  function vizProjectileHtml() {
    var i, nseg = '', gseg = '';
    for (i = 1; i <= 5; i++) {
      nseg += '<button class="vzseg' + (VIZ.n === i ? ' on' : '') + '" data-vzn="' + i + '">' + i + '</button>';
    }
    var gopts = [{ v: 9.8, t: '地球 9.8' }, { v: 1.63, t: '月球 1.63' }, { v: 3.71, t: '火星 3.71' }];
    for (i = 0; i < gopts.length; i++) {
      gseg += '<button class="vzseg' + (Math.abs(VIZ.g - gopts[i].v) < 0.02 ? ' on' : '') + '" data-vzg="' + gopts[i].v + '">' + gopts[i].t + '</button>';
    }

    var h = '';
    h += '<div class="vzhead">' +
      '<button class="iconbtn" data-act="viz-back">‹</button>' +
      '<b class="grow">平抛 / 斜抛运动</b></div>';

    h += '<div class="card" style="padding:10px">' +
      '<div class="vzstage"><canvas id="vizcv"></canvas></div>' +
      '<div class="vzlegend" id="vzlegend"></div>' +
      '</div>';

    h += '<div class="card">' +
      '<div class="vzrow"><span class="vzlab">模式</span><div class="vzsegs">' +
      '<button class="vzseg' + (VIZ.mode === 'flat' ? ' on' : '') + '" data-vzmode="flat">平抛</button>' +
      '<button class="vzseg' + (VIZ.mode === 'slant' ? ' on' : '') + '" data-vzmode="slant">斜抛</button>' +
      '</div></div>' +

      '<div class="vzrow"><span class="vzlab">初速度</span>' +
      '<input class="vzrange" type="range" min="5" max="40" step="1" value="' + VIZ.v0 + '" id="vzr-v0">' +
      '<b class="vzval" id="vzv-v0">' + VIZ.v0 + ' m/s</b></div>' +

      (VIZ.mode === 'slant'
        ? ('<div class="vzrow"><span class="vzlab">角度</span>' +
          '<input class="vzrange" type="range" min="10" max="80" step="1" value="' + VIZ.ang + '" id="vzr-ang">' +
          '<b class="vzval" id="vzv-ang">' + VIZ.ang + '°</b></div>')
        : ('<div class="vzrow"><span class="vzlab">抛出高度</span>' +
          '<input class="vzrange" type="range" min="5" max="50" step="1" value="' + VIZ.h0 + '" id="vzr-h0">' +
          '<b class="vzval" id="vzv-h0">' + VIZ.h0 + ' m</b></div>')) +

      '<div class="vzrow"><span class="vzlab">重力</span><div class="vzsegs">' + gseg + '</div></div>' +
      '<div class="vzrow"><span class="vzlab">同时发射</span><div class="vzsegs">' + nseg + '</div></div>' +
      '<div class="vzrow"><span class="vzlab">对比变量</span><div class="vzsegs">' +
      '<button class="vzseg' + (VIZ.vary === 'v0' ? ' on' : '') + '" data-vzvary="v0">初速度</button>' +
      '<button class="vzseg' + (VIZ.vary === 'ang' ? ' on' : '') + '" data-vzvary="ang">角度</button>' +
      '</div></div>' +
      '<div class="vzrow"><span class="vzlab">播放速度</span><div class="vzsegs">' +
      '<button class="vzseg' + (VIZ.speed === 0.5 ? ' on' : '') + '" data-vzsp="0.5">0.5x</button>' +
      '<button class="vzseg' + (VIZ.speed === 1 ? ' on' : '') + '" data-vzsp="1">1x</button>' +
      '<button class="vzseg' + (VIZ.speed === 2 ? ' on' : '') + '" data-vzsp="2">2x</button>' +
      '</div></div>' +

      '<div class="vzrow vzswitch">' +
      '<label><input type="checkbox" id="vzchk-split"' + (VIZ.showSplit ? ' checked' : '') + '> 显示 x / y 分运动</label>' +
      '<label><input type="checkbox" id="vzchk-tick"' + (VIZ.showTicks ? ' checked' : '') + '> 每 0.1 s 打点</label>' +
      '</div>' +
      '</div>';

    h += '<div class="card">' +
      '<div class="vzbtns">' +
      '<button class="btn grow" id="vzplay">' + (VIZ.playing ? '暂停' : '发射') + '</button>' +
      '<button class="btn ghost" id="vzreset">重置</button>' +
      '</div>' +
      '<div class="vztable" id="vztable"></div>' +
      '</div>';

    h += '<div class="card small muted">' +
      '平抛：x = v₀t（水平匀速），y = ½gt²（竖直自由落体）。<br>' +
      '斜抛：x = v₀cosθ·t，y = v₀sinθ·t − ½gt²。<br>' +
      '轨迹上每 0.1 s 的点，水平间距相等、竖直间距越来越大，这就是两个方向的关系。' +
      '</div>';

    return h;
  }

  function vizBuildTable() {
    var tb = document.getElementById('vztable');
    if (!tb) return;
    var head = '<thead><tr><th>球</th><th>v₀</th><th>角度</th><th>x / m</th><th>y / m</th><th>vx</th><th>vy</th></tr></thead>';
    var rows = '', i;
    for (i = 0; i < VIZ.balls.length; i++) {
      rows += '<tr><td><span class="vzdot" style="background:' + VIZ.balls[i].color + '"></span>' + (i + 1) + '</td>' +
        '<td id="vzc' + i + '0">—</td><td id="vzc' + i + '1">—</td><td id="vzc' + i + '2">—</td>' +
        '<td id="vzc' + i + '3">—</td><td id="vzc' + i + '4">—</td><td id="vzc' + i + '5">—</td></tr>';
    }
    tb.innerHTML = '<table>' + head + '<tbody>' + rows + '</tbody></table>' +
      '<div class="small muted" id="vzts" style="margin-top:8px">t = 0.00 s</div>';
    tb.setAttribute('data-n', String(VIZ.balls.length));
  }

  function vizSyncPanel() {
    var tb = document.getElementById('vztable');
    if (!tb) return;
    if (tb.getAttribute('data-n') !== String(VIZ.balls.length)) vizBuildTable();
    var i, b, p, cell;
    for (i = 0; i < VIZ.balls.length; i++) {
      b = VIZ.balls[i];
      p = vizPos(b, VIZ.t);
      cell = document.getElementById('vzc' + i + '0'); if (cell) cell.textContent = vizNum(b.v0, 0);
      cell = document.getElementById('vzc' + i + '1'); if (cell) cell.textContent = VIZ.mode === 'flat' ? '—' : (vizNum(b.ang, 0) + '°');
      cell = document.getElementById('vzc' + i + '2'); if (cell) cell.textContent = vizNum(p.x, 1);
      cell = document.getElementById('vzc' + i + '3'); if (cell) cell.textContent = vizNum(p.y, 1);
      cell = document.getElementById('vzc' + i + '4'); if (cell) cell.textContent = vizNum(p.vx, 1);
      cell = document.getElementById('vzc' + i + '5'); if (cell) cell.textContent = vizNum(p.vy, 1);
    }
    var ts = document.getElementById('vzts');
    if (ts) ts.textContent = 't = ' + VIZ.t.toFixed(2) + ' s';
  }

  function vizSyncLegend() {
    var el = document.getElementById('vzlegend');
    if (!el) return;
    var s = '', i, b;
    for (i = 0; i < VIZ.balls.length; i++) {
      b = VIZ.balls[i];
      s += '<span class="vzitem"><i style="background:' + b.color + '"></i>' +
        (VIZ.mode === 'flat' ? ('v₀ ' + vizNum(b.v0, 0) + ' m/s') : (vizNum(b.v0, 0) + ' m/s · ' + vizNum(b.ang, 0) + '°')) +
        '</span>';
    }
    el.innerHTML = s;
  }

  function vizUpdateBtns() {
    var b = document.getElementById('vzplay');
    if (!b) return;
    b.textContent = VIZ.playing ? '暂停' : '发射';
  }

  function vizLoop(ts) {
    if (!VIZ.playing) return;
    if (!VIZ.last) VIZ.last = ts;
    var dt = (ts - VIZ.last) / 1000;
    VIZ.last = ts;
    if (dt > 0.2) dt = 0.2;
    VIZ.t += dt * VIZ.speed;
    if (VIZ.t >= VIZ.dur) { VIZ.t = VIZ.dur; VIZ.playing = false; }
    vizDraw();
    vizSyncPanel();
    if (VIZ.playing) VIZ.raf = requestAnimationFrame(vizLoop);
    else { VIZ.raf = 0; vizUpdateBtns(); }
  }

  function vizPause() {
    VIZ.playing = false;
    if (VIZ.raf) { cancelAnimationFrame(VIZ.raf); VIZ.raf = 0; }
    vizUpdateBtns();
  }

  function vizApplyParams() {
    vizPause();
    VIZ.t = 0;
    vizBuild();
    vizSyncLegend();
    vizDraw();
    vizBuildTable();
    vizSyncPanel();
  }

  function vizSegOn(attr, val) {
    var els = document.querySelectorAll('[' + attr + ']'), i, el;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (el.getAttribute(attr) === String(val)) el.classList.add('on');
      else el.classList.remove('on');
    }
  }

  function vizBindAttr(attr, fn) {
    var els = document.querySelectorAll('[' + attr + ']'), i;
    for (i = 0; i < els.length; i++) {
      (function (el) {
        el.addEventListener('click', function () {
          fn(el.getAttribute(attr));
        });
      })(els[i]);
    }
  }

  /* 页面重建之后挂载：绑定控件、首帧绘制 */
  function vizMount() {
    if (S.subject !== 'viz' || S.view !== 'vizpt') return;
    if (!vizCanvas()) return;

    var rv0 = document.getElementById('vzr-v0');
    if (rv0) rv0.addEventListener('input', function () {
      VIZ.v0 = parseFloat(this.value);
      var lab = document.getElementById('vzv-v0');
      if (lab) lab.textContent = VIZ.v0 + ' m/s';
      vizApplyParams();
    });

    var rang = document.getElementById('vzr-ang');
    if (rang) rang.addEventListener('input', function () {
      VIZ.ang = parseFloat(this.value);
      var lab = document.getElementById('vzv-ang');
      if (lab) lab.textContent = VIZ.ang + '°';
      vizApplyParams();
    });

    var rh0 = document.getElementById('vzr-h0');
    if (rh0) rh0.addEventListener('input', function () {
      VIZ.h0 = parseFloat(this.value);
      var lab = document.getElementById('vzv-h0');
      if (lab) lab.textContent = VIZ.h0 + ' m';
      vizApplyParams();
    });

    vizBindAttr('data-vzmode', function (v) {
      VIZ.mode = v;
      vizPause();
      VIZ.t = 0;
      syncHash();
      render();
    });
    vizBindAttr('data-vzg', function (v) {
      VIZ.g = parseFloat(v);
      vizSegOn('data-vzg', v);
      vizApplyParams();
    });
    vizBindAttr('data-vzn', function (v) {
      VIZ.n = parseInt(v, 10);
      vizSegOn('data-vzn', v);
      vizApplyParams();
    });
    vizBindAttr('data-vzvary', function (v) {
      VIZ.vary = v;
      vizSegOn('data-vzvary', v);
      vizApplyParams();
    });
    vizBindAttr('data-vzsp', function (v) {
      VIZ.speed = parseFloat(v);
      vizSegOn('data-vzsp', v);
    });

    var chkSplit = document.getElementById('vzchk-split');
    if (chkSplit) chkSplit.addEventListener('change', function () {
      VIZ.showSplit = this.checked;
      vizDraw();
    });
    var chkTick = document.getElementById('vzchk-tick');
    if (chkTick) chkTick.addEventListener('change', function () {
      VIZ.showTicks = this.checked;
      vizDraw();
    });

    var btnPlay = document.getElementById('vzplay');
    if (btnPlay) btnPlay.addEventListener('click', function () {
      if (VIZ.playing) { vizPause(); return; }
      if (VIZ.t >= VIZ.dur - 0.001) VIZ.t = 0;
      VIZ.playing = true;
      VIZ.last = 0;
      vizUpdateBtns();
      VIZ.raf = requestAnimationFrame(vizLoop);
    });

    var btnReset = document.getElementById('vzreset');
    if (btnReset) btnReset.addEventListener('click', function () {
      vizPause();
      VIZ.t = 0;
      vizDraw();
      vizSyncPanel();
    });

    /* 参数可能在别的页面被改过，进页面时重建一次球组 */
    VIZ.t = 0;
    VIZ.playing = false;
    vizBuild();
    vizSyncLegend();
    vizDraw();
    vizBuildTable();
    vizSyncPanel();
    vizUpdateBtns();
  }

  /* 本地做题统计：完全来自 localStorage 记录，不依赖题库文件 */
  function localQuizStat() {
    var doneP = 0, doneQ = 0, rightQ = 0;
    Object.keys(store.p || {}).forEach(function (id) {
      var p = store.p[id] || {}, a = p.ans || {}, qn = 0, rn = 0;
      Object.keys(a).forEach(function (i) { var e = a[i]; if (e) { qn++; if (e.ok) rn++; } });
      if (qn > 0) doneP++;
      doneQ += qn; rightQ += rn;
    });
    return { doneP: doneP, doneQ: doneQ, rightQ: rightQ, rate: doneQ ? Math.round(rightQ / doneQ * 100) : 0 };
  }

  function renderQuizHome() {
    /* 统计永远来自本地记录（localStorage），不依赖题库文件 —— 做到第几期心里有数 */
    var ls = localQuizStat();
    var ready = KG_LOADED['issues'];
    var totalQ = 0;
    ISSUES.forEach(function (it) { totalQ += (it.items || []).length; });
    var doneQ = ls.doneQ, rightQ = ls.rightQ, rate = ls.rate;
    var qFail = dataAllFailed();

    var cards = '';
    if (ready) {
      if (!ISSUES.length) {
        cards = '<div class="card center muted">还没有内容，等下次推送后刷新本页～</div>';
      } else {
        /* 没做完的浮上来、做完的沉下去（组内新的在前） */
        var issuesOrd = sinkRows(ISSUES, function (it) {
          var p = progOf(it.issue), n = (it.items || []).length, dn = 0;
          for (var i = 0; i < n; i++) if (p.ans[i]) dn++;
          return n > 0 && dn >= n;
        }, function (it) { return it.issue; });
        var qDoneN = issuesOrd.filter(function (r) { return r.done; }).length, qSeen = false;
        cards = issuesOrd.map(function (r) {
          var it = r.x, pre = '';
          if (r.done && !qSeen) { qSeen = true; pre = doneHead(qDoneN, ' 期'); }
          var p = progOf(it.issue), n = (it.items || []).length, dn = 0, rt = 0;
          for (var i = 0; i < n; i++) { var a = p.ans[i]; if (a) { dn++; if (a.ok) rt++; } }
          var pct = n ? Math.round(dn / n * 100) : 0;
          var badge = dn >= n ? '<span class="tag ok">已完成 ' + rt + '/' + n + '</span>'
            : (dn ? '<span class="tag">继续 ' + dn + '/' + n + '</span>' : '<span class="tag gray">未开始</span>');
          return pre + '<button class="issue" data-issue="' + it.issue + '">' +
            '<span class="idx">第<br>' + it.issue + '期</span>' +
            '<span class="meta">' +
            '<h3>' + fmtDate(it.date) + ' · ' + (it.session === 'pm' ? '晚间' : '早间') + '</h3>' +
            '<p>' + h(it.title || '') + '</p>' +
            '<span class="bar"><i style="width:' + pct + '%"></i></span></span>' +
            '<span class="side">' + badge + '<div class="small muted" style="margin-top:6px">' + n + ' 题</div></span>' +
            '</button>';
        }).join('');
      }
    } else if (qFail) {
      cards = '<div class="card center"><div style="margin-bottom:10px">⚠️ 题库数据加载失败（网络原因），你的本地统计不受影响</div><button class="btn grow" data-act="retry-data">🔄 点击重试加载</button></div>';
    } else {
      cards = '<div class="card center muted">⏳ 正在加载往期内容…</div>';
    }

    var wkOpen = isWeekend() && WEEKS.length > 0, exOpen = isWeekend();
    return '<div class="stats">' +
      '<div class="stat"><b>' + (ready ? ISSUES.length : (qFail ? '—' : '…')) + '</b><span>' + (ready ? '已更新期数' : '题库期数') + '</span></div>' +
      '<div class="stat"><b>' + doneQ + (ready ? '/' + totalQ : '') + '</b><span>已答题数</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      '<div class="card small muted" style="margin:0 0 12px">📊 本地进度：已完成 <b>' + ls.doneP + '</b> 期 · <b>' + doneQ + '</b> 题 · 正确率 <b>' + rate + '%</b></div>' +
      '<div class="row" style="gap:10px;margin:0 0 12px">' +
      '<button class="btn ghost grow" data-act="wrong">🧯 错题本 ' + (wDue().length ? '· ' + wDue().length + ' 道待重做' : '') + '</button>' +
      '<button class="btn ' + (exOpen ? 'live ' : 'ghost ') + 'grow" data-act="exam">⏱️ 限时模考' + (exOpen ? ' · 开放中 ✅' : ' · 周末开放') + '</button>' +
      '</div>' +
      '<div class="row" style="margin:0 0 12px">' +
      '<button class="btn ghost grow" data-act="o-open">🧾 常识提纲 · 考点全景</button>' +
      '</div>' +
      '<div class="row" style="margin:0 0 12px">' +
      '<button class="btn ' + (wkOpen ? 'live ' : 'ghost ') + 'grow" data-act="wk">📝 周末测试' + wkHomeTag() + '</button>' +
      '</div>' +
      '<div class="row between" style="margin:0 4px 10px"><span class="small muted">往期内容</span>' +
      '<span class="small muted">点卡片开始刷题</span></div>' + cards +
      '<div class="card small muted" style="text-align:center">考公每天两期：早上 8:00 · 晚上 8:00 各更新一期 · 进度存在本机浏览器</div>';
  }

  function renderVocabHome() {
    var st = vocabStats();
    var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
    var nb = nextBatch(), due = dueWords().length, left = daysLeft();
    var days = batchCount();
    var vbar = modeBarV();
    if (vDir() === 'p') return vbar + renderPhraseHome();

    /* ---- 天列表：🔝待背/待复习（还没背完的）在上，✅已背完（50 词全标过）在下，⏳未发布的按周排在最后 ---- */
    var topB = [], doneB = [], futureB = [];
    for (var b = 1; b <= days; b++) {
      var cb = batchContent(b);
      if (!cb || !(cb.words || []).length) { futureB.push(b); continue; }
      if (vDoneOn(b)) doneB.push(b); else topB.push(b);
    }
    topB.sort(byNewDay); doneB.sort(byNewDay);
    var groups = '';
    if (topB.length) groups += '<div class="wkhead"><span>🔝 待背 / 待复习</span>' +
      '<span class="small muted">' + topB.length + ' 天</span></div>' + topB.map(dayCard).join('');
    if (doneB.length) groups += '<div class="wkhead"><span>✅ 已背完</span>' +
      '<span class="small muted">' + doneB.length + ' 天</span></div>' + doneB.map(dayCard).join('');
    for (var q = 0; q < futureB.length; q += 7) {
      var seg = futureB.slice(q, q + 7), finner = '';
      for (var j = 0; j < seg.length; j++) finner += dayCard(seg[j]);
      groups += '<div class="wkhead"><span>⏳ 待更新</span>' +
        '<span class="small muted">' + fmtDate(vDateOf(seg[0])) + ' – ' + fmtDate(vDateOf(seg[seg.length - 1])) + '</span></div>' + finner;
    }

    var today = ymd(), todayB = 0;
    for (var t = 1; t <= days; t++) if (vDateOf(t) === today) todayB = t;

    return vbar + '<div class="card">' +
      '<div class="between"><div><div class="kptitle">四级核心 2000 词 + 每日精读</div>' +
      '<div class="small muted">每天 50 词 + 1 篇四级风格文章 · ' + days + ' 天走完（' + fmtDate(vDateOf(days)) + '）</div></div>' +
      '<div class="bigpct">' + pct + '%</div></div>' +
      '<span class="bar lg"><i style="width:' + pct + '%"></i></span>' +
      '<div class="vstats">' +
      '<span class="vs ok">认识 ' + st.known + '</span>' +
      '<span class="vs warn">模糊 ' + st.fuzzy + '</span>' +
      '<span class="vs err">不认识 ' + st.no + '</span>' +
      '<span class="vs gray">未学 ' + (st.total - st.done) + '</span></div>' +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      '<button class="btn grow" data-act="learn-next">▶ 继续背（' + fmtDate(vDateOf(nb)) + '）</button>' +
      (todayB && (batchContent(todayB) || {}).article ? '<button class="btn ghost" data-act="read-today">📖 读文章</button>' : '') +
      '<button class="btn ghost" data-act="review">复习' + (due ? ' ' + due : '') + '</button></div>' +
      '<button class="btn block" style="margin-top:10px" data-act="vgroups">📚 分组滚动复习（同词根 / 同前后缀 / 形近 / 近义一组，组固定不变）</button>' +
      '<button class="btn block" style="margin-top:10px" data-act="vhf">🎯 四级高频 300（轻量版 · 6 组 × 50 · 已毕业 ' + hfStats().grad + '/' + (hfStats().total || 300) + '）</button>' +
      '<div class="summary-box small muted" style="margin-top:10px">还剩 ' + left + ' 天到 ' + DEADLINE + ' · 还差 ' + (st.total - st.done) + ' 词 · 每天 50 词</div>' +
      '</div>' +
      '<div class="card small muted">💡 点某一天进去看这天的 50 个词 + 配套文章；点「🔊」听发音；标了「模糊 / 不认识」的词自动进生词本，复习优先考它们。</div>' +
      '<div class="row between" style="margin:0 4px 10px"><span class="small muted">按天排（🔝 待背在前 · ✅ 已背完在后）</span>' +
      '<span class="small muted">共 ' + days + ' 天</span></div>' + groups;
  }

  /* ================= 分组滚动复习（三轮筛选 · ①待复习 → ②已复习 → ③终极复习） ================= */
  /* ① 待复习：初始特征分组，整组背过 1 次即整组进 ②（按组）
     ② 已复习：按组滚动背，单词连续认识满 3 次即进 ③（按单词，点不认识次数清零重攒）
     ③ 终极复习：乱序直接背，背出=毕业移出生词本，背不出=打回 ① 次数清零重新走
     跳组时机：符合条件立即跳（不等到 0 点） */
  function groupWords(gid) {
    var raw = (GROUPS[gid - 1] || { words: [] }).words;
    if (!raw || !raw.length) return raw;
    return raw.map(function (x) {
      var f = findWord(x.w);
      var ph = (WPH && WPH[String(x.w).toLowerCase()]) || [];
      if (!f) return { n: x.n, w: x.w, ph: '', cn: x.cn, eg: '', egCn: '', rel: {}, relCn: {}, forms: {}, phrases: ph };
      return { n: x.n, w: x.w, ph: f.ph || '', cn: f.cn || x.cn,
               eg: f.eg || '', egCn: f.egCn || '',
               rel: f.rel || {}, relCn: f.relCn || {}, forms: f.forms || {},
               phrases: ph };
    });
  }
  function gKey(w) { return String(w).toLowerCase(); }
  function gWordState(k) { return gstate.w[k] || null; }
  function gidOf(k) {
    for (var i = 0; i < GROUPS.length; i++) { var g = GROUPS[i]; for (var j = 0; j < (g.words || []).length; j++) if (gKey(g.words[j].w) === k) return g.g; }
    return 0;
  }
  function groupWordsBy(gid, mode) {
    return groupWords(gid).filter(function (x) {
      var e = gWordState(gKey(x.w));
      if (mode === 2) return e && e.st === 'b';   /* ②：正在滚的词 */
      return !e || e.st === 'a';                   /* ①：没背过 + 打回的词 */
    });
  }
  /* ③ 终极池：乱序取一批（每批 15 词） */
  function lexExact(k) { for (var i = 0; i < LEX.length; i++) if (sbKey(LEX[i].w) === k) return LEX[i]; return null; }
  function groupCWords() { return (gstate.c || []).slice(0, 15).map(function (k) { return lexExact(k); }).filter(Boolean); }
  function groupCLeft() { return (gstate.c || []).length; }

  /* 老数据迁移：旧版 kg_gdone 里背过的组 → 整组进 ②（认识次数从 0 开始滚），只跑一次 */
  function migrateGState() {
    if (gstate.ver >= 1) return;
    var m = {}, used = false;
    try { m = JSON.parse(localStorage.getItem('kg_gdone') || '{}'); } catch (e) { m = {}; }
    Object.keys(m).forEach(function (gid) {
      var g = parseInt(gid, 10);
      if (!(g >= 1 && g <= GROUPS.length)) return;
      groupWords(g).forEach(function (x) {
        var k = gKey(x.w);
        if (!gstate.w[k]) { gstate.w[k] = { g: g, st: 'b', n: 0 }; used = true; }
      });
    });
    gstate.ver = 1;
    gstate.c = gsCList(gstate.w);
    if (used || Object.keys(m).length) saveGState();
  }
  function groupDoneMap() { try { return JSON.parse(localStorage.getItem('kg_gdone') || '{}'); } catch (e) { return {}; } }
  function markGroupDone(gid) { var m = groupDoneMap(); m[gid] = ymd(); try { localStorage.setItem('kg_gdone', JSON.stringify(m)); } catch (e) {} }
  function groupNext(gid) { return (GROUPS.length && gid >= GROUPS.length) ? 1 : gid + 1; }

  /* ---- 三轮主视图：首页=3 个大组别入口，点进大组别看内部列表 ---- */
  function groupColHtml(gcol) {
    if (gcol === 2) {
      /* 排序：已滚遍数少的排上面（一遍没滚过的最上），遍数越多越靠下；同遍数按组号从小到大 */
      var rows2 = [];
      GROUPS.forEach(function (g) {
        var ws = groupWordsBy(g.g, 2);
        if (!ws.length) return;
        var n0 = 0, n1 = 0, n2 = 0;
        ws.forEach(function (x) { var e = gWordState(gKey(x.w)); if ((e.n || 0) >= 2) n2++; else if ((e.n || 0) >= 1) n1++; else n0++; });
        var times = (gstate.gcnt && gstate.gcnt[g.g]) || 0;
        rows2.push({ g: g, ws: ws, n0: n0, n1: n1, n2: n2, times: times });
      });
      rows2.sort(function (a, b) { return (a.times - b.times) || (a.g.g - b.g.g); });
      var col2 = rows2.map(function (r) {
        var g = r.g, ws = r.ws, n0 = r.n0, n1 = r.n1, n2 = r.n2, times = r.times;
        var timesTag = times ? '<span class="small" style="color:#7c3aed;margin-left:6px">已滚' + times + '遍</span>' : '<span class="small muted" style="margin-left:6px">刚进②</span>';
        return '<button class="gcard rolling" data-act="glrn2" data-gid="' + g.g + '">' +
          '<div class="between"><span class="gtag">第 ' + g.g + ' 组</span>' +
          '<span class="small muted">' + ws.length + ' 词' + timesTag + '</span></div>' +
          '<div class="gname">' + h(g.tag) + '</div>' +
          '<div class="glprog small muted">0 次 ' + n0 + ' · 1 次 ' + n1 + ' · 2 次 ' + n2 + '（连对 3 次进 ③）</div></button>';
      });
      return col2.join('') || '<div class="glnone">② 空的 —— 去 ① 背组</div>';
    }
    if (gcol === 3) {
      var cLeft = groupCLeft();
      return cLeft
        ? '<button class="gcard final" data-act="glrn3">' +
          '<div class="between"><span class="gtag">终极池</span><span class="small muted">剩 ' + cLeft + ' 词</span></div>' +
          '<div class="gname">乱序终考 · 背出毕业</div>' +
          '<div class="gprev small muted">每批 15 词 · 认识=毕业，不认识=打回 ①</div></button>'
        : '<div class="glnone">③ 空的 —— ② 里连续认识 3 次的词会进来</div>';
    }
    /* ①：未背过组 + 回炉组（打回的词回到原组） */
    var col1 = [];
    GROUPS.forEach(function (g) {
      var ws = groupWordsBy(g.g, 1);
      if (!ws.length) return;
      var isBack = ws.length < (g.words || []).length;
      var times = (gstate.gcnt && gstate.gcnt[g.g]) || 0;
      var timesTag = times ? '<span class="small" style="color:#7c3aed;margin-left:6px">②已滚' + times + '遍</span>' : '<span class="small muted" style="margin-left:6px">未背过</span>';
      col1.push('<button class="gcard' + (isBack ? ' back' : '') + '" data-act="glrn1" data-gid="' + g.g + '">' +
        '<div class="between"><span class="gtag">第 ' + g.g + ' 组</span>' +
        '<span class="small muted">' + ws.length + ' 词' + (isBack ? ' · 回炉' : '') + timesTag + '</span></div>' +
        '<div class="gname">' + h(g.tag) + '</div>' +
        '<div class="gprev small muted">' + (g.words || []).slice(0, 3).map(function (x) { return h(x.w); }).join(' · ') + ' …</div></button>');
    });
    return col1.join('') || '<div class="glnone">🎉 ① 空的 —— 去 ② 滚熟它们</div>';
  }
  function groupStats() {
    var c1 = 0, c2 = 0, c3 = groupCLeft();
    GROUPS.forEach(function (g) {
      if (groupWordsBy(g.g, 1).length) c1++;
      if (groupWordsBy(g.g, 2).length) c2++;
    });
    return { c1: c1, c2: c2, c3: c3 };
  }
  /* ================= 📦 分块总背（每 50 组一块 · 和 ② 同一套数据） ================= */
  var BLK_SIZE = 50;
  function blkCount() { return Math.ceil(GROUPS.length / BLK_SIZE) || 1; }
  function blkFirst(b) { return (b - 1) * BLK_SIZE + 1; }
  function blkLast(b) { return Math.min(b * BLK_SIZE, GROUPS.length); }
  /* 这一块里所有「还留在②」的词，按组号、组内顺序排列，附带 g=组号 */
  function blkWords(b) {
    var a = blkFirst(b), z = blkLast(b), out = [];
    for (var g = a; g <= z; g++) {
      groupWordsBy(g, 2).forEach(function (x) { x.g = g; out.push(x); });
    }
    return out;
  }
  function blkStat(b) {
    var ws = blkWords(b), n0 = 0, n1 = 0, n2 = 0;
    ws.forEach(function (x) {
      var e = gstate.w[gKey(x.w)] || {}, n = e.n || 0;
      if (n >= 2) n2++; else if (n >= 1) n1++; else n0++;
    });
    return { w: ws.length, n0: n0, n1: n1, n2: n2, passes: ((gstate.bcnt || {})[b] || 0) };
  }
  function blkSnapSave() {
    try {
      sessionStorage.setItem('kg_blk_snap', JSON.stringify({
        blk: S.blk,
        keys: (S.roundWords || []).map(function (x) { return { g: x.g, k: gKey(x.w) }; })
      }));
    } catch (e) {}
  }
  function blkSnapLoad() {
    try { return JSON.parse(sessionStorage.getItem('kg_blk_snap') || 'null'); } catch (e) { return null; }
  }
  function blkRebuild(snap) {
    if (!snap || !snap.keys || !snap.keys.length) return null;
    var out = [];
    snap.keys.forEach(function (p) {
      var w = gWordInGroup(p.g, p.k);
      if (w) { w.g = p.g; out.push(w); }
    });
    return out;
  }
  function goBlkList() {
    S.subject = 'vocab'; S.view = 'blk'; S.gid = null; S.gmode = null;
    syncHash(); render();
  }
  function goBlkLearn(b) {
    if (!GROUPS.length) return goGroups();
    b = Math.min(Math.max(parseInt(b, 10) || 1, 1), blkCount());
    var ws = blkWords(b);
    if (!ws.length) { toast('这一块已经没有还留在②的词了'); return goBlkList(); }
    S.subject = 'vocab'; S.view = 'learn'; S.blk = b; S.gid = null; S.gmode = 4; S.batch = null;
    S.vIdx = 0; S.revealed = false; S.cStat = null;
    S.roundWords = ws; S.roundLen = ws.length; S.roundDone = false;
    blkSnapSave();
    syncHash(); render();
  }
  /* 深链/刷新直接进分块页时，分组数据可能还没加载 —— 先补上再渲染 */
  function ensureGroups(cb) {
    if (GROUPS.length) return true;
    if (KG_LOADED['groups'] || KG_FAILED['groups']) return false;
    showWm('正在加载分组数据…');
    loadDataFiles(['groups'], function () { refreshGlobals(); hideWm(); cb(); }, function () { hideWm(); toast('分组数据加载失败，刷新重试'); cb(); });
    return false;
  }
  function renderBlk() {
    if (!ensureGroups(renderBlk)) { appEl.innerHTML = '<div class="card">正在加载分组数据…</div>'; return; }
    if (!GROUPS.length) { appEl.innerHTML = '<div class="card">分组数据未生成，请稍后重试</div>'; dropFooter(); return; }
    var cards = '';
    for (var b = 1; b <= blkCount(); b++) {
      var st = blkStat(b), a = blkFirst(b), z = blkLast(b);
      var empty = !st.w;
      cards += '<button class="gcard rolling" data-act="blklrn" data-b="' + b + '"' + (empty ? ' style="opacity:.55"' : '') + '>' +
        '<div class="between"><span class="gtag">第 ' + b + ' 块 · 第 ' + a + '–' + z + ' 组</span>' +
        '<span class="small muted">' + st.w + ' 词 · 已背 ' + st.passes + ' 遍</span></div>' +
        '<div class="gname">' + (empty ? '本块已全部进 ③ / 毕业' : '0 次 ' + st.n0 + ' · 1 次 ' + st.n1 + ' · 2 次 ' + st.n2) + '</div>' +
        '<div class="glprog small muted">' + (empty ? '没有还留在 ② 的词了' : '这一块里还留在 ② 的词 · 点进去一块一次过完') + '</div></button>';
    }
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vgroups">‹</button>' +
      '<span class="grow">📦 分块总背</span><span class="count">' + blkCount() + ' 块</span></div>' +
      '<div class="card gltip"><span>每 50 组一块，只列<b>还留在 ②</b>的词（斩掉的、进 ③ 的都不出现）。过词规则和 ② 完全一样：认识 +1，攒满 3 次进 ③；不认识清零；⚡斩毕业。<b>不改组遍数</b>，只记「本块背了几遍」。</span></div>' +
      cards;
    dropFooter();
  }
  function renderBlkDone() {
    if (!ensureGroups(renderBlkDone)) { appEl.innerHTML = '<div class="card">正在加载分组数据…</div>'; return; }
    var b = S.blk || 1, st = blkStat(b), a = blkFirst(b), z = blkLast(b);
    var ws = blkWords(b), byG = {}, order = [];
    ws.forEach(function (x) { if (!byG[x.g]) { byG[x.g] = []; order.push(x.g); } byG[x.g].push(x); });
    var list = '';
    order.forEach(function (g) {
      var gs = byG[g];
      list += '<div class="block-title">第 ' + g + ' 组 · ' + h(((GROUPS[g - 1] || {}).tag || '')) + '（' + gs.length + ' 词）</div>';
      list += gs.map(function (x) {
        var n = ((gstate.w[gKey(x.w)] || {}).n) || 0;
        var cls = n >= 2 ? 'ok' : (n >= 1 ? 'warn' : 'err');
        return '<div class="wrow"><b class="sayw" data-act="syn-say" data-w="' + h(x.w) + '">' + h(x.w) + '</b>' +
          (x.ph ? '<span class="small muted">/' + h(x.ph) + '/</span>' : '') +
          '<span class="small muted" style="flex:1;text-align:right;margin-right:8px">' + h(String(x.cn || '').slice(0, 22)) + '</span>' +
          '<span class="wdot ' + cls + '">认识 ' + n + ' 次</span></div>';
      }).join('');
    });
    var head = '<div class="card"><div class="score">' +
      '<div class="verdict">✅ 第 ' + b + ' 块过完（第 ' + a + '–' + z + ' 组）· 本块已背 ' + st.passes + ' 遍</div>' +
      '<div class="small muted">还留在 ②：' + st.w + ' 词 · 0 次 ' + st.n0 + ' · 1 次 ' + st.n1 + ' · 2 次 ' + st.n2 + '（再过一遍，2 次的就进 ③）</div>' +
      '</div></div>';
    var listCard = st.w
      ? '<div class="card" style="margin-bottom:14px"><div class="block-title">📋 本块仍留在 ② 的单词（按组号列，系统性再背一遍）</div>' + list + '</div>'
      : '<div class="card"><div class="block-title">🎉 本块已经全部进 ③ / 毕业，没有留在 ② 的词了</div></div>';
    var nextB = (b >= blkCount()) ? 1 : b + 1;
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vblk">‹</button>' +
      '<span class="grow small muted">📦 第 ' + b + ' 块</span></div>' + head + listCard +
      '<div style="height:90px"></div>' +
      '<div style="position:fixed;bottom:0;left:0;right:0;background:#fff;padding:12px 16px;border-top:1px solid #e9edf7;z-index:99;box-shadow:0 -2px 10px rgba(0,0,0,.06)"><div class="row" style="gap:10px">' +
      '<button class="btn ghost grow" data-act="vblk">📋 分块总背</button>' +
      (st.w ? '<button class="btn ghost grow" data-act="blklrn" data-b="' + b + '">再背本块</button>' : '') +
      '<button class="btn grow" data-act="blklrn" data-b="' + nextB + '">下一块 →</button></div></div>';
    dropFooter();
  }
  /* ================= 🎯 四级高频 300（轻量版 · 6 组 × 50） =================
     独立记账：不读写 gstate / gcnt / bcnt，和 2000 词滚动复习互不影响。
     ① 待背：整组 50 词过一遍 → ② 滚动：连续认识 3 次 → ③ 终极；③ 背出即毕业，背不出打回。 */
  function hfWordList(g) { return ((HF300[g - 1] || {}).words || []); }
  function hfKey(w) { return String(w || '').toLowerCase(); }
  function hfSave() { try { localStorage.setItem(lsKey('kg_hf300_v2'), JSON.stringify(hfState)); } catch (e) {} }
  function hfStatOf(w) { return hfState.w[hfKey(w)] || {}; }
  function hfGState(g) {
    if (!hfState.g) hfState.g = {};
    if (!hfState.g[g]) hfState.g[g] = { pass: 0 };
    return hfState.g[g];
  }
  function hfAllWords() {
    var out = [];
    HF300.forEach(function (g) { (g.words || []).forEach(function (x) { out.push(x); }); });
    return out;
  }
  function hfStats() {
    var total = 0, grad = 0, review = 0, fin = 0, wait = 0;
    hfAllWords().forEach(function (x) {
      total++; var s = hfStatOf(x.w).st || 'a';
      if (s === 'd') grad++; else if (s === 'c') fin++; else if (s === 'b') review++; else wait++;
    });
    return { total: total, known: grad, grad: grad, review: review, fin: fin, wait: wait, unk: wait, left: wait };
  }
  function hfGroupKnown(g) {
    var n = 0;
    hfWordList(g).forEach(function (x) { if ((hfStatOf(x.w).st || 'a') === 'd') n++; });
    return n;
  }
  function hfGroupOf(w) {
    var k = hfKey(w), g = 0;
    HF300.forEach(function (grp) { (grp.words || []).forEach(function (x) { if (hfKey(x.w) === k) g = grp.g; }); });
    return g;
  }
  function hfGroupCounts(g) {
    var c = { wait: 0, roll: 0, fin: 0, grad: 0 };
    hfWordList(g).forEach(function (x) {
      var s = hfStatOf(x.w).st || 'a';
      if (s === 'd') c.grad++; else if (s === 'c') c.fin++; else if (s === 'b') c.roll++; else c.wait++;
    });
    return c;
  }
  function hfGroupStage(g) {
    var ws = hfWordList(g), c = hfGroupCounts(g);
    if (ws.length && c.grad === ws.length) return 4;
    if (c.wait + c.roll === 0 && c.fin > 0) return 3;
    return hfGState(g).pass > 0 ? 2 : 1;
  }
  function hfFinalWords() {
    var out = [];
    hfAllWords().forEach(function (x) { if ((hfStatOf(x.w).st || 'a') === 'c') out.push(x); });
    return out;
  }
  function hfShuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function hfSnapSave() {
    try { sessionStorage.setItem('kg_hf_snap', JSON.stringify({ g: S.hfG, mode: S.hfMode, keys: S.hfKeys || [], idx: S.hfIdx || 0 })); } catch (e) {}
  }
  function hfSnapLoad() {
    try { var x = JSON.parse(sessionStorage.getItem('kg_hf_snap') || 'null'); return (x && x.keys && x.keys.length) ? x : null; } catch (e) { return null; }
  }
  function hfQueue() {
    var keys = S.hfKeys || [], byKey = {}, out = [];
    hfAllWords().forEach(function (x) { byKey[hfKey(x.w)] = x; });
    keys.forEach(function (k) { if (byKey[k]) out.push(byKey[k]); });
    return out;
  }
  function hfQueueFor(g, mode) {
    var ws = hfWordList(g);
    var keys = ws.filter(function (x) {
      var s = hfStatOf(x.w).st || 'a';
      if (mode === 3) return s === 'c';
      return !(s === 'c' || s === 'd');
    }).map(function (x) { return hfKey(x.w); });
    return keys;
  }
  function goHfList() {
    S.subject = 'vocab'; S.view = 'hf'; S.hfG = null; S.hfMode = null; S.hfKeys = null; syncHash(); render();
  }
  function goHfLearn(g, mode) {
    if (!HF300.length) { toast('词库还在加载'); return; }
    g = Math.min(Math.max(parseInt(g, 10) || 1, 1), HF300.length || 6);
    var stage = hfGroupStage(g);
    var auto = stage === 2 ? 2 : (stage === 3 ? 3 : 1);
    mode = (mode === 2 || mode === 3) ? mode : auto;
    S.subject = 'vocab'; S.view = 'hflearn'; S.hfG = g; S.hfMode = mode;
    S.hfKeys = hfQueueFor(g, mode);
    if (mode === 3) S.hfKeys = hfShuffle(S.hfKeys);
    if (!S.hfKeys.length) {
      if (stage === 4) { toast('本组已全部毕业 🎓'); return goHfList(); }
      if (mode !== 3 && hfFinalWords().length) { toast('本组都进 ③ 终极了，转去终极复习'); return goHfFinal(); }
      toast('本组暂无待背的词'); return goHfList();
    }
    S.hfIdx = 0; S.revealed = false; S.hfRoundDone = false;
    hfSnapSave(); syncHash(); render();
  }
  function goHfFinal() {
    var ws = hfFinalWords();
    if (!ws.length) { toast('③ 终极池还是空的：先把词连续认识 3 次'); return; }
    S.subject = 'vocab'; S.view = 'hflearn'; S.hfG = 0; S.hfMode = 3;
    S.hfKeys = hfShuffle(ws.map(function (x) { return hfKey(x.w); })); S.hfIdx = 0; S.revealed = false; S.hfRoundDone = false;
    hfSnapSave(); syncHash(); render();
  }
  function hfResetAll() {
    var st = hfStats(), anyPass = false;
    Object.keys(hfState.g || {}).forEach(function (k) { if ((hfState.g[k] || {}).pass) anyPass = true; });
    if (!st.grad && !st.review && !st.fin && !anyPass) { toast('现在就是全空，直接从第 1 组开始背就行'); return goHfList(); }
    if (!window.confirm('把「四级高频 300」全部重置？\n\n当前进度：已毕业 ' + st.grad + ' · 滚动中 ' + st.review + ' · ③ 待考 ' + st.fin + ' · 待背 ' + st.wait +
      '\n\n重置后这些进度和「每组滚过几遍」全部清零，从第 1 组 ① 待背重新开始。\n只影响这一块，2000 词、错词本、词库都不动。')) return;
    hfState = { w: {}, g: {} };
    try { localStorage.removeItem(lsKey('kg_hf300_v2')); } catch (e) {}
    hfSave();
    try { sessionStorage.removeItem('kg_hf_snap'); } catch (e) {}
    S.hfG = null; S.hfMode = null; S.hfKeys = null; S.hfIdx = 0; S.hfRoundDone = false; S.revealed = false;
    renderHf();
    toast('已全部重置，从第 1 组重新开始 ✅');
  }
  function renderHf() {
    var st = hfStats(), cN = hfFinalWords().length;
    var pct = st.total ? Math.round(st.grad / st.total * 100) : 0;
    var cards = HF300.map(function (g) {
      var ws = g.words || [], c = hfGroupCounts(g.g), stage = hfGroupStage(g.g);
      var tag = stage === 4 ? '🎓 已毕业' : (stage === 3 ? '③ 待终极' : (stage === 2 ? '② 滚动中' : '① 待背'));
      var sub = stage === 4 ? '50 词已全部毕业'
        : (stage === 3 ? ('本组 ' + c.fin + ' 词已进 ③，点进去终极复习')
        : (stage === 2 ? ('还剩 ' + (c.wait + c.roll) + ' 词，连认 3 次就进 ③') : '点进去过一遍 50 词'));
      var m = stage === 4 ? 1 : (stage === 3 ? 3 : (stage === 2 ? 2 : 1));
      return '<button class="gcard" data-act="hflrn" data-g="' + g.g + '" data-m="' + m + '">' +
        '<div class="between"><span class="gtag">' + tag + ' · 第 ' + g.g + ' 组</span>' +
        '<span class="small muted">毕业 ' + c.grad + '/' + ws.length + ' · ③ ' + c.fin + '</span></div>' +
        '<div class="gprev small muted">' + ws.slice(0, 3).map(function (x) { return h(x.w); }).join(' · ') + ' …</div>' +
        '<div class="small muted" style="margin-top:4px">' + sub + ' →</div></button>';
    }).join('');
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="tab-vocab">‹</button>' +
      '<span class="grow">🎯 四级高频 300</span><span class="count">' + st.grad + ' / ' + st.total + '</span></div>' +
      '<div class="card"><div class="kptitle">真题高频 · 轻量版</div>' +
      '<div class="small muted">6 组 × 50 词 · 每词 1 句近年四级真题 · 例句点词可查 · 独立记账</div>' +
      '<span class="bar lg" style="margin-top:10px"><i style="width:' + pct + '%"></i></span>' +
      '<div class="vstats"><span class="vs ok">已毕业 ' + st.grad + '</span>' +
      '<span class="vs warn">滚动中 ' + st.review + '</span>' +
      '<span class="vs warn">③待考 ' + st.fin + '</span>' +
      '<span class="vs gray">待背 ' + st.wait + '</span></div></div>' +
      '<div class="card gltip"><span><b>① 待背</b> 整组过一遍 → <b>② 滚动</b> 连续认识 3 次进 ③ → <b>③ 终极</b> 背出毕业，背不出打回。例句里的生词直接点，能查义、发音、进完整学习。</span></div>' +
      (cN ? '<button class="btn block" style="margin-bottom:12px" data-act="hffinal">③ 终极复习 · 乱序考 ' + cN + ' 词 →</button>' : '') +
      '<div class="wkhead"><span>6 组 · 每组 50 词</span><span class="small muted">点一组开始</span></div>' + cards +
      '<div class="card small muted" style="margin-top:14px">' +
      '<button class="btn ghost ghost-danger block" data-act="hfreset">↺ 重置这 300 词（从头再背）</button>' +
      '<div style="margin-top:8px">只清这一块的记录：已毕业、滚动中、③ 待考、每组滚过几遍全部归零，重新从第 1 组 ① 待背开始。词库和其他模块都不动。</div></div>';
    dropFooter();
  }
  function hfRelRow(k, cls, arr, mainWord) {
    if (!arr || !arr.length) return '';
    var MC = '';
    return '<div class="relrow"><span class="relk ' + cls + '">' + k + '</span><span class="relv">' +
      arr.map(function (x) {
        var cn = ''; try { var lw = lexWord(x); if (lw) cn = lw.cn || ''; } catch (e) {}
        var s = h(x); if (cn) s += '（' + h(cn) + '）';
        return s;
      }).join('、') + '</span></div>';
  }
  function hfExampleHtml(w) {
    var eg = w.eg || [];
    if (!eg.length) return '<div class="small muted">例句暂缺</div>';
    return eg.map(function (e, i) {
      return '<div class="wtag" style="margin-bottom:10px">' + wdWrap(e.s) +
        (e.tr ? '<div class="hf-tr">' + h(e.tr) + '</div>' : '') +
        '<div class="small muted" style="margin-top:3px">— ' + h(e.src || '四级真题') + ' · 真题例句</div></div>';
    }).join('');
  }
  function renderHfLearn() {
    var q = hfQueue();
    if (!q.length) return goHfList();
    if (S.hfIdx >= q.length) { S.view = 'hfdone'; syncHash(); render(); return; }
    var w = q[S.hfIdx], mode = S.hfMode || 1, g = S.hfG || 1;
    var head = mode === 3 ? '③ 终极复习' : ('第 ' + g + ' 组 · ' + (mode === 2 ? '② 滚动' : '① 待背'));
    var tag = mode === 3 ? '③ 终极 · 乱序' : ('第 ' + g + ' 组 / 共 6 组');
    var rel = w.rel || {}, forms = w.forms || {};
    var relHtml = hfRelRow('近义', 'syn', rel.syn, w.w) + hfRelRow('反义', 'ant', rel.ant, w.w);
    var formsHtml = hfRelRow('名词', 'form', forms.n) + hfRelRow('动词', 'form', forms.v) +
      hfRelRow('形容词', 'form', forms.adj) + hfRelRow('副词', 'form', forms.adv) + hfRelRow('复数', 'form', forms.pl);
    var detail = '<div class="wblock"><div class="relk eg">真题例句 · 点生词可查</div>' + hfExampleHtml(w) + '</div>';
    if (S.revealed) {
      detail += '<div class="wcn" style="margin-top:4px">' + h(w.cn || '—') + '</div>' +
        (relHtml ? '<div class="wblock"><div class="relk">联想 · 同义 / 反义</div>' + relHtml + '</div>' : '') +
        (formsHtml ? '<div class="wblock"><div class="relk">词形变化</div>' + formsHtml + '</div>' : '') +
        z2eHintHtml(w);
    } else {
      detail += '<div class="hint-tap" data-act="hfreveal">先读 1 句真题，再点这里看释义和联想 ↗</div>';
    }
    var card = '<div class="card learncard"><div class="between"><span class="small muted">' + tag + '</span>' +
      '<button class="iconbtn" data-act="syn-say" data-w="' + h(w.w) + '">🔊</button></div>' +
      '<div class="bigword">' + h(w.w) + '</div>' +
      (w.ph ? '<div class="ph">/' + h(w.ph) + '/</div>' : '') + detail + '</div>';
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vhf">‹</button>' +
      '<span class="grow">' + head + '</span><span class="count">' + (S.hfIdx + 1) + ' / ' + q.length + '</span></div>' + card +
      '<div style="height:100px"></div>';
    var f = document.querySelector('.footer');
    if (!f) { f = document.createElement('div'); f.className = 'footer'; document.body.appendChild(f); }
    f.innerHTML = '<div class="inner">' + (S.revealed
      ? '<div class="markrow">' +
        '<button class="mbtn err" data-hfmark="0">不认识</button>' +
        '<button class="mbtn" style="background:#7c3aed;color:#fff" data-hfmark="3">⚡斩</button>' +
        '<button class="mbtn ok" data-hfmark="1">认识</button></div>'
      : '<button class="btn lg block" data-act="hfreveal">看释义 / 联想</button>') + '</div>';
  }
  function renderHfDone() {
    var q = hfQueue(), mode = S.hfMode || 1, g = S.hfG || 1;
    var grad = 0, fin = 0, rows = '';
    q.forEach(function (x) {
      var st = hfStatOf(x.w).st || 'a', cls = st === 'd' ? 'ok' : (st === 'c' ? 'warn' : (st === 'b' ? 'warn' : 'err'));
      var tag = st === 'd' ? '已毕业' : (st === 'c' ? '③ 待终极' : (st === 'b' ? '滚动中' : '待复习'));
      if (st === 'd') grad++;
      if (st === 'c') fin++;
      rows += '<div class="wrow"><b class="sayw" data-act="syn-say" data-w="' + h(x.w) + '">' + h(x.w) + '</b>' +
        '<span class="small muted" style="flex:1;text-align:right;margin-right:8px">' + h(String(x.cn || '').slice(0, 22)) + '</span>' +
        '<span class="wdot ' + cls + '">' + tag + '</span></div>';
    });
    var cN = hfFinalWords().length;
    var title = mode === 3 ? '🏁 终极复习这一轮结束' : ('✅ 第 ' + g + ' 组这一遍过完');
    var sub = mode === 3 ? ('本轮毕业 ' + grad + ' / ' + q.length + ' 词')
      : ('本轮已毕业 ' + grad + ' 词，新进 ③ 终极 ' + fin + ' 词（本轮共 ' + q.length + ' 词）');
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vhf">‹</button><span class="grow">' + title + '</span></div>' +
      '<div class="card"><div class="score"><div class="verdict">' + title + '</div>' +
      '<div class="small muted">' + sub + '</div></div></div>' +
      '<div class="card"><div class="block-title">本轮单词</div>' + rows + '</div>' +
      '<div style="height:90px"></div>' +
      '<div style="position:fixed;bottom:0;left:0;right:0;background:#fff;padding:12px 16px;border-top:1px solid #e9edf7;z-index:99;box-shadow:0 -2px 10px rgba(0,0,0,.06)">' +
      (mode !== 3 && cN ? '<button class="btn block" style="margin-bottom:10px" data-act="hffinal">③ 终极复习 · 乱序考 ' + cN + ' 词 →</button>' : '') +
      '<div class="row" style="gap:10px">' +
      '<button class="btn ghost grow" data-act="vhf">📋 返回列表</button>' +
      (mode === 3 ? '<button class="btn grow" data-act="hffinal">再来一轮</button>'
        : '<button class="btn ghost grow" data-act="hfagain" data-g="' + g + '">再滚一遍</button>' +
          '<button class="btn grow" data-act="hfnext" data-g="' + g + '">下一组 →</button>') + '</div></div>';
    dropFooter();
  }
  function hfMark(m) {
    var q = hfQueue(), w = q[S.hfIdx];
    if (!w) return;
    var k = hfKey(w.w), old = hfStatOf(w.w), st = old.st || 'a', n = old.n || 0, mode = S.hfMode || 1;
    if (m === 3) { st = 'd'; n = 0; }
    else if (m === 0) { n = 0; st = (mode === 3 ? 'a' : (st === 'd' ? 'd' : (st === 'c' ? 'b' : (st === 'b' ? 'b' : 'a')))); }
    else if (mode === 3) { st = 'd'; n = 0; }
    else if (mode === 2) { n++; if (n >= 3) { st = 'c'; n = 3; toast('连续认识 3 次 ✅ 进入 ③ 终极'); } else { st = 'b'; toast('认识 +1（' + n + '/3）'); } }
    else { st = 'b'; n = 0; }
    hfState.w[k] = { st: st, n: n, t: Date.now() };
    if (mode === 3 && m === 0) { var bg = hfGroupOf(w.w); if (bg) { hfGState(bg).pass = 0; } }
    hfSave();
    S.revealed = false;
    if (S.hfIdx >= q.length - 1) {
      if (mode !== 3 && S.hfG && !S.hfRoundDone) {
        var gs = hfGState(S.hfG); gs.pass = Math.max(1, (gs.pass || 0) + 1); hfSave(); S.hfRoundDone = true;
      }
      S.view = 'hfdone'; syncHash(); render(); return;
    }
    S.hfIdx++; hfSnapSave(); syncHash(); render();
  }
  function renderGroups() {
    if (!GROUPS.length) { appEl.innerHTML = '<div class="card">分组数据未生成，请稍后重试</div>'; dropFooter(); return; }
    var total = 0, grad = 0;
    GROUPS.forEach(function (g) { total += (g.words || []).length; });
    Object.keys(gstate.w).forEach(function (k) { if (gstate.w[k].st === 'd') grad++; });
    var st = groupStats();
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow">📚 滚动复习</span><span class="count">毕业 ' + grad + ' / ' + total + '</span></div>' +
      '<div class="card gltip"><span>三轮筛选：<b>①整组背过 1 次 → ②连续认识 3 次 → ③背出毕业</b>；不认识打回 ①，立即生效不隔夜。</span></div>' +
      '<div class="row" style="gap:8px;margin-bottom:12px">' +
      '<button class="btn ghost grow" data-act="gsync">🔄 强制全量同步（三端不对时点这个）</button></div>' +
      '<div class="glbigs">' +
      '<button class="glbig b1" data-act="glcol1"><span class="gnum">' + st.c1 + '</span><span class="gtit">① 待复习</span>' +
      '<span class="gsub">初学 · 整组过一遍进 ② · 共 ' + st.c1 + ' 组待背</span><span class="gmore">点开看全部未背小组 →</span></button>' +
      '<button class="glbig b2" data-act="glcol2"><span class="gnum">' + st.c2 + '</span><span class="gtit">② 已复习</span>' +
      '<span class="gsub">滚动背 · 连对 3 次进 ③ · 共 ' + st.c2 + ' 组在滚</span><span class="gmore">点开看滚动中的组 →</span></button>' +
      '<button class="glbig b3" data-act="glcol3"><span class="gnum">' + st.c3 + '</span><span class="gtit">③ 终极复习</span>' +
      '<span class="gsub">乱序终考 · 背出毕业 · 剩 ' + st.c3 + ' 词</span><span class="gmore">点开终极池 →</span></button>' +
      '</div>' +
      '<button class="card" data-act="vsyn" style="display:block;width:100%;text-align:left;margin-top:2px">' +
      '<div class="between"><span class="tag">🔗 一意多词</span><span class="small muted">' + SYN.length + ' 个义群</span></div>' +
      '<div class="gname" style="margin-top:6px">一个中文意思 → 一串英文单词</div>' +
      '<div class="small muted" style="margin-top:2px">把词库里意思相近的词串起来看，纯浏览加强 · 不影响 ①②③ 任何计数</div></button>' +
      (function () {
        var blkW = 0, blkP = 0;
        for (var b = 1; b <= blkCount(); b++) { var bs = blkStat(b); blkW += bs.w; blkP += bs.passes; }
        return '<button class="card" data-act="vblk" style="display:block;width:100%;text-align:left;margin-top:8px">' +
          '<div class="between"><span class="tag">📦 分块总背</span><span class="small muted">' + blkCount() + ' 块 · 还在② ' + blkW + ' 词</span></div>' +
          '<div class="gname" style="margin-top:6px">每 50 组一块，换种方式把②过一遍</div>' +
          '<div class="small muted" style="margin-top:2px">整块一次过完，再列出来二刷 · 认识次数直接进②那套数据</div></button>';
      })();
    dropFooter();
  }
  function renderGroupList() {
    if (!GROUPS.length) { appEl.innerHTML = '<div class="card">分组数据未生成，请稍后重试</div>'; dropFooter(); return; }
    var gcol = S.gcol === 2 ? 2 : (S.gcol === 3 ? 3 : 1);
    var heads = { 1: ['① 待复习', '初学 · 整组过一遍进 ②'], 2: ['② 已复习', '滚动背 · 连对 3 次进 ③'], 3: ['③ 终极复习', '乱序终考 · 背出毕业'] };
    var total = 0, grad = 0;
    GROUPS.forEach(function (g) { total += (g.words || []).length; });
    Object.keys(gstate.w).forEach(function (k) { if (gstate.w[k].st === 'd') grad++; });
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vgroups">‹</button>' +
      '<span class="grow">' + heads[gcol][0] + '</span><span class="count">毕业 ' + grad + ' / ' + total + '</span></div>' +
      '<div class="gllist g' + gcol + '"><div class="glhead">' + heads[gcol][0] + '<span class="small muted">' + heads[gcol][1] + '</span></div>' +
      groupColHtml(gcol) + '</div>';
    dropFooter();
  }

  /* ================= 🔗 一意多词（近义词义群 · 纯浏览，不参与复习计数） ================= */
  var POS_CN = { adj: '形容词', adv: '副词', n: '名词', v: '动词', prep: '介词', conj: '连词', pron: '代词', num: '数词', int: '感叹词', x: '其他' };
  function synOfWord() { return S.synQ ? String(S.synQ).trim().toLowerCase() : ''; }
  function synHit(c, q) {
    if (!q) return true;
    if (String(c.t).toLowerCase().indexOf(q) >= 0) return true;
    if (POS_CN[c.p] && POS_CN[c.p].indexOf(q) >= 0) return true;
    for (var i = 0; i < c.w.length; i++) {
      var x = c.w[i];
      if (String(x.w).toLowerCase().indexOf(q) >= 0) return true;
      if (x.cn && String(x.cn).toLowerCase().indexOf(q) >= 0) return true;
    }
    return false;
  }
  function synList() {
    var q = synOfWord(), out = [];
    for (var i = 0; i < SYN.length; i++) {
      var c = SYN[i];
      if (S.synMin3 && c.n < 3) continue;
      if (!synHit(c, q)) continue;
      out.push(c);
    }
    if (S.synSort === 'az') out = out.slice().sort(function (a, b) { return (a.t < b.t ? -1 : (a.t > b.t ? 1 : 0)); });
    return out;
  }
  function synWordRow(x) {
    return '<div class="wrow" style="padding:5px 0">' +
      '<b class="sayw" data-act="syn-say" data-w="' + h(x.w) + '" title="点一下读单词">' + h(x.w) + '</b>' +
      (x.ph ? '<span class="small muted" style="margin-left:6px">/' + h(x.ph) + '/</span>' : '') +
      '<span class="small muted" style="flex:1;text-align:right;margin-left:8px">' + h(String(x.cn || '').slice(0, 26)) + '</span>' +
      (x.in ? '' : '<span class="tag gray" style="margin-left:6px">扩展</span>') +
      '</div>';
  }
  function synCard(c) {
    return '<div class="card" style="margin-bottom:10px">' +
      '<div class="between" style="margin-bottom:4px"><span class="gname">' + h(POS_CN[c.p] || '') + ' · ' + h(c.t) + '</span>' +
      '<span class="small muted">' + c.n + ' 词</span></div>' +
      c.w.map(synWordRow).join('') + '</div>';
  }
  function synResHtml() {
    var list = synList(), pageSize = 20, show = Math.max(1, S.synPage) * pageSize;
    if (!list.length) return '<div class="card small muted">没有匹配的义群，换个中文或英文关键词试试。</div>';
    var html = '<div class="card small muted" style="margin-bottom:10px">共 <b>' + list.length + '</b> 个义群 · 点单词可发音；标「扩展」的是词库外的近义词</div>';
    html += list.slice(0, show).map(synCard).join('');
    if (list.length > show) {
      html += '<button class="btn ghost" data-act="syn-more" style="width:100%;margin-top:2px">显示更多（还剩 ' + (list.length - show) + ' 个义群）</button>';
    }
    return html;
  }
  function renderSyn() {
    if (!SYN.length) { appEl.innerHTML = '<div class="card">义群数据未生成或加载失败，刷新重试</div>'; dropFooter(); return; }
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vgroups">‹</button>' +
      '<span class="grow">🔗 一意多词</span><span class="count">' + SYN.length + ' 群</span></div>' +
      '<div class="card gltip"><span>同一个中文意思下的一串英文单词：<b>点单词听发音</b>，扫一眼就能把近义词串起来。</span></div>' +
      '<div class="row" style="gap:8px;margin-bottom:10px">' +
      '<input class="osearch" data-synq autocomplete="off" placeholder="搜中文/英文，如 范围、useful" value="' + h(S.synQ) + '">' +
      '</div>' +
      '<div class="row" style="gap:8px;margin-bottom:12px">' +
      '<button class="btn ghost grow' + (S.synMin3 ? '' : '') + '" data-act="syn-min">' + (S.synMin3 ? '✓ 只看 3 词以上' : '只看 3 词以上') + '</button>' +
      '<button class="btn ghost grow" data-act="syn-sort">' + (S.synSort === 'az' ? '排序：A→Z' : '排序：词数多→少') + '</button></div>' +
      '<div id="synRes">' + synResHtml() + '</div>';
    dropFooter();
  }

  function vDateOf(b) {
    var c = batchContent(b);
    if (c && c.date) return c.date;
    var d = new Date(VBATCH_START + 'T00:00:00');
    d.setDate(d.getDate() + (b - 1));
    return ymd(d);
  }
  function vDowOf(b) { return '周' + DOWS[new Date(vDateOf(b) + 'T00:00:00').getDay()]; }

  function dayCard(b) {
    var ws = batchWords(b), dn = 0;
    for (var i = 0; i < ws.length; i++) if (lvlOf(ws[i].w) !== null) dn++;
    var bp = ws.length ? Math.round(dn / ws.length * 100) : 0;
    var c = batchContent(b), hasArt = !!(c && c.article);
    var ds = vDateOf(b), isToday = ds === ymd();
    var tag = dn >= ws.length ? '<span class="tag ok">背完了</span>'
      : (dn ? '<span class="tag">' + dn + '/' + ws.length + '</span>'
        : (c ? '<span class="tag gray">未开始</span>' : '<span class="tag gray">待更新</span>'));
    return '<button class="issue' + (dn >= ws.length ? ' done' : '') + (isToday ? ' nowday' : '') + '" data-dayno="' + b + '">' +
      '<span class="idx"><b>' + ds.slice(8) + '</b>' + ds.slice(5, 7) + '月</span>' +
      '<span class="meta"><h3>' + ds.slice(5, 7).replace(/^0/, '') + '月' + ds.slice(8).replace(/^0/, '') + '日 ' + vDowOf(b) + (isToday ? ' · 今天' : '') + '</h3>' +
      '<p class="small muted">' + (hasArt ? '📖 ' + h((c.article.title || '').slice(0, 26)) : '文章待更新') + '</p>' +
      '<span class="bar"><i style="width:' + bp + '%"></i></span></span>' +
      '<span class="side">' + tag + '<div class="small muted" style="margin-top:6px">50 词' + (hasArt ? ' + 文章' : '') + '</div></span>' +
      '</button>';
  }

  /* 某天「背完」的日期（YYYY-MM-DD）；没背完返回 null。
     用这批词最后一次标记的时间推算，没有时间戳就退回这天自己的日期。 */
  function vDoneOn(b) {
    var ws = batchWords(b), mx = 0;
    if (!ws.length) return null;
    for (var i = 0; i < ws.length; i++) {
      if (lvlOf(ws[i].w) === null) return null;
      var t = (vstore.t || {})[String(ws[i].w).toLowerCase()] || 0;
      if (t > mx) mx = t;
    }
    return mx ? ymd(new Date(mx)) : vDateOf(b);
  }
  /* 新的在前 */
  function byNewDay(a, b) { var x = vDateOf(a), y = vDateOf(b); return x === y ? 0 : (x > y ? -1 : 1); }

  /* ---- 某一天：词表 + 文章入口 ---- */
  function renderDay() {
    var b = S.batch, ws = mergeWords(b), c = batchContent(b), ds = vDateOf(b);
    var dn = 0;
    for (var i = 0; i < ws.length; i++) if (lvlOf(ws[i].w) !== null) dn++;
    var pct = ws.length ? Math.round(dn / ws.length * 100) : 0;
    var isToday = ds === ymd();

    var rows = ws.map(function (x, i) {
      var lv = lvlOf(x.w);
      var cls = lv === 2 ? 'ok' : (lv === 1 ? 'warn' : (lv === 0 ? 'err' : 'gray'));
      var txt = lv === null ? '未学' : ['不认识', '模糊', '认识'][lv];
      return '<div class="wrow dayrow" data-batch="' + b + '" data-wi="' + i + '">' +
        '<div class="daymain"><b>' + h(x.w) + '</b>' +
        '<span class="small muted">' + h(String(x.cn || '').slice(0, 18)) + '</span>' +
        '<span class="wdot ' + cls + '">' + txt + '</span></div>' +
        (x.eg ? '<div class="dayeg">' + wdWrap(x.eg) + (x.egCn ? '<span class="degecn">' + h(x.egCn) + '</span>' : '') + '</div>' : '') +
        '</div>';
    }).join('');

    appEl.innerHTML = '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="tab-vocab">‹</button>' +
      '<span class="grow small"><b>' + fmtDate(ds) + ' ' + vDowOf(b) + (isToday ? ' · 今天' : '') + '</b>' +      '<div class="muted" style="font-size:12px">第 ' + b + ' 天 / 共 ' + batchCount() + ' 天 · 50 词' + (c && c.article ? ' + 1 篇阅读' : '') + '</div></span>' +
      '<span class="small muted">' + dn + '/50</span></div>' +
      '<div class="card">' + (c ? '' : '<div class="warnbox">⏳ 这一天的<b>例句 / 拓展 / 精读文章还没生成</b> —— 每天早上 07:55 自动更新。下面 50 个词的释义、读音可以先混个眼熟。</div>') +
      '<span class="bar lg"><i style="width:' + pct + '%"></i></span>' +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      (c ? '<button class="btn grow" data-act="learn-day">' + (dn ? '继续背这 50 词' : '开始背这 50 词') + '</button>' : '<button class="btn grow gray" style="cursor:default">例句/文章待生成 ⏳</button>') +
      (c && c.article ? '<button class="btn ghost" data-act="open-read">📖 读文章</button>' : '') + '</div>' +
      '<div class="row" style="gap:10px;margin-top:10px">' +
      '<button class="btn ghost grow" data-act="dict-start">⌨️ 听写模式（听发音拼单词）</button></div>' +
      (c ? '' : '<div class="small muted" style="margin-top:8px">提示：例句 / 拓展 / 文章每天早上 07:55 随当天内容一起上线，这里显示「待生成」是正常的，不是故障。</div>') +
      (c && c.article ? '<div class="small muted" style="margin-top:10px">📖 ' + h(c.article.title || '') + '（' + h(c.article.topic || '') + '）</div>' : '') +
      '</div>' +
      '<div class="card"><div class="block-title">📋 这天的 50 词（带例句）</div>' + rows + '</div>' +
      '<div class="card small muted">点任意一个词 → 进卡片式背诵（含拓展）；点「🔊」听发音。标「模糊 / 不认识」的词会自动进生词本。</div>';
  }

  /* ---- 每日文章 ---- */
  function renderRead() {
    var b = S.batch, c = batchContent(b);
    if (!c || !c.article) { return goDay(b); }
    var a = c.article, g = a.glossary || {};
    var paras = (a.paras || []).map(function (p) { return '<p class="rpar">' + wdWrap(p) + '</p>'; }).join('');
    if (!paras && a.body) paras = String(a.body).split(/\n+/).map(function (p) { return '<p class="rpar">' + wdWrap(p) + '</p>'; }).join('');
    var hard = (a.hard || []).map(function (x) {
      return '<div class="hardrow"><div class="hen">' + wdWrap(x.en || '') + '</div>' +
        (x.cn ? '<div class="hcn">' + h(x.cn) + '</div>' : '') +
        (x.why ? '<div class="small muted">💡 ' + h(x.why) + '</div>' : '') + '</div>';
    }).join('');
    var gw = (g.words || []).map(function (x) {
      return '<div class="wrow"><b class="sayw" data-say="' + h(x.w) + '">' + h(x.w) + '</b>' +
        '<span class="small muted">' + (x.ph ? '/' + h(String(x.ph).replace(/^\/|\/$/g, '')) + '/ ' : '') + h(x.cn || '') + '</span>' +
        '<button class="mini" data-addw="' + h(x.w) + '" title="加入生词本">＋生词本</button></div>';
    }).join('');
    var gp = (g.phrases || []).map(function (x) {
      return '<div class="wrow"><b>' + h(x.p) + '</b><span class="small muted">' + h(x.cn || '') + '</span>' +
        '<button class="mini" data-addw="' + h(x.p) + '" title="加入生词本">＋生词本</button></div>';
    }).join('');
    var q = (a.quotes || []).map(function (x, i) {
      return '<div class="quotecard"><div class="qen">“' + wdWrap(x.en || '') + '”</div>' +
        '<div class="qcn">' + h(x.cn || '') + (x.who ? ' —— ' + h(x.who) : '') + '</div>' +
        '<button class="btn ghost small" data-copy="' + (b + '-' + i) + '">复制这句</button></div>';
    }).join('');

    appEl.innerHTML = '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="open-day">‹</button>' +
      '<span class="grow small"><b>每日精读</b><div class="muted" style="font-size:12px">' + fmtDate(vDateOf(b)) + ' ' + vDowOf(b) + ' · ' + h(a.topic || '四级素材') + '</div></span></div>' +
      '<div class="card"><div class="rtitle">' + h(a.title || '') + '</div>' +
      '<div class="rtags"><span class="tag">' + h(a.topic || '') + '</span><span class="tag gray">' + h(a.level || 'CET-4') + '</span>' +
      (a.words ? '<span class="tag gray">约 ' + a.words + ' 词</span>' : '') + '</div>' + paras +
      (a.zh ? '<div class="rzh"><b>中文大意</b>' + h(a.zh) + '</div>' : '') + '</div>' +
      (hard ? '<div class="card"><div class="block-title">🧩 长难句拆解</div>' + hard + '</div>' : '') +
      '<div class="card"><div class="block-title">📌 重点难点词汇</div>' + (gw || '<div class="small muted">暂无</div>') +
      '<div class="small muted" style="margin-top:8px">点单词可听发音</div></div>' +
      '<div class="card"><div class="block-title">🔗 重点短语搭配</div>' + (gp || '<div class="small muted">暂无</div>') +
      '<div class="small muted" style="margin-top:8px">文中任意英文单词都能点一下收进 📕 生词本</div></div>' +
      (q ? '<div class="card"><div class="block-title">🧠 名言积累（可直接搬进作文）</div>' + q + '</div>' : '') +
      '<div class="row" style="gap:10px;margin-bottom:20px">' +
      '<button class="btn ghost grow" data-act="open-day">← 回到这天</button>' +
      '<button class="btn grow" data-act="open-read-next">下一篇 →</button></div>';
  }

  function copyQuote(id) {
    var p = String(id).split('-'), b = parseInt(p[0], 10), i = parseInt(p[1], 10);
    var c = batchContent(b), q = c && c.article && (c.article.quotes || [])[i];
    if (!q) return;
    copyText('“' + q.en + '” —— ' + (q.who || '') + '／' + (q.cn || ''), '名言已复制');
  }

  function copyText(txt, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast(msg || '已复制'); }, function () { fallbackCopy(txt, msg); });
      } else fallbackCopy(txt, msg);
    } catch (e) { fallbackCopy(txt, msg); }
  }
  function fallbackCopy(txt, msg) {
    try {
      var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta);
      ta.select(); document.execCommand('copy'); ta.remove(); toast(msg || '已复制');
    } catch (e) { toast('复制失败，长按选中手动复制'); }
  }

  /* ================= 每日新闻 + 申论素材 ================= */
  function newsById(id) {
    for (var i = 0; i < NEWS.length; i++) if (NEWS[i].id === id) return NEWS[i];
    return null;
  }

  /* ================= 📋 每日简报（每天一份世界简报，一键复制） ================= */
  function briefById(id) {
    for (var i = 0; i < BRIEFS.length; i++) if (BRIEFS[i].id === id) return BRIEFS[i];
    return null;
  }
  function goBrief(id) {
    S.subject = 'brief'; S.view = 'brief'; S.brfId = id; dropFooter(); syncHash(); render();
  }
  function briefText(it) {
    if (!it) return '';
    if (it.text) return it.text;
    var out = (it.title || '') + '\n';
    (it.items || []).forEach(function (x, i) {
      out += '\n' + (i + 1) + '. ' + (x.t || '') + '\n' + (x.b || '') + '\n';
    });
    return out;
  }
  function copyBrief(id) {
    var it = briefById(id);
    if (!it) return;
    copyText(briefText(it), '简报已复制，去粘贴吧');
  }
  /* ---- 一条简报拆成「一句话简报 + 四段展开」----
     西瓜 2026-11-01 定：先给每条的简报（一句话），再展开说（事实/逻辑/历史/影响）
     · 当天那一期默认全部展开（跟聊天里发的一个样）
     · 往期默认折叠，点一下展开 ---- */
  var BRF_KEYS = ['事实', '逻辑', '历史', '影响', '提示'];
  var BRF_CATMAP = { '国际': '国际', '国内·政策': '政策', '国内·民生': '民生', '国内·生活': '民生', '科技': '科技', '财经': '财经', '涨知识': '涨知识' };
  function brfTopic(x) { return (x && (x.topic || BRF_CATMAP[x.cat])) || '其他'; }
  function brfParts(b) {
    b = String(b || '');
    var idxs = [];
    BRF_KEYS.forEach(function (k) { var p = b.indexOf(k + '：'); if (p >= 0) idxs.push({ k: k, p: p }); });
    idxs.sort(function (a, c) { return a.p - c.p; });
    if (!idxs.length) return [{ k: '', v: b }];
    var out = [];
    for (var i = 0; i < idxs.length; i++) {
      var s = idxs[i].p + (idxs[i].k + '：').length;
      var e = i + 1 < idxs.length ? idxs[i + 1].p : b.length;
      out.push({ k: idxs[i].k, v: b.slice(s, e).trim() });
    }
    return out;
  }
  function brfS(x) {
    if (x && x.s) return x.s;
    var parts = brfParts(x && x.b);
    var f = parts.filter(function (p) { return p.k === '事实'; })[0] || parts[0] || { v: '' };
    var v = String(f.v || '');
    var m = v.match(/^[^。；]*[。；]?/);
    return (m ? m[0] : v).slice(0, 60);
  }
  function brfKeyOf(id, i) { return id + '-' + i; }
  function brfIsToday(it) { return it && it.date === ymd(); }
  function brfIsLatest(it) { return !!(BRIEFS.length && it && it.id === BRIEFS[0].id); }
  function brfOpen(id, i, it) {
    var k = brfKeyOf(id, i);
    if (S.brfOpen && S.brfOpen[k] != null) return !!S.brfOpen[k];
    return brfIsLatest(it);
  }
  function brfTopicStats() {
    var m = {};
    BRIEFS.forEach(function (it) { (it.items || []).forEach(function (x) { var t = brfTopic(x); m[t] = (m[t] || 0) + 1; }); });
    return m;
  }
  function brfItemCard(it, x, i) {
    var open = brfOpen(it.id, i, it);
    var parts = brfParts(x.b);
    var detail = open ? parts.map(function (p) {
      return '<div class="np" style="margin-top:6px">' + (p.k ? '<b style="color:var(--mut,#8892a6)">' + p.k + '：</b> ' : '') + h(p.v) + '</div>';
    }).join('') : '';
    return '<div class="card">' +
      '<div class="between" style="margin-bottom:8px">' +
      '<span class="tag gray">' + (i + 1) + '</span>' +
      '<span><span class="tag">' + h(brfTopic(x)) + '</span>' +
      (x.cat ? ' <span class="small muted">' + h(x.cat) + '</span>' : '') + '</span></div>' +
      '<div class="nh">' + h(x.t || '') + '</div>' +
      '<div class="np" style="margin-top:4px">' + h(brfS(x)) + '</div>' +
      detail +
      (open && x.src ? '<div class="small muted" style="margin-top:8px">来源：' + h(x.src) + '</div>' : '') +
      '<button class="mini" style="margin-top:10px" data-brfitem="' + brfKeyOf(it.id, i) + '">' + (open ? '▲ 收起' : '▼ 展开细说') + '</button>' +
      '</div>';
  }
  function renderBriefHome() {
    var cards = BRIEFS.map(function (it) {
      var n = (it.items || []).length;
      return '<div class="card" style="padding:0;border:0;background:none">' +
        '<button class="issue" data-brf="' + it.id + '" style="width:100%">' +
        '<span class="idx">第<br>' + it.id + '份</span>' +
        '<span class="meta"><h3>' + fmtDate(it.date) + ' ' + nDow(it.date) + '</h3>' +
        '<p>' + h(it.summary || it.title || '') + '</p>' +
        '<span class="cats"><i>' + n + ' 条</i>' + (it.author ? '<i>' + h(it.author) + '</i>' : '') + '</span></span>' +
        '<span class="side"><span class="tag">点开</span></span></button>' +
        '<div style="padding:0 0 12px"><button class="btn ghost" style="width:100%" data-brf-copy="' + it.id + '">📋 复制这份简报</button></div>' +
        '</div>';
    }).join('');
    if (!BRIEFS.length) cards = '<div class="card center muted">还没有简报，等每天早上的推送～</div>';
    return brfTopicBar() +
      '<div class="row between" style="margin:12px 4px 8px"><span class="small muted">📅 按日期（新 → 旧）</span><span class="small muted">共 ' + BRIEFS.length + ' 份</span></div>' + cards;
  }
  function brfTopicBar() {
    var m = brfTopicStats(), keys = Object.keys(m);
    if (!keys.length) return '';
    keys.sort(function (a, b) { return (m[b] - m[a]) || (a < b ? -1 : 1); });
    var ICON = { '国际': '🌍', '政策': '📜', '民生': '🏠', '科技': '🔬', '财经': '💹', '股票': '📈', '黄金': '🪙', '债券': '📮', '房地产': '🏢', '能源': '⚡', '天气': '🌦️', '消费': '🛒', '涨知识': '💡', '其他': '🗂️' };
    return '<div class="card"><div class="block-title">🏷️ 按主题汇总</div>' +
      '<div class="chips">' + keys.map(function (k) {
        return '<button class="chip" data-brftopic="' + h(k) + '">' + (ICON[k] || '🏷️') + ' ' + h(k) + ' ' + m[k] + '</button>';
      }).join('') + '</div></div>';
  }
  function renderBriefDetail() {
    var it = briefById(S.brfId);
    if (!it) return goHome();
    var items = it.items || [];
    var latest = BRIEFS.length && BRIEFS[0].id === it.id;
    /* 最新一期（当天）：直接原样显示聊天里那份全文，跟发出来的一模一样 */
    if (latest) {
      return '<div class="topbar solid">' +
        '<button class="iconbtn" data-act="home">‹</button>' +
        '<span class="grow small"><b>' + fmtDate(it.date) + ' · 第 ' + it.id + ' 份</b>' +
        '<div class="muted" style="font-size:12px">' + h(it.title || '每日世界简报') + ' · ' + items.length + ' 条</div></span>' +
        '<button class="iconbtn" data-act="brief-list" title="所有简报">📚</button></div>' +
        '<div class="row" style="gap:10px;margin:0 0 12px">' +
        '<button class="btn live grow" data-brf-copy="' + it.id + '">📋 复制全文</button>' +
        '<button class="btn ghost grow" data-act="brief-list">📚 往期</button></div>' +
        '<div class="brftext">' + h(briefText(it)) + '</div>';
    }
    var body = items.map(function (x, i) { return brfItemCard(it, x, i); }).join('');
    return '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small"><b>' + fmtDate(it.date) + ' · 第 ' + it.id + ' 份</b>' +
      '<div class="muted" style="font-size:12px">' + h(it.title || '每日世界简报') + ' · ' + items.length + ' 条</div></span>' +
      '<button class="iconbtn" data-act="brief-list" title="所有简报">📚</button></div>' +
      '<div class="row" style="gap:10px;margin:0 0 12px">' +
      '<button class="btn live grow" data-brf-copy="' + it.id + '">📋 复制全文</button>' +
      '<button class="btn ghost grow" data-brfall="' + it.id + '">▼ 全部展开</button>' +
      '<button class="btn ghost grow" data-act="brief-list">📚 往期</button></div>' +
      body;
  }
  function renderBriefTopic() {
    var t = S.brfTopic || '全部';
    var rows = [];
    BRIEFS.forEach(function (it) {
      (it.items || []).forEach(function (x, i) {
        if (t !== '全部' && brfTopic(x) !== t) return;
        rows.push({ it: it, x: x, i: i });
      });
    });
    rows.sort(function (a, b) { return (a.it.date < b.it.date ? 1 : a.it.date > b.it.date ? -1 : b.i - a.i); });
    var m = brfTopicStats(), keys = Object.keys(m).sort(function (a, b) { return (m[b] - m[a]) || (a < b ? -1 : 1); });
    var chips = '<div class="chips">' + keys.map(function (k) {
      return '<button class="chip' + (k === t ? ' on' : '') + '" data-brftopic="' + h(k) + '">' + h(k) + ' ' + m[k] + '</button>';
    }).join('') + '</div>';
    var body = rows.map(function (r) {
      return '<div style="margin-bottom:2px"><div class="small muted" style="margin:0 4px 4px">' + fmtDate(r.it.date) + ' · 第 ' + r.it.id + ' 份</div>' + brfItemCard(r.it, r.x, r.i) + '</div>';
    }).join('');
    return '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="brief-list">‹</button>' +
      '<span class="grow small"><b>🏷️ ' + h(t) + ' · 主题汇总</b>' +
      '<div class="muted" style="font-size:12px">共 ' + rows.length + ' 条 · 按日期从新到旧</div></span>' +
      '<button class="iconbtn" data-act="home" title="首页">🏠</button></div>' +
      '<div class="card">' + chips + '</div>' +
      (body || '<div class="card center muted">这个主题还没有内容</div>') + '<div style="height:12px"></div>';
  }

  function renderNewsHome() {
    var totalN = 0, totalS = 0;
    NEWS.forEach(function (n) { totalN += (n.news || []).length; totalS += (n.shenlun || []).length; });

    /* 没读完的浮上来、读过的沉下去（组内新的在前） */
    var newsOrd = sinkRows(NEWS, function (n) { return newsRead(n.id); }, function (n) { return n.id; });
    var nDoneN = newsOrd.filter(function (r) { return r.done; }).length, nSeen = false;
    var cards = newsOrd.map(function (r) {
      var n = r.x, pre = '';
      if (r.done && !nSeen) { nSeen = true; pre = doneHead(nDoneN, ' 期'); }
      var cnt = (n.news || []).length, sl = (n.shenlun || []).length, cats = [], rd = newsRead(n.id);
      (n.news || []).forEach(function (x) { if (x.cat && cats.indexOf(x.cat) < 0) cats.push(x.cat); });
      return pre + '<button class="issue" data-news="' + n.id + '">' +
        '<span class="idx">第<br>' + n.id + '期</span>' +
        '<span class="meta"><h3>' + fmtDate(n.date) + ' ' + nDow(n.date) + '</h3>' +
        '<p>' + h(n.brief || '') + '</p>' +
        '<span class="cats">' + cats.map(function (c) { return '<i>' + h(c) + '</i>'; }).join('') + '</span></span>' +
        '<span class="side">' + (rd ? '<span class="tag ok">已读</span>' : '<span class="tag">' + cnt + ' 条</span>') +
        '<div class="small muted" style="margin-top:6px">金句 ' + sl + '</div></span>' +
        '</button>';
    }).join('');
    if (!NEWS.length) cards = '<div class="card center muted">还没有新闻，等下次推送后刷新本页～</div>';

    return '<div class="stats">' +
      '<div class="stat"><b>' + NEWS.length + '</b><span>已更新期数</span></div>' +
      '<div class="stat"><b>' + totalN + '</b><span>精读条数</span></div>' +
      '<div class="stat"><b>' + totalS + '</b><span>申论金句</span></div></div>' +
      '<div class="row between" style="margin:0 4px 10px"><span class="small muted">往期精读</span>' +
      '<span class="small muted">点开看全文 + 申论金句</span></div>' + cards +
      '<div class="card small muted" style="text-align:center">新闻一天一期（早上 8:00 更新）· 只挑 2~3 条精读，末尾附可直接上考场的申论金句</div>';
  }

  function renderNewsDetail() {
    var it = newsById(S.newsId); if (!it) return goHome();
    newsMarkRead(it.id);
    var list = it.news || [], sl = it.shenlun || [];

    var groups = [], gmap = {};
    list.forEach(function (n, i) {
      var c = n.cat || '要闻';
      if (!gmap[c]) { gmap[c] = { cat: c, items: [] }; groups.push(gmap[c]); }
      gmap[c].items.push({ n: n, i: i });
    });

    var body = groups.map(function (g) {
      return '<div class="sechead">' + h(g.cat) + '</div>' + g.items.map(function (o) {
        var n = o.n;
        return '<div class="card" data-nsi="' + o.i + '">' +
          '<div class="between" style="margin-bottom:8px"><span class="tag gray">' + h(n.cat || '要闻') + '</span>' +
          '<span class="small muted"><button class="btn gray nsjump" data-nsjump="' + o.i + '">▶ 听这条</button>' +
          '<span style="margin-left:6px">' + (o.i + 1) + ' / ' + list.length + '</span></span></div>' +
          '<div class="nh">' + h(n.h) + '</div>' +
          '<div class="np">' + h(n.p) + '</div>' +
          (n.why ? '<div class="why"><div class="wh">🧭 为什么重要</div>' + h(n.why) + '</div>' : '') +
          (n.src ? '<div class="small muted" style="margin-top:8px">来源：' + h(n.src) + '</div>' : '') +
          '</div>';
      }).join('');
    }).join('');

    var nav = groups.length > 1 ? '<div class="chips">' + groups.map(function (g) {
      return '<span class="chip">' + h(g.cat) + ' ' + g.items.length + '</span>';
    }).join('') + '</div>' : '';

    var slHtml = sl.map(function (s, i) {
      var cases = (s.cases || []).map(function (c, j) {
        return '<div class="slcase"><span class="cn">' + (j + 1) + '</span>' +
          '<span class="ct"><b>' + h(c.n) + '</b>' + h(c.d) + '</span></div>';
      }).join('');
      return '<div class="card slcard">' +
        '<div class="between" style="margin-bottom:10px"><span class="slnum">金句 ' + (i + 1) + '</span>' +
        '<button class="btn gray" style="padding:5px 11px;font-size:12.5px" data-sl="' + it.id + '-' + i + '">复制</button></div>' +
        '<div class="sltopic">📌 ' + h(s.topic) + '</div>' +
        (s.pattern ? '<span class="pat">' + h(s.pattern) + '</span>' : '') +
        '<div class="slquote">' + h(s.sentence) + '</div>' +
        '<div class="slk">🧩 句中的案例（可替换）</div>' + cases +
        (s.swap ? '<div class="slk">🔄 换个领域怎么写</div><div class="slp">' + h(s.swap) + '</div>' : '') +
        '<div class="slk">✍️ 怎么引用</div><div class="slp">' + h(s.use) + '</div>' +
        '<div class="slk">🔍 背后的故事</div><div class="slp">' + h(s.back) + '</div>' +
        '</div>';
    }).join('');

    appEl.innerHTML = '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small"><b>第 ' + it.id + ' 期 · ' + fmtDate(it.date) + '</b>' +
      '<div class="muted" style="font-size:12px">' + fmtDate(it.date) + ' ' + nDow(it.date) + ' · ' + list.length + ' 条 · 金句 ' + sl.length + ' 条</div></span>' +
      (NEWS.length > 1 ? '<button class="iconbtn" data-act="news-older" title="往期">📚</button>' : '') + '</div>' +
      naRow(it) + nsBar(it) + nav + (it.brief ? '<div class="card small muted">🗞 ' + h(it.brief) + '</div>' : '') + body +
      '<div class="sechead">📝 申论金句（' + sl.length + ' 条）</div>' +
      '<div class="card small muted">每句话都能直接搬进考场：<b>句式</b>给你骨架，<b>案例</b>给你血肉（可随手替换）；「怎么引用」说落笔位置，「背后的故事」把新闻读成论证材料。</div>' +
      slHtml +
      '<button class="btn ghost block" data-act="home" style="margin-bottom:24px">← 返回新闻列表</button>';
    dropFooter();
  }

  /* ================= 新闻朗读（听新闻 · 像听新闻联播） ================= */
  var NSP = { on: false, i: -1, rate: 1, resume: undefined, vname: '', anchor: true };
  function nsPref(k, d) { try { var v = localStorage.getItem(k); return (v === null || v === undefined) ? d : v; } catch (e) { return d; } }
  function nsSavePref(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  NSP.vname = nsPref('kg_ns_vox', '');
  NSP.anchor = nsPref('kg_ns_anchor', '1') !== '0';
  function nsZhVoices() {
    if (!window.speechSynthesis) return [];
    var vs = []; try { vs = speechSynthesis.getVoices() || []; } catch (e) { return []; }
    var out = [];
    for (var i = 0; i < vs.length; i++) {
      var L = vs[i].lang || '', N = vs[i].name || '';
      if (/^zh/i.test(L) || /Chinese|中文|普通话|Mandarin|Xiaoxiao|Yunxi|Yunjian|婷婷|晓晓|云希|云健/i.test(N)) out.push(vs[i]);
    }
    return out;
  }
  function nsVoice() {
    var vs = nsZhVoices();
    if (!vs.length) return null;
    var i;
    if (NSP.vname) { for (i = 0; i < vs.length; i++) { if (vs[i].name === NSP.vname) return vs[i]; } }
    for (i = 0; i < vs.length; i++) {
      var n = vs[i].name || '';
      if (/Natural|Online|Neu|Xiaoxiao|Yunxi|Yunjian|晓晓|云希|云健|婷婷|播音|新闻/i.test(n)) return vs[i];
    }
    for (i = 0; i < vs.length; i++) { if (/^zh[-_]?CN/i.test(vs[i].lang || '')) return vs[i]; }
    return vs[0];
  }
  function nsPitch() { return NSP.anchor ? 0.85 : 1; }
  function nsChunks(it) {
    var a = [];
    a.push({ i: -1, t: '第 ' + it.id + ' 期，' + fmtDate(it.date) + '，新闻精读，共 ' + ((it.news || []).length) + ' 条。听个大概，再去下面看申论金句。' });
    (it.news || []).forEach(function (n, i) {
      a.push({ i: i, t: (n.cat ? n.cat + '，' : '') + (n.h || '') + '。' + (n.p || '') + (n.why ? ' 为什么重要：' + n.why : '') });
    });
    return a;
  }
  function nsSeconds(it) {
    var s = nsChunks(it).map(function (c) { return c.t; }).join('');
    var n = s.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '').length;
    return Math.max(20, Math.round(n / (4.3 * NSP.rate)));
  }
  function nsIntro(it) {
    var sec = nsSeconds(it), m = Math.floor(sec / 60), s = sec % 60;
    return '👂 连播 ' + ((it.news || []).length) + ' 条精读 · 约 ' + (m ? m + ' 分 ' : '') + s + ' 秒 · 听个大概，金句自己看更快';
  }
  function nsSetBtn(txt) { var b = document.querySelector('[data-act="ns-play"]'); if (b) b.innerHTML = txt; }
  function nsCards() { return document.querySelectorAll('[data-nsi]'); }
  function nsClearHi() {
    var cs = nsCards();
    for (var k = 0; k < cs.length; k++) cs[k].className = cs[k].className.replace(' ns-on', '');
  }
  function nsMark(i) {
    nsClearHi();
    var cs = nsCards();
    for (var k = 0; k < cs.length; k++) {
      if (String(i) === cs[k].getAttribute('data-nsi')) {
        cs[k].className += ' ns-on';
        try { cs[k].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
      }
    }
    var ln = document.getElementById('nsline');
    if (ln) ln.textContent = i < 0 ? '🔊 正在播报本期概要…' : ('🔊 正在读第 ' + (i + 1) + ' 条 · 听完往下看金句 👇');
    nsSetBtn('⏸ 暂停');
  }
  function nsStop(msg) {
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { }
    NSP.on = false; NSP.i = -1;
    nsClearHi();
    var ln = document.getElementById('nsline');
    if (ln && msg !== undefined) ln.textContent = msg;
    nsSetBtn('🔊 听新闻');
  }
  function nsPlay(fromItem) {
    if (!window.speechSynthesis) return toast('这个浏览器不支持朗读，换 Chrome / Edge 或手机自带浏览器试试');
    var it = newsById(S.newsId); if (!it) return;
    var ch = nsChunks(it);
    try { speechSynthesis.cancel(); } catch (e) { }
    naPause();
    NSP.on = true;
    var start = (fromItem === undefined || fromItem === null) ? 0 : fromItem + 1;
    (function next(k) {
      if (!NSP.on) return;
      if (k >= ch.length) {
        NSP.on = false; NSP.resume = undefined;
        nsClearHi(); nsSetBtn('🔁 再听一遍');
        var ln = document.getElementById('nsline');
        if (ln) ln.textContent = '✅ 本期读完了 · 往下翻看申论金句，记两句就够本';
        return;
      }
      NSP.i = ch[k].i; NSP.resume = ch[k].i;
      nsMark(ch[k].i);
      var u = new SpeechSynthesisUtterance(ch[k].t);
      u.lang = 'zh-CN'; u.rate = NSP.rate; u.pitch = nsPitch();
      var v = nsVoice(); if (v) u.voice = v;
      u.onend = function () { if (NSP.on) next(k + 1); };
      u.onerror = function () { if (NSP.on) next(k + 1); };
      try { speechSynthesis.speak(u); } catch (e) { NSP.on = false; nsSetBtn('🔊 听新闻'); }
    })(start);
  }
  function nsToggle() {
    if (NSP.on) {
      NSP.on = false;
      try { speechSynthesis.cancel(); } catch (e) { }
      nsClearHi(); nsSetBtn('▶ 继续');
      var ln = document.getElementById('nsline');
      if (ln) ln.textContent = '⏸ 已暂停 · 点「继续」从这条重读';
      return;
    }
    var it = newsById(S.newsId); if (!it) return;
    var from = (NSP.resume === undefined || NSP.resume === null) ? null : NSP.resume;
    if (NSP.resume === -1) from = null;
    nsPlay(from);
  }
  function nsRate(r) {
    NSP.rate = r;
    var cs = document.querySelectorAll('[data-nsrate]');
    for (var k = 0; k < cs.length; k++) {
      cs[k].className = 'nsrate' + (parseFloat(cs[k].getAttribute('data-nsrate')) === r ? ' on' : '');
    }
    var it = newsById(S.newsId);
    var ln = document.getElementById('nsline');
    if (!NSP.on) { if (ln && it) ln.textContent = nsIntro(it); return; }
    nsPlay(NSP.i === -1 ? null : NSP.i);
  }
  function nsSay(text) {
    if (!window.speechSynthesis) return toast('这个浏览器不支持朗读');
    try { speechSynthesis.cancel(); } catch (e) { }
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN'; u.rate = NSP.rate; u.pitch = nsPitch();
    var v = nsVoice(); if (v) u.voice = v;
    try { speechSynthesis.speak(u); } catch (e) { }
  }
  function nsVoxOpts() {
    var vs = nsZhVoices();
    var o = '<option value="">自动挑选（推荐）</option>';
    for (var i = 0; i < vs.length; i++) {
      var nm = vs[i].name || ('音色' + (i + 1));
      if (vs[i].lang) nm += ' · ' + vs[i].lang;
      o += '<option value="' + h(vs[i].name || '') + '"' + (NSP.vname === vs[i].name ? ' selected' : '') + '>' + h(nm) + '</option>';
    }
    return o;
  }
  function nsFillVoices() {
    var s = document.getElementById('nsvox');
    if (!s) return;
    s.innerHTML = nsVoxOpts();
    var tip = document.getElementById('nsvoxn');
    if (tip) tip.textContent = nsZhVoices().length ? (nsZhVoices().length + ' 个中文音色') : '正在加载音色…';
  }
  function nsVoiceRow() {
    var n = nsZhVoices().length;
    return '<div class="nsvrow">' +
      '<span class="small muted">🎙 音色</span>' +
      '<select id="nsvox" class="nsvsel">' + nsVoxOpts() + '</select>' +
      '<span class="small muted" id="nsvoxn">' + (n ? n + ' 个中文音色' : '正在加载音色…') + '</span>' +
      '<button class="nsrate" data-act="ns-vox-preview">🎧 试听</button>' +
      '<button class="nsrate' + (NSP.anchor ? ' on' : '') + '" data-act="ns-anchor">🎙 播音腔</button>' +
      '</div>';
  }
  function nsSetVox(name) {
    NSP.vname = name || '';
    nsSavePref('kg_ns_vox', NSP.vname);
    if (NSP.on) nsPlay(NSP.i === -1 ? null : NSP.i);
    else nsSay('音色已切换，' + (NSP.anchor ? '播音腔开。' : '自然音。') + '这里是每日新闻精读。');
  }
  function nsAnchorToggle() {
    NSP.anchor = !NSP.anchor;
    nsSavePref('kg_ns_anchor', NSP.anchor ? '1' : '0');
    var b = document.querySelector('[data-act="ns-anchor"]');
    if (b) b.className = 'nsrate' + (NSP.anchor ? ' on' : '');
    if (NSP.on) nsPlay(NSP.i === -1 ? null : NSP.i);
    else nsSay(NSP.anchor ? '播音腔已开启，各位听众朋友，这里是每日新闻精读。' : '已切回自然音。');
  }
  function nsBar(it) {
    return '<div class="nsbar">' +
      '<button class="btn" data-act="ns-play" style="padding:9px 16px">🔊 听新闻</button>' +
      '<button class="btn gray" data-act="ns-stop" title="停止">⏹</button>' +
      '<span class="nsrates">' + [0.8, 1, 1.25, 1.5].map(function (r) {
        return '<button class="nsrate' + (NSP.rate === r ? ' on' : '') + '" data-nsrate="' + r + '">' + r + '×</button>';
      }).join('') + '</span>' + nsVoiceRow() + '</div>' +
      '<div class="small muted nsline" id="nsline">' + nsIntro(it) + '</div>';
  }

  /* ---- 播音腔 MP3（服务端预合成，edge-tts 云扬/晓晓） ---- */
  function naCur(it) {
    var a = it && it.audio;
    if (!a || !a.v || !a.v.length) return null;
    var want = nsPref('kg_na_vox', a.v[0].k);
    for (var i = 0; i < a.v.length; i++) { if (a.v[i].k === want) return a.v[i]; }
    return a.v[0];
  }
  function naRow(it) {
    var a = it && it.audio;
    if (!a || !a.v || !a.v.length) return '';
    var cur = naCur(it);
    var m = Math.floor((cur.sec || 0) / 60), s = (cur.sec || 0) % 60;
    return '<div class="narow">' +
      '<div class="between" style="margin-bottom:6px">' +
      '<span class="small"><b>🎧 播音腔朗读</b><span class="muted"> · 约 ' + (m ? m + ' 分 ' : '') + s + ' 秒</span></span>' +
      '<span class="nsrates">' + a.v.map(function (x) {
        return '<button class="nsrate' + (x.k === cur.k ? ' on' : '') + '" data-navox="' + h(x.k) + '">' + h(x.n) + '</button>';
      }).join('') + '</span></div>' +
      '<audio id="naudio" class="naudio" controls preload="none" src="' + h(cur.src) + '"></audio>' +
      '<div class="small muted" style="margin-top:6px">🎙 真人感播报（云扬/晓晓）· 可拖动进度、可后台播 · 听个大概，金句自己看</div>' +
      '</div>';
  }
  function naVox(k) {
    nsSavePref('kg_na_vox', k);
    var it = newsById(S.newsId); if (!it || !it.audio) return;
    var src = '', label = k, vs = it.audio.v || [];
    for (var i = 0; i < vs.length; i++) { if (vs[i].k === k) { src = vs[i].src; label = vs[i].n; } }
    var au = document.getElementById('naudio');
    if (au && src) { au.src = src; try { au.play(); } catch (e) { } }
    if (NSP.on) nsStop();
    var cs = document.querySelectorAll('[data-navox]');
    for (var j = 0; j < cs.length; j++) cs[j].className = 'nsrate' + (cs[j].getAttribute('data-navox') === k ? ' on' : '');
    toast('已切到 ' + label);
  }
  function naPause() {
    var au = document.getElementById('naudio');
    if (au) { try { au.pause(); } catch (e) { } }
  }

  function copySl(id, i) {
    var it = newsById(id), s = it && it.shenlun ? it.shenlun[i] : null;
    if (!s) return;
    var cs = (s.cases || []).map(function (c, j) { return '  ' + (j + 1) + '. ' + c.n + '——' + c.d; }).join('\n');
    var txt = '【适用主题】' + s.topic + (s.pattern ? '（' + s.pattern + '）' : '') +
      '\n【金句】' + s.sentence +
      (cs ? '\n【句中案例】\n' + cs : '') +
      (s.swap ? '\n【换个领域】' + s.swap : '') +
      '\n【怎么引用】' + s.use + '\n【背后的故事】' + s.back;
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(txt);
      toast('已复制，直接粘到笔记里就行');
    } catch (e) { toast('复制失败，长按选中即可'); }
  }

  /* ================= 申论金句专区 ================= */
  var GOLD_RULES = [
    ['大国外交', ['外交', '国际关系', '命运共同体', '开放', '中美', '全球治理']],
    ['主权与安全', ['主权', '国防', '海洋', '领土', '安全观', '反分裂']],
    ['经济与民生', ['内需', '民生', '经济', '消费', '就业', '物价', '乡村振兴', '共同富裕', '社会保障', '营商环境']],
    ['科技创新', ['科技', '创新', '新质生产力', '举国体制', '数字化', '人工智能', '自立自强']],
    ['基层治理', ['治理', '公共安全', '法治', '基层', '应急', '风险', '底线思维', '执法']],
    ['文化自信', ['文化', '文明', '教育', '非遗', '传统', '精神']],
    ['生态文明', ['生态', '绿色', '双碳', '能源', '环境', '低碳']]
  ];

  function goldCat(topic) {
    var t = topic || '';
    for (var i = 0; i < GOLD_RULES.length; i++) {
      for (var j = 0; j < GOLD_RULES[i][1].length; j++) {
        if (t.indexOf(GOLD_RULES[i][1][j]) >= 0) return GOLD_RULES[i][0];
      }
    }
    return '其他';
  }

  function goldList() {
    var out = [];
    NEWS.slice().sort(function (a, b) { return a.id - b.id; }).forEach(function (it) {
      (it.shenlun || []).forEach(function (s, i) {
        out.push({ iid: it.id, date: it.date, slot: it.slot, idx: i, s: s, cat: goldCat(s.topic) });
      });
    });
    return out;
  }

  function renderGoldHome() {
    var drillCard = '<button class="btn ghost grow" data-act="drill" style="margin-bottom:12px">✍️ 今天动笔写一道申论小题' + (drillRec(ymd()) && String(drillRec(ymd()).t || '').trim() ? '（今天已写 ✓）' : '') + '</button>';
    var all = goldList();
    if (!all.length) return drillCard + '<div class="card center muted">还没有金句，等第一期新闻发布后就有了～</div>';
    var cats = [], cmap = {};
    all.forEach(function (g) {
      if (!cmap[g.cat]) { cmap[g.cat] = 0; cats.push(g.cat); }
      cmap[g.cat]++;
    });
    var sel = S.goldCat || '全部';
    var show = sel === '全部' ? all : all.filter(function (g) { return g.cat === sel; });

    var chips = '<div class="chips">' +
      '<span class="chip' + (sel === '全部' ? ' on' : '') + '" data-gcat="全部">全部 ' + all.length + '</span>' +
      cats.map(function (c) {
        return '<span class="chip' + (sel === c ? ' on' : '') + '" data-gcat="' + h(c) + '">' + h(c) + ' ' + cmap[c] + '</span>';
      }).join('') + '</div>';

    var cards = show.map(function (g) {
      var s = g.s;
      var cases = (s.cases || []).map(function (c, j) {
        return '<div class="slcase"><span class="cn">' + (j + 1) + '</span>' +
          '<span class="ct"><b>' + h(c.n) + '</b>' + h(c.d) + '</span></div>';
      }).join('');
      return '<div class="card slcard">' +
        '<div class="between" style="margin-bottom:10px">' +
        '<span class="slnum">' + h(g.cat) + '</span>' +
        '<button class="btn gray" style="padding:5px 11px;font-size:12.5px" data-sl="' + g.iid + '-' + g.idx + '">复制</button></div>' +
        '<div class="sltopic">📌 ' + h(s.topic) + '</div>' +
        (s.pattern ? '<span class="pat">' + h(s.pattern) + '</span>' : '') +
        '<div class="slquote">' + h(s.sentence) + '</div>' +
        (cases ? '<div class="slk">🧩 句中的案例（可替换）</div>' + cases : '') +
        (s.swap ? '<div class="slk">🔄 换个领域怎么写</div><div class="slp">' + h(s.swap) + '</div>' : '') +
        '<div class="slk">✍️ 怎么引用</div><div class="slp">' + h(s.use) + '</div>' +
        '<div class="slk">🔍 背后的故事</div><div class="slp">' + h(s.back) + '</div>' +
        '<div class="small muted" style="margin-top:10px;border-top:1px dashed var(--line);padding-top:8px">' +
        '来源：第 ' + g.iid + ' 期 · ' + fmtDate(g.date) + ' <span class="glink" data-news="' + g.iid + '">看当天的新闻 →</span></div>' +
        '</div>';
    }).join('');

    var nIssue = {};
    all.forEach(function (g) { nIssue[g.iid] = 1; });

    return '<div class="stats">' +
      '<div class="stat"><b>' + all.length + '</b><span>金句总数</span></div>' +
      '<div class="stat"><b>' + Object.keys(nIssue).length + '</b><span>覆盖期数</span></div>' +
      '<div class="stat"><b>' + cats.length + '</b><span>主题分类</span></div></div>' +
      drillCard +
      '<div class="card small muted">🎯 <b>考前集中刷</b>：按主题或句式挑，每句都能直接搬进考场。复制按钮会把「金句+案例+引用方式+背景分析」整段复制到你的笔记里。</div>' +
      chips + cards;
  }

  /* ================= 学习日志（日历） ================= */
  var DOWS = ['日', '一', '二', '三', '四', '五', '六'];

  function diaryKey() { return 'kg_diary_v1::' + PID; }
  function loadDiary() {
    try {
      var o = JSON.parse(localStorage.getItem(diaryKey()) || '{}');
      if (!o || typeof o !== 'object') return {};
      var out = {};
      Object.keys(o).forEach(function (k) { var e = normEntry(o[k]); out[k] = e || { t: '', u: 0 }; });
      return out;
    } catch (e) { return {}; }
  }
  function saveDiary(o) { try { localStorage.setItem(diaryKey(), JSON.stringify(o)); } catch (e) {} scheduleSync(); }
  function dsOf(y, m, d) { return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; }
  function cnDate(ds) { var a = ds.split('-'); return (+a[0]) + '年' + (+a[1]) + '月' + (+a[2]) + '日'; }
  function dowOf(ds) { return '星期' + DOWS[new Date(ds + 'T00:00:00').getDay()]; }

  function diaryStats(d) {
    var keys = Object.keys(d).filter(function (k) { var e = normEntry(d[k]); return e && String(e.t || '').trim(); });
    var ym = ymd().slice(0, 7);
    var month = keys.filter(function (k) { return k.slice(0, 7) === ym; }).length;
    var streak = 0, t = new Date();
    for (; ;) {
      if (keys.indexOf(ymd(t)) >= 0) { streak++; t = new Date(t.getTime() - 86400000); } else break;
    }
    return { total: keys.length, month: month, streak: streak };
  }

  function renderDiary() {
    var d = loadDiary(), today = ymd();
    var ym = S.diaryYm || today.slice(0, 7);
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    var firstDow = new Date(y, m - 1, 1).getDay();
    var daysIn = new Date(y, m, 0).getDate();
    var prevDays = new Date(y, m - 1, 0).getDate();
    var cells = '';
    for (var i = 0; i < 42; i++) {
      var n, mm = m, yy = y, other = false;
      if (i < firstDow) { n = prevDays - firstDow + 1 + i; mm = m - 1; if (mm < 1) { mm = 12; yy = y - 1; } other = true; }
      else if (i - firstDow + 1 > daysIn) { n = i - firstDow + 1 - daysIn; mm = m + 1; if (mm > 12) { mm = 1; yy = y + 1; } other = true; }
      else n = i - firstDow + 1;
      var ds = dsOf(yy, mm, n);
      var de = normEntry(d[ds]);
      var txt = (de && String(de.t || '').trim()) || '';
      cells += '<button class="cd' + (other ? ' other' : '') + (ds === today ? ' today' : '') + (txt ? ' has' : '') + '" data-day="' + ds + '">' +
        '<span class="cdn">' + n + '</span>' +
        (txt ? '<span class="cdt">' + h(txt.replace(/\s+/g, ' ').slice(0, 14)) + '</span>' : '') +
        '</button>';
    }
    var st = diaryStats(d);
    var head = DOWS.map(function (w) { return '<span class="cw">' + w + '</span>'; }).join('');
    return '<div class="topbar solid">' +
      '<span class="grow small"><b>📔 学习日志</b><div class="muted" style="font-size:12px">点任意一天，写下当天做了什么</div></span>' +
      '<button class="iconbtn" data-act="diary-today" title="回到今天">◎</button></div>' +
      '<div class="row between" style="margin:0 2px 10px">' +
      '<button class="btn gray" style="padding:6px 12px" data-act="diary-prev">‹</button>' +
      '<b>' + y + ' 年 ' + m + ' 月</b>' +
      '<button class="btn gray" style="padding:6px 12px" data-act="diary-next">›</button></div>' +
      '<div class="card"><div class="calhead">' + head + '</div><div class="cal">' + cells + '</div></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + st.month + '</b><span>本月记录</span></div>' +
      '<div class="stat"><b>' + st.streak + '</b><span>连续打卡</span></div>' +
      '<div class="stat"><b>' + st.total + '</b><span>累计记录</span></div></div>' +
      '<div class="card small muted">📌 记录会跟着你的 <b>ID</b> 走：登录同一个 ID，手机 / 平板 / 电脑看到的是同一份日志（改完约 2 秒自动同步）。日历上<b>蓝底</b>=有记录，<b>方框</b>=今天。想每天留点痕迹，就写两句：今天刷了什么、哪儿卡住了、明天先干什么。</div>';
  }

  function renderDiaryDay() {
    var ds = S.diaryDate || ymd();
    var d = loadDiary(), de = normEntry(d[ds]);
    var txt = (de && de.t) || '';
    var chars = txt.replace(/\s/g, '').length;
    return '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="diary-back">‹</button>' +
      '<span class="grow small"><b>' + cnDate(ds) + '</b><div class="muted" style="font-size:12px">' + dowOf(ds) + (ds === ymd() ? ' · 就是今天' : '') + '</div></span>' +
      (txt ? '<button class="iconbtn" data-act="diary-del" title="删除这天的记录">🗑</button>' : '') +
      '</div>' +
      '<div class="card">' +
      '<textarea id="dtext" class="dtext" placeholder="今天做了什么？">' + h(txt) + '</textarea>' +
      '<div class="row between" style="margin-top:10px">' +
      '<span class="small muted" id="dcnt">' + chars + ' 字</span>' +
      '<span><button class="btn gray" data-act="diary-back">返回</button> ' +
      '<button class="btn" data-act="diary-save">保存</button></span></div>' +
      '<div class="small muted" style="margin-top:8px">提示：Ctrl/⌘ + Enter 也能保存；留空保存 = 删掉这天。</div>' +
      '</div>';
  }

  function renderDiaryDayView() {
    appEl.innerHTML = renderDiaryDay();
    dropFooter();
  }

  function diarySave() {
    var el = document.getElementById('dtext'); if (!el) return;
    var v = el.value.replace(/\r/g, '');
    var d = loadDiary();
    d[S.diaryDate] = { t: v.trim() ? v : '', u: Date.now() };
    saveDiary(d);
    toast(v.trim() ? '已记下 ' + cnDate(S.diaryDate) + ' ✅' : '已清空这天的记录');
    S.view = 'home'; S.subject = 'diary'; syncHash(); render();
  }
  function diaryDel() {
    if (!window.confirm('删除 ' + cnDate(S.diaryDate) + ' 的记录？')) return;
    var d = loadDiary(); d[S.diaryDate] = { t: '', u: Date.now() }; saveDiary(d);
    toast('已删除'); S.view = 'home'; S.subject = 'diary'; syncHash(); render();
  }

  /* ================= 站点使用统计（总号专属） ================= */
  var STAT_URL = 'https://textdb.dev/api/data/kg-site-stats';
  var OWNER_NAME = '西瓜';
  var STAT_LAUNCH = '2026-09-27';                 /* 建站日，之前的日期一律不认 */
  var STAT_TEST = /test|tester|demo|admin|\u6d4b\u8bd5|\u8c03\u8bd5|\u6d4b\u6d4b/i;

  function isOwner() {
    var pr = curProfile();
    if (pr && String(pr.name || '').replace(/\s/g, '') === OWNER_NAME) return true;
    try { return localStorage.getItem('kg_owner') === '1'; } catch (e) { return false; }
  }

  function ymd(d) {
    d = d ? new Date(d) : new Date();
    var m = d.getMonth() + 1, dd = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  }

  function ymdhms(d) {
    d = d ? new Date(d) : new Date();
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return ymd(d) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
  }

  /* 日期是否可信：必须是 yyyy-mm-dd，且不早于建站日、不晚于今天 */
  function statBadDay(ds) {
    ds = String(ds || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return true;
    return ds > ymd() || ds < STAT_LAUNCH;
  }
  /* ID 是否要统计：空的不要，测试号不要 */
  function statIdOk(id) {
    id = String(id == null ? '' : id).replace(/\s/g, '');
    return !!id && !STAT_TEST.test(id);
  }

  function statGet() {
    return fetch(STAT_URL + '?t=' + Date.now(), { method: 'GET', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { return (d && typeof d === 'object' && d.i) ? d : { v: 4, i: {}, d: {} }; })
      .catch(function () { return null; });
  }

  function statPost(d) {
    return fetch(STAT_URL, {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d)
    }).catch(function () {});
  }

  /* 只上报「登录过的 ID」：未登录的匿名浏览不统计；测试 ID 直接忽略 */
  function statReport() {
    var id = ACCT.id ? String(ACCT.id).replace(/\s/g, '') : '';
    if (!statIdOk(id)) return;
    var now = Date.now(), day = ymd(now), stamp = ymdhms(now);
    if (statBadDay(day)) return;
    /* 防重复：同一个 ID 在同一分钟内只记一次（含 Service Worker 自动刷新） */
    try {
      var k = 'kg_stat_t::' + id;
      var lastT = parseInt(localStorage.getItem(k) || '0', 10) || 0;
      if (lastT && now - lastT < 60000) return;
      localStorage.setItem(k, String(now));
    } catch (e) {}
    statGet().then(function (d) {
      if (!d) return;
      var e = d.i[id] || { f: day, ft: stamp, l: day, lt: stamp, n: 0 };
      if (!e.f || statBadDay(e.f)) { e.f = day; e.ft = stamp; }
      var isNew = !(e.n > 0);
      e.n = (e.n || 0) + 1;                 /* n = 登录次数 */
      e.l = day; e.lt = stamp;              /* 最近登录（精确到秒） */
      e.days = (e.days || []).filter(function (x) { return !statBadDay(x); });
      if (e.days.indexOf(day) < 0) e.days.push(day);
      d.i[id] = e;
      /* 每日活跃 ID（图表才准） */
      d.d = d.d || {};
      var g = d.d[day] || { ids: [], neu: 0 };
      g.ids = (g.ids || []).filter(statIdOk);
      if (g.ids.indexOf(id) < 0) { g.ids.push(id); if (isNew) g.neu = (g.neu || 0) + 1; }
      d.d[day] = g;
      d.v = 4;
      statPost(d);
    });
  }

  function statDays(n) {
    var out = [], t = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(t.getTime() - i * 86400000);
      out.push(ymd(d));
    }
    return out;
  }

  function renderStats() {
    appEl.innerHTML = '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small"><b>📊 站点使用统计</b><div class="muted" style="font-size:12px">总号「' + OWNER_NAME + '」专属 · 只统计登录 ID</div></span>' +
      '<button class="iconbtn" data-act="stat-reload" title="刷新">🔄</button></div>' +
      '<div class="card center muted" id="statbox">正在读取…</div>';

    statGet().then(function (d) {
      var box = document.getElementById('statbox');
      if (!box) return;
      if (!d) { box.className = 'card center'; box.textContent = '读取失败（网络或服务不可用），点右上角 🔄 重试'; return; }
      var ids = Object.keys(d.i || {}).filter(statIdOk);
      var today = ymd();
      var last7 = statDays(7), last14 = statDays(14);
      var visits = 0, act = 0, act7 = 0;
      function daysOfE(e) { return (e.days && e.days.length) ? e.days.filter(function (x) { return !statBadDay(x); }) : (e.l ? [e.l] : []); }
      ids.forEach(function (k) {
        var e = d.i[k] || {}, ds = daysOfE(e);
        if (ds.indexOf(today) >= 0) act++;
        for (var i = 0; i < last7.length; i++) { if (ds.indexOf(last7[i]) >= 0) { act7++; break; } }
        visits += (e.n || 0);
      });
      var rows = ids.map(function (k) { return { k: k, e: d.i[k] || {} }; })
        .sort(function (a, b) { return String(b.e.lt || b.e.l || '').localeCompare(String(a.e.lt || a.e.l || '')); });

      var hist = last14.map(function (day) {
        var g = (d.d || {})[day];
        var acts = g ? (g.ids || []).filter(statIdOk).length : 0;
        var neu = g ? (g.neu || 0) : 0;
        return { day: day, act: acts, neu: neu };
      });
      var maxA = 1;
      hist.forEach(function (h) { if (h.act > maxA) maxA = h.act; });
      var bars = hist.map(function (h) {
        var w = Math.round(h.act / maxA * 100);
        return '<div class="hrow"><span class="hday">' + h.day.slice(5) + '</span>' +
          '<span class="hbar"><i style="width:' + w + '%"></i></span>' +
          '<span class="hnum">' + h.act + (h.neu ? ' <em>+' + h.neu + '</em>' : '') + '</span></div>';
      }).join('');

      var list = rows.map(function (r, i) {
        var e = r.e;
        return '<div class="urow"><span class="uno">' + (i + 1) + '</span>' +
          '<span class="ut"><b>' + h(r.k) + '</b>' +
          '<span class="small muted">首次登录 ' + h(e.ft || e.f || '-') + ' · 最近登录 ' + h(e.lt || e.l || '-') + ' · 来过 ' + (daysOfE(e).length || 1) + ' 天</span></span>' +
          '<span class="un">' + (e.n || 0) + ' 次</span></div>';
      }).join('') || '<div class="center muted small">还没有 ID 登录记录</div>';

      box.outerHTML =
        '<div class="stats">' +
        '<div class="stat"><b>' + ids.length + '</b><span>累计 ID</span></div>' +
        '<div class="stat"><b>' + act + '</b><span>今日活跃 ID</span></div>' +
        '<div class="stat"><b>' + act7 + '</b><span>近7日活跃 ID</span></div></div>' +
        '<div class="row between" style="margin:0 4px 10px"><span class="small muted">近 14 天活跃 ID（+N = 当日新增）</span>' +
        '<span class="small muted">累计登录 ' + visits + ' 次</span></div>' +
        '<div class="card">' + bars + '</div>' +
        '<div class="row between" style="margin:0 4px 10px"><span class="small muted">登录过的 ID（按最近登录排序）</span></div>' +
        '<div class="card">' + list + '</div>' +
        '<div class="row between" style="margin:0 4px 10px"><span class="small muted">📚 每个 ID 的学习情况（从云端同步数据汇总）</span></div>' +
        '<div id="learnhost"><div class="card center muted">正在读取各 ID 的学习情况…</div></div>' +
        '<div class="card small muted">💡 这里读的是该 ID <b>上传到云端</b>的进度。如果某个 ID 的数字明显偏少，多半是 TA 在<b>别的设备 / 别的网址</b>（例如局域网地址 http://192.168.3.21:8899/ 和公网地址是两个站，数据不互通）或者<b>没登录</b>时练的 —— 让 TA 在练习过的那个设备上打开同一网址、登录这个 ID，再点「立即同步」，数据就会补上来。</div>' +
        '<div class="card small muted">统计口径：只统计<b>登录过的 ID</b>（没登录的匿名浏览不计）；<b>测试 ID 自动忽略</b>；只记 ID + 首次/最近登录时间（取设备本地时间，精确到秒）；不记录任何学习内容、密码或同步码。数据存在公共 KV（textdb.dev），知道地址的人理论上都能读，所以只用来数人头，别当安全系统。</div>' +
        '<button class="btn ghost block" data-act="home" style="margin-bottom:24px">← 返回首页</button>';
      loadLearn(ids);
    });
    dropFooter();
  }

  /* ============ 总号专属：各 ID 学习情况 ============ */
  var LEARN_CACHE = {};

  function learnTotal() {
    var t = { q: 0, iset: (window.KG_ISSUES || []).length, i: 0, f: 0, c: 0, v: (window.KG_VOCAB_PLAN || []).length, wk: (window.KG_WEEKEND || []).length, ph: 0 };
    (window.KG_ISSUES || []).forEach(function (x) { t.q += (x.items || []).length; });
    (window.KG_IDIOMS || []).forEach(function (x) { t.i += (x.items || []).length; });
    (window.KG_IDIOMFILL || []).forEach(function (x) { t.f += (x.items || []).length; });
    (window.KG_CALC || []).forEach(function (x) { t.c += (x.items || []).length; });
    (window.KG_PHRASES || []).forEach(function (x) { t.ph += (x.items || []).length; });
    return t;
  }

  /* 把一个 ID 云端数据（可能含多个本机档案）汇总成学习情况 */
  function sumSpace(sp) {
    var Q = {}, V = {}, I = {}, F = {}, C = {}, WK = {}, W = {}, IW = {}, EX = {}, DR = {}, DY = {}, PH = {}, SB = {}, sets = {}, days = {}, last = 0;
    function tm(ts) { ts = +ts || 0; if (ts > last) last = ts; if (ts > 0) days[ymd(ts)] = 1; }
    function pull(m) {                        /* 刷题/词语/填空/速算：{ans:{i:{pick,ok,ts}}, del:{}} */
      var p = m || {}, a = p.ans || {}, del = p.del || {}, bag = {};
      Object.keys(a).forEach(function (i) {
        var e = a[i] || {};
        if ((del[i] || 0) >= (+e.ts || 0)) return;
        bag[i] = e; tm(e.ts);
      });
      return bag;
    }
    function union(bag, box, key) { Object.keys(bag).forEach(function (i) { box[key + '|' + i] = bag[i]; }); }
    var pro = 0;
    Object.keys(sp.data || {}).forEach(function (pid) {
      pro++;
      var d = sp.data[pid] || {};
      var q = d.quiz || {};
      Object.keys(q.p || {}).forEach(function (k) {
        var bag = pull(q.p[k]);
        union(bag, Q, k);
        if (Object.keys(bag).length) sets[k] = 1;
      });
      var v = d.vocab || {};
      Object.keys(v.w || {}).forEach(function (k) { V[k] = v.w[k]; tm((v.t || {})[k]); });
      Object.keys(v.ph || {}).forEach(function (k) { PH[k] = v.ph[k]; tm((v.pt || {})[k]); });
      Object.keys((d.idiom || {}).p || {}).forEach(function (k) { union(pull(d.idiom.p[k]), I, k); });
      Object.keys((d.ifill || {}).p || {}).forEach(function (k) { union(pull(d.ifill.p[k]), F, k); });
      Object.keys((d.calc || {}).p || {}).forEach(function (k) { union(pull(d.calc.p[k]), C, k); });
      Object.keys((d.weekend || {}).p || {}).forEach(function (k) {
        var e = d.weekend.p[k] || {};
        if (e.done) { WK[k] = e.done; tm(e.u || (e.done || {}).at); }
      });
      Object.keys((d.wrong || {}).w || {}).forEach(function (k) { var e = d.wrong.w[k]; if (!e || e.gone) return; W[k] = e; tm(e.u || e.d); });
      Object.keys((d.iwrong || {}).w || {}).forEach(function (k) { var e = d.iwrong.w[k]; if (!e || e.gone) return; IW[k] = e; tm(e.u || e.d); });
      Object.keys((d.exam || {}).e || {}).forEach(function (k) { var e = d.exam.e[k]; if (!e || e.gone) return; EX[k] = e; tm(e.at); });
      Object.keys((d.drill || {}).d || {}).forEach(function (k) { var e = d.drill.d[k] || {}; if (String(e.t || '').trim()) { DR[k] = 1; tm(e.u); } });
      Object.keys((d.sbook || {}).w || {}).forEach(function (k) { var e = d.sbook.w[k]; if (!e || e.gone) return; SB[k] = e; tm(e.t || e.u); });
      Object.keys(d.diary || {}).forEach(function (k) { var e = d.diary[k] || {}; if (String(e.t || '').trim()) { DY[k] = 1; tm(e.u); } });
    });
    function rk(box) { var n = 0, ok = 0; Object.keys(box).forEach(function (k) { n++; if ((box[k] || {}).ok) ok++; }); return { n: n, ok: ok }; }
    var g = {
      pro: pro, sets: Object.keys(sets).length,
      q: rk(Q), i: rk(I), f: rk(F), c: rk(C),
      v: { m: 0, s: 0 }, ph: { m: 0, s: 0 }, sb: { n: 0, due: 0 }, w: { n: Object.keys(W).length }, iw: { n: Object.keys(IW).length },
      ex: { n: 0, best: 0 }, wk: { n: 0, last: 0 },
      dr: Object.keys(DR).length, dy: Object.keys(DY).length,
      days: Object.keys(days).length, last: last ? ymd(last) : ''
    };
    Object.keys(V).forEach(function (k) { var lv = V[k] || 0; if (lv > 0) g.v.m++; if (lv >= 2) g.v.s++; });
    Object.keys(PH).forEach(function (k) { var lv = PH[k] || 0; if (lv > 0) g.ph.m++; if (lv >= 2) g.ph.s++; });
    Object.keys(SB).forEach(function (k) { g.sb.n++; if (((SB[k] || {}).ok || 0) < sbGoalOf(SB[k])) g.sb.due++; });
    Object.keys(EX).forEach(function (k) {
      var e = EX[k]; g.ex.n++;
      var p = Math.round((e.score || 0) / Math.max(e.total || 1, 1) * 100);
      if (p > g.ex.best) g.ex.best = p;
    });
    Object.keys(WK).forEach(function (k) { g.wk.n++; var x = (+(WK[k] || {}).xz || 0); if (x > g.wk.last) g.wk.last = x; });
    return g;
  }

  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) + '%' : '—'; }
  function frac(a, b) { return a + '/' + b; }

  function learnRow(k, v) { return '<div class="wrow"><b>' + k + '</b><span class="small muted">' + v + '</span></div>'; }

  function learnCard(x, T) {
    var head = '<div class="card"><div class="block-title">👤 ' + h(x.id) + (x.r && x.r.pro > 1 ? '（本机档案 ' + x.r.pro + ' 个）' : '') + '</div>';
    if (!x.ok || !x.r) return head + '<div class="small muted">读取不到该 ID 的云端数据（可能还没同步过，或网络不通）。</div></div>';
    var r = x.r, acc = function (o, tot) { return frac(o.n, tot) + ' · 正确率 ' + pct(o.ok, o.n); };
    return head +
      learnRow('刷题', acc(r.q, T.q) + ' · 覆盖 ' + frac(r.sets, T.iset) + ' 期') +
      learnRow('词语速记', acc(r.i, T.i)) +
      learnRow('填空选词', acc(r.f, T.f)) +
      learnRow('速算训练', acc(r.c, T.c)) +
      learnRow('英语单词', '掌握 ' + frac(r.v.m, T.v) + '（熟练 ' + r.v.s + '）') +
      learnRow('英语短语', '掌握 ' + frac(r.ph.m, T.ph) + '（熟练 ' + r.ph.s + '）') +
      learnRow('📕 生词本', '收藏 ' + (r.sb ? r.sb.n : 0) + ' 个' + (r.sb && r.sb.due ? '（待复习 ' + r.sb.due + '）' : '')) +
      learnRow('错题本', '在册 ' + r.w.n + ' 道') +
      learnRow('错词本', '在册 ' + r.iw.n + ' 个') +
      learnRow('模考', r.ex.n ? (r.ex.n + ' 次 · 最好 ' + r.ex.best + '%') : '还没考过') +
      learnRow('周末测试', r.wk.n ? (r.wk.n + ' 期 · 行测最好 ' + r.wk.last + ' 题') : '还没交卷') +
      learnRow('申论动笔', r.dr + ' 篇 · 日志 ' + r.dy + ' 天') +
      learnRow('学习天数', (r.days || 0) + ' 天' + (r.last ? ' · 最近 ' + r.last.slice(5) : '')) +
      '</div>';
  }

  function loadLearn(ids) {
    var host = document.getElementById('learnhost');
    if (!host) return;
    var list = ids.filter(statIdOk).slice(0, 40);
    if (!list.length) { host.innerHTML = ''; return; }
    var T = learnTotal();
    acctReg().then(function (reg) {
      return Promise.all(list.map(function (id) {
        var e = reg[normId(id).toLowerCase()] || {};
        if (!e.dk) return { id: id, ok: false };
        if (LEARN_CACHE[id]) return { id: id, ok: true, r: LEARN_CACHE[id] };
        return apiGet(e.dk).then(function (sp) {
          if (!sp) return { id: id, ok: false };
          var r = sumSpace(sp);
          LEARN_CACHE[id] = r;
          return { id: id, ok: true, r: r };
        })['catch'](function () { return { id: id, ok: false }; });
      }));
    }).then(function (rows) {
      host.innerHTML = rows.map(function (x) { return learnCard(x, T); }).join('');
    })['catch'](function () {
      host.innerHTML = '<div class="card small muted">学习情况读取失败，点右上角 🔄 重试。</div>';
    });
  }

  function acctReg() {
    return apiGet(ACC_REG).then(function (reg) { return (reg && reg.ids) ? reg.ids : {}; })['catch'](function () { return {}; });
  }

  /* ================= 刷题页 ================= */
  function renderQuiz() {
    var it = currentIssue(); if (!it) return goHome();
    var items = it.items || [];
    var i = S.idx, item = items[i];
    if (!item) return goResult();
    var p = progOf(it.issue), prev = p.ans[i];
    if (prev && !S.judged && !S.picked.length) { S.picked = prev.pick.slice(); S.judged = true; }

    var pct = Math.round((i + (S.judged ? 1 : 0)) / items.length * 100);
    var kp = item.kp || {};

    var kpHtml = '<div class="card kp">' +
      '<div class="between" style="margin-bottom:8px"><span class="tag">知识点 ' + (i + 1) + '</span>' +
      '<span class="small muted">' + h(kp.module || '') + '</span></div>' +
      '<div class="kptitle">' + h(kp.title || '') + '</div>' +
      '<ul>' + (kp.points || []).map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' +
      (S.judged && kp.pitfall ? '<div class="pit">⚠️ 易错点：' + h(kp.pitfall) + '</div>' : '') + '</div>';

    var opts = (item.q.options || []).map(function (o, k) {
      var key = LETTERS[k], cls = 'opt';
      var picked = S.picked.indexOf(key) >= 0;
      var isAns = (item.q.answer || []).indexOf(key) >= 0;
      if (S.judged) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-opt="' + key + '"' + (S.judged ? ' disabled' : '') + '>' +
        '<span class="k">' + key + '</span><span class="grow">' + h(o) + '</span></button>';
    }).join('');

    var fb = '';
    if (S.judged) {
      var ok = isRight(item, S.picked);
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 回答正确' : '❌ 回答错误') + '</h4>' +
        '<div class="ans">你的答案：' + (S.picked.join('') || '未作答') + '　｜　正确答案：' + (item.q.answer || []).join('') + '</div></div>' +
        (item.tip ? '<div class="card"><div class="block-title">⚠️ 易错点</div><div class="tips">' + h(item.tip) + '</div></div>' : '') +
        '<div class="card"><div class="block-title">📖 解析</div><div class="explain">' + h(item.q.explain || '') + '</div></div>' +
        (item.recap ? '<div class="card"><div class="block-title">🧠 本题小结</div><div class="recap">' + h(item.recap) + '</div></div>' : '');
    }

    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="home">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (i + 1) + ' / ' + items.length + '</span></div>' +
      kpHtml +
      '<div class="card"><div class="qhead"><span class="qno">第 ' + (i + 1) + ' 题</span>' +
      '<span class="tag ' + (item.q.type === 'multi' ? '' : 'gray') + '">' + typeName(item.q.type) + '</span>' +
      (item.kind === 'real' ? '<span class="tag">📜 真题</span>' : '') +
      (it.difficulty ? '<span class="small muted">' + h(it.difficulty) + '</span>' : '') + '</div>' +
      '<p class="stem">' + h(item.q.stem) + '</p>' +
      (item.src ? '<div class="small muted" style="margin-top:6px">📜 真题出处：' + h(item.src) + '</div>' : '') +
      '<div class="opts">' + opts + '</div></div>' + fb;

    renderFooter();
  }

  /* ================= 底部操作栏 ================= */
  function renderFooter() {
    var inner = '';
    if (S.view === 'quiz') {
      var it = currentIssue(); if (!it) return;
      var items = it.items || [], i = S.idx, item = items[i];
      if (!item) return;
      var last = i >= items.length - 1;
      var prevBtn = (i > 0 ? '<button class="btn lg ghost" data-act="prev">上一题</button>' : '');
      if (!S.judged) {
        inner = prevBtn + (item.q.type === 'multi'
          ? '<button class="btn lg block" data-act="submit"' + (S.picked.length ? '' : ' disabled') + '>确认答案（多选）</button>'
          : '<div class="btn lg block gray" style="cursor:default">点击选项即可判定 · 单选</div>');
      } else {
        inner = prevBtn +
          '<button class="btn lg grow" data-act="' + (last ? 'result' : 'next') + '">' + (last ? '完成，看总结 →' : '下一题 →') + '</button>';
      }
    } else if (S.view === 'idiom') {
      if (iDir() === 'fill') {
        var fset = fillCur(), fitem = fset ? (fset.items || [])[S.idx] : null;
        if (!fitem) return;
        var flast = S.idx >= (fset.items || []).length - 1;
        var fprev = (S.idx > 0 ? '<button class="btn lg ghost" data-act="i-prev">上一个</button>' : '');
        if (!S.judged) {
          inner = fprev + '<div class="btn lg block gray" style="cursor:default">点击词语即可判定 · 四选一</div>';
        } else {
          inner = fprev +
            '<button class="btn lg grow" data-act="i-next">' + (flast ? '完成，看总结 →' : '下一个 →') + '</button>';
        }
      } else {
      var iitems = idiomQueue(), ii = S.idx;
      if (!iitems[ii]) return;
      var ilast = ii >= iitems.length - 1;
      var iprev = (ii > 0 ? '<button class="btn lg ghost" data-act="i-prev">上一个</button>' : '');
      if (!S.judged) {
        inner = iprev + '<div class="btn lg block gray" style="cursor:default">点击选项即可判定 · 四选一</div>';
      } else {
        inner = iprev +
          '<button class="btn lg grow" data-act="i-next">' + ((ilast && S.iMode === 'rw') ? '复习完成 →' : (ilast ? '完成，看总结 →' : '下一个 →')) + '</button>';
      }
      }
    } else if (S.view === 'calc') {
      var cit = calcCur(); if (!cit) return;
      var citems = cit.items || [], ci = S.idx;
      if (!citems[ci]) return;
      var clast = ci >= citems.length - 1;
      var cprev = (ci > 0 ? '<button class="btn lg ghost" data-act="c-prev">上一题</button>' : '');
      if (!S.judged) {
        inner = cprev + '<div class="btn lg block gray" style="cursor:default">点击选项即可判定 · 单选</div>';
      } else {
        inner = cprev +
          '<button class="btn lg grow" data-act="c-next">' + (clast ? '完成，看总结 →' : '下一题 →') + '</button>';
      }
    } else if (S.view === 'xc') {
      var xit = xcCur(); if (!xit) return;
      var xitems = xit.items || [], xi = S.idx;
      if (!xitems[xi]) return;
      var xlast = xi >= xitems.length - 1;
      var xprev = (xi > 0 ? '<button class="btn lg ghost" data-act="x-prev">上一题</button>' : '');
      if (!S.judged) {
        inner = xprev + '<div class="btn lg block gray" style="cursor:default">点击选项即可判定 · 单选</div>';
      } else {
        inner = xprev +
          '<button class="btn lg grow" data-act="x-next">' + (xlast ? '完成，看总结 →' : '下一题 →') + '</button>';
      }
    } else if (S.view === 'lj') {
      var lit2f = ljCur(); if (!lit2f) return;
      var litems = lit2f.items || [], li = S.idx;
      if (!litems[li]) return;
      var llast = li >= litems.length - 1;
      var lprev = (li > 0 ? '<button class="btn lg ghost" data-act="lj-prev">上一题</button>' : '');
      if (!S.judged) {
        inner = lprev + '<div class="btn lg block gray" style="cursor:default">点击选项即可判定 · 单选</div>';
      } else {
        inner = lprev +
          '<button class="btn lg grow" data-act="lj-next">' + (llast ? '完成，看总结 →' : '下一题 →') + '</button>';
      }
    } else if (S.view === 'learn') {
      /* 与 renderLearn() 取同一份词表：有本轮快照就用快照，避免两处取词不一致导致按钮区空掉 */
      var ws = (S.roundWords && S.roundWords.length) ? S.roundWords : maybeWords(), w = ws[S.vIdx];
      if (!w) return;
      var vprev = (S.vIdx > 0 ? '<button class="btn lg ghost" data-act="learn-prev">‹ 上一个词</button>' : '');
      if (!S.revealed) {
        inner = vprev + '<button class="btn lg block" data-act="reveal">看释义（' + (S.vIdx + 1) + '/' + ws.length + '）</button>';
      } else if (S.gmode === 2 || S.gmode === 4) {
        inner = vprev + '<div class="markrow">' +
          '<button class="mbtn err" data-mark="0">不认识 · 清零</button>' +
          '<button class="mbtn" style="background:#7c3aed;color:#fff" data-mark="3">⚡斩（本来就会）</button>' +
          '<button class="mbtn ok" data-mark="2">认识 +1</button>' +
          '</div>';
      } else if (S.gmode === 3) {
        inner = vprev + '<div class="markrow">' +
          '<button class="mbtn err" data-mark="0">不认识 · 打回①</button>' +
          '<button class="mbtn ok" data-mark="2">认识 · 毕业</button>' +
          '</div>';
      } else if (S.gmode === 1) {
        /* 滚动复习 ① 待复习：不认识 / ⚡斩（直接毕业）/ 认识 */
        inner = vprev + '<div class="markrow">' +
          '<button class="mbtn err" data-mark="0">不认识</button>' +
          '<button class="mbtn warn" data-mark="3">⚡ 斩（本来就会）</button>' +
          '<button class="mbtn ok" data-mark="2">认识</button>' +
          '</div>';
      } else {
        inner = vprev + '<div class="markrow">' +
          '<button class="mbtn err" data-mark="0">不认识</button>' +
          '<button class="mbtn warn" data-mark="1">模糊</button>' +
          '<button class="mbtn ok" data-mark="2">认识</button>' +
          '</div>';
      }
    } else if (S.view === 'review') {
      var rv = S.rev;
      if (rv && rv.pickedText) {
        inner = (rv.idx > 0 ? '<button class="btn lg ghost" data-act="rev-prev">上一题</button>' : '') +
          '<button class="btn lg block" data-act="rev-next">' + (rv.idx >= rv.list.length - 1 ? '看结果 →' : '下一题 →') + '</button>';
      } else {
        inner = '<div class="btn lg block gray" style="cursor:default">点选项作答</div>';
      }
    }
    var f = document.querySelector('.footer');
    if (!f) { f = document.createElement('div'); f.className = 'footer'; document.body.appendChild(f); }
    f.innerHTML = '<div class="inner">' + inner + '</div>';
  }
  function dropFooter() { var f = document.querySelector('.footer'); if (f) f.remove(); }

  /* ================= 背单词 · 学习页 ================= */
  function maybeWords() {
    if (S.gmode === 3) return groupCWords();
    if (S.gid) return groupWordsBy(S.gid, S.gmode || 1);
    return mergeWords(S.batch);
  }

  function renderLearn() {
    if (S.gmode === 4 && !ensureGroups(function () { applyHash(); render(); })) { appEl.innerHTML = '<div class="card">正在加载分组数据…</div>'; return; }
    /* 刷新重进分块学习：启动时 groups 还没到，词表是空的 —— 这里按快照/当前②状态补回来 */
    if (S.gmode === 4 && (!S.roundWords || !S.roundWords.length)) {
      var bsnap0 = blkSnapLoad();
      if (bsnap0 && bsnap0.blk === S.blk) S.roundWords = blkRebuild(bsnap0) || [];
      if (!S.roundWords.length) S.roundWords = blkWords(S.blk);
      S.roundLen = S.roundWords.length;
      S.vIdx = 0;
      if (!S.roundWords.length) return goBlkList();
    }
    var ws = S.roundWords || maybeWords();
    if (!ws.length) return goHome();
    if (S.vIdx >= ws.length) return renderBatchDone();
    /* 保险：切换到不同单词时，强制回到"未看释义"状态，防止残留revealed导致直接出按钮 */
    if (S._lastVIdx !== S.vIdx || S._lastGid !== S.gid) { S.revealed = false; S._lastVIdx = S.vIdx; S._lastGid = S.gid; }
    var w = ws[S.vIdx], lv = lvlOf(w.w), rel = w.rel || {}, relCn = w.relCn || {};
    var pct = Math.round(S.vIdx / (S.roundLen || ws.length) * 100);

    function relrow(k, cls, arr, cnArr, mainWord) {
      if (!arr || !arr.length) return '';
      var MC = w.cn || '';
      return '<div class="relrow"><span class="relk ' + cls + '">' + k + '</span><span class="relv">' +
        arr.map(function (x, i) { var cn = cnArr ? cnArr[i] : ''; if (!cn) { var lw = lexWord(x); if (lw) cn = lw.cn; } if (!cn && mainWord) { var w0 = String(mainWord).toLowerCase(), x0 = String(x).toLowerCase(); if ((x0.length >= w0.length && x0.indexOf(w0) === 0) || (x0.length < w0.length && w0.indexOf(x0) === 0)) cn = MC; } var s = h(x); if (cn) { s += '（' + h(cn) + '）'; if (cls === 'form' || cls === 'sound') s += '≠ ' + h(mainWord || ''); } return s; }).join('、') + '</span></div>';
    }

    /* 词形变化：forms = {n:[],v:[],adj:[],adv:[],pl:[]}，任一非空则整组渲染；空/缺省不渲染 */
    var forms = w.forms || {};
    var formsHtml =
      relrow('名词', 'form', forms.n) + relrow('动词', 'form', forms.v) +
      relrow('形容词', 'form', forms.adj) + relrow('副词', 'form', forms.adv) +
      relrow('复数', 'form', forms.pl);
    if (formsHtml) formsHtml = '<div class="wblock"><div class="relk">词形变化</div>' + formsHtml + '</div>';

    var detail = S.revealed
      ? '<div class="wcn">' + h(w.cn || '—') + '</div>' +
        (w.eg ? '<div class="wblock"><div class="relk eg">例句</div>' +
          '<div class="wtag">' + wdWrap(w.eg) + '</div>' +
          (w.egCn ? '<div class="small muted" style="margin-top:4px">' + h(w.egCn) + '</div>' : '') + '</div>' : '') +
        ((w.phrases && w.phrases.length) ? '<div class="wblock"><div class="relk">短语搭配</div>' +
          w.phrases.map(function (pp) {
            return '<div class="wtag" style="margin-top:4px"><b>' + h(pp.p) + '</b>' +
                   (pp.cn ? '<span class="small muted">（' + h(pp.cn) + '）</span>' : '') + '</div>' +
                   (pp.eg ? '<div class="small muted" style="margin-top:2px">' + wdWrap(pp.eg) + '</div>' : '');
          }).join('') + '</div>' : '') +
        formsHtml +
        morphBlock(w.w) +
        ((rel.form && rel.form.length) || (rel.sound && rel.sound.length) || (rel.syn && rel.syn.length)
          ? '<div class="wblock"><div class="relk">拓展</div>' +
            relrow('形近', 'form', rel.form, relCn.form, w.w) + relrow('音近', 'sound', rel.sound, relCn.sound, w.w) + relrow('近义', 'syn', rel.syn, relCn.syn) + '</div>'
          : (w.eg || formsHtml ? '' : '<div class="warnbox">⚠️ 这一天的例句 / 拓展还没生成 —— <b>每天早上 07:55 自动更新</b>，现在先把读音和释义记住～</div>'))
      : '<div class="wblock"><div class="relk eg">例句</div>' +
        (w.eg ? '<div class="wtag">' + wdWrap(w.eg) + '</div>' + (w.egCn ? '<div class="small muted" style="margin-top:4px">（译文在释义里）</div>' : '') : '<div class="small muted">例句暂缺</div>') + '</div>' +
        '<div class="hint-tap" data-act="reveal">点这里看释义、例句和拓展 ↗</div>';

    if (S.revealed) detail += z2eHintHtml(w);

    var headTag = '';
    if (S.gmode === 4) {
      headTag = '📦 第 ' + S.blk + ' 块 · 第 ' + blkFirst(S.blk) + '–' + blkLast(S.blk) + ' 组 · ' + (S.vIdx + 1) + '/' + (S.roundLen || ws.length) + ' 词';
    } else if (S.gmode === 3) {
      headTag = '🔑 终极复习 · ' + (S.vIdx + 1) + '/' + (S.roundLen || ws.length) + ' 词';
    } else if (S.gid) {
      headTag = (S.gmode === 2 ? '🔁 已复习 · ' : '🆕 待复习 · ') + '第 ' + S.gid + ' 组 · ' + ((GROUPS[S.gid - 1] || {}).tag || '') + ' · ' + (S.vIdx + 1) + '/' + (S.roundLen || ws.length) + ' 词';
    } else {
      headTag = fmtDate(vDateOf(S.batch)) + ' · 第 ' + w.n + ' 词';
    }
    var sideTag = '';
    if (S.gmode === 4) {
      var ge4 = gstate.w[gKey(w.w)] || { n: 0 };
      sideTag = '<span class="tag gray">第 ' + (w.g || '?') + ' 组</span><span class="tag">连对 ' + Math.min(ge4.n || 0, 3) + '/3</span>';
    } else if (S.gid && S.gmode === 2) {
      var ge = gstate.w[gKey(w.w)] || { n: 0 };
      sideTag = '<span class="tag">连对 ' + Math.min(ge.n || 0, 3) + '/3</span>';
    } else if (lv !== null) {
      sideTag = '<span class="tag ' + (lv === 2 ? 'ok' : (lv === 1 ? '' : 'gray')) + '">上次：' + ['不认识', '模糊', '认识'][lv] + '</span>';
    }

    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="' + (S.gmode === 4 ? 'vblk' : (S.gid ? 'vgroups' : 'home')) + '">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<button class="iconbtn" data-act="autosay" title="自动朗读' + (autoSayOn() ? '（开）' : '（关）') + '">' + (autoSayOn() ? '🔈' : '🔇') + '</button>' +
      '<span class="count">' + (S.vIdx + 1) + ' / ' + (S.roundLen || ws.length) + '</span></div>' +
      '<div class="card wordcard">' +
      '<div class="between" style="margin-bottom:6px"><span class="tag">' + headTag + '</span>' +
      sideTag +
      '</div>' +
      '<div class="wordline"><span class="word" data-act="say">' + h(w.w) + '</span>' +
      '<button class="spk" data-act="say" title="发音">🔊</button></div>' +
      (w.ph ? '<div class="phon">/' + h(String(w.ph).replace(/^\/|\/$/g, '')) + '/</div>' : '') +
      detail +
      '</div>' +
      '<div class="card small muted">卡片式背诵：先想，再看答案，然后如实标一下掌握程度 —— 标注结果会进生词本，复习优先考它们。</div>';

    autoSayWord((S.gmode === 4 ? 'B' + S.blk : (S.gid ? 'G' + S.gid : 'L' + S.batch)) + ':' + S.vIdx, w.w, w.eg || '');
    renderFooter();
  }

  function renderBatchDone() {
    var ws = ((S.gid || S.gmode === 3) && S.roundWords && S.roundWords.length) ? S.roundWords : maybeWords(), known = 0, fuzzy = 0, no = 0, zhan = 0;
    ws.forEach(function (x) {
      var v = lvlOf(x.w);
      var kk = gKey(x.w), ee = gstate.w[kk];
      if (ee && ee.st === 'd') zhan++;
      if (v === 2) known++; else if (v === 1) fuzzy++; else if (v === 0) no++;
    });
    var total = ws.length;
    var pct = total ? Math.round(known / total * 100) : 0;
    var deg = pct * 3.6;
    var color = pct >= 80 ? 'var(--ok)' : (pct >= 50 ? 'var(--primary)' : 'var(--err)');

    /* 本组全部单词一览（纵向列表，最后加深印象） */
    var groupList = ws.map(function (x) {
      var v = lvlOf(x.w), kk = gKey(x.w), ee = gstate.w[kk];
      var cls = v === 2 ? 'ok' : (v === 1 ? 'warn' : 'err');
      var tag;
      if (ee && ee.st === 'd') { tag = '<span class="wdot" style="background:#7c3aed;color:#fff">⚡斩</span>'; }
      else tag = '<span class="wdot ' + cls + '">' + ['不认识', '模糊', '认识'][v === null ? 0 : v] + '</span>';
      var ph = (x.ph ? '<span class="small muted" style="margin-left:6px">/' + h(x.ph) + '/</span>' : '');
      return '<div class="wrow"><b>' + h(x.w) + '</b>' + ph + '<span class="small muted" style="flex:1;text-align:right;margin-right:8px">' + h(String(x.cn || '').slice(0, 22)) + '</span>' + tag + '</div>';
    }).join('');
    var groupListCard = '<div class="card" style="margin-bottom:14px"><div class="block-title">📋 本组全部单词（最后过一遍加深印象）</div>' + groupList + '</div>';

    /* ---- 分组滚动复习三轮：完成页（①进② / ②滚 / ③毕业） ---- */
    if (S.gid || S.gmode === 3) {
      var gN = groupNext(S.gid);
      if (S.gmode === 3) {
        var cst = S.cStat || { grad: 0, back: 0 }, cL = groupCLeft();
        var cTitle = cL ? ('✅ 本批背完：毕业 ' + cst.grad + ' · 打回① ' + cst.back + '，终极池还剩 ' + cL + ' 词') : '🎉 终极池已清空，全部毕业！';
        appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vgroups">‹</button>' +
          '<span class="grow small muted">🔑 终极复习</span></div>' +
          '<div class="card"><div class="score">' +
          '<div class="verdict">' + cTitle + '</div>' +
          '<div class="small muted">认识（毕业）' + cst.grad + ' · 不认识（打回①）' + cst.back + '</div></div></div>' +
          groupListCard +
          '<div style="height:80px"></div>' +
          (cL
            ? '<div style="position:fixed;bottom:0;left:0;right:0;background:#fff;padding:12px 16px;border-top:1px solid #e9edf7;z-index:99;box-shadow:0 -2px 10px rgba(0,0,0,.06)"><div class="row" style="gap:10px">' +
              '<button class="btn ghost grow" data-act="vgroups">📋 返回</button>' +
              '<button class="btn grow" data-act="glrn3">继续背下一批 →</button></div></div>'
            : '<div style="position:fixed;bottom:0;left:0;right:0;background:#fff;padding:12px 16px;border-top:1px solid #e9edf7;z-index:99;box-shadow:0 -2px 10px rgba(0,0,0,.06)"><div class="row" style="gap:10px">' +
              '<button class="btn grow" data-act="vgroups">📋 返回滚动复习</button></div></div>');
        dropFooter();
        return;
      }
      if (S.gmode === 2) {
        var leftN = groupWordsBy(S.gid, 2).length;
        var times2 = (gstate.gcnt && gstate.gcnt[S.gid]) || 0;
        var verdict2 = leftN ? ('✅ 第 ' + S.gid + ' 组第 ' + times2 + ' 遍滚完，还剩 ' + leftN + ' 词继续滚（连对 3 次进 ③）') : ('🎉 第 ' + S.gid + ' 组全部进入终极复习！');
        appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vgroups">‹</button>' +
          '<span class="grow small muted">🔁 第 ' + S.gid + ' 组 · ' + ((GROUPS[S.gid - 1] || {}).tag || '') + '</span></div>' +
          '<div class="card"><div class="score">' +
          '<div class="ring" style="background:conic-gradient(' + color + ' ' + deg + 'deg,#e9edf7 ' + deg + 'deg)">' +
          '<div class="inner"><b>' + pct + '%</b><span>认识率</span></div></div>' +
          '<div class="verdict">' + verdict2 + '</div>' +
          '<div class="small muted">认识 ' + known + ' · 模糊 ' + fuzzy + ' · 不认识 ' + no + (zhan ? ' · ⚡斩 ' + zhan : '') + '</div></div></div>' +
          groupListCard +
          '<div style="height:80px"></div>' +
          '<div style="position:fixed;bottom:0;left:0;right:0;background:#fff;padding:12px 16px;border-top:1px solid #e9edf7;z-index:99;box-shadow:0 -2px 10px rgba(0,0,0,.06)"><div class="row" style="gap:10px">' +
          '<button class="btn ghost grow" data-act="vgroups">📋 返回</button>' +
          (leftN ? '<button class="btn ghost grow" data-act="glrn2" data-gid="' + S.gid + '">继续滚本组</button>' : '') +
          '<button class="btn grow" data-act="glrn2" data-gid="' + gN + '">跳下一组 →</button></div></div>';
        dropFooter();
        return;
      }
      /* ① 初学完成：整组进 ②（认识次数从 0 开始） */
      groupWords(S.gid).forEach(function (x) {
        var kk = gKey(x.w), ee = gstate.w[kk];
        if (!ee || ee.st === 'a') gstate.w[kk] = { g: S.gid, st: 'b', n: 0 };
      });
      gstate.c = gsCList(gstate.w);
      /* ① 初学不计数：轮次只在 ② 每滚完一整遍时 +1，避免“刚进②就显示已滚1遍” */
      saveGState();
      appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="vgroups">‹</button>' +
        '<span class="grow small muted">🆕 第 ' + S.gid + ' 组 · ' + ((GROUPS[S.gid - 1] || {}).tag || '') + '</span></div>' +
        '<div class="card"><div class="score">' +
        '<div class="ring" style="background:conic-gradient(' + color + ' ' + deg + 'deg,#e9edf7 ' + deg + 'deg)">' +
        '<div class="inner"><b>' + pct + '%</b><span>认识率</span></div></div>' +
        '<div class="verdict">✅ 第 ' + S.gid + ' 组已背完，整组进入 ② 已复习（从 0 次开始滚，连对 3 次进 ③）。</div>' +
        '<div class="small muted">认识 ' + known + ' · 模糊 ' + fuzzy + ' · 不认识 ' + no + (zhan ? ' · ⚡斩 ' + zhan : '') + '</div></div></div>' +
        groupListCard +
        '<div style="height:80px"></div>' +
        '<div style="position:fixed;bottom:0;left:0;right:0;background:#fff;padding:12px 16px;border-top:1px solid #e9edf7;z-index:99;box-shadow:0 -2px 10px rgba(0,0,0,.06)"><div class="row" style="gap:10px">' +
        '<button class="btn ghost grow" data-act="vgroups">📋 返回</button>' +
        '<button class="btn grow" data-act="glrn1" data-gid="' + gN + '">背下一组（第 ' + gN + ' 组）→</button></div></div>';
      dropFooter();
      return;
    }

    var list = ws.map(function (x) {
      var v = lvlOf(x.w), cls = v === 2 ? 'ok' : (v === 1 ? 'warn' : 'err');
      return '<div class="wrow"><b>' + h(x.w) + '</b><span class="small muted">' + h(String(x.cn || '').slice(0, 18)) + '</span>' +
        '<span class="wdot ' + cls + '">' + ['不认识', '模糊', '认识'][v === null ? 0 : v] + '</span></div>';
    }).join('');

    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="open-day">‹</button>' +
      '<span class="grow small muted">' + fmtDate(vDateOf(S.batch)) + ' · ' + total + ' 词</span></div>' +
      '<div class="card"><div class="score">' +
      '<div class="ring" style="background:conic-gradient(' + color + ' ' + deg + 'deg,#e9edf7 ' + deg + 'deg)">' +
      '<div class="inner"><b>' + pct + '%</b><span>认识率</span></div></div>' +
      '<div class="verdict">' + (pct >= 80 ? '这天很稳，明天快速过一遍就行' : pct >= 50 ? '一半以上有印象，模糊词多滚两轮' : '生词偏多，建议今天就再刷一遍这天的词') + '</div>' +
      '<div class="small muted">认识 ' + known + ' · 模糊 ' + fuzzy + ' · 不认识 ' + no + '</div></div></div>' +
      '<div class="card"><div class="block-title">📋 这天词表</div>' + list + '</div>' +
      '<div class="row" style="gap:10px;margin-bottom:20px">' +
      '<button class="btn ghost grow" data-act="redo-batch">重背这 50 词</button>' +
      '<button class="btn grow" data-act="learn-next">下一天 →</button></div>';
    dropFooter();
  }

  /* ================= 背单词 · 复习（英译中测试） ================= */
  function startReview(limit) {
    var due = dueWords();
    if (!due.length) { toast('生词本是空的，先去背一批吧'); return; }
    var pool = due.slice(0, limit || 20);
    shuffle(pool);
    S.rev = { list: pool, idx: 0, picked: null, right: 0, wrong: [], locked: false, cache: {} };
    S.view = 'review';
    syncHash();
    render();
  }

  function revQuestion() {
    var r = S.rev, w = r.list[r.idx];
    /* 同一题复用同一组选项 → A/B/C/D 位置固定，选完不乱跳 */
    if (r.cache && r.cache[r.idx]) return r.cache[r.idx];
    var opts = [w.cn];
    var guard = 0;
    while (opts.length < 4 && guard++ < 200) {
      var c = PLAN[Math.floor(Math.random() * PLAN.length)];
      if (!c || c.w === w.w) continue;
      if (opts.indexOf(c.cn) < 0) opts.push(c.cn);
    }
    shuffle(opts);
    var q = { w: w, opts: opts };
    if (r.cache) r.cache[r.idx] = q;
    return q;
  }

  function renderReview() {
    var r = S.rev;
    if (!r) return goHome();
    if (r.idx >= r.list.length) return renderReviewDone();
    var q = revQuestion(), w = q.w;
    var pct = Math.round(r.idx / r.list.length * 100);

    var opts = q.opts.map(function (o, k) {
      var key = LETTERS[k], cls = 'opt';
      var isAns = o === w.cn, picked = r.pickedText === o;
      if (r.pickedText) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-ropt="' + h(o) + '"' + (r.pickedText ? ' disabled' : '') + '>' +
        '<span class="k">' + key + '</span><span class="grow">' + h(o) + '</span></button>';
    }).join('');

    var fb = '';
    if (r.pickedText) {
      var ok = r.pickedText === w.cn;
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 记住了' : '❌ 还是没记住') + '</h4>' +
        '<div class="ans">' + h(w.w) + '　' + h(w.cn) + '</div></div>' +
        (ok ? '' : '<div class="card small muted">它已留在生词本，下次复习还会考到。</div>');
    }

    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="home">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (r.idx + 1) + ' / ' + r.list.length + '</span></div>' +
      '<div class="card wordcard"><div class="small muted" style="margin-bottom:8px">选出正确的中文释义</div>' +
      '<div class="wordline"><span class="word" data-act="say-review">' + h(w.w) + '</span>' +
      '<button class="spk" data-act="say-review" title="发音">🔊</button></div>' +
      (w.ph ? '<div class="phon">/' + h(String(w.ph).replace(/^\/|\/$/g, '')) + '/</div>' : '') + '</div>' +
      '<div class="card"><div class="opts">' + opts + '</div></div>' + fb;

    renderFooter();
  }

  function renderReviewDone() {
    var r = S.rev, total = r.list.length, right = r.right;
    var pct = total ? Math.round(right / total * 100) : 0;
    var deg = pct * 3.6;
    var color = pct >= 80 ? 'var(--ok)' : (pct >= 50 ? 'var(--primary)' : 'var(--err)');
    var wrongHtml = r.wrong.length
      ? r.wrong.map(function (x) {
        return '<div class="wrow"><b>' + h(x.w) + '</b><span class="small muted">' + h(x.cn) + '</span>' +
          '<span class="wdot err">还要再看</span></div>';
      }).join('')
      : '<div class="small muted">全对，生词本这一轮清干净了 🎉</div>';

    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small muted">复习结果</span></div>' +
      '<div class="card"><div class="score">' +
      '<div class="ring" style="background:conic-gradient(' + color + ' ' + deg + 'deg,#e9edf7 ' + deg + 'deg)">' +
      '<div class="inner"><b>' + pct + '%</b><span>答对率</span></div></div>' +
      '<div class="verdict">' + (pct >= 80 ? '生词基本拿下，继续保持' : pct >= 50 ? '有印象，明天再滚一轮' : '这批生词还生，建议重背一遍') + '</div>' +
      '<div class="small muted">答对 ' + right + ' / ' + total + '</div></div></div>' +
      '<div class="card"><div class="block-title">📌 还要再看的词</div>' + wrongHtml + '</div>' +
      '<div class="row" style="gap:10px;margin-bottom:20px">' +
      '<button class="btn ghost grow" data-act="review">再来一轮</button>' +
      '<button class="btn grow" data-act="home">返回首页</button></div>';
    dropFooter();
  }

  /* ================= 刷题 · 结算页 ================= */
  function renderResult() {
    var it = currentIssue(); if (!it) return goHome();
    var items = it.items || [], p = progOf(it.issue);
    var right = 0, wrong = [];
    items.forEach(function (item, i) {
      var a = p.ans[i]; if (a && a.ok) right++; else if (a) wrong.push({ i: i, item: item, a: a });
    });
    var done = items.filter(function (_, i) { return p.ans[i]; }).length;
    var total = items.length, rate = total ? Math.round(right / total * 100) : 0;
    var deg = rate * 3.6;
    var color = rate >= 80 ? 'var(--ok)' : (rate >= 60 ? 'var(--primary)' : 'var(--err)');
    var verdict = rate >= 90 ? '稳，这期可以跳过复看' : rate >= 70 ? '不错，重点看错题' : rate >= 50 ? '基础还行，易错点要再背' : '这期得回炉，建议重做一遍';

    var sm = it.summary || {};
    var wrongHtml = wrong.length ? wrong.map(function (w) {
      return '<div class="wi"><span class="n">' + (w.i + 1) + '</span><span class="t">' +
        '<b>' + h((w.item.kp || {}).title || '') + '</b>' +
        '<span class="a">你选 ' + (w.a.pick.join('') || '-') + '　正确 ' + (w.item.q.answer || []).join('') + '</span></span></div>';
    }).join('') : '<div class="small muted">全部答对，没有错题 🎉</div>';

    var onelines = (sm.oneLiners || []).map(function (x, k) {
      return '<div class="oneline"><span class="i">' + (k + 1) + '</span><span>' + h(x) + '</span></div>';
    }).join('');

    var pitfalls = (sm.pitfalls || []).map(function (g) {
      return '<div class="pitline">' + h(Array.isArray(g) ? g.join('　｜　') : g) + '</div>';
    }).join('');

    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small muted">第 ' + it.issue + ' 期 · ' + fmtDate(it.date) + '</span>' +
      '<span class="small muted">已答 ' + done + '/' + total + '</span></div>' +
      '<div class="card"><div class="score">' +
      '<div class="ring" style="background:conic-gradient(' + color + ' ' + deg + 'deg,#e9edf7 ' + deg + 'deg)">' +
      '<div class="inner"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      '<div class="verdict">' + verdict + '</div>' +
      '<div class="small muted">答对 ' + right + ' / ' + total + ' 题</div></div></div>' +
      '<div class="card"><div class="block-title">❌ 错题回顾</div><div class="wronglist">' + wrongHtml + '</div></div>' +
      '<div class="card"><div class="block-title">⚡ 全部知识点速记</div>' + (onelines || '<div class="small muted">暂无</div>') + '</div>' +
      (pitfalls ? '<div class="card"><div class="block-title">🔍 易错对照</div>' + pitfalls + '</div>' : '') +
      (sm.next ? '<div class="card"><div class="block-title">📌 下期方向</div><div class="recap">' + h(sm.next) + '</div></div>' : '') +
      (function () {
        var nxtQ = null;
        for (var qk = 0; qk < ISSUES.length; qk++) {
          var qi = ISSUES[qk];
          if (qi.issue <= it.issue) continue;
          var qp = progOf(qi.issue), qd = (qp.ans ? Object.keys(qp.ans).length : 0);
          if (qd < (qi.items || []).length) { nxtQ = qi; break; }
        }
        return '<div class="row" style="gap:10px;margin-bottom:20px">' +
          '<button class="btn ghost" data-act="retry">重做这期</button>' +
          (nxtQ ? '<button class="btn grow" data-act="quiz-next" data-qn="' + nxtQ.issue + '">继续下一期 →</button>' : '') +
          '<button class="btn ghost" data-act="home">返回首页</button></div>';
      })()
    dropFooter();
  }

  /* ================= 云同步页 ================= */
  function renderSync() {
    var head = '<div class="topbar"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small muted">账号与同步</span></div>';
    if (!ACCT.id) {
      var lp = curProfile();
      appEl.innerHTML = head +
        '<div class="card"><div class="kptitle">还没登录账号</div>' +
        '<div class="small muted" style="margin-top:6px">你现在是<b>离线模式</b>：本机档案「' + h(lp ? lp.name : '—') + '」的数据只存在这台设备里。登录或注册一个 ID，就能把这份数据带上云端，之后手机 / 平板 / 电脑都同步。</div>' +
        '<div class="row" style="gap:10px;margin-top:14px">' +
        '<button class="btn grow" data-act="go-gate">登录 / 注册（同步本机数据）</button>' +
        '<button class="btn ghost" data-act="wipe-local">清除本机数据</button></div></div>' +
        '<div class="card small muted">📌 登录时如果 ID 和本机档案同名，或本机只有一个「还没绑账号的」离线档，本机的进度、生词本、日志会自动跟着这个 ID 走；本机已有别的账号时不会被抄走。</div>';
      dropFooter(); return;
    }
    var st = ACCT.busy ? '同步中…' : (ACCT.status || '已就绪');
    var doneQ = 0, mastery = 0, stars = 0, diaryDays = 0;
    Object.keys(store.p || {}).forEach(function (k) { doneQ += Object.keys((store.p[k] || {}).ans || {}).length; });
    Object.keys(vstore.w || {}).forEach(function (k) {
      if (vstore.w[k] > 0) mastery++;
      if (vstore.w[k] >= 2) stars++;
    });
    var dd = loadDiary();
    Object.keys(dd).forEach(function (k) { var e = normEntry(dd[k]); if (e && String(e.t || '').trim()) diaryDays++; });
    appEl.innerHTML = head +
      '<div class="card"><div class="kptitle">当前账号</div>' +
      '<div class="acctid" data-act="acc-copy">' + h(ACCT.id) + '<span class="small muted">  （点一下复制）</span></div>' +
      '<div class="small muted" style="margin-top:8px">换手机 / 换平板 / 换电脑：打开同一个网址 → 登录页填 <b>' + h(ACCT.id) + '</b> + 你的密码 → 你的进度、生词本、日志都会跟过来。</div>' +
      '<div class="row" style="gap:10px;margin-top:14px">' +
      '<button class="btn grow" data-act="acc-now">' + (ACCT.busy ? '同步中…' : '立即同步') + '</button>' +
      '<button class="btn ghost" data-act="acc-copy">复制 ID</button></div>' +
      '<div class="small muted" style="margin-top:10px">状态：' + h(st) + ' ｜ 上次同步：' + (ACCT.at ? new Date(ACCT.at).toLocaleString() : '—') + '</div></div>' +
      '<div class="card"><div class="block-title">这个 ID 的数据</div>' +
      '<div class="wrow"><b>刷题</b><span class="small muted">已作答 ' + doneQ + ' 题</span></div>' +
      '<div class="wrow"><b>单词</b><span class="small muted">掌握 ' + mastery + ' 个（其中 ' + stars + ' 个已熟）</span></div>' +
      '<div class="wrow"><b>日志</b><span class="small muted">写了 ' + diaryDays + ' 天</span></div>' +
      '<div class="wrow"><b>错题本</b><span class="small muted">在册 ' + wAll().length + ' 道 · 已毕业 ' + (wrong.grad || 0) + ' 道</span></div>' +
      '<div class="wrow"><b>错词本</b><span class="small muted">在册 ' + iAll().length + ' 个 · 已毕业 ' + (iwrong.grad || 0) + ' 个</span></div>' +
      '<div class="wrow"><b>模考</b><span class="small muted">考过 ' + examRecs().length + ' 次</span></div>' +
      '<div class="small muted" style="margin-top:10px">这些数据每次改动会自动上传（约 2 秒后），登录其他设备时自动合并 —— 两边都改也不会互相盖掉，按条目取新的那一份。</div></div>' +
      '<div class="card"><div class="block-title">💾 备份（保险用）</div>' +
      '<div class="small muted">云端同步是"实时互备"，但它依赖第三方免费存储。留一份本地文件更稳：换设备、清缓存、将来换后端都能导回来。</div>' +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      '<button class="btn grow" data-act="bk-export">⬇️ 导出备份</button>' +
      '<button class="btn ghost grow" data-act="bk-import">⬆️ 导入备份</button></div>' +
      '<input id="bkpfile" type="file" accept=".json,application/json" style="display:none">' +
      '<div class="small muted" style="margin-top:10px">导入是<b>合并</b>（不会清掉现在的东西），不是覆盖。</div></div>' +
      '<div class="card small muted">⚠️ 再提醒一次：密码在浏览器里校验、数据存在免费公开存储上，属于「够用级的门」。别用其他账号的密码，别放敏感内容。</div>' +
      '<div class="row" style="gap:10px;margin-bottom:24px">' +
      '<button class="btn ghost grow" data-act="logout">退出登录</button>' +
      '<button class="btn ghost grow danger" data-act="wipe-local">清除本机数据</button></div>';
    dropFooter();
  }


  var LAST_RENDER_VIEW = null;
  function render() {
    if (!PID) { hideWm(); renderGate(); window.scrollTo(0, 0); return; }
    var need = dataNeed();
    if (need.length) {
      showWm('🍉 正在加载「' + (SUBJECT_NAMES[S.subject] || '内容') + '」数据…');
      loadDataFiles(need, function () {
        refreshGlobals();
        hideWm();
        render();
      }, function () {
        hideWm();
        refreshGlobals();
        toast('数据加载失败，页面已显示本地记录，可点重试');
        render();
      });
      return;
    }
    if (LAST_RENDER_VIEW !== S.view) { LAST_RENDER_VIEW = S.view; S._saidKey = null; }
    if (S.view !== 'news' && NSP && NSP.on) nsStop('已停止朗读');
    if (S.view === 'home') { dropFooter(); renderHome(); }
    else if (S.view === 'grp') { dropFooter(); renderGroupHome(); }
    else if (S.view === 'quiz') renderQuiz();
    else if (S.view === 'idiom') { if (iDir() === 'fill') renderFill(); else renderIdiom(); }
    else if (S.view === 'filldone') { dropFooter(); renderFillDone(); }
    else if (S.view === 'iwrong') { dropFooter(); iWrongHome(); }
    else if (S.view === 'idiomdone') { dropFooter(); renderIdiomDone(); }
    else if (S.view === 'calc') renderCalc();
    else if (S.view === 'xc') renderXc();
    else if (S.view === 'xcdone') { dropFooter(); renderXcDone(); }
    else if (S.view === 'ljdrill') { dropFooter(); renderLjDrillHome(); }
    else if (S.view === 'lj') renderLj();
    else if (S.view === 'ljdone') { dropFooter(); renderLjDone(); }
    else if (S.view === 'phq') renderPhraseQ();
    else if (S.view === 'phdone') { dropFooter(); renderPhraseDone(); }
    else if (S.view === 'sbook') { dropFooter(); renderSBookHome(); }
    else if (S.view === 'sbrev') { dropFooter(); renderSBRev(); }
    else if (S.view === 'sbdone') { dropFooter(); renderSBDone(); }
    else if (S.view === 'sbcard') { dropFooter(); renderSBCard(); }
    else if (S.view === 'sbcarddone') { dropFooter(); renderSBCardDone(); }
    else if (S.view === 'wddetail') { dropFooter(); renderWordDetail(); }
    else if (S.view === 'calcdone') { dropFooter(); renderCalcDone(); }
    else if (S.view === 'result') renderResult();
    else if (S.view === 'learn') renderLearn();
    else if (S.view === 'batchdone') renderBatchDone();
    else if (S.view === 'vgroups') renderGroups();
    else if (S.view === 'hf') renderHf();
    else if (S.view === 'hflearn') renderHfLearn();
    else if (S.view === 'hfdone') { dropFooter(); renderHfDone(); }
    else if (S.view === 'glist') renderGroupList();
    else if (S.view === 'syn') renderSyn();
    else if (S.view === 'blk') { dropFooter(); renderBlk(); }
    else if (S.view === 'blkdone') renderBlkDone();
    else if (S.view === 'review') renderReview();
    else if (S.view === 'revdone') renderReviewDone();
    else if (S.view === 'sync') renderSync();
    else if (S.view === 'stat') renderStats();
    else if (S.view === 'day') renderDay();
    else if (S.view === 'read') renderRead();
    else if (S.view === 'wrong') renderWrongHome();
    else if (S.view === 'wredo') renderWrongQ();
    else if (S.view === 'exam') renderExamHome();
    else if (S.view === 'examq') renderExamQ();
    else if (S.view === 'examdone') renderExamDone();
    else if (S.view === 'wkhome') { dropFooter(); renderWeekendHome(); }
    else if (S.view === 'wkq') renderWeekendQ();
    else if (S.view === 'wkdone') { dropFooter(); renderWeekendDone(); }
    else if (S.view === 'dict') renderDict();
    else if (S.view === 'z2e') { dropFooter(); renderZ2e(); }
    else if (S.view === 'dictdone') renderDictDone();
    else if (S.view === 'drill') renderDrill();
    else if (S.view === 'diaryday') renderDiaryDayView();
    else if (S.view === 'ohome' || S.view === 'ocat') { dropFooter(); renderOutline(); }
    else if (S.view === 'news') renderNewsDetail();
    else if (S.view === 'brief') { dropFooter(); appEl.innerHTML = renderBriefDetail(); }
    else if (S.view === 'brftopic') { dropFooter(); appEl.innerHTML = renderBriefTopic(); }
    else if (S.view === 'bankq') { dropFooter(); renderBankQ(); }
    else if (S.view === 'bk') { dropFooter(); renderBk(); }
    else if (S.view === 'wb') { dropFooter(); renderWbHome(); }
    else if (S.view === 'paper') { dropFooter(); appEl.innerHTML = renderPaperHome(); }
    else if (S.view === 'paperview') { dropFooter(); appEl.innerHTML = renderPaperView(); }
    else { dropFooter(); renderHome(); }
    window.scrollTo(0, 0);
  }

  function hashOf() {
    if (S.subject === 'viz') return S.view === 'vizpt' ? '#/viz/pt' : '#/viz';
    if (S.subject === 'study') return '#/study';
    if (S.subject === 'tech') return '#/tech';
    if (S.subject === 'topic') return '#/topic';
    if (S.view === 'home' && S.subject === 'cover') return '#/';
    if (S.view === 'grp') return '#/grp/' + (S.ggid || '');
    if (S.view === 'quiz') return '#/q/' + S.issueId + '/' + (S.idx + 1);
    if (S.view === 'idiom') {
      if (iDir() === 'fill') { if (S.iMix && S.iMix.length) return '#/if/' + S.fId; return '#/if/' + S.fId + '/' + (S.idx + 1); }
      if (S.iMode === 'rw') return '#/iw';
      if (S.iMix && S.iMix.length) return '#/i/' + S.idioId;   /* 混入了错词时队列和期号错位，不给深链定位 */
      return '#/i/' + S.idioId + '/' + (S.idx + 1);
    }
    if (S.view === 'iwrong') return '#/iw';
    if (S.view === 'filldone') return '#/if/' + S.fId;
    if (S.view === 'idiomdone') return '#/i/' + S.idioId;
    if (S.view === 'calcdone') return '#/c/' + S.calcId;
    if (S.view === 'xcdone') return '#/x/' + S.xcId;
    if (S.view === 'xc') return '#/x/' + S.xcId + '/' + (S.idx + 1);
    if (S.view === 'ljdrill') return '#/ljdrill';
    if (S.view === 'ljdone') return '#/lj/' + S.ljId;
    if (S.view === 'lj') return '#/lj/' + S.ljId + '/' + (S.idx + 1);
    if (S.view === 'calc') return '#/c/' + S.calcId + '/' + (S.idx + 1);
    if (S.view === 'phq') return '#/vp/' + (S.idx + 1);
    if (S.view === 'phdone') return '#/vp';
    if (S.view === 'sbook') return '#/sb';
    if (S.view === 'sbrev' || S.view === 'sbdone') return '#/sr';
    if (S.view === 'home' && S.subject === 'vocab' && vDir() === 'p') return '#/vp';
    if (S.view === 'home' && S.subject === 'idiom') return '#/i';
    if (S.view === 'home' && S.subject === 'calc') return '#/c';
    if (S.view === 'home' && S.subject === 'xc') return '#/x';
    if (S.view === 'home' && S.subject === 'lj') return '#/lj';
    if (S.view === 'result') return '#/r/' + S.issueId;
    if (S.view === 'learn' && S.gmode === 4) return '#/v/blk/' + S.blk;
    if (S.view === 'blkdone') return '#/v/blk/' + S.blk + '/done';
    if (S.view === 'blk') return '#/v/blk';
    if (S.view === 'learn') return S.gmode === 3 ? '#/v/c' : (S.gid ? ('#/v/g/' + S.gid + '/' + S.gmode) : ('#/v/b/' + S.batch));
    if (S.view === 'batchdone') return S.gmode === 3 ? '#/v/c' : (S.gid ? ('#/v/g/' + S.gid + '/' + S.gmode + '/done') : ('#/v/b/' + S.batch + '/done'));
    if (S.view === 'vgroups') return '#/v/groups';
    if (S.view === 'hf') return '#/v/hf';
    if (S.view === 'hflearn') return S.hfMode === 3 ? '#/v/hf/final' : ('#/v/hf/' + S.hfG);
    if (S.view === 'hfdone') return S.hfMode === 3 ? '#/v/hf/final/done' : ('#/v/hf/' + S.hfG + '/done');
    if (S.view === 'syn') return '#/v/syn';
    if (S.view === 'glist') return '#/v/groups/' + S.gcol;
    if (S.view === 'review' || S.view === 'revdone') return '#/v/rev';
    if (S.view === 'day') return '#/v/day/' + S.batch;
    if (S.view === 'read') return '#/v/read/' + S.batch;
    if (S.view === 'dict') return '#/v/dict/' + S.batch;
    if (S.view === 'z2e') return '#/z2e' + (S.z2eQ ? '/' + encodeURIComponent(S.z2eQ) : '');
    if (S.view === 'wrong' || S.view === 'wredo') return '#/wrong';
    if (S.view === 'exam' || S.view === 'examq' || S.view === 'examdone') return '#/exam';
    if (S.view === 'wkhome') return '#/wk';
    if (S.view === 'wkq') return '#/wk/' + S.wkId + '/' + (S.wkI + 1);
    if (S.view === 'wkdone') return '#/wk/' + S.wkId;
    if (S.view === 'drill') return '#/w';
    if (S.view === 'ohome' || S.view === 'ocat') return '#/o' + (S.oCat ? '/' + S.oCat + (S.oOpen ? '/' + encodeURIComponent(S.oOpen) : '') : '');
    if (S.view === 'sync') return '#/sync';
    if (S.view === 'stat') return '#/stat';
    if (S.view === 'diaryday') return '#/d/' + S.diaryDate;
    if (S.view === 'home' && S.subject === 'diary') return '#/d';
    if (S.view === 'news') return '#/n/' + S.newsId;
    if (S.view === 'brief') return '#/brf/' + S.brfId;
    if (S.view === 'brftopic') return '#/brf/t/' + encodeURIComponent(S.brfTopic || '全部');
    if (S.view === 'home' && S.subject === 'gold') return S.goldCat && S.goldCat !== '全部' ? '#/g/' + encodeURIComponent(S.goldCat) : '#/g';
    if (S.view === 'home' && S.subject === 'news') return '#/n';
    if (S.view === 'home' && S.subject === 'brief') return '#/brf';
    if (S.view === 'bankq' && S.bank) return '#/bank/' + S.bank.mod + '/' + (S.bank.mode === 'mix' ? 'mix' : (S.bank.mode === 'real' ? 'real' : encodeURIComponent(S.bank.topic))) + '/' + (S.bank.idx + 1);
    if (S.view === 'bk' && S.bkId) return '#/bk/' + S.bkId;
    if (S.view === 'wb') return '#/wb';
    if (S.view === 'paper') return '#/paper';
    if (S.view === 'paperview' && S.paperId) return '#/paper/' + S.paperId;
    if (S.view === 'home' && S.subject === 'bank') return '#/bank';
    if (S.view === 'home' && S.subject === 'daily') return '#/daily';
    if (S.view === 'home' && S.subject === 'sl') return S.slCat && S.slCat !== '全部' ? '#/sl/' + encodeURIComponent(S.slCat) : '#/sl';
    return '#/';
  }
  function syncHash() {
    try { if (location.hash !== hashOf()) history.replaceState(null, '', hashOf()); } catch (e) {}
  }
  function goHome() {
    S.view = 'home'; S.subject = 'cover'; S.issueId = null; dropFooter(); syncHash(); render();
  }
  function goNews(id) {
    if (NSP && NSP.on) nsStop('已停止朗读');
    NSP.resume = undefined;
    S.subject = 'news'; S.view = 'news'; S.newsId = id; newsMarkRead(id); dropFooter(); syncHash(); render();
  }
  function goGold(cat) {
    S.subject = 'gold'; S.view = 'home'; S.goldCat = cat || '全部'; dropFooter(); syncHash(); render();
  }
  function goQuiz(id, idx) {
    S.subject = 'quiz'; S.view = 'quiz'; S.issueId = id; S.idx = idx || 0; S.picked = []; S.judged = false;
    syncHash(); render();
  }
  function goResult() { S.view = 'result'; dropFooter(); syncHash(); render(); }
  function goSync() { S.view = 'sync'; dropFooter(); syncHash(); render(); }
  function goLearn(b, i) {
    S.subject = 'vocab'; S.view = 'learn'; S.batch = b; S.gid = null;
    S.vIdx = (i === undefined || i === null) ? firstOpenIdx(b) : i; S.revealed = false;
    syncHash(); render();
  }
  function goDay(b) {
    S.subject = 'vocab'; S.view = 'day'; S.batch = b; S.gid = null; dropFooter(); syncHash(); render();
  }
  function goGroups() {
    S.subject = 'vocab'; S.view = 'vgroups'; S.gid = null; S.gcol = 1; S.gpage = S.gpage || 1; dropFooter(); syncHash(); render();
  }
  function goGroupList(gcol) {
    S.subject = 'vocab'; S.view = 'glist'; S.gcol = gcol || 1; S.gid = null; dropFooter(); syncHash(); render();
  }
  /* 本轮词表快照：刷新/回退重进时按原顺序恢复，避免池子缩短导致索引错位、跳词 */
  function roundSnapSave() {
    try {
      sessionStorage.setItem('kg_round_snap', JSON.stringify({
        gid: S.gid, gmode: S.gmode || 1,
        keys: (S.roundWords || []).map(function (x) { return gKey(x.w); })
      }));
    } catch (e) {}
  }
  function roundSnapLoad() {
    try { return JSON.parse(sessionStorage.getItem('kg_round_snap') || 'null'); } catch (e) { return null; }
  }
  function gWordInGroup(gid, k) {
    var ws = groupWords(gid);
    for (var i = 0; i < ws.length; i++) if (gKey(ws[i].w) === k) return ws[i];
    return null;
  }
  function rebuildRoundWords(snap) {
    if (!snap || !snap.keys || !snap.keys.length) return null;
    if (snap.gmode === 3) return snap.keys.map(lexExact).filter(Boolean);
    return snap.keys.map(function (k) { return gWordInGroup(snap.gid, k); }).filter(Boolean);
  }
  function goGroupLearn(gid, mode) {
    if (!GROUPS.length) return goGroups();
    mode = mode || 1;
    /* 自动跳到下一个有待背词的组（①找 st='a'，②找 st='b'） */
    var want = (mode === 2 ? 2 : 1), found = 0;
    for (var i = 0; i < GROUPS.length; i++) {
      var g2 = ((gid - 1 + i) % GROUPS.length) + 1;
      if (groupWordsBy(g2, want).length) { found = g2; break; }
    }
    if (!found) {
      if (mode === 1) toast('🎉 全部①待复习都背完了！去②已复习继续滚');
      else toast('🎉 全部②已复习都滚完了！');
      return goGroups();
    }
    gid = found;
    S.subject = 'vocab'; S.view = 'learn'; S.gid = gid; S.gmode = mode; S.batch = null; S.vIdx = 0; S.revealed = false; S.cStat = null;
    S.roundWords = (mode === 2 ? groupWordsBy(gid, 2) : (mode === 3 ? groupCWords() : groupWordsBy(gid, 1)));
    S.roundLen = S.roundWords.length;
    S.roundDone = false;
    roundSnapSave();
    syncHash(); render();
  }
  function goGroupFinal() {
    if (!groupCLeft()) { toast('终极池是空的'); return; }
    S.subject = 'vocab'; S.view = 'learn'; S.gid = null; S.gmode = 3; S.batch = null; S.vIdx = 0; S.revealed = false; S.cStat = { grad: 0, back: 0 };
    S.roundWords = groupCWords();
    S.roundLen = S.roundWords.length;
    S.roundDone = false;
    roundSnapSave();
    syncHash(); render();
  }
  function goRead(b) {
    S.subject = 'vocab'; S.view = 'read'; S.batch = b; dropFooter(); syncHash(); render();
  }

  function applyHash() {
    var parts = (location.hash || '').replace(/^#\/?/, '').split('/');
    if (!parts[0]) { S.view = 'home'; S.subject = 'cover'; return; }
    if (parts[0] === 'viz') { S.subject = 'viz'; S.view = (parts[1] === 'pt') ? 'vizpt' : 'home'; return; }
    if (parts[0] === 'study') { S.subject = 'study'; S.view = 'home'; return; }
    if (parts[0] === 'tech') { S.subject = 'tech'; S.view = 'home'; return; }
    if (parts[0] === 'topic') { S.subject = 'topic'; S.view = 'home'; return; }
    if (parts[0] === 'z2e') {
      S.subject = 'vocab'; S.view = 'z2e';
      S.z2eQ = parts[1] ? decodeURIComponent(parts.slice(1).join('/')) : '';
      return;
    }
    if (parts[0] === 'grp') {
      S.view = 'grp'; S.ggid = parts[1] || ''; return;
    } else if (parts[0] === 'q' && parts[1]) {
      var id = parseInt(parts[1], 10), ix = parts[2] ? parseInt(parts[2], 10) - 1 : 0, found = null;
      for (var i = 0; i < ISSUES.length; i++) if (ISSUES[i].issue === id) found = ISSUES[i];
      if (found) {
        S.subject = 'quiz'; S.view = 'quiz'; S.issueId = id;
        S.idx = Math.min(Math.max(ix, 0), (found.items || []).length - 1);
        S.picked = []; S.judged = false; return;
      }
    } else if (parts[0] === 'r' && parts[1]) {
      S.subject = 'quiz'; S.view = 'result'; S.issueId = parseInt(parts[1], 10); return;
    } else if (parts[0] === 'i') {
      S.iMode = 'set'; S.iMix = null; S.iList = null;
      if (parts[1]) {
        var iid = parseInt(parts[1], 10);
        if (setOf(IDIOMS, iid)) {
          var iit = setOf(IDIOMS, iid);
          S.subject = 'idiom'; S.view = 'idiom'; S.idioId = iid;
          S.idx = Math.min(Math.max(parts[2] ? parseInt(parts[2], 10) - 1 : 0, 0), (iit.items || []).length - 1);
          S.picked = []; S.judged = false; return;
        }
      }
      S.subject = 'idiom'; S.view = 'home'; return;
    } else if (parts[0] === 'iw') {
      S.subject = 'idiom'; S.view = 'iwrong'; S.iMode = 'set'; S.iMix = null; S.iList = null; return;
    } else if (parts[0] === 'if') {
      iDirSet('fill'); S.subject = 'idiom'; S.iMode = 'set'; S.iMix = null; S.iList = null;
      if (parts[1]) {
        var fid = parseInt(parts[1], 10), fit = setOf(FILLS, fid);
        if (fit) {
          S.fId = fid;
          var fo = 0, fp = ifProg(fid), fn = (fit.items || []).length;
          for (var fi = 0; fi < fn; fi++) if (!fp.ans[fi]) { fo = fi; break; }
          S.idx = parts[2] ? Math.min(Math.max(parseInt(parts[2], 10) - 1, 0), fn - 1) : fo;
          S.view = 'idiom'; S.picked = []; S.judged = false; return;
        }
      }
      S.view = 'home'; return;
    } else if (parts[0] === 'c') {
      if (!CALC_ON) { S.subject = 'quiz'; S.view = 'home'; return; }
      if (parts[1]) {
        var cid = parseInt(parts[1], 10);
        if (setOf(CALCS, cid)) {
          var cit = setOf(CALCS, cid);
          S.subject = 'calc'; S.view = 'calc'; S.calcId = cid;
          S.idx = Math.min(Math.max(parts[2] ? parseInt(parts[2], 10) - 1 : 0, 0), (cit.items || []).length - 1);
          S.picked = []; S.judged = false; return;
        }
      }
      S.subject = 'calc'; S.view = 'home'; return;
    } else if (parts[0] === 'x') {
      if (parts[1]) {
        var xid = parseInt(parts[1], 10);
        if (setOf(XCS, xid)) {
          var xit = setOf(XCS, xid);
          S.subject = 'xc'; S.view = 'xc'; S.xcId = xid;
          S.idx = Math.min(Math.max(parts[2] ? parseInt(parts[2], 10) - 1 : 0, 0), (xit.items || []).length - 1);
          S.picked = []; S.judged = false; return;
        }
      }
      S.subject = 'xc'; S.view = 'home'; return;
    } else if (parts[0] === 'ljdrill') {
      S.subject = 'lj'; S.view = 'ljdrill'; return;
    } else if (parts[0] === 'lj') {
      if (parts[1]) {
        var lid = parseInt(parts[1], 10);
        var lit = setOf(LJS, lid) || setOf(LJDRILL, lid);
        if (lit) {
          S.subject = 'lj'; S.view = 'lj'; S.ljId = lid;
          S.idx = Math.min(Math.max(parts[2] ? parseInt(parts[2], 10) - 1 : 0, 0), (lit.items || []).length - 1);
          S.picked = []; S.judged = false; return;
        }
      }
      S.subject = 'lj'; S.view = 'home'; return;
    } else if (parts[0] === 'sync') {
      S.view = 'sync'; return;
    } else if (parts[0] === 'stat') {
      S.view = 'stat'; return;
    } else if (parts[0] === 'd') {
      if (parts[1] && /^\d{4}-\d{2}-\d{2}$/.test(parts[1])) { S.view = 'diaryday'; S.subject = 'diary'; S.diaryDate = parts[1]; S.diaryYm = parts[1].slice(0, 7); }
      else { S.view = 'home'; S.subject = 'diary'; }
      return;
    } else if (parts[0] === 'n') {
      if (parts[1]) {
        var nid = parseInt(parts[1], 10);
        if (newsById(nid)) { S.subject = 'news'; S.view = 'news'; S.newsId = nid; return; }
      }
      S.subject = 'news'; S.view = 'home'; return;
    } else if (parts[0] === 'brf') {
      if (parts[1] === 't') {
        S.subject = 'brief'; S.view = 'brftopic'; S.brfTopic = decodeURIComponent(parts[2] || '全部'); return;
      }
      if (parts[1]) {
        /* 冷启动时数据还没加载，先按 URL 认下 id，等 render 载完数据再渲染 */
        S.subject = 'brief'; S.view = 'brief'; S.brfId = parseInt(parts[1], 10); return;
      }
      S.subject = 'brief'; S.view = 'home'; return;
    } else if (parts[0] === 'g') {
      S.subject = 'gold'; S.view = 'home';
      S.goldCat = parts[1] ? decodeURIComponent(parts[1]) : '全部';
      return;
    } else if (parts[0] === 'wk') {
      S.subject = 'quiz';
      if (!isWeekend()) { S.view = 'wkhome'; S.wkId = null; S.wkI = 0; return; }
      var wid = parts[1] ? parseInt(parts[1], 10) : 0, wobj = wid ? weekOf(wid) : null;
      if (wobj) {
        S.wkId = wid;
        if (wkProg(wid).done) { S.view = 'wkdone'; S.wkI = 0; return; }
        S.view = 'wkq';
        S.wkI = parts[2] ? Math.min(Math.max(parseInt(parts[2], 10) - 1, 0), wkAll(wobj).length - 1) : wkFirstOpen(wobj, wkProg(wid));
        return;
      }
      S.view = 'wkhome'; S.wkId = null; return;
    } else if (parts[0] === 'vp') {
      S.subject = 'vocab'; vDirSet('p');
      S.view = 'home'; return;
    } else if (parts[0] === 'sb') {
      S.subject = 'vocab'; S.view = 'sbook'; return;
    } else if (parts[0] === 'sr') {
      S.subject = 'vocab';
      if (S.srev) S.view = 'sbrev'; else return sbStart();
      return;
    } else if (parts[0] === 'v') {
      S.subject = 'vocab';
      if (parts[1] === 'rev') {
        if (!S.rev) startReview(20); else S.view = 'review';
        return;
      }
      if (parts[1] === 'b' && parts[2]) {
        var b = parseInt(parts[2], 10);
        S.batch = (b >= 1 && b <= batchCount()) ? b : 1; S.gid = null;
        if (parts[3] === 'done') { S.view = 'batchdone'; return; }
        S.view = 'learn';
        S.vIdx = parts[3] ? Math.max(0, parseInt(parts[3], 10) - 1) : firstOpenIdx(S.batch);
        S.revealed = false;
        return;
      }
      if (parts[1] === 'day' && parts[2]) {
        var bd = parseInt(parts[2], 10);
        S.subject = 'vocab';
        S.batch = (bd >= 1 && bd <= batchCount()) ? bd : 1; S.gid = null;
        S.view = 'day';
        return;
      }
      if (parts[1] === 'read' && parts[2]) {
        var br = parseInt(parts[2], 10);
        S.subject = 'vocab';
        S.batch = (br >= 1 && br <= batchCount()) ? br : 1; S.gid = null;
        S.view = 'read';
        return;
      }
      if (parts[1] === 'dict' && parts[2]) {
        var bd2 = parseInt(parts[2], 10);
        S.subject = 'vocab';
        S.batch = (bd2 >= 1 && bd2 <= batchCount()) ? bd2 : 1;
        dictStart(S.batch);
        return;
      }
      if (parts[1] === 'groups') {
        if (parts[2] === '1' || parts[2] === '2' || parts[2] === '3') {
          S.view = 'glist'; S.gcol = parseInt(parts[2], 10); S.gid = null;
          return;
        }
        S.view = 'vgroups'; S.gid = null; S.gpage = S.gpage || 1;
        return;
      }
      if (parts[1] === 'syn') {
        S.view = 'syn'; S.gid = null; S.synQ = S.synQ || ''; S.synPage = 1;
        return;
      }
      if (parts[1] === 'hf') {
        S.subject = 'vocab'; S.gid = null;
        if (parts[2] === 'final') {
          S.hfG = 0; S.hfMode = 3; S.hfIdx = 0; S.revealed = false;
          var fs = hfSnapLoad();
          S.hfKeys = (fs && fs.mode === 3 && fs.keys && fs.keys.length) ? fs.keys : hfShuffle(hfFinalWords().map(function (x) { return hfKey(x.w); }));
          S.hfIdx = (fs && fs.mode === 3 && fs.idx) ? Math.max(0, Math.min(fs.idx, S.hfKeys.length - 1)) : 0;
          S.view = (parts[3] === 'done') ? 'hfdone' : 'hflearn';
        } else if (parts[2]) {
          var hg = parseInt(parts[2], 10);
          S.hfG = (hg >= 1 && hg <= (HF300.length || 6)) ? hg : 1;
          var hst = hfGroupStage(S.hfG);
          S.hfMode = hst === 2 ? 2 : (hst === 3 ? 3 : 1);
          S.revealed = false;
          var hs = hfSnapLoad();
          S.hfKeys = (hs && hs.mode === S.hfMode && hs.g === S.hfG && hs.keys && hs.keys.length) ? hs.keys : hfQueueFor(S.hfG, S.hfMode);
          S.hfIdx = (hs && hs.mode === S.hfMode && hs.g === S.hfG && hs.idx) ? Math.max(0, Math.min(hs.idx, S.hfKeys.length - 1)) : 0;
          S.view = (parts[3] === 'done') ? 'hfdone' : 'hflearn';
        } else {
          S.view = 'hf';
        }
        return;
      }
      if (parts[1] === 'blk') {
        S.subject = 'vocab'; S.gid = null;
        if (parts[2]) {
          var bb = parseInt(parts[2], 10);
          S.blk = (bb >= 1 && bb <= blkCount()) ? bb : 1;
          S.gmode = 4; S.batch = null; S.vIdx = 0; S.revealed = false; S.roundDone = false;
          var bsnap = blkSnapLoad();
          S.roundWords = (bsnap && bsnap.blk === S.blk) ? blkRebuild(bsnap) : null;
          if (!S.roundWords || !S.roundWords.length) S.roundWords = blkWords(S.blk);
          S.roundLen = S.roundWords.length;
          S.view = (parts[3] === 'done') ? 'blkdone' : 'learn';
        } else {
          S.view = 'blk';
        }
        return;
      }
      if (parts[1] === 'g' && parts[2]) {
        var gid = parseInt(parts[2], 10);
        S.gid = (gid >= 1 && gid <= GROUPS.length) ? gid : 1;
        S.batch = null; S.vIdx = 0; S.revealed = false;
        S.gmode = (parts[3] === '2' || parts[3] === '3') ? parseInt(parts[3], 10) : 1;
        /* 刷新/回退重进：优先按本轮快照恢复词表，恢复不了再按当前状态重算 */
        S.roundDone = false;
        var rsnap = roundSnapLoad();
        S.roundWords = (rsnap && rsnap.gid === S.gid && rsnap.gmode === S.gmode) ? rebuildRoundWords(rsnap) : null;
        if (!S.roundWords) S.roundWords = (S.gmode === 2 ? groupWordsBy(S.gid, 2) : (S.gmode === 3 ? groupCWords() : groupWordsBy(S.gid, 1)));
        S.roundLen = S.roundWords.length;
        if (S.vIdx > S.roundLen) S.vIdx = 0;
        S.view = (parts[4] === 'done') ? 'batchdone' : 'learn';
        return;
      }
      if (parts[1] === 'c') {
        S.subject = 'vocab'; S.view = 'vgroups'; S.gid = null;
        return;
      }
    } else if (parts[0] === 'o') {
      S.subject = 'outline';
      S.oQ = '';
      var ocat = parts[1] ? decodeURIComponent(parts[1]) : '';
      if (ocat && olCat(ocat)) {
        S.view = 'ocat'; S.oCat = ocat;
        S.oOpen = parts[2] ? decodeURIComponent(parts[2]) : null;
      } else { S.view = 'ohome'; S.oCat = null; S.oOpen = null; }
      return;
    } else if (parts[0] === 'wrong') {
      S.subject = 'quiz'; S.view = 'wrong'; S.wList = null; return;
    } else if (parts[0] === 'exam') {
      S.subject = 'quiz'; S.view = 'exam'; S.ex = null; return;
    } else if (parts[0] === 'w') {
      S.subject = 'gold'; S.view = 'drill'; S.drillDs = parts[1] || ymd(); return;
    } else if (parts[0] === 'bank') {
      S.subject = 'bank';
      if (parts[1] && BANKMOD[parts[1]]) {
        var bm = parts[1], bp = parts[2] || 'mix';
        if (bp === 'mix') {
          startBank(bm, 'mix', '');
          S.bank.idx = Math.min(Math.max((parts[3] ? parseInt(parts[3], 10) - 1 : 0), 0), (S.bank.list || []).length - 1);
          S.view = 'bankq'; return;
        }
        if (bp === 'real') {
          startBank(bm, 'real', '');
          S.bank.idx = Math.min(Math.max((parts[3] ? parseInt(parts[3], 10) - 1 : 0), 0), (S.bank.list || []).length - 1);
          S.view = 'bankq'; return;
        }
        var btop = decodeURIComponent(bp);
        if (bankTopicQs(bm, btop).length) {
          startBank(bm, 'topic', btop);
          S.bank.idx = Math.min(Math.max((parts[3] ? parseInt(parts[3], 10) - 1 : 0), 0), (S.bank.list || []).length - 1);
          S.view = 'bankq'; return;
        }
      }
      S.view = 'home'; return;
    } else if (parts[0] === 'daily') {
      S.subject = 'daily'; S.view = 'home'; ensureDaily(); return;
    } else if (parts[0] === 'sl') {
      S.subject = 'sl'; S.view = 'home';
      S.slCat = (parts[1] && slCatValid(decodeURIComponent(parts[1]))) ? decodeURIComponent(parts[1]) : '全部';
      return;
    } else if (parts[0] === 'wb') {
      S.subject = 'bank'; S.view = 'wb'; return;
    } else if (parts[0] === 'paper') {
      S.subject = 'bank';
      if (parts[1] && PAPERQ[parts[1]]) { S.view = 'paperview'; S.paperId = parts[1]; return; }
      S.view = 'paper'; return;
    } else if (parts[0] === 'bk' && parts[1] && BANKQ[parts[1]]) {
      S.subject = 'bank'; S.view = 'bk'; S.bkId = parts[1]; return;
    }
    S.view = 'home'; S.issueId = null;
  }
  window.addEventListener('hashchange', function () {
    if (!PID) return;
    /* 在查词页按浏览器「后退」离开：先按查词前的现场恢复，别让路由把状态清成"未看释义" */
    if (S.view === 'z2e' && S.z2ePrev && location.hash.indexOf('#/z2e') !== 0) { z2eBack(); return; }
    applyHash(); render();
  });
  /* 一意多词搜索框：只局部重绘义群列表，不打断输入 */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-synq')) return;
    S.synQ = t.value || '';
    S.synPage = 1;
    var el = document.getElementById('synRes');
    if (el) el.innerHTML = synResHtml();
  });
  /* 提纲搜索框：只局部刷新结果，不打断输入 */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-oq')) return;
    S.oQ = t.value || '';
    renderOutlineRes();
  });
  /* 申论素材搜索框：同样只局部刷新 */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-sq')) return;
    S.slQ = t.value || '';
    var el = document.getElementById('slRes');
    if (el) el.innerHTML = slResHtml();
  });
  /* 🔁 中译英反查：随打随查（只重绘结果区，不动输入框），联网部分防抖 700ms */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-z2e')) return;
    S.z2eQ = t.value || '';
    var el = document.getElementById('z2eRes');
    if (el) el.innerHTML = z2eResHtml();
    clearTimeout(Z2E.timer);
    Z2E.timer = setTimeout(function () { z2eFetch(S.z2eQ); }, 700);
  });
  document.addEventListener('blur', function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-z2e')) return;
    z2eHistAdd(t.value || '');
  }, true);
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-z2e')) return;
    if (e.key === 'Enter') { z2eHistAdd(t.value || ''); z2eFetch(t.value || ''); try { t.blur(); } catch (err) {} }
  });

  /* ================= 常识提纲（只查看 · 全库搜索 · 跨模块串联） ================= */
  var OLN = (window.KG_OUTLINE || { cats: [] });

  function olCats() { return (OLN.cats || []); }
  function olCat(id) { var c = olCats(); for (var i = 0; i < c.length; i++) if (c[i].id === id) return c[i]; return null; }
  function olItems(cat) {
    var out = [];
    (cat.groups || []).forEach(function (g) { (g.items || []).forEach(function (it) { out.push({ g: g.g, it: it }); }); });
    return out;
  }
  function olCount(cat) { return olItems(cat).length; }
  function olTested(cat) { return olItems(cat).filter(function (x) { return (x.it.src || []).length; }).length; }
  function olLv(it) { return ((it.src || []).length || it.lv === 'hot') ? 'hot' : (it.lv === 'mid' ? 'mid' : ''); }
  function olLvBadge(it) {
    var L = olLv(it);
    if (L === 'hot') return '<span class="olv hot">🔥必背</span>';
    if (L === 'mid') return '<span class="olv mid">⭐重点</span>';
    return '';
  }
  function olHotN(cat) { return olItems(cat).filter(function (x) { return olLv(x.it) === 'hot'; }).length; }
  function olMidN(cat) { return olItems(cat).filter(function (x) { return olLv(x.it) === 'mid'; }).length; }
  function olLvChip(v, label) {
    return '<button class="olvchip' + ((S.oLv || '') === v ? ' on' : '') + '" data-olv="' + v + '">' + label + '</button>';
  }
  function olLvBar(cat) {
    var a = cat ? olCount(cat) : olCats().reduce(function (n, c) { return n + olCount(c); }, 0);
    var h = cat ? olHotN(cat) : olCats().reduce(function (n, c) { return n + olHotN(c); }, 0);
    var m = cat ? olMidN(cat) : olCats().reduce(function (n, c) { return n + olMidN(c); }, 0);
    return '<div class="olvbar">' + olLvChip('', '全部 ' + a) + olLvChip('hot', '🔥必背 ' + h) + olLvChip('mid', '⭐重点 ' + m) + '</div>';
  }
  function olFind(title) {
    var c = olCats();
    for (var i = 0; i < c.length; i++) {
      var xs = olItems(c[i]);
      for (var j = 0; j < xs.length; j++) if (xs[j].it.t === title) return { cat: c[i].id, catName: c[i].name, it: xs[j].it };
    }
    return null;
  }
  function olSearchItems(cat, q) {
    q = (q || '').trim().toLowerCase();
    var xs = olItems(cat);
    if (S.oLv) xs = xs.filter(function (x) { return olLv(x.it) === S.oLv; });
    if (!q) return xs;
    return xs.filter(function (x) {
      var it = x.it;
      var hay = [it.t, it.sub, it.key, (it.pts || []).join(' '), (it.rel || []).join(' '), x.g].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function olAllSearch(q) {
    var out = [];
    olCats().forEach(function (c) {
      olSearchItems(c, q).forEach(function (x) { out.push({ cat: c.id, catName: c.name, icon: c.icon, g: x.g, it: x.it }); });
    });
    return out;
  }
  function olItemHtml(x, showCat) {
    var it = x.it, open = (S.oOpen === it.t);
    var src = (it.src || []).length ? '<div class="osrc">✅ 已考过：' + it.src.map(function (n) { return '第 ' + n + ' 期'; }).join(' · ') + '</div>' : '';
    var rel = (it.rel || []).length ? '<div class="orels"><span class="small muted" style="align-self:center">相关</span>' + it.rel.map(function (r) {
      return '<button class="olink" data-or="' + h(r) + '">' + h(r) + ' ›</button>';
    }).join('') + '</div>' : '';
    var body = open ? ('<div class="obody">' +
      (it.key ? '<div class="okey">💡 ' + h(it.key) + '</div>' : '') +
      '<ul>' + (it.pts || []).map(function (p) { return '<li>' + h(p) + '</li>'; }).join('') + '</ul>' +
      src + rel + '</div>') : '';
    return '<div class="obox">' +
      '<div class="ohead" data-oi="' + h(it.t) + '">' +
      '<span class="oi">' + (open ? '▾' : '▸') + '</span>' +
      '<span class="ot"><h4>' + h(it.t) + olLvBadge(it) + '</h4>' +
      (it.sub ? '<div class="os">' + h(it.sub) + '</div>' : '') +
      (showCat ? '<div class="os">' + h((x.icon || '') + ' ' + x.catName) + (x.g ? ' · ' + h(x.g) : '') + '</div>' : '') +
      '</span></div>' + body + '</div>';
  }
  function olSearchBox(ph) {
    return '<input class="osearch" data-oq="1" autocomplete="off" placeholder="' + h(ph) + '" value="' + h(S.oQ || '') + '">';
  }
  function olResHtml() {
    if (S.view === 'ohome') {
      if ((S.oQ || '').trim() || S.oLv) {
        var rs = olAllSearch(S.oQ);
        if (!rs.length) return olLvBar(null) + '<div class="card center muted">没搜到「' + h(S.oQ || '') + '」<br><span class="small">换个说法试试，比如「三大法宝」「十六大」「地租」「都江堰」</span></div>';
        return olLvBar(null) + '<div class="ogroup"><span>' + (S.oLv ? (S.oLv === 'hot' ? '🔥 必背' : '⭐ 重点') + ' · 共 ' : '🔍 命中 ') + rs.length + ' 条</span><span class="small muted">点条目展开 · 点相关跳转</span></div>' +
          rs.map(function (x) { return olItemHtml(x, true); }).join('');
      }
      var cards = olCats().map(function (c) {
        return '<button class="issue" data-o="' + h(c.id) + '">' +
          '<span class="idx">' + h(c.icon || '📄') + '</span>' +
          '<span class="meta"><h3>' + h(c.name) + '</h3><p>' + h(c.desc || '') + '</p></span>' +
          '<span class="side"><span class="tag">' + olCount(c) + ' 条</span>' +
          (olHotN(c) ? '<div class="small" style="margin-top:6px;color:#d9480f">🔥 ' + olHotN(c) + '</div>' : '') +
          (olTested(c) ? '<div class="small muted" style="margin-top:6px">已考 ' + olTested(c) + '</div>' : '') +
          '</span></button>';
      }).join('');
      return olLvBar(null) + '<div class="wkhead"><span>📚 全部考点来源</span><span class="small muted">' + olCats().length + ' 个大类 · 点进去看</span></div>' + cards;
    }
    var c = olCat(S.oCat);
    if (!c) return '<div class="card muted">没找到这个分类</div>';
    var xs = olSearchItems(c, S.oQ);
    if (!xs.length) return olLvBar(c) + '<div class="card center muted">「' + h(c.name) + '」里没搜到「' + h(S.oQ) + '」</div>';
    var html = olLvBar(c), lastG = null;
    xs.forEach(function (x) {
      if (x.g !== lastG) { html += '<div class="ogroup"><span>' + h(x.g) + '</span></div>'; lastG = x.g; }
      html += olItemHtml(x, false);
    });
    return html;
  }
  function renderOutlineRes() { var el = document.getElementById('oRes'); if (el) el.innerHTML = olResHtml(); }
  function renderOutline() {
    if (!olCats().length) { appEl.innerHTML = tabsHtml() + '<div class="card center muted">提纲数据还没生成，等下次构建～</div>'; return; }
    var c = S.view === 'ocat' ? olCat(S.oCat) : null;
    var head = c
      ? '<div class="topbar solid"><button class="iconbtn" data-act="o-home">←</button>' +
        '<span class="grow"><b>' + h((c.icon || '') + ' ' + c.name) + '</b><div class="small muted">' + h(c.desc || '') + '</div></span></div>'
      : '<div class="topbar solid"><button class="iconbtn" data-act="home">🏠</button>' +
        '<span class="grow"><b>🧾 常识提纲 · 考点全景</b><div class="small muted">出题全部来源 · 点开查、串着记</div></span></div>';
    appEl.innerHTML = tabsHtml() + head +
      olSearchBox(c ? ('在「' + c.name + '」里搜索…') : '搜全库：人名 / 事件 / 名词，例：三大法宝、十六大、地租') +
      '<div class="card small muted" style="padding:11px 13px">📌 这里只做「查」和「串」——题目都从这些条目里出。想到某个点（比如“十六大 · 三个代表”），搜一下，再顺着条目下面的<b>相关</b>把十五大、十七大连起来看。</div>' +
      '<div id="oRes">' + olResHtml() + '</div>';
  }
  function goOutline(catId, itemTitle) {
    S.subject = 'outline';
    if (catId) { S.view = 'ocat'; S.oCat = catId; } else { S.view = 'ohome'; S.oCat = null; }
    S.oOpen = itemTitle || null; S.oQ = ''; S.oLv = '';
    syncHash(); render();
    if (itemTitle) window.setTimeout(function () {
      var d = document.querySelector('.ohead[data-oi="' + itemTitle + '"]');
      if (d && d.scrollIntoView) d.scrollIntoView({ block: 'center' });
    }, 60);
  }
  function olJump(title) {
    var f = olFind(title);
    if (!f) { toast('提纲里暂时没有「' + title + '」'); return; }
    S.subject = 'outline'; S.view = 'ocat'; S.oCat = f.cat; S.oOpen = title; S.oQ = ''; S.oLv = '';
    syncHash(); render();
    window.setTimeout(function () {
      var d = document.querySelector('.ohead[data-oi="' + title + '"]');
      if (d && d.scrollIntoView) d.scrollIntoView({ block: 'center' });
    }, 60);
  }

  /* ================= 交互 ================= */
  function judge() {
    var it = currentIssue(), item = (it.items || [])[S.idx];
    if (!item || !S.picked.length) return;
    var ok = isRight(item, S.picked);
    var p = progOf(it.issue);
    p.ans[S.idx] = { pick: S.picked.slice(), ok: ok, ts: Date.now() }; saveStore();
    wMark(it.issue, S.idx, ok);   /* 答错自动进错题本；答对则推进回收计时 */
    S.judged = true;
    render();
  }

  function pickOpt(key) {
    if (S.judged) return;
    var it = currentIssue(), item = (it.items || [])[S.idx];
    if (!item) return;
    if (item.q.type === 'multi') {
      var k = S.picked.indexOf(key);
      if (k >= 0) S.picked.splice(k, 1); else S.picked.push(key);
      render();
    } else { S.picked = [key]; judge(); }
  }

  /* 毕业联动：删生词本 + 反向通知滚动复习标 st='d' 不再滚 */
  function sbGrad(k) {
    if (sbook.w && sbook.w[k]) { delete sbook.w[k]; saveSBook(); }
    /* 反向通知 gstate：这词会了，别再滚动 */
    try {
      if (gstate.w[k] && gstate.w[k].st !== 'd') {
        gstate.w[k] = { g: gstate.w[k].g || gidOf(k), st: 'd', n: 0 };
        gstate.c = gsCList(gstate.w);
        saveGState();
      }
    } catch (e) {}
  }

  function markWord(lv) {
    var ws = S.roundWords || maybeWords(), w = ws[S.vIdx];
    if (!w) return;
    var k = gKey(w.w);
    if (S.gmode === 3) {
      /* 终极：认识=毕业移出生词本；不认识=打回① 次数清零 */
      var old3 = gstate.w[k] || { g: gidOf(k) };
      if (lv >= 1) { gstate.w[k] = { g: old3.g || gidOf(k), st: 'd', n: 0 }; sbGrad(k); S.cStat = S.cStat || { grad: 0, back: 0 }; S.cStat.grad++; toast('🎓 毕业，已移出生词本'); }
      else { gstate.w[k] = { g: old3.g || gidOf(k), st: 'a', n: 0 }; S.cStat = S.cStat || { grad: 0, back: 0 }; S.cStat.back++; toast('↩️ 打回 ①，从头再来'); }
      gstate.c = gsCList(gstate.w);
      saveGState();
    } else if (S.gmode === 2 || S.gmode === 4) {
      /* 已复习 / 分块总背：认识+1（满 3 进③）；不认识清零；⚡斩直接毕业 */
      var e2 = gstate.w[k] || { g: S.gid, st: 'b', n: 0 };
      if (lv === 3) {
        e2.st = 'd'; e2.n = 0;
        gstate.w[k] = e2;
        gstate.c = gsCList(gstate.w);
        sbGrad(k);
        saveGState();
        toast('⚡ 斩了 · 直接毕业，不再滚动');
      } else if (lv >= 1) {
        e2.n = (e2.n || 0) + 1; if (e2.n >= 3) { e2.st = 'c'; e2.n = 3; gstate.c = gsCList(gstate.w); toast('连续认识 3 次 ✅ 进入终极复习'); } else { toast('认识 +1（' + e2.n + '/3）'); }
        gstate.w[k] = e2;
        saveGState();
        setLvl(w.w, 2);
      }
      else { e2.n = 0; gstate.w[k] = e2; saveGState(); toast('不认识 · 次数清零，重新攒'); setLvl(w.w, 0); }
    } else {
      /* ① 初学 / 每日50词 */
      if (S.gid) {
        /* 滚动复习 ① 待复习：0=不认识进生词本；2=认识（整组过完进②）；3=⚡斩直接毕业 */
        if (lv === 3) {
          gstate.w[k] = { g: S.gid, st: 'd', n: 0 };
          sbGrad(k);
          saveGState();
          toast('⚡ 斩了 · 直接毕业，不再滚动');
        } else {
          setLvl(w.w, lv === 2 ? 2 : 0);
          if (lv === 0) {
            sbAdd(w.w, w.cn, w.eg || '', '背单词计划 · 标记不认识', true, 0);
            toast('不认识 · 已进生词本（连对 5 次毕业）');
          }
        }
      } else {
        /* 每日50词：原三档逻辑（不认识/模糊都进生词本） */
        setLvl(w.w, lv);
        if (lv === 0 || lv === 1) {
          sbAdd(w.w, w.cn, w.eg || '', lv === 0 ? '背单词计划 · 标记不认识' : '背单词计划 · 标记模糊', true, lv);
          toast(lv === 0 ? '不认识 · 已进生词本（连对 5 次毕业）' : '模糊 · 已进生词本（连对 3 次毕业）');
        }
      }
    }
    S.vIdx++; S.revealed = false;
    if (S.vIdx >= (S.roundLen || ws.length)) {
      /* ② 每滚完一整遍才计一轮；① 不计数；完成页刷新/回退不会重复 +1 */
      if (S.gmode === 2 && S.gid && !S.roundDone) {
        if (!gstate.gcnt) gstate.gcnt = {};
        gstate.gcnt[S.gid] = (gstate.gcnt[S.gid] || 0) + 1;
        saveGState();
      }
      if (S.gmode === 4 && S.blk && !S.roundDone) {
        if (!gstate.bcnt) gstate.bcnt = {};
        gstate.bcnt[S.blk] = (gstate.bcnt[S.blk] || 0) + 1;
        saveGState();
      }
      S.roundDone = true;
      S.view = (S.gmode === 4 ? 'blkdone' : 'batchdone'); syncHash();
    }
    render();
  }

  function addWord(w) {
    if (!w) return;
    var info = findWord(w);
    sbAdd(info.w, info.cn, info.eg, info.src, true);
    toast('已加入生词本：' + w);
  }

  function answerReview(text) {
    var r = S.rev; if (!r || r.pickedText) return;
    var w = r.list[r.idx];
    r.pickedText = text;
    r.rec = r.rec || {}; r.rec[r.idx] = text;
    if (text === w.cn) { r.right++; toast('答对了'); }
    else { r.wrong.push(w); toast('答错了，记住它'); }
    render();
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cd],[data-issue],[data-idiom],[data-calc],[data-xc],[data-lj],[data-ljdrill],[data-iopt],[data-fopt],[data-fset],[data-copt],[data-xopt],[data-ljopt],[data-phopt],[data-batch],[data-dayno],[data-copy],[data-say],[data-opt],[data-ropt],[data-pid],[data-mark],[data-hfmark],[data-act],[data-news],[data-brf],[data-brf-copy],[data-brfitem],[data-brftopic],[data-brfall],[data-sl],[data-gcat],[data-day],[data-wopt],[data-eopt],[data-hit],[data-addw],[data-exrec],[data-nsjump],[data-nsrate],[data-navox],[data-wk],[data-wkopt],[data-wkpt],[data-wd],[data-wda],[data-sbx],[data-sbq],[data-sbmark],[data-o],[data-oi],[data-or],[data-olv],[data-bkopt]');
    if (!t) { wdClose(); return; }

    if (t.hasAttribute('data-bkopt')) return bankPick(t.getAttribute('data-bkopt'));

    if (t.hasAttribute('data-oi')) {
      var oti = t.getAttribute('data-oi');
      S.oOpen = (S.oOpen === oti) ? null : oti;
      renderOutlineRes();
      return;
    }
    if (t.hasAttribute('data-olv')) {
      S.oLv = t.getAttribute('data-olv') || '';
      var oEl = document.getElementById('oRes');
      if (oEl) oEl.innerHTML = olResHtml();
      var bar = document.querySelectorAll('.olvchip');
      for (var bi = 0; bi < bar.length; bi++) bar[bi].className = 'olvchip' + (bar[bi].getAttribute('data-olv') === S.oLv ? ' on' : '');
      return;
    }
    if (t.hasAttribute('data-o')) return goOutline(t.getAttribute('data-o'));
    if (t.hasAttribute('data-or')) return olJump(t.getAttribute('data-or'));

    if (t.hasAttribute('data-nsjump')) { NSP.resume = undefined; return nsPlay(parseInt(t.getAttribute('data-nsjump'), 10)); }
    if (t.hasAttribute('data-navox')) return naVox(t.getAttribute('data-navox'));
    if (t.hasAttribute('data-nsrate')) return nsRate(parseFloat(t.getAttribute('data-nsrate')));

    if (t.hasAttribute('data-cd')) return editCd(t.getAttribute('data-cd'));
    if (t.hasAttribute('data-wda')) {
      var wda = t.getAttribute('data-wda'), wdw = t.getAttribute('data-wdw') || '';
      if (wda === 'close') return wdClose();
      if (wda === 'say') return speak(wdw);
      if (wda === 'add') { var fi = findWord(wdw); sbAdd(fi.w, fi.cn, fi.eg, fi.src); wdClose(); return; }
      if (wda === 'detail') { var dw = findWord(wdw); wdClose(); return openWordDetail(dw.w || wdw); }
      if (wda === 'net' || wda === 'netd') { var nel = document.getElementById(wda === 'net' ? 'wdnet' : 'wdnetd'); if (nel) netLookup(wdw, nel); return; }
      return;
    }
    if (t.hasAttribute('data-wd')) return wdTap(t.getAttribute('data-wd'));
    if (t.hasAttribute('data-sbx')) {
      var mt = t.getAttribute('data-sbx'), mw = t.getAttribute('data-sbw') || '';
      if (mt === 'del') { if (!window.confirm('把「' + mw + '」从生词本里删掉？')) return; sbDel(mw); return render(); }
      if (mt === 'cn') return sbEditCn(mw);
      return;
    }
    if (t.hasAttribute('data-sbq')) return sbRevPick(t.getAttribute('data-sbq'));
    if (t.hasAttribute('data-sbmark')) return sbCardMark(t.getAttribute('data-sbmark'));
    if (t.hasAttribute('data-say')) return speak(t.getAttribute('data-say'));
    if (t.hasAttribute('data-phopt')) return phPick(parseInt(t.getAttribute('data-phopt'), 10));
    if (t.hasAttribute('data-copy')) return copyQuote(t.getAttribute('data-copy'));
    if (t.hasAttribute('data-dayno')) return goDay(parseInt(t.getAttribute('data-dayno'), 10));

    if (t.hasAttribute('data-day')) { S.view = 'diaryday'; S.subject = 'diary'; S.diaryDate = t.getAttribute('data-day'); syncHash(); return render(); }

    if (t.hasAttribute('data-gcat')) { S.subject = 'gold'; S.goldCat = t.getAttribute('data-gcat'); return renderHome(); }
    if (t.hasAttribute('data-news')) return goNews(parseInt(t.getAttribute('data-news'), 10));
    if (t.hasAttribute('data-brf-copy')) return copyBrief(parseInt(t.getAttribute('data-brf-copy'), 10));
    if (t.hasAttribute('data-brf')) return goBrief(parseInt(t.getAttribute('data-brf'), 10));
    if (t.hasAttribute('data-brftopic')) {
      S.subject = 'brief'; S.view = 'brftopic'; S.brfTopic = t.getAttribute('data-brftopic'); dropFooter(); syncHash(); return render();
    }
    if (t.hasAttribute('data-brfitem')) {
      var bk = t.getAttribute('data-brfitem'), it0 = briefById(parseInt(bk.split('-')[0], 10)), ix = parseInt(bk.split('-')[1], 10);
      S.brfOpen[bk] = !brfOpen(it0.id, ix, it0); return render();
    }
    if (t.hasAttribute('data-brfall')) {
      var itA = briefById(parseInt(t.getAttribute('data-brfall'), 10));
      var its = itA.items || [];
      var allOpen = its.every(function (x, i) { return brfOpen(itA.id, i, itA); });
      its.forEach(function (x, i) { S.brfOpen[brfKeyOf(itA.id, i)] = !allOpen; });
      return render();
    }
    if (t.hasAttribute('data-sl')) {
      var sp = t.getAttribute('data-sl').split('-');
      return copySl(parseInt(sp[0], 10), parseInt(sp[1], 10));
    }
    if (t.hasAttribute('data-issue')) return goQuiz(parseInt(t.getAttribute('data-issue'), 10), 0);
    if (t.hasAttribute('data-idiom')) return goIdiom(parseInt(t.getAttribute('data-idiom'), 10), 0);
    if (t.hasAttribute('data-calc')) return CALC_ON ? goCalc(parseInt(t.getAttribute('data-calc'), 10), 0) : undefined;
    if (t.hasAttribute('data-xc')) return goXc(parseInt(t.getAttribute('data-xc'), 10), 0);
    if (t.hasAttribute('data-ljdrill')) return goLjDrill(t.getAttribute('data-ljdrill'));
    if (t.hasAttribute('data-lj')) return goLj(parseInt(t.getAttribute('data-lj'), 10), 0);
    if (t.hasAttribute('data-iopt')) return iPick(t.getAttribute('data-iopt'));
    if (t.hasAttribute('data-fopt')) return ifPick(t.getAttribute('data-fopt'));
    if (t.hasAttribute('data-fset')) return goFill(parseInt(t.getAttribute('data-fset'), 10), 0);
    if (t.hasAttribute('data-copt')) return cPick(t.getAttribute('data-copt'));
    if (t.hasAttribute('data-xopt')) return xPick(t.getAttribute('data-xopt'));
    if (t.hasAttribute('data-ljopt')) return ljPick(t.getAttribute('data-ljopt'));
    if (t.hasAttribute('data-hfmark')) return hfMark(parseInt(t.getAttribute('data-hfmark'), 10));
    if (t.hasAttribute('data-mark')) return markWord(parseInt(t.getAttribute('data-mark'), 10));
    if (t.hasAttribute('data-batch')) { var _wi = t.getAttribute('data-wi'); return goLearn(parseInt(t.getAttribute('data-batch'), 10), _wi ? parseInt(_wi, 10) : undefined); }
    if (t.hasAttribute('data-opt')) return pickOpt(t.getAttribute('data-opt'));
    if (t.hasAttribute('data-ropt')) return answerReview(t.getAttribute('data-ropt'));
    if (t.hasAttribute('data-pid')) return enter(t.getAttribute('data-pid'));
    if (t.hasAttribute('data-wopt')) return wPick(t.getAttribute('data-wopt'));
    if (t.hasAttribute('data-eopt')) return exPick(t.getAttribute('data-eopt'));
    if (t.hasAttribute('data-wk')) return goWkEnter(parseInt(t.getAttribute('data-wk'), 10));
    if (t.hasAttribute('data-wkopt')) return wkPick(t.getAttribute('data-wkopt'));
    if (t.hasAttribute('data-wkpt')) {
      var wp = t.getAttribute('data-wkpt').split('-');
      return wkSelf(parseInt(wp[0], 10), parseInt(wp[1], 10));
    }
    if (t.hasAttribute('data-hit')) return drillHit(parseInt(t.getAttribute('data-hit'), 10));
    if (t.hasAttribute('data-addw')) return addWord(t.getAttribute('data-addw'));
    if (t.hasAttribute('data-exrec')) return (function () { S.exResult = exam.e[t.getAttribute('data-exrec')] || null; S.view = 'examdone'; syncHash(); render(); })();

    var act = t.getAttribute('data-act');
    if (!act) return;

    if (act === 'wrong') { S.view = 'wrong'; syncHash(); return render(); }
    if (act === 'w-start') return wStart();
    if (act === 'w-back') { S.view = 'wrong'; S.wList = null; syncHash(); return render(); }
    if (act === 'w-judge') return wJudgeNow();
    if (act === 'w-next') return wNext();
    if (act === 'w-prev') {
      if (S.wIdx > 0 && (S.wList || []).length) {
        S.wIdx--;
        var wr = S.wRec && S.wRec[S.wIdx];
        S.wPicked = wr ? wr.picked.slice() : [];
        S.wJudged = wr ? wr.judged : false;
        render();
      }
      return;
    }
    if (act === 'exam') { S.view = 'exam'; syncHash(); return render(); }
    if (act === 'ex-start') return examStart(t.getAttribute('data-mode'));
    if (act === 'ex-prev') return exNav(-1);
    if (act === 'ex-next') return exNav(1);
    if (act === 'ex-quit') return exQuit();
    if (act === 'wk') return goWeekend();
    if (act === 'wk-back') { S.view = 'wkhome'; S.wkId = null; S.wkI = 0; syncHash(); return render(); }
    if (act === 'wk-prev') return wkNav(-1);
    if (act === 'wk-next') {
      var wk1 = weekOf(S.wkId);
      if (wk1 && S.wkI + 1 >= wkAll(wk1).length) return wkSubmit();
      return wkNav(1);
    }
    if (act === 'wk-submit') return wkSubmit();
    if (act === 'wk-write') return wkWrite();
    if (act === 'wk-redo') return wkRedo();
    if (act === 'dict-start') return dictStart(S.batch);
    if (act === 'dict-say') { if (S.dict) speak(S.dict.list[S.dict.i].w); return; }
    if (act === 'dict-check') return dictCheck();
    if (act === 'dict-next') return dictNext();
    if (act === 'dict-prev') {
      var d2 = S.dict;
      if (d2 && d2.i > 0) {
        d2.i--; d2.just = (d2.rec && d2.rec[d2.i]) || ''; d2.typed = '';
        if (d2.list[d2.i]) speak(d2.list[d2.i].w);
        render();
      }
      return;
    }
    if (act === 'dict-again') return dictStart(S.batch);
    if (act === 'dict-exit') { S.dict = null; S.view = 'day'; syncHash(); return render(); }
    if (act === 'drill') { S.view = 'drill'; S.drillDs = S.drillDs || ymd(); syncHash(); return render(); }
    if (act === 'drill-save') return drillSave();
    if (act === 'drill-key') { S.drillOpen = !S.drillOpen; return render(); }
    if (act === 'drill-del') { drill.d[S.drillDs || ymd()] = { t: '', u: Date.now() }; saveDrill(); toast('已清空'); return render(); }
    if (act === 'bk-export') return backupExport();
    if (act === 'bk-import') return backupPick();
    if (act === 'home') return goHome();
    if (act === 'z2e') return goZ2e();
    if (act === 'z2e-back') return z2eBack();
    if (act === 'z2e-here') return z2eHere();
    if (act === 'z2e-q') { S.z2eQ = t.getAttribute('data-q') || ''; syncHash(); return render(); }
    if (act === 'z2e-net') { Z2E.net[String(S.z2eQ || '').trim()] = null; z2eFetch(S.z2eQ); var zel = document.getElementById('z2eNet'); if (zel) zel.innerHTML = z2eNetHtml(String(S.z2eQ || '').trim()); return; }
    if (act === 'grp') {
      var _gid = t.getAttribute('data-gid');
      var _gs = boardGroups();
      if (_gs.length && _gid === _gs[0].id) return goHome();   /* 主页大入口 → 回封面 */
      S.view = 'grp'; S.ggid = _gid; syncHash(); return render();
    }
    if (act === 'coverscroll') {
      var cs = document.querySelector('.coversec');
      if (cs && cs.scrollIntoView) cs.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (act === 'grp-board') return openBoard(t.getAttribute('data-bid'));
    if (act === 'cover-open') return openBoard(t.getAttribute('data-bid'));
    if (act === 'tab-bank') return goBank();
    if (act === 'tab-daily') return goDaily();
    if (act === 'tab-sl') return goSl();
    if (act === 'bank-start') return startBank(t.getAttribute('data-mod'), t.getAttribute('data-topic') ? 'topic' : 'mix', t.getAttribute('data-topic') || '');
    if (act === 'bank-start-real') return startBank(t.getAttribute('data-mod'), 'real', '');
    if (act === 'bank-next') return bankNext();
    if (act === 'bank-prev') return bankPrev();
    if (act === 'bank-exit') return bankExit();
    if (act === 'bank-retry') return bankRetry();
    if (act === 'bank-redo') { S.bkId = t.getAttribute('data-qid'); startBank(t.getAttribute('data-mod') || 'pd', 'wb', '', [t.getAttribute('data-qid')]); return; }
    if (act === 'bank-grad') return bankGrad(t.getAttribute('data-qid'));
    if (act === 'bk-open') { S.subject = 'bank'; S.view = 'bk'; S.bkId = t.getAttribute('data-qid'); syncHash(); return render(); }
    if (act === 'paper-open') {
      var pid = t.getAttribute('data-ppid');
      S.subject = 'bank';
      if (pid && PAPERQ[pid]) { S.view = 'paperview'; S.paperId = pid; }
      else { S.view = 'paper'; }
      syncHash(); return render();
    }
    if (act === 'paper-back') { S.view = 'paper'; S.paperId = null; syncHash(); return render(); }
    if (act === 'wb-filter') { S.wbMod = t.getAttribute('data-mod') || '全部'; return render(); }
    if (act === 'wb-start') { var wq = bankWrongList().filter(function (x) { return S.wbMod === '全部' || x.q.mod === S.wbMod; }); if (!wq.length) return toast('当前筛选下没有错题'); startBank(null, 'wb', '', wq.map(function (x) { return x.q.id; })); return; }
    if (act === 'daily-checkin') return dailyCheckin();
    if (act === 'daily-regen') return dailyRegen();
    if (act === 'daily-report') return dailyReportOpen(t.getAttribute('data-date'));
    if (act === 'daily-start') { var dv = ensureDaily(); if (!dv || !dv.qids.length) return toast('今日小卷还没有题目，先去做几道混合刷题'); startBank(null, 'daily', '', dv.qids); return; }
    if (act === 'sl-cat') { S.slCat = t.getAttribute('data-cat') || '全部'; syncHash(); return render(); }
    if (act === 'o-open') return goOutline(null);
    if (act === 'retry-data') { Object.keys(KG_FAILED).forEach(function (k) { delete KG_FAILED[k]; }); render(); return; }
    if (act === 'tab-viz') { S.subject = 'viz'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-study') { S.subject = 'study'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-tech') { S.subject = 'tech'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-topic') { S.subject = 'topic'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tg-prev') { tgEnsure(); tgPending(); if (TECH.cur > 1) { TECH.cur--; tgSave(); render(); } return; }
    if (act === 'tg-next') { tgEnsure(); tgPending(); if (TECH.cur < TECH_PLAN.length) { TECH.cur++; tgSave(); render(); } return; }
    if (act === 'tg-jump') {
      tgEnsure(); tgPending();
      var tgj = parseInt(t.getAttribute('data-d'), 10);
      if (tgj >= 1 && tgj <= TECH_PLAN.length) { TECH.cur = tgj; tgSave(); render(); }
      return;
    }
    if (act === 'tg-done') {
      tgEnsure(); tgPending();
      var tgd = TECH.rec[TECH.cur] || (TECH.rec[TECH.cur] = {});
      tgd.ok = 1; tgd.at = stToday();
      var tgFin = TECH.cur;
      if (TECH.cur < TECH_PLAN.length) TECH.cur++;
      tgSave(); render();
      toast('第 ' + tgFin + ' 天已打卡' + (tgFin < TECH_PLAN.length ? '，已跳到第 ' + TECH.cur + ' 天' : ''));
      return;
    }
    if (act === 'tg-undo') {
      tgEnsure();
      var tgu = TECH.rec[TECH.cur];
      if (tgu) { tgu.ok = 0; delete tgu.at; }
      tgSave(); render(); toast('已撤销第 ' + TECH.cur + ' 天的打卡');
      return;
    }
    if (act === 'tg-export') {
      tgEnsure(); tgPending();
      var tgie = document.getElementById('tg-io'); if (tgie) tgie.open = true;
      var tgix = document.getElementById('tg-io-text');
      if (tgix) tgix.value = JSON.stringify({ app: 'tech', v: 1, cur: TECH.cur, start: TECH.start, rec: TECH.rec });
      toast('已生成备份文本，复制走存好');
      return;
    }
    if (act === 'tg-copy') {
      var tgc = document.getElementById('tg-io-text');
      if (!tgc || !tgc.value) return toast('先点“导出备份”生成内容');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tgc.value).then(function () { toast('已复制到剪贴板'); }, function () { tgc.select(); toast('已全选，按 Ctrl+C 复制'); });
      } else { tgc.select(); toast('已全选，按 Ctrl+C 复制'); }
      return;
    }
    if (act === 'tg-importopen') {
      var tgio = document.getElementById('tg-io'); if (tgio) tgio.open = true;
      var tgit = document.getElementById('tg-io-text'); if (tgit) tgit.focus();
      return;
    }
    if (act === 'tg-doimport') {
      var tgii = document.getElementById('tg-io-text');
      if (!tgii || !tgii.value) return toast('先把备份内容粘进文本框');
      var tgio2 = null;
      try { tgio2 = JSON.parse(tgii.value); } catch (e) { return toast('这段不是有效的备份内容'); }
      if (!tgio2 || !tgio2.rec) return toast('备份里没有打卡记录');
      TECH.rec = tgio2.rec;
      TECH.cur = parseInt(tgio2.cur, 10) || 1;
      if (tgio2.start) TECH.start = tgio2.start;
      if (TECH.cur < 1 || TECH.cur > TECH_PLAN.length) TECH.cur = 1;
      tgSave(); render(); toast('导入完成');
      return;
    }
    if (act === 'tp-prev') { tpEnsure(); tpPending(); if (TOPIC.cur > 1) { TOPIC.cur--; tpSave(); render(); } return; }
    if (act === 'tp-next') { tpEnsure(); tpPending(); if (TOPIC.cur < TOPIC_PLAN.length) { TOPIC.cur++; tpSave(); render(); } return; }
    if (act === 'tp-jump') {
      tpEnsure(); tpPending();
      var tpj = parseInt(t.getAttribute('data-d'), 10);
      if (tpj >= 1 && tpj <= TOPIC_PLAN.length) { TOPIC.cur = tpj; tpSave(); render(); }
      return;
    }
    if (act === 'tp-done') {
      tpEnsure(); tpPending();
      var tpd = TOPIC.rec[TOPIC.cur] || (TOPIC.rec[TOPIC.cur] = {});
      tpd.ok = 1; tpd.at = stToday();
      var tpFin = TOPIC.cur;
      if (TOPIC.cur < TOPIC_PLAN.length) TOPIC.cur++;
      tpSave(); render();
      toast('第 ' + tpFin + ' 天已打卡' + (tpFin < TOPIC_PLAN.length ? '，已跳到第 ' + TOPIC.cur + ' 天' : ''));
      return;
    }
    if (act === 'tp-undo') {
      tpEnsure();
      var tpu = TOPIC.rec[TOPIC.cur];
      if (tpu) { tpu.ok = 0; delete tpu.at; }
      tpSave(); render(); toast('已撤销第 ' + TOPIC.cur + ' 天的打卡');
      return;
    }
    if (act === 'tp-export') {
      tpEnsure(); tpPending();
      var tpie = document.getElementById('tp-io'); if (tpie) tpie.open = true;
      var tpix = document.getElementById('tp-io-text');
      if (tpix) tpix.value = JSON.stringify({ app: 'topic', v: 1, cur: TOPIC.cur, start: TOPIC.start, rec: TOPIC.rec });
      toast('已生成备份文本，复制走存好');
      return;
    }
    if (act === 'tp-copy') {
      var tpc = document.getElementById('tp-io-text');
      if (!tpc || !tpc.value) return toast('先点“导出备份”生成内容');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tpc.value).then(function () { toast('已复制到剪贴板'); }, function () { tpc.select(); toast('已全选，按 Ctrl+C 复制'); });
      } else { tpc.select(); toast('已全选，按 Ctrl+C 复制'); }
      return;
    }
    if (act === 'tp-importopen') {
      var tpio = document.getElementById('tp-io'); if (tpio) tpio.open = true;
      var tpit = document.getElementById('tp-io-text'); if (tpit) tpit.focus();
      return;
    }
    if (act === 'tp-doimport') {
      var tpii = document.getElementById('tp-io-text');
      if (!tpii || !tpii.value) return toast('先把备份内容粘进文本框');
      var tpio2 = null;
      try { tpio2 = JSON.parse(tpii.value); } catch (e) { return toast('这段不是有效的备份内容'); }
      if (!tpio2 || !tpio2.rec) return toast('备份里没有打卡记录');
      TOPIC.rec = tpio2.rec;
      TOPIC.cur = parseInt(tpio2.cur, 10) || 1;
      if (tpio2.start) TOPIC.start = tpio2.start;
      if (TOPIC.cur < 1 || TOPIC.cur > TOPIC_PLAN.length) TOPIC.cur = 1;
      tpSave(); render(); toast('导入完成');
      return;
    }
    if (act === 'st-prev') { stEnsure(); stPending(); if (STUDY.cur > 1) { STUDY.cur--; stSave(); render(); } return; }
    if (act === 'st-next') { stEnsure(); stPending(); if (STUDY.cur < STUDY_PLAN.length) { STUDY.cur++; stSave(); render(); } return; }
    if (act === 'st-jump') {
      stEnsure(); stPending();
      var stj = parseInt(t.getAttribute('data-d'), 10);
      if (stj >= 1 && stj <= STUDY_PLAN.length) { STUDY.cur = stj; stSave(); render(); }
      return;
    }
    if (act === 'st-done') {
      stEnsure(); stPending();
      var std = STUDY.rec[STUDY.cur] || (STUDY.rec[STUDY.cur] = {});
      std.ok = 1; std.at = stToday();
      var stFin = STUDY.cur;
      if (STUDY.cur < STUDY_PLAN.length) STUDY.cur++;
      stSave(); render();
      toast('第 ' + stFin + ' 天已打卡' + (stFin < STUDY_PLAN.length ? '，已跳到第 ' + STUDY.cur + ' 天' : ''));
      return;
    }
    if (act === 'st-undo') {
      stEnsure();
      var stu = STUDY.rec[STUDY.cur];
      if (stu) { stu.ok = 0; delete stu.at; }
      stSave(); render(); toast('已撤销第 ' + STUDY.cur + ' 天的打卡');
      return;
    }
    if (act === 'st-export') {
      stEnsure(); stPending();
      var ste = document.getElementById('st-io'); if (ste) ste.open = true;
      var stx = document.getElementById('st-io-text');
      if (stx) stx.value = JSON.stringify({ app: 'study', v: 1, cur: STUDY.cur, start: STUDY.start, rec: STUDY.rec });
      toast('已生成备份文本，复制走存好');
      return;
    }
    if (act === 'st-copy') {
      var stc = document.getElementById('st-io-text');
      if (!stc || !stc.value) return toast('先点“导出备份”生成内容');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(stc.value).then(function () { toast('已复制到剪贴板'); }, function () { stc.select(); toast('已全选，按 Ctrl+C 复制'); });
      } else { stc.select(); toast('已全选，按 Ctrl+C 复制'); }
      return;
    }
    if (act === 'st-importopen') {
      var stio = document.getElementById('st-io'); if (stio) stio.open = true;
      var stt = document.getElementById('st-io-text'); if (stt) stt.focus();
      return;
    }
    if (act === 'st-doimport') {
      var sti = document.getElementById('st-io-text');
      if (!sti || !sti.value) return toast('先把备份内容粘进文本框');
      var sto = null;
      try { sto = JSON.parse(sti.value); } catch (e) { return toast('这段不是有效的备份内容'); }
      if (!sto || !sto.rec) return toast('备份里没有打卡记录');
      STUDY.rec = sto.rec;
      STUDY.cur = parseInt(sto.cur, 10) || 1;
      if (sto.start) STUDY.start = sto.start;
      if (STUDY.cur < 1 || STUDY.cur > STUDY_PLAN.length) STUDY.cur = 1;
      stSave(); render(); toast('导入完成');
      return;
    }
    if (act === 'viz-pt') { S.subject = 'viz'; S.view = 'vizpt'; syncHash(); return render(); }
    if (act === 'viz-back') { S.subject = 'viz'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-outline') return goOutline(null);
    if (act === 'o-home') return goOutline(null);
    if (act === 'submit') return judge();
    if (act === 'prev') { if (S.idx > 0) { S.idx--; S.picked = []; S.judged = false; render(); } return; }
    if (act === 'next') { if (S.idx < (currentIssue().items || []).length - 1) { S.idx++; S.picked = []; S.judged = false; render(); } return; }
    if (act === 'result') return goResult();
    if (act === 'quiz-next') { var qn = t.getAttribute('data-qn'); if (qn) return goQuiz(parseInt(qn, 10), 0); return; }
    if (act === 'retry') {
      resetProg(progOf(S.issueId)); saveStore();
      goQuiz(S.issueId, 0); toast('已重置，重新开始'); return;
    }
    if (act === 'tab-quiz') { S.subject = 'quiz'; return renderHome(); }
    if (act === 'tab-idiom') { S.subject = 'idiom'; S.view = 'home'; S.iMode = 'set'; S.iMix = null; S.iList = null; syncHash(); return render(); }
    if (act === 'iwrong') { S.subject = 'idiom'; S.view = 'iwrong'; S.iMode = 'set'; S.iMix = null; syncHash(); return render(); }
    if (act === 'iw-back') { S.subject = 'idiom'; S.view = 'home'; S.iMode = 'set'; S.iMix = null; S.iList = null; syncHash(); return render(); }
    if (act === 'iw-start') return iwsStart();
    if (act === 'tab-calc') { if (!CALC_ON) return; S.subject = 'calc'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-xc') { S.subject = 'xc'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-lj') { S.subject = 'lj'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'lj-drill') { S.subject = 'lj'; S.view = 'ljdrill'; syncHash(); return render(); }
    if (act === 'i-next') return iDir() === 'fill' ? setFillStep(1) : setStep('i', 1);
    if (act === 'idiom-next') { var inx = t.getAttribute('data-in'); if (inx) return goIdiom(parseInt(inx, 10), 0); return; }
    if (act === 'fill-next') { var fnx = t.getAttribute('data-fn'); if (fnx) return goFill(parseInt(fnx, 10), 0); return; }
    if (act === 'i-prev') return iDir() === 'fill' ? setFillStep(-1) : setStep('i', -1);
    if (act === 'i-dir-fwd' || act === 'i-dir-fill') {
      iDirSet(act === 'i-dir-fill' ? 'fill' : 'fwd');
      S.subject = 'idiom'; S.view = 'home'; S.iMode = 'set'; S.iMix = null; S.iList = null;
      syncHash(); return render();
    }
    if (act === 'i-dir-fwdq' || act === 'i-dir-fillq') {
      iDirSet(act === 'i-dir-fillq' ? 'fill' : 'fwd');
      S.subject = 'idiom'; S.iMode = 'set'; S.iMix = null; S.iList = null;
      syncHash(); return render();
    }
    if (act === 'f-retry') return setRetry('f');
    if (act === 'c-next') return setStep('c', 1);
    if (act === 'c-prev') return setStep('c', -1);
    if (act === 'i-retry') return setRetry('i');
    if (act === 'c-retry') return setRetry('c');
    if (act === 'x-next') return setStep('x', 1);
    if (act === 'xc-next') { var xnx = t.getAttribute('data-xn'); if (xnx) return goXc(parseInt(xnx, 10), 0); return; }
    if (act === 'x-prev') return setStep('x', -1);
    if (act === 'x-retry') return setRetry('x');
    if (act === 'lj-next' && t.getAttribute('data-ln')) { var lnx = t.getAttribute('data-ln'); return goLj(parseInt(lnx, 10), 0); }
    if (act === 'lj-next') return setStep('lj', 1);
    if (act === 'lj-prev') return setStep('lj', -1);
    if (act === 'lj-retry') return setRetry('lj');
    if (act === 'tab-vocab') { S.subject = 'vocab'; return renderHome(); }
    if (act === 'v-dir-w' || act === 'v-dir-p') {
      vDirSet(act === 'v-dir-p' ? 'p' : 'w');
      S.subject = 'vocab'; S.view = 'home'; if (S.phQ) S.phQ = null;
      syncHash(); return render();
    }
    if (act === 'ph-start' || act === 'ph-again') return phStart();
    if (act === 'ph-next') return phStep(1);
    if (act === 'ph-prev') return phStep(-1);
    if (act === 'ph-home') { S.subject = 'vocab'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-news') { S.subject = 'news'; return renderHome(); }
    if (act === 'tab-brief') { S.subject = 'brief'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'brief-list') { S.subject = 'brief'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-gold') { S.subject = 'gold'; S.view = 'home'; syncHash(); return render(); }
    if (act === 'tab-diary') { S.subject = 'diary'; S.view = 'home'; S.diaryYm = S.diaryYm || ymd().slice(0, 7); syncHash(); return render(); }
    if (act === 'diary-back') { S.view = 'home'; S.subject = 'diary'; syncHash(); return render(); }
    if (act === 'diary-today') { S.view = 'diaryday'; S.subject = 'diary'; S.diaryDate = ymd(); S.diaryYm = ymd().slice(0, 7); syncHash(); return render(); }
    if (act === 'diary-save') return diarySave();
    if (act === 'diary-del') return diaryDel();
    if (act === 'diary-prev' || act === 'diary-next') {
      var ym0 = S.diaryYm || ymd().slice(0, 7), y0 = +ym0.slice(0, 4), m0 = +ym0.slice(5, 7);
      m0 += (act === 'diary-next' ? 1 : -1);
      if (m0 < 1) { m0 = 12; y0--; } if (m0 > 12) { m0 = 1; y0++; }
      S.diaryYm = y0 + '-' + (m0 < 10 ? '0' : '') + m0;
      S.view = 'home'; S.subject = 'diary'; return render();
    }
    if (act === 'stat') { S.view = 'stat'; S.subject = 'quiz'; syncHash(); return render(); }
    if (act === 'sb-open') return goSBook();
    if (act === 'wd-back') { var wv = S.wdPrev || 'home'; S.wdWord = null; S.wdPrev = null; S.view = wv; syncHash(); render(); return; }
    if (act === 'wd-say') { if (S.wdWord) speak(S.wdWord); return; }
    if (act === 'sb-enter') return sbEnter();
    if (act === 'sb-review') { S.sbGrpIdx = 0; return sbStart(false); }
    if (act === 'sb-review-grp') return sbStart(true);
    if (act === 'sb-card') { S.sbGrpIdx = 0; return sbCardStart(false); }
    if (act === 'sb-card-grp') return sbCardStart(true);
    if (act === 'sb-grp') { S.sbGrpIdx = parseInt(t.getAttribute('data-g') || '1', 10); return sbStart(false); }
    if (act === 'sb-grp-card') { S.sbGrpIdx = parseInt(t.getAttribute('data-g') || '1', 10); return sbCardStart(false); }
    if (act === 'sb-grp-back') { S.sbGrpIdx = 0; return goSBook(); }
    if (act === 'sb-grp-again') return sbStart(true);
    if (act === 'sbcard-reveal') { if (S.sbcard) { S.sbcard.revealed = true; render(); } return; }
    if (act === 'sbcard-next') return sbCardNext();
    if (act === 'sbcard-prev') {
      var r3 = S.sbcard;
      if (r3 && r3.i > 0) { r3.i--; r3.revealed = true; render(); }
      return;
    }
    if (act === 'sb-joint') return sbJoint();
    if (act === 'sb-weak') return sbWeak();
    if (act === 'sb-manual') return sbManual();
    if (act === 'sb-next') return sbRevNext();
    if (act === 'sb-prev') {
      var r4 = S.srev;
      if (r4 && r4.i > 0) {
        r4.i--;
        r4.item = (r4.qcache && r4.qcache[r4.i]) || sbMakeQ(r4.list[r4.i]);
        r4.picked = (r4.prec && r4.prec[r4.i]) || null;
        r4.judged = true;
        render();
      }
      return;
    }
    if (act === 'sb-sync') return acctSync(function () { toast('同步完成'); });
    if (act === 'stat-reload') { LEARN_CACHE = {}; S.view = 'stat'; return render(); }
    if (act === 'news-older') { S.subject = 'news'; return goHome(); }
    if (act === 'ns-play') return nsToggle();
    if (act === 'ns-stop') { var nit = newsById(S.newsId); return nsStop(nit ? nsIntro(nit) : '已停止'); }
    if (act === 'ns-anchor') return nsAnchorToggle();
    if (act === 'ns-vox-preview') { if (NSP.on) nsStop(); return nsSay((NSP.anchor ? '各位听众朋友，' : '嗨，') + '这里是每日新闻精读，本期为您带来三条要闻。'); }
    if (act === 'learn-next') return goDay(Math.min(batchCount(), nextBatch()));
    if (act === 'vgroups') return goGroups();
    if (act === 'vhf') return goHfList();
    if (act === 'hflrn') return goHfLearn(t.getAttribute('data-g'), parseInt(t.getAttribute('data-m'), 10) || 1);
    if (act === 'hfreveal') { S.revealed = true; renderHfLearn(); return; }
    if (act === 'hfagain') return goHfLearn(t.getAttribute('data-g'), 2);
    if (act === 'hfnext') return goHfLearn((parseInt(t.getAttribute('data-g'), 10) || 1) + 1, 1);
    if (act === 'hffinal') return goHfFinal();
    if (act === 'hfreset') return hfResetAll();
    if (act === 'vsyn') { S.synQ = ''; S.synPage = 1; S.subject = 'vocab'; S.view = 'syn'; syncHash(); render(); return; }
    if (act === 'vblk') return goBlkList();
    if (act === 'blklrn') return goBlkLearn(t.getAttribute('data-b'));
    if (act === 'syn-say') { var syw = t.getAttribute('data-w'); if (syw) speak(syw); return; }
    if (act === 'syn-min') { S.synMin3 = !S.synMin3; S.synPage = 1; return renderSyn(); }
    if (act === 'syn-sort') { S.synSort = (S.synSort === 'az') ? 'size' : 'az'; S.synPage = 1; return renderSyn(); }
    if (act === 'syn-more') { S.synPage = (S.synPage || 1) + 1; var sr = document.getElementById('synRes'); if (sr) sr.innerHTML = synResHtml(); return; }
    if (act === 'gsync') { toast('🔄 正在全量同步…'); acctSync(function(){ toast('✅ 同步完成'); render(); }); return; }
    if (act === 'glcol1') return goGroupList(1);
    if (act === 'glcol2') return goGroupList(2);
    if (act === 'glcol3') return goGroupList(3);
    if (act === 'glrn1') return goGroupLearn(parseInt(t.getAttribute('data-gid'), 10), 1);
    if (act === 'glrn2') return goGroupLearn(parseInt(t.getAttribute('data-gid'), 10), 2);
    if (act === 'glrn3') return goGroupFinal();
    if (act === 'vgroup') return goGroupLearn(parseInt(t.getAttribute('data-gid'), 10), 1);
    if (act === 'vgroup-next') return goGroupLearn(groupNext(S.gid), S.gmode || 1);
    if (act === 'gpage') {
      var gd = parseInt(t.getAttribute('data-dir'), 10) || 1;
      S.gpage = (S.gpage || 1) + gd;
      return renderGroups();
    }
    if (act === 'learn-day') return goLearn(S.batch);
    if (act === 'open-day') return goDay(S.batch);
    if (act === 'open-read') return goRead(S.batch);
    if (act === 'open-read-next') return goRead(Math.min(batchCount(), S.batch + 1));
    if (act === 'read-today') {
      var tb = 0, td = ymd();
      for (var qb = 1; qb <= batchCount(); qb++) if (vDateOf(qb) === td) tb = qb;
      return tb ? goRead(tb) : goDay(nextBatch());
    }
    if (act === 'redo-batch') return S.gid ? goGroupLearn(S.gid, S.gmode || 1) : goLearn(S.batch, 0);
    if (act === 'review') return startReview(20);
    if (act === 'rev-next') {
      var r = S.rev;
      if (r.idx >= r.list.length - 1) { r.idx++; S.view = 'revdone'; syncHash(); render(); }
      else { r.idx++; r.picked = null; r.pickedText = null; render(); }
      return;
    }
    if (act === 'rev-prev') {
      var r2 = S.rev;
      if (r2 && r2.idx > 0) {
        r2.idx--;
        r2.pickedText = (r2.rec && r2.rec[r2.idx]) || null;
        render();
      }
      return;
    }
    if (act === 'reveal') { S.revealed = true; render(); return; }
    if (act === 'learn-prev') {
      if (S.vIdx > 0) { S.vIdx--; S.revealed = true; render(); }
      return;
    }
    if (act === 'say') { var wsx = maybeWords(), wx = wsx[S.vIdx]; if (wx) speakWordAndExample(wx.w, wx.eg || ''); return; }
    if (act === 'autosay') {
      autoSaySet(!autoSayOn());
      S._saidKey = null;
      if (autoSayOn()) { var wsa = maybeWords(), wa = wsa[S.vIdx]; if (wa) speak(wa.w); }
      render(); return;
    }
    if (act === 'say-review') { if (S.rev) speak(S.rev.list[S.rev.idx].w); return; }
    if (act === 'offline') return offlineGo();
    if (act === 'go-gate') return goGate();
    if (act === 'wipe-local') return wipeLocal();
    if (act === 'login') return doLogin();
    if (act === 'register') return doRegister();
    if (act === 'logout') return doLogout();
    if (act === 'acc-now') return acctSync(function () { toast('同步完成'); });
    if (act === 'acc-copy') return syncCopy();
    if (act === 'gate-login') { GATE.lastId = normId(valOf('accid') || GATE.lastId || ''); GATE.mode = 'login'; GATE.err = ''; return renderGate(); }
    if (act === 'gate-register') { GATE.lastId = normId(valOf('accid') || GATE.lastId || ''); GATE.mode = 'register'; GATE.err = ''; return renderGate(); }
    if (act === 'sync') return goSync();
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'dtext') {
      var c = document.getElementById('dcnt');
      if (c) c.textContent = e.target.value.replace(/\s/g, '').length + ' 字';
    }
    if (e.target && e.target.id === 'drtext') {
      var c2 = document.getElementById('drcnt');
      if (c2) c2.textContent = e.target.value.replace(/\s/g, '').length + ' 字';
    }
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'nsvox') { nsSetVox(e.target.value); return; }
    if (!e.target || e.target.id !== 'bkpfile') return;
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { backupImport(String(rd.result || '')); };
    rd.onerror = function () { toast('读文件失败'); };
    rd.readAsText(f);
  });

  document.addEventListener('keydown', function (e) {
    if (S.view === 'diaryday' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); return diarySave(); }
    if (S.view === 'drill' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); return drillSave(); }
    if (S.view === 'dict' && e.key === 'Enter') {
      e.preventDefault();
      var dd = S.dict;
      if (dd && dd.just) return dictNext();
      return dictCheck();
    }
    if (!PID) {
      if (e.key === 'Enter') {
        var el = document.getElementById('accpwd') || document.getElementById('accid');
        if (el === document.activeElement) { if (GATE.mode === 'register') doRegister(); else doLogin(); }
      }
      return;
    }
    if (S.view === 'idiom') {
      if (iDir() === 'fill') {
        var fc2 = fillItemOf(); if (!fc2) return;
        var fn2 = parseInt(e.key, 10);
        if (!S.judged && fn2 >= 1 && fn2 <= (fc2.options || []).length) return ifPick(LETTERS[fn2 - 1]);
        if (e.key === 'Enter' && S.judged) return setFillStep(1);
        if (e.key === 'ArrowLeft' && S.idx > 0) return setFillStep(-1);
        if (e.key === 'ArrowRight' && S.judged) return setFillStep(1);
        return;
      }
      var ic = iCurItem(); if (!ic) return;
      var sn = parseInt(e.key, 10);
      if (!S.judged && sn >= 1 && sn <= (ic.item.options || []).length) return iPick(LETTERS[sn - 1]);
      if (e.key === 'Enter' && S.judged) return setStep('i', 1);
      if (e.key === 'ArrowLeft' && S.idx > 0) return setStep('i', -1);
      if (e.key === 'ArrowRight' && S.judged) return setStep('i', 1);
      return;
    }
    if (S.view === 'calc') {
      var cit0 = calcCur(); var sitem = (cit0 && cit0.items) ? cit0.items[S.idx] : null; if (!sitem) return;
      var sn2 = parseInt(e.key, 10);
      if (!S.judged && sn2 >= 1 && sn2 <= (sitem.options || []).length) return cPick(LETTERS[sn2 - 1]);
      if (e.key === 'Enter' && S.judged) return setStep('c', 1);
      if (e.key === 'ArrowLeft' && S.idx > 0) return setStep('c', -1);
      if (e.key === 'ArrowRight' && S.judged) return setStep('c', 1);
      return;
    }
    if (S.view === 'xc') {
      var xit0 = xcCur(); var xitem = (xit0 && xit0.items) ? xit0.items[S.idx] : null; if (!xitem) return;
      var xn2 = parseInt(e.key, 10);
      if (!S.judged && xn2 >= 1 && xn2 <= (xitem.options || []).length) return xPick(LETTERS[xn2 - 1]);
      if (e.key === 'Enter' && S.judged) return setStep('x', 1);
      if (e.key === 'ArrowLeft' && S.idx > 0) return setStep('x', -1);
      if (e.key === 'ArrowRight' && S.judged) return setStep('x', 1);
      return;
    }
    if (S.view === 'lj') {
      var lit0 = ljCur(); var litem = (lit0 && lit0.items) ? lit0.items[S.idx] : null; if (!litem) return;
      var ln2 = parseInt(e.key, 10);
      if (!S.judged && ln2 >= 1 && ln2 <= (litem.options || []).length) return ljPick(LETTERS[ln2 - 1]);
      if (e.key === 'Enter' && S.judged) return setStep('lj', 1);
      if (e.key === 'ArrowLeft' && S.idx > 0) return setStep('lj', -1);
      if (e.key === 'ArrowRight' && S.judged) return setStep('lj', 1);
      return;
    }
    if (S.view === 'quiz') {
      var it = currentIssue(), item = (it && it.items) ? it.items[S.idx] : null; if (!item) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= (item.q.options || []).length) return pickOpt(LETTERS[n - 1]);
      if (e.key === 'Enter') {
        if (!S.judged && item.q.type === 'multi') return judge();
        if (S.judged) {
          if (S.idx < (currentIssue().items || []).length - 1) { S.idx++; S.picked = []; S.judged = false; render(); }
          else goResult();
        }
      }
      if (e.key === 'ArrowLeft' && S.idx > 0) { S.idx--; S.picked = []; S.judged = false; render(); }
      return;
    }
    if (S.view === 'wredo') {
      var wx = (S.wList || [])[S.wIdx]; if (!wx) return;
      var wn = parseInt(e.key, 10);
      if (!S.wJudged && wn >= 1 && wn <= (wx.item.q.options || []).length) return wPick(LETTERS[wn - 1]);
      if (e.key === 'Enter') {
        if (!S.wJudged && wx.item.q.type === 'multi') return wJudgeNow();
        if (S.wJudged) return wNext();
      }
      return;
    }
    if (S.view === 'wkq') {
      var wkw = weekOf(S.wkId); if (!wkw) return;
      var wki = wkItemAt(wkw, S.wkI); if (!wki) return;
      var kkn = parseInt(e.key, 10);
      if (wkIsXz(wkw, S.wkI) && kkn >= 1 && kkn <= (wki.options || []).length) return wkPick(LETTERS[kkn - 1]);
      if (e.key === 'ArrowLeft') return wkNav(-1);
      if (e.key === 'ArrowRight') return wkNav(1);
      return;
    }
    if (S.view === 'examq') {
      var ex = S.ex; if (!ex) return;
      var cur = ex.list[ex.i];
      var en = parseInt(e.key, 10);
      if (en >= 1 && en <= (cur.item.q.options || []).length) return exPick(LETTERS[en - 1]);
      if (e.key === 'ArrowLeft') return exNav(-1);
      if (e.key === 'ArrowRight') return exNav(1);
      return;
    }
    if (S.view === 'learn') {
      if (e.key === ' ' || e.key === 'Enter') {
        if (!S.revealed) { S.revealed = true; render(); }
        else markWord(2);
        e.preventDefault();
      }
    }
  });

  /* ================= 词语速记（成语 · 四字词语） =================
     玩法：给一个词语 → 从四个释义里挑对的那个 → 判定后立刻出例句 + 出处 + 易错点，加深理解。
     数据：kaogong/data/idiom-NNN.json（跟考公同频：一天两期，一期 10 个词语） */
  var IDIOMS = (window.KG_IDIOMS || []).slice().sort(function (a, b) { return b.set - a.set; });
  /* ================= 速算训练（资料分析速算） =================
     玩法：出题（纯计算 / 资料分析应用）→ 四个选项选答案 → 判定后给解析 + 计算方法 + 易错点 + 难点。
     数据：kaogong/data/calc-NNN.json（一天一批，一批 20 题） */
  var CALCS = (window.KG_CALC || []).slice().sort(function (a, b) { return b.set - a.set; });
  /* ================= 行测加练（科学推理 / 数量关系 / 判断推理） =================
     玩法同速算：单选判定，判定后给解析 + 解题方法 + 易错点。
     数据：kaogong/data/xc-NNN.json（一天两批：科学推理 4 + 数量关系 3 + 判断推理 3，每批 10 题） */
  var XCS = (window.KG_XC || []).slice().sort(function (a, b) { return b.set - a.set; });
  /* ================= 逻辑判断（国省考真题） =================
     玩法：给一段真题材料 + 四个选项 → 判定 → 答案解析 + 考点本质 + 解题方法 + 易错点。
     数据：kaogong/data/lj-NNN.json，一天两期（早 / 晚各一期，每期 2 题） */
  var LJS = (window.KG_LJ || []).slice().sort(function (a, b) { return b.set - a.set; });
  /* 逻辑判断 · 专项挑战（按考点分组刷题，data/ljdrill.js） */
  var LJDRILL = (window.KG_LJDRILL || []).slice();
  /* 周末测试：一周一张卷（行测客观 + 申论主观），做题不给答案，交卷才出答案/踩分点/技巧 */
  var WEEKS = (window.KG_WEEKEND || []).slice().sort(function (a, b) { return b.id - a.id; });
  /* ================= 🧩 背短语（单词页第二模式） ================= */
  var PHRASES = (window.KG_PHRASES || []).slice().sort(function (a, b) { return (a.set || 0) - (b.set || 0); });
  var PH_ROUND = 10;

  function vDir() { try { return localStorage.getItem('kg_vocab_dir') === 'p' ? 'p' : 'w'; } catch (e) { return 'w'; } }
  function vDirSet(d) { try { localStorage.setItem('kg_vocab_dir', d === 'p' ? 'p' : 'w'); } catch (e) {} }
  function modeBarV() {
    var d = vDir();
    return '<div class="row" style="gap:10px;margin:0 0 12px">' +
      '<button class="btn grow' + (d === 'w' ? '' : ' ghost') + '" data-act="v-dir-w">📖 背单词</button>' +
      '<button class="btn grow' + (d === 'p' ? '' : ' ghost') + '" data-act="v-dir-p">🧩 背短语</button>' +
      '</div>' +
      '<div class="z2ecard" data-act="z2e">' +
      '<span class="za">🔁</span>' +
      '<span class="zt"><span class="zh">我记成啥了？· 中译英反查</span>' +
      '<span class="zs">记混的时候点这里 —— 把「你记的中文」打进去（如 绝望的 / 成就），看它到底是哪个词</span></span>' +
      '<span class="za">›</span></div>' +
      '<div class="row" style="gap:10px;margin:0 0 12px">' +
      '<button class="btn ghost grow" data-act="sb-enter">📕 生词本' + (sbCount() ? '（' + sbCount() + '）' : '') + ' · 直接开始选义</button>' +
      '</div>';
  }
  /* ================= 🔁 中译英反查 · 我记成啥了 =================
     场景：背单词时把中文意思记串了（以为 achievement = 成就，其实是「完成」）。
     用法：把"你记得的那个中文"打进去，看它到底属于哪个英文词。
     数据：先查本地（四级 2000 词 + 1.4 万预备词库 + 生词本，秒出），
           再联网（MyMemory 中→英）补一版候选，两边对照着看最准。 */
  var Z2E = { net: {}, tk: 0, timer: 0 };
  var PLAN_DAY = null;

  function z2ePlanMap() {
    if (PLAN_DAY) return PLAN_DAY;
    PLAN_DAY = {};
    for (var i = 0; i < PLAN.length; i++) {
      var k = String(PLAN[i].w || '').toLowerCase();
      if (k && !PLAN_DAY[k]) PLAN_DAY[k] = Math.ceil((PLAN[i].n || 0) / VBATCH_SIZE) || 0;
    }
    return PLAN_DAY;
  }
  /* 去掉词性前缀（a. / adj. / vt. …）、空格、括号注释 */
  function z2eClean(s) {
    s = String(s == null ? '' : s).trim();
    s = s.replace(/^[a-zA-Z]{1,6}\.\s*/, '');
    s = s.replace(/[（(][^（）()]*[)）]/g, '');
    return s.replace(/\s+/g, '');
  }
  function z2eCore(s) {
    var c = z2eClean(s).replace(/[的地得了着]+$/, '');
    /* 「应得」去掉「得」只剩一个字 → 会误伤 应用/应该，这种就不去尾字 */
    return c.length >= 2 ? c : z2eClean(s);
  }
  function z2eSeg(cn) {
    return String(cn || '').split(/[；;，,、\/|｜]+/).map(z2eClean).filter(function (x) { return !!x; });
  }
  /* 打分：整段完全相等 > 同义段 > 开头命中 > 中间命中；越短（越聚焦）越靠前 */
  function z2eScore(cn, q, core) {
    var segs = z2eSeg(cn), best = 0;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s === q) best = Math.max(best, 100);
      else if (core && s === core) best = Math.max(best, 96);
      else if (s.indexOf(q) === 0) best = Math.max(best, 92 - Math.min(10, s.length - q.length));
      else if (core && s.indexOf(core) === 0) best = Math.max(best, 88 - Math.min(10, s.length - core.length));
      else if (s.indexOf(q) >= 0) best = Math.max(best, 78 - Math.min(12, s.length - q.length));
      else if (core && s.indexOf(core) >= 0) best = Math.max(best, 74 - Math.min(12, s.length - core.length));
    }
    return best;
  }
  function z2eLocal(q) {
    q = z2eClean(q);
    if (!q) return [];
    var core = z2eCore(q), pm = z2ePlanMap(), seen = {}, out = [];
    function push(w, ph, cn) {
      var k = String(w || '').toLowerCase();
      if (!k || seen[k]) return;
      var raw = String(cn || '');
      /* 先做一次快速子串过滤，命中了才算分（否则 1.4 万条每条都拆段太慢） */
      if (raw.indexOf(q) < 0 && (!core || raw.indexOf(core) < 0)) return;
      var sc = z2eScore(raw, q, core);
      if (!sc) return;
      seen[k] = 1;
      var day = pm[k] || 0, book = sbHas(k), lv = lvlOf(k);
      out.push({ w: w, ph: ph || '', cn: cn || '', day: day, book: book, lv: lv,
        sc: sc + (day ? 18 : 0) + (book ? 10 : 0) + (lv === 0 ? 4 : 0) });
    }
    for (var i = 0; i < PLAN.length; i++) push(PLAN[i].w, PLAN[i].ph, PLAN[i].cn);
    for (var j = 0; j < LEX.length; j++) push(LEX[j].w, LEX[j].ph, LEX[j].cn);
    var sb = sbook.w || {};
    Object.keys(sb).forEach(function (k) { var e = sb[k]; if (e && !e.gone) push(e.w, '', e.cn); });
    out.sort(function (a, b) {
      if (b.sc !== a.sc) return b.sc - a.sc;
      var la = String(a.w).length, lb = String(b.w).length;
      if (la !== lb) return la - lb;
      return a.w < b.w ? -1 : (a.w > b.w ? 1 : 0);
    });
    return out;
  }
  /* 把命中的那个中文标黄 */
  function z2eHl(cn, q) {
    var esc = h(cn || '');
    var q2 = z2eClean(q || '').replace(/[<>&"']/g, '');
    if (!q2) return esc;
    var core = z2eCore(q2);
    var cands = (core && core !== q2) ? [q2, core] : [q2];
    for (var i = 0; i < cands.length; i++) {
      var p = cands[i];
      var at = esc.indexOf(p);
      if (at >= 0) return esc.slice(0, at) + '<mark>' + esc.slice(at, at + p.length) + '</mark>' + esc.slice(at + p.length);
    }
    return esc;
  }
  function z2eRow(x) {
    var tags = '';
    if (x.day) tags += '<span class="z2etag">第 ' + x.day + ' 天</span>';
    if (x.book) tags += '<span class="z2etag ok">📕 生词本</span>';
    if (x.lv === 0) tags += '<span class="z2etag err">标过不认识</span>';
    else if (x.lv === 1) tags += '<span class="z2etag warn">标过模糊</span>';
    else if (x.lv === 2) tags += '<span class="z2etag gray">已认识</span>';
    return '<div class="z2erow" data-wd="' + h(x.w) + '"><div class="z2emain">' +
      '<div class="z2etop"><span class="zw">' + h(x.w) + '</span>' +
      (x.ph ? '<span class="zp">/' + h(String(x.ph).replace(/^\/|\/$/g, '')) + '/</span>' : '') +
      '<button class="mini" data-say="' + h(x.w) + '">🔊</button></div>' +
      '<div class="zc">' + z2eHl(x.cn, S.z2eQ) + '</div>' +
      (tags ? '<div class="zb">' + tags + '</div>' : '') +
      '</div></div>';
  }
  function z2eWordInfo(w) {
    var x = lexWord(w) || planWord(w);
    if (x) return { cn: x.cn || '', ph: x.ph || '' };
    var f = findWord(w);
    return { cn: f.cn || '', ph: f.ph || '' };
  }
  function z2eHist() {
    try { var a = JSON.parse(localStorage.getItem('kg_z2e_hist') || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function z2eHistAdd(q) {
    q = String(q || '').trim();
    if (!q) return;
    var a = z2eHist().filter(function (x) { return x !== q; });
    a.unshift(q);
    try { localStorage.setItem('kg_z2e_hist', JSON.stringify(a.slice(0, 8))); } catch (e) {}
  }
  function z2eNetHtml(q) {
    var c = Z2E.net[q];
    if (!c) return '<div class="card small muted">🌐 联网翻译中…</div>';
    if (c.err) return '<div class="card small muted">🌐 ' + h(c.err) + ' · <span class="glink" data-act="z2e-net">重试</span></div>';
    if (!(c.list || []).length) return '<div class="card small muted">🌐 联网没给出英文候选，试试换个说法。</div>';
    var rows = c.list.map(function (w) {
      var info = z2eWordInfo(w);
      return '<div class="z2erow" data-wd="' + h(w) + '"><div class="z2emain">' +
        '<div class="z2etop"><span class="zw">' + h(w) + '</span>' +
        (info.ph ? '<span class="zp">/' + h(String(info.ph).replace(/^\/|\/$/g, '')) + '/</span>' : '') +
        '<button class="mini" data-say="' + h(w) + '">🔊</button></div>' +
        '<div class="zc">' + (info.cn ? h(info.cn) : '<span class="small muted">本地词库没释义，点开看 ›</span>') + '</div>' +
        '</div></div>';
    }).join('');
    return '<div class="card"><div class="block-title">🌐 联网翻译（中 → 英）</div>' +
      '<div class="small muted" style="margin-bottom:6px">「' + h(q) + '」→ <b>' + h(c.list.join(' / ')) + '</b></div>' +
      rows +
      '<div class="small muted" style="margin-top:8px">来源 MyMemory 在线翻译 · 跟上面的本地词库对照着看，比单看一个准。</div></div>';
  }
  function z2eFetch(q) {
    q = String(q || '').trim();
    if (!q || !/[\u4e00-\u9fa5]/.test(q)) return;
    var cur = Z2E.net[q];
    if (cur && !cur.err) return;
    if (cur && cur.err && Date.now() - (cur.at || 0) < 15000) return;
    var tk = ++Z2E.tk;
    fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=zh-CN%7Cen')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (tk !== Z2E.tk) return;
        var t = String((d && d.responseData && d.responseData.translatedText) || '').trim();
        var bad = /^(MYMEMORY WARNING|NO QUERY|INVALID|NO TRANSLATION|PLEASE SELECT)/i.test(t);
        var list = [];
        if (!bad && t && !/[^\x00-\x7F]/.test(t)) list.push(t);
        ((d && d.matches) || []).forEach(function (m) {
          var x = String((m && m.translation) || '').trim();
          if (!x || /[^\x00-\x7F]/.test(x) || list.indexOf(x) >= 0) return;
          list.push(x);
        });
        list = list.filter(function (x) { return /^[A-Za-z][A-Za-z'\u2019\- ]{0,23}$/.test(x); }).slice(0, 8);
        /* 大小写去重（Deserved / deserved），词库里有小写原词的用小写 */
        var seenL = {};
        list = list.map(function (x) {
          return (x.charAt(0) === x.charAt(0).toUpperCase() && lexWord(x)) ? x.toLowerCase() : x;
        }).filter(function (x) {
          var k = x.toLowerCase();
          if (seenL[k]) return false;
          seenL[k] = 1;
          return true;
        });
        /* 本地词库里能查到释义的排前面（更可信），短语排后面 */
        list.sort(function (a, b) {
          var ka = !!(lexWord(a) || planWord(a)), kb = !!(lexWord(b) || planWord(b));
          if (ka !== kb) return ka ? -1 : 1;
          return a.split(' ').length - b.split(' ').length;
        });
        Z2E.net[q] = bad ? { err: '今天联网翻译的免费额度用完了，明天再来（本地结果照常能用）', at: Date.now(), list: [] }
                         : { list: list, at: Date.now() };
        if (z2eClean(S.z2eQ || '') === z2eClean(q)) {
          var el = document.getElementById('z2eNet');
          if (el) el.innerHTML = z2eNetHtml(q);
        }
      })
      .catch(function () {
        if (tk !== Z2E.tk) return;
        Z2E.net[q] = { err: '联网失败（网断了？）', at: Date.now(), list: [] };
        if (z2eClean(S.z2eQ || '') === z2eClean(q)) {
          var el = document.getElementById('z2eNet');
          if (el) el.innerHTML = z2eNetHtml(q);
        }
      });
  }
  function z2eResHtml() {
    var q = String(S.z2eQ || '').trim();
    var hist = z2eHist().filter(function (x) { return x !== q; });
    var histHtml = hist.length
      ? '<div class="z2ehist"><span class="small muted" style="align-self:center">最近查过</span>' +
        hist.slice(0, 6).map(function (x) {
          return '<button class="olink" data-act="z2e-q" data-q="' + h(x) + '">' + h(x) + '</button>';
        }).join('') + '</div>'
      : '';
    if (!q) {
      return '<div class="card"><div class="z2eintro">' +
        '<div class="zp2">把「你记的那个中文」打进去，看它到底属于哪个词。</div>' +
        '<div class="small muted" style="line-height:1.8">' +
        '比如你以为 <b>deserve</b> 是「绝望的」—— 打「绝望的」一看：是 <b>desperate / hopeless</b>，<b>deserve</b> 是「应得、值得」，一下就分清了。<br>' +
        '📚 先查本地：四级 2000 词 + 1.4 万预备词库 + 你的生词本（秒出）<br>' +
        '🌐 再联网：中 → 英翻译，补一版候选对照。</div>' +
        '</div>' + histHtml + '</div>';
    }
    var html = '';
    if (/^[A-Za-z][A-Za-z'\u2019\- ]*$/.test(q)) {
      var fi = findWord(q);
      html += '<div class="card"><div class="block-title">🔤 你打的是英文</div>' +
        '<div class="z2erow" data-wd="' + h(fi.w) + '"><div class="z2emain">' +
        '<div class="z2etop"><span class="zw">' + h(fi.w) + '</span>' +
        (fi.ph ? '<span class="zp">/' + h(String(fi.ph).replace(/^\/|\/$/g, '')) + '/</span>' : '') +
        '<button class="mini" data-say="' + h(fi.w) + '">🔊</button></div>' +
        '<div class="zc">' + (fi.cn ? h(fi.cn) : '<span class="small muted">本地词库没释义，点开看 ›</span>') + '</div>' +
        '</div></div></div>' + histHtml;
      return html;
    }
    var list = z2eLocal(q);
    var mine = list.filter(function (x) { return x.day || x.book; });
    var others = list.filter(function (x) { return !x.day && !x.book; });
    if (mine.length) {
      html += '<div class="card"><div class="block-title">📚 你词表 / 生词本里的词（' + mine.length + '）</div>' +
        mine.slice(0, 30).map(z2eRow).join('') + '</div>';
    }
    if (others.length) {
      html += '<div class="card"><div class="block-title">📖 预备词库里还有（' + others.length + '）</div>' +
        others.slice(0, 20).map(z2eRow).join('') + '</div>';
    }
    if (!list.length) {
      html += '<div class="card"><div class="small muted">本地词库里没找到「' + h(q) + '」—— 看下面的联网翻译 ↓</div></div>';
    }
    html += histHtml + '<div id="z2eNet">' + z2eNetHtml(q) + '</div>' +
      '<div class="card small muted">💡 点单词看完整释义（可收进生词本）；打两个字更准，比如「绝望」比「绝望的」命中更多。</div>';
    return html;
  }
  function renderZ2e() {
    var q = S.z2eQ || '';
    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="z2e-back" title="返回">‹</button>' +
      '<span class="grow small" style="font-weight:700">🔁 中译英反查 · 我记成啥了？</span></div>' +
      '<div class="card">' +
      '<input class="osearch" id="z2eIn" data-z2e="1" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入你记的中文意思，如：绝望的 / 成就 / 完成" value="' + h(q) + '">' +
      '<div class="small muted" style="margin:-2px 2px 0">治「张冠李戴」：把记得的中文打进去，看它到底是哪个英文词。</div>' +
      '</div>' +
      '<div id="z2eRes">' + z2eResHtml() + '</div>';
    dropFooter();
    z2eFetch(q);
  }
  function goZ2e(q) {
    if (S.view !== 'z2e') {
      S.z2ePrev = { view: S.view, subject: S.subject, gid: S.gid, gmode: S.gmode, batch: S.batch,
        vIdx: S.vIdx, roundWords: S.roundWords, roundLen: S.roundLen, idx: S.idx, idioId: S.idioId, revealed: S.revealed };
    }
    S.subject = 'vocab'; S.view = 'z2e'; S.z2eQ = q || '';
    if (S.z2eQ) z2eHistAdd(S.z2eQ);
    dropFooter(); syncHash(); render();
  }
  function z2eBack() {
    var p = S.z2ePrev;
    S.z2ePrev = null;
    if (p) {
      S.view = p.view; S.subject = p.subject; S.gid = p.gid; S.gmode = p.gmode; S.batch = p.batch;
      S.vIdx = p.vIdx; S.roundWords = p.roundWords; S.roundLen = p.roundLen; S.idx = p.idx;
      S.idioId = p.idioId; S.revealed = p.revealed;
    } else { S.view = 'home'; S.subject = 'vocab'; }
    dropFooter(); syncHash(); render();
  }
  function z2eHere() {
    var ws = maybeWords(), w = ws[S.vIdx] || {};
    var seg = z2eSeg(w.cn || '')[0] || '';
    goZ2e(seg);
  }
  function z2eHintHtml(w) {
    var seg = z2eSeg((w || {}).cn || '')[0] || '';
    if (!seg) return '';
    return '<div class="z2ehit" data-act="z2e-here">🔁 记混了？查「' + h(seg) + '」到底是哪个词 ›</div>';
  }

  function phKey(p) { return String(p == null ? '' : p).trim().toLowerCase(); }
  function phAll() {
    var out = [];
    PHRASES.forEach(function (s) {
      (s.items || []).forEach(function (x) {
        out.push({ k: phKey(x.p), p: x.p, cn: x.cn, eg: x.eg, egcn: x.egcn, src: x.src, set: s.set, date: s.date, topic: s.topic });
      });
    });
    return out;
  }
  function phLvl(k) { var v = (vstore.ph || {})[k]; return (v === 0 || v === 1 || v === 2) ? v : null; }
  function phSetLvl(k, lv) {
    if (!vstore.ph) vstore.ph = {};
    if (!vstore.pt) vstore.pt = {};
    vstore.ph[k] = lv; vstore.pt[k] = Date.now(); saveVStore();
  }
  function phStats() {
    var all = phAll(), known = 0, fuzzy = 0, no = 0;
    all.forEach(function (x) { var l = phLvl(x.k); if (l === 2) known++; else if (l === 1) fuzzy++; else if (l === 0) no++; });
    return { total: all.length, known: known, fuzzy: fuzzy, no: no, done: known + fuzzy + no };
  }
  function phQueue() {
    var all = phAll().filter(function (x) { return phLvl(x.k) !== 2; });
    function rank(k) { var l = phLvl(k); return l === null ? 0 : (l === 0 ? 1 : 2); }
    all.sort(function (a, b) {
      var ra = rank(a.k), rb = rank(b.k);
      if (ra !== rb) return ra - rb;
      return ((vstore.pt || {})[a.k] || 0) - ((vstore.pt || {})[b.k] || 0);
    });
    return all.slice(0, PH_ROUND);
  }
  function phOpts(x) {
    var pool = shuffle(phAll().filter(function (y) { return y.k !== x.k && y.cn !== x.cn; })), opts = [];
    for (var i = 0; i < pool.length && opts.length < 3; i++) opts.push({ cn: pool[i].cn, p: pool[i].p, ok: false });
    opts.push({ cn: x.cn, p: x.p, ok: true });
    return shuffle(opts);
  }
  function phStart() {
    var q = phQueue();
    if (!q.length) { toast('短语都背熟了 🎉 等新文章更新再练'); return; }
    S.phQ = q.map(function (x) { return { x: x, opts: phOpts(x), pick: null }; });
    S.idx = 0; S.subject = 'vocab'; S.view = 'phq'; syncHash(); render();
  }
  function phCur() { return S.phQ ? S.phQ[S.idx] : null; }
  function phPick(i) {
    var q = phCur();
    if (!q || q.pick !== null || !q.opts[i]) return;
    q.pick = i;
    var l = phLvl(q.x.k);
    phSetLvl(q.x.k, q.opts[i].ok ? Math.min(2, l === null ? 1 : l + 1) : 0);
    render();
  }
  function phStep(d) {
    if (!S.phQ) return;
    var n = S.idx + d;
    if (n < 0) return;
    if (n >= S.phQ.length) { S.view = 'phdone'; syncHash(); return render(); }
    S.idx = n; syncHash(); render();
  }
  function phRight() {
    var n = 0;
    (S.phQ || []).forEach(function (q) { if (q.pick !== null && q.opts[q.pick] && q.opts[q.pick].ok) n++; });
    return n;
  }
  function renderPhraseHome() {
    var st = phStats(), pct = st.total ? Math.round(st.known / st.total * 100) : 0;
    var cards = PHRASES.map(function (s) {
      var its = s.items || [], dn = 0;
      var body = its.map(function (x) {
        var l = phLvl(phKey(x.p));
        var tag = l === 2 ? '<span class="tag ok">熟了</span>' : l === 1 ? '<span class="tag">再练</span>' : l === 0 ? '<span class="tag err">错过</span>' : '<span class="tag gray">没背</span>';
        if (l === 2) dn++;
        return '<div class="wrow" data-say="' + h(x.p) + '"><b>' + h(x.p) + '</b><span class="small muted">' + h(x.cn) + '</span>' + tag + '</div>';
      }).join('');
      return '<div class="card"><div class="between"><div><div class="kptitle">第 ' + s.set + ' 组 · ' + h(s.topic || '') + '</div>' +
        '<div class="small muted">' + fmtDate(s.date) + (s.title ? ' · ' + h(s.title) : '') + '</div></div>' +
        '<div class="small muted">熟了 ' + dn + '/' + its.length + '</div></div>' + body + '</div>';
    }).join('');
    return '<div class="card">' +
      '<div class="between"><div><div class="kptitle">🧩 背短语（固定搭配）</div>' +
      '<div class="small muted">取自每天精读文章 · 共 ' + st.total + ' 条 · 每天更新</div></div>' +
      '<div class="bigpct">' + pct + '%</div></div>' +
      '<span class="bar lg"><i style="width:' + pct + '%"></i></span>' +
      '<div class="vstats"><span class="vs ok">熟了 ' + st.known + '</span><span class="vs warn">再练 ' + st.fuzzy + '</span>' +
      '<span class="vs err">错过 ' + st.no + '</span><span class="vs gray">没背 ' + (st.total - st.done) + '</span></div>' +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      '<button class="btn grow" data-act="ph-start">▶ ' + (st.done ? '继续背（10 条）' : '开始背（10 条）') + '</button></div>' +
      '<div class="summary-box small muted" style="margin-top:10px">答对 1 次记「再练」，<b>连着答对 2 次</b>才算「熟了」；答错打回「错过」，下次优先考它。点词可发音。</div></div>' + cards;
  }
  function renderPhraseQ() {
    var q = phCur();
    if (!q) { S.subject = 'vocab'; S.view = 'home'; return render(); }
    var n = (S.phQ || []).length, done = q.pick !== null;
    var opts = q.opts.map(function (o, i) {
      var cls = 'opt';
      if (done) cls += o.ok ? ' ok' : (i === q.pick ? ' err' : '');
      return '<button class="' + cls + '" data-phopt="' + i + '"' + (done ? ' disabled' : '') + '>' +
        '<span class="k">' + LETTERS[i] + '</span><div class="grow">' + h(o.cn) + '</div></button>';
    }).join('');
    var head = '<div class="between"><div class="kptitle">🧩 背短语 · ' + (S.idx + 1) + '/' + n + '</div>' +
      '<div class="small muted">第 ' + q.x.set + ' 组</div></div>' +
      '<span class="bar lg"><i style="width:' + Math.round((S.idx + (done ? 1 : 0)) / n * 100) + '%"></i></span>' +
      '<div class="qstem" style="margin-top:12px"><div class="small muted">这个短语是什么意思？</div>' +
      '<div style="font-size:20px;font-weight:700;margin-top:6px">' + h(q.x.p) +
      ' <span class="spk" data-say="' + h(q.x.p) + '">🔊</span></div></div>';
    var fb = '';
    if (done) {
      var l = phLvl(q.x.k), wrongPool = q.opts.filter(function (o) { return !o.ok; });
      fb = '<div class="fb ' + (q.opts[q.pick].ok ? 'good' : 'bad') + '"><h4>' +
        (q.opts[q.pick].ok ? '✓ 对了' : '✗ 答错了') + '</h4>' +
        '<div class="ans">' + (l === 2 ? '这条已经熟了 ✅' : (l === 1 ? '再答对一次就「熟了」' : '它已经回到「错过」，下次优先考你')) + '</div></div>' +
        '<div class="card"><div class="block-title">释义</div><div style="font-size:16px">' + h(q.x.cn) + '</div>' +
        (q.x.eg ? '<div class="block-title" style="margin-top:12px">例句</div><div class="recap">' + wdWrap(q.x.eg) +
          (q.x.egcn ? '<div class="small muted" style="margin-top:6px">' + h(q.x.egcn) + '</div>' : '') + '</div>' : '') +
        '<div class="small muted" style="margin-top:12px">出处：第 ' + q.x.set + ' 组' + (q.x.src ? ' 《' + h(q.x.src) + '》' : '') + '</div>' +
        (wrongPool.length ? '<div class="small muted" style="margin-top:6px">干扰项：' + wrongPool.map(function (o) { return h(o.p) + ' = ' + h(o.cn); }).join('；') + '</div>' : '') +
        '<div class="row" style="gap:10px;margin-top:12px"><button class="mini" data-addw="' + h(q.x.p) + '">＋生词本（收藏这个短语）</button>' +
        '<span class="small muted">例句里的生词点一下也能收</span></div>' +
        '</div>';
    }
    var nav = '<div class="row" style="gap:10px;margin-top:12px">' +
      (S.idx ? '<button class="btn ghost" data-act="ph-prev">← 上一题</button>' : '') +
      (done ? '<button class="btn grow" data-act="ph-next">' + (S.idx + 1 < n ? '下一个 →' : '看结果 →') + '</button>'
            : '<div class="small muted" style="align-self:center">选好答案自动判题</div>') + '</div>';
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="ph-home">‹</button>' +
      '<span class="grow small muted">🧩 背短语 · 来自每日精读</span></div>' +
      '<div class="card">' + head + '<div class="opts" style="margin-top:12px">' + opts + '</div></div>' + fb + nav;
    dropFooter();
  }
  function renderPhraseDone() {
    var n = (S.phQ || []).length, r = phRight(), pct = n ? Math.round(r / n * 100) : 0;
    var wrong = (S.phQ || []).filter(function (q) { return q.pick !== null && !(q.opts[q.pick] || {}).ok; });
    var st = phStats();
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="ph-home">‹</button>' +
      '<span class="grow small muted">🧩 背短语 · 本组结果</span></div>' +
      '<div class="card center">' +
      '<div class="bigpct">' + pct + '%</div>' +
      '<div class="kptitle">这一组背完啦 · 对 ' + r + '/' + n + '</div>' +
      '<div class="vstats" style="justify-content:center">' +
      '<span class="vs ok">熟了 ' + st.known + '</span><span class="vs warn">再练 ' + st.fuzzy + '</span>' +
      '<span class="vs err">错过 ' + st.no + '</span><span class="vs gray">没背 ' + (st.total - st.done) + '</span></div>' +
      '<div class="row" style="gap:10px;justify-content:center;margin-top:14px">' +
      '<button class="btn grow" data-act="ph-again">🔁 再来一组</button>' +
      '<button class="btn ghost" data-act="ph-home">返回背短语</button></div></div>' +
      (wrong.length ? '<div class="card"><div class="block-title">这次错过的（下次优先考）</div>' + wrong.map(function (q) {
        return '<div class="wrow" data-say="' + h(q.x.p) + '"><b>' + h(q.x.p) + '</b><span class="small muted">' + h(q.x.cn) + '</span></div>';
      }).join('') + '</div>' : '');
    dropFooter();
  }

  /* ================= 📕 生词本（收藏遇到的不认识的词 / 短语） =================
     存储：lsKey('kg_sbook_v1') = { w: { "<小写词>": {w, cn, eg, src, t, ok, n, gone, u} } }
     · 任意地方点英文单词（文章正文 / 例句 / 长难句 / 名言）→ 底部弹层 → ＋加入生词本
     · 精读词条 / 短语行也有「＋生词本」按钮
     · 删除写墓碑 gone=1，合并时不会复活（跟错词本同一套规矩） */
  function sbKey(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
  /* 一次性固化分组序号：每个词分配永不变更的 seq，按首次收藏时间先后编号。
     之后分组只按 seq 切，复习/增删都不会改变已有分组；新词永远排到最后一组。 */
  function sbMigrateSeq() {
    var arr = [];
    Object.keys(sbook.w || {}).forEach(function (k) {
      var e = sbook.w[k];
      if (!e || e.gone) return;
      arr.push(e);
    });
    arr.sort(function (a, b) { return (a.t || 0) - (b.t || 0); });   /* 最早收藏的在前 → 第 1 组 */
    var seq = sbook.seq || 0;
    arr.forEach(function (e) { if (!e.seq) e.seq = ++seq; });
    sbook.seq = seq; sbook._seqOk = 1;
    sbSave();
  }
  function sbAll() {
    if (!sbook._seqOk) sbMigrateSeq();
    var out = [];
    Object.keys(sbook.w || {}).forEach(function (k) {
      var e = sbook.w[k];
      if (!e || e.gone) return;
      out.push(e);
    });
    /* 分组固定：只按 seq（入册先后）排序，复习不会打乱顺序 */
    out.sort(function (a, b) { return ((a.seq || 0) - (b.seq || 0)) || ((a.t || 0) - (b.t || 0)); });
    return out;
  }
  function sbCount() { return sbAll().length; }
  var SB_GOAL = 5;   /* 缺省基准：不认识词要「连续答对」5 次才算毕业（答错重新数） */
  var SB_GRP = 20;   /* 生词本复习每组 20 个，分批过，过完一批出下一批，避免一轮太多前面全忘 */
  /* 逐词毕业门槛：模糊词(g=1) 3 连对毕业；不认识词(g=0) 或缺省(旧记录无 g) 5 连对 */
  function sbGoalOf(e) { return (e && e.g === 1) ? 3 : 5; }
  function sbDue() { var n = 0; sbAll().forEach(function (e) { if ((e.ok || 0) < sbGoalOf(e)) n++; }); return n; }
  function sbGradN() { var n = 0; sbAll().forEach(function (e) { if ((e.ok || 0) >= sbGoalOf(e)) n++; }); return n; }
  /* 生词本按 20 个一组固定分组：第 1 组 = 最新收藏的 20 个，依次往下排；想复习哪组点哪组 */
  function sbGroups() {
    var all = sbAll(), gs = [];
    for (var i = 0; i < all.length; i += SB_GRP) gs.push(all.slice(i, i + SB_GRP));
    return gs;
  }
  function sbGrpStat(g) {
    var total = g.length, grad = 0;
    g.forEach(function (e) { if ((e.ok || 0) >= sbGoalOf(e)) grad++; });
    return { total: total, grad: grad, due: total - grad };
  }
  function sbGet(s) { var e = (sbook.w || {})[sbKey(s)]; return (e && !e.gone) ? e : null; }
  function sbHas(s) { return !!sbGet(s); }
  function sbSave() { try { localStorage.setItem(lsKey('kg_sbook_v1'), JSON.stringify(sbook)); } catch (e) {} scheduleSync(); }
  /* 补齐历史数据：界面上一直承诺「标了模糊/不认识 会自动进生词本」，
     但老版本只写了等级(vstore)、没写进本(sbook) → 生词本看着是空的。
     这里在每次载入数据后，把标过「模糊/不认识」的计划词补进生词本。
     · 用户手动删过的词写了墓碑(gone=1)，不复活；
     · 只补「计划词表」里的词，避免把等级里的杂词带进来。 */
  function sbImportLevels() {
    var n = 0;
    try {
      Object.keys(vstore.w || {}).forEach(function (k) {
        var lv = vstore.w[k];
        if (lv !== 0 && lv !== 1) return;
        var cur = (sbook.w || {})[k];
        if (cur) return;                     /* 已在册（含墓碑）就不再动 */
        var p = planWord(k);
        if (!p) return;
        if (!sbook.w) sbook.w = {};
        if (!sbook._seqOk) sbMigrateSeq();
        if (!sbook.seq) sbook.seq = 0;
        sbook.seq += 1;
        sbook.w[k] = { w: p.w, cn: p.cn || '', eg: p.eg || '', egCn: p.egCn || '', rel: p.rel || {}, relCn: p.relCn || {}, forms: p.forms || {}, src: '背单词计划 · 自动收录', t: (vstore.t && vstore.t[k]) || Date.now(), seq: sbook.seq, ok: 0, n: 0, g: lv };
        n++;
      });
      if (n) { try { localStorage.setItem(lsKey('kg_sbook_v1'), JSON.stringify(sbook)); } catch (e) {} }
    } catch (e) {}
    return n;
  }
  /* 找词时对复数/时态/比较级做简单词干还原：例句里的变形词（threads/started/running/bigger…）也能命中词表 */
  function sbStem(s) {
    s = String(s || '').toLowerCase().replace(/[^a-z]/g, '');
    if (s.length < 3) return [s];
    var out = [s], seen = {};
    function add(x) { if (x && x.length > 2 && !seen[x]) { seen[x] = 1; out.push(x); } }
    if (/ies$/.test(s)) add(s.replace(/ies$/, 'y'));
    if (/ied$/.test(s)) add(s.replace(/ied$/, 'y'));
    if (/ves$/.test(s)) { add(s.replace(/ves$/, 'f')); add(s.replace(/ves$/, 'fe')); }
    if (/es$/.test(s)) add(s.replace(/es$/, ''));
    if (/s$/.test(s) && !/ss$/.test(s) && !/us$/.test(s)) add(s.replace(/s$/, ''));
    if (/ed$/.test(s)) { add(s.replace(/ed$/, '')); add(s.replace(/ed$/, 'e')); }
    if (/ing$/.test(s)) { add(s.replace(/ing$/, '')); add(s.replace(/ing$/, 'e')); }
    if (/er$/.test(s)) add(s.replace(/er$/, ''));
    if (/est$/.test(s)) add(s.replace(/est$/, ''));
    out.slice().forEach(function (x) {
      if (/([bcdfghjklmnpqrstvwxz])\1(ed|ing|er|est)$/.test(x)) {
        add(x.replace(/([bcdfghjklmnpqrstvwxz])\1(ed|ing|er|est)$/, '$1'));
      }
    });
    return out;
  }
  /* 预备词库兜底：任何拓展词（形近/音近/近义、例句生词）都能查到中文释义（支持变形还原） */
  function lexWord(w) {
    var k = sbKey(w);
    var cands = sbStem(k);
    for (var i = 0; i < LEX.length; i++) {
      var xk = sbKey(LEX[i].w);
      for (var j = 0; j < cands.length; j++) if (xk === cands[j]) return LEX[i];
    }
    return null;
  }
  function planWord(w) {
    var k = sbKey(w);
    var cands = sbStem(k);
    for (var i = 0; i < PLAN.length; i++) {
      var xk = sbKey(PLAN[i].w);
      for (var j = 0; j < cands.length; j++) if (xk === cands[j]) return PLAN[i];
    }
    return null;
  }
  /* 在全站能查到词/短语的释义（背单词计划 → 各期精读词条/短语 → 生词本自己） */
  /* 在第 N 天英语角里查完整词条（带例句 / 例句译文 / 形近音近近义 / 词形），支持变形词还原 */
  function vocabWord(w) {
    var k = sbKey(w);
    var cands = sbStem(k);
    for (var b = 1; b <= batchCount(); b++) {
      var c = batchContent(b); if (!c || !c.words) continue;
      for (var i = 0; i < c.words.length; i++) {
        var x = c.words[i];
        if (!x.w) continue;
        var xk = sbKey(x.w);
        for (var j = 0; j < cands.length; j++) if (xk === cands[j]) {
          return { w: x.w, ph: x.ph || '', cn: x.cn || '', eg: x.eg || '', egCn: x.egCn || '', rel: x.rel || {}, relCn: x.relCn || {}, forms: x.forms || {}, batch: b, title: (c.article && c.article.title) || '' };
        }
      }
    }
    return null;
  }
  function findWord(w) {
    var k = sbKey(w), v = vocabWord(w);
    if (v) return { w: v.w, cn: v.cn, ph: v.ph, eg: v.eg, egCn: v.egCn, rel: v.rel, forms: v.forms || {}, src: '第 ' + v.batch + ' 天 · ' + (v.title || '英语角') };
    var p = planWord(w);
    if (p) return { w: p.w, cn: p.cn || '', ph: p.ph || '', eg: p.eg || '', egCn: p.egCn || '', rel: p.rel || {}, relCn: p.relCn || {}, forms: p.forms || {}, src: '四级核心词表' };
    for (var b = 1; b <= batchCount(); b++) {
      var c = batchContent(b); if (!c || !c.article) continue;
      var g = c.article.glossary || {}, arr = (g.words || []).concat(g.phrases || []);
      for (var i = 0; i < arr.length; i++) {
        var x = arr[i], sw = x.w || x.p;
        if (sw && sbKey(sw) === k) return { w: sw, cn: x.cn || '', ph: x.ph || '', eg: '', egCn: '', rel: {}, forms: x.forms || {}, src: '第 ' + b + ' 天 · ' + (c.article.title || '') };
      }
    }
    var e = sbGet(w);
    if (e) {
      var vv = vocabWord(w) || {};
      return { w: e.w, cn: e.cn || '', ph: '', eg: e.eg || vv.eg || '', egCn: e.egCn || vv.egCn || '', rel: sbRelOf(e.w) || vv.rel || {}, forms: e.forms || vv.forms || {}, src: e.src || '' };
    }
    var lw = lexWord(w);
    if (lw) return { w: lw.w, cn: lw.cn || '', ph: lw.ph || '', eg: '', egCn: '', rel: {}, forms: {}, src: '预备词库' };
    return { w: String(w || ''), cn: '', ph: '', eg: '', egCn: '', rel: {}, forms: {}, src: '' };
  }
  function sbAdd(w, cn, eg, src, quiet, g) {
    w = String(w == null ? '' : w).trim();
    if (!w) return;
    var k = sbKey(w), cur = (sbook.w || {})[k];
    var vv = vocabWord(w) || {};
    if (cur && !cur.gone) {
      if (!cur.cn && cn) cur.cn = cn;
      if (!cur.eg && eg) cur.eg = eg;
      if (!cur.egCn && vv.egCn) cur.egCn = vv.egCn;
      if (!cur.rel || !Object.keys(cur.rel).length) cur.rel = vv.rel || {};
      if (!cur.relCn || !Object.keys(cur.relCn).length) cur.relCn = vv.relCn || {};
      if (!cur.forms || !Object.keys(cur.forms).length) cur.forms = vv.forms || {};
      sbSave();
      if (!quiet) toast('已经在生词本里了：' + w);
    } else {
      /* g: 初始状态 0=不认识(5连对毕业) / 1=模糊(3连对毕业)；已收录词不改 g */
      if (!sbook._seqOk) sbMigrateSeq();
      if (!sbook.seq) sbook.seq = 0;
      sbook.seq += 1;
      sbook.w[k] = { w: w, cn: cn || vv.cn || '', eg: eg || vv.eg || '', egCn: vv.egCn || '', src: src || '', t: Date.now(), seq: sbook.seq, ok: 0, n: 0, g: (g === 1 ? 1 : 0), rel: vv.rel || {}, relCn: vv.relCn || {}, forms: vv.forms || {} };
      sbSave();
      if (!quiet) toast('已加入生词本：' + w);
    }
    /* 在本期词表里的词，顺手标成「不认识」，老复习入口也能考到它 */
    if (planWord(w) && lvlOf(w) === null) setLvl(w, 0);
  }
  function sbDel(s) {
    var k = sbKey(s);
    var e = (sbook.w || {})[k];
    if (!e) return;
    e.gone = 1; e.u = Date.now();
    /* 手动删生词本 → 滚动复习那边也别再收录这个词 */
    try {
      if (gstate.w[k]) {
        gstate.w[k] = { g: gstate.w[k].g || gidOf(k), st: 'd', n: 0 };
        gstate.c = gsCList(gstate.w);
        saveGState();
      }
    } catch (e2) {}
    sbSave();
  }
  function sbMark(s, ok) {
    var e = sbGet(s); if (!e) return;
    e.n = (e.n || 0) + 1;
    if (ok) e.ok = (e.ok || 0) + 1;
    else { e.ok = 0; e.no = (e.no || 0) + 1; }   /* no = 错过的次数，供「🎯 专攻错词」用 */
    e.t = Date.now();
    /* 连对够门槛 → 毕业：真删 sbook + 通知 gstate 别再滚 */
    if (ok && (e.ok || 0) >= sbGoalOf(e)) {
      var k = sbKey(s);
      sbGrad(k);
    } else {
      sbSave();
    }
  }
  function sbEditCn(w) {
    var e = sbGet(w); if (!e) return;
    var cn = window.prompt('「' + e.w + '」的释义（中文）：', e.cn || '');
    if (cn === null) return;
    e.cn = String(cn).trim(); e.t = Date.now(); sbSave(); render();
  }
  function sbManual() {
    var w = window.prompt('要收藏的词或短语（英文）：', '');
    if (w === null) return;
    w = String(w).trim(); if (!w) return;
    var cn = window.prompt('它的释义（可留空，之后在列表里补）：', '');
    if (cn === null) cn = '';
    var info = findWord(w);
    sbAdd(w, String(cn).trim() || info.cn, '', '手动添加');
    render();
  }
  function goSBook() { S.subject = 'vocab'; S.view = 'sbook'; dropFooter(); syncHash(); render(); }
  /* 进入生词本：默认直接开始「📖 选义」（有到期词时）——西瓜 2026-10-08 定 */
  function sbEnter() {
    S.subject = 'vocab';
    if (sbDue() > 0 || sbAll().length) return sbStart();
    return goSBook();
  }
  function sbStart(resume) {
    var all = sbAll();
    if (!all.length) { toast('生词本还是空的，先去收藏几个词'); return goSBook(); }
    var due;
    if (S.sbGrpIdx) {
      /* 挑组复习：只复习这一组的词（组内乱序），组内都毕业了就提示回组列表 */
      var g = sbGroups()[S.sbGrpIdx - 1] || [];
      due = g.filter(function (e) { return (e.ok || 0) < sbGoalOf(e); });
      if (!due.length) { toast('第 ' + S.sbGrpIdx + ' 组的词都毕业啦 🎉'); S.sbGrpIdx = 0; return goSBook(); }
      shuffle(due);
      S.sbAllDue = due; S.sbRevOff = 0;
    } else {
      /* 整本复习：按固定分组顺序（seq）每 20 个一批过：过完一批出下一批，不会一轮几百个前面全忘。
         批次内容固定（第 1 批 = 第 1 组），只打乱批内的出题顺序。 */
      due = all.filter(function (e) { return (e.ok || 0) < sbGoalOf(e); });
      if (!due.length) { toast('生词本里的词都毕业啦 🎉（不认识词连对 5 次、模糊词连对 3 次）'); return goSBook(); }
      if (!resume || !S.sbAllDue || S.sbAllDue.length !== due.length) {
        S.sbAllDue = due;
        S.sbRevOff = 0;
      }
    }
    var grp = S.sbAllDue.slice(S.sbRevOff, S.sbRevOff + SB_GRP);
    if (!grp.length) { S.sbRevOff = 0; grp = S.sbAllDue.slice(0, SB_GRP); }
    shuffle(grp);   /* 组内（批内）乱序出题，组的内容不变 */
    S.sbRevOff += grp.length;
    var it0 = sbMakeQ(grp[0]);
    S.srev = { list: grp, i: 0, picked: null, judged: false, ok: 0, no: 0, item: it0, qcache: { 0: it0 }, prec: {} };
    S.view = 'sbrev'; dropFooter(); syncHash(); render();
  }
  /* ---------- 🃏 生词本 · 卡片过词：跟背单词一样，点释义 → 认识/模糊/不认识 ----------
     适合「本来就不认识、四选一反而更晕」的词：先想 → 看释义 → 如实标记。
     认识 → 连对 +1（模糊词连对 3 次毕业、不认识词连对 5 次毕业）；
     模糊/不认识 → 连对清零重新数，继续混脸熟。 */
  function sbCardStart(resume) {
    var all = sbAll();
    if (!all.length) { toast('生词本还是空的，先去收藏几个词'); return goSBook(); }
    var due;
    if (S.sbGrpIdx) {
      /* 挑组复习：只复习这一组的词（组内乱序） */
      var g = sbGroups()[S.sbGrpIdx - 1] || [];
      due = g.filter(function (e) { return (e.ok || 0) < sbGoalOf(e); });
      if (!due.length) { toast('第 ' + S.sbGrpIdx + ' 组的词都毕业啦 🎉'); S.sbGrpIdx = 0; return goSBook(); }
      shuffle(due);
      S.sbAllDue = due; S.sbcardOff = 0;
    } else {
      due = all.filter(function (e) { return (e.ok || 0) < sbGoalOf(e); });
      if (!due.length) { toast('生词本里的词都毕业啦 🎉（不认识词连对 5 次、模糊词连对 3 次）'); return goSBook(); }
      /* 跟选义一样：按固定分组顺序（seq）每 20 个一批过，批次内容固定，只打乱批内顺序 */
      if (!resume || !S.sbAllDue || S.sbAllDue.length !== due.length) {
        S.sbAllDue = due;
        S.sbcardOff = 0;
      }
    }
    var grp = S.sbAllDue.slice(S.sbcardOff, S.sbcardOff + SB_GRP);
    if (!grp.length) { S.sbcardOff = 0; grp = S.sbAllDue.slice(0, SB_GRP); }
    shuffle(grp);   /* 组内（批内）乱序出题，组的内容不变 */
    S.sbcardOff += grp.length;
    S.sbcard = { list: grp, i: 0, revealed: false, ok: 0, no: 0, grad: 0 };
    S.view = 'sbcard'; dropFooter(); syncHash(); render();
  }
  function renderSBCard() {
    var r = S.sbcard;
    if (!r) return goSBook();
    if (r.i >= r.list.length) { S.view = 'sbcarddone'; dropFooter(); syncHash(); return render(); }
    var e = r.list[r.i], v = vocabWord(e.w) || planWord(e.w) || {};
    var n = r.list.length, pct = Math.round((r.i + (r.revealed ? 1 : 0)) / n * 100);
    var rel = (v.rel && Object.keys(v.rel).length ? v.rel : e.rel) || {};
    var relCn = (v.relCn && Object.keys(v.relCn).length ? v.relCn : e.relCn) || {};
    function relrow(k, cls, arr, cnArr, mainWord) {
      if (!arr || !arr.length) return '';
      var MC = e.cn || '';
      return '<div class="relrow"><span class="relk ' + cls + '">' + k + '</span><span class="relv">' +
        arr.map(function (x, i) { var cn = cnArr ? cnArr[i] : ''; if (!cn) { var lw = lexWord(x); if (lw) cn = lw.cn; } if (!cn && mainWord) { var w0 = String(mainWord).toLowerCase(), x0 = String(x).toLowerCase(); if ((x0.length >= w0.length && x0.indexOf(w0) === 0) || (x0.length < w0.length && w0.indexOf(x0) === 0)) cn = MC; } var s = h(x); if (cn) { s += '（' + h(cn) + '）'; if (cls === 'form' || cls === 'sound') s += '≠ ' + h(mainWord || ''); } return s; }).join('、') + '</span></div>';
    }
    var forms = v.forms || {};
    var formsHtml = relrow('名词', 'form', forms.n) + relrow('动词', 'form', forms.v) + relrow('形容词', 'form', forms.adj) + relrow('副词', 'form', forms.adv) + relrow('复数', 'form', forms.pl);
    if (formsHtml) formsHtml = '<div class="wblock"><div class="relk">词形变化</div>' + formsHtml + '</div>';
    var detail = r.revealed
      ? '<div class="wcn">' + h(e.cn || '—') + '</div>' +
        ((v.eg || e.eg) ? '<div class="wblock"><div class="relk eg">例句</div><div class="wtag">' + wdWrap(v.eg || e.eg) + '</div>' + ((v.egCn || e.egCn) ? '<div class="small muted" style="margin-top:4px">' + h(v.egCn || e.egCn) + '</div>' : '') + '</div>' : '') +
        formsHtml +
        ((rel.form && rel.form.length) || (rel.sound && rel.sound.length) || (rel.syn && rel.syn.length)
          ? '<div class="wblock"><div class="relk">拓展</div>' + relrow('形近', 'form', rel.form, relCn.form, e.w) + relrow('音近', 'sound', rel.sound, relCn.sound, e.w) + relrow('近义', 'syn', rel.syn, relCn.syn) + '</div>'
          : '')
      : '<div class="wblock"><div class="relk eg">例句</div>' +
        ((v.eg || e.eg) ? '<div class="wtag">' + wdWrap(v.eg || e.eg) + '</div>' : '<div class="small muted">例句暂缺</div>') + '</div>' +
        '<div class="hint-tap" data-act="sbcard-reveal">点这里看释义、例句和拓展 ↗</div>';

    var markBtns = r.revealed
      ? '<div class="markrow">' +
        '<button class="mbtn err" data-sbmark="0">不认识</button>' +
        '<button class="mbtn warn" data-sbmark="1">模糊</button>' +
        '<button class="mbtn ok" data-sbmark="2">认识</button>' +
        '</div>'
      : '<div class="btn lg block gray" style="cursor:default">点上面「看释义」后再标记</div>';

    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="sb-open">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (r.i + 1) + ' / ' + n + '</span></div>' +
      '<div class="card wordcard"><div class="between" style="margin-bottom:8px">' +
      '<span class="small muted">🃏 卡片过词 · 先想再看，如实标记</span>' +
      '<span class="tag gray">已连对 ' + (e.ok || 0) + '/' + sbGoalOf(e) + '</span>' + (sbWrongN(e) ? '<span class="tag err">错 ' + sbWrongN(e) + ' 次</span>' : '') + '</div>' +
      '<div class="wordline"><span class="word">' + h(e.w) + '</span>' +
      '<button class="spk" data-wda="say" data-wdw="' + h(e.w) + '" title="发音">🔊</button></div>' +
      (v.ph ? '<div class="phon">/' + h(String(v.ph).replace(/^\/|\/$/g, '')) + '/</div>' : '') +
      detail + '</div>' +
      '<div class="card">' + markBtns + '</div>' +
      (r.i > 0 ? '<div class="row" style="gap:10px;margin:0 16px 24px"><button class="btn ghost grow" data-act="sbcard-prev">‹ 上一个词</button></div>' : '');
    dropFooter();
  }
  function sbCardMark(lv) {
    var r = S.sbcard; if (!r) return;
    var e = r.list[r.i]; if (!e) return;
    var lvN = parseInt(lv, 10);
    if (lvN === 2) { sbMark(e.w, true); r.ok++; if ((e.ok || 0) >= sbGoalOf(e)) r.grad++; }
    else { sbMark(e.w, false); r.no++; }
    r.i++; r.revealed = false;
    if (r.i >= r.list.length) { S.view = 'sbcarddone'; dropFooter(); syncHash(); return render(); }
    render();
  }
  function sbCardNext() {
    var r = S.sbcard; if (!r) return goSBook();
    if (!r.revealed) { r.revealed = true; render(); return; }
    r.i++; r.revealed = false;
    if (r.i >= r.list.length) { S.view = 'sbcarddone'; dropFooter(); syncHash(); return render(); }
    render();
  }
  function renderSBCardDone() {
    var r = S.sbcard || { ok: 0, no: 0, grad: 0 };
    var left = sbDue(), grad = sbGradN();
    var grpName = S.sbGrpIdx ? ('第 ' + S.sbGrpIdx + ' 组') : '这一轮';
    var btns = S.sbGrpIdx
      ? '<button class="btn grow" data-act="sb-grp-again">🔄 这一组再来一轮</button>' +
        '<button class="btn ghost grow" data-act="sb-grp-back">📚 回组列表</button>'
      : ((S.sbAllDue && S.sbcardOff < S.sbAllDue.length
          ? '<button class="btn grow" data-act="sb-card-grp">🃏 下一组 ' + Math.min(SB_GRP, S.sbAllDue.length - S.sbcardOff) + ' 个 →</button>'
          : '<button class="btn grow" data-act="sb-card">🃏 重新打乱再来一轮</button>') +
         '<button class="btn ghost grow" data-act="sb-open">回生词本</button>');
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="sb-open">‹</button>' +
      '<span class="grow small muted">📕 生词本 · 卡片过词 · ' + grpName + '</span></div>' +
      '<div class="card center"><div class="kptitle">' + grpName + '过完了 🎉</div>' +
      '<div class="small muted" style="margin-top:6px">标了 <b>认识</b> ' + r.ok + ' 个 · 模糊/不认识 ' + r.no + ' 个 · 本轮毕业 ' + r.grad + ' 个。' +
      '毕业线：<b>不认识词连对 ' + SB_GOAL + ' 次、模糊词连对 3 次</b>（答错重新数）。还没毕业 ' + left + ' 个' + (grad ? '，已毕业 ' + grad + ' 个' : '') + '，下一轮再来。</div>' +
      '<div class="row" style="gap:10px;justify-content:center;margin-top:14px">' + btns + '</div></div>';
    dropFooter();
  }
  /* ---------- 🔗 联合记忆：形近 / 音近 / 义近 成组对比复习 ----------
     把生词本里所有「还没毕业」的词按相似度聚成 2~3 个一组，
     组内词一定相邻出现，答案页给出整组横向对比 —— 一次记一串。 */
  function sbPhOf(e) { var f = findWord(e.w); return (f && f.ph) || ''; }
  function sbRelOf(w) { var v = vocabWord(w); return v ? (v.rel || {}) : null; }
  function sbLetters(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z]/g, ''); }
  function sbCJK(s) { return String(s == null ? '' : s).replace(/[^\u4e00-\u9fa5]/g, ''); }
  function sbLev(a, b) {
    a = a || ''; b = b || '';
    var m = a.length, n = b.length, i, j;
    if (!m) return n; if (!n) return m;
    var prev = [], cur = [];
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur.slice();
    }
    return prev[n];
  }
  function sbMeanSim(x, y) {
    x = sbCJK(x); y = sbCJK(y);
    if (x.length < 2 || y.length < 2) return false;
    var xs = {}, ys = {}, i, ux = 0, uy = 0, hit = 0;
    for (i = 0; i < x.length; i++) if (!xs[x[i]]) { xs[x[i]] = 1; ux++; }
    for (i = 0; i < y.length; i++) if (!ys[y[i]]) { ys[y[i]] = 1; uy++; }
    for (i in xs) if (ys[i]) hit++;
    var uni = ux + uy - hit;
    return hit >= 2 && hit / uni >= 0.28;
  }
  function sbHas2(arr, w) { if (!arr) return false; var s = String(arr.join(' ')).toLowerCase(); return s.indexOf(String(w).toLowerCase()) >= 0; }
  /* 两个词的相似点：返回 ['形近','音近','义近'] 的子集 */
  function sbSimTags(m1, m2) {
    if (!m1 || !m2) return [];
    var a = m1.e, b = m2.e, tags = [];
    var Wa = sbLetters(a.w), Wb = sbLetters(b.w);
    if (Wa.length >= 4 && Wb.length >= 4) {
      if (Wa !== Wb && (sbLev(Wa, Wb) <= 2 || Wa.indexOf(Wb) >= 0 || Wb.indexOf(Wa) >= 0)) tags.push('形近');
      else if (Wa !== Wb && (Wa.slice(0, 4) === Wb.slice(0, 4) || (Wa.length >= 5 && Wb.length >= 5 && Wa.slice(-4) === Wb.slice(-4)))) tags.push('形近');
    }
    var Pa = sbLetters(m1.ph), Pb = sbLetters(m2.ph);
    if (Pa.length >= 3 && Pb.length >= 3 && sbLev(Pa, Pb) <= 2 && Pa !== Pb) tags.push('音近');
    if (tags.indexOf('音近') < 0 && Wa.length >= 5 && Wb.length >= 5 && Wa !== Wb && Wa.slice(-3) === Wb.slice(-3)) tags.push('音近');
    if (sbMeanSim(a.cn, b.cn)) tags.push('义近');
    var Ra = m1.rel || {};
    if (sbHas2(Ra.syn, b.w) && tags.indexOf('义近') < 0) tags.push('义近');
    if (sbHas2(Ra.form, b.w) && tags.indexOf('形近') < 0) tags.push('形近');
    if (sbHas2(Ra.sound, b.w) && tags.indexOf('音近') < 0) tags.push('音近');
    return tags;
  }
  function sbMeta(e) { return { e: e, ph: sbPhOf(e), rel: sbRelOf(e.w) || {} }; }
  /* 错了几次：优先用显式 no 计数，老数据用 n-ok 近似 */
  function sbWrongN(e) { var no = e.no; if (no == null) no = Math.max(0, (e.n || 0) - (e.ok || 0)); return no; }
  function sbWeakList() {
    return sbAll().filter(function (e) { return (e.ok || 0) < sbGoalOf(e) && sbWrongN(e) >= 3; })
      .sort(function (a, b) { return sbWrongN(b) - sbWrongN(a) || (b.t || 0) - (a.t || 0); });
  }
  function sbJointFrom(due, weak) {
    if (!due.length) { toast(weak ? '还没有「错 ≥ 3 次」的词，先背几轮再来 🎯' : '生词本里的词都毕业啦 🎉'); return goSBook(); }
    var ms = due.map(sbMeta), pairs = [], i, j;
    for (i = 0; i < ms.length; i++) for (j = i + 1; j < ms.length; j++) {
      var t = sbSimTags(ms[i], ms[j]);
      if (t.length) pairs.push({ i: i, j: j, t: t, w: t.length });
    }
    pairs.sort(function (x, y) { return y.w - x.w; });
    var used = {}, groups = [];
    pairs.forEach(function (p) {
      if (used[p.i] || used[p.j]) return;
      used[p.i] = used[p.j] = 1;
      groups.push({ idx: [p.i, p.j], tags: p.t.slice() });
    });
    /* 给已配对的组再挂一个「像的」第三个词（每组最多 3 个） */
    groups.forEach(function (g) {
      if (g.idx.length >= 3) return;
      for (var k = 0; k < ms.length; k++) {
        if (used[k]) continue;
        var t = sbSimTags(ms[g.idx[0]], ms[k]);
        if (t.length) { used[k] = 1; g.idx.push(k); g.tags = g.tags.concat(t); break; }
      }
    });
    for (i = 0; i < ms.length; i++) if (!used[i]) groups.push({ idx: [i], tags: [] });
    shuffle(groups);
    var list = [], gmap = {}, paired = 0;
    groups.forEach(function (g) {
      var items = g.idx.map(function (k) { return ms[k].e; });
      if (items.length > 1) paired++;
      var meta = { items: items, tags: g.tags };
      items.forEach(function (e) { gmap[sbKey(e.w)] = meta; });
      list = list.concat(items);
    });
    S.srev = { list: list, i: 0, picked: null, judged: false, ok: 0, no: 0, item: sbMakeQ(list[0]), joint: true, gmap: gmap, ng: groups.length, np: paired, weak: !!weak };
    S.view = 'sbrev'; dropFooter(); syncHash(); render();
  }
  /* 🔗 联合记忆：整本还没毕业的词成组对比 */
  function sbJoint() {
    return sbJointFrom(sbAll().filter(function (e) { return (e.ok || 0) < sbGoalOf(e); }), false);
  }
  /* 🎯 专攻错词：只挑错 ≥3 次的，按错得多到少成组猛攻 */
  function sbWeak() { return sbJointFrom(sbWeakList(), true); }
  function sbGroupCard(r, e) {
    if (!r.joint || !r.gmap) return '';
    var g = r.gmap[sbKey(e.w)];
    if (!g || g.items.length < 2) return '';
    var me = sbMeta(e);
    var rows = g.items.map(function (x) {
      var cur = sbKey(x.w) === sbKey(e.w);
      var tags = cur ? [] : sbSimTags(sbMeta(x), me);
      var tag = tags.map(function (z) { return '<span class="tag ok">' + z + '</span>'; }).join('');
      return '<div class="wrow"' + (cur ? ' style="background:rgba(90,170,255,.14);border-radius:8px"' : '') + '><b>' + h(x.w) + '</b>' +
        '<span class="small muted">' + (x.cn ? h(x.cn) : '—') + '</span>' + tag +
        (cur ? '<span class="tag gray">本词</span>' : '') + '</div>';
    }).join('');
    return '<div class="card"><div class="block-title">🔗 对比组 · 形近 / 音近 / 义近</div>' + rows +
      '<div class="small muted" style="margin-top:6px">本组 ' + g.items.length + ' 个词：形近看拼写差异、音近跟读一遍、义近辨用法。一次记一串，比单个背快。</div></div>';
  }
  /* 把词典里的「形近（num.义）」解析成 {w,cn} */
  function sbRelParse(s) {
    var t = String(s == null ? '' : s).trim(), w = t, cn = '';
    var m = t.match(/^([^\uFF08(]+?)\s*[\uFF08(](.+)[)\uFF09]\s*$/);
    if (m) { w = m[1].trim(); cn = m[2].trim(); }
    return { w: w, cn: cn };
  }
  function sbRelChip(x, cn, neqWord) {
    var p = sbRelParse(x), lw = lexWord(x), def = cn || p.cn || (lw ? lw.cn : '');
    return '<span style="display:inline-block;background:rgba(120,170,255,.12);border-radius:8px;padding:3px 8px;margin:3px 4px 0 0">' +
      '<b class="wd" data-wd="' + h(p.w) + '">' + h(p.w) + '</b>' +
      (def ? '<span class="small muted" style="margin-left:4px">（' + h(def) + '）</span>' : '') + (neqWord && def ? '<span class="small muted" style="margin-left:4px">≠ ' + h(neqWord) + '</span>' : '') + '</span>';
  }
  /* 答案页的「关联复习」块：形近 / 音近 / 近义（来自词典，不管这些词在不在生词本里都秀出来） */
  function sbRelBlock(e, rel, relCn) {
    rel = rel || {}; relCn = relCn || {};
    var groups = [['形近', rel.form, relCn.form, 'form'], ['音近', rel.sound, relCn.sound, 'sound'], ['近义', rel.syn, relCn.syn, 'syn']], out = '', self = sbKey(e.w);
    groups.forEach(function (g) {
      var pairs = (g[1] || []).map(function (x, i) { return { x: x, cn: g[2] ? g[2][i] : '' }; }).filter(function (o) { return o.x && sbKey(sbRelParse(o.x).w) !== self; });
      if (!pairs.length) return;
      out += '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">' +
        '<span class="tag gray">' + g[0] + '</span>' + pairs.slice(0, 4).map(function (o) { return sbRelChip(o.x, o.cn, (g[3] === 'form' || g[3] === 'sound') ? e.w : ''); }).join('') + '</div>';
    });
    if (!out) return '';
    return '<div class="block-title" style="margin-top:12px">🔗 关联复习 · 形近 / 音近 / 近义</div>' + out +
      '<div class="small muted" style="margin-top:6px">点词看释义、可加入生词本 —— 一次串一串，比单背快。</div>';
  }
  function sbRevPick(k) {
    var r = S.srev; if (!r || r.judged) return;
    r.picked = k; r.judged = true;
    r.prec = r.prec || {}; r.prec[r.i] = k;
    var ok = (k === (r.item || {}).answer);
    if (r.list[r.i]) { sbMark(r.list[r.i].w, ok); if (ok) r.ok++; else r.no++; }
    render();
  }
  function sbRevNext() {
    var r = S.srev; if (!r) return goSBook();
    r.qcache = r.qcache || {}; r.qcache[r.i] = r.item;
    r.i++;
    if (r.i >= r.list.length) { S.view = 'sbdone'; dropFooter(); syncHash(); return render(); }
    r.picked = null; r.judged = false; r.item = sbMakeQ(r.list[r.i]);
    render();
  }
  /* 把一段英文里的每个单词包成可点的 span（先转义，再分段包，避免破坏 &amp; 这类实体） */
  function wdWrap(t) {
    return h(String(t == null ? '' : t)).split(/(&[a-zA-Z#0-9]+;)/).map(function (seg) {
      if (/^&[a-zA-Z#0-9]+;$/.test(seg)) return seg;
      return seg.replace(/[A-Za-z][A-Za-z'\u2019\-]*/g, function (m) {
        return '<span class="wd" data-wd="' + m + '">' + m + '</span>';
      });
    }).join('');
  }
  function wdClose() { var el = document.getElementById('wdsheet'); if (el && el.parentNode) el.parentNode.removeChild(el); }
  /* 🌐 联网查词：词库没收录的词临时调有道翻译接口；失败/查不到给词典链接兜底 */
  var NETLK = {};
  function netLookup(w, el) {
    var k = sbKey(w);
    var link = '<a class="lnk" target="_blank" href="https://dict.youdao.com/result?q=' + encodeURIComponent(w) + '">有道词典 ›</a>';
    if (NETLK[k]) { if (el) el.innerHTML = NETLK[k]; return; }
    if (el) el.innerHTML = '联网查词中…';
    fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(w) + '&langpair=en%7Czh-CN')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var t = (d && d.responseData && d.responseData.translatedText) || '';
        t = String(t).trim();
        var bad = /^(NO QUERY|INVALID|NO TRANSLATION|MYMEMORY WARNING)/i.test(t);
        var s = (t && !bad) ? t : '';
        s = s || '没查到，去词典看看 ';
        NETLK[k] = s + ' ' + link;
        if (el) el.innerHTML = NETLK[k];
      })
      .catch(function () { if (el) el.innerHTML = '联网失败，去词典看看 ' + link; });
  }
  function wdTap(word) {
    word = String(word || '').trim();
    if (!word) return;
    var info = findWord(word), inbook = sbHas(word);
    wdClose();
    var el = document.createElement('div');
    el.id = 'wdsheet'; el.className = 'wdsheet';
    el.innerHTML = '<div class="wdscard">' +
      '<div class="between"><div><b class="wdword">' + h(info.w) + '</b>' +
      (info.ph ? '<span class="phon" style="margin-left:6px">/' + h(String(info.ph).replace(/^\/|\/$/g, '')) + '/</span>' : '') + '</div>' +
      '<button class="iconbtn" data-wda="close">✖</button></div>' +
      '<div class="wdcn">' + (info.cn ? h(info.cn) : '<span class="small muted">词库暂未收录</span>') + '</div>' +
      (info.eg ? '<div class="small muted" style="margin-top:6px">例：' + h(info.eg) + (info.egCn ? ' —— ' + h(info.egCn) : '') + '</div>' : '') +
      (info.src ? '<div class="small muted" style="margin-top:4px">出处：' + h(info.src) + '</div>' : '') +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      '<button class="btn grow" data-wda="detail" data-wdw="' + h(info.w) + '">📖 完整学习</button>' +
      '<button class="btn ghost grow" data-wda="add" data-wdw="' + h(info.w) + '">' + (inbook ? '✓ 已收藏' : '＋ 收进生词本') + '</button>' +
      '<button class="btn ghost grow" data-wda="say" data-wdw="' + h(info.w) + '">🔊</button>' +
      '</div>' +
      (info.cn ? '' : '<div id="wdnet" class="small muted" style="margin-top:8px"><button class="btn ghost grow" data-wda="net" data-wdw="' + h(info.w) + '">🌐 联网查词</button></div>') +
      '</div>';
    document.body.appendChild(el);
  }
  /* ---------- 📖 单词完整学习页：从例句点词 → 「完整学习」进来，像背单词卡片一样看全 ---------- */
  function openWordDetail(w) {
    S.wdPrev = S.view; S.wdWord = String(w || ''); S.view = 'wddetail';
    dropFooter(); syncHash(); render();
  }
  function renderWordDetail() {
    var w = S.wdWord, info = findWord(w), v = vocabWord(w) || {};
    var rel = (v.rel && Object.keys(v.rel).length ? v.rel : info.rel) || {};
    var relCn = (v.relCn && Object.keys(v.relCn).length ? v.relCn : info.relCn) || {};
    var forms = (v.forms && Object.keys(v.forms).length ? v.forms : info.forms) || {};
    var inbook = sbHas(w);
    function relrow(k, cls, arr, cnArr, mainWord) {
      if (!arr || !arr.length) return '';
      var MC = info.cn || '';
      return '<div class="relrow"><span class="relk ' + cls + '">' + k + '</span><span class="relv">' +
        arr.map(function (x, i) { var cn = cnArr ? cnArr[i] : ''; if (!cn) { var lw = lexWord(x); if (lw) cn = lw.cn; } if (!cn && mainWord) { var w0 = String(mainWord).toLowerCase(), x0 = String(x).toLowerCase(); if ((x0.length >= w0.length && x0.indexOf(w0) === 0) || (x0.length < w0.length && w0.indexOf(x0) === 0)) cn = MC; } var s = h(x); if (cn) { s += '（' + h(cn) + '）'; if (cls === 'form' || cls === 'sound') s += '≠ ' + h(mainWord || ''); } return s; }).join('、') + '</span></div>';
    }
    var formsHtml = relrow('名词', 'form', forms.n) + relrow('动词', 'form', forms.v) + relrow('形容词', 'form', forms.adj) + relrow('副词', 'form', forms.adv) + relrow('复数', 'form', forms.pl);
    if (formsHtml) formsHtml = '<div class="wblock"><div class="relk">词形变化</div>' + formsHtml + '</div>';
    var eg = info.eg || v.eg || '', egCn = info.egCn || v.egCn || '';
    var detail =
      '<div class="wcn">' + h(info.cn || '—') + '</div>' +
      (info.cn ? '' : '<div class="small muted" style="margin-top:6px"><button class="btn ghost grow" data-wda="netd" data-wdw="' + h(info.w) + '">🌐 联网查词</button><div id="wdnetd" style="margin-top:4px"></div></div>') +
      (eg ? '<div class="wblock"><div class="relk eg">例句</div><div class="wtag">' + wdWrap(eg) + '</div>' + (egCn ? '<div class="small muted" style="margin-top:4px">' + h(egCn) + '</div>' : '') + '</div>' : '') +
      formsHtml +
      morphBlock(info.w) +
      ((rel.form && rel.form.length) || (rel.sound && rel.sound.length) || (rel.syn && rel.syn.length)
        ? '<div class="wblock"><div class="relk">拓展</div>' + relrow('形近', 'form', rel.form, relCn.form, w) + relrow('音近', 'sound', rel.sound, relCn.sound, w) + relrow('近义', 'syn', rel.syn, relCn.syn) + '</div>'
        : '') +
      (info.src ? '<div class="small muted" style="margin-top:6px">出处：' + h(info.src) + '</div>' : '');
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="wd-back">‹</button>' +
      '<span class="grow small muted">📖 单词学习</span>' +
      '<button class="iconbtn" data-act="wd-say" title="发音">🔊</button></div>' +
      '<div class="card wordcard"><div class="wordline"><span class="word">' + h(info.w) + '</span></div>' +
      (info.ph ? '<div class="phon">/' + h(String(info.ph).replace(/^\/|\/$/g, '')) + '/</div>' : '') + '</div>' +
      '<div class="card">' + detail + '</div>' +
      '<div class="row" style="gap:10px;margin:0 16px 24px">' +
      '<button class="btn grow" data-wda="add" data-wdw="' + h(info.w) + '">' + (inbook ? '✓ 已在生词本' : '＋ 加入生词本') + '</button>' +
      '<button class="btn ghost grow" data-act="wd-back">完成</button></div>';
    dropFooter();
  }
  function renderSBookHome() {
    var all = sbAll(), rows = '';
    var grpCards = '';
    var grps = sbGroups();
    if (grps.length) {
      grpCards = grps.map(function (g, gi) {
        var st = sbGrpStat(g), first = gi * SB_GRP + 1, last = gi * SB_GRP + g.length;
        var pct = st.total ? Math.round(st.grad / st.total * 100) : 0;
        var gradTag = st.due === 0 ? '<span class="tag ok">全毕业</span>'
          : (st.grad ? '<span class="tag gray">待复习 ' + st.due + '</span>' : '<span class="tag gray">未开始</span>');
        var words = g.map(function (e) {
          var done = (e.ok || 0) >= sbGoalOf(e);
          return '<span class="sbg-chip' + (done ? ' done' : '') + '">' + h(e.w) + (done ? ' ✓' : '') + '</span>';
        }).join('');
        return '<div class="wrow" style="flex-wrap:wrap;gap:6px">' +
          '<span class="grow"><b>第 ' + (gi + 1) + ' 组</b><span class="small muted">（' + first + '-' + last + ' 个 · 固定不变）</span></span>' +
          '<span class="small muted">已毕业 ' + st.grad + '/' + st.total + '</span>' + gradTag +
          '<button class="mini" data-act="sb-grp" data-g="' + (gi + 1) + '">📖 选义</button>' +
          '<button class="mini" data-act="sb-grp-card" data-g="' + (gi + 1) + '">🃏 卡片</button>' +
          '<div style="width:100%;height:5px;border-radius:3px;background:#eef1f8;overflow:hidden"><i style="display:block;height:100%;width:' + pct + '%;background:#4a6cf7;border-radius:3px"></i></div>' +
          '<div style="width:100%;display:flex;flex-wrap:wrap;gap:4px">' + words + '</div></div>';
      }).join('');
      grpCards = '<div class="card"><div class="block-title">📚 按组复习（每组 ' + SB_GRP + ' 个 · 固定分组，第 1 组 = 最早收藏的 ' + SB_GRP + ' 个，永远不变）<span class="small muted">· 点组直接开背 · ✓=已毕业</span></div>' + grpCards + '</div>';
    }
    if (!all.length) {
      rows = '<div class="small muted">还没有收藏。看文章 / 背短语时点句子里的英文单词，或点上面「＋ 手动添加」。</div>';
    } else {
      rows = all.map(function (e) {
        var lv = e.ok || 0, goal = sbGoalOf(e);
        var tag = lv >= goal ? '<span class="tag ok">毕业 ' + goal + '/' + goal + '</span>'
          : (e.cn ? '<span class="tag gray">待复习 ' + lv + '/' + goal + '</span>' : '<span class="tag err">缺释义</span>');
        return '<div class="wrow"><b>' + h(e.w) + '</b>' +
          '<span class="small muted">' + (e.cn ? h(e.cn) : '—') + '</span>' + tag +
          '<span class="spk" data-wda="say" data-wdw="' + h(e.w) + '" title="发音">🔊</span>' +
          '<button class="mini" data-sbx="cn" data-sbw="' + h(e.w) + '">释义</button>' +
          '<button class="mini" data-sbx="del" data-sbw="' + h(e.w) + '">删</button></div>';
      }).join('');
    }
    appEl.innerHTML = '<div class="topbar solid">' +
      '<button class="iconbtn" data-act="tab-vocab">‹</button>' +
      '<span class="grow small"><b>📕 生词本</b><div class="muted" style="font-size:12px">收藏 ' + all.length + ' 个 · 待复习 ' + sbDue() + ' · 已毕业 ' + sbGradN() + '</div></span></div>' +
      '<div class="card"><div class="row" style="gap:10px">' +
      '<button class="btn grow" data-act="sb-review">📖 开始选义（' + sbDue() + '）</button>' +
      '<button class="btn grow" data-act="sb-card">🃏 卡片过词</button></div>' +
      '<div class="row" style="gap:10px;margin-top:10px">' +
      '<button class="btn ghost grow" data-act="sb-joint">🔗 联合记忆</button>' +
      '<button class="btn ghost grow" data-act="sb-manual">＋ 手动添加</button>' +
      (sbWeakList().length ? '<button class="btn ghost grow" data-act="sb-weak">🎯 专攻错词（' + sbWeakList().length + '）</button>' : '') +
      '</div>' +
      '<div class="small muted" style="margin-top:8px"><b>🃏 卡片过词</b>：跟背单词一样 —— 先想 → 点「看释义」→ 标 <b>认识 / 模糊 / 不认识</b>，完全陌生的词用它先混个脸熟；<b>📖 选义 / 🔗 联合记忆 / 🎯 专攻错词</b>：<b>四选一</b>给英文单词、从四个释义里挑正确的，适合有点印象的词加深记忆。复习按 <b>20 个一组分批</b>进行：过完一批出下一批，不会一次几百个、过完前面全忘。一个词<b>连续答对</b>毕业（答错重新数）：<b>不认识词连对 5 次、模糊词连对 3 次</b>。读文章 / 背短语时点任意英文单词也能收藏。</div></div>' +
      grpCards +
      '<div class="card"><div class="block-title">📕 我收藏的（固定顺序 · 与分组一致）</div>' + rows + '</div>' +
      '<div class="row" style="gap:10px;margin-bottom:24px">' +
      '<button class="btn ghost grow" data-act="tab-vocab">← 回背单词</button>' +
      '<button class="btn ghost grow" data-act="sb-sync">☁️ 立即同步</button></div>';
  }
  function renderSBRev() {
    var r = S.srev;
    if (!r) return goSBook();
    if (r.i >= r.list.length) { S.view = 'sbdone'; return render(); }
    var n = r.list.length, e = r.list[r.i], item = r.item || sbMakeQ(e);
    r.item = item;
    var optsHtml = (item.opts || []).map(function (o) {
      var cls = 'opt', picked = (r.picked === o.key), isAns = (o.key === item.answer);
      if (r.judged) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-sbq="' + o.key + '"' + (r.judged ? ' disabled' : '') + '>' +
        '<span class="k">' + o.key + '</span><span class="grow">' + h(o.cn) + '</span></button>';
    }).join('');
    var correctCn = ((item.opts || []).filter(function (o) { return o.key === item.answer; })[0] || {}).cn || '';
    var fb = '';
    if (r.judged) {
      var ok = (r.picked === item.answer);
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 选对了' : '❌ 选错了') + (r.joint ? '（联合记忆）' : (r.weak ? '（专攻错词）' : '')) + '</h4>' +
        '<div class="ans">你的选择：' + h(r.picked || '未作答') + '　｜　正确：' + item.answer + '　' + h(correctCn) + '</div></div>' +
        '<div class="card"><div class="block-title">📖 释义</div>' +
        (item.ph ? '<div class="small muted">/' + h(String(item.ph).replace(/^\/|\/$/g, '')) + '/</div>' : '') +
        '<div class="explain">' + h(item.cn) + '</div></div>' +
        (item.eg ? '<div class="card"><div class="block-title">✍️ 例句</div><div class="recap">' + wdWrap(item.eg) + '</div>' +
          (item.egCn ? '<div class="small muted" style="margin-top:6px">' + h(item.egCn) + '</div>' : '') + '</div>' : '') +
        sbRelBlock(e, item.rel, item.relCn) + sbGroupCard(r, e) +
        '<div class="row" style="justify-content:center;margin:12px 0 24px">' +
        (r.i > 0 ? '<button class="btn lg ghost" data-act="sb-prev">‹ 上一个</button>' : '') +
        '<button class="btn lg grow" data-act="sb-next">' + (r.i >= n - 1 ? '完成，看总结 →' : '下一个 →') + '</button></div>';
    }
    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="sb-open">‹</button>' +
      '<span class="progress-line"><i style="width:' + Math.round((r.i + (r.judged ? 1 : 0)) / n * 100) + '%"></i></span>' +
      '<span class="count">' + (r.i + 1) + ' / ' + n + '</span></div>' +
      '<div class="card wordcard"><div class="between" style="margin-bottom:8px"><span class="small muted">' +
      (r.weak ? '🎯 专攻错词 · ' : (r.joint ? '🔗 联合记忆 · ' : '')) + '这个单词，选出它的正确意思</span>' +
      '<span class="tag gray">已连对 ' + (e.ok || 0) + '/' + sbGoalOf(e) + '</span>' + (sbWrongN(e) ? '<span class="tag err">错 ' + sbWrongN(e) + ' 次</span>' : '') + '</div>' +
      '<div class="wordline"><span class="word">' + h(e.w) + '</span>' +
      '<button class="spk" data-wda="say" data-wdw="' + h(e.w) + '" title="发音">🔊</button></div>' +
      '<div class="small muted" style="margin:6px 0 8px">下面哪一项是它的正确意思？</div>' +
      '<div class="opts">' + optsHtml + '</div></div>' + fb;
  }
  function renderSBDone() {
    var r = S.srev || { ok: 0, no: 0, list: [] };
    var n = r.list.length, pctv = n ? Math.round(r.ok / n * 100) : 0;
    var left = sbDue(), grad = sbGradN();
    var grpName = S.sbGrpIdx ? ('第 ' + S.sbGrpIdx + ' 组') : '这一轮';
    var btns = S.sbGrpIdx
      ? '<button class="btn grow" data-act="sb-grp-again">🔄 这一组再来一轮</button>' +
        '<button class="btn grow ghost" data-act="sb-grp-back">📚 回组列表</button>'
      : ((S.sbAllDue && S.sbRevOff < S.sbAllDue.length
          ? '<button class="btn grow" data-act="sb-review-grp">📖 下一组 ' + Math.min(SB_GRP, S.sbAllDue.length - S.sbRevOff) + ' 个 →</button>'
          : '<button class="btn grow" data-act="sb-review">📖 重新打乱再来一轮</button>') +
         '<button class="btn grow ghost" data-act="sb-joint">🔗 联合记忆再来</button>');
    appEl.innerHTML = '<div class="topbar"><button class="iconbtn" data-act="sb-open">‹</button>' +
      '<span class="grow small muted">📕 生词本 · ' + grpName + '</span></div>' +
      '<div class="card center"><div class="bigpct">' + pctv + '%</div>' +
      '<div class="kptitle">' + grpName + '过完了 · 记住 ' + r.ok + '/' + n + '</div>' +
      '<div class="small muted" style="margin-top:6px">一个词要<b>连续答对</b>才毕业（答错重新数）：<b>不认识词连对 ' + SB_GOAL + ' 次、模糊词连对 3 次</b>。还没毕业 ' + left + ' 个' + (grad ? '，已毕业 ' + grad + ' 个' : '') + (S.sbGrpIdx ? '，回组列表可以继续挑别的组。' : '，下一轮乱序再来。') + '</div>' +
      '<div class="row" style="gap:10px;justify-content:center;margin-top:14px">' + btns + '</div>' +
      '<div class="row" style="gap:10px;justify-content:center;margin-top:10px">' +
      (sbWeakList().length ? '<button class="btn ghost grow" data-act="sb-weak">🎯 专攻错词（' + sbWeakList().length + '）</button>' : '') +
      '<button class="btn ghost grow" data-act="sb-open">回生词本</button></div></div>';
  }

  /* ---------- 生词本复习的「四选一」出题：给英文单词，从四个释义里挑正确的 ----------
     「乱序背 / 联合记忆 / 专攻错词」三个模式共用这套出题（跟「词语速记」玩法一致）：
     选完给反馈 + 一张「选项对比卡」（四个选项分别是哪个词的意思）。
     干扰项从「生词本 + 各期英语角词表 + 四级词表」里随机取，保证四个选项都是真词真义。 */
  var SB_POOL = null, SBQ_LET = ['A', 'B', 'C', 'D'];
  function sbPool() {
    var out = [], seen = {};
    function push(w, cn) {
      w = String(w == null ? '' : w).trim(); cn = String(cn == null ? '' : cn).trim();
      if (!w || !cn || cn.length < 2) return;
      var k = sbKey(w); if (seen[k]) return; seen[k] = 1;
      out.push({ w: w, cn: cn });
    }
    sbAll().forEach(function (e) { push(e.w, e.cn); });
    for (var b = 1; b <= batchCount(); b++) {
      var c = batchContent(b); if (!c || !c.words) continue;
      c.words.forEach(function (x) { push(x.w, x.cn); });
    }
    PLAN.forEach(function (p) { push(p.w, p.cn); });
    return out;
  }
  function sbPoolCache() { if (!SB_POOL) SB_POOL = sbPool(); return SB_POOL; }
  function sbEgOf(w) { var e = sbGet(w); return (e && e.eg) || ''; }
  function sbMakeQ(e) {
    var v = vocabWord(e.w) || planWord(e.w) || {}, correct = String(e.cn || v.cn || '').trim();
    var pool = sbPoolCache(), self = sbKey(e.w), cand = [];
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      if (sbKey(p.w) === self || p.cn === correct) continue;
      cand.push(p);
    }
    shuffle(cand);
    var picks = [], used = {}; used[correct] = 1;
    for (var j = 0; j < cand.length && picks.length < 3; j++) {
      if (used[cand[j].cn]) continue;
      used[cand[j].cn] = 1; picks.push(cand[j]);
    }
    var opts = [{ w: e.w, cn: correct, self: true }].concat(picks);
    shuffle(opts);
    var answer = 'A';
    for (var k = 0; k < opts.length; k++) { opts[k].key = SBQ_LET[k]; if (opts[k].self) answer = opts[k].key; }
    return { w: e.w, cn: correct, opts: opts, answer: answer, ph: v.ph || '', eg: e.eg || v.eg || '', egCn: v.egCn || e.egCn || '', rel: (v.rel && Object.keys(v.rel).length ? v.rel : e.rel) || {}, relCn: (v.relCn && Object.keys(v.relCn).length ? v.relCn : e.relCn) || {} };
  }
  function sbCmpCard(item, picked) {
    var rows = item.opts.map(function (o) {
      var isAns = (o.key === item.answer), mine = (picked === o.key);
      var v = vocabWord(o.w) || {}, eg = v.eg || sbEgOf(o.w) || '';
      return '<div style="margin:8px 0;padding:10px 12px;border-radius:10px;border:1px solid ' +
        (isAns ? 'rgba(34,197,94,.35)' : 'rgba(148,163,184,.35)') + ';background:' +
        (isAns ? 'rgba(34,197,94,.07)' : 'rgba(148,163,184,.07)') + '">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="k">' + o.key + '</span>' +
        '<b style="color:' + (isAns ? 'var(--ok)' : 'var(--err)') + '">' + (isAns ? '✓ 正确' : '✗ 干扰') + '</b>' +
        '<b>' + h(o.w) + '</b>' +
        (o.self ? '<span class="small muted">（本题单词）</span>' : '') +
        (mine ? '<span class="tag warn2">你选的</span>' : '') + '</div>' +
        '<div class="small muted" style="margin-top:4px">释义：' + h(o.cn) + '</div>' +
        (eg ? '<div class="small" style="margin-top:4px">例句：' + h(eg) + '</div>' : '') +
        '</div>';
    }).join('');
    return '<div class="card"><div class="block-title">🔍 选项对比（四个选项分别是谁的意思）</div>' + rows +
      '<div class="small muted" style="margin-top:8px">✓ 是本题单词的意思；✗ 是另外三个词的意思（干扰项）—— 四个词摆一起对比着记，比单背一个牢。</div></div>';
  }
  function setOf(list, id) { for (var i = 0; i < list.length; i++) if (list[i].set === id) return list[i]; return null; }
  function idiomCur() { return setOf(IDIOMS, S.idioId); }
  function calcCur() { return setOf(CALCS, S.calcId); }
  function iProg(id) { if (!istore.p[id]) istore.p[id] = { ans: {}, updated: Date.now() }; return istore.p[id]; }
  function cProg(id) { if (!cstore.p[id]) cstore.p[id] = { ans: {}, updated: Date.now() }; return cstore.p[id]; }
  function setStat(p, n) {
    var dn = 0, rt = 0;
    for (var i = 0; i < n; i++) { var a = p.ans[i]; if (a) { dn++; if (a.ok) rt++; } }
    return { dn: dn, rt: rt, pct: n ? Math.round(dn / n * 100) : 0 };
  }
  /* 容错：答案字段如果是字符串（历史数据 'B' 而不是 ['B']），也别把整页搞崩 */
  function asArr(x) {
    if (Array.isArray(x)) return x.slice();
    if (x == null || x === '') return [];
    return String(x).split('');
  }
  function oneRight(ansArr, picked) {
    var a = asArr(ansArr).sort().join(''), p = asArr(picked).sort().join('');
    return a === p && p.length > 0;
  }

  /* ================= 错词本（成语/四字词语）· 答错自动收 · 隔 3/7 天回收 · 连对两次毕业 =================
     规则跟考公错题本一致，只是键是「期号|题号」：
       答错 → 立刻进错词本，3 天后回来复习
       复习答对 → 7 天后再来一次
       连对两次 → 毕业（移出错词本）
     复习入口有两处：① 错词本页手动刷；② 每次开始背某一期时，自动在前面「热身混入」最多 3 个到期错词。 */
  function ikey(s, x) { return s + '|' + x; }
  function iEntry(s, x) { return iwrong.w[ikey(s, x)] || null; }
  function iInt(e) { return ((e && e.ok) >= 1) ? 7 * DAY : 3 * DAY; }
  function iDueAt(e) { return (e.u || e.d || 0) + iInt(e); }
  function iIsDue(e, now) { return (!e.gone) && iDueAt(e) <= (now || Date.now()); }
  function iMark(s, x, ok) {
    var k = ikey(s, x), e = iwrong.w[k], now = Date.now();
    if (!ok) {
      iwrong.w[k] = { n: (((e && !e.gone) ? e.n : 0) || 0) + 1, ok: 0, d: (e && e.d) || now, u: now };
      saveIWrong(); return;
    }
    if (!e || e.gone) return;
    var nok = (e.ok || 0) + 1;
    if (nok >= 2) { iwrong.w[k] = { gone: 1, u: now }; iwrong.grad = (iwrong.grad || 0) + 1; }
    else iwrong.w[k] = { n: e.n || 1, ok: nok, d: e.d || now, u: now };
    saveIWrong();
  }
  function iAll() {
    var out = [];
    Object.keys(iwrong.w).forEach(function (k) {
      var e = iwrong.w[k]; if (!e || e.gone) return;
      var p = k.split('|');
      out.push({ set: parseInt(p[0], 10), idx: parseInt(p[1], 10), e: e });
    });
    out.sort(function (a, b) { return iDueAt(a.e) - iDueAt(b.e); });
    return out;
  }
  function iDue() { var n = Date.now(); return iAll().filter(function (x) { return iIsDue(x.e, n); }); }
  function iItemOf(x) {
    var it = setOf(IDIOMS, x.set); if (!it) return null;
    var item = (it.items || [])[x.idx];
    return item ? { set: x.set, idx: x.idx, item: item } : null;
  }
  function iDaysTxt(e) {
    if (!e) return '';
    var n = Math.round((iDueAt(e) - Date.now()) / DAY);
    if (n > 0) return n + ' 天后回来';
    if (n === 0) return '今天该复习';
    return '已到期 ' + (-n) + ' 天';
  }
  /* 当前批次的出题队列：普通背词 = [混入的错词…] + 本期全部词语；错词复习 = 到期错词 */
  function iEnt(set, idx, rev) { return { set: set, idx: idx, rev: !!rev }; }
  function idiomQueue() {
    if (S.iMode === 'rw') return (S.iList || []).slice();
    var it = idiomCur(); if (!it) return [];
    var base = (it.items || []).map(function (_, i) { return iEnt(it.set, i, false); });
    return (S.iMix || []).concat(base);
  }
  function iCurEnt() { return idiomQueue()[S.idx] || null; }
  function iCurItem() {
    var e = iCurEnt(); if (!e) return null;
    var it = setOf(IDIOMS, e.set); if (!it) return null;
    var item = (it.items || [])[e.idx];
    return item ? { ent: e, item: item, set: it } : null;
  }
  /* 开始背某期时，把到期的错词混 3 个到最前面（不重复放本期的词） */
  function iMixPick(setId, cap) {
    var out = [], n = Date.now();
    iAll().forEach(function (x) {
      if (out.length >= (cap || 3)) return;
      if (x.set === setId) return;
      if (!iIsDue(x.e, n)) return;
      var it = setOf(IDIOMS, x.set);              /* 源词若已不存在就跳过，别把坏条目混进来 */
      if (!it || !(it.items || [])[x.idx]) return;
      out.push(iEnt(x.set, x.idx, true));
    });
    return out;
  }
  function iwsStart(list) {
    var src = list || iDue();
    var q = src.map(function (x) { return iEnt(x.set, x.idx, true); }).filter(function (e) { var it = setOf(IDIOMS, e.set); return it && (it.items || [])[e.idx]; });
    if (!q.length) { toast('现在没有到期的错词'); return; }
    S.subject = 'idiom'; S.iMode = 'rw'; S.iList = q; S.iMix = null; S.idx = 0;
    S.view = 'idiom'; S.picked = []; S.judged = false; syncHash(); render();
  }
  function iWrongHome() {
    var all = iAll(), due = iDue(), nxt = null;
    all.forEach(function (x) { if (!nxt && !iIsDue(x.e)) nxt = x; });
    var list = all.map(function (x) {
      var it = iItemOf(x); if (!it) return '';
      var o = (it.item.options || [])[LETTERS.indexOf((it.item.answer || ['A'])[0])] || '';
      return '<div class="wq"><div class="wqhead"><span class="tag gray">第 ' + x.set + ' 期 · 第 ' + (x.idx + 1) + ' 个</span>' +
        '<span class="tag ' + (iIsDue(x.e) ? 'warn2' : 'gray') + '">' + iDaysTxt(x.e) + '</span></div>' +
        '<div style="font-size:18px;font-weight:700;letter-spacing:1px">' + h(it.item.w || '') + '</div>' +
        '<div class="small muted">' + h(String(o).slice(0, 30)) + (String(o).length > 30 ? '…' : '') + '</div>' +
        '<div class="small muted">错过 ' + (x.e.n || 1) + ' 次' + (x.e.ok ? ' · 已连对 ' + x.e.ok + ' 次' : '') + '</div></div>';
    }).join('');
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="iw-back">‹</button>' +
      '<span class="grow small"><b>🧯 错词本</b><div class="muted" style="font-size:12px">答错自动收 · 隔 3 / 7 天回来复习</div></span></div>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + due.length + '</b><span>今天该复习</span></div>' +
      '<div class="stat"><b>' + all.length + '</b><span>在错词本里</span></div>' +
      '<div class="stat"><b>' + (iwrong.grad || 0) + '</b><span>已毕业</span></div></div>' +
      '<div class="card small muted">规则：答错 → 立刻进错词本；<b>隔 3 天</b>回来复习；答对后<b>隔 7 天</b>再看一次；<b>连对两次</b>才算毕业（移出去）。中途再错就重新计时。开始背某一期时，到期的错词会<b>自动混到最前面</b>热身。</div>' +
      (due.length ? '<button class="btn grow" data-act="iw-start" style="margin-bottom:12px">开始复习（' + due.length + ' 个）</button>'
        : '<div class="card center muted">今天没有到期的错词 🎉 ' + (nxt ? '下一批 ' + iDaysTxt(nxt.e) : '（错词本是空的）') + '</div>') +
      (list ? '<div class="block-title">错词清单（' + all.length + '）</div>' + list : '') +
      '<div style="height:20px"></div>';
    dropFooter();
  }
  function iBackfill() {
    var changed = false, now = Date.now();
    IDIOMS.forEach(function (it) {
      var p = istore.p[it.set]; if (!p) return;
      Object.keys(p.ans || {}).forEach(function (k) {
        var a = p.ans[k];
        if (!a || a.ok !== false) return;
        var kk = ikey(it.set, parseInt(k, 10));
        if (!iwrong.w[kk]) { iwrong.w[kk] = { n: 1, ok: 0, d: a.ts || now, u: a.ts || now, bf: 1 }; changed = true; }
      });
    });
    if (changed) saveIWrong();
  }
  function setListCards(list, attr, unit) {
    if (!list.length) return '<div class="card center muted">还没有内容，等下次推送后刷新本页～</div>';
    var prog = (attr === 'data-idiom') ? iProg : (attr === 'data-xc' ? xProg : (attr === 'data-lj' ? ljProg : cProg));
    /* 没做完的浮上来、做完的沉下去（组内新的在前） */
    var rows = sinkRows(list, function (it) {
      var n = (it.items || []).length, st = setStat(prog(it.set), n);
      return n > 0 && st.dn >= n;
    }, function (it) { return it.set; });
    var rowsDoneN = rows.filter(function (r) { return r.done; }).length, rowsSeen = false;
    return rows.map(function (r) {
      var it = r.x, pre = '';
      if (r.done && !rowsSeen) { rowsSeen = true; pre = doneHead(rowsDoneN, ' 期'); }
      var p = prog(it.set);
      var n = (it.items || []).length, st = setStat(p, n);
      var badge = st.dn >= n ? '<span class="tag ok">已完成 ' + st.rt + '/' + n + '</span>'
        : (st.dn ? '<span class="tag">继续 ' + st.dn + '/' + n + '</span>' : '<span class="tag gray">未开始</span>');
      return pre + '<button class="issue" ' + attr + '="' + it.set + '">' +
        '<span class="idx">第<br>' + it.set + '期</span>' +
        '<span class="meta"><h3>' + fmtDate(it.date) + (it.session === 'day' ? '' : ' · ' + (it.session === 'pm' ? '晚间' : '早间')) + '</h3>' +
        '<p>' + h(it.title || '') + '</p>' +
        '<span class="bar"><i style="width:' + st.pct + '%"></i></span></span>' +
        '<span class="side">' + badge + '<div class="small muted" style="margin-top:6px">' + n + ' ' + unit + '</div></span>' +
        '</button>';
    }).join('');
  }
  function renderIdiomHome() {
    return modeBar() + (iDir() === 'fill' ? renderFillHome() : renderIdiomHomeFwd());
  }
  function renderIdiomHomeFwd() {
    var total = 0, done = 0, rt = 0;
    IDIOMS.forEach(function (it) {
      var p = iProg(it.set);
      (it.items || []).forEach(function (_, i) { total++; var a = p.ans[i]; if (a) { done++; if (a.ok) rt++; } });
    });
    var rate = done ? Math.round(rt / done * 100) : 0;
    var iDueN = iDue().length, iAllN = iAll().length;
    return '<div class="stats">' +
      '<div class="stat"><b>' + IDIOMS.length + '</b><span>已更新期数</span></div>' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>已背词语</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      (iDueN
        ? '<button class="btn grow" data-act="iw-start" style="margin-bottom:8px">🔁 错词复习（' + iDueN + ' 个到期）</button>'
        : (iAllN ? '<div class="card small muted" style="text-align:center">错词本在册 ' + iAllN + ' 个，暂时没有到期的 · 下一批过几天来</div>' : '')) +
      '<button class="statentry" data-act="iwrong">🧯 错词本（在册 ' + iAllN + ' · 已毕业 ' + (iwrong.grad || 0) + '）</button>' +
      '<div class="row between" style="margin:10px 4px 10px"><span class="small muted">往期内容</span>' +
      '<span class="small muted">点卡片开始背词（到期错词会自动混进来）</span></div>' +
      setListCards(IDIOMS, 'data-idiom', '个词语') +
      '<div class="card small muted" style="text-align:center">词语速记每天两期：早上 8:00 · 晚上 8:00 各 10 个词语（成语 / 四字词语）<br>背错的词自动进「错词本」，隔 3 / 7 天回来复习，连对两次毕业</div>';
  }
  function renderCalcHome() {
    var total = 0, done = 0, rt = 0;
    CALCS.forEach(function (it) {
      var p = cProg(it.set);
      (it.items || []).forEach(function (_, i) { total++; var a = p.ans[i]; if (a) { done++; if (a.ok) rt++; } });
    });
    var rate = done ? Math.round(rt / done * 100) : 0;
    return '<div class="stats">' +
      '<div class="stat"><b>' + CALCS.length + '</b><span>已更新批数</span></div>' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>已练题数</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      '<div class="card small muted">资料分析常用的估算 / 直除 / 增长率换算 / <b>分数速算</b>都在这里：分子分母同乘除、同加减、化同法、差分法、比大小、特征分数互换；纯计算题练手感，应用题按材料算结果。每题的灰色小标签就是它的题型。</div>' +
      '<div class="row between" style="margin:10px 4px 10px"><span class="small muted">往期内容</span>' +
      '<span class="small muted">点卡片开始刷题</span></div>' +
      setListCards(CALCS, 'data-calc', '题') +
      '<div class="card small muted" style="text-align:center">速算训练一天一批：每批 20 题（纯计算 + 资料分析应用）</div>';
  }
  function renderIdiomDone() {
    var it = idiomCur(); if (!it) return goHome();
    var p = iProg(it.set), n = (it.items || []).length, st = setStat(p, n);
    var ws = (it.items || []).map(function (x, i) { return (p.ans[i] && !p.ans[i].ok) ? x.w : null; }).filter(Boolean);
    appEl.innerHTML = '<div class="card center"><div class="bigpct">' + (st.dn ? Math.round(st.rt / st.dn * 100) : 0) + '%</div>' +
      '<div class="muted">第 ' + it.set + ' 期 · 答对 ' + st.rt + ' / ' + st.dn + ' 个词语</div></div>' +
      '<div class="card"><div class="block-title">📌 没记住的词语</div>' +
      (ws.length ? '<div class="tips">' + ws.map(function (w) { return h(w); }).join('　·　') + '</div><div class="small muted" style="margin-top:8px">以上都自动进了「错词本」，隔 3 天会回来找你 🔁</div>' : '<div class="explain">全对，漂亮！</div>') + '</div>' +
      (iDue().length ? '<button class="btn grow" data-act="iw-start" style="margin-bottom:10px">🔁 顺手复习 ' + iDue().length + ' 个到期错词</button>' : '') +
      '<div class="row" style="gap:10px;margin-bottom:24px"><button class="btn lg ghost" data-act="i-retry">重背这期</button>' +
      (function () {
        var nxtI = null;
        for (var ik = 0; ik < IDIOMS.length; ik++) {
          var ii2 = IDIOMS[ik];
          if (ii2.set <= it.set) continue;
          var ip = iProg(ii2.set), idn = (ip.ans ? Object.keys(ip.ans).length : 0);
          if (idn < (ii2.items || []).length) { nxtI = ii2; break; }
        }
        return nxtI ? '<button class="btn lg grow" data-act="idiom-next" data-in="' + nxtI.set + '">继续下一期 →</button>' : '';
      })() +
      '<button class="btn lg ghost" data-act="tab-idiom">回列表</button></div>';
  }
  function renderCalcDone() {
    var it = calcCur(); if (!it) return goHome();
    var p = cProg(it.set), n = (it.items || []).length, st = setStat(p, n);
    var ws = (it.items || []).map(function (x, i) { return (p.ans[i] && !p.ans[i].ok) ? ('第 ' + (i + 1) + ' 题') : null; }).filter(Boolean);
    appEl.innerHTML = '<div class="card center"><div class="bigpct">' + (st.dn ? Math.round(st.rt / st.dn * 100) : 0) + '%</div>' +
      '<div class="muted">第 ' + it.set + ' 批 · 答对 ' + st.rt + ' / ' + st.dn + ' 题</div></div>' +
      '<div class="card"><div class="block-title">📌 做错的题</div>' +
      (ws.length ? '<div class="tips">' + ws.join('　') + '</div>' : '<div class="explain">全对，手感不错！</div>') + '</div>' +
      '<div class="row" style="gap:10px;margin-bottom:24px"><button class="btn lg ghost grow" data-act="c-retry">重做这一批</button>' +
      '<button class="btn lg grow" data-act="tab-calc">回列表</button></div>';
  }
  /* 🔍 四个选项对比卡：每个选项对应哪个词 + 例句，方便横向对比复习 */
  function iCmpCard(item, picked) {
    var cmpArr = item.cmp || [];
    var opts = item.options || [];
    var ansKey = (item.answer || ['A'])[0];
    var rows = opts.map(function (o, k) {
      var key = LETTERS[k], isAns = (key === ansKey), mine = (picked || []).indexOf(key) >= 0;
      var c = cmpArr[k] || {};
      var word = c.self ? item.w : (c.w || '（未标注）');
      var eg = c.self ? (item.eg || '') : (c.eg || '');
      var color = isAns ? 'var(--ok)' : 'var(--err)';
      return '<div style="margin:8px 0;padding:10px 12px;border-radius:10px;border:1px solid ' +
        (isAns ? 'rgba(34,197,94,.35)' : 'rgba(148,163,184,.35)') + ';background:' +
        (isAns ? 'rgba(34,197,94,.07)' : 'rgba(148,163,184,.07)') + '">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="k">' + key + '</span>' +
        '<b style="color:' + color + '">' + (isAns ? '✓ 正确' : '✗ 干扰') + '</b>' +
        '<b>' + h(word) + '</b>' +
        (c.self ? '<span class="small muted">（本题干词）</span>' : '') +
        (mine ? '<span class="tag warn2">你选的</span>' : '') + '</div>' +
        '<div class="small muted" style="margin-top:4px">释义：' + h(o) + '</div>' +
        (eg ? '<div class="small" style="margin-top:4px">例句：' + h(eg) + '</div>' : '') +
        (c.note ? '<div class="small muted" style="margin-top:4px">⚠️ ' + h(c.note) + '</div>' : '') +
        '</div>';
    }).join('');
    if (!rows) return '';
    var hasCmp = cmpArr.length > 0;
    return '<div class="card"><div class="block-title">🔍 选项对比（每个选项对应哪个词）</div>' + rows +
      '<div class="small muted" style="margin-top:8px">' +
      '✓ 是本词的意思；✗ 是别的词的意思（干扰项）。' +
      (hasCmp ? '把四个词放一起横向对比，比单记一个更牢。' : '') + '</div></div>';
  }
  function renderIdiom() {
    var rw = (S.iMode === 'rw');
    var items = idiomQueue(), i = S.idx, cur = iCurItem();
    if (!cur) {
      if (rw) { S.iMode = 'set'; S.iList = null; S.idx = 0; S.picked = []; S.judged = false; S.view = 'iwrong'; syncHash(); return render(); }
      return goHome();
    }
    var item = cur.item, setId = cur.ent.set, idx = cur.ent.idx, rev = !!cur.ent.rev;
    var p = iProg(setId), prev = p.ans[idx];
    if (prev && !rev && !S.judged && !S.picked.length) { S.picked = prev.pick.slice(); S.judged = true; }
    var pct = Math.round((i + (S.judged ? 1 : 0)) / items.length * 100);

    var opts = (item.options || []).map(function (o, k) {
      var key = LETTERS[k], cls = 'opt', picked = S.picked.indexOf(key) >= 0;
      var isAns = (item.answer || []).indexOf(key) >= 0;
      if (S.judged) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-iopt="' + key + '"' + (S.judged ? ' disabled' : '') + '>' +
        '<span class="k">' + key + '</span><span class="grow">' + h(o) + '</span></button>';
    }).join('');

    var fb = '';
    if (S.judged) {
      var ok = oneRight(item.answer, S.picked);
      var iwNow = iEntry(setId, idx), iwOld = S.iPrev;
      var grad = rev && ok && iwOld && ((iwOld.ok || 0) + 1 >= 2);
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 选对了' : '❌ 选错了') + (rev ? '（错词复习）' : '') + '</h4>' +
        '<div class="ans">你的选择：' + (S.picked.join('') || '未作答') + '　｜　正确释义：' + (item.answer || []).join('') + '　' + h(item.options[LETTERS.indexOf((item.answer || ['A'])[0])] || '') + '</div></div>' +
        (!ok ? '<div class="card small muted">🧯 已收进<b>错词本</b>：' + (iwNow ? '已错过 ' + (iwNow.n || 1) + ' 次' : '') + '，3 天后回来复习。</div>'
          : (rev ? '<div class="card small muted">' + (grad ? '🎓 连对两次，已从错词本<b>毕业</b>！' : '答对了，7 天后再来一次就能毕业。') + '</div>' : '')) +
        '<div class="card"><div class="block-title">📖 释义</div><div class="explain">' + h(item.mean || '') + '</div></div>' +
        (item.eg ? '<div class="card"><div class="block-title">✍️ 例句（加深理解）</div><div class="eg">' + h(item.eg) + '</div>' +
          (item.egFrom ? '<div class="small muted" style="margin-top:6px">—— ' + h(item.egFrom) + '</div>' : '') + '</div>' : '') +
        iCmpCard(item, S.picked) +
        (item.src ? '<div class="card"><div class="block-title">📜 出处 / 典故</div><div class="tips">' + h(item.src) + '</div></div>' : '') +
        (item.examSrc ? '<div class="card"><div class="block-title">📜 真题出处</div><div class="tips">' + h(item.examSrc) + '</div></div>' : '') +
        (item.tip ? '<div class="card"><div class="block-title">⚠️ 易错点</div><div class="tips">' + h(item.tip) + '</div></div>' : '') +
        (item.recap ? '<div class="card"><div class="block-title">🧠 一句话记住</div><div class="recap">' + h(item.recap) + '</div></div>' : '');
    }

    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="' + (rw ? 'iwrong' : 'home') + '">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (i + 1) + ' / ' + items.length + '</span></div>' +
      '<div class="card"><div class="qhead"><span class="qno">' + (rw ? '错词复习 · 第 ' + (i + 1) + ' 个' : (rev ? '🔁 错词热身 · 第 ' + (i + 1) + ' 个' : '第 ' + (i + 1) + ' 个词语')) + '</span>' +
      '<span class="tag ' + (rev ? '' : 'gray') + '">' + (rev ? '错词本' : h(item.kind || '成语')) + '</span>' +
      (item.kind === 'real' ? '<span class="tag">📜 真题</span>' : '') +
      (rev ? '<span class="small muted">来自第 ' + setId + ' 期</span>' : (cur.set.difficulty ? '<span class="small muted">' + h(cur.set.difficulty) + '</span>' : '')) + '</div>' +
      '<div style="font-size:26px;font-weight:700;letter-spacing:2px;margin:6px 0 2px">' + h(item.w) + '</div>' +
      '<div class="small muted" style="margin-bottom:12px">' + h(item.py || '') + '</div>' +
      '<div class="small muted" style="margin-bottom:8px">下面哪一项是它的正确意思？</div>' +
      '<div class="opts">' + opts + '</div></div>' + fb;
    renderFooter();
  }
  /* ================= 填空选词（词语速记 · 反向模式） =================
     玩法：给一句挖空的话 → 从四个易混词语里挑能填进去的 → 判定后给正确词的释义/例句，
     以及「另外三个词各自是什么意思、为什么填不进去」。数据：kaogong/data/idiomfill-NNN.json
     （期号跟 idiom 对齐，一个词的两种方向用同一份释义，答错照样进「错词本」） */
  var FILLS = (window.KG_IDIOMFILL || []).slice().sort(function (a, b) { return b.set - a.set; });
  var DIR_KEY = 'kg_idiom_dir';
  function iDir() { try { return localStorage.getItem(DIR_KEY) === 'fill' ? 'fill' : 'fwd'; } catch (e) { return 'fwd'; } }
  function iDirSet(d) { try { localStorage.setItem(DIR_KEY, d === 'fill' ? 'fill' : 'fwd'); } catch (e) {} }
  function modeBar() {
    var d = iDir();
    return '<div class="row" style="gap:8px;margin:2px 0 8px">' +
      '<button class="btn grow' + (d === 'fwd' ? '' : ' ghost') + '" data-act="i-dir-fwd">📖 看词选义</button>' +
      '<button class="btn grow' + (d === 'fill' ? '' : ' ghost') + '" data-act="i-dir-fill">✍️ 填空选词</button></div>' +
      '<div class="small muted" style="text-align:center;margin:0 0 12px">' +
      (d === 'fwd' ? '给一个词语 → 从四个释义里挑正确的那个' : '给一句挖空的话 → 从四个易混词语里挑能填进去的') + '</div>';
  }
  function ifProg(id) { if (!ifstore.p[id]) ifstore.p[id] = { ans: {}, updated: Date.now() }; return ifstore.p[id]; }
  function fillCur() { return setOf(FILLS, S.fId); }
  function fillListCards() {
    if (!FILLS.length) return '<div class="card center muted">还没有填空练习，等下次推送后刷新本页～</div>';
    /* 没做完的浮上来、做完的沉下去（组内新的在前） */
    var rows = sinkRows(FILLS, function (it) {
      var n = (it.items || []).length, st = setStat(ifProg(it.set), n);
      return n > 0 && st.dn >= n;
    }, function (it) { return it.set; });
    var fDoneN = rows.filter(function (r) { return r.done; }).length, fSeen = false;
    return rows.map(function (r) {
      var it = r.x, pre = '';
      if (r.done && !fSeen) { fSeen = true; pre = doneHead(fDoneN, ' 期'); }
      var p = ifProg(it.set), n = (it.items || []).length, st = setStat(p, n);
      var badge = st.dn >= n ? '<span class="tag ok">已完成 ' + st.rt + '/' + n + '</span>'
        : (st.dn ? '<span class="tag">继续 ' + st.dn + '/' + n + '</span>' : '<span class="tag gray">未开始</span>');
      return pre + '<button class="issue" data-fset="' + it.set + '">' +
        '<span class="idx">第<br>' + it.set + '期</span>' +
        '<span class="meta"><h3>' + fmtDate(it.date) + ' · 填空选词</h3>' +
        '<p>' + h(it.title || '') + '</p>' +
        '<span class="bar"><i style="width:' + st.pct + '%"></i></span></span>' +
        '<span class="side">' + badge + '<div class="small muted" style="margin-top:6px">' + n + ' 题</div></span></button>';
    }).join('');
  }
  function renderFillHome() {
    var total = 0, done = 0, rt = 0;
    FILLS.forEach(function (it) {
      var p = ifProg(it.set);
      (it.items || []).forEach(function (_, i) { total++; var a = p.ans[i]; if (a) { done++; if (a.ok) rt++; } });
    });
    var rate = done ? Math.round(rt / done * 100) : 0;
    var iAllN = iAll().length, iDueN = iDue().length;
    return '<div class="stats">' +
      '<div class="stat"><b>' + FILLS.length + '</b><span>已更新期数</span></div>' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>已练题目</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      (iDueN ? '<button class="btn grow" data-act="iw-start" style="margin-bottom:8px">🔁 错词复习（' + iDueN + ' 个到期）</button>' : '') +
      '<button class="statentry" data-act="iwrong">🧯 错词本（在册 ' + iAllN + ' · 已毕业 ' + (iwrong.grad || 0) + '）</button>' +
      '<div class="row between" style="margin:10px 4px 10px"><span class="small muted">往期内容</span>' +
      '<span class="small muted">点卡片开始填空</span></div>' +
      fillListCards() +
      '<div class="card small muted" style="text-align:center">填空选词＝看词选义的反向练法：给一句挖空的话，从四个易混词语里挑能填进去的。<br>答错的词自动进「错词本」，隔 3 / 7 天回来复习。</div>';
  }
  function renderFill() {
    var it = fillCur();
    if (!it) { S.view = 'home'; S.subject = 'idiom'; dropFooter(); syncHash(); return render(); }
    var items = it.items || [], i = S.idx, item = items[i];
    if (!item) { S.view = 'filldone'; syncHash(); return render(); }
    var p = ifProg(it.set), prev = p.ans[i];
    if (prev && !S.judged && !S.picked.length) { S.picked = prev.pick.slice(); S.judged = true; }
    var pct = Math.round((i + (S.judged ? 1 : 0)) / items.length * 100);

    var opts = (item.options || []).map(function (o, k) {
      var key = LETTERS[k], cls = 'opt', picked = S.picked.indexOf(key) >= 0;
      var isAns = (item.answer || []).indexOf(key) >= 0;
      if (S.judged) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-fopt="' + key + '"' + (S.judged ? ' disabled' : '') + '>' +
        '<span class="k">' + key + '</span><span class="grow" style="font-size:19px;font-weight:600;letter-spacing:1px">' + h(o) + '</span></button>';
    }).join('');

    var blank = '<span style="display:inline-block;min-width:72px;border-bottom:2px solid currentColor;text-align:center;margin:0 6px;font-weight:700">' +
      (S.judged ? h(item.w) : '&nbsp;') + '</span>';
    var sent = h(item.sent || '').replace('____', blank);

    var fb = '';
    if (S.judged) {
      var ok = oneRight(item.answer, S.picked);
      var ansKey = (item.answer || ['A'])[0];
      var iwNow = iEntry(it.set, i);
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 填对了' : '❌ 填错了') + '</h4>' +
        '<div class="ans">你的选择：' + (S.picked.join('') || '未作答') + '　｜　正确答案：' + ansKey + '　' + h(item.w) + '　' + h(item.mean || '') + '</div></div>' +
        (!ok ? '<div class="card small muted">🧯 已收进<b>错词本</b>：' + (iwNow ? '已错过 ' + (iwNow.n || 1) + ' 次' : '') + '，3 天后回来复习。</div>' : '') +
        '<div class="card"><div class="block-title">📖 释义</div><div class="explain">' + h(item.mean || '') + '</div></div>' +
        (item.eg ? '<div class="card"><div class="block-title">✍️ 例句</div><div class="eg">' + h(item.eg) + '</div></div>' : '') +
        fillCmpCard(item, S.picked) +
        (item.tip ? '<div class="card"><div class="block-title">⚠️ 易错点</div><div class="tips">' + h(item.tip) + '</div></div>' : '') +
        (item.examSrc ? '<div class="card"><div class="block-title">📜 真题出处</div><div class="tips">' + h(item.examSrc) + '</div></div>' : '');
    }

    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="tab-idiom">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (i + 1) + ' / ' + items.length + '</span></div>' +
      '<div class="card"><div class="qhead"><span class="qno">第 ' + (i + 1) + ' 题</span>' +
      '<span class="tag">填空选词</span>' +
      (item.kind === 'real' ? '<span class="tag">📜 真题</span>' : '') +
      (it.difficulty ? '<span class="small muted">' + h(it.difficulty) + '</span>' : '') + '</div>' +
      '<div class="explain" style="font-size:17px;line-height:2">' + sent + '</div>' +
      '<div class="small muted" style="margin:12px 0 8px">下面哪个词语填进去最恰当？</div>' +
      '<div class="opts">' + opts + '</div></div>' + fb;
    renderFooter();
  }
  /* 🔍 填空模式的选项对比：每个选项是哪个词 + 它的意思 + 为什么填不进去 */
  function fillCmpCard(item, picked) {
    var cmpArr = item.cmp || [], opts = item.options || [], ansKey = (item.answer || ['A'])[0];
    var rows = opts.map(function (o, k) {
      var key = LETTERS[k], isAns = (key === ansKey), mine = (picked || []).indexOf(key) >= 0;
      var c = cmpArr[k] || {};
      var meanv = c.self ? (item.mean || '') : (c.mean || '');
      var egv = c.self ? (item.eg || '') : (c.eg || '');
      return '<div style="margin:8px 0;padding:10px 12px;border-radius:10px;border:1px solid ' +
        (isAns ? 'rgba(34,197,94,.35)' : 'rgba(148,163,184,.35)') + ';background:' +
        (isAns ? 'rgba(34,197,94,.07)' : 'rgba(148,163,184,.07)') + '">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="k">' + key + '</span>' +
        '<b style="color:' + (isAns ? 'var(--ok)' : 'var(--err)') + '">' + (isAns ? '✓ 正确' : '✗ 干扰') + '</b>' +
        '<b>' + h(o) + '</b>' + (mine ? '<span class="tag warn2">你选的</span>' : '') + '</div>' +
        (meanv ? '<div class="small muted" style="margin-top:4px">意思：' + h(meanv) + '</div>' : '') +
        (egv ? '<div class="small" style="margin-top:4px">例句：' + h(egv) + '</div>' : '') +
        (c.why ? '<div class="small muted" style="margin-top:4px">为什么不行：' + h(c.why) + '</div>' : '') +
        '</div>';
    }).join('');
    if (!rows) return '';
    return '<div class="card"><div class="block-title">🔍 选项对比（每个词什么意思、为什么不行）</div>' + rows +
      '<div class="small muted" style="margin-top:8px">把四个易混词放一起比，比单记一个更牢：正确项看它“为什么对”，干扰项看它“为什么错”。</div></div>';
  }
  function renderFillDone() {
    var it = fillCur(); if (!it) return goHome();
    var p = ifProg(it.set), n = (it.items || []).length, st = setStat(p, n);
    var ws = (it.items || []).map(function (x, i) { return (p.ans[i] && !p.ans[i].ok) ? x.w : null; }).filter(Boolean);
    appEl.innerHTML = '<div class="card center"><div class="bigpct">' + (st.dn ? Math.round(st.rt / st.dn * 100) : 0) + '%</div>' +
      '<div class="muted">第 ' + it.set + ' 期 · 填空选词 答对 ' + st.rt + ' / ' + st.dn + ' 题</div></div>' +
      '<div class="card"><div class="block-title">📌 没填对的词语</div>' +
      (ws.length ? '<div class="tips">' + ws.map(function (w) { return h(w); }).join('　·　') + '</div><div class="small muted" style="margin-top:8px">以上都自动进了「错词本」，隔 3 天会回来找你 🔁</div>' : '<div class="explain">全对，漂亮！</div>') + '</div>' +
      (iDue().length ? '<button class="btn grow" data-act="iw-start" style="margin-bottom:10px">🔁 顺手复习 ' + iDue().length + ' 个到期错词</button>' : '') +
      '<div class="row" style="gap:10px;margin-bottom:24px"><button class="btn lg ghost" data-act="f-retry">重做这期</button>' +
      (function () {
        var nxtF = null;
        for (var fk = 0; fk < FILLS.length; fk++) {
          var fi2 = FILLS[fk];
          if (fi2.set <= it.set) continue;
          var fp = ifProg(fi2.set), fdn = (fp.ans ? Object.keys(fp.ans).length : 0);
          if (fdn < (fi2.items || []).length) { nxtF = fi2; break; }
        }
        return nxtF ? '<button class="btn lg grow" data-act="fill-next" data-fn="' + nxtF.set + '">继续下一期 →</button>' : '';
      })() +
      '<button class="btn lg ghost" data-act="tab-idiom">回列表</button></div>';
  }
  function fillItemOf(key) {
    var it = fillCur(), item = (it && it.items) ? it.items[S.idx] : null;
    return item;
  }
  function ifPick(key) {
    if (S.judged) return;
    var it = fillCur(), item = fillItemOf(key);
    if (!item) return;
    S.picked = [key];
    var ok = oneRight(item.answer, S.picked);
    var p = ifProg(it.set);
    p.ans[S.idx] = { pick: S.picked.slice(), ok: ok, ts: Date.now() };
    p.updated = Date.now();
    saveIFStore();
    iMark(it.set, S.idx, ok);   /* 答错 → 立刻进错词本（跟正向模式共用同一本） */
    S.judged = true;
    if (!ok) toast('❌ 已收进错词本');
    render();
  }
  function setFillStep(d) {
    var it = fillCur(); if (!it) return;
    var n = (it.items || []).length;
    if (d > 0 && S.idx >= n - 1) { S.view = 'filldone'; syncHash(); return render(); }
    S.idx = Math.max(0, Math.min(n - 1, S.idx + d));
    S.picked = []; S.judged = false; render();
  }
  function goFill(id, idx) {
    S.subject = 'idiom'; iDirSet('fill');
    S.view = 'idiom'; S.fId = id; S.idx = idx || 0; S.picked = []; S.judged = false;
    S.iMode = 'set'; S.iMix = null; S.iList = null;
    syncHash(); render();
  }

  function renderCalc() {
    var it = calcCur(); if (!it) return goHome();
    var items = it.items || [], i = S.idx, item = items[i];
    if (!item) { S.view = 'calcdone'; syncHash(); return render(); }
    var p = cProg(it.set), prev = p.ans[i];
    if (prev && !S.judged && !S.picked.length) { S.picked = prev.pick.slice(); S.judged = true; }
    var pct = Math.round((i + (S.judged ? 1 : 0)) / items.length * 100);

    var opts = (item.options || []).map(function (o, k) {
      var key = LETTERS[k], cls = 'opt', picked = S.picked.indexOf(key) >= 0;
      var isAns = (item.answer || []).indexOf(key) >= 0;
      if (S.judged) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-copt="' + key + '"' + (S.judged ? ' disabled' : '') + '>' +
        '<span class="k">' + key + '</span><span class="grow">' + h(o) + '</span></button>';
    }).join('');

    var fb = '';
    if (S.judged) {
      var ok = oneRight(item.answer, S.picked);
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 算对了' : '❌ 算错了') + '</h4>' +
        '<div class="ans">你的答案：' + (S.picked.join('') || '未作答') + '　｜　正确答案：' + (item.answer || []).join('') + '</div></div>' +
        (item.method ? '<div class="card"><div class="block-title">🧮 计算方法</div><div class="explain" style="white-space:pre-wrap">' + h(item.method) + '</div></div>' : '') +
        '<div class="card"><div class="block-title">📖 解析</div><div class="explain">' + h(item.explain || '') + '</div></div>' +
        (item.tip ? '<div class="card"><div class="block-title">⚠️ 易错点</div><div class="tips">' + h(item.tip) + '</div></div>' : '') +
        (item.hard ? '<div class="card"><div class="block-title">🧱 难点提醒</div><div class="tips">' + h(item.hard) + '</div></div>' : '');
    }

    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="home">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (i + 1) + ' / ' + items.length + '</span></div>' +
      '<div class="card"><div class="qhead"><span class="qno">第 ' + (i + 1) + ' 题</span>' +
      '<span class="tag ' + (item.type === 'applied' ? '' : 'gray') + '">' + (item.type === 'applied' ? '资料分析' : '速算') + '</span>' +
      (item.topic ? '<span class="tag gray">' + h(item.topic) + '</span>' : '') +
      (item.level ? '<span class="small muted">' + h(item.level) + '</span>' : '') + '</div>' +
      (item.data ? '<div class="card" style="background:#f7f8fc;border:1px dashed var(--line);margin-bottom:10px"><div class="block-title">📊 材料</div><div class="explain" style="white-space:pre-wrap">' + h(item.data) + '</div></div>' : '') +
      '<p class="stem">' + h(item.stem || '') + '</p>' +
      '<div class="opts">' + opts + '</div></div>' + fb;
    renderFooter();
  }
  function iPick(key) {
    if (S.judged) return;
    S.picked = [key];
    var cur = iCurItem(); if (!cur) return;
    var item = cur.item, ent = cur.ent;
    var ok = oneRight(item.answer, S.picked);
    S.iPrev = ent.rev ? iEntry(ent.set, ent.idx) : null;   /* 记录作答前状态，用于判断是否毕业 */
    if (!ent.rev) {   /* 错词复习不改动原期进度，只更新错词本 */
      var p = iProg(ent.set);
      p.ans[ent.idx] = { pick: S.picked.slice(), ok: ok, ts: Date.now() };
      p.updated = Date.now();
      saveIStore();
    }
    iMark(ent.set, ent.idx, ok);
    S.judged = true;
    if (!ok) toast('❌ 已收进错词本');
    else if (ent.rev) toast('✅ 复习通过');
    render();
  }
  function cPick(key) {
    if (S.judged) return;
    S.picked = [key];
    var it = calcCur(), item = (it.items || [])[S.idx];
    if (!item) return;
    var ok = oneRight(item.answer, S.picked);
    var p = cProg(it.set);
    p.ans[S.idx] = { pick: S.picked.slice(), ok: ok, ts: Date.now() };
    p.updated = Date.now();
    saveCStore();
    S.judged = true;
    render();
  }
  function setStep(kind, d) {
    if (kind === 'i') {
      var q = idiomQueue(), n = q.length;
      if (d > 0 && S.idx >= n - 1) {
        if (S.iMode === 'rw') { S.iMode = 'set'; S.iList = null; S.idx = 0; S.picked = []; S.judged = false; toast('这一轮错词清完了'); S.view = 'iwrong'; syncHash(); return render(); }
        S.view = 'idiomdone'; syncHash(); return render();
      }
      S.idx = Math.max(0, Math.min(n - 1, S.idx + d));
      S.picked = []; S.judged = false; render(); return;
    }
    if (kind === 'x') {
      var xit = xcCur(); if (!xit) return;
      var xn = (xit.items || []).length;
      if (d > 0 && S.idx >= xn - 1) { S.view = 'xcdone'; syncHash(); return render(); }
      S.idx = Math.max(0, Math.min(xn - 1, S.idx + d));
      S.picked = []; S.judged = false; render(); return;
    }
    if (kind === 'lj') {
      var lit2 = ljCur(); if (!lit2) return;
      var ln = (lit2.items || []).length;
      if (d > 0 && S.idx >= ln - 1) { S.view = 'ljdone'; syncHash(); return render(); }
      S.idx = Math.max(0, Math.min(ln - 1, S.idx + d));
      S.picked = []; S.judged = false; render(); return;
    }
    var it = calcCur();
    if (!it) return;
    var cn = (it.items || []).length;
    if (d > 0 && S.idx >= cn - 1) { S.view = 'calcdone'; syncHash(); return render(); }
    S.idx = Math.max(0, Math.min(cn - 1, S.idx + d));
    S.picked = []; S.judged = false; render();
  }
  /* 重做一期：已作答的记录不直接删，而是转成「墓碑」del[题号]=清空时刻。
     直接删的话，云端/备份按条目合并（mergeQuizObj）时会把旧答案又合回来，
     表现就是"点了重做只重置一题、其余还是旧的"。 */
  function resetProg(p) {
    if (!p) return;
    var now = Date.now();
    p.del = p.del || {};
    Object.keys(p.ans || {}).forEach(function (i) { p.del[i] = now; });
    p.ans = {}; p.updated = now;
  }
  function setRetry(kind) {
    if (kind === 'i') {
      var it = idiomCur(); resetProg(iProg(it.set)); saveIStore();
      S.subject = 'idiom'; S.iMode = 'set'; S.iList = null; S.iMix = null;
      S.view = 'idiom'; S.idx = 0; S.picked = []; S.judged = false; syncHash(); render();
    } else if (kind === 'f') {
      var f = fillCur(); if (!f) return;
      resetProg(ifProg(f.set)); saveIFStore();
      iDirSet('fill');
      S.subject = 'idiom'; S.iMode = 'set'; S.iList = null; S.iMix = null;
      S.view = 'idiom'; S.idx = 0; S.picked = []; S.judged = false; syncHash(); render();
    } else if (kind === 'x') {
      var x = xcCur(); if (!x) return;
      resetProg(xProg(x.set)); saveXStore();
      S.subject = 'xc'; S.view = 'xc'; S.idx = 0; S.picked = []; S.judged = false; syncHash(); render();
    } else if (kind === 'lj') {
      var l = ljCur(); if (!l) return;
      resetProg(ljProg(l.set)); saveLjStore();
      S.subject = 'lj'; S.view = 'lj'; S.idx = 0; S.picked = []; S.judged = false; syncHash(); render();
    } else {
      var c = calcCur(); resetProg(cProg(c.set)); saveCStore();
      S.subject = 'calc'; S.view = 'calc'; S.idx = 0; S.picked = []; S.judged = false; syncHash(); render();
    }
    toast('已重置，重新开始');
  }
  function goCalc(id, idx) {
    if (!CALC_ON) return;
    S.subject = 'calc'; S.view = 'calc'; S.calcId = id; S.idx = idx || 0; S.picked = []; S.judged = false;
    syncHash(); render();
  }
  function goIdiom(id, idx) {
    S.subject = 'idiom'; S.view = 'idiom'; S.idioId = id; S.idx = idx || 0; S.picked = []; S.judged = false;
    S.iMode = 'set'; S.iList = null;
    S.iMix = (idx ? [] : iMixPick(id, 3));   /* 从头开始背时，把到期错词混 3 个到最前面热身 */
    if (S.iMix.length) toast('先复习 ' + S.iMix.length + ' 个到期错词 🔁');
    syncHash(); render();
  }
  function goXc(id, idx) {
    S.subject = 'xc'; S.view = 'xc'; S.xcId = id; S.idx = idx || 0; S.picked = []; S.judged = false;
    syncHash(); render();
  }

  /* ================= 行测加练（科学推理 / 数量关系 / 判断推理） ================= */
  var XC_MOD = { sci: '科学推理', math: '数量关系', logic: '判断推理', fig: '图形推理' };
  function xcModName(t) { return XC_MOD[t] || '综合'; }
  function xcCur() { return setOf(XCS, S.xcId); }
  function xProg(id) { if (!xstore.p[id]) xstore.p[id] = { ans: {}, updated: Date.now() }; return xstore.p[id]; }
  function xPick(key) {
    if (S.judged) return;
    S.picked = [key];
    var it = xcCur(), item = (it && it.items) ? it.items[S.idx] : null;
    if (!item) return;
    var ok = oneRight(item.answer, S.picked);
    var p = xProg(it.set);
    p.ans[S.idx] = { pick: S.picked.slice(), ok: ok, ts: Date.now() };
    p.updated = Date.now();
    saveXStore();
    S.judged = true;
    render();
  }
  function renderXcHome() {
    var total = 0, done = 0, rt = 0;
    XCS.forEach(function (it) {
      var p = xProg(it.set);
      (it.items || []).forEach(function (_, i) { total++; var a = p.ans[i]; if (a) { done++; if (a.ok) rt++; } });
    });
    var rate = done ? Math.round(rt / done * 100) : 0;
    return '<div class="stats">' +
      '<div class="stat"><b>' + XCS.length + '</b><span>已更新批数</span></div>' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>已练题数</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      '<div class="card small muted">🎯 <b>行测加练</b>：科学推理（广东口味，物理 / 化学 / 生物）+ 数量关系 + 判断推理（定义判断 / 类比推理 / 逻辑判断）+ 图形推理（历年真题，配图）。每题判定后给解析 + 解题方法 + 易错点。</div>' +
      '<div class="row between" style="margin:10px 4px 10px"><span class="small muted">往期内容</span>' +
      '<span class="small muted">点卡片开始刷题</span></div>' +
      setListCards(XCS, 'data-xc', '题') +
      '<div class="card small muted" style="text-align:center">行测加练一天两批（早 / 晚各一批）：科学推理 4 + 数量关系 3 + 判断推理 3 + 图形推理真题 2</div>';
  }
  function renderXcDone() {
    var it = xcCur(); if (!it) return goHome();
    var p = xProg(it.set), n = (it.items || []).length, st = setStat(p, n);
    var bad = (it.items || []).map(function (x, i) {
      var a = p.ans[i];
      return (a && !a.ok) ? ('第 ' + (i + 1) + ' 题 · ' + xcModName(x.type)) : null;
    }).filter(Boolean);
    appEl.innerHTML = '<div class="card center"><div class="bigpct">' + (st.dn ? Math.round(st.rt / st.dn * 100) : 0) + '%</div>' +
      '<div class="muted">第 ' + it.set + ' 批 · 行测加练 答对 ' + st.rt + ' / ' + st.dn + ' 题</div></div>' +
      '<div class="card"><div class="block-title">📌 做错的题</div>' +
      (bad.length ? '<div class="tips">' + bad.map(function (s) { return h(s); }).join('　｜　') + '</div>' : '<div class="explain">全对，漂亮！</div>') + '</div>' +
      '<div class="row" style="gap:10px;margin-bottom:24px"><button class="btn lg ghost" data-act="x-retry">重做这批</button>' +
      (function () {
        var nxtX = null;
        for (var xk = 0; xk < XCS.length; xk++) {
          var xi2 = XCS[xk];
          if (xi2.set <= it.set) continue;
          var xp = xProg(xi2.set), xdn = (xp.ans ? Object.keys(xp.ans).length : 0);
          if (xdn < (xi2.items || []).length) { nxtX = xi2; break; }
        }
        return nxtX ? '<button class="btn lg grow" data-act="xc-next" data-xn="' + nxtX.set + '">继续下一期 →</button>' : '';
      })() +
      '<button class="btn lg ghost" data-act="tab-xc">回列表</button></div>';
    dropFooter();
  }
  function renderXc() {
    var it = xcCur(); if (!it) return goHome();
    var items = it.items || [], i = S.idx, item = items[i];
    if (!item) { S.view = 'xcdone'; syncHash(); return render(); }
    var p = xProg(it.set), prev = p.ans[i];
    if (prev && !S.judged && !S.picked.length) { S.picked = prev.pick.slice(); S.judged = true; }
    var pct = Math.round((i + (S.judged ? 1 : 0)) / items.length * 100);
    var opts = (item.options || []).map(function (o, k) {
      var key = LETTERS[k], cls = 'opt', picked = S.picked.indexOf(key) >= 0;
      var isAns = (item.answer || []).indexOf(key) >= 0;
      if (S.judged) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-xopt="' + key + '"' + (S.judged ? ' disabled' : '') + '>' +
        '<span class="k">' + key + '</span><span class="grow">' + h(o) + '</span></button>';
    }).join('');
    var fb = '';
    if (S.judged) {
      var ok = oneRight(item.answer, S.picked);
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 答对了' : '❌ 答错了') + '</h4>' +
        '<div class="ans">你的答案：' + (S.picked.join('') || '未作答') + '　｜　正确答案：' + (item.answer || []).join('') + '</div></div>' +
        (item.method ? '<div class="card"><div class="block-title">🧮 解题方法</div><div class="explain" style="white-space:pre-wrap">' + h(item.method) + '</div></div>' : '') +
        '<div class="card"><div class="block-title">📖 解析</div><div class="explain">' + h(item.explain || '') + '</div></div>' +
        (item.tip ? '<div class="card"><div class="block-title">⚠️ 易错点</div><div class="tips">' + h(item.tip) + '</div></div>' : '') +
        (item.hard ? '<div class="card"><div class="block-title">🧱 难点提醒</div><div class="tips">' + h(item.hard) + '</div></div>' : '');
    }
    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="home">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (i + 1) + ' / ' + items.length + '</span></div>' +
      '<div class="card"><div class="qhead"><span class="qno">第 ' + (i + 1) + ' 题</span>' +
      '<span class="tag">' + xcModName(item.type) + '</span>' +
      (item.kind === 'real' ? '<span class="tag">📜 真题</span>' : '') +
      (item.level ? '<span class="small muted">' + h(item.level) + '</span>' : '') + '</div>' +
      (item.data ? '<div class="card" style="background:#f7f8fc;border:1px dashed var(--line);margin-bottom:10px"><div class="block-title">📊 材料</div><div class="explain" style="white-space:pre-wrap">' + h(item.data) + '</div></div>' : '') +
      ((item.imgs && item.imgs.length) ? item.imgs : (item.img ? [item.img] : [])).map(function (u) { return '<div class="qimgwrap"><img class="qimg" src="' + h(u) + '" alt="\u56fe\u5f62\u63a8\u7406\u771f\u9898" loading="lazy"></div>'; }).join('') +
      '<p class="stem">' + h(item.stem || '') + '</p>' +
      (item.src ? '<div class="small muted" style="margin-top:6px">📜 真题出处：' + h(item.src) + '</div>' : '') +
      '<div class="opts">' + opts + '</div></div>' + fb;
    renderFooter();
  }

  /* ================= 逻辑判断（国省考真题精练） ================= */
  function ljCur() { return setOf(LJS, S.ljId) || setOf(LJDRILL, S.ljId); }
  function isLjDrill(id) { return !!setOf(LJDRILL, id); }
  function goLjDrill(cat) {
    var s = null;
    for (var i = 0; i < LJDRILL.length; i++) if (LJDRILL[i].cat === cat) { s = LJDRILL[i]; break; }
    if (!s) return toast('这个考点还没有题');
    var p = ljProg(s.set), n = (s.items || []).length, idx = 0;
    for (var j = 0; j < n; j++) if (!p.ans[j]) { idx = j; break; }
    S.subject = 'lj'; S.view = 'lj'; S.ljId = s.set; S.idx = idx; S.picked = []; S.judged = false;
    syncHash(); render();
  }
  function ljProg(id) { if (!ljstore.p[id]) ljstore.p[id] = { ans: {}, updated: Date.now() }; return ljstore.p[id]; }
  function saveLjStore() { try { localStorage.setItem(lsKey('kg_lj_v1'), JSON.stringify(ljstore)); } catch (e) {} }
  function renderLjDrillHome() {
    if (!LJDRILL.length) { appEl.innerHTML = '<div class="card">专项挑战还没生成题库。</div>'; dropFooter(); return; }
    var total = 0, done = 0, rt = 0, cards = '';
    LJDRILL.forEach(function (s) {
      var p = ljProg(s.set), n = (s.items || []).length, dn = 0, r = 0;
      for (var i = 0; i < n; i++) { var a = p.ans[i]; if (a) { dn++; if (a.ok) r++; } }
      total += n; done += dn; rt += r;
      var pc = dn ? Math.round(r / dn * 100) : 0;
      cards += '<button class="card taprow" data-ljdrill="' + h(s.cat) + '" style="width:100%;text-align:left;display:block">' +
        '<div class="row between" style="align-items:center">' +
        '<span><b>' + h(s.cat) + '</b></span>' +
        '<span class="small muted">' + dn + '/' + n + ' 题' + (dn ? '　正确率 ' + pc + '%' : '') + '</span></div>' +
        '<span class="progress-line" style="margin-top:8px;display:block"><i style="width:' + (n ? Math.round(dn / n * 100) : 0) + '%"></i></span>' +
        '</button>';
    });
    var rate = done ? Math.round(rt / done * 100) : 0;
    appEl.innerHTML = '<div class="stats">' +
      '<div class="stat"><b>' + LJDRILL.length + '</b><span>考点数</span></div>' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>已刷题数</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      '<div class="card small muted">🎯 <b>专项挑战</b>：按考点逐个击破，每个考点 15 道历年国省考真题。哪个考点正确率低就点进去专攻。</div>' +
      '<div class="row between" style="margin:10px 4px"><span class="small muted">选一个考点开刷</span>' +
      '<span class="small muted">点卡片进入</span></div>' + cards +
      '<div class="row" style="margin:6px 0 24px"><button class="btn lg ghost grow" data-act="tab-lj">‹ 回逻辑判断</button></div>';
    dropFooter();
  }
  function ljPick(key) {
    if (S.judged) return;
    S.picked = [key];
    var it = ljCur(), item = (it && it.items) ? it.items[S.idx] : null;
    if (!item) return;
    var p = ljProg(it.set);
    p.ans[S.idx] = { pick: S.picked.slice(), ok: oneRight(item.answer, S.picked), ts: Date.now() };
    p.updated = Date.now();
    saveLjStore();
    S.judged = true;
    render();
  }
  function goLj(id, idx) {
    S.subject = 'lj'; S.view = 'lj'; S.ljId = id; S.idx = idx || 0; S.picked = []; S.judged = false;
    syncHash(); render();
  }
  function renderLjHome() {
    var total = 0, done = 0, rt = 0;
    LJS.forEach(function (it) {
      var p = ljProg(it.set);
      (it.items || []).forEach(function (_, i) { total++; var a = p.ans[i]; if (a) { done++; if (a.ok) rt++; } });
    });
    var rate = done ? Math.round(rt / done * 100) : 0;
    return '<div class="stats">' +
      '<div class="stat"><b>' + LJS.length + '</b><span>已更新期数</span></div>' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>已练题数</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>正确率</span></div></div>' +
      '<div class="card small muted">🧩 <b>逻辑判断</b>：题目全部取自历年<b>国考 / 各省省考真题</b>（翻译推理 / 真假推理 / 分析推理 / 加强削弱 / 前提假设 / 原因解释 / 结论推出）。每题判定后给：<b>答案解析</b> + <b>这道题背后考什么</b> + 解题方法 + 易错点，并标注真题出处。</div>' +
      (LJDRILL.length ? '<button class="card" data-act="lj-drill" style="width:100%;text-align:left;display:block"><b>🎯 专项挑战 · 按考点逐个击破</b><div class="small muted" style="margin-top:6px">' + LJDRILL.length + ' 个考点，共 ' + LJDRILL.reduce(function (n, s) { return n + (s.items || []).length; }, 0) + ' 道国省考真题，挑软肋专攻</div></button>' : '') +
      '<div class="row between" style="margin:10px 4px 10px"><span class="small muted">往期内容</span>' +
      '<span class="small muted">点卡片开始刷题</span></div>' +
      setListCards(LJS, 'data-lj', '题') +
      '<div class="card small muted" style="text-align:center">逻辑判断一天一期（每期 9 题 · 9 个考点各 1 题）</div>';
  }
  function renderLjDone() {
    var it = ljCur(); if (!it) return goHome();
    var p = ljProg(it.set), n = (it.items || []).length, st = setStat(p, n);
    var bad = (it.items || []).map(function (x, i) {
      var a = p.ans[i];
      return (a && !a.ok) ? ('第 ' + (i + 1) + ' 题 · ' + (x.type || '逻辑判断')) : null;
    }).filter(Boolean);
    appEl.innerHTML = '<div class="card center"><div class="bigpct">' + (st.dn ? Math.round(st.rt / st.dn * 100) : 0) + '%</div>' +
      '<div class="muted">' + (isLjDrill(it.set) ? ('🎯 专项挑战 · ' + h(it.cat || '')) : ('第 ' + it.set + ' 期 · 逻辑判断')) + ' 答对 ' + st.rt + ' / ' + st.dn + ' 题</div></div>' +
      '<div class="card"><div class="block-title">📌 做错的题</div>' +
      (bad.length ? '<div class="tips">' + bad.map(function (s) { return h(s); }).join('　｜　') + '</div>' : '<div class="explain">全对，漂亮！</div>') + '</div>' +
      '<div class="row" style="gap:10px;margin-bottom:24px"><button class="btn lg ghost" data-act="lj-retry">重做这期</button>' +
      (function () {
        if (isLjDrill(it.set)) return '';
        var nxtJ = null;
        for (var jk = 0; jk < LJS.length; jk++) {
          var ji2 = LJS[jk];
          if (ji2.set <= it.set) continue;
          var jp = ljProg(ji2.set), jdn = (jp.ans ? Object.keys(jp.ans).length : 0);
          if (jdn < (ji2.items || []).length) { nxtJ = ji2; break; }
        }
        return nxtJ ? '<button class="btn lg grow" data-act="lj-next" data-ln="' + nxtJ.set + '">继续下一期 →</button>' : '';
      })() +
      '<button class="btn lg ghost" data-act="' + (isLjDrill(it.set) ? 'lj-drill' : 'tab-lj') + '">' + (isLjDrill(it.set) ? '回专项挑战' : '回列表') + '</button></div>';
    dropFooter();
  }
  function renderLj() {
    var it = ljCur(); if (!it) return goHome();
    var items = it.items || [], i = S.idx, item = items[i];
    if (!item) { S.view = 'ljdone'; syncHash(); return render(); }
    var p = ljProg(it.set), prev = p.ans[i];
    if (prev && !S.judged && !S.picked.length) { S.picked = prev.pick.slice(); S.judged = true; }
    var pct = Math.round((i + (S.judged ? 1 : 0)) / items.length * 100);
    var opts = (item.options || []).map(function (o, k) {
      var key = LETTERS[k], cls = 'opt', picked = S.picked.indexOf(key) >= 0;
      var isAns = (item.answer || []).indexOf(key) >= 0;
      if (S.judged) { if (isAns) cls += ' ok'; else if (picked) cls += ' err'; }
      else if (picked) cls += ' sel';
      return '<button class="' + cls + '" data-ljopt="' + key + '"' + (S.judged ? ' disabled' : '') + '>' +
        '<span class="k">' + key + '</span><span class="grow">' + h(o) + '</span></button>';
    }).join('');
    var fb = '';
    if (S.judged) {
      var ok = oneRight(item.answer, S.picked);
      fb = '<div class="fb ' + (ok ? 'good' : 'bad') + '">' +
        '<h4>' + (ok ? '✅ 答对了' : '❌ 答错了') + '</h4>' +
        '<div class="ans">你的答案：' + (S.picked.join('') || '未作答') + '　｜　正确答案：' + (item.answer || []).join('') + '</div></div>' +
        '<div class="card"><div class="block-title">📖 答案解析</div><div class="explain" style="white-space:pre-wrap">' + h(item.explain || '') + '</div></div>' +
        (item.point ? '<div class="card"><div class="block-title">🎯 这道题背后考什么</div><div class="explain">' + h(item.point) + '</div></div>' : '') +
        (item.method ? '<div class="card"><div class="block-title">🧮 解题方法</div><div class="explain" style="white-space:pre-wrap">' + h(item.method) + '</div></div>' : '') +
        (item.tip ? '<div class="card"><div class="block-title">⚠️ 易错点</div><div class="tips">' + h(item.tip) + '</div></div>' : '');
    }
    appEl.innerHTML = '<div class="topbar">' +
      '<button class="iconbtn" data-act="' + (isLjDrill(it.set) ? 'lj-drill' : 'home') + '">‹</button>' +
      '<span class="progress-line"><i style="width:' + pct + '%"></i></span>' +
      '<span class="count">' + (i + 1) + ' / ' + items.length + '</span></div>' +
      '<div class="card"><div class="qhead"><span class="qno">第 ' + (i + 1) + ' 题</span>' +
      '<span class="tag">' + h(item.type || '逻辑判断') + '</span>' +
      (item.level ? '<span class="small muted">难度 ' + h(item.level) + '</span>' : '') + '</div>' +
      (isLjDrill(it.set) ? '<div class="small muted" style="margin:2px 0 8px">🎯 专项挑战 · ' + h(it.cat || '') + '</div>' : '') +
      '<p class="stem">' + h(item.stem || '') + '</p>' +
      '<div class="opts">' + opts + '</div>' +
      (item.from ? '<div class="small muted" style="margin-top:10px">📄 真题出处：' + h(item.from) + '</div>' : '') + '</div>' + fb;
    renderFooter();
  }

  /* ================= 启动 ================= */
  var saved = null;
  try { saved = localStorage.getItem(CU_KEY); } catch (e) {}
  loadSession();
  if (saved && curProfileById(saved) && (!ACCT.id || saved === ACCT.id)) {
    PID = saved;
    loadAll();
    wBackfill();
    iBackfill();
    applyHash();
    render();
    statReport();
    if (ACCT.id) acctSync();
  } else {
    if (ACCT.id && saved !== ACCT.id) { ACCT.id = null; ACCT.dk = null; try { localStorage.removeItem('kg_session'); } catch (e) {} }
    renderGate();
    statReport();
  }

  function curProfileById(id) {
    var ps = loadProfiles();
    for (var i = 0; i < ps.length; i++) if (ps[i].id === id) return true;
    return false;
  }

  /* 中文音色异步加载：系统 TTS 列表可能晚于页面就绪 */
  try {
    if (window.speechSynthesis) {
      speechSynthesis.onvoiceschanged = function () { nsFillVoices(); };
      setTimeout(function () { nsFillVoices(); }, 600);
      setTimeout(function () { nsFillVoices(); }, 2000);
    }
  } catch (e) { }

  /* ================= 三大主入口：静态真题题库 / 每日薄弱突破 / 申论素材 ================= */

  function goBank() { S.subject = 'bank'; S.view = 'home'; dropFooter(); syncHash(); render(); }
  function goDaily() { S.subject = 'daily'; S.view = 'home'; ensureDaily(); dropFooter(); syncHash(); render(); }
  function goSl() { S.subject = 'sl'; S.view = 'home'; dropFooter(); syncHash(); render(); }

  /* ---------- 静态真题题库 ---------- */
  function bankRight(q, picked) {
    var a = (q.ans || []).slice().sort().join('');
    var p = (picked || []).slice().sort().join('');
    return a === p && p.length > 0;
  }
  function bankWrongList() {
    var out = [];
    Object.keys(bstore.ans || {}).forEach(function (k) {
      var e = bstore.ans[k];
      if (e && e.last === 0 && !e.gone) { var q = bankQuestion(k); if (q) out.push({ q: q, e: e }); }
    });
    return out;
  }
  function bankJudge() {
    var b = S.bank, q = b ? bankQuestion(b.list[b.idx]) : null;
    if (!b || !q || b.judged) return;
    var ok = bankRight(q, b.picked);
    var now = Date.now();
    var e = bstore.ans[q.id] || { n: 0, ok: 0, con: 0, last: 0, ts: 0, u: 0 };
    e.n = (e.n || 0) + 1;
    if (ok) e.ok = (e.ok || 0) + 1;
    e.con = ok ? (e.con || 0) + 1 : 0;
    e.last = ok ? 1 : 0;
    e.pick = (b.picked || []).slice().sort().join('');
    e.ts = now; e.u = now; e.mod = q.mod; e.topic = q.topic; e.src = b.src || 'bank';
    if (ok && e.con >= 2 && e.n >= 2) e.gone = 1;
    else if (!ok) delete e.gone;
    bstore.ans[q.id] = e;
    b.judged = true;
    b.ses = b.ses || { n: 0, ok: 0 };
    b.ses.n++;
    if (ok) b.ses.ok++;
    saveBank();
    render();
  }
  function bankPick(letter) {
    var b = S.bank, q = b ? bankQuestion(b.list[b.idx]) : null;
    if (!b || !q || b.judged) return;
    if (q.type === 'multi') {
      b.picked = b.picked || [];
      var pi = b.picked.indexOf(letter);
      if (pi >= 0) b.picked.splice(pi, 1); else b.picked.push(letter);
      render();
      return;
    }
    b.picked = [letter];
    bankJudge();
  }
  function bankSubmit() {
    var b = S.bank;
    if (!b || b.judged) return;
    if (!(b.picked || []).length) return toast('请先选择答案');
    bankJudge();
  }
  function bankNext() { var b = S.bank; if (b && b.idx < b.list.length - 1) { b.idx++; b.picked = []; b.judged = false; syncHash(); render(); } }
  function bankPrev() { var b = S.bank; if (b && b.idx > 0) { b.idx--; var bq = bankQuestion(b.list[b.idx]); var be = bq ? bstore.ans[bq.id] : null; b.picked = (be && be.pick) ? be.pick.split('') : []; b.judged = !!be; syncHash(); render(); } }
  function bankExit() {
    if (S.bank && S.bank.src === 'wb') { S.view = 'wb'; syncHash(); return render(); }
    if (S.bank && S.bank.src === 'daily') { S.subject = 'daily'; S.view = 'home'; syncHash(); return render(); }
    S.subject = 'bank'; S.view = 'home'; syncHash(); return render();
  }
  function bankRetry() {
    var b = S.bank; if (!b) return;
    startBank(b.mod, b.mode, b.topic, (b.src === 'wb' || b.src === 'daily') ? b.list : null);
  }
  function bankGrad(qid) {
    var e = bstore.ans[qid];
    if (!e) return toast('还没有这条记录');
    e.gone = 1; e.u = Date.now();
    saveBank();
    toast('已标记掌握，移出错题本');
    render();
  }
  function startBank(mod, mode, topic, list) {
    var ids = [];
    if (list && list.length) {
      ids = list.filter(function (id) { return !!BANKQ[id]; });
      if (!mod || !BANKMOD[mod]) mod = (BANKQ[ids[0]] || {}).mod || 'pd';
    } else if (mode === 'mix') {
      ids = bankModQs(mod).map(function (q) { return q.id; });
      ids.sort(function () { return Math.random() - 0.5; });
    } else if (mode === 'real') {
      ids = bankRealQs(mod).map(function (q) { return q.id; });
      ids.sort(function () { return Math.random() - 0.5; });
    } else if (mode === 'topic') {
      ids = bankTopicQs(mod, topic).map(function (q) { return q.id; });
    } else if (mode === 'daily') {
      ids = (ensureDaily().qids || []).filter(function (id) { return !!BANKQ[id]; });
    } else if (mode === 'wb') {
      var wl = bankWrongList();
      if (list && list.length) wl = wl.filter(function (x) { return list.indexOf(x.q.id) >= 0; });
      ids = wl.map(function (x) { return x.q.id; }).slice(0, 30);
    }
    if (!ids.length) return toast('这个入口暂时没有题目');
    S.bank = {
      mod: mod,
      mode: (mode === 'mix' || mode === 'real' || mode === 'topic' || mode === 'daily' || mode === 'wb') ? mode : 'mix',
      topic: topic || '', list: ids, idx: 0, picked: [], judged: false, src: mode, ses: { n: 0, ok: 0 }
    };
    S.view = 'bankq'; syncHash(); render();
  }
  window.figFail = function (img) {
    var w = img.parentNode;
    if (w) {
      img.style.display = 'none';
      var d = w.querySelector('.figdesc');
      if (d) d.style.display = 'block';
    }
  };
  function bankQHtml(q, picked, judged) {
    var fig = q.fig;
    var stem = h(q.stem || '');
    if (fig && (fig.imgs || []).length) {
      stem += '<div class="figwrap">' + fig.imgs.map(function (im) {
        return '<span class="figone"><img src="' + h(im) + '" loading="lazy" onerror="figFail(this)" alt="图形题"><span class="figdesc">' + (fig.desc ? h(fig.desc) : '（图形加载失败：本题为图形推理，可先跳过，稍后刷新重试）') + '</span></span>';
      }).join('') + '</div>';
    } else if (fig && fig.desc) {
      stem += '<div class="figdesc on">' + h(fig.desc) + '</div>';
    }
    var ans = (q.ans || []).slice().sort().join('');
    var opts = (q.options || []).map(function (o, i) {
      var L = LETTERS[i];
      var cls = 'bkopt';
      if (judged) {
        if (ans.indexOf(L) >= 0) cls += ' right';
        else if ((picked || []).indexOf(L) >= 0) cls += ' wrong';
      } else if ((picked || []).indexOf(L) >= 0) cls += ' sel';
      var mark = judged ? (ans.indexOf(L) >= 0 ? ' ✓' : ((picked || []).indexOf(L) >= 0 ? ' ✗' : '')) : '';
      return '<button class="' + cls + '" data-bkopt="' + L + '"' + (judged ? ' disabled' : '') + '><b>' + L + '.</b><span>' + h(o) + '</span>' + mark + '</button>';
    }).join('');
    var kindTag = q.kind === 'real' ? '<span class="tag">📜 真题</span>' : (q.kind === 'ai' ? '<span class="tag" style="background:#eef0f4;color:#8a94a6">🤖 AI 模拟</span>' : '');
    return '<div class="bkq">' + (kindTag ? '<div style="margin-bottom:6px">' + kindTag + '</div>' : '') + '<div class="bkstem">' + stem + '</div>' + (q.type === 'multi' ? '<div class="small muted" style="margin:6px 0">（多选，可多选后点「提交判分」）</div>' : '') + '<div class="bkopts">' + opts + '</div></div>';
  }
  function bankAnaHtml(q, ok) {
    var a = q.ana || {};
    var head = ok ? '<div class="anhead ok">✅ 答对了</div>' : '<div class="anhead bad">❌ 答错了 · 正确答案：' + h((q.ans || []).join('')) + '</div>';
    var kindTag = q.kind === 'real' ? '<span class="tag" style="margin-right:6px">📜 真题</span>' : (q.kind === 'ai' ? '<span class="tag" style="margin-right:6px;background:#eef0f4;color:#8a94a6">🤖 AI 模拟</span>' : '');
    var src = q.src ? '<div class="small muted" style="margin-top:8px">' + kindTag + '题目来源：' + h(q.src) + '</div>' : (kindTag ? '<div class="small muted" style="margin-top:8px">' + kindTag + '</div>' : '');
    var extra = '';
    if (q.extra && q.extra.w) {
      var cmp = (q.extra.cmp || []).map(function (c) {
        return '<div class="cmp"><b>「' + h(c.w) + '」</b>' + h(c.mean || '') + (c.why ? '<div class="small muted">用法区别：' + h(c.why) + '</div>' : '') + '</div>';
      }).join('');
      extra = '<div class="anse"><div class="anl">📖 词语辨析（成语题补充）</div>' +
        '<div>词义：' + h(q.extra.mean || '') + '</div>' + (cmp ? '<div style="margin-top:6px">' + cmp + '</div>' : '') + '</div>';
    }
    return '<div class="bkana">' + head +
      '<div class="anse"><div class="anl">① 错因分析</div><div>' + h(a.err || '（暂无）') + '</div></div>' +
      '<div class="anse"><div class="anl">② 标准解题思路</div><div>' + h(a.sol || '（暂无）') + '</div></div>' +
      '<div class="anse"><div class="anl">③ 同类题型避坑</div><div>' + h(a.avoid || '（暂无）') + '</div></div>' +
      extra + src + '</div>';
  }
  function bankDonePanel() {
    var b = S.bank, s = (b && b.ses) || { n: 0, ok: 0 };
    var r = s.n ? Math.round(s.ok / s.n * 100) : 0;
    return '<div class="card" style="border:1px solid #4a6cf7;margin-top:14px"><div class="kptitle">🏁 本轮完成</div>' +
      '<div class="small muted">答对 ' + s.ok + ' / ' + s.n + '（' + r + '%）· 错题已自动进统一错题本</div>' +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      '<button class="btn grow" data-act="bank-retry">🔄 再来一轮</button>' +
      '<button class="btn ghost" data-act="wb">🧯 去错题本</button>' +
      '<button class="btn ghost" data-act="bank-exit">返回</button></div></div>';
  }
  function renderBankHome() {
    var total = (BANK.questions || []).length, done = 0, right = 0;
    Object.keys(bstore.ans || {}).forEach(function (k) { var e = bstore.ans[k]; if (!e) return; done++; if (e.last === 1) right++; });
    var rate = done ? Math.round(right / done * 100) : 0;
    var wrongN = bankWrongList().length;
    var papers = PAPER.papers || [];
    var paperCard = papers.length ? '<div class="card bankmod"><div class="between"><div><div class="kptitle">📄 申论真题（' + papers.length + ' 套）</div>' +
      '<div class="small muted">近 5 年国考 / 广东省考申论：材料概要 + 作答要求 + 参考要点，按套展示、不判分，直接对照积累</div></div>' +
      '<span class="tag">' + papers.length + ' 套</span></div>' +
      '<div class="row" style="gap:10px;margin-top:12px"><button class="btn grow" data-act="paper-open">📄 查看套卷</button></div></div>' : '';
    var mods = (BANK.modules || []).map(function (m) {
      var nReal = bankRealQs(m.mod).length;
      var topics = (m.topics || []).map(function (t) {
        return '<button class="topicchip" data-act="bank-start" data-mod="' + h(m.mod) + '" data-topic="' + h(t.name) + '">' + h(t.name) + ' · ' + (t.n || 0) + '题</button>';
      }).join('');
      return '<div class="card bankmod"><div class="between"><div><div class="kptitle">' + h(m.name) + '</div>' +
        '<div class="small muted">' + (m.n || 0) + ' 题（其中真题 ' + nReal + ' 题）· 混合刷题随机出题不限量；「只刷真题」仅出真实国考/省考真题；专项练习按考点针对性刷题</div></div>' +
        '<span class="tag">' + (m.n || 0) + ' 题 · 真题 ' + nReal + '</span></div>' +
        '<div class="row" style="gap:10px;margin-top:12px">' +
        '<button class="btn grow" data-act="bank-start" data-mod="' + h(m.mod) + '">🎲 混合刷题</button>' +
        '<button class="btn ghost" data-act="bank-start-real" data-mod="' + h(m.mod) + '">📜 只刷真题</button></div>' +
        (topics ? '<details class="topicwrap"><summary>📌 专项练习（' + (m.topics || []).length + ' 个考点）</summary><div class="topicrow">' + topics + '</div></details>' : '') +
        '</div>';
    }).join('');
    return '<div class="stats">' +
      '<div class="stat"><b>' + total + '</b><span>题库题量</span></div>' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>累计作答</span></div>' +
      '<div class="stat"><b>' + rate + '%</b><span>整体正确率</span></div>' +
      '<div class="stat"><b>' + wrongN + '</b><span>待重做错题</span></div></div>' +
      '<div class="row" style="gap:10px;margin:0 0 12px">' +
      '<button class="btn grow" data-act="wb">🧯 统一错题本' + (wrongN ? ' · ' + wrongN + ' 道' : '') + '</button></div>' +
      '<div class="card small muted">💡 静态全量真题题库：近 5 年国考 / 广东省考行测真题（常识判断 · 言语理解 · 数量关系 · 判断推理 · 科学推理），已全部缓存本地，断网也能刷。题目按「📜 真题（真实考试回忆版）/ 🤖 AI 模拟」标注，做「只刷真题」就是 100% 真题；做完即判分、错题自动进统一错题本。</div>' +
      mods + paperCard;
  }
  function renderPaperHome() {
    var papers = PAPER.papers || [];
    var cards = papers.map(function (p) {
      var nq = (p.questions || []).length, nm = (p.materials || []).length;
      return '<div class="card bankmod"><div class="between"><div><div class="kptitle">' + h(p.title) + '</div>' +
        '<div class="small muted">' + h(p.exam || '') + ' · ' + (p.level || '') + ' · ' + nq + ' 题 · ' + nm + ' 则材料概要' +
        (p.src ? ' · ' + h(p.src) : '') + '</div></div>' +
        '<span class="tag">' + h(p.year || '') + '</span></div>' +
        '<div class="row" style="gap:10px;margin-top:12px"><button class="btn grow" data-act="paper-open" data-ppid="' + h(p.id) + '">📄 打开套卷</button></div></div>';
    }).join('');
    return '<div class="topbar solid"><button class="iconbtn" data-act="bank-exit">‹</button>' +
      '<span class="grow small"><b>📄 申论真题 · 按套对照</b><div class="muted" style="font-size:12px">' + papers.length + ' 套 · 材料概要 + 作答要求 + 参考要点</div></span></div>' +
      '<div class="stats"><div class="stat"><b>' + papers.length + '</b><span>套卷</span></div>' +
      '<div class="stat"><b>' + papers.reduce(function (s, p) { return s + (p.questions || []).length; }, 0) + '</b><span>题目</span></div></div>' +
      '<div class="card small muted">💡 申论按套刷：先看材料概要回忆/构思，再对照作答要求动笔，最后展开参考要点自查。参考要点非官方唯一答案，仅作思路参考。</div>' +
      (cards || '<div class="card">申论真题待补充：把真题文件放进 data/shenlun_paper/ 后重建即可。</div>');
  }
  function renderPaperView() {
    var p = PAPERQ[S.paperId];
    if (!p) { S.subject = 'bank'; S.view = 'paper'; return renderPaperHome(); }
    var mats = (p.materials || []).map(function (m, i) {
      return '<details class="slitem"><summary><span class="grow">📄 材料' + (m.no || (i + 1)) + ' · ' + h(m.title || '') + '</span></summary>' +
        '<div class="slbody"><div class="slsec"><div style="line-height:1.7;font-size:13.5px;color:#2a3344;padding-top:10px">' + h(m.brief || '（材料概要待补充）') + '</div></div></div></details>';
    }).join('');
    var qs = (p.questions || []).map(function (q, i) {
      return '<div class="card bankmod"><div class="between"><div class="kptitle">第' + (q.no || (i + 1)) + '题 · ' + h(q.type || '') + (q.score ? '（' + q.score + ' 分）' : '') + '</div></div>' +
        '<div style="line-height:1.75;font-size:14px;color:#222b3a;margin-top:8px">' + h(q.q || '') + '</div>' +
        '<details class="topicwrap"><summary>📌 参考要点</summary><div style="line-height:1.75;font-size:13.5px;color:#2a3344;margin-top:8px;background:#f7f9ff;border:1px solid #e4eaff;border-radius:8px;padding:10px 12px;white-space:pre-wrap">' + h(q.ref || '') + '</div></details></div>';
    }).join('');
    return '<div class="topbar solid"><button class="iconbtn" data-act="paper-back">‹</button>' +
      '<span class="grow small"><b>' + h(p.title) + '</b><div class="muted" style="font-size:12px">' + h(p.exam || '') + ' · ' + (p.level || '') + ' · ' + h(p.src || '') + '</div></span></div>' +
      '<div class="card small muted">📄 材料（概要）' + (p.materials || []).length + ' 则 · 作答 ' + (p.questions || []).length + ' 题：建议先读完材料概要，再按题目独立作答或构思，最后展开参考要点对照。</div>' +
      mats + qs;
  }
  function renderBankQ() {
    var b = S.bank;
    if (!b || !b.list || !b.list.length) { S.subject = 'bank'; S.view = 'home'; return renderHome(); }
    var q = bankQuestion(b.list[b.idx]);
    if (!q) { toast('题目数据缺失'); return bankExit(); }
    var total = b.list.length, isLast = b.idx >= total - 1;
    var modeTxt = b.mode === 'mix' ? '混合刷题' : (b.mode === 'real' ? '真题模式' : (b.mode === 'topic' ? '专项 · ' + q.topic : (b.mode === 'daily' ? '今日小卷' : '错题重做')));
    var topbar = '<div class="topbar solid"><button class="iconbtn" data-act="bank-exit">‹</button>' +
      '<span class="grow small"><b>' + h(bankModName(b.mod)) + ' · ' + modeTxt + '</b>' +
      '<div class="muted" style="font-size:12px">第 ' + (b.idx + 1) + ' / ' + total + ' 题' + (q.src ? ' · ' + h(q.src) : '') + '</div></span>' +
      '<button class="iconbtn" data-act="bank-exit" title="退出">✕</button></div>';
    var body = bankQHtml(q, b.picked, b.judged);
    var nav = '<div class="row" style="gap:10px;margin-top:14px">';
    nav += (b.idx > 0 ? '<button class="btn ghost" data-act="bank-prev">‹ 上一题</button>' : '');
    if (b.judged) {
      nav += (isLast ? '<button class="btn grow" data-act="bank-exit">完成 · 返回</button>' : '<button class="btn grow" data-act="bank-next">下一题 ›</button>');
    } else if (q.type === 'multi') {
      nav += '<button class="btn grow" data-act="bank-submit">提交判分（已选 ' + (b.picked || []).length + '）</button>';
    }
    nav += '</div>';
    var ana = b.judged ? bankAnaHtml(q, (b.picked || []).slice().sort().join('') === (q.ans || []).slice().sort().join('')) : '';
    var done = b.judged && isLast ? bankDonePanel() : '';
    appEl.innerHTML = topbar + body + ana + nav + done;
  }
  function renderBk() {
    var q = bankQuestion(S.bkId);
    if (!q) { S.subject = 'bank'; S.view = 'home'; return renderHome(); }
    var e = bstore.ans[q.id];
    var picked = e && e.pick ? e.pick.split('') : [];
    var judged = !!e;
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="wb">‹</button>' +
      '<span class="grow small"><b>' + h(bankModName(q.mod)) + ' · ' + h(q.topic) + '</b>' +
      '<div class="muted" style="font-size:12px">' + h(q.src || '') + '</div></span></div>' +
      bankQHtml(q, picked, judged) +
      (judged ? bankAnaHtml(q, e && e.last === 1) : '') +
      '<div class="row" style="gap:10px;margin-top:14px">' +
      '<button class="btn grow" data-act="bank-redo" data-qid="' + h(q.id) + '" data-mod="' + h(q.mod) + '">🔄 重做这道</button>' +
      '<button class="btn ghost" data-act="wb">回错题本</button></div>';
  }
  function renderWbHome() {
    var list = bankWrongList();
    var chips = ['<button class="slchip' + (S.wbMod === '全部' ? ' on' : '') + '" data-act="wb-filter" data-mod="全部">全部 ' + list.length + '</button>'];
    (BANK.modules || []).forEach(function (m) {
      var n = list.filter(function (x) { return x.q.mod === m.mod; }).length;
      chips.push('<button class="slchip' + (S.wbMod === m.mod ? ' on' : '') + '" data-act="wb-filter" data-mod="' + h(m.mod) + '">' + h(m.name) + ' ' + n + '</button>');
    });
    var fl = list.filter(function (x) { return S.wbMod === '全部' || x.q.mod === S.wbMod; });
    var rows = fl.map(function (x) {
      var q = x.q, e = x.e;
      var dt = e.u ? ((new Date(e.u).getMonth() + 1) + '/' + new Date(e.u).getDate()) : '';
      return '<div class="wbrow"><div class="between"><b>' + h(bankModName(q.mod)) + ' · ' + h(q.topic) + '</b><span class="small muted">错 ' + (e.n || 0) + ' 次 · ' + dt + '</span></div>' +
        '<div class="wbstem">' + h((q.stem || '').slice(0, 56)) + (q.fig && (q.fig.imgs || []).length ? ' [图形题]' : '') + '</div>' +
        '<div class="row" style="gap:8px;margin-top:6px">' +
        '<button class="btn smallbtn" data-act="bk-open" data-qid="' + h(q.id) + '">查看解析</button>' +
        '<button class="btn smallbtn ghost" data-act="bank-redo" data-qid="' + h(q.id) + '" data-mod="' + h(q.mod) + '">重做</button>' +
        '<button class="btn smallbtn ghost" data-act="bank-grad" data-qid="' + h(q.id) + '">标记已掌握</button></div></div>';
    }).join('');
    var grads = [];
    Object.keys(bstore.ans || {}).forEach(function (k) { var e = bstore.ans[k]; if (e && e.gone) grads.push(k); });
    appEl.innerHTML = '<div class="topbar solid"><button class="iconbtn" data-act="home">‹</button>' +
      '<span class="grow small"><b>🧯 统一错题本</b><div class="muted" style="font-size:12px">静态题库 · 每日小卷 · 错题重做，错题全部归集到这里（共用一套）</div></span></div>' +
      '<div class="stats"><div class="stat"><b>' + list.length + '</b><span>待重做</span></div>' +
      '<div class="stat"><b>' + grads.length + '</b><span>已掌握</span></div></div>' +
      '<div class="slchips">' + chips.join('') + '</div>' +
      (fl.length ? '<button class="btn grow" style="margin:0 0 12px" data-act="wb-start">▶ 重做当前筛选全部 ' + fl.length + ' 道</button>' : '') +
      (rows || '<div class="card center muted">🎉 当前筛选下没有错题</div>') +
      (grads.length ? '<div class="block-title">✅ 已掌握（' + grads.length + '）</div><div class="card small muted">' + grads.slice(0, 40).map(function (k) { var q = bankQuestion(k); return q ? '<span class="gradtag">' + h(bankModName(q.mod)) + '·' + h(q.topic) + '</span>' : ''; }).join('') + (grads.length > 40 ? ' …' : '') + '</div>' : '');
  }

  /* ---------- 每日薄弱突破 ---------- */
  function bankWeakAnalysis(days) {
    var t0 = new Date(ymd() + 'T00:00:00').getTime();
    var from = t0 - (days || 7) * DAY;
    var m = {};
    Object.keys(bstore.ans || {}).forEach(function (k) {
      var e = bstore.ans[k];
      if (!e || !e.ts || e.ts < from || e.ts >= t0) return;
      m[e.mod] = m[e.mod] || { n: 0, ok: 0 };
      m[e.mod].n++; if (e.last === 1) m[e.mod].ok++;
    });
    var any = [], scored = [];
    Object.keys(m).forEach(function (mod) {
      var x = m[mod], r = x.n ? Math.round(x.ok / x.n * 100) : 0;
      any.push({ mod: mod, n: x.n, rate: r });
      if (x.n >= 3) scored.push({ mod: mod, n: x.n, rate: r });
    });
    if (!any.length) return null;
    var pick = scored.length ? scored.slice().sort(function (a, b) { return a.rate - b.rate || b.n - a.n; })[0] : any.slice().sort(function (a, b) { return b.n - a.n; })[0];
    var tm = {};
    Object.keys(bstore.ans || {}).forEach(function (k) {
      var e = bstore.ans[k];
      if (!e || !e.ts || e.ts < from || e.ts >= t0 || e.mod !== pick.mod) return;
      tm[e.topic] = tm[e.topic] || { n: 0, ok: 0 };
      tm[e.topic].n++; if (e.last === 1) tm[e.topic].ok++;
    });
    var ta = [], ts = [];
    Object.keys(tm).forEach(function (tp) {
      var x = tm[tp], r = x.n ? Math.round(x.ok / x.n * 100) : 0;
      ta.push({ topic: tp, n: x.n, rate: r });
      if (x.n >= 2) ts.push({ topic: tp, n: x.n, rate: r });
    });
    var topic = ts.length ? ts.slice().sort(function (a, b) { return a.rate - b.rate || b.n - a.n; })[0] : (ta.length ? ta.slice().sort(function (a, b) { return b.n - a.n; })[0] : null);
    return { mod: pick.mod, modRate: pick.rate, topic: topic ? topic.topic : null, topicRate: topic ? topic.rate : null, total: any.reduce(function (s, x) { return s + x.n; }, 0) };
  }
  function ensureDaily() {
    var t = ymd();
    if (bstore.daily[t] && bstore.daily[t].qids && bstore.daily[t].qids.length) return bstore.daily[t];
    if (bstore.daily[t] && bstore.daily[t].done) return bstore.daily[t];
    var w = bankWeakAnalysis(7);
    var qids = [];
    if (w && w.topic) {
      var pool = bankTopicQs(w.mod, w.topic);
      if (!pool.length) pool = bankModQs(w.mod);
      var cand = pool.slice().sort(function () { return Math.random() - 0.5; });
      for (var i = 0; i < cand.length && qids.length < 6; i++) {
        var e = bstore.ans[cand[i].id];
        if (!e || e.last === 0) qids.push(cand[i].id);
      }
    }
    if (!qids.length) {
      var m2 = (w && w.mod) || 'cs';
      var pool2 = bankModQs(m2);
      var c2 = pool2.slice().sort(function () { return Math.random() - 0.5; });
      qids = c2.slice(0, 6).map(function (q) { return q.id; });
    }
    bstore.daily[t] = { qids: qids, gen: Date.now(), u: Date.now(), done: false, weak: w ? { mod: w.mod, topic: w.topic, modRate: w.modRate, topicRate: w.topicRate } : null };
    saveBank();
    return bstore.daily[t];
  }
  function dailyRegen() {
    if (!window.confirm('重新生成今天的专项小卷？会换掉当前题目。')) return;
    var t = ymd();
    delete bstore.daily[t];
    saveBank();
    ensureDaily();
    render();
  }
  function todayBankStats() {
    var t0 = new Date(ymd() + 'T00:00:00').getTime(), t1 = t0 + DAY;
    var n = 0, ok = 0;
    Object.keys(bstore.ans || {}).forEach(function (k) {
      var e = bstore.ans[k];
      if (e && e.ts && e.ts >= t0 && e.ts < t1) { n++; if (e.last === 1) ok++; }
    });
    return { n: n, ok: ok, rate: n ? Math.round(ok / n * 100) : 0 };
  }
  function legacyWrongToday(t0, t1) {
    var out = [];
    function scan(pg, label, itemsOf) {
      Object.keys(pg || {}).forEach(function (pid) {
        var prog = pg[pid] || {};
        Object.keys(prog.ans || {}).forEach(function (i) {
          var a = prog.ans[i];
          if (!a || a.ok || !a.ts || a.ts < t0 || a.ts >= t1) return;
          var it = itemsOf(pid, i);
          if (!it) return;
          var q = it.q || it;
          var ana = null;
          if (q && q.explain) {
            ana = { err: it.tip ? '易错点：' + it.tip : '考点掌握不牢', sol: (it.method ? '思路：' + it.method + '；' : '') + q.explain, avoid: it.tip || '回顾知识点后重做' };
          } else if (q && q.explain === undefined && it.explain) {
            ana = { err: it.point || '考点掌握不牢', sol: (it.method ? '思路：' + it.method + '；' : '') + it.explain, avoid: it.tip || '' };
          }
          out.push({ src: label, q: it, pick: a.pick, ans: (q && q.answer ? q.answer : (it.answer || [])).join(''), ana: ana });
        });
      });
    }
    scan(store.p, '考公刷题', function (pid, i) {
      for (var k = 0; k < ISSUES.length; k++) if (String(ISSUES[k].issue) === pid) return (ISSUES[k].items || [])[parseInt(i, 10)];
      return null;
    });
    scan(xstore.p, '行测加练', function (pid, i) { var s = setOf(XCS, parseInt(pid, 10)); return s ? (s.items || [])[parseInt(i, 10)] : null; });
    scan(ljstore.p, '逻辑判断', function (pid, i) { var s = setOf(LJS, parseInt(pid, 10)) || setOf(LJDRILL, parseInt(pid, 10)); return s ? (s.items || [])[parseInt(i, 10)] : null; });
    return out;
  }
  function buildDailyReport(t) {
    var t0 = new Date(t + 'T00:00:00').getTime(), t1 = t0 + DAY;
    var wrongs = [], mods = {};
    Object.keys(bstore.ans || {}).forEach(function (k) {
      var e = bstore.ans[k];
      if (!e || !e.ts || e.ts < t0 || e.ts >= t1) return;
      var q = bankQuestion(k);
      mods[bankModName(e.mod)] = mods[bankModName(e.mod)] || { n: 0, ok: 0 };
      mods[bankModName(e.mod)].n++;
      if (e.last === 1) mods[bankModName(e.mod)].ok++;
      if (e.last === 0 && q) wrongs.push({ src: '静态题库', q: q, pick: e.pick || '', ans: (q.ans || []).join(''), ana: q.ana || null });
    });
    legacyWrongToday(t0, t1).forEach(function (w) {
      mods[w.src] = mods[w.src] || { n: 0, ok: 0 };
      wrongs.push(w);
    });
    var w = bankWeakAnalysis(7);
    var suggest = w && w.topic
      ? '主攻「' + bankModName(w.mod) + '」的「' + w.topic + '」考点（近7日正确率 ' + w.modRate + '%）：先做静态题库该考点专项练习，再回到混合刷题检验；今日错题优先重做。'
      : (w ? '继续保持多模块穿插刷题，重点重做今日错题；刷题样本积累后，明日小卷会精准指向薄弱考点。' : '今日刷题样本还少：明天开始每天固定刷 1~2 组混合刷题 + 专项，小卷会越来越准。');
    return { at: Date.now(), u: Date.now(), wrongs: wrongs, mods: mods, weak: w, suggest: suggest };
  }
  function dailyCheckin() {
    var t = ymd();
    if (bstore.reports[t]) return toast('今天已经打过卡了，报告在下方');
    var rep = buildDailyReport(t);
    bstore.reports[t] = rep;
    if (!bstore.daily[t]) bstore.daily[t] = { qids: [], gen: Date.now() };
    bstore.daily[t].done = true;
    bstore.daily[t].u = Date.now();
    saveBank();
    toast('✅ 打卡成功，复盘报告已生成');
    render();
  }
  function dailyReportOpen(d) {
    S.dailyShow = (S.dailyShow === d) ? null : d;
    render();
  }
  function dailyReportHtml(t, rep) {
    var wrongs = (rep.wrongs || []).map(function (w) {
      var q = w.q;
      if (!q) return '';
      var stem = h(q.stem || q.sent || '');
      var opts = '';
      if (w.src === '静态题库' && q.options && q.options.length) {
        opts = '<div class="bkopts sm">' + q.options.map(function (o, i) {
          return '<span class="bko sm' + ((w.ans || '').indexOf(LETTERS[i]) >= 0 ? ' right' : '') + '">' + LETTERS[i] + '.' + h(o) + '</span>';
        }).join('') + '</div>';
      }
      var ana = w.ana ? '<div class="bkana"><div class="anse"><div class="anl">① 错因分析</div><div>' + h(w.ana.err || '') + '</div></div>' +
        '<div class="anse"><div class="anl">② 标准解题思路</div><div>' + h(w.ana.sol || '') + '</div></div>' +
        '<div class="anse"><div class="anl">③ 同类避坑</div><div>' + h(w.ana.avoid || '') + '</div></div></div>' : '';
      return '<div class="reportwrong"><div class="between"><b>' + h(w.src) + '</b>' +
        '<span class="small muted">你的答案 ' + h(w.pick || '—') + ' · 正确 ' + h(w.ans || '') + '</span></div>' +
        '<div class="wbstem">' + stem + '</div>' + opts + ana + '</div>';
    }).join('');
    var mods = Object.keys(rep.mods || {}).map(function (m) {
      var x = rep.mods[m], r = x.n ? Math.round(x.ok / x.n * 100) : 0;
      return '<div class="wrow"><b>' + h(m) + '</b><span class="small muted">' + x.ok + '/' + x.n + '（' + r + '%）</span>' +
        '<span class="bar" style="flex:1"><i style="width:' + r + '%"></i></span></div>';
    }).join('');
    return '<div class="card" style="border:1px solid #4a6cf7"><div class="kptitle">📊 ' + h(t) + ' 复盘报告</div>' +
      '<div class="block-title">① 本次错题汇总 + 错因解析（' + (rep.wrongs || []).length + ' 道）</div>' + (wrongs || '<div class="small muted">今日没有错题，太强了 🎉</div>') +
      '<div class="block-title">② 当日各模块正确率</div>' + (mods || '<div class="small muted">今日还没有刷题记录</div>') +
      (rep.weak ? '<div class="small muted" style="margin-top:6px">薄弱提示：<b>' + h(bankModName(rep.weak.mod)) + '</b>' + (rep.weak.topic ? ' · ' + h(rep.weak.topic) : '') + '（近7日正确率 ' + rep.weak.modRate + '%）</div>' : '') +
      '<div class="block-title">③ 明日复习侧重建议</div><div class="small">' + h(rep.suggest || '') + '</div></div>';
  }
  function renderDailyHome() {
    var t = ymd();
    ensureDaily();
    var dv = bstore.daily[t];
    var rep = bstore.reports[t];
    var today = todayBankStats();
    var weak = dv && dv.weak;
    var weakTxt = weak
      ? ('根据近期数据，最薄弱：<b>' + h(bankModName(weak.mod)) + '</b>' + (weak.topic ? ' · ' + h(weak.topic) : '') + '（正确率 ' + weak.modRate + '%），已从静态题库抽 ' + (dv.qids || []).length + ' 道同类题组成今日小卷')
      : '刷题样本还不多：先去做几道混合刷题 / 专项，明天的小卷会自动指向你的薄弱考点。';
    var dailyCard = '<div class="card"><div class="between"><div><div class="kptitle">📋 今日专项小卷（' + h(t) + '）</div>' +
      '<div class="small muted">' + weakTxt + '</div></div><span class="tag">' + (dv.qids || []).length + ' 题</span></div>' +
      '<div class="row" style="gap:10px;margin-top:12px">' +
      '<button class="btn grow" data-act="daily-start">▶ 开始做今日小卷</button>' +
      '<button class="btn ghost" data-act="daily-regen">🔄 重新生成</button></div>' +
      (dv && dv.done ? '<div class="small muted" style="margin-top:8px">✅ 今日已打卡，复盘报告如下</div>' :
        '<button class="btn ghost grow" style="margin-top:10px" data-act="daily-checkin">📝 今日打卡 · 生成复盘报告</button>') +
      '</div>';
    var showRep = rep || (S.dailyShow && bstore.reports[S.dailyShow]);
    var repHtml = showRep ? dailyReportHtml(S.dailyShow || t, showRep) : '';
    var hist = Object.keys(bstore.reports || {}).filter(function (d) { return d !== t && (!S.dailyShow || d !== S.dailyShow); }).sort().reverse().slice(0, 12);
    var histHtml = hist.length ? '<div class="block-title">历史复盘报告（点击展开）</div>' + hist.map(function (d) {
      var r = bstore.reports[d], wn = (r.wrongs || []).length;
      return '<button class="issue" data-act="daily-report" data-date="' + d + '">' +
        '<span class="idx">' + d.slice(5).replace('-', '/') + '</span>' +
        '<span class="meta"><h3>' + d + ' 复盘</h3><p>错题 ' + wn + ' 道 · ' + (r.suggest || '').slice(0, 34) + '…</p></span>' +
        '<span class="side">查看 ›</span></button>';
    }).join('') : '';
    return '<div class="stats">' +
      '<div class="stat"><b>' + today.n + '</b><span>今日已做</span></div>' +
      '<div class="stat"><b>' + today.rate + '%</b><span>今日正确率</span></div>' +
      '<div class="stat"><b>' + (dv.qids || []).length + '</b><span>今日小卷</span></div></div>' +
      dailyCard + repHtml +
      '<div class="card small muted">⚡ 每日薄弱突破：系统自动记录你所有刷题数据（对错 / 模块正确率 / 错题），每天根据前一天数据识别薄弱模块与考点，第二天从静态题库里挑同类题生成专项小卷；打卡后自动出复盘报告（错题 + 错因 + 正确率 + 薄弱提示 + 次日建议）。</div>' +
      histHtml;
  }

  /* ---------- 申论时事素材库 ---------- */
  function slCatValid(c) {
    if (c === '全部' || c === '日历') return true;
    var cs = SHENLUN.cats || [];
    for (var i = 0; i < cs.length; i++) if (cs[i].id === c) return true;
    return false;
  }
  function slResHtml() {
    var q = (S.slQ || '').toLowerCase();
    var cat = S.slCat;
    var out = '';
    function itemHtml(it) {
      var hit = !q || (it.title || '').toLowerCase().indexOf(q) >= 0 || (it.brief || '').toLowerCase().indexOf(q) >= 0 || (it.quotes || []).join(' ').toLowerCase().indexOf(q) >= 0;
      if (!hit) return '';
      var angles = (it.angles || []).map(function (a) { return '<li>' + h(a) + '</li>'; }).join('');
      var quotes = (it.quotes || []).map(function (s) { return '<div class="slq">「' + h(s) + '」<button class="iconbtn" data-copy="' + h(s) + '" title="复制">⧉</button></div>'; }).join('');
      return '<details class="slitem"><summary><span class="sldate">' + h(it.date || '') + '</span><b>' + h(it.title) + '</b></summary>' +
        '<div class="slbody"><div class="small muted">' + h(it.brief || '') + '</div>' +
        '<div class="slsec"><div class="anl">✍️ 申论可切入方向</div><ul>' + angles + '</ul></div>' +
        '<div class="slsec"><div class="anl">📌 可直接摘抄的规范金句 / 段落素材</div>' + quotes + '</div>' +
        (it.src ? '<div class="small muted" style="margin-top:8px">来源：' + h(it.src) + '</div>' : '') + '</div></details>';
    }
    if (cat === '日历') {
      var cal = (SHENLUN.calendar || []).slice().sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
      out = cal.map(function (it) {
        var hit = !q || (it.name || '').indexOf(q) >= 0 || (it.desc || '').indexOf(q) >= 0;
        if (!hit) return '';
        return '<details class="slitem"><summary><span class="sldate">' + h(it.date || '') + '</span><b>' + h(it.name) + '</b></summary>' +
          '<div class="slbody"><div class="small muted">' + h(it.desc || '') + '</div>' +
          '<div class="slsec"><div class="anl">✍️ 申论可切入方向</div><ul>' + (it.angles || []).map(function (a) { return '<li>' + h(a) + '</li>'; }).join('') + '</ul></div></div></details>';
      }).join('');
    } else {
      (SHENLUN.cats || []).forEach(function (c) {
        if (cat !== '全部' && c.id !== cat) return;
        var items = (c.items || []).map(function (it) { return itemHtml(it); }).join('');
        if (!items && q) return;
        out += '<div class="block-title">' + h(c.name) + '（' + (c.items || []).length + ' 条）</div>' + items;
      });
    }
    return out || '<div class="card center muted">没有匹配的素材</div>';
  }
  function renderSlHome() {
    var chips = ['<button class="slchip' + (S.slCat === '全部' ? ' on' : '') + '" data-act="sl-cat" data-cat="全部">全部</button>'];
    (SHENLUN.cats || []).forEach(function (c) {
      chips.push('<button class="slchip' + (S.slCat === c.id ? ' on' : '') + '" data-act="sl-cat" data-cat="' + h(c.id) + '">' + h(c.name) + '</button>');
    });
    chips.push('<button class="slchip' + (S.slCat === '日历' ? ' on' : '') + '" data-act="sl-cat" data-cat="日历">🗓 纪念日与节点</button>');
    var n = (SHENLUN.cats || []).reduce(function (s, c) { return s + (c.items || []).length; }, 0);
    return '<div class="stats"><div class="stat"><b>' + (SHENLUN.cats || []).length + '</b><span>主题分类</span></div>' +
      '<div class="stat"><b>' + n + '</b><span>热点素材</span></div>' +
      '<div class="stat"><b>' + (SHENLUN.calendar || []).length + '</b><span>纪念日节点</span></div></div>' +
      '<div class="card small muted">✍️ 申论时事素材库：每天联网更新时事热点（事件简述 + 申论可切入方向 + 可直接摘抄的规范金句 / 段落素材），历史素材已缓存本地，断网可回看。素材按 8 大申论高频主题分类，另附 2026 / 2027 重要纪念日与时间节点（申论加分素材）。</div>' +
      '<input class="slsearch" data-sq placeholder="🔍 搜索素材标题 / 简述 / 金句" value="' + h(S.slQ || '') + '">' +
      '<div class="slchips">' + chips.join('') + '</div>' +
      '<div id="slRes">' + slResHtml() + '</div>';
  }

})();
