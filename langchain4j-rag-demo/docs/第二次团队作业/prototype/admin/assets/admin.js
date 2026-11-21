window.ADMIN = window.ADMIN || {};
(function () {
  'use strict';

  const ADMIN = window.ADMIN;
  const SESSION_KEY = 'zy.admin.session';
  const isOverview = new URLSearchParams(location.search).get('__prototype_view') === 'overview';

  /* ---------------- icons ---------------- */
  (() => {
    if (window.fixedLucideReady) return;
    window.fixedLucideReady = (async () => {
      const response = await fetch('https://registry.npmmirror.com/@iconify-json/lucide/1.2.147/files/icons.json');
      if (!response.ok) throw new Error('Icon data unavailable');
      const collection = await response.json();
      if (collection.prefix !== 'lucide' || !collection.icons) {
        throw new Error('Invalid icon data');
      }
      if (customElements.get('iconify-icon')) {
        throw new Error('Reuse the existing icon integration');
      }
      window.IconifyPreload = [{ ...collection, provider: 'fixed' }];
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://registry.npmmirror.com/iconify-icon/3.0.4/files/dist/iconify-icon.min.js';
        script.onload = resolve;
        script.onerror = () => reject(new Error('Icon component unavailable'));
        document.head.append(script);
      });
      const component = customElements.get('iconify-icon');
      if (!component?.iconLoaded('@fixed:lucide:house')) {
        throw new Error('Icon data was not registered');
      }
      document.documentElement.dataset.icons = 'ready';
      return component;
    })();
    window.fixedLucideReady.catch((error) => {
      document.documentElement.dataset.icons = 'unavailable';
      console.error(error);
    });
  })();

  /* ---------------- helpers ---------------- */
  ADMIN.$ = (selector, root = document) => root.querySelector(selector);
  ADMIN.$$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  ADMIN.sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  ADMIN.isOverview = () => isOverview;
  ADMIN.icon = (name, cls = 'text-base') => `<iconify-icon icon="@fixed:lucide:${name}" class="${cls}" aria-hidden="true"></iconify-icon>`;
  ADMIN.escape = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  ADMIN.number = value => Number(value).toLocaleString('zh-CN');

  ADMIN.toast = function (message, tone = 'info') {
    const host = document.getElementById('toast-root');
    if (!host) return;
    const toneMap = {
      info: 'border-slate-200 bg-white text-slate-700',
      success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      error: 'border-red-200 bg-red-50 text-red-700',
      warning: 'border-amber-200 bg-amber-50 text-amber-800',
    };
    const el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.className = `pointer-events-none flex max-w-[86vw] items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg ${toneMap[tone] || toneMap.info}`;
    const iconName = tone === 'error' ? 'circle-alert' : tone === 'success' ? 'circle-check' : tone === 'warning' ? 'info' : 'info';
    el.innerHTML = `${ADMIN.icon(iconName, 'text-sm shrink-0')}<span>${ADMIN.escape(message)}</span>`;
    host.append(el);
    setTimeout(() => {
      el.style.transition = 'opacity .25s ease';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  };

  /* ---------------- session ---------------- */
  ADMIN.getSession = function () {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    } catch (error) {
      return null;
    }
  };

  ADMIN.setSession = function (session) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (error) {
      ADMIN.toast('浏览器禁止写入会话，登录状态仅在当前页面有效', 'warning');
    }
  };

  ADMIN.clearSession = function () {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* 忽略 */
    }
  };

  ADMIN.logout = function () {
    ADMIN.clearSession();
    location.href = 'login.html?logout=1';
  };

  /* ---------------- modals ---------------- */
  ADMIN.openModal = function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const target = el.querySelector('[data-autofocus]') || el.querySelector('button, a, input, select, textarea');
    if (target && !isOverview) setTimeout(() => target.focus(), 40);
  };

  ADMIN.closeModal = function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('[data-modal]:not(.hidden)')) {
      document.body.style.overflow = '';
    }
    const opener = el.dataset.opener;
    if (opener) {
      const node = document.getElementById(opener);
      if (node) node.focus();
      delete el.dataset.opener;
    }
  };

  ADMIN.openModalFrom = function (id, opener) {
    const el = document.getElementById(id);
    if (el && opener) el.dataset.opener = opener.id;
    ADMIN.openModal(id);
  };

  /* ---------------- shell ---------------- */
  const PAGES = {
    overview: { label: '运行概览', title: '运行概览' },
    cache: { label: '数据来源与缓存', title: '数据来源与缓存管理' },
    knowledge: { label: '知识库管理', title: '知识库管理' },
  };

  function navItem(key, label, href, icon, active) {
    return `<a href="${href}" class="nav-item"${key === active ? ' aria-current="page"' : ''}>
      ${ADMIN.icon(icon, 'text-base')}
      <span>${label}</span>
    </a>`;
  }

  function renderSidebar(active, session) {
    const host = document.getElementById('admin-sidebar');
    if (!host) return;
    const name = session && session.name ? session.name : '管理员';
    const account = session && session.account ? session.account : 'admin';
    const initial = name.slice(0, 1);
    host.innerHTML = `
      <div class="flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-200 px-5">
        <a href="index.html" class="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
          <span class="grid size-9 place-items-center rounded-xl bg-blue-600 text-white">${ADMIN.icon('graduation-cap', 'text-lg')}</span>
          <span class="leading-tight">
            <span class="block text-sm font-semibold tracking-tight text-slate-900">知愿</span>
            <span class="block text-[11px] text-slate-500">管理后台</span>
          </span>
        </a>
      </div>
      <div class="px-3 pt-3">
        <span class="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
          ${ADMIN.icon('info', 'text-[10px]')}拟实现设计
        </span>
      </div>
      <nav class="flex-1 overflow-y-auto px-3 pb-4" aria-label="后台导航">
        <p class="px-2 pb-1 pt-4 text-[10px] font-medium tracking-wide text-slate-400">运营监控</p>
        ${navItem('overview', '运行概览', 'index.html', 'layout-dashboard', active)}
        <p class="px-2 pb-1 pt-4 text-[10px] font-medium tracking-wide text-slate-400">数据管理</p>
        ${navItem('cache', '数据来源与缓存', 'cache.html', 'database', active)}
        <p class="px-2 pb-1 pt-4 text-[10px] font-medium tracking-wide text-slate-400">内容管理</p>
        ${navItem('knowledge', '知识库管理', 'knowledge.html', 'book-open', active)}
      </nav>
      <div class="shrink-0 border-t border-slate-200 p-3">
        <a href="../index.html" class="nav-item">${ADMIN.icon('external-link', 'text-base')}<span>返回前台</span></a>
        <div class="mt-2 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2">
          <span class="grid size-8 shrink-0 place-items-center rounded-full bg-blue-600 text-xs font-semibold text-white">${ADMIN.escape(initial)}</span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-medium text-slate-800">${ADMIN.escape(name)}</p>
            <p class="truncate text-[10px] text-slate-500">${ADMIN.escape(account)} · 管理员</p>
          </div>
          <button type="button" data-logout aria-label="退出登录" class="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-red-600">
            ${ADMIN.icon('log-out', 'text-sm')}
          </button>
        </div>
        <p class="mt-2 px-1 text-[10px] leading-4 text-slate-400">演示环境 · 数据均为示例</p>
      </div>`;
  }

  function renderTopbar(active) {
    const host = document.getElementById('admin-topbar');
    if (!host) return;
    const meta = PAGES[active] || { label: '管理后台', title: '管理后台' };
    host.innerHTML = `
      <div class="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" data-nav-toggle aria-label="打开后台导航" aria-expanded="false"
          class="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 lg:hidden">
          ${ADMIN.icon('menu', 'text-base')}
        </button>
        <div class="min-w-0">
          <p class="text-[11px] text-slate-400">管理后台 / ${meta.label}</p>
          <p class="truncate text-sm font-medium text-slate-900">${meta.title}</p>
        </div>
        <div class="ml-auto flex items-center gap-2">
          <span class="hidden items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 sm:inline-flex">
            ${ADMIN.icon('info', 'text-[11px]')}拟实现设计
          </span>
          <span class="hidden items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 md:inline-flex">
            演示数据
          </span>
          <button type="button" data-logout class="btn btn-secondary btn-sm">退出</button>
        </div>
      </div>`;
  }

  function bindShell() {
    ADMIN.$$('[data-logout]').forEach((button) => {
      button.addEventListener('click', () => ADMIN.logout());
    });
    const toggle = document.querySelector('[data-nav-toggle]');
    toggle?.addEventListener('click', () => {
      const open = document.body.classList.toggle('admin-nav-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    const scrim = document.querySelector('[data-nav-close]');
    scrim?.addEventListener('click', () => {
      document.body.classList.remove('admin-nav-open');
      document.querySelector('[data-nav-toggle]')?.setAttribute('aria-expanded', 'false');
    });
    ADMIN.$$('.nav-item').forEach((item) => {
      item.addEventListener('click', () => {
        document.body.classList.remove('admin-nav-open');
      });
    });
    document.addEventListener('click', (event) => {
      const close = event.target.closest('[data-modal-close]');
      if (close) {
        const modal = close.closest('[data-modal]');
        if (modal && modal.dataset.busy !== 'true') ADMIN.closeModal(modal.id);
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      const modals = ADMIN.$$('[data-modal]:not(.hidden)');
      const top = modals.pop();
      if (top && top.dataset.busy !== 'true') ADMIN.closeModal(top.id);
    });
  }

  function init() {
    const page = document.body.dataset.page;
    const session = ADMIN.getSession();

    if (!isOverview && !session && page !== 'login') {
      location.replace('login.html');
      return;
    }
    if (document.body.dataset.shell === 'admin' && page && page !== 'login') {
      renderSidebar(page, session);
      renderTopbar(page);
      bindShell();
    }
  }

  ADMIN.init = init;
  init();
})();
