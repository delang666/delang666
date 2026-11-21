(function () {
  'use strict';

  const ZY = window.ZY;
  const panel = document.getElementById('analysis-panel');
  const form = document.getElementById('candidate-form');
  const provinceSel = document.getElementById('f-province');
  const subjectSel = document.getElementById('f-subject');
  const scoreInput = document.getElementById('f-score');
  const rankInput = document.getElementById('f-rank');
  const generateBtn = document.getElementById('generate');

  const PREF_KEYS = {
    '计算机类': ['计算机', '软件', '人工智能', '数字媒体'],
    '电子信息类': ['电子信息', '通信', '光电', '电子科学'],
    '临床医学': ['临床医学'],
    '经济金融': ['金融', '经济', '会计', '工商管理'],
    '法学': ['法学', '政治学', '社会学', '外交学'],
    '汉语言文学': ['汉语言', '中国语言', '新闻'],
    '机械与自动化': ['机械', '自动化', '电气'],
    '师范教育': ['教育', '数学与应用数学'],
  };

  const CONCERN_TEXT = {
    '城市与区位': '城市区位可以结合实习半径与行业分布一起看。',
    '就业前景': '建议进一步查看院校近三年就业质量报告。',
    '学科实力': '可核对相关学科在院校公开资料中的建设情况。',
    '保研与深造': '如计划深造，可核对推免比例与升学去向。',
    '生活成本': '生活成本与气候适应建议一并纳入比较。',
    '离家距离': '结合家庭出行与假期往返成本考虑。',
  };

  const GROUPS = [
    { key: 'rush', label: '冲', title: '冲刺院校', hint: '院校最低位次比你更靠前', tone: 'amber' },
    { key: 'stable', label: '稳', title: '稳妥院校', hint: '院校最低位次与你接近', tone: 'blue' },
    { key: 'safe', label: '保', title: '保底院校', hint: '院校最低位次低于你', tone: 'emerald' },
  ];

  const TONE = {
    amber: { badge: 'bg-amber-100 text-amber-700', border: 'border-amber-200', bar: 'bg-amber-400', soft: 'bg-amber-50/60' },
    blue: { badge: 'bg-blue-100 text-blue-700', border: 'border-blue-200', bar: 'bg-blue-500', soft: 'bg-blue-50/60' },
    emerald: { badge: 'bg-emerald-100 text-emerald-700', border: 'border-emerald-200', bar: 'bg-emerald-500', soft: 'bg-emerald-50/60' },
  };

  const state = {
    prefs: [],
    concerns: [],
    status: 'idle',
    plan: null,
    stopped: false,
    runId: 0,
    loadingTimer: 0,
    followBusy: false,
    thread: [],
    instant: false,
  };

  /* ---------------- form controls ---------------- */
  ZY.provinces.forEach((name) => {
    provinceSel.append(new Option(name, name));
  });
  ZY.subjects.forEach((name) => {
    subjectSel.append(new Option(name, name));
  });

  function buildChips(host, names, list, onToggle) {
    names.forEach((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      button.setAttribute('aria-pressed', 'false');
      button.textContent = name;
      button.addEventListener('click', () => {
        const active = button.getAttribute('aria-pressed') === 'true';
        button.setAttribute('aria-pressed', String(!active));
        onToggle(name, !active);
      });
      host.append(button);
      list.push({ name, button });
    });
  }

  buildChips(document.getElementById('prefs'), Object.keys(PREF_KEYS), [], (name, on) => {
    state.prefs = on ? [...state.prefs, name] : state.prefs.filter(item => item !== name);
  });
  buildChips(document.getElementById('concerns'), Object.keys(CONCERN_TEXT), [], (name, on) => {
    state.concerns = on ? [...state.concerns, name] : state.concerns.filter(item => item !== name);
  });

  /* ---------------- validation ---------------- */
  const FIELDS = ['province', 'subject', 'score', 'rank'];
  const fieldEl = {
    province: provinceSel,
    subject: subjectSel,
    score: scoreInput,
    rank: rankInput,
  };

  function clearErrors() {
    FIELDS.forEach((field) => {
      const box = document.querySelector(`[data-error="${field}"]`);
      if (box) {
        box.hidden = true;
        box.textContent = '';
      }
      fieldEl[field].removeAttribute('aria-invalid');
    });
  }

  function setError(field, message) {
    const box = document.querySelector(`[data-error="${field}"]`);
    if (box) {
      box.textContent = message;
      box.hidden = false;
    }
    fieldEl[field].setAttribute('aria-invalid', 'true');
  }

  function validate() {
    clearErrors();
    const errors = [];
    const scoreRaw = scoreInput.value.trim();
    const rankRaw = rankInput.value.trim();
    if (!provinceSel.value) errors.push(['province', '请选择生源省份']);
    if (!subjectSel.value) errors.push(['subject', '请选择科类']);
    if (!scoreRaw) {
      errors.push(['score', '请填写高考分数']);
    } else if (!/^\d+$/.test(scoreRaw) || Number(scoreRaw) < 0 || Number(scoreRaw) > 750) {
      errors.push(['score', '请输入 0–750 之间的整数分数']);
    }
    if (!rankRaw) {
      errors.push(['rank', '请填写全省位次']);
    } else if (!/^\d+$/.test(rankRaw) || Number(rankRaw) < 1) {
      errors.push(['rank', '请输入大于 0 的整数位次']);
    }
    errors.forEach(([field, message]) => setError(field, message));
    if (errors.length) {
      ZY.toast('请先补全必填信息', 'error');
      fieldEl[errors[0][0]].focus();
      return false;
    }
    return true;
  }

  function readInput() {
    return {
      province: provinceSel.value,
      subject: subjectSel.value,
      score: Number(scoreInput.value),
      rank: Number(rankInput.value),
    };
  }

  /* ---------------- plan ---------------- */
  function matchedMajors(school, prefs) {
    const keys = prefs.flatMap(name => PREF_KEYS[name] || []);
    const available = school.majors.filter(major => major.scores);
    const hits = keys.length ? available.filter(major => keys.some(key => major.name.includes(key))) : [];
    return (hits.length ? hits : available).slice(0, 2);
  }

  function rankRange(school, subject) {
    const list = (school.scores[subject] || []).map(item => item.rank);
    if (!list.length) return 0;
    const min = Math.min(...list);
    const max = Math.max(...list);
    return Math.round(((max - min) / min) * 100);
  }

  function reason(kind, item, input) {
    const gap = Math.abs(item.ref.rank - input.rank).toLocaleString('zh-CN');
    const pct = rankRange(item.school, input.subject);
    if (kind === 'rush') {
      return `院校最低位次比你靠前 ${gap} 名，属于需要争取的目标；近三年位次波动约 ${pct}%，建议先核对专业组的选科与单科要求。`;
    }
    if (kind === 'stable') {
      return `院校最低位次与你的位次相差 ${gap} 名，处于主攻区间；近三年位次波动约 ${pct}%，可作为重点比较对象。`;
    }
    return `院校最低位次比你低 ${gap} 名，位次余量相对充足，可用于兜底；仍需确认专业组与调剂规则。`;
  }

  function buildPlan(input) {
    const pool = ZY.schools
      .filter(school => school.provinces.includes(input.province) && ZY.yearScore(school, input.subject, 2024))
      .map(school => ({ school, ref: ZY.yearScore(school, input.subject, 2024) }))
      .sort((a, b) => a.ref.rank - b.ref.rank);

    const rush = pool.filter(item => item.ref.rank < input.rank * 0.95).slice(-3);
    const stable = pool
      .filter(item => item.ref.rank >= input.rank * 0.95 && item.ref.rank <= input.rank * 1.3)
      .sort((a, b) => Math.abs(a.ref.rank - input.rank) - Math.abs(b.ref.rank - input.rank))
      .slice(0, 3)
      .sort((a, b) => a.ref.rank - b.ref.rank);
    const safe = pool.filter(item => item.ref.rank > input.rank * 1.3).slice(0, 3);

    if (!rush.length && !stable.length && !safe.length) return null;

    const groups = GROUPS.map((meta) => {
      const items = meta.key === 'rush' ? rush : meta.key === 'stable' ? stable : safe;
      return {
        ...meta,
        items: items.map(item => ({ ...item, majors: matchedMajors(item.school, state.prefs) })),
      };
    });

    return { input, groups, pool: pool.length };
  }

  /* ---------------- result rendering ---------------- */
  function summaryChip(label, value) {
    return `<span class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"><span class="text-slate-400">${label}</span><span class="tnum font-medium text-slate-900">${value}</span></span>`;
  }

  function cardHTML(item, group, input) {
    const school = item.school;
    const ref = item.ref;
    const scores = school.scores[input.subject] || [];
    const trend = scores.map(score => ZY.rankText(score.rank)).join(' / ');
    const tags = school.tags.map(tag => ZY.escape(tag)).join(' / ');
    const majors = item.majors.map(major => ZY.escape(major.name)).join('、');
    const tone = TONE[group.tone];
    return `
      <article class="rounded-xl border border-slate-200 bg-white p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h4 class="text-sm font-semibold text-slate-900">${ZY.escape(school.name)}</h4>
            <p class="mt-1 text-[11px] text-slate-500">${ZY.escape(school.city)} · ${ZY.escape(school.type)} · ${tags}</p>
          </div>
          <div class="text-right">
            <p class="text-[10px] text-slate-400">2024 最低分 / 最低位次</p>
            <p class="tnum mt-0.5 text-sm font-semibold text-slate-900">${ref.min} <span class="font-normal text-slate-300">/</span> ${ZY.rankText(ref.rank)}</p>
          </div>
        </div>
        <div class="mt-3 space-y-2 rounded-lg ${tone.soft} px-3 py-2.5 text-xs leading-6">
          <p><span class="text-slate-500">匹配专业：</span><span class="text-slate-800">${majors}</span></p>
          <p><span class="text-slate-500">数据依据：</span><span class="text-slate-800">2024 年${ZY.escape(input.province)}${ZY.escape(input.subject)}本科批院校最低分 ${ref.min} / 最低位次 ${ZY.rankText(ref.rank)}；近三年位次 ${trend}</span></p>
          <p><span class="text-slate-500">推荐理由：</span><span class="text-slate-800">${reason(group.key, item, input)}</span></p>
        </div>
        <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] text-slate-400">参考年份 2024 · 演示数据</span>
          <a href="scores.html?school=${encodeURIComponent(school.id)}&province=${encodeURIComponent(input.province)}&subject=${encodeURIComponent(input.subject)}" class="inline-flex items-center gap-1 rounded text-xs font-medium text-blue-700 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            查看专业详情
            <iconify-icon icon="@fixed:lucide:arrow-right" class="text-xs" aria-hidden="true"></iconify-icon>
          </a>
        </div>
      </article>`;
  }

  function groupSectionHTML(group, input) {
    const tone = TONE[group.tone];
    const cards = group.items.length
      ? group.items.map(item => cardHTML(item, group, input)).join('')
      : `<p class="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-xs text-slate-500">当前条件下这一档暂无匹配院校，可以放宽条件或更换省份再试。</p>`;
    return `
      <section class="rounded-xl border ${tone.border} p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="grid size-7 place-items-center rounded-lg text-xs font-semibold ${tone.badge}">${group.label}</span>
            <h3 class="text-sm font-semibold text-slate-900">${group.title}<span class="ml-1.5 text-xs font-normal text-slate-400">${group.items.length} 所</span></h3>
          </div>
          <span class="text-[11px] text-slate-400">${group.hint} · 参考年份 2024</span>
        </div>
        <div class="mt-3 space-y-2.5">${cards}</div>
      </section>`;
  }

  function legendHTML(groups) {
    const parts = groups.map((group) => {
      const tone = TONE[group.tone];
      return `
        <div class="flex-1">
          <div class="h-1.5 rounded-full ${tone.bar}" style="opacity:${group.items.length ? 1 : 0.25}"></div>
          <p class="mt-1.5 text-[11px] text-slate-500">${group.label} <span class="tnum font-medium text-slate-700">${group.items.length}</span> 所</p>
        </div>`;
    }).join('');
    return `<div class="flex gap-2 rounded-xl border border-slate-200 bg-white p-3.5">${parts}</div>`;
  }

  function diagnosisText(plan) {
    const { input, groups, pool } = plan;
    const counts = groups.map(group => `${group.label} ${group.items.length} 所`).join('、');
    const shown = groups.reduce((total, group) => total + group.items.length, 0);
    return `你的位次是 ${ZY.rankText(input.rank)}（${input.province} · ${input.subject}）。按 2024 年本科批院校最低位次筛选，共有 ${pool} 所院校可参考；以下列出位次最接近的 ${shown} 所，分为：${counts}。分组只反映位次区间，不代表录取结果。`;
  }

  function conclusionText(plan) {
    const { input } = plan;
    const concern = state.concerns.slice(0, 2).map(name => CONCERN_TEXT[name]).join('');
    const pref = state.prefs.length ? `你关注的专业方向是${state.prefs.join('、')}，核对专业组时优先看这些方向是否在组内。` : '建议先确定 2—3 个专业方向，再核对专业组。';
    return `建议按“冲 2—3 所、稳 3—4 所、保 2—3 所”组织志愿表，逐所核对专业组选科要求、单科成绩限制与体检结论。${pref}${concern}位次处于边界时，优先保专业而不是保院校。`;
  }

  function resultShellHTML(plan) {
    const { input } = plan;
    const prefChips = state.prefs.length
      ? state.prefs.map(name => `<span class="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] text-blue-700">${ZY.escape(name)}</span>`).join('')
      : '<span class="text-[11px] text-slate-400">未选择专业偏好</span>';
    return `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span data-status role="status" class="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
            <iconify-icon icon="@fixed:lucide:loader-circle" class="spin text-xs" aria-hidden="true"></iconify-icon>
            正在生成
          </span>
          <span class="text-xs text-slate-400">参考年份 2024</span>
          <span class="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">演示数据</span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" data-stop class="btn btn-secondary btn-sm">停止</button>
          <button type="button" data-again class="btn btn-secondary btn-sm" hidden>重新分析</button>
        </div>
      </div>

      <div class="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div class="flex flex-wrap gap-2">
          ${summaryChip('省份', ZY.escape(input.province))}
          ${summaryChip('科类', ZY.escape(input.subject))}
          ${summaryChip('分数', `${input.score} 分`)}
          ${summaryChip('位次', ZY.rankText(input.rank))}
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-1.5">${prefChips}</div>
        <p class="mt-3 border-t border-slate-200/80 pt-3 text-xs leading-6 text-slate-500">
          数据依据：2024 年${ZY.escape(input.province)}${ZY.escape(input.subject)}本科批院校投档最低分与最低位次（演示数据）；共匹配 ${plan.pool} 所院校。
        </p>
      </div>

      <div data-stream class="mt-4 space-y-4"></div>
      <div data-follow class="mt-4 rounded-xl border border-slate-200 bg-white p-4" hidden></div>`;
  }

  async function typeInto(el, text) {
    if (state.instant) {
      el.textContent = text;
      return;
    }
    el.textContent = '';
    el.classList.add('caret');
    for (let index = 0; index < text.length; index += 3) {
      if (state.stopped) {
        el.textContent = text;
        break;
      }
      el.textContent = text.slice(0, index + 3);
      await ZY.sleep(14);
    }
    el.classList.remove('caret');
  }

  function setStatus(kind) {
    const chip = panel.querySelector('[data-status]');
    if (!chip) return;
    const map = {
      streaming: { cls: 'bg-blue-50 text-blue-700', icon: 'loader-circle', spin: true, text: '正在生成' },
      done: { cls: 'bg-emerald-50 text-emerald-700', icon: 'check', spin: false, text: '已生成参考方案' },
      stopped: { cls: 'bg-amber-50 text-amber-700', icon: 'info', spin: false, text: '已停止生成' },
    };
    const item = map[kind];
    if (!item) return;
    chip.className = `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${item.cls}`;
    chip.innerHTML = `${ZY.icon(item.icon, `text-xs ${item.spin ? 'spin' : ''}`)}${item.text}`;
  }

  function followupHTML(plan) {
    return `
      <div class="flex items-center gap-2">
        <span class="grid size-7 place-items-center rounded-lg bg-blue-50 text-blue-600">${ZY.icon('message-circle', 'text-sm')}</span>
        <p class="text-sm font-medium text-slate-900">继续追问</p>
        <span class="ml-auto text-[11px] text-slate-400">多轮对话，基于本次分析</span>
      </div>
      <div data-thread class="mt-3 space-y-2.5"></div>
      <div data-suggest class="mt-3 flex flex-wrap gap-1.5"></div>
      <div class="mt-3 flex items-end gap-2">
        <textarea data-follow-input rows="1" placeholder="例如：这几所学校的专业组有什么差异？"
          aria-label="继续追问"
          class="field min-w-0 max-h-24 flex-1 resize-none py-2 text-sm"></textarea>
        <button type="button" data-follow-send class="btn btn-primary btn-sm">发送</button>
      </div>
      <p class="mt-2 text-[11px] leading-5 text-slate-400">AI 回答基于演示数据，仅供参考；请以官方信息为准。</p>`;
  }

  function bindFollowup(plan) {
    const follow = panel.querySelector('[data-follow]');
    if (!follow) return;
    follow.innerHTML = followupHTML(plan);
    follow.hidden = false;
    const input = follow.querySelector('[data-follow-input]');
    const send = follow.querySelector('[data-follow-send]');
    const thread = follow.querySelector('[data-thread]');
    const suggest = follow.querySelector('[data-suggest]');

    ['这几所学校的专业组有什么差异？', '冲的院校该怎么准备？', '按城市帮我再看一遍'].forEach((question) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip chip-sm';
      chip.textContent = question;
      chip.addEventListener('click', () => ask(question));
      suggest.append(chip);
    });

    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = `${Math.min(input.scrollHeight, 96)}px`;
    });
    input.addEventListener('keydown', (event) => {
      if (event.isComposing) return;
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        send.click();
      }
    });

    async function ask(question) {
      const text = String(question || '').trim();
      if (!text || state.followBusy) return;
      state.followBusy = true;
      send.disabled = true;
      input.value = '';
      input.style.height = 'auto';

      const userNode = document.createElement('div');
      userNode.className = 'flex justify-end';
      userNode.innerHTML = '<div class="max-w-[85%] rounded-xl rounded-tr-sm bg-blue-600 px-3 py-2 text-xs leading-6 text-white"></div>';
      userNode.firstElementChild.textContent = text;
      thread.append(userNode);

      const answerNode = document.createElement('div');
      answerNode.className = 'rounded-xl rounded-tl-sm border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs leading-6 text-slate-700';
      thread.append(answerNode);
      thread.scrollIntoView({ block: 'nearest' });

      await ZY.sleep(420);
      const answer = ZY.answer(text, {
        schools: plan.groups.flatMap(group => group.items.map(item => item.school)),
        province: plan.input.province,
        subject: plan.input.subject,
        rank: plan.input.rank,
      });
      await ZY.streamText(answerNode, answer, { delay: 10, chunk: 3 });
      state.followBusy = false;
      send.disabled = false;
      input.focus();
    }

    send.addEventListener('click', () => ask(input.value));
  }

  async function stream(plan, run) {
    const streamHost = panel.querySelector('[data-stream]');
    const blocks = [];

    const diagnosis = document.createElement('div');
    diagnosis.className = 'rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3.5 text-sm leading-7 text-slate-700';
    streamHost.append(diagnosis);
    blocks.push({ type: 'text', el: diagnosis, text: diagnosisText(plan) });

    const legend = document.createElement('div');
    legend.innerHTML = legendHTML(plan.groups);
    legend.hidden = true;
    streamHost.append(legend);
    blocks.push({ type: 'node', el: legend });

    plan.groups.forEach((group) => {
      const wrap = document.createElement('div');
      wrap.hidden = true;
      wrap.innerHTML = groupSectionHTML(group, plan.input);
      streamHost.append(wrap);
      blocks.push({ type: 'node', el: wrap });
    });

    const conclusion = document.createElement('div');
    conclusion.className = 'rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-7 text-slate-700';
    streamHost.append(conclusion);
    blocks.push({ type: 'text', el: conclusion, text: conclusionText(plan) });

    const note = document.createElement('div');
    note.className = 'flex flex-col gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-6 text-amber-800';
    note.innerHTML = `<p class="font-medium">分析说明</p><p>本结果按院校最低位次做区间分组，不展示录取概率。请以各省教育考试院公布的招生计划、投档规则和院校招生章程为准。</p>`;
    note.hidden = true;
    streamHost.append(note);
    blocks.push({ type: 'node', el: note });

    for (const block of blocks) {
      if (run !== state.runId) return;
      if (state.stopped) break;
      if (block.type === 'text') {
        await typeInto(block.el, block.text);
      } else {
        block.el.hidden = false;
        block.el.classList.add('fade-up');
        if (!state.instant) await ZY.sleep(210);
      }
    }
    if (run !== state.runId) return;

    if (state.stopped) {
      const stoppedNote = document.createElement('p');
      stoppedNote.className = 'rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700';
      stoppedNote.textContent = '生成已停止，未展示的内容不会继续生成。可以重新分析，或在下方直接追问。';
      streamHost.append(stoppedNote);
      setStatus('stopped');
    } else {
      setStatus('done');
    }
    panel.querySelector('[data-stop]')?.setAttribute('hidden', '');
    const again = panel.querySelector('[data-again]');
    if (again) again.hidden = false;
    state.status = state.stopped ? 'stopped' : 'done';
    if (!state.instant) {
      generateBtn.disabled = false;
      generateBtn.innerHTML = `${ZY.icon('sparkles', 'text-sm')}重新生成分析`;
    }
    bindFollowup(plan);
  }

  function renderLoading() {
    window.clearInterval(state.loadingTimer);
    const steps = ['正在检索院校投档数据…', '正在比对你的位次…', '正在生成冲稳保分组…'];
    let index = 0;
    panel.innerHTML = `
      <div class="flex min-h-[520px] flex-col items-center justify-center px-4 text-center">
        <span class="grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-600">
          <iconify-icon icon="@fixed:lucide:loader-circle" class="spin text-xl" aria-hidden="true"></iconify-icon>
        </span>
        <p class="mt-4 text-sm font-medium text-slate-900">正在生成冲稳保分析</p>
        <p data-step-text class="mt-1 text-xs text-slate-500">正在检索院校投档数据…</p>
        <div class="mt-6 w-full max-w-sm space-y-2.5">
          <div class="skeleton h-3 w-3/4"></div>
          <div class="skeleton h-3 w-full"></div>
          <div class="skeleton h-3 w-5/6"></div>
          <div class="skeleton mt-4 h-20 w-full rounded-xl"></div>
          <div class="skeleton h-20 w-full rounded-xl"></div>
        </div>
      </div>`;
    state.loadingTimer = window.setInterval(() => {
      index = (index + 1) % steps.length;
      const node = panel.querySelector('[data-step-text]');
      if (node) node.textContent = steps[index];
    }, 760);
  }

  function renderIdle() {
    window.clearInterval(state.loadingTimer);
    panel.innerHTML = `
      <div class="flex min-h-[520px] flex-col items-center justify-center px-5 text-center">
        <span class="grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">${ZY.icon('sparkles', 'text-2xl')}</span>
        <h2 class="mt-4 text-base font-semibold text-slate-900">填写左侧信息，生成冲稳保参考清单</h2>
        <p class="mt-2 max-w-sm text-xs leading-6 text-slate-500">分析会给出冲、稳、保三组院校，并标明参考年份、数据依据与推荐理由。</p>
        <ul class="mt-5 space-y-2 text-left text-xs text-slate-600">
          <li class="flex items-start gap-2">${ZY.icon('check', 'mt-0.5 text-sm text-emerald-600')}按你的位次分组，不展示录取概率</li>
          <li class="flex items-start gap-2">${ZY.icon('check', 'mt-0.5 text-sm text-emerald-600')}支持停止生成、重新分析和继续追问</li>
          <li class="flex items-start gap-2">${ZY.icon('check', 'mt-0.5 text-sm text-emerald-600')}数据缺失时显示“暂无数据”</li>
        </ul>
        <a href="scores.html" class="btn btn-secondary btn-sm mt-6">先查院校分数</a>
      </div>`;
  }

  function renderEmptyResult(forced) {
    window.clearInterval(state.loadingTimer);
    panel.innerHTML = `
      <div class="flex min-h-[520px] flex-col items-center justify-center px-5 text-center">
        <span class="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">${ZY.icon('search', 'text-2xl')}</span>
        <h2 class="mt-4 text-base font-semibold text-slate-900">没有匹配到可参考的院校</h2>
        <p class="mt-2 max-w-sm text-xs leading-6 text-slate-500">${forced ? '当前条件下没有可用的演示数据。' : '当前省份、科类下暂无可参考的院校分数数据，可以更换省份或科类后重试。'}</p>
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" data-fix class="btn btn-primary btn-sm">调整条件</button>
          <button type="button" data-again class="btn btn-secondary btn-sm">重新分析</button>
        </div>
      </div>`;
    panel.querySelector('[data-fix]')?.addEventListener('click', () => {
      provinceSel.focus();
      ZY.toast('请调整省份或科类后重新生成', 'info');
    });
    bindAgain();
  }

  function renderError() {
    window.clearInterval(state.loadingTimer);
    panel.innerHTML = `
      <div class="flex min-h-[520px] flex-col items-center justify-center px-5 text-center">
        <span class="grid size-14 place-items-center rounded-2xl bg-red-50 text-red-600">${ZY.icon('circle-alert', 'text-2xl')}</span>
        <h2 class="mt-4 text-base font-semibold text-slate-900">分析生成失败</h2>
        <p class="mt-2 max-w-sm text-xs leading-6 text-slate-500">请求超时或数据服务暂时不可用，已填写的考生信息仍会保留。</p>
        <button type="button" data-retry class="btn btn-secondary btn-sm mt-5">
          ${ZY.icon('refresh-cw', 'text-sm')}重新生成
        </button>
      </div>`;
    panel.querySelector('[data-retry]')?.addEventListener('click', () => startGeneration());
  }

  function bindAgain() {
    panel.querySelectorAll('[data-again]').forEach((button) => {
      button.addEventListener('click', () => startGeneration());
    });
  }

  function bindResultControls() {
    panel.querySelector('[data-stop]')?.addEventListener('click', () => {
      if (state.status !== 'streaming') return;
      state.stopped = true;
      setStatus('stopped');
      ZY.toast('已停止生成', 'info');
    });
    bindAgain();
  }

  /* ---------------- generation ---------------- */
  async function startGeneration() {
    if (state.status === 'loading' || state.status === 'streaming') return;
    if (!validate()) return;
    const input = readInput();
    state.runId += 1;
    const run = state.runId;
    state.stopped = false;
    state.thread = [];
    state.followBusy = false;
    state.status = 'loading';
    generateBtn.disabled = true;
    generateBtn.innerHTML = `${ZY.icon('loader-circle', 'text-sm spin')}正在分析…`;
    renderLoading();
    if (window.matchMedia('(max-width: 1023px)').matches) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    await ZY.sleep(1150);
    if (run !== state.runId) return;

    const plan = buildPlan(input);
    if (!plan) {
      state.status = 'empty';
      generateBtn.disabled = false;
      generateBtn.innerHTML = `${ZY.icon('sparkles', 'text-sm')}生成冲稳保分析`;
      renderEmptyResult(false);
      return;
    }

    window.clearInterval(state.loadingTimer);
    state.plan = plan;
    state.status = 'streaming';
    panel.innerHTML = resultShellHTML(plan);
    bindResultControls();
    await stream(plan, run);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    startGeneration();
  });

  ZY.setDemoStates([
    { value: 'default', label: '默认' },
    { value: 'loading', label: '生成中' },
    { value: 'empty', label: '无数据' },
    { value: 'error', label: '失败' },
  ], (mode) => {
    state.runId += 1;
    state.status = mode === 'default' ? 'idle' : mode;
    generateBtn.disabled = false;
    generateBtn.innerHTML = `${ZY.icon('sparkles', 'text-sm')}生成冲稳保分析`;
    if (mode === 'loading') renderLoading();
    else if (mode === 'empty') renderEmptyResult(true);
    else if (mode === 'error') renderError();
    else renderIdle();
  });

  renderIdle();

  /* 演示入口：analysis.html?demo=1 */
  const params = new URLSearchParams(location.search);
  if (params.get('demo') === '1') {
    provinceSel.value = '河北';
    subjectSel.value = '物理类';
    scoreInput.value = '620';
    rankInput.value = '11500';
    document.querySelectorAll('#prefs .chip').forEach((chip) => {
      if (chip.textContent === '计算机类') chip.click();
    });
    document.querySelectorAll('#concerns .chip').forEach((chip) => {
      if (chip.textContent === '就业前景') chip.click();
    });
    if (ZY.isOverview()) {
      state.instant = true;
      const plan = buildPlan(readInput());
      if (plan) {
        state.plan = plan;
        state.status = 'streaming';
        panel.innerHTML = resultShellHTML(plan);
        bindResultControls();
        stream(plan, state.runId);
      }
    } else {
      window.setTimeout(() => startGeneration(), 320);
    }
  }
})();
