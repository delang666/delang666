(function () {
  'use strict';

  const ZY = window.ZY;
  const grid = document.getElementById('hot-grid');
  const form = document.getElementById('home-search');
  const input = document.getElementById('home-q');
  const REF = { province: '河北', subject: '物理类', year: 2024 };

  const skeletonCard = () => `
    <div class="rounded-xl border border-slate-200 bg-white p-5">
      <div class="skeleton h-4 w-28"></div>
      <div class="skeleton mt-2.5 h-3 w-40"></div>
      <div class="skeleton mt-4 h-16 w-full rounded-lg"></div>
      <div class="mt-4 flex items-center justify-between">
        <div class="skeleton h-3 w-24"></div>
        <div class="skeleton h-3 w-16"></div>
      </div>
    </div>`;

  function hotCard(school) {
    const score = ZY.yearScore(school, REF.subject, REF.year);
    const tags = school.tags.slice(0, 2).map(tag => `<span class="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">${ZY.escape(tag)}</span>`).join('');
    return `
      <article class="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-md">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <h3 class="truncate text-[15px] font-semibold text-slate-900">${ZY.escape(school.name)}</h3>
            <p class="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <iconify-icon icon="@fixed:lucide:map-pin" class="text-xs text-slate-400" aria-hidden="true"></iconify-icon>
              ${ZY.escape(school.city)} · ${ZY.escape(school.type)} · ${ZY.escape(school.nature)}
            </p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">${tags}</div>
        </div>
        <div class="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
          <div>
            <p class="text-[10px] text-slate-500">2024 最低分</p>
            <p class="tnum mt-0.5 text-base font-semibold text-slate-900">${ZY.scoreText(score ? score.min : null)}</p>
          </div>
          <div>
            <p class="text-[10px] text-slate-500">2024 最低位次</p>
            <p class="tnum mt-0.5 text-base font-semibold text-slate-900">${ZY.rankText(score ? score.rank : null)}</p>
          </div>
        </div>
        <div class="mt-4 flex items-center justify-between gap-2 pt-0.5">
          <span class="text-[11px] text-slate-400">${REF.province} · ${REF.subject} · 演示</span>
          <a href="scores.html?school=${encodeURIComponent(school.id)}" class="inline-flex items-center gap-1 rounded text-xs font-medium text-blue-700 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            查看专业
            <iconify-icon icon="@fixed:lucide:arrow-right" class="text-xs" aria-hidden="true"></iconify-icon>
          </a>
        </div>
      </article>`;
  }

  function loadingView() {
    grid.innerHTML = Array.from({ length: 6 }, skeletonCard).join('');
  }

  function emptyView() {
    grid.innerHTML = `
      <div class="col-span-full rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-12 text-center">
        <span class="mx-auto grid size-12 place-items-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200">
          <iconify-icon icon="@fixed:lucide:chart-column" class="text-xl" aria-hidden="true"></iconify-icon>
        </span>
        <p class="mt-3 text-sm font-medium text-slate-800">暂无热门院校数据</p>
        <p class="mt-1 text-xs text-slate-500">演示数据尚未加载，可以先去查院校分数。</p>
        <button type="button" data-retry class="btn btn-secondary btn-sm mt-4">重新加载</button>
      </div>`;
    grid.querySelector('[data-retry]').addEventListener('click', () => load());
  }

  function errorView() {
    grid.innerHTML = `
      <div class="col-span-full rounded-xl border border-red-200 bg-red-50/60 px-6 py-12 text-center">
        <span class="mx-auto grid size-12 place-items-center rounded-xl bg-white text-red-600 ring-1 ring-red-200">
          <iconify-icon icon="@fixed:lucide:circle-alert" class="text-xl" aria-hidden="true"></iconify-icon>
        </span>
        <p class="mt-3 text-sm font-medium text-red-900">热门院校加载失败</p>
        <p class="mt-1 text-xs text-red-700/80">网络或数据服务暂时不可用，请稍后重试。</p>
        <button type="button" data-retry class="btn btn-secondary btn-sm mt-4">
          <iconify-icon icon="@fixed:lucide:refresh-cw" class="text-sm" aria-hidden="true"></iconify-icon>
          重试
        </button>
      </div>`;
    grid.querySelector('[data-retry]').addEventListener('click', () => {
      load();
      ZY.toast('正在重新加载热门院校', 'info');
    });
  }

  function readyView() {
    const schools = ZY.hotIds.map(id => ZY.schoolById(id)).filter(Boolean);
    if (!schools.length) {
      emptyView();
      return;
    }
    grid.innerHTML = schools.map(hotCard).join('');
  }

  function load() {
    loadingView();
    window.clearTimeout(load.timer);
    load.timer = window.setTimeout(() => {
      try {
        readyView();
      } catch (error) {
        console.error(error);
        errorView();
      }
    }, 420);
  }

  ZY.setDemoStates([
    { value: 'default', label: '默认' },
    { value: 'loading', label: '加载中' },
    { value: 'empty', label: '无数据' },
    { value: 'error', label: '加载失败' },
  ], (state) => {
    window.clearTimeout(load.timer);
    if (state === 'loading') loadingView();
    else if (state === 'empty') emptyView();
    else if (state === 'error') errorView();
    else load();
  });

  load();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const keyword = input.value.trim();
    if (!keyword) {
      ZY.toast('请输入院校或专业关键词', 'error');
      input.focus();
      return;
    }
    location.href = `scores.html?q=${encodeURIComponent(keyword)}`;
  });

  ZY.$$('[data-hot-search]').forEach((button) => {
    button.addEventListener('click', () => {
      input.value = button.dataset.hotSearch;
      location.href = `scores.html?q=${encodeURIComponent(button.dataset.hotSearch)}`;
    });
  });
})();
