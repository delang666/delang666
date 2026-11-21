window.ZY = window.ZY || {};
(function () {
  'use strict';

  const ZY = window.ZY;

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
  ZY.$ = (selector, root = document) => root.querySelector(selector);
  ZY.$$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  ZY.sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  ZY.isOverview = () => new URLSearchParams(location.search).get('__prototype_view') === 'overview';
  ZY.icon = (name, cls = 'text-base') => `<iconify-icon icon="@fixed:lucide:${name}" class="${cls}" aria-hidden="true"></iconify-icon>`;

  ZY.toast = function (message, tone = 'info') {
    const host = document.getElementById('toast-root');
    if (!host) return;
    const toneMap = {
      info: 'border-slate-200 bg-white text-slate-700',
      success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      error: 'border-red-200 bg-red-50 text-red-700',
    };
    const el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.className = `pointer-events-none flex max-w-[86vw] items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg ${toneMap[tone] || toneMap.info}`;
    el.innerHTML = `${ZY.icon(tone === 'error' ? 'circle-alert' : tone === 'success' ? 'circle-check' : 'info', 'text-sm shrink-0')}<span>${ZY.escape(message)}</span>`;
    host.append(el);
    setTimeout(() => {
      el.style.transition = 'opacity .25s ease';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  };

  ZY.escape = function (value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  };

  ZY.streamText = async function (el, text, options = {}) {
    const paragraphs = String(text).split(/\n{2,}/).filter(Boolean);
    el.replaceChildren();
    const nodes = paragraphs.map((paragraph) => {
      const node = document.createElement('p');
      node.className = options.paragraphClass || 'mt-2 first:mt-0';
      el.append(node);
      return node;
    });
    const chunk = options.chunk || 3;
    const delay = options.delay || 18;
    for (let index = 0; index < paragraphs.length; index += 1) {
      const target = paragraphs[index];
      const node = nodes[index];
      for (let cursor = 0; cursor < target.length; cursor += chunk) {
        if (options.shouldStop && options.shouldStop()) {
          node.textContent = target;
          return false;
        }
        node.textContent = target.slice(0, cursor + chunk);
        await ZY.sleep(delay);
      }
    }
    return true;
  };

  /* ---------------- demo state switcher ---------------- */
  ZY.setDemoStates = function (states, handler) {
    const host = document.getElementById('demo-state');
    if (!host) return;
    if (ZY.isOverview()) {
      host.remove();
      return;
    }
    host.replaceChildren();
    const label = document.createElement('span');
    label.className = 'px-1.5 text-[11px] text-slate-400';
    label.textContent = '演示状态';
    host.append(label);
    states.forEach((state, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.state = state.value;
      button.className = 'rounded-full px-2.5 py-1 text-[11px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white';
      button.setAttribute('aria-pressed', String(index === 0));
      button.textContent = state.label;
      button.addEventListener('click', () => {
        host.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        handler(state.value);
      });
      host.append(button);
    });
    host.title = '切换当前页面的数据状态：加载中 / 无数据 / 失败';
    host.classList.remove('hidden');
    host.classList.add('inline-flex');
  };

  /* ---------------- shell ---------------- */
  const NAV = [
    { href: 'index.html', label: '首页', key: 'home' },
    { href: 'scores.html', label: '院校分数', key: 'scores' },
    { href: 'analysis.html', label: 'AI 分析', key: 'analysis' },
  ];

  function renderHeader() {
    const host = document.getElementById('site-header');
    if (!host) return;
    const active = document.body.dataset.page;
    const links = NAV.map((item) => {
      const on = item.key === active;
      return `<a href="${item.href}"${on ? ' aria-current="page"' : ''} class="rounded-lg px-3 py-2 text-sm transition-colors ${on ? 'bg-blue-50 font-medium text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}">${item.label}</a>`;
    }).join('');
    host.innerHTML = `
      <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div class="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <a href="index.html" class="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600">
            <span class="grid size-9 place-items-center rounded-xl bg-blue-600 text-white shadow-sm">${ZY.icon('graduation-cap', 'text-lg')}</span>
            <span class="leading-tight">
              <span class="block text-[15px] font-semibold tracking-tight text-slate-900">知愿</span>
              <span class="block text-[11px] text-slate-500">高考志愿平台</span>
            </span>
          </a>
          <nav aria-label="主导航" class="hidden items-center gap-1 md:flex">${links}</nav>
          <div class="ml-auto flex items-center gap-2">
            <span class="hidden items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 sm:inline-flex">${ZY.icon('info', 'text-[11px]')}演示数据</span>
            <button type="button" id="open-assistant" class="btn btn-secondary btn-sm">
              ${ZY.icon('sparkles', 'text-sm text-blue-600')}AI 助手
            </button>
          </div>
        </div>
        <nav aria-label="主导航（窄屏）" class="flex gap-1 border-t border-slate-100 px-4 py-2 md:hidden">${links}</nav>
      </header>`;
    document.getElementById('open-assistant')?.addEventListener('click', () => ZY.openAssistant());
  }

  function renderFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;
    host.innerHTML = `
      <footer class="mt-16 border-t border-slate-200 bg-slate-50">
        <div class="mx-auto max-w-6xl px-5 pb-16 pt-10">
          <div class="grid gap-8 md:grid-cols-[1.15fr_0.85fr_1.2fr]">
            <div>
              <div class="flex items-center gap-2.5">
                <span class="grid size-8 place-items-center rounded-lg bg-blue-600 text-white">${ZY.icon('graduation-cap', 'text-base')}</span>
                <span class="text-sm font-semibold text-slate-900">知愿 · 高考志愿平台</span>
              </div>
              <p class="mt-3 max-w-xs text-xs leading-6 text-slate-500">查院校历年投档分数与位次，填写考生信息生成冲稳保参考清单，把志愿选择讲清楚。</p>
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-700">数据来源（演示）</p>
              <ul class="mt-3 space-y-2 text-xs leading-5 text-slate-500">
                <li>各省教育考试院公开投档信息</li>
                <li>院校招生章程与选科要求</li>
                <li>院校专业目录公开信息</li>
              </ul>
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-700">使用说明</p>
              <p class="mt-3 text-xs leading-5 text-slate-500">页面内分数、位次、专业信息均为演示数据，缺失项显示“暂无数据”。分析结果仅供参考，不展示录取概率，请以各省教育考试院及院校官方信息为准。</p>
            </div>
          </div>
          <div class="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-[11px] text-slate-400">
            <p>© 知愿 · 高考志愿平台</p>
            <p>产品原型 · 硅基打工人 · 演示版本</p>
          </div>
        </div>
      </footer>`;
  }

  /* ---------------- AI answers ---------------- */
  const NOTE = '以上为演示数据，仅供参考；最终请以各省教育考试院与院校官方发布的信息为准。';

  ZY.answer = function (question, context) {
    const text = String(question || '').trim();
    const compact = text.replace(/\s+/g, '');
    const lower = compact.toLowerCase();
    const schools = ZY.schools || [];
    const school = schools.find(item => compact.includes(item.name));

    if (/概率|录取率|能上|稳上|保上|多少分能上|一定/.test(compact)) {
      return `知愿不展示录取概率。录取结果取决于当年招生计划、报考人数和专业组规则，单个分数无法推出可靠概率，我们也不做这类估算。\n\n可以做的是：用“冲 / 稳 / 保”三档位次区间定位院校，再核对专业组的选科要求、单科限制和体检结论。\n\n${NOTE}`;
    }

    if (school) {
      const physical = ZY.yearScore(school, '物理类', 2024);
      const history = ZY.yearScore(school, '历史类', 2024);
      const line = value => (value ? `${value.min} 分 / 位次 ${ZY.rankText(value.rank)}` : '暂无数据');
      return `${school.name}（${school.city} · ${school.type} · ${school.tags.join(' / ')}）在演示数据中的 2024 年本科批参考：\n物理类 ${line(physical)}；历史类 ${line(history)}。\n\n分专业的最低分与位次可以在“院校分数”页点击该校查看，支持切换 2024 / 2023 / 2022 年。\n\n${NOTE}`;
    }

    if (/冲稳保|怎么分|分组|区别/.test(compact)) {
      return `冲稳保按“院校最低位次”与“你的位次”的差距分档，不看分数本身：\n\n冲：院校位次比你更靠前，属于需要争取的目标；稳：院校位次与你接近，是主攻区间；保：院校位次明显低于你，用来兜住底线。\n\n三档都要填，且优先核对专业组和选科要求。分组只是参考区间，不代表录取结果。\n\n${NOTE}`;
    }

    if (/准备|怎么选|怎么填|填报|志愿表|顺序|调剂/.test(compact)) {
      return `填报前建议按这个顺序检查：\n\n1. 先确认省份、科类、批次和选科要求；\n2. 用位次对比院校近三年数据，而不是只看分数；\n3. 每个专业组内按“更想读”排序，并确认是否服从调剂；\n4. 冲、稳、保三档都要填，避免只填一档。\n\n${NOTE}`;
    }

    if (/哪些院校|哪些学校|能报|能看|推荐/.test(compact)) {
      return `先确认省份和科类，再把分数换算成位次，用位次筛选院校比单看分数更可靠。\n\n在“院校分数”页可以按地区和院校类型收窄范围；填好考生信息后，“AI 分析”页会按你的位次给出冲、稳、保三档参考。\n\n${NOTE}`;
    }

    if (/数据来源|准不准|可靠|更新|数据哪来/.test(compact)) {
      return `页面数据为演示数据，用于展示界面与交互：分数、位次、专业信息均为示例值，标注为“演示数据”，缺失项显示“暂无数据”。\n\n正式使用时，数据应来自各省教育考试院公布的投档信息与院校招生章程。分析结果仅供参考，请以官方信息为准。`;
    }

    if (/暂无数据|没有数据|缺失/.test(compact)) {
      return `“暂无数据”表示该院校在你选择的省份和科类下，当前数据集没有可展示的分数或位次，例如该科类未招生、数据尚未公布，或该专业当年没有投档记录。\n\n遇到“暂无数据”不要按 0 分理解，可以切换到其他参考年份，或到院校本科招生网核对当年招生计划。\n\n${NOTE}`;
    }

    if (/位次|排名/.test(compact)) {
      return `位次通常比分数更稳定。每年试题难度不同，分数会整体波动，但院校在同一个省份、同一科类的录取位次相对稳定。\n\n对比时先锁定“省份 + 科类 + 批次”，再用位次判断，最后用分数做校验。\n\n${NOTE}`;
    }

    if (/专业|选科|专业组/.test(compact)) {
      return `同校不同专业组的分差可能很大，选科要求也不同。建议先按专业方向筛出 3—5 个目标专业组，再看每个组的选科限制、单科要求和体检要求。\n\n在“院校分数”页点击院校即可查看分专业的最低分与最低位次。\n\n${NOTE}`;
    }

    if (/城市|地区|就业|保研|考研|离家|生活成本/.test(compact)) {
      return `城市、行业和深造机会属于“非分数因素”，建议单独列一张对照表：城市产业与实习机会、专业实力、保研与考研去向、生活成本、离家距离。\n\n分数决定能报哪些院校，这些因素决定四年后的去向。两者分开看，再合并排序。\n\n${NOTE}`;
    }

    if (/你好|您好|hi|hello|在吗/.test(lower)) {
      return `你好，我是知愿 AI 助手。可以帮你查院校分数、解释冲稳保分组规则，或说明页面上“暂无数据”这类状态的含义。\n\n试试问：“河北物理类 620 分能参考哪些院校？”或“冲稳保是怎么分组的？”`;
    }

    if (context && context.schools && context.schools.length && /这些|上面|推荐|方案|清单/.test(compact)) {
      const names = context.schools.slice(0, 4).map(item => item.name).join('、');
      return `这轮参考里包含 ${names} 等院校，分组依据是“院校最低位次”与你位次的差距，不是录取概率。\n\n建议下一步：逐所核对专业组选科要求与近三年位次波动，再按城市和培养方向排序。\n\n${NOTE}`;
    }

    return `我可以帮你做三件事：\n\n1. 查院校分数：说出院校名称，我给出参考年份的最低分与位次；\n2. 解释规则：冲稳保分组、位次与分数的关系、专业组与选科要求；\n3. 读懂页面：说明“暂无数据”、参考年份、数据依据这些字段。\n\n你也可以直接问：“山东历史类 590 分怎么规划？”\n\n${NOTE}`;
  };

  /* ---------------- global assistant drawer ---------------- */
  const CHAT_KEY = 'zy.chat.v1';
  const QUICK = [
    '冲稳保是怎么分组的？',
    '位次和分数哪个更重要？',
    '“暂无数据”是什么意思？',
    '为什么不展示录取概率？',
  ];
  const drawer = {
    chat: [],
    busy: false,
    runId: 0,
    mounted: false,
  };

  function loadChat() {
    if (ZY.isOverview()) return [];
    try {
      const raw = JSON.parse(sessionStorage.getItem(CHAT_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(item => item && item.role && typeof item.text === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveChat() {
    if (ZY.isOverview()) return;
    try {
      sessionStorage.setItem(CHAT_KEY, JSON.stringify(drawer.chat.slice(-40)));
    } catch {
      /* 忽略存储失败，聊天仍可在当前页面继续 */
    }
  }

  function mountDrawer() {
    if (drawer.mounted) return;
    const host = document.getElementById('ai-drawer');
    if (!host) return;
    host.innerHTML = `
      <div id="ai-scrim" class="fixed inset-0 z-[55] hidden bg-slate-900/30"></div>
      <aside id="ai-panel" role="dialog" aria-modal="true" aria-labelledby="ai-title" aria-hidden="true"
        class="fixed inset-y-0 right-0 z-[60] flex w-full max-w-[420px] translate-x-full flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out">
        <header class="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <span class="grid size-8 place-items-center rounded-lg bg-blue-600 text-white">${ZY.icon('sparkles', 'text-base')}</span>
          <div class="min-w-0">
            <h2 id="ai-title" class="text-sm font-semibold text-slate-900">知愿 AI 助手</h2>
            <p class="text-[11px] text-slate-500">院校分数 · 冲稳保规则 · 数据说明</p>
          </div>
          <div class="ml-auto flex items-center gap-1">
            <button type="button" id="ai-new" class="btn btn-ghost btn-sm">${ZY.icon('plus', 'text-sm')}新建对话</button>
            <button type="button" id="ai-close" aria-label="关闭 AI 助手" class="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900">${ZY.icon('x', 'text-base')}</button>
          </div>
        </header>
        <div id="ai-messages" class="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 py-4" tabindex="0" aria-label="对话内容"></div>
        <div class="border-t border-slate-100 px-4 py-2">
          <div class="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" id="ai-quick" aria-label="快捷问题"></div>
        </div>
        <div class="border-t border-slate-200 px-4 py-3">
          <div class="rounded-xl border border-slate-300 bg-white px-2.5 pb-1.5 pt-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
            <textarea id="ai-input" rows="1" aria-label="向 AI 助手提问" placeholder="输入问题，Enter 发送，Shift + Enter 换行"
              class="block max-h-28 w-full resize-none border-0 bg-transparent px-0.5 py-1 text-[13px] leading-6 text-slate-800 outline-none placeholder:text-slate-400"></textarea>
            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="text-[10px] text-slate-400">AI 回答仅供参考，请以官方信息为准</span>
              <button type="button" id="ai-send" class="btn btn-primary btn-sm">发送</button>
            </div>
          </div>
          <p class="mt-2 text-[10px] text-center text-slate-400">演示对话，内容基于页面演示数据</p>
        </div>
      </aside>`;
    drawer.mounted = true;
    drawer.chat = loadChat();
    document.getElementById('ai-panel').inert = true;

    const quick = document.getElementById('ai-quick');
    QUICK.forEach((question) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip chip-sm shrink-0';
      button.textContent = question;
      button.addEventListener('click', () => sendMessage(question));
      quick.append(button);
    });

    document.getElementById('ai-close').addEventListener('click', closeAssistant);
    document.getElementById('ai-scrim').addEventListener('click', closeAssistant);
    document.getElementById('ai-new').addEventListener('click', () => {
      drawer.runId += 1;
      drawer.busy = false;
      drawer.chat = [];
      saveChat();
      renderChat();
      setBusy(false);
      ZY.toast('已新建对话', 'success');
    });
    document.getElementById('ai-send').addEventListener('click', () => {
      const input = document.getElementById('ai-input');
      sendMessage(input.value).then(() => {
        input.value = '';
        autoGrow(input);
      });
    });
    const input = document.getElementById('ai-input');
    input.addEventListener('keydown', (event) => {
      if (event.isComposing) return;
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        document.getElementById('ai-send').click();
      }
    });
    input.addEventListener('input', () => autoGrow(input));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) closeAssistant();
    });
    renderChat();
  }

  function autoGrow(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  }

  function isOpen() {
    return document.getElementById('ai-panel')?.classList.contains('translate-x-0');
  }

  function messageNode(role, text) {
    const wrap = document.createElement('div');
    if (role === 'user') {
      wrap.className = 'flex justify-end';
      wrap.innerHTML = `<div class="max-w-[86%] rounded-xl rounded-tr-sm bg-blue-600 px-3.5 py-2.5 text-[13px] leading-6 text-white"></div>`;
      wrap.firstElementChild.textContent = text;
      return wrap;
    }
    wrap.className = 'flex gap-2.5';
    wrap.innerHTML = `
      <span class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-blue-600 text-white">${ZY.icon('sparkles', 'text-sm')}</span>
      <div class="min-w-0 flex-1">
        <p class="mb-1 text-[11px] text-slate-400">知愿 AI 助手</p>
        <div data-body class="rounded-xl rounded-tl-sm border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-[13px] leading-6 text-slate-700"></div>
      </div>`;
    const body = wrap.querySelector('[data-body]');
    body.textContent = text;
    return wrap;
  }

  function renderChat() {
    const box = document.getElementById('ai-messages');
    if (!box) return;
    box.replaceChildren();
    if (!drawer.chat.length) {
      const empty = document.createElement('div');
      empty.innerHTML = `
        <div class="rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-5">
          <span class="grid size-10 place-items-center rounded-xl bg-blue-600 text-white">${ZY.icon('sparkles', 'text-lg')}</span>
          <p class="mt-3 text-sm font-semibold text-slate-900">你好，我是知愿 AI 助手</p>
          <p class="mt-1.5 text-xs leading-6 text-slate-500">可以问我院校分数、冲稳保分组规则，或页面上“暂无数据”“参考年份”这类字段的含义。回答基于演示数据，仅供参考。</p>
        </div>
        <p class="mt-5 text-[11px] font-medium text-slate-400">常见问题</p>
        <div class="mt-2 space-y-1.5" data-empty-quick></div>`;
      const quick = empty.querySelector('[data-empty-quick]');
      QUICK.forEach((question) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-600 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700';
        button.innerHTML = `<span class="min-w-0 flex-1">${ZY.escape(question)}</span>${ZY.icon('chevron-right', 'text-xs shrink-0 text-slate-400')}`;
        button.addEventListener('click', () => sendMessage(question));
        quick.append(button);
      });
      box.append(empty);
      return;
    }
    drawer.chat.forEach(item => box.append(messageNode(item.role, item.text)));
    scrollBottom();
  }

  function scrollBottom() {
    const box = document.getElementById('ai-messages');
    if (box) box.scrollTop = box.scrollHeight;
  }

  function setBusy(busy) {
    drawer.busy = busy;
    const send = document.getElementById('ai-send');
    if (!send) return;
    send.disabled = busy;
    send.textContent = busy ? '回答中…' : '发送';
    const input = document.getElementById('ai-input');
    if (input) input.setAttribute('aria-busy', String(busy));
  }

  async function sendMessage(raw) {
    const text = String(raw || '').trim();
    if (!text || drawer.busy) return;
    mountDrawer();
    if (!isOpen()) openAssistant();
    const run = drawer.runId;
    setBusy(true);
    drawer.chat.push({ role: 'user', text });
    saveChat();
    renderChat();

    const typing = document.createElement('div');
    typing.className = 'mt-4 flex gap-2.5';
    typing.innerHTML = `
      <span class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-blue-600 text-white">${ZY.icon('sparkles', 'text-sm')}</span>
      <div class="rounded-xl rounded-tl-sm border border-slate-100 bg-slate-50 px-3.5 py-3">
        <span class="typing-dot"></span> <span class="typing-dot"></span> <span class="typing-dot"></span>
      </div>`;
    const box = document.getElementById('ai-messages');
    if (!drawer.chat.length) renderChat();
    box.append(typing);
    scrollBottom();

    await ZY.sleep(520);
    if (run !== drawer.runId) return;
    typing.remove();

    const answer = ZY.answer(text, null);
    const node = messageNode('assistant', '');
    box.append(node);
    scrollBottom();
    await ZY.streamText(node.querySelector('[data-body]'), answer, {
      delay: 12,
      chunk: 2,
      shouldStop: () => run !== drawer.runId,
    });
    if (run !== drawer.runId) return;
    drawer.chat.push({ role: 'assistant', text: answer });
    saveChat();
    setBusy(false);
    scrollBottom();
  }

  function openAssistant(preset) {
    mountDrawer();
    const panel = document.getElementById('ai-panel');
    const scrim = document.getElementById('ai-scrim');
    if (!panel) return;
    scrim.classList.remove('hidden');
    panel.inert = false;
    panel.classList.remove('translate-x-full');
    panel.classList.add('translate-x-0');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const input = document.getElementById('ai-input');
    if (preset) input.value = preset;
    if (!ZY.isOverview()) {
      setTimeout(() => input.focus(), 260);
    }
    scrollBottom();
  }

  function closeAssistant() {
    const panel = document.getElementById('ai-panel');
    const scrim = document.getElementById('ai-scrim');
    if (!panel) return;
    panel.classList.add('translate-x-full');
    panel.classList.remove('translate-x-0');
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
    scrim.classList.add('hidden');
    document.body.style.overflow = '';
    document.getElementById('open-assistant')?.focus();
  }

  ZY.openAssistant = openAssistant;
  ZY.closeAssistant = closeAssistant;

  /* ---------------- boot ---------------- */
  renderHeader();
  renderFooter();
  mountDrawer();
})();
