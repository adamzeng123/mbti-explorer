(() => {
  'use strict';
  const { questions, dimensions, profiles, calculate } = MBTI;
  const KEY = 'inner-atlas-v1';
  const PAGE_SIZE = 4;
  const PAGE_COUNT = questions.length / PAGE_SIZE;
  const main = document.querySelector('main');
  const dialog = document.querySelector('dialog');
  const labels = ['很不符合', '不太符合', '中立 / 不确定', '比较符合', '非常符合'];
  let answers = Array(questions.length).fill(null);
  let page = 0;
  let finished = false;
  let storageAvailable = true;
  let noticeTimer;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.version === 1 && Array.isArray(saved.answers) && saved.answers.length === questions.length && saved.answers.every(v => v === null || Number.isInteger(v) && v >= -2 && v <= 2)) {
      answers = saved.answers;
      page = Number.isInteger(saved.page) && saved.page >= 0 && saved.page < PAGE_COUNT ? saved.page : 0;
      finished = saved.finished === true && answers.every(v => v !== null);
    }
  } catch { storageAvailable = false; }
  function announce(text) {
    clearTimeout(noticeTimer);
    document.querySelector('#notice').textContent = text;
    noticeTimer = setTimeout(() => { document.querySelector('#notice').textContent = ''; }, 5000);
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ version: 1, answers, page, finished })); }
    catch { storageAvailable = false; }
    const status = document.querySelector('.quiz-save');
    if (status) status.textContent = storageAvailable ? '进度已保存在此浏览器' : '浏览器无法保存进度，请保持页面打开';
  }
  function focusMain() { main.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
  function home() {
    const count = answers.filter(v => v !== null).length;
    main.innerHTML = `<section class="hero"><div><p class="eyebrow">A LITTLE CLOSER TO YOURSELF</p><h1>认识自己，<br>从一次<em>向内探索</em>开始。</h1><p class="intro">你如何获得能量、理解世界、做出选择？<br>用一些日常的小问题，发现属于你的性格偏好。</p><div class="actions"><button class="button" id="start">${finished ? '查看我的结果' : count ? '继续我的探索' : '开始性格探索'}</button>${count ? '<button class="text-button" data-restart>重新开始</button>' : ''}</div><p class="fine">无需注册 · 答案仅保存在当前浏览器</p><div class="facts"><span><strong>32</strong> 道原创题目</span><span><strong>4</strong> 个偏好维度</span><span>按自己的节奏完成</span></div></div><div class="hero-art" aria-hidden="true"><div class="art-grid"><div class="tile e">E</div><div class="tile n">N</div><div class="tile f">F</div><div class="tile p">P</div></div><span class="art-caption">YOUR PERSONALITY, YOUR POSSIBILITY</span></div></section><section class="dimension-section"><div class="section-heading"><h2>四个维度，拼出你的偏好地图</h2><span>没有好坏之分，也无需符合任何期待</span></div><div class="dimension-grid">${dimensions.map(d => `<article class="dimension-card"><b style="color:${d.color}">${d.pair[0]} / ${d.pair[1]}</b><h3>${d.title}</h3><p>${d.left}与${d.right}</p></article>`).join('')}</div><p class="note">根据最近一段时间真实、自然的状态作答，不必选择“理想中的自己”。这是参考四维类型框架设计的原创自测，并非官方 MBTI 量表；它不能诊断心理状态，也不适合用于招聘或其他重要决策。</p></section>`;
    document.querySelector('#start').onclick = () => { finished ? result() : quiz(); focusMain(); };
    bindRestart();
  }
  function quiz() {
    finished = false;
    const current = questions.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const dimension = dimensions[current[0].dimension];
    const count = answers.filter(v => v !== null).length;
    main.innerHTML = `<section class="quiz"><div class="quiz-top"><span>性格偏好探索</span><span>第 ${page + 1} / ${PAGE_COUNT} 页 · <span id="count">${count}</span> / 32 题</span></div><div class="progress" role="progressbar" aria-label="答题进度" aria-valuemin="0" aria-valuemax="32" aria-valuenow="${count}"><div style="width:${count / 32 * 100}%"></div></div><p class="eyebrow">${dimension.pair[0]} / ${dimension.pair[1]} · ${dimension.left}与${dimension.right}</p><h1>${dimension.title}？</h1><p class="quiz-hint">请选择与你日常状态最接近的程度。没有标准答案。</p><form id="quiz-form" novalidate>${current.map(q => `<fieldset class="question" id="question-${q.id}" tabindex="-1"><legend><span class="qnum">${String(q.id + 1).padStart(2, '0')}</span>${q.text}</legend><div class="choices">${labels.map((label, i) => `<label class="choice"><input type="radio" name="q${q.id}" value="${i - 2}" ${answers[q.id] === i - 2 ? 'checked' : ''}><span class="dot" aria-hidden="true">✓</span><span>${label}</span></label>`).join('')}</div></fieldset>`).join('')}<p class="error" id="error" role="alert"></p><div class="quiz-bottom"><span class="quiz-save"></span><div class="actions"><button class="button secondary" type="button" id="previous">${page === 0 ? '返回首页' : '上一页'}</button><button class="button" type="submit">${page === PAGE_COUNT - 1 ? '查看我的结果' : '下一页'}</button></div></div></form></section>`;
    persist();
    document.querySelector('#quiz-form').onchange = event => {
      if (event.target.type !== 'radio') return;
      const id = Number(event.target.name.slice(1));
      answers[id] = Number(event.target.value);
      document.querySelector(`#question-${id}`).classList.remove('missing');
      document.querySelector('#error').textContent = '';
      const answered = answers.filter(v => v !== null).length;
      document.querySelector('#count').textContent = answered;
      document.querySelector('.progress').setAttribute('aria-valuenow', answered);
      document.querySelector('.progress div').style.width = `${answered / 32 * 100}%`;
      persist();
    };
    document.querySelector('#previous').onclick = () => { if (page === 0) home(); else { page--; quiz(); } focusMain(); };
    document.querySelector('#quiz-form').onsubmit = event => {
      event.preventDefault();
      const missing = current.filter(q => answers[q.id] === null);
      if (missing.length) {
        document.querySelector('#error').textContent = `本页还有 ${missing.length} 道题未作答，请完成后继续。`;
        missing.forEach(q => document.querySelector(`#question-${q.id}`).classList.add('missing'));
        document.querySelector(`#question-${missing[0].id}`).focus();
        return;
      }
      if (page < PAGE_COUNT - 1) { page++; quiz(); }
      else { finished = true; persist(); result(); }
      focusMain();
    };
  }
  function profileFor(type) {
    return profiles[type] || ['你的偏好仍有开放空间', '部分维度的得分恰好持平，我们用 X 标记，保留这种不确定性。你可以结合不同场景中的体验继续观察自己。', '选择一个持平或接近中间的维度，想想自己在工作、休息和熟人面前是否表现不同。'];
  }
  function summary() {
    const { type, axes } = calculate(answers);
    const profile = profileFor(type);
    return `向内探索 · 性格偏好结果\n\n${type} · ${profile[0]}\n${profile[1]}\n\n${axes.map(a => `${a.title}：${a.left} ${a.leftPercent}% / ${a.right} ${100 - a.leftPercent}%${a.letter === 'X' ? '（持平）' : ''}`).join('\n')}\n\n一个小建议：${profile[2]}\n\n百分比为本题库得分的线性换算，并非类型概率或置信度。原创自测，非官方 MBTI 量表，仅供自我探索与娱乐。`;
  }
  function result() {
    const { type, axes } = calculate(answers);
    const profile = profileFor(type);
    main.innerHTML = `<section class="result"><div class="result-hero"><div><p class="eyebrow">YOUR PERSONALITY MAP</p><div class="result-type">${type}</div></div><div><h1>${profile[0]}</h1><p>${profile[1]}</p></div></div><h2>你的四维偏好地图</h2><div class="axes">${axes.map(a => `<article class="axis"><div class="axis-heading"><strong>${a.title}</strong><span>${a.letter === 'X' ? '两侧持平 · 暂不定型' : Math.abs(a.score) <= 4 ? '偏好接近中间，可继续观察' : `本次作答偏向${a.score > 0 ? a.left : a.right}`}</span></div><div class="axis-labels"><span>${a.left} ${a.pair[0]} · ${a.leftPercent}%</span><span>${a.right} ${a.pair[1]} · ${100 - a.leftPercent}%</span></div><div class="axis-bar" aria-hidden="true"><span style="width:${a.leftPercent}%"></span></div><p>${a.letter === 'X' ? '在这组题目中，两侧偏好得分相同；不必强行选择一种。' : a.descriptions[a.score > 0 ? 0 : 1] + '。'}</p></article>`).join('')}</div><aside class="reflection"><h2>给你的一个小练习</h2><p>${profile[2]}</p></aside><div class="actions"><button class="button" id="copy">复制结果</button><button class="button secondary" id="download">下载结果</button><button class="text-button" id="review">修改答案</button><button class="text-button" data-restart>重新测试</button></div><p class="note">结果反映本次作答的相对倾向。百分比是题目得分的线性换算，不是你属于某种类型的概率，也不是置信度。X 表示该维度持平。人的表现会随环境和状态变化，四个字母不能概括完整的你。<br>本测试为原创、未经常模验证的自我探索工具，非官方 MBTI 量表，不用于心理诊断或重要决策。答案仅保存在当前浏览器，重新测试可清除。</p></section>`;
    document.querySelector('#copy').onclick = async () => {
      try { await navigator.clipboard.writeText(summary()); announce('结果已复制'); }
      catch { announce('浏览器未允许复制，请使用“下载结果”保存。'); }
    };
    document.querySelector('#download').onclick = () => {
      const url = URL.createObjectURL(new Blob(['\ufeff' + summary()], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = `性格偏好-${type}.txt`;
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    document.querySelector('#review').onclick = () => { page = 0; quiz(); focusMain(); };
    bindRestart();
  }
  function bindRestart() { document.querySelectorAll('[data-restart]').forEach(button => { button.onclick = () => dialog.showModal(); }); }
  document.querySelector('#cancel-restart').onclick = () => dialog.close();
  document.querySelector('#confirm-restart').onclick = () => {
    answers = Array(questions.length).fill(null); page = 0; finished = false;
    try { localStorage.removeItem(KEY); } catch { storageAvailable = false; }
    dialog.close(); quiz(); focusMain();
  };
  home();
})();
