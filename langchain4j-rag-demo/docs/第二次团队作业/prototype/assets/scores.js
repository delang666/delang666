(function () {
  'use strict';

  const ZY = window.ZY;
  const results = document.getElementById('results');
  const pagination = document.getElementById('pagination');
  const countEl = document.getElementById('result-count');
  const subEl = document.getElementById('result-sub');
  const form = document.getElementById('filter-form');
  const qInput = document.getElementById('q');
  const provinceSel = document.getElementById('province');
  const subjectSel = document.getElementById('subject');
  const regionSel = document.getElementById('region');
  const typeSel = document.getElementById('type');

  const params = new URLSearchParams(location.search);
  const state = {
    q: params.get('q') || '',
    province: ZY.provinces.includes(params.get('province')) ? params.get('province') : '河北',
    subject: ZY.subjects.includes(params.get('subject')) ? params.get('subject') : '物理类',
    region: '',
    type: '',
    page: 1,
    pageSize: 6,
    mode: 'ready',
  };

  let requestId = 0;
  let modal = { school: null, year: 2024, q: '', timer: 0, opener: null };

  /* ---------------- filters ---------------- */
  function fillSelect(select, items, placeholder) {
    const all = document.createElement('option');
    all.value = '';
    all.textContent = placeholder;
    select.append(all);
    items.forEach((item) => {
      const option = document.createElement('option');
      option.value = item;
      option.textContent = item;
      select.append(option);
    });
  }

  fillSelect(provinceSel, ZY.provinces, '全部省份');
  ZY.subjects.forEach((name) => {
    subjectSel.append(new Option(name, name));
  });
  fillSelect(regionSel, ZY.regions, '全部地区');
  fillSelect(typeSel, ZY.types, '全部类型');

  provinceSel.value = state.province;
  subjectSel.value = state.subject;
  qInput.value = state.q;

  function readForm() {
    state.q = qInput.value.trim();
    state.province = provinceSel.value;
    state.subject = subjectSel.value || '物理类';
    state.region = regionSel.value;
    state.type = typeSel.value;
  }

  /* ---------------- data ---------------- */
  function getRows() {
    const keyword = state.q.toLowerCase();
    return ZY.schools
      .filter((school) => {
        if (state.province && !school.provinces.includes(state.province)) return false;
        if (state.region && school.region !== state.region) return false;
        if (state.type && school.type !== state.type) return false;
        if (keyword) {
          const haystack = [school.name, school.city, school.type, ...school.majors.map(major => major.name)].join(' ').toLowerCase();
          if (!haystack.includes(keyword)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const left = ZY.yearScore(a, state.subject, 2024);
        const right = ZY.yearScore(b, state.subject, 2024);
        if (!left && !right) return a.name.localeCompare(b.name, 'zh-Hans-CN');
        if (!left) return 1;
        if (!right) return -1;
        if (right.min !== left.min) return right.min - left.min;
        return left.rank - right.rank;
      });
  }

  /* ---------------- views ---------------- */
  function skeletonTable() {
    const row = `
      <tr class="border-t border-slate-100">
        <td class="px-4 py-4"><div class="skeleton h-3.5 w-28"></div><div class="skeleton mt-2 h-2.5 w-20"></div></td>
        <td class="px-4 py-4"><div class="skeleton h-3 w-10"></div></td>
        <td class="px-4 py-4"><div class="skeleton h-3 w-10"></div></td>
        <td class="px-4 py-4"><div class="ml-auto skeleton h-3.5 w-10"></div></td>
        <td class="px-4 py-4"><div class="ml-auto skeleton h-3.5 w-14"></div></td>
        <td class="px-4 py-4"><div class="ml-auto skeleton h-3 w-12"></div></td>
      </tr>`;
    return `
      <div class="overflow-x-auto rounded-xl border border-slate-200" aria-busy="true" aria-label="正在加载院校数据">
        <table class="w-full min-w-[720px] text-sm">
          <thead class="bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th class="px-4 py-3 text-left">院校名称</th>
              <th class="px-4 py-3 text-left">地区</th>
              <th class="px-4 py-3 text-left">类型</th>
              <th class="px-4 py-3 text-right">${state.subject}最低分</th>
              <th class="px-4 py-3 text-right">${state.subject}最低位次</th>
              <th class="px-4 py-3 text-right">分专业</th>
            </tr>
          </thead>
          <tbody>${row.repeat(6)}</tbody>
        </table>
      </div>
      <p class="mt-2 flex items-center justify-center gap-1.5 text-xs text-slate-500">
        <iconify-icon icon="@fixed:lucide:loader-circle" class="spin text-sm text-blue-600" aria-hidden="true"></iconify-icon>
        正在加载院校数据…
      </p>`;
  }

  function tableHTML(rows) {
    const body = rows.map((school) => {
      const score = ZY.yearScore(school, state.subject, 2024);
      const tags = school.tags.map(tag => `<span class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">${ZY.escape(tag)}</span>`).join('');
      return `
        <tr class="group cursor-pointer border-t border-slate-100 transition hover:bg-blue-50/40" data-open="${school.id}">
          <td class="px-4 py-3.5">
            <button type="button" data-open="${school.id}" class="rounded text-left text-sm font-medium text-slate-900 hover:underline group-hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">${ZY.escape(school.name)}</button>
            <div class="mt-1 flex flex-wrap items-center gap-1">
              ${tags}
              <span class="text-[10px] text-slate-400">${ZY.escape(school.nature)} · ${ZY.escape(school.batch)}</span>
            </div>
          </td>
          <td class="px-4 py-3.5 text-sm text-slate-600">${ZY.escape(school.city)}</td>
          <td class="px-4 py-3.5 text-sm text-slate-600">${ZY.escape(school.type)}</td>
          <td class="px-4 py-3.5 text-right text-sm font-semibold text-slate-900 tnum">${ZY.scoreText(score ? score.min : null)}</td>
          <td class="px-4 py-3.5 text-right text-sm text-slate-600 tnum">${ZY.rankText(score ? score.rank : null)}</td>
          <td class="px-4 py-3.5 text-right">
            <button type="button" data-open="${school.id}" class="rounded text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">查看专业</button>
          </td>
        </tr>`;
    }).join('');

    return `
      <div class="overflow-x-auto rounded-xl border border-slate-200">
        <table class="w-full min-w-[720px] text-sm">
          <thead class="bg-slate-50 text-xs font-medium text-slate-500">
            <tr>
              <th scope="col" class="px-4 py-3 text-left">院校名称</th>
              <th scope="col" class="px-4 py-3 text-left">地区</th>
              <th scope="col" class="px-4 py-3 text-left">类型</th>
              <th scope="col" class="px-4 py-3 text-right">${state.subject}最低分</th>
              <th scope="col" class="px-4 py-3 text-right">${state.subject}最低位次</th>
              <th scope="col" class="px-4 py-3 text-right">分专业</th>
            </tr>
          </thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
  }

  function emptyHTML(forced) {
    return `
      <div class="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
        <span class="mx-auto grid size-12 place-items-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200">
          <iconify-icon icon="@fixed:lucide:search" class="text-xl" aria-hidden="true"></iconify-icon>
        </span>
        <p class="mt-3 text-sm font-medium text-slate-800">${forced ? '暂无院校数据' : '没有符合条件的院校'}</p>
        <p class="mt-1 text-xs leading-6 text-slate-500">${forced ? '当前筛选下没有可展示的演示数据。' : '可以放宽地区、院校类型，或更换关键词后再查。'}</p>
        <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button type="button" data-reset class="btn btn-primary btn-sm">清除筛选条件</button>
          <a href="analysis.html" class="btn btn-secondary btn-sm">改用 AI 分析</a>
        </div>
      </div>`;
  }

  function errorHTML() {
    return `
      <div class="rounded-xl border border-red-200 bg-red-50/60 px-6 py-14 text-center">
        <span class="mx-auto grid size-12 place-items-center rounded-xl bg-white text-red-600 ring-1 ring-red-200">
          <iconify-icon icon="@fixed:lucide:circle-alert" class="text-xl" aria-hidden="true"></iconify-icon>
        </span>
        <p class="mt-3 text-sm font-medium text-red-900">院校数据加载失败</p>
        <p class="mt-1 text-xs leading-6 text-red-700/80">网络或数据服务暂时不可用，筛选条件已保留，请重试。</p>
        <button type="button" data-retry class="btn btn-secondary btn-sm mt-4">
          <iconify-icon icon="@fixed:lucide:refresh-cw" class="text-sm" aria-hidden="true"></iconify-icon>
          重新加载
        </button>
      </div>`;
  }

  function paginationHTML(total, totalPages) {
    if (total === 0) return '';
    const buttons = [];
    buttons.push(`
      <button type="button" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}
        class="grid size-8 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="上一页">
        <iconify-icon icon="@fixed:lucide:chevron-right" class="rotate-180 text-sm" aria-hidden="true"></iconify-icon>
      </button>`);
    for (let page = 1; page <= totalPages; page += 1) {
      const active = page === state.page;
      buttons.push(`
        <button type="button" data-page="${page}" aria-label="第 ${page} 页" ${active ? 'aria-current="page"' : ''}
          class="tnum grid size-8 place-items-center rounded-lg border text-xs transition ${active ? 'border-blue-600 bg-blue-600 font-medium text-white' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}">${page}</button>`);
    }
    buttons.push(`
      <button type="button" data-page="${state.page + 1}" ${state.page === totalPages ? 'disabled' : ''}
        class="grid size-8 place-items-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="下一页">
        <iconify-icon icon="@fixed:lucide:chevron-right" class="text-sm" aria-hidden="true"></iconify-icon>
      </button>`);

    return `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-xs text-slate-500">共 ${total} 所院校 · 每页 ${state.pageSize} 条 · 第 ${state.page} / ${totalPages} 页</p>
        <div class="flex items-center gap-1">${buttons.join('')}</div>
      </div>`;
  }

  function render() {
    const currentProvince = state.province || '全部省份';
    const currentSubject = state.subject || '物理类';
    subEl.textContent = `${currentProvince} · ${currentSubject} · 2024 年本科批（演示数据）`;

    if (state.mode === 'loading') {
      results.innerHTML = skeletonTable();
      pagination.innerHTML = '';
      countEl.textContent = '';
      return;
    }
    if (state.mode === 'error') {
      results.innerHTML = errorHTML();
      pagination.innerHTML = '';
      countEl.textContent = '';
      results.querySelector('[data-retry]')?.addEventListener('click', () => {
        load();
        ZY.toast('正在重新加载院校数据');
      });
      return;
    }
    if (state.mode === 'empty') {
      results.innerHTML = emptyHTML(true);
      pagination.innerHTML = '';
      countEl.textContent = '';
      bindEmpty();
      return;
    }

    const rows = getRows();
    if (!rows.length) {
      results.innerHTML = emptyHTML(false);
      pagination.innerHTML = '';
      countEl.textContent = '';
      bindEmpty();
      return;
    }

    const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const pageRows = rows.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);
    countEl.textContent = `共 ${rows.length} 所`;
    results.innerHTML = tableHTML(pageRows);
    pagination.innerHTML = paginationHTML(rows.length, totalPages);

    results.querySelectorAll('[data-open]').forEach((node) => {
      node.addEventListener('click', (event) => {
        event.stopPropagation();
        openModal(node.dataset.open);
      });
    });
    pagination.querySelectorAll('[data-page]').forEach((button) => {
      button.addEventListener('click', () => {
        const page = Number(button.dataset.page);
        if (!page || page === state.page) return;
        state.page = page;
        render();
        document.getElementById('result-title')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    });
  }

  function bindEmpty() {
    results.querySelector('[data-reset]')?.addEventListener('click', resetFilters);
    results.querySelector('[data-retry]')?.addEventListener('click', load);
  }

  function showLoading() {
    state.mode = 'loading';
    render();
  }

  function load() {
    const id = ++requestId;
    showLoading();
    window.setTimeout(() => {
      if (id !== requestId) return;
      state.mode = 'ready';
      render();
    }, 420);
  }

  function resetFilters() {
    qInput.value = '';
    provinceSel.value = '河北';
    subjectSel.value = '物理类';
    regionSel.value = '';
    typeSel.value = '';
    state.q = '';
    state.province = '河北';
    state.subject = '物理类';
    state.region = '';
    state.type = '';
    state.page = 1;
    load();
    ZY.toast('已重置筛选条件', 'success');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    readForm();
    state.page = 1;
    load();
  });

  [provinceSel, subjectSel, regionSel, typeSel].forEach((select) => {
    select.addEventListener('change', () => {
      readForm();
      state.page = 1;
      load();
    });
  });

  document.getElementById('reset').addEventListener('click', resetFilters);

  /* ---------------- modal ---------------- */
  const modalEl = document.getElementById('major-modal');
  const tabsEl = document.getElementById('major-tabs');
  const metaEl = document.getElementById('major-meta');
  const bodyEl = document.getElementById('major-body');
  const noteEl = document.getElementById('major-note');
  const majorQ = document.getElementById('major-q');

  function metaCell(label, value) {
    return `
      <div class="bg-white px-4 py-3">
        <p class="text-[11px] text-slate-500">${label}</p>
        <p class="tnum mt-1 text-sm font-semibold text-slate-900">${value}</p>
      </div>`;
  }

  function renderModalHead() {
    const school = modal.school;
    if (!school) return;
    const yearScore = ZY.yearScore(school, state.subject, modal.year);
    document.getElementById('major-title').textContent = school.name;
    document.getElementById('major-sub').innerHTML = `${ZY.escape(school.city)} · ${ZY.escape(school.type)} · ${school.tags.map(tag => ZY.escape(tag)).join(' / ')} · 演示数据`;
    metaEl.innerHTML = [
      metaCell('生源省份', ZY.escape(state.province || '全部')),
      metaCell('科类', ZY.escape(state.subject)),
      metaCell(`${modal.year} 最低分`, ZY.scoreText(yearScore ? yearScore.min : null)),
      metaCell(`${modal.year} 最低位次`, ZY.rankText(yearScore ? yearScore.rank : null)),
    ].join('');
    tabsEl.innerHTML = ZY.years.map((year) => {
      const active = year === modal.year;
      return `<button type="button" role="tab" aria-selected="${active}" data-year="${year}"
        class="rounded-md px-3 py-1.5 text-xs font-medium transition ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}">${year} 年</button>`;
    }).join('');
    tabsEl.querySelectorAll('[data-year]').forEach((button) => {
      button.addEventListener('click', () => {
        const year = Number(button.dataset.year);
        if (year === modal.year) return;
        modal.year = year;
        renderModalHead();
        renderMajorBody(true);
      });
    });
    noteEl.textContent = `参考年份 ${modal.year} · 专业分数为演示数据，不同省份、科类与专业组存在差异，请以院校官方信息为准。`;
  }

  function renderMajorBody(withLoading) {
    window.clearTimeout(modal.timer);
    if (withLoading) {
      bodyEl.innerHTML = `
        <div class="px-5 py-4" aria-busy="true">
          ${Array.from({ length: 4 }, () => '<div class="skeleton mb-2.5 h-4 w-full"></div>').join('')}
        </div>`;
      modal.timer = window.setTimeout(() => renderMajorBody(false), 240);
      return;
    }
    const school = modal.school;
    if (!school) return;
    const keyword = modal.q.trim();
    const majors = school.majors.filter(major => !keyword || major.name.includes(keyword));
    if (!majors.length) {
      bodyEl.innerHTML = `
        <div class="px-5 py-12 text-center">
          <p class="text-sm font-medium text-slate-800">未找到匹配专业</p>
          <p class="mt-1 text-xs text-slate-500">可以换一个关键词，或清空搜索查看全部专业。</p>
          <button type="button" data-clear-major class="btn btn-secondary btn-sm mt-4">清空搜索</button>
        </div>`;
      bodyEl.querySelector('[data-clear-major]').addEventListener('click', () => {
        modal.q = '';
        majorQ.value = '';
        renderMajorBody(false);
      });
      return;
    }
    const rows = majors.map((major) => {
      const score = major.scores ? major.scores.find(item => item.year === modal.year) : null;
      const missing = '<span class="text-slate-400">暂无数据</span>';
      return `
        <tr class="border-t border-slate-100">
          <td class="px-5 py-3">
            <p class="text-sm font-medium text-slate-900">${ZY.escape(major.name)}</p>
            <p class="mt-0.5 text-[11px] text-slate-500">${ZY.escape(major.group)}</p>
          </td>
          <td class="px-5 py-3 text-xs text-slate-600">${ZY.escape(major.req)}</td>
          <td class="px-5 py-3 text-xs text-slate-600">${ZY.escape(school.batch)}</td>
          <td class="px-5 py-3 text-right text-sm font-medium text-slate-900 tnum">${score ? ZY.scoreText(score.min) : missing}</td>
          <td class="px-5 py-3 text-right text-sm text-slate-600 tnum">${score ? ZY.rankText(score.rank) : missing}</td>
        </tr>`;
    }).join('');

    bodyEl.innerHTML = `
      <table class="w-full min-w-[520px] text-sm">
        <thead class="sticky top-0 bg-slate-50 text-xs font-medium text-slate-500">
          <tr>
            <th scope="col" class="px-5 py-2.5 text-left">专业名称</th>
            <th scope="col" class="px-5 py-2.5 text-left">选科要求</th>
            <th scope="col" class="px-5 py-2.5 text-left">批次</th>
            <th scope="col" class="px-5 py-2.5 text-right">最低分</th>
            <th scope="col" class="px-5 py-2.5 text-right">最低位次</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="border-t border-slate-100 px-5 py-2.5 text-[11px] text-slate-400">共 ${majors.length} 个专业，按院校公布的专业组顺序展示。</p>`;
  }

  function openModal(id) {
    const school = ZY.schoolById(id);
    if (!school) return;
    modal.school = school;
    modal.year = 2024;
    modal.q = '';
    majorQ.value = '';
    modal.opener = document.activeElement;
    renderModalHead();
    renderMajorBody(true);
    modalEl.classList.remove('hidden');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    document.getElementById('major-close').focus();
    try {
      const url = new URL(location.href);
      url.searchParams.set('school', id);
      history.replaceState({}, '', url);
    } catch {
      /* 直接以文件方式打开时不支持改写地址栏，忽略即可 */
    }
  }

  function closeModal() {
    if (modalEl.classList.contains('hidden')) return;
    modalEl.classList.add('hidden');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    window.clearTimeout(modal.timer);
    try {
      const url = new URL(location.href);
      url.searchParams.delete('school');
      history.replaceState({}, '', url);
    } catch {
      /* 同上 */
    }
    if (modal.opener && typeof modal.opener.focus === 'function') modal.opener.focus();
  }

  modalEl.querySelectorAll('[data-modal-close]').forEach((node) => node.addEventListener('click', closeModal));
  document.getElementById('major-close').addEventListener('click', closeModal);
  majorQ.addEventListener('input', () => {
    modal.q = majorQ.value;
    renderMajorBody(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
  });

  /* ---------------- demo states ---------------- */
  ZY.setDemoStates([
    { value: 'default', label: '默认' },
    { value: 'loading', label: '加载中' },
    { value: 'empty', label: '无数据' },
    { value: 'error', label: '加载失败' },
  ], (mode) => {
    if (mode === 'default') {
      load();
      return;
    }
    requestId += 1;
    state.mode = mode;
    render();
  });

  /* ---------------- init ---------------- */
  const initialSchool = params.get('school');
  load();
  if (initialSchool) {
    window.setTimeout(() => openModal(initialSchool), 460);
  }
})();
