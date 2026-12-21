(() => {
  'use strict';

  const STORAGE_KEY = 'riji_events_v3';
  const CAT_KEY = 'riji_categories_v1';
  const PREF_KEY = 'riji_appearance_v5';
  const DEFAULT_CATEGORIES = ['生活', '学习', '生日', '纪念日', '工作'];
  const APP_THEMES = [
    { id: 'paper', name: '雾白', thumb: '#F6F6F8', fg: '#111113' },
    { id: 'dark', name: '曜石', thumb: 'linear-gradient(160deg,#232634,#0D0D10)', fg: '#FFFFFF' },
    { id: 'sunset', name: '落日赛道', thumb: 'linear-gradient(180deg,#FAF8D8 0%,#FDE08D 30%,#F69A28 70%,#C14E08 100%)', fg: '#4B6A2B' },
    { id: 'ocean', name: '海盐晴空', thumb: 'linear-gradient(180deg,#F0F7FF 0%,#B4D7FA 100%)', fg: '#0D3B7A' },
    { id: 'sage', name: '苔原晨雾', thumb: 'linear-gradient(180deg,#F4F9F5 0%,#C2DCCB 100%)', fg: '#1E4D36' },
    { id: 'aurora', name: '暮色极光', thumb: 'linear-gradient(135deg,#2E2F6B 0%,#563D82 50%,#141736 100%)', fg: '#BAE6FD' }
  ];
  const THEMES = [
    { id: 'ink', name: '曜石黑', bg: '#111113', lightInk: false, grad: ['#18181B', '#27272A'], text: '#FFFFFF' },
    { id: 'paper', name: '雾白', bg: '#FFFFFF', lightInk: true, grad: ['#FFFFFF', '#F4F4F6'], text: '#111113' },
    { id: 'ice', name: '海雾蓝', bg: '#E6F0FF', lightInk: true, grad: ['#EEF5FF', '#DCEBFF'], text: '#0B3B8C' },
    { id: 'amber', name: '暖杏', bg: '#FFF0DF', lightInk: true, grad: ['#FFF6EB', '#FFE5C7'], text: '#7A3E00' },
    { id: 'sage', name: '浅苔', bg: '#E6F3EC', lightInk: true, grad: ['#EEF7F2', '#D7EBDF'], text: '#1B4332' },
    { id: 'rose', name: '樱雾', bg: '#FDECF0', lightInk: true, grad: ['#FFF2F5', '#F9DCE3'], text: '#6A1B31' }
  ];

  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  let state = {
    events: [],
    categories: [],
    category: '全部',
    selectedTheme: 'ink',
    uploadedBg: '',
    currentPosterEventId: null
  };

  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');
  const formatYMD = (d) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
  const formatISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const parseYMD = (s) => {
    if (!s) return null;
    const [y, m, d] = s.split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
  };
  const diffDays = (a, b) => Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
  const getTheme = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
  const uid = () => 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2000);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function encodeShareData(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeShareData(str) {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function getDefaultEvents() {
    const today = startOfDay(new Date());
    const shift = (n) => formatISO(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n));
    return [
      {
        id: uid(), title: '读研', category: '学习', calendarType: 'solar',
        solarDate: shift(-114), lunarMonth: 1, lunarDay: 1, lunarYear: today.getFullYear(),
        repeat: 'none', mode: 'countup', startDate: shift(-114),
        theme: 'ink', bgImage: '', pinned: true
      },
      {
        id: uid(), title: '毕业', category: '学习', calendarType: 'solar',
        solarDate: shift(545), lunarMonth: 6, lunarDay: 20, lunarYear: today.getFullYear(),
        repeat: 'none', mode: 'countdown', startDate: shift(-114),
        theme: 'ice', bgImage: '', pinned: false
      },
      {
        id: uid(), title: '中秋节', category: '生活', calendarType: 'lunar',
        solarDate: '', lunarMonth: 8, lunarDay: 15, lunarYear: today.getFullYear(),
        repeat: 'yearly', mode: 'countdown', startDate: '',
        theme: 'paper', bgImage: '', pinned: false
      },
      {
        id: uid(), title: '复试', category: '学习', calendarType: 'solar',
        solarDate: shift(-265), lunarMonth: 1, lunarDay: 1, lunarYear: today.getFullYear(),
        repeat: 'none', mode: 'countup', startDate: '',
        theme: 'amber', bgImage: '', pinned: false
      },
      {
        id: uid(), title: '考研', category: '学习', calendarType: 'solar',
        solarDate: shift(-365), lunarMonth: 1, lunarDay: 1, lunarYear: today.getFullYear(),
        repeat: 'none', mode: 'countup', startDate: '',
        theme: 'sage', bgImage: '', pinned: false
      }
    ];
  }

  function loadEvents() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) { state.events = parsed; return; }
      }
    } catch (_) {}
    state.events = getDefaultEvents();
    saveEvents();
  }

  function saveEvents() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.events)); }
    catch (_) { showToast('存储空间不足，请移除过大背景图'); }
  }

  function computeEvent(ev) {
    const today = startOfDay(new Date());
    let targetDate = today;
    let dateLabel = '';

    if (ev.calendarType === 'lunar' && window.LunarCalendar) {
      targetDate = (ev.repeat === 'yearly' || ev.mode === 'countdown')
        ? LunarCalendar.getNextLunarOccurrence(ev.lunarMonth, ev.lunarDay, false, today)
        : (() => {
            const s = LunarCalendar.lunarToSolar(ev.lunarYear || today.getFullYear(), ev.lunarMonth, ev.lunarDay, false);
            return s ? new Date(s.year, s.month - 1, s.day) : today;
          })();
      const l = LunarCalendar.formatLunarMonth(ev.lunarMonth, false) + LunarCalendar.formatLunarDay(ev.lunarDay);
      dateLabel = `${formatYMD(targetDate)} · 农历${l}`;
    } else {
      const base = parseYMD(ev.solarDate) || today;
      targetDate = base;
      if (ev.repeat === 'yearly' && ev.mode !== 'countup') {
        const c = new Date(today.getFullYear(), base.getMonth(), base.getDate());
        targetDate = diffDays(c, today) >= 0 ? c : new Date(today.getFullYear() + 1, base.getMonth(), base.getDate());
      } else if (ev.repeat === 'monthly' && ev.mode !== 'countup') {
        const dim = (y, m) => new Date(y, m + 1, 0).getDate();
        let y = today.getFullYear(), m = today.getMonth();
        let c = new Date(y, m, Math.min(base.getDate(), dim(y, m)));
        if (diffDays(c, today) < 0) { m++; if (m > 11) { m = 0; y++; } c = new Date(y, m, Math.min(base.getDate(), dim(y, m))); }
        targetDate = c;
      } else if (ev.repeat === 'weekly' && ev.mode !== 'countup') {
        const d = (base.getDay() - today.getDay() + 7) % 7;
        targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
      }
      dateLabel = `${formatYMD(targetDate)} ${WEEKDAYS[targetDate.getDay()]}`;
    }

    const weekday = WEEKDAYS[targetDate.getDay()];
    const dateShort = ev.calendarType === 'lunar' && window.LunarCalendar
      ? dateLabel
      : formatYMD(targetDate);
    const dateWithWeekday = ev.calendarType === 'lunar' && window.LunarCalendar
      ? `${dateLabel} ${weekday}`
      : `${formatYMD(targetDate)} ${weekday}`;

    const delta = diffDays(targetDate, today);
    const days = Math.abs(delta);
    let kind = 'today', status = '就是今天';
    if (delta !== 0) {
      if (ev.mode === 'countup' || (ev.mode === 'auto' && delta < 0)) {
        kind = delta < 0 ? 'past' : 'future';
        status = delta < 0 ? '已经' : '还有';
      } else {
        kind = delta > 0 ? 'future' : 'past';
        status = delta > 0 ? '还有' : '已经';
      }
    }

    let progress = null;
    if (ev.startDate) {
      const s = parseYMD(ev.startDate);
      if (s && diffDays(targetDate, s) > 0) {
        const total = diffDays(targetDate, s);
        const passed = diffDays(today, s);
        progress = { pct: Math.max(0, Math.min(100, (passed / total) * 100)), label: `${formatYMD(s)} → ${formatYMD(targetDate)}` };
      }
    } else if (ev.repeat === 'yearly' && delta > 0) {
      const prev = new Date(targetDate.getFullYear() - 1, targetDate.getMonth(), targetDate.getDate());
      const total = Math.max(1, diffDays(targetDate, prev));
      const passed = Math.max(0, Math.min(total, diffDays(today, prev)));
      progress = { pct: (passed / total) * 100, label: '年度周期' };
    }

    return { targetDate, dateLabel, dateShort, weekday, dateWithWeekday, delta, days, kind, status, progress };
  }

  function formatDateText(info, showWeekday) {
    return showWeekday ? info.dateWithWeekday : info.dateShort;
  }

  function loadCategories() {
    try {
      const raw = localStorage.getItem(CAT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          state.categories = parsed.map((s) => String(s).trim()).filter(Boolean);
          if (state.categories.length > 0) return;
        }
      }
    } catch (_) {}
    state.categories = [...DEFAULT_CATEGORIES];
    saveCategories();
  }

  function saveCategories() {
    try { localStorage.setItem(CAT_KEY, JSON.stringify(state.categories)); }
    catch (_) {}
  }

  function ensureEventCategoriesPresent() {
    let changed = false;
    state.events.forEach((ev) => {
      if (ev.category && !state.categories.includes(ev.category)) {
        state.categories.push(ev.category);
        changed = true;
      }
    });
    if (changed) saveCategories();
  }

  function populateEventCategorySelect(selectedVal) {
    const sel = $('eventCategory');
    if (!sel) return;
    const current = selectedVal || sel.value || state.categories[0];
    sel.innerHTML = state.categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    sel.value = state.categories.includes(current) ? current : state.categories[0];
  }

  function renderCatManageList() {
    const el = $('catManageList');
    if (!el) return;
    el.innerHTML = state.categories.map((cat) => {
      const count = state.events.filter((e) => e.category === cat).length;
      return `
        <div class="cat-manage-item" data-cat-item="${escapeHtml(cat)}">
          <div class="cat-manage-info">
            <span class="cat-manage-name">${escapeHtml(cat)}</span>
            <span class="cat-manage-count">${count} 个日子</span>
          </div>
          <div class="cat-manage-actions">
            <button type="button" class="cat-act-btn" data-cat-rename="${escapeHtml(cat)}">重命名</button>
            <button type="button" class="cat-act-btn danger" data-cat-del="${escapeHtml(cat)}">删除</button>
          </div>
        </div>
      `;
    }).join('');

    el.querySelectorAll('[data-cat-rename]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const oldName = btn.dataset.catRename;
        const nextRaw = prompt(`将分类「${oldName}」重命名为：`, oldName);
        if (nextRaw === null) return;
        const next = nextRaw.trim().slice(0, 10);
        if (!next) return showToast('分类名不能为空');
        if (next === oldName) return;
        if (state.categories.includes(next)) return showToast('已存在同名分类');
        const idx = state.categories.indexOf(oldName);
        if (idx >= 0) state.categories[idx] = next;
        state.events.forEach((ev) => { if (ev.category === oldName) ev.category = next; });
        if (state.category === oldName) state.category = next;
        saveCategories();
        saveEvents();
        renderCatManageList();
        renderCategories();
        populateEventCategorySelect($('eventCategory').value === oldName ? next : $('eventCategory').value);
        renderHome();
        showToast('分类已重命名');
      });
    });

    el.querySelectorAll('[data-cat-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.catDel;
        if (state.categories.length <= 1) return showToast('至少保留一个分类');
        const count = state.events.filter((e) => e.category === target).length;
        const fallback = state.categories.find((c) => c !== target);
        const msg = count > 0
          ? `删除分类「${target}」？里面的 ${count} 个日子会移入「${fallback}」。`
          : `确定删除分类「${target}」吗？`;
        if (!confirm(msg)) return;
        state.categories = state.categories.filter((c) => c !== target);
        state.events.forEach((ev) => { if (ev.category === target) ev.category = fallback; });
        if (state.category === target) state.category = '全部';
        saveCategories();
        saveEvents();
        renderCatManageList();
        renderCategories();
        populateEventCategorySelect($('eventCategory').value === target ? fallback : $('eventCategory').value);
        renderHome();
        showToast('已删除分类');
      });
    });
  }

  function openCatModal() {
    $('newCatInput').value = '';
    renderCatManageList();
    openModal('catModal');
  }

  function renderCategories() {
    $('activeCatLabel').textContent = state.category;
    const allCats = ['全部', ...state.categories];
    $('categoryBar').innerHTML = allCats.map((c) => `
      <button class="cat-pill ${state.category === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>
    `).join('') + `<button class="cat-pill manage" id="btnManageCatStrip">+ 管理</button>`;
    $('categoryBar').querySelectorAll('.cat-pill[data-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        state.category = b.dataset.cat;
        $('catDrawer').classList.remove('open');
        $('btnMenu').classList.remove('open');
        renderCategories();
        renderHome();
      });
    });
    const manageBtn = $('btnManageCatStrip');
    if (manageBtn) {
      manageBtn.addEventListener('click', () => {
        $('catDrawer').classList.remove('open');
        $('btnMenu').classList.remove('open');
        openCatModal();
      });
    }
  }

  function renderHome() {
    const filtered = state.events.filter((e) => state.category === '全部' || e.category === state.category);
    const heroEl = $('heroSection');
    const listEl = $('eventsList');
    const headerEl = $('listHeader');
    const emptyEl = $('emptyState');

    if (filtered.length === 0) {
      heroEl.hidden = true;
      headerEl.hidden = true;
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    const pinned = filtered.find((e) => e.pinned) || filtered[0];
    const pInfo = computeEvent(pinned);
    const hasBg = Boolean(pinned.bgImage);

    heroEl.hidden = false;
    heroEl.className = `hero animate-in ${hasBg ? 'has-bg' : ''}`;
    if (hasBg) heroEl.setAttribute('style', `background-image:url('${pinned.bgImage}');background-size:cover;background-position:center;`);
    else heroEl.removeAttribute('style');

    const showDate = appearance.showDate !== false;
    const showWeekday = Boolean(appearance.showWeekday);
    const heroDatePos = appearance.heroDatePos || 'top';
    const heroDateText = escapeHtml(formatDateText(pInfo, showWeekday));

    heroEl.innerHTML = `
      ${(showDate && (heroDatePos === 'top' || heroDatePos === 'topright')) ? `<div class="hero-top ${heroDatePos === 'topright' ? 'right' : ''}"><span class="hero-date">${heroDateText}</span></div>` : ''}
      <div class="hero-main">
        <div class="hero-title-group">
          <div class="hero-title">${escapeHtml(pinned.title)}<span class="status-word ${pInfo.kind}">${pInfo.status}</span></div>
          ${(showDate && heroDatePos === 'under') ? `<div class="hero-date">${heroDateText}</div>` : ''}
        </div>
        <div class="hero-num-group">
          <span class="hero-num">${pInfo.days}</span>
          <span class="hero-unit">天</span>
        </div>
      </div>
      ${pInfo.progress ? `<div class="hairline-progress ${pInfo.kind}"><i data-width="${pInfo.progress.pct.toFixed(1)}" style="width:0%"></i></div>` : ''}
      ${(showDate && heroDatePos === 'bottom') ? `<div class="hero-date-bottom">${heroDateText}</div>` : ''}
    `;
    heroEl.onclick = () => openDetailModal(pinned.id);

    const rest = filtered.filter((e) => e.id !== pinned.id);
    headerEl.hidden = rest.length === 0;
    $('listCount').textContent = `${filtered.length} 个日子`;

    listEl.innerHTML = rest.map((ev, idx) => {
      const info = computeEvent(ev);
      const repeat = ev.repeat === 'yearly' ? '每年' : (ev.repeat === 'monthly' ? '每月' : (ev.repeat === 'weekly' ? '每周' : ''));
      const subParts = [];
      if (showDate) subParts.push(escapeHtml(formatDateText(info, showWeekday)));
      if (repeat) subParts.push(repeat);
      const subLine = subParts.join(' · ');
      return `
        <article class="event-row animate-in" style="--stagger:${Math.min(idx, 8) * 45}ms" data-edit="${ev.id}">
          <div class="row-left">
            <div class="row-title">${escapeHtml(ev.title)}<span class="status-word ${info.kind}">${info.status}</span></div>
            ${subLine ? `<div class="row-sub">${subLine}</div>` : ''}
          </div>
          <div class="row-pill ${info.kind}">
            <strong>${info.days}</strong>
            <span>天</span>
          </div>
        </article>
      `;
    }).join('');

    requestAnimationFrame(() => {
      heroEl.querySelectorAll('[data-width]').forEach((el) => {
        el.style.width = el.dataset.width + '%';
      });
    });

    listEl.querySelectorAll('.event-row').forEach((row) => {
      row.addEventListener('click', () => openDetailModal(row.dataset.edit));
    });
  }

  function renderProgress() {
    const now = new Date();
    const today = startOfDay(now);
    const l = window.LunarCalendar ? LunarCalendar.solarToLunar(now.getFullYear(), now.getMonth() + 1, now.getDate()) : null;
    $('todaySubtitle').textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${WEEKDAYS[now.getDay()]}` + (l ? ` · 农历${l.label}` : '');

    const yS = new Date(now.getFullYear(), 0, 1), yE = new Date(now.getFullYear() + 1, 0, 1);
    const yT = diffDays(yE, yS), yP = diffDays(today, yS) + 1;
    const mS = new Date(now.getFullYear(), now.getMonth(), 1), mE = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const mT = diffDays(mE, mS), mP = now.getDate();
    const wP = now.getDay() === 0 ? 7 : now.getDay();

    $('progressStrip').innerHTML = [
      { t: `${now.getFullYear()} 年`, p: (yP / yT) * 100, s: `已过 ${yP} 天 · 剩 ${yT - yP} 天`, past: false },
      { t: `${now.getMonth() + 1} 月`, p: (mP / mT) * 100, s: `已过 ${mP} 天 · 剩 ${mT - mP} 天`, past: false },
      { t: '本周', p: (wP / 7) * 100, s: `第 ${wP} / 7 天`, past: true }
    ].map((x) => `
      <div class="prog-card">
        <div class="prog-head">
          <span class="prog-title">${x.t}</span>
          <span class="prog-pct ${x.past ? 'past' : ''}">${x.p.toFixed(1)}%</span>
        </div>
        <div class="prog-track ${x.past ? 'past' : ''}"><i data-width="${x.p.toFixed(1)}" style="width:0%"></i></div>
        <div class="prog-sub">${x.s}</div>
      </div>
    `).join('');

    const evs = state.events.map((ev) => ({ ev, info: computeEvent(ev) })).filter((x) => x.info.progress);
    $('eventProgressList').innerHTML = evs.length
      ? evs.map(({ ev, info }) => `
        <div class="prog-card">
          <div class="prog-head">
            <span class="prog-title">${escapeHtml(ev.title)}</span>
            <span class="prog-pct ${info.kind === 'past' ? 'past' : ''}">${info.progress.pct.toFixed(1)}%</span>
          </div>
          <div class="prog-track ${info.kind === 'past' ? 'past' : ''}"><i data-width="${info.progress.pct.toFixed(1)}" style="width:0%"></i></div>
          <div class="prog-sub">${escapeHtml(info.progress.label)}</div>
        </div>
      `).join('')
      : `<div class="hint">给事件填写「起始日期」后，进度会出现在这里</div>`;

    requestAnimationFrame(() => {
      document.querySelectorAll('#viewProgress [data-width]').forEach((el) => {
        el.style.width = el.dataset.width + '%';
      });
    });
  }

  function openModal(id) {
    const el = $(id);
    clearTimeout(el._closeTimer);
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('open');
  }

  function closeModal(id) {
    const el = $(id);
    el.classList.remove('open');
    clearTimeout(el._closeTimer);
    el._closeTimer = setTimeout(() => {
      if (!el.classList.contains('open')) el.hidden = true;
    }, 280);
  }

  function populateLunarSelects() {
    $('eventLunarMonth').innerHTML = LunarCalendar.MONTH_NAMES.map((n, i) => `<option value="${i + 1}">${n}月</option>`).join('');
    let d = '';
    for (let i = 1; i <= 30; i++) d += `<option value="${i}">${LunarCalendar.formatLunarDay(i)}</option>`;
    $('eventLunarDay').innerHTML = d;
  }

  function renderThemePicker() {
    $('themePicker').innerHTML = THEMES.map((t) => `
      <button type="button" class="theme-swatch ${state.selectedTheme === t.id ? 'active' : ''}" data-theme="${t.id}" title="${t.name}" style="background:${t.bg}"></button>
    `).join('');
    $('themePicker').querySelectorAll('.theme-swatch').forEach((b) => {
      b.addEventListener('click', () => { state.selectedTheme = b.dataset.theme; renderThemePicker(); });
    });
  }

  function updateCalendarPreviews() {
    const isL = $('eventCalendarType').value === 'lunar';
    $('solarDateWrap').hidden = isL;
    $('lunarDateWrap').hidden = !isL;
    $('lunarToSolarPreview').hidden = !isL;
    if (!isL) {
      const dt = parseYMD($('eventSolarDate').value);
      const l = dt && window.LunarCalendar ? LunarCalendar.solarToLunar(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()) : null;
      $('solarToLunarPreview').textContent = l ? `对应农历：${l.year}年 ${l.label}` : '';
    } else {
      const m = Number($('eventLunarMonth').value);
      const d = Number($('eventLunarDay').value);
      const y = Number($('eventLunarYear').value) || new Date().getFullYear();
      const s = LunarCalendar.lunarToSolar(y, m, d, false);
      const n = LunarCalendar.getNextLunarOccurrence(m, d, false, startOfDay(new Date()));
      $('lunarToSolarPreview').textContent = (s ? `${y}年公历：${s.year}.${pad(s.month)}.${pad(s.day)}` : '') + (n ? ` · 下次：${formatYMD(n)}` : '');
    }
  }

  function updateBgPreview() {
    if (state.uploadedBg) {
      $('bgPreview').hidden = false;
      $('bgPreview').style.backgroundImage = `url('${state.uploadedBg}')`;
      $('btnClearBg').hidden = false;
    } else {
      $('bgPreview').hidden = true;
      $('btnClearBg').hidden = true;
    }
  }

  function openEventModal(id = null) {
    const ev = id ? state.events.find((e) => e.id === id) : null;
    $('eventModalTitle').textContent = ev ? '编辑日子' : '新建日子';
    $('eventId').value = ev ? ev.id : '';
    $('eventTitle').value = ev ? ev.title : '';
    populateEventCategorySelect(ev ? ev.category : (state.category !== '全部' ? state.category : state.categories[0]));
    $('eventCalendarType').value = ev ? ev.calendarType : 'solar';
    $('eventSolarDate').value = ev?.solarDate || formatISO(new Date(Date.now() + 7 * 86400000));
    $('eventLunarMonth').value = ev?.lunarMonth || 1;
    $('eventLunarDay').value = ev?.lunarDay || 1;
    $('eventLunarYear').value = ev?.lunarYear || new Date().getFullYear();
    $('eventRepeat').value = ev ? ev.repeat : 'none';
    $('eventMode').value = ev ? ev.mode : 'auto';
    $('eventStartDate').value = ev?.startDate || '';
    $('eventPinned').checked = Boolean(ev?.pinned);
    state.selectedTheme = ev?.theme || 'ink';
    state.uploadedBg = ev?.bgImage || '';
    $('btnDeleteEvent').hidden = !ev;
    $('btnEditPoster').hidden = !ev;
    $('btnEditShare').hidden = !ev;
    updateBgPreview();
    renderThemePicker();
    updateCalendarPreviews();
    openModal('eventModal');
  }

  function compressImage(file, maxW = 900, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, maxW / img.width);
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s);
          c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = r.result;
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function buildShareUrl(ids) {
    const items = ids ? state.events.filter((e) => ids.includes(e.id)) : state.events;
    const compact = items.map((e) => ({
      title: e.title, category: e.category, calendarType: e.calendarType,
      solarDate: e.solarDate, lunarMonth: e.lunarMonth, lunarDay: e.lunarDay,
      lunarYear: e.lunarYear, repeat: e.repeat, mode: e.mode,
      startDate: e.startDate, theme: e.theme, pinned: Boolean(e.pinned)
    }));
    return `${location.origin}${location.pathname}#share=${encodeShareData(compact)}`;
  }

  function fallbackCopyIOS(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '-9999px';
      ta.style.fontSize = '16px';
      document.body.appendChild(ta);
      ta.contentEditable = 'true';
      ta.readOnly = false;
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function copyText(text, msg, onFail) {
    // 1) Try synchronous iOS-safe execCommand FIRST inside the user gesture for maximum Safari reliability
    const syncOk = fallbackCopyIOS(text);
    if (syncOk) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      showToast(msg);
      return;
    }
    // 2) Try async Clipboard API directly inside gesture
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(msg),
        () => {
          if (onFail) onFail();
          else showToast('自动复制被拦截，请手动长按拷贝');
        }
      );
      return;
    }
    if (onFail) onFail();
    else showToast('自动复制被拦截，请手动长按拷贝');
  }

  function checkIncomingShare() {
    if (!location.hash.startsWith('#share=')) return;
    try {
      const list = decodeShareData(location.hash.slice(7));
      if (Array.isArray(list) && list.length && confirm(`收到分享的 ${list.length} 个日子，是否导入？`)) {
        list.forEach((x) => state.events.push({ ...x, id: uid(), bgImage: '', pinned: false }));
        ensureEventCategoriesPresent(); saveEvents(); renderCategories(); renderHome(); showToast(`已导入 ${list.length} 个日子`);
      }
    } catch (_) { showToast('分享链接无效'); }
    finally { history.replaceState(null, '', location.pathname + location.search); }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const POSTER_PALETTES = [
    { id: 'ink', name: '曜石', grad: ['#18181B', '#2B2B31'], text: '#FFFFFF', lightInk: false, swatch: 'linear-gradient(135deg,#18181B,#3F3F46)' },
    { id: 'paper', name: '雾白', grad: ['#FFFFFF', '#EFEFF2'], text: '#141416', lightInk: true, swatch: 'linear-gradient(135deg,#FFFFFF,#E5E5EA)' },
    { id: 'sunset', name: '落日', grad: ['#FCE7B2', '#E8832A'], text: '#2D2614', lightInk: true, swatch: 'linear-gradient(180deg,#FCE7B2,#E8832A)' },
    { id: 'ocean', name: '海盐', grad: ['#EAF4FF', '#9DC9F8'], text: '#0D325E', lightInk: true, swatch: 'linear-gradient(135deg,#EAF4FF,#9DC9F8)' },
    { id: 'sage', name: '苔原', grad: ['#EFF7F2', '#BDD8C6'], text: '#1B4332', lightInk: true, swatch: 'linear-gradient(135deg,#EFF7F2,#BDD8C6)' },
    { id: 'aurora', name: '暮光', grad: ['#272A5E', '#5E3D7A'], text: '#F8FAFC', lightInk: false, swatch: 'linear-gradient(135deg,#272A5E,#5E3D7A)' }
  ];

  const NUM_FONT_MAP = {
    rounded: 'ui-rounded, "SF Pro Rounded", "Nunito", -apple-system, BlinkMacSystemFont, sans-serif',
    sans: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", sans-serif',
    serif: '"New York", "Noto Serif SC", Georgia, serif'
  };

  const ZH_FONT_MAP = {
    sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
    serif: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
    wenkai: '"LXGW WenKai TC", "Kaiti SC", "STKaiti", serif',
    xiaowei: '"ZCOOL XiaoWei", "Noto Serif SC", "Songti SC", serif',
    calligraphy: '"Ma Shan Zheng", "Kaiti SC", "STKaiti", cursive, serif',
    kuaile: '"ZCOOL KuaiLe", ui-rounded, "Nunito", "PingFang SC", sans-serif'
  };

  function getPosterConfig(ev) {
    return {
      style: ev.posterStyle || 'minimal',
      palette: ev.posterPalette || (THEMES.some((t) => t.id === ev.theme) ? ev.theme : 'ink'),
      useCustomColor: Boolean(ev.posterUseCustomColor),
      colorA: ev.posterColorA || '#18181B',
      colorB: ev.posterColorB || '#2B2B31',
      inkMode: ev.posterInkMode || 'auto', // auto | dark | light
      dim: typeof ev.posterDim === 'number' ? ev.posterDim : 0.4,
      numFont: ev.posterNumFont || 'global',
      zhFont: ev.posterZhFont || 'global',
      quote: ev.posterQuote || '',
      showDate: ev.posterShowDate !== false,
      showWeekday: Boolean(ev.posterShowWeekday),
      datePos: ev.posterDatePos || 'under', // top | under | bottom
      showProg: ev.posterShowProg !== false,
      showBrand: ev.posterShowBrand !== false
    };
  }

  function hexLuminance(hex) {
    const clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return 0.5;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  function resolvePosterVisuals(ev) {
    const cfg = getPosterConfig(ev);
    const pal = getPosterPalette(cfg.palette);
    const grad = cfg.useCustomColor ? [cfg.colorA, cfg.colorB] : pal.grad;
    const hasBg = Boolean(ev.bgImage);
    let isLightInk;
    if (cfg.inkMode === 'dark') isLightInk = true;
    else if (cfg.inkMode === 'light') isLightInk = false;
    else if (hasBg) isLightInk = false;
    else if (cfg.useCustomColor) isLightInk = ((hexLuminance(grad[0]) + hexLuminance(grad[1])) / 2) > 0.55;
    else isLightInk = Boolean(pal.lightInk);

    const ink = cfg.inkMode === 'dark' ? '#141416' : (cfg.inkMode === 'light' ? '#FFFFFF' : (hasBg ? '#FFFFFF' : (cfg.useCustomColor ? (isLightInk ? '#141416' : '#FFFFFF') : pal.text)));
    const sub = isLightInk ? 'rgba(20,20,22,0.58)' : 'rgba(255,255,255,0.78)';
    const lineCol = isLightInk ? 'rgba(20,20,22,0.14)' : 'rgba(255,255,255,0.22)';
    const zhFont = cfg.zhFont === 'global'
      ? (getComputedStyle(document.body).getPropertyValue('--zh-font').trim() || ZH_FONT_MAP.sans)
      : (ZH_FONT_MAP[cfg.zhFont] || ZH_FONT_MAP.sans);
    const numFont = cfg.numFont === 'global'
      ? (getComputedStyle(document.body).getPropertyValue('--num-font').trim() || NUM_FONT_MAP.rounded)
      : (NUM_FONT_MAP[cfg.numFont] || NUM_FONT_MAP.rounded);

    return { cfg, pal, grad, hasBg, isLightInk, ink, sub, lineCol, zhFont, numFont };
  }

  function getPosterPalette(id) {
    return POSTER_PALETTES.find((p) => p.id === id) || getTheme(id) || POSTER_PALETTES[0];
  }

  const BRAND_WORDMARK_HTML = `
    <svg class="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="currentColor"/>
      <circle cx="17" cy="23" r="6.8" stroke="var(--brand-mark-ink, #FFFFFF)" stroke-width="4"/>
      <rect x="22" y="9" width="4" height="21" rx="2" fill="var(--brand-mark-ink, #FFFFFF)"/>
      <circle cx="30.5" cy="11.5" r="2.8" fill="#0A6CFF"/>
    </svg>
    <span class="brand-word"><strong>day</strong><em>lite</em></span>`;

  const POSTER_BRAND_HTML = `
    <span class="poster-brand" aria-label="day lite">
      <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect width="40" height="40" rx="11" fill="currentColor" fill-opacity="0.16"/>
        <circle cx="17" cy="23" r="6.8" stroke="currentColor" stroke-width="4"/>
        <rect x="22" y="9" width="4" height="21" rx="2" fill="currentColor"/>
        <circle cx="30.5" cy="11.5" r="2.8" fill="#0A6CFF"/>
      </svg>
      <span><strong>day</strong><em>lite</em></span>
    </span>`;

  function drawBrandLockupCanvas(ctx, x, y, fontSize, ink, sub, align = 'right') {
    const iconSize = Math.round(fontSize * 1.18);
    const gap = Math.round(fontSize * 0.34);
    const wordFont1 = `800 ${fontSize}px ${NUM_FONT_MAP.rounded}`;
    const wordFont2 = `500 ${fontSize}px ${NUM_FONT_MAP.rounded}`;

    ctx.save();
    ctx.font = wordFont1;
    const w1 = ctx.measureText('day').width;
    ctx.font = wordFont2;
    const w2 = ctx.measureText(' lite').width;
    const totalW = iconSize + gap + w1 + w2;

    let startX = x;
    if (align === 'right') startX = x - totalW;
    else if (align === 'center') startX = x - totalW / 2;

    // Mini mark icon
    const iy = y - iconSize * 0.78;
    const r = iconSize * 0.27;
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = ink;
    roundRect(ctx, startX, iy, iconSize, iconSize, r);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(startX, iy);
    const s = iconSize / 40;
    ctx.scale(s, s);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.arc(17, 23, 6.8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = ink;
    roundRect(ctx, 22, 9, 4, 21, 2); ctx.fill();
    ctx.fillStyle = '#0A6CFF';
    ctx.beginPath(); ctx.arc(30.5, 11.5, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Wordmark
    ctx.textAlign = 'left';
    const tx = startX + iconSize + gap;
    ctx.fillStyle = ink;
    ctx.font = wordFont1;
    ctx.fillText('day', tx, y);
    ctx.fillStyle = sub;
    ctx.font = wordFont2;
    ctx.fillText(' lite', tx + w1, y);
    ctx.restore();
  }

  function drawCoverImage(ctx, img, x, y, w, h) {
    const ratio = Math.max(w / img.width, h / img.height);
    const nw = img.width * ratio, nh = img.height * ratio;
    ctx.drawImage(img, x + (w - nw) / 2, y + (h - nh) / 2, nw, nh);
  }

  function renderPosterCanvas(ev, onReady) {
    const canvas = $('posterCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const info = computeEvent(ev);
    const vis = resolvePosterVisuals(ev);
    const { cfg, pal, grad, ink, sub, lineCol, zhFont, numFont } = vis;
    const fullTitle = ev.title + info.status;
    const posterDateText = formatDateText(info, cfg.showWeekday);

    const draw = (bgImg) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#ECECEF';
      ctx.fillRect(0, 0, W, H);

      const cx = 48, cy = 48, cw = W - 96, ch = H - 96;
      const paintBg = (x, y, w, h, darkOverlay = true) => {
        if (bgImg) {
          drawCoverImage(ctx, bgImg, x, y, w, h);
          if (darkOverlay && cfg.dim > 0) {
            const ov = ctx.createLinearGradient(0, y, 0, y + h);
            ov.addColorStop(0, `rgba(0,0,0,${(cfg.dim * 0.55).toFixed(2)})`);
            ov.addColorStop(0.5, `rgba(0,0,0,${(cfg.dim * 0.35).toFixed(2)})`);
            ov.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, cfg.dim * 1.18).toFixed(2)})`);
            ctx.fillStyle = ov;
            ctx.fillRect(x, y, w, h);
          }
        } else {
          const g = ctx.createLinearGradient(x, y, x + w, y + h);
          g.addColorStop(0, grad[0]);
          g.addColorStop(1, grad[1]);
          ctx.fillStyle = g;
          ctx.fillRect(x, y, w, h);
        }
      };

      if (cfg.style === 'polaroid') {
        // Tactile white instant-photo frame
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.18)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 18;
        ctx.fillStyle = '#FAF9F6';
        roundRect(ctx, cx, cy, cw, ch, 26);
        ctx.fill();
        ctx.restore();

        const px = cx + 38, py = cy + 38, pw = cw - 76, ph = ch - 230;
        ctx.save();
        roundRect(ctx, px, py, pw, ph, 12);
        ctx.clip();
        paintBg(px, py, pw, ph, true);

        if (cfg.showBrand) {
          ctx.textAlign = 'left';
          ctx.fillStyle = sub;
          ctx.font = `600 24px ${zhFont}`;
          ctx.fillText(ev.category, px + 36, py + 58);
          drawBrandLockupCanvas(ctx, px + pw - 36, py + 58, 22, ink, sub, 'right');
        }

        ctx.textAlign = 'left';
        ctx.fillStyle = ink;
        ctx.font = `800 210px ${numFont}`;
        ctx.fillText(String(info.days), px + 32, py + ph - 76);
        const nw = ctx.measureText(String(info.days)).width;
        ctx.font = `600 44px ${zhFont}`;
        ctx.fillText('天', px + 48 + nw, py + ph - 82);

        if (cfg.showProg && info.progress) {
          ctx.fillStyle = lineCol;
          roundRect(ctx, px + 36, py + ph - 38, pw - 72, 8, 4); ctx.fill();
          ctx.fillStyle = ink;
          roundRect(ctx, px + 36, py + ph - 38, Math.max(8, ((pw - 72) * info.progress.pct) / 100), 8, 4); ctx.fill();
        }
        ctx.restore();

        // Chin caption
        if (cfg.showDate && cfg.datePos === 'top') {
          ctx.textAlign = 'center';
          ctx.fillStyle = sub;
          ctx.font = `500 24px ${zhFont}`;
          ctx.fillText(posterDateText, px + pw / 2, py + 98);
        } else if (cfg.showDate && cfg.datePos === 'topright') {
          ctx.textAlign = 'right';
          ctx.fillStyle = sub;
          ctx.font = `500 22px ${zhFont}`;
          ctx.fillText(posterDateText, px + pw - 36, py + (cfg.showBrand ? 96 : 58));
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = '#1D1D1F';
        ctx.font = `700 44px ${zhFont}`;
        ctx.fillText(fullTitle.slice(0, 12), px, py + ph + 78);
        if (cfg.showDate && cfg.datePos === 'under') {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#86868B';
          ctx.font = `500 24px ${zhFont}`;
          ctx.fillText(posterDateText, px + pw, py + ph + 74);
        }
        if (cfg.quote) {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#5C5C63';
          ctx.font = `500 26px ${zhFont}`;
          ctx.fillText(cfg.quote.slice(0, 26), px, py + ph + 132);
        }
        if (cfg.showDate && cfg.datePos === 'bottom') {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#86868B';
          ctx.font = `500 24px ${zhFont}`;
          ctx.fillText(posterDateText, px, py + ph + (cfg.quote ? 172 : 128));
        }
      } else if (cfg.style === 'ticket') {
        ctx.save();
        roundRect(ctx, cx, cy, cw, ch, 40);
        ctx.clip();
        paintBg(cx, cy, cw, ch, true);

        const perfY = cy + Math.round(ch * 0.58);
        ctx.textAlign = 'left';
        ctx.fillStyle = sub;
        ctx.font = `600 24px ${zhFont}`;
        ctx.fillText(ev.category, cx + 56, cy + 78);
        ctx.textAlign = 'right';
        ctx.font = '600 22px ui-monospace, Menlo, monospace';
        ctx.fillText(`NO. ${String(info.days).padStart(4, '0')}`, cx + cw - 56, cy + 78);

        if (cfg.showDate && cfg.datePos === 'top') {
          ctx.textAlign = 'left';
          ctx.fillStyle = sub;
          ctx.font = `500 24px ${zhFont}`;
          ctx.fillText(posterDateText, cx + 56, cy + 128);
        } else if (cfg.showDate && cfg.datePos === 'topright') {
          ctx.textAlign = 'right';
          ctx.fillStyle = sub;
          ctx.font = `500 22px ${zhFont}`;
          ctx.fillText(posterDateText, cx + cw - 56, cy + 122);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = ink;
        ctx.font = `700 66px ${zhFont}`;
        ctx.fillText(fullTitle.slice(0, 11), cx + 56, cy + 280);
        if (cfg.showDate && cfg.datePos === 'under') {
          ctx.fillStyle = sub;
          ctx.font = `500 28px ${zhFont}`;
          ctx.fillText(posterDateText, cx + 56, cy + 338);
        }
        if (cfg.quote) {
          ctx.fillStyle = sub;
          ctx.font = `500 26px ${zhFont}`;
          ctx.fillText(cfg.quote.slice(0, 24), cx + 56, cy + 412);
        }

        // Dashed perforation line (stops cleanly before notches)
        ctx.save();
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 12]);
        ctx.beginPath();
        ctx.moveTo(cx + 46, perfY);
        ctx.lineTo(cx + cw - 46, perfY);
        ctx.stroke();
        ctx.restore();

        // Bottom half: big number
        ctx.textAlign = 'left';
        ctx.fillStyle = ink;
        ctx.font = `800 216px ${numFont}`;
        ctx.fillText(String(info.days), cx + 52, perfY + 250);
        const nw = ctx.measureText(String(info.days)).width;
        ctx.font = `600 48px ${zhFont}`;
        ctx.fillText('天', cx + 70 + nw, perfY + 244);

        if (cfg.showProg && info.progress) {
          ctx.fillStyle = lineCol;
          roundRect(ctx, cx + 56, perfY + 312, cw - 112, 8, 4); ctx.fill();
          ctx.fillStyle = ink;
          roundRect(ctx, cx + 56, perfY + 312, Math.max(8, ((cw - 112) * info.progress.pct) / 100), 8, 4); ctx.fill();
        }
        if (cfg.showDate && cfg.datePos === 'bottom') {
          ctx.fillStyle = sub;
          ctx.font = `500 24px ${zhFont}`;
          ctx.textAlign = 'left';
          ctx.fillText(posterDateText, cx + 56, cy + ch - 96);
        }
        if (cfg.showBrand) {
          ctx.fillStyle = sub;
          ctx.font = `600 22px ${zhFont}`;
          ctx.textAlign = 'left';
          ctx.fillText('ADMIT ONE · TIME TICKET', cx + 56, cy + ch - 48);
          drawBrandLockupCanvas(ctx, cx + cw - 56, cy + ch - 48, 20, ink, sub, 'right');
        }
        ctx.restore();

        // Ticket notches cut from outer bg
        ctx.fillStyle = '#ECECEF';
        ctx.beginPath(); ctx.arc(cx, perfY, 34, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + cw, perfY, 34, 0, Math.PI * 2); ctx.fill();
      } else if (cfg.style === 'lockscreen') {
        ctx.save();
        roundRect(ctx, cx, cy, cw, ch, 56);
        ctx.clip();
        paintBg(cx, cy, cw, ch, true);

        if (cfg.showDate && cfg.datePos === 'top') {
          ctx.textAlign = 'center';
          ctx.fillStyle = sub;
          ctx.font = `500 26px ${zhFont}`;
          ctx.fillText(posterDateText, W / 2, cy + 108);
        } else if (cfg.showDate && cfg.datePos === 'topright') {
          ctx.textAlign = 'right';
          ctx.fillStyle = sub;
          ctx.font = `500 24px ${zhFont}`;
          ctx.fillText(posterDateText, cx + cw - 56, cy + 84);
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = sub;
        ctx.font = `600 32px ${zhFont}`;
        ctx.fillText(fullTitle.slice(0, 12), W / 2, cy + 168);

        // Translucent gradient lock-screen digits
        const numGrad = ctx.createLinearGradient(0, cy + 190, 0, cy + 440);
        numGrad.addColorStop(0, ink);
        numGrad.addColorStop(1, bgImg || !pal.lightInk ? 'rgba(255,255,255,0.42)' : 'rgba(20,20,22,0.38)');
        ctx.fillStyle = numGrad;
        ctx.font = `800 264px ${numFont}`;
        ctx.fillText(String(info.days), W / 2, cy + 418);

        ctx.fillStyle = sub;
        ctx.font = `600 34px ${zhFont}`;
        ctx.fillText('DAYS', W / 2, cy + 476);

        if (cfg.showDate && cfg.datePos === 'under') {
          ctx.fillStyle = sub;
          ctx.font = `500 28px ${zhFont}`;
          ctx.fillText(posterDateText, W / 2, cy + 530);
        }

        if (cfg.quote) {
          ctx.fillStyle = ink;
          ctx.font = `500 28px ${zhFont}`;
          ctx.fillText(cfg.quote.slice(0, 22), W / 2, cy + ch - 252);
        }

        if (cfg.showProg && info.progress) {
          const pw = cw - 180;
          const px = W / 2 - pw / 2;
          const py = cy + ch - 216;
          ctx.fillStyle = lineCol;
          roundRect(ctx, px, py, pw, 8, 4); ctx.fill();
          ctx.fillStyle = ink;
          roundRect(ctx, px, py, Math.max(8, (pw * info.progress.pct) / 100), 8, 4); ctx.fill();
        }

        if ((cfg.showDate && cfg.datePos === 'bottom') || cfg.showBrand) {
          const pillW = 460, pillH = 104;
          const px = W / 2 - pillW / 2, py = cy + ch - 178;
          ctx.fillStyle = bgImg || !pal.lightInk ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.08)';
          roundRect(ctx, px, py, pillW, pillH, 52); ctx.fill();
          ctx.fillStyle = ink;
          ctx.font = `600 26px ${zhFont}`;
          ctx.fillText((cfg.showDate && cfg.datePos === 'bottom') ? posterDateText : ev.category, W / 2, py + 48);
          if (cfg.showBrand) {
            drawBrandLockupCanvas(ctx, W / 2, py + 84, 20, ink, sub, 'center');
          }
        }
        ctx.restore();
      } else {
        // Minimal editorial magazine layout
        ctx.save();
        roundRect(ctx, cx, cy, cw, ch, 48);
        ctx.clip();
        paintBg(cx, cy, cw, ch, true);

        ctx.textAlign = 'left';
        ctx.fillStyle = sub;
        ctx.font = `600 24px ${zhFont}`;
        ctx.fillText(ev.category, cx + 62, cy + 84);
        if (cfg.showBrand) {
          drawBrandLockupCanvas(ctx, cx + cw - 62, cy + 84, 22, ink, sub, 'right');
        }
        ctx.fillStyle = lineCol;
        ctx.fillRect(cx + 62, cy + 112, cw - 124, 2);

        ctx.textAlign = 'left';
        ctx.fillStyle = ink;
        ctx.font = `700 66px ${zhFont}`;
        if (cfg.showDate && cfg.datePos === 'top') {
          ctx.fillStyle = sub;
          ctx.font = `500 24px ${zhFont}`;
          ctx.fillText(posterDateText, cx + 62, cy + 168);
          ctx.fillStyle = ink;
          ctx.font = `700 66px ${zhFont}`;
        } else if (cfg.showDate && cfg.datePos === 'topright') {
          ctx.textAlign = 'right';
          ctx.fillStyle = sub;
          ctx.font = `500 22px ${zhFont}`;
          ctx.fillText(posterDateText, cx + cw - 62, cy + 160);
          ctx.textAlign = 'left';
          ctx.fillStyle = ink;
          ctx.font = `700 66px ${zhFont}`;
        }
        ctx.fillText(fullTitle.slice(0, 11), cx + 62, cy + 292);
        if (cfg.showDate && cfg.datePos === 'under') {
          ctx.fillStyle = sub;
          ctx.font = `500 28px ${zhFont}`;
          ctx.fillText(posterDateText, cx + 62, cy + 350);
        }
        if (cfg.quote) {
          ctx.fillStyle = sub;
          ctx.font = `500 28px ${zhFont}`;
          ctx.fillText(cfg.quote.slice(0, 22), cx + 62, cy + 432);
        }

        ctx.fillStyle = ink;
        ctx.font = `800 228px ${numFont}`;
        ctx.fillText(String(info.days), cx + 52, cy + ch - 210);
        const nw = ctx.measureText(String(info.days)).width;
        ctx.font = `600 50px ${zhFont}`;
        ctx.fillText('天', cx + 70 + nw, cy + ch - 216);

        if (cfg.showProg && info.progress) {
          ctx.fillStyle = sub;
          ctx.font = `600 22px ${zhFont}`;
          ctx.textAlign = 'left';
          ctx.fillText(info.progress.label, cx + 62, cy + ch - 142);
          ctx.textAlign = 'right';
          ctx.fillText(`${info.progress.pct.toFixed(1)}%`, cx + cw - 62, cy + ch - 142);
          ctx.fillStyle = lineCol;
          roundRect(ctx, cx + 62, cy + ch - 122, cw - 124, 8, 4); ctx.fill();
          ctx.fillStyle = ink;
          roundRect(ctx, cx + 62, cy + ch - 122, Math.max(8, ((cw - 124) * info.progress.pct) / 100), 8, 4); ctx.fill();
        }

        ctx.fillStyle = lineCol;
        ctx.fillRect(cx + 62, cy + ch - 82, cw - 124, 2);
        ctx.fillStyle = sub;
        ctx.font = `600 20px ${zhFont}`;
        ctx.textAlign = 'left';
        ctx.fillText((cfg.showDate && cfg.datePos === 'bottom') ? posterDateText : formatYMD(new Date()), cx + 62, cy + ch - 44);
        ctx.textAlign = 'right';
        ctx.fillText(ev.repeat === 'yearly' ? 'ANNUAL' : 'MOMENT', cx + cw - 62, cy + ch - 44);
        ctx.restore();
      }

      if (onReady) onReady(canvas);
    };

    if (ev.bgImage) {
      const img = new Image();
      img.onload = () => draw(img);
      img.onerror = () => draw(null);
      img.src = ev.bgImage;
    } else draw(null);
  }

  function renderDetailCard(ev) {
    const info = computeEvent(ev);
    const vis = resolvePosterVisuals(ev);
    const { cfg, grad, hasBg, ink, zhFont, numFont } = vis;
    const card = $('detailCard');
    const fullTitle = `${escapeHtml(ev.title)}${info.status}`;
    const quoteHtml = cfg.quote ? `<div class="detail-quote">${escapeHtml(cfg.quote)}</div>` : '';
    const progHtml = (cfg.showProg && info.progress) ? `
      <div class="detail-prog">
        <div class="detail-prog-label">
          <span>${escapeHtml(info.progress.label)}</span>
          <span>${info.progress.pct.toFixed(1)}%</span>
        </div>
        <div class="detail-prog-track"><i data-width="${info.progress.pct.toFixed(1)}" style="width:0%"></i></div>
      </div>
    ` : '';

    card.className = `detail-card style-${cfg.style} ${hasBg ? 'has-bg' : ''}`;
    card.style.setProperty('--poster-dim', String(cfg.dim));
    card.style.fontFamily = zhFont;
    card.style.setProperty('--num-font', numFont);

    const posterDateText = escapeHtml(formatDateText(info, cfg.showWeekday));
    const dateEl = cfg.showDate ? `<div class="detail-date">${posterDateText}</div>` : '';

    if (cfg.style === 'polaroid') {
      card.style.background = '#FAF9F6';
      card.style.color = '#1D1D1F';
      const innerBg = hasBg
        ? `background:url('${ev.bgImage}') center/cover no-repeat;color:${ink};`
        : `background:linear-gradient(155deg,${grad[0]},${grad[1]});color:${ink};`;
      card.innerHTML = `
        <div class="polaroid-frame ${hasBg ? 'has-bg' : ''}" style="${innerBg}">
          <div>
            <div class="detail-top">
              <span>${escapeHtml(ev.category)}</span>
              ${cfg.showBrand ? POSTER_BRAND_HTML : '<span></span>'}
            </div>
            ${(cfg.showDate && (cfg.datePos === 'top' || cfg.datePos === 'topright')) ? `<div class="detail-date" style="margin-top:8px${cfg.datePos === 'topright' ? ';text-align:right' : ''}">${posterDateText}</div>` : ''}
          </div>
          <div class="detail-bottom">
            <div class="detail-num-row">
              <span class="detail-num">${info.days}</span>
              <span class="detail-unit">天</span>
            </div>
            ${progHtml}
          </div>
        </div>
        <div class="polaroid-chin">
          <div class="polaroid-chin-row">
            <span class="polaroid-chin-title">${fullTitle}</span>
            ${(cfg.showDate && cfg.datePos === 'under') ? `<span class="polaroid-chin-date">${posterDateText}</span>` : ''}
          </div>
          ${cfg.quote ? `<div class="polaroid-chin-quote">${escapeHtml(cfg.quote)}</div>` : ''}
          ${(cfg.showDate && cfg.datePos === 'bottom') ? `<div class="polaroid-chin-date" style="margin-top:4px">${posterDateText}</div>` : ''}
        </div>
      `;
    } else if (cfg.style === 'ticket') {
      card.style.background = hasBg ? `url('${ev.bgImage}') center/cover no-repeat` : `linear-gradient(155deg,${grad[0]},${grad[1]})`;
      card.style.color = ink;
      card.innerHTML = `
        <div>
          <div class="detail-top">
            <span>${escapeHtml(ev.category)}</span>
            <span class="ticket-serial">NO. ${String(info.days).padStart(4, '0')}</span>
          </div>
          ${(cfg.showDate && (cfg.datePos === 'top' || cfg.datePos === 'topright')) ? `<div class="detail-date" style="margin-top:8px${cfg.datePos === 'topright' ? ';text-align:right' : ''}">${posterDateText}</div>` : ''}
        </div>
        <div class="detail-mid">
          <div class="detail-title">${fullTitle}</div>
          ${(cfg.showDate && cfg.datePos === 'under') ? dateEl : ''}
          ${quoteHtml}
        </div>
        <div class="ticket-perf" aria-hidden="true"></div>
        <div class="detail-bottom">
          <div class="detail-num-row">
            <span class="detail-num">${info.days}</span>
            <span class="detail-unit">天</span>
          </div>
          ${progHtml}
          ${(cfg.showDate && cfg.datePos === 'bottom') ? dateEl : ''}
          ${cfg.showBrand ? `<div class="detail-foot-stamp"><span>TIME TICKET</span>${POSTER_BRAND_HTML}</div>` : ''}
        </div>
      `;
    } else if (cfg.style === 'lockscreen') {
      card.style.background = hasBg ? `url('${ev.bgImage}') center/cover no-repeat` : `linear-gradient(175deg,${grad[0]},${grad[1]})`;
      card.style.color = ink;
      card.style.setProperty('--lock-ink', ink);
      card.innerHTML = `
        ${(cfg.showDate && cfg.datePos === 'topright') ? `<div class="detail-date" style="position:absolute;top:22px;right:22px;text-align:right">${posterDateText}</div>` : ''}
        <div class="lock-top">
          ${(cfg.showDate && cfg.datePos === 'top') ? `<div class="detail-date" style="margin-bottom:4px">${posterDateText}</div>` : ''}
          <div class="lock-kicker">${fullTitle}</div>
          <div class="lock-big-num">${info.days}</div>
          <div class="lock-unit">DAYS</div>
          ${(cfg.showDate && cfg.datePos === 'under') ? `<div class="detail-date" style="margin-top:6px">${posterDateText}</div>` : ''}
        </div>
        ${cfg.quote ? `<div class="detail-quote">${escapeHtml(cfg.quote)}</div>` : '<div></div>'}
        ${progHtml ? `<div style="width:100%;padding:0 10px">${progHtml}</div>` : ''}
        ${((cfg.showDate && cfg.datePos === 'bottom') || cfg.showBrand) ? `
          <div class="lock-bottom-pill">
            ${(cfg.showDate && cfg.datePos === 'bottom') ? `<span>${posterDateText}</span>` : `<span>${escapeHtml(ev.category)}</span>`}
            ${cfg.showBrand ? POSTER_BRAND_HTML : ''}
          </div>
        ` : '<div></div>'}
      `;
    } else {
      card.style.background = hasBg ? `url('${ev.bgImage}') center/cover no-repeat` : `linear-gradient(155deg,${grad[0]},${grad[1]})`;
      card.style.color = ink;
      card.innerHTML = `
        <div>
          <div class="detail-top">
            <span>${escapeHtml(ev.category)}</span>
            ${cfg.showBrand ? POSTER_BRAND_HTML : '<span></span>'}
          </div>
          <div class="detail-rule"></div>
          ${(cfg.showDate && (cfg.datePos === 'top' || cfg.datePos === 'topright')) ? `<div class="detail-date" style="margin-top:10px${cfg.datePos === 'topright' ? ';text-align:right' : ''}">${posterDateText}</div>` : ''}
        </div>
        <div class="detail-mid">
          <div class="detail-title">${fullTitle}</div>
          ${(cfg.showDate && cfg.datePos === 'under') ? dateEl : ''}
          ${quoteHtml}
        </div>
        <div class="detail-bottom">
          <div class="detail-num-row">
            <span class="detail-num">${info.days}</span>
            <span class="detail-unit">天</span>
          </div>
          ${progHtml}
          <div class="detail-foot-stamp">
            <span>${(cfg.showDate && cfg.datePos === 'bottom') ? posterDateText : formatYMD(new Date())}</span>
            <span>${ev.repeat === 'yearly' ? 'ANNUAL' : 'MOMENT'}</span>
          </div>
        </div>
      `;
    }

    if (cfg.style === 'ticket') {
      const syncNotch = () => {
        const perf = card.querySelector('.ticket-perf');
        if (perf) {
          card.style.setProperty('--notch-y', `${perf.offsetTop + perf.offsetHeight / 2}px`);
        }
      };
      syncNotch();
      requestAnimationFrame(syncNotch);
    } else {
      card.style.removeProperty('--notch-y');
    }

    requestAnimationFrame(() => {
      card.querySelectorAll('[data-width]').forEach((el) => {
        el.style.width = el.dataset.width + '%';
      });
    });
  }

  function syncPosterStudioUI(ev) {
    const cfg = getPosterConfig(ev);
    document.querySelectorAll('#posterStyleChips button').forEach((b) => {
      b.classList.toggle('active', b.dataset.pstyle === cfg.style);
    });
    $('posterPaletteSwatches').innerHTML = POSTER_PALETTES.map((p) => `
      <button type="button" class="studio-swatch ${!cfg.useCustomColor && cfg.palette === p.id ? 'active' : ''}" data-ppal="${p.id}" title="${p.name}" style="background:${p.swatch}"></button>
    `).join('');
    $('posterPaletteSwatches').querySelectorAll('[data-ppal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateCurrentPoster({ posterPalette: btn.dataset.ppal, posterUseCustomColor: false });
      });
    });
    $('posterColorA').value = cfg.colorA;
    $('posterColorB').value = cfg.colorB;
    $('btnPosterUseCustomColor').classList.toggle('active', cfg.useCustomColor);
    document.querySelectorAll('#posterInkChips button').forEach((b) => {
      b.classList.toggle('active', b.dataset.pink === cfg.inkMode);
    });
    document.querySelectorAll('#posterNumFontChips button').forEach((b) => {
      b.classList.toggle('active', b.dataset.pnumfont === cfg.numFont);
    });
    document.querySelectorAll('#posterZhFontChips button').forEach((b) => {
      b.classList.toggle('active', b.dataset.pzhfont === cfg.zhFont);
    });
    $('posterQuoteInput').value = cfg.quote;
    $('togShowDate').classList.toggle('active', cfg.showDate);
    $('togShowWeekday').classList.toggle('active', cfg.showWeekday);
    const hasProgData = Boolean(computeEvent(ev).progress);
    $('togShowProg').classList.toggle('active', cfg.showProg && hasProgData);
    $('togShowProg').style.opacity = hasProgData ? '1' : '0.5';
    $('togShowProg').title = hasProgData ? '显示或隐藏进度条' : '需先在「修改」中填写起始日期或设为每年重复';
    $('togShowBrand').classList.toggle('active', cfg.showBrand);
    $('posterDatePosRow').hidden = !cfg.showDate;
    document.querySelectorAll('#posterDatePosChips button').forEach((b) => {
      b.classList.toggle('active', b.dataset.pdpos === cfg.datePos);
    });
    $('btnPosterRecrop').hidden = !ev.bgImage;
    $('btnPosterClearBg').hidden = !ev.bgImage;
    $('posterDimWrap').hidden = !ev.bgImage;
    $('posterDimRange').value = Math.round(cfg.dim * 100);
  }

  function updateCurrentPoster(patch) {
    const ev = state.events.find((e) => e.id === state.currentPosterEventId);
    if (!ev) return;
    Object.assign(ev, patch);
    saveEvents();
    renderDetailCard(ev);
    syncPosterStudioUI(ev);
    renderHome();
  }

  function openDetailModal(id) {
    const ev = state.events.find((e) => e.id === id);
    if (!ev) return;
    state.currentPosterEventId = id;
    $('posterStudio').classList.remove('open');
    $('btnDetailCustomize').classList.remove('active');
    document.querySelectorAll('#studioTabs button').forEach((b) => b.classList.toggle('active', b.dataset.stab === 'layout'));
    document.querySelectorAll('.studio-pane').forEach((p) => { p.hidden = p.dataset.spane !== 'layout'; });
    renderDetailCard(ev);
    syncPosterStudioUI(ev);
    openModal('detailModal');
  }

  function downloadEventPoster(id) {
    const ev = state.events.find((e) => e.id === id);
    if (!ev) return;
    renderPosterCanvas(ev, (canvas) => {
      const a = document.createElement('a');
      a.download = `${ev.title}${computeEvent(ev).status}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      showToast('已存为高清图片');
    });
  }

  function openPosterModal(id) {
    const ev = state.events.find((e) => e.id === id);
    if (!ev) return;
    state.currentPosterEventId = id;
    renderPosterCanvas(ev);
    openModal('posterModal');
  }

  let widgetPrefs = {
    size: 'small',
    style: 'light',
    colorA: '#1E293B',
    colorB: '#3B82F6',
    bgImage: '',
    dim: 0.35,
    inkMode: 'light' // light | dark | auto
  };

  function resolveWidgetColors(ev) {
    const vis = resolvePosterVisuals(ev);
    if (widgetPrefs.style === 'dark') {
      return { bgType: 'solid', colorA: '#1A1A1E', colorB: '#1A1A1E', ink: '#F5F5F7', sub: 'rgba(245,245,247,0.65)', hasBg: false };
    }
    if (widgetPrefs.style === 'gradient') {
      return { bgType: 'grad', colorA: vis.grad[0], colorB: vis.grad[1], ink: vis.ink, sub: vis.sub, hasBg: false };
    }
    if (widgetPrefs.style === 'custom') {
      const hasBg = Boolean(widgetPrefs.bgImage);
      let isDarkText = false;
      if (widgetPrefs.inkMode === 'dark') isDarkText = true;
      else if (widgetPrefs.inkMode === 'light') isDarkText = false;
      else if (hasBg) isDarkText = false;
      else isDarkText = ((hexLuminance(widgetPrefs.colorA) + hexLuminance(widgetPrefs.colorB)) / 2) > 0.56;
      return {
        bgType: hasBg ? 'image' : 'grad',
        colorA: widgetPrefs.colorA,
        colorB: widgetPrefs.colorB,
        ink: isDarkText ? '#111113' : '#FFFFFF',
        sub: isDarkText ? 'rgba(17,17,19,0.62)' : 'rgba(255,255,255,0.78)',
        hasBg
      };
    }
    return { bgType: 'solid', colorA: '#FFFFFF', colorB: '#FFFFFF', ink: '#111113', sub: 'rgba(17,17,19,0.58)', hasBg: false };
  }

  function renderWidgetPreview(ev) {
    const info = computeEvent(ev);
    const stage = $('widgetStage');
    const preview = $('widgetPreview');
    const fakeIcons = $('widgetFakeIcons');
    if (appearance.wallpaper) {
      stage.style.backgroundImage = `url('${appearance.wallpaper}')`;
    } else {
      stage.style.backgroundImage = '';
    }

    const wc = resolveWidgetColors(ev);
    preview.className = `widget-preview size-${widgetPrefs.size} style-${widgetPrefs.style} ${wc.hasBg ? 'has-wbg' : ''}`;
    preview.style.setProperty('--w-dim', String(widgetPrefs.dim));
    if (wc.hasBg) {
      preview.style.background = `url('${widgetPrefs.bgImage}') center/cover no-repeat`;
      preview.style.color = wc.ink;
    } else if (widgetPrefs.style === 'gradient' || widgetPrefs.style === 'custom') {
      preview.style.background = `linear-gradient(145deg, ${wc.colorA}, ${wc.colorB})`;
      preview.style.color = wc.ink;
    } else {
      preview.style.background = '';
      preview.style.color = '';
    }

    $('widgetCustomBox').hidden = widgetPrefs.style !== 'custom';
    $('btnWidgetClearBg').hidden = !widgetPrefs.bgImage;
    $('widgetDimWrap').hidden = !widgetPrefs.bgImage;
    $('widgetColorA').value = widgetPrefs.colorA;
    $('widgetColorB').value = widgetPrefs.colorB;
    $('widgetDimRange').value = Math.round(widgetPrefs.dim * 100);
    document.querySelectorAll('#widgetInkSeg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.wink === widgetPrefs.inkMode);
    });

    fakeIcons.hidden = widgetPrefs.size === 'medium';
    const fullTitle = `${escapeHtml(ev.title)}${info.status}`;
    const dt = escapeHtml(formatDateText(info, false));

    if (widgetPrefs.size === 'medium') {
      preview.innerHTML = `
        <div class="w-top">
          <span class="w-title">${fullTitle}</span>
          <span class="w-date" style="margin:0">${dt}</span>
        </div>
        <div class="w-body-med">
          <div style="flex:1;min-width:0">
            <div style="font-size:11px;opacity:.7">${escapeHtml(ev.category)} · day lite</div>
            ${info.progress ? `<div class="w-prog"><i style="width:${info.progress.pct.toFixed(1)}%"></i></div>` : ''}
          </div>
          <div class="w-num-row">
            <span class="w-num">${info.days}</span>
            <span class="w-unit">天</span>
          </div>
        </div>
      `;
    } else {
      preview.innerHTML = `
        <div class="w-top">
          <span class="w-title">${fullTitle}</span>
          <span class="w-dot ${info.kind}"></span>
        </div>
        <div>
          <div class="w-num-row">
            <span class="w-num">${info.days}</span>
            <span class="w-unit">天</span>
          </div>
          <div class="w-date">${dt}</div>
        </div>
      `;
    }
  }

  function compressDataUrlForWidget(dataUrl, size) {
    return new Promise((resolve) => {
      if (!dataUrl) return resolve('');
      const img = new Image();
      img.onload = () => {
        const tw = size === 'medium' ? 660 : 360;
        const th = size === 'medium' ? 306 : 360;
        const canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext('2d');
        const ratio = Math.max(tw / img.width, th / img.height);
        const nw = img.width * ratio;
        const nh = img.height * ratio;
        ctx.drawImage(img, (tw - nw) / 2, (th - nh) / 2, nw, nh);
        const out = canvas.toDataURL('image/jpeg', 0.72);
        resolve(out.split(',')[1] || '');
      };
      img.onerror = () => resolve('');
      img.src = dataUrl;
    });
  }

  let widgetBgBase64Cache = '';

  function generateScriptableCode(ev, bgBase64 = '') {
    const info = computeEvent(ev);
    const wc = resolveWidgetColors(ev);
    const size = widgetPrefs.size;
    const presentCall = size === 'medium' ? 'w.presentMedium()' : 'w.presentSmall()';
    const embedBg = widgetPrefs.style === 'custom' && Boolean(widgetPrefs.bgImage) ? bgBase64 : '';

    return `// day lite · iOS 桌面小组件 (Scriptable · ${size === 'medium' ? '中号 4×2' : '小号 2×2'})
// ✨ 已内嵌你在 day lite 里选好的背景图与配色，粘贴直接运行即可！
// 💡 长按桌面小组件 -> 编辑 -> Parameter 填入「标题|YYYY-MM-DD」可免改代码换内容

let TITLE = ${JSON.stringify(ev.title)};
let TARGET = ${JSON.stringify(formatISO(info.targetDate))};
const REPEAT = ${JSON.stringify(ev.repeat)};
const MODE = ${JSON.stringify(ev.mode)};
const COLOR_A = ${JSON.stringify(wc.colorA)};
const COLOR_B = ${JSON.stringify(wc.colorB)};
const INK_HEX = ${JSON.stringify(wc.ink)};
const BG_DIM = ${JSON.stringify(Number(widgetPrefs.dim.toFixed(2)))};
const BG_BASE64 = ${JSON.stringify(embedBg)};

if (args.widgetParameter) {
  const parts = args.widgetParameter.split('|').map(s => s.trim());
  if (parts[0]) TITLE = parts[0];
  if (parts[1] && /^\\d{4}-\\d{1,2}-\\d{1,2}$/.test(parts[1])) TARGET = parts[1];
}

function buildWidget() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = TARGET.split('-').map(Number);
  let target = new Date(y, m - 1, d);
  if (REPEAT === 'yearly' && MODE !== 'countup') {
    const c = new Date(today.getFullYear(), m - 1, d);
    target = c >= today ? c : new Date(today.getFullYear() + 1, m - 1, d);
  }
  const diff = Math.round((target - today) / 86400000);
  const days = Math.abs(diff);
  const label = diff === 0 ? '就是今天' : (diff > 0 ? '还有' : '已经');

  const w = new ListWidget();
  w.setPadding(16, 16, 16, 16);

  if (BG_BASE64) {
    w.backgroundImage = Image.fromData(Data.fromBase64String(BG_BASE64));
    if (BG_DIM > 0) {
      const ov = new LinearGradient();
      ov.colors = [new Color('#000000', BG_DIM * 0.65), new Color('#000000', Math.min(0.88, BG_DIM * 1.15))];
      ov.locations = [0, 1];
      w.backgroundGradient = ov;
    }
  } else {
    const grad = new LinearGradient();
    grad.colors = [new Color(COLOR_A), new Color(COLOR_B)];
    grad.locations = [0, 1];
    w.backgroundGradient = grad;
  }

  const INK = new Color(INK_HEX);
  const SUB = new Color(INK_HEX, 0.72);

  const t = w.addText(TITLE + label);
  t.font = Font.semiboldSystemFont(${size === 'medium' ? 17 : 14});
  t.textColor = INK;
  t.lineLimit = 1;

  w.addSpacer();

  const row = w.addStack();
  row.bottomAlignContent();
  const n = row.addText(String(days));
  n.font = Font.boldSystemFont(${size === 'medium' ? 52 : 42});
  n.textColor = INK;
  row.addSpacer(4);
  const u = row.addText('天');
  u.font = Font.semiboldSystemFont(13);
  u.textColor = SUB;

  const dt = w.addText(\`\${target.getFullYear()}.\${String(target.getMonth()+1).padStart(2,'0')}.\${String(target.getDate()).padStart(2,'0')}\`);
  dt.font = Font.regularSystemFont(10);
  dt.textColor = SUB;
  return w;
}

const w = buildWidget();
if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  ${presentCall};
}
Script.complete();`;
  }

  function openWidgetModal() {
    if (!state.events.length) return showToast('请先添加一个日子');
    const sel = $('widgetEventSelect');
    sel.innerHTML = state.events.map((e) => `<option value="${e.id}">${escapeHtml(e.title)}</option>`).join('');
    const update = async () => {
      const ev = state.events.find((e) => e.id === sel.value) || state.events[0];
      renderWidgetPreview(ev);
      if (widgetPrefs.style === 'custom' && widgetPrefs.bgImage) {
        widgetBgBase64Cache = await compressDataUrlForWidget(widgetPrefs.bgImage, widgetPrefs.size);
      } else {
        widgetBgBase64Cache = '';
      }
      $('widgetCodeOutput').value = generateScriptableCode(ev, widgetBgBase64Cache);
    };
    window.__refreshWidgetCode = update;
    document.querySelectorAll('#widgetSizeSeg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.wsize === widgetPrefs.size);
      b.onclick = () => {
        widgetPrefs.size = b.dataset.wsize;
        document.querySelectorAll('#widgetSizeSeg button').forEach((x) => x.classList.toggle('active', x === b));
        update();
      };
    });
    document.querySelectorAll('#widgetStyleSeg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.wstyle === widgetPrefs.style);
      b.onclick = () => {
        widgetPrefs.style = b.dataset.wstyle;
        document.querySelectorAll('#widgetStyleSeg button').forEach((x) => x.classList.toggle('active', x === b));
        update();
      };
    });
    $('widgetColorA').oninput = (e) => { widgetPrefs.colorA = e.target.value; widgetPrefs.bgImage = ''; update(); };
    $('widgetColorB').oninput = (e) => { widgetPrefs.colorB = e.target.value; widgetPrefs.bgImage = ''; update(); };
    $('widgetDimRange').oninput = (e) => { widgetPrefs.dim = Number(e.target.value) / 100; update(); };
    $('btnWidgetUseEventBg').onclick = () => {
      const ev = state.events.find((e) => e.id === sel.value) || state.events[0];
      if (!ev) return;
      const vis = resolvePosterVisuals(ev);
      widgetPrefs.colorA = vis.grad[0];
      widgetPrefs.colorB = vis.grad[1];
      widgetPrefs.bgImage = ev.bgImage || '';
      update();
      showToast(ev.bgImage ? '已同步海报背景图' : '已同步海报配色');
    };
    $('btnWidgetClearBg').onclick = () => { widgetPrefs.bgImage = ''; update(); };
    document.querySelectorAll('#widgetInkSeg button').forEach((b) => {
      b.onclick = () => { widgetPrefs.inkMode = b.dataset.wink; update(); };
    });
    sel.onchange = update;
    update();
    openModal('widgetModal');
  }

  function switchTab(tab) {
    const tabs = Array.from(document.querySelectorAll('.tab'));
    const idx = tabs.findIndex((b) => b.dataset.tab === tab);
    if (idx >= 0 && $('tabIndicator')) {
      $('tabIndicator').style.transform = `translateX(${idx * 100}%)`;
    }
    tabs.forEach((b) => {
      const isActive = b.dataset.tab === tab;
      b.classList.toggle('active', isActive);
      if (isActive) {
        b.classList.remove('bounce');
        void b.offsetWidth;
        b.classList.add('bounce');
      }
    });

    const replayPane = (el) => {
      el.classList.remove('enter');
      void el.offsetWidth;
      el.classList.add('enter');
    };

    if (tab === 'home') {
      $('viewHome').hidden = false; $('viewProgress').hidden = true;
      $('navTitle').className = 'app-title brand-lockup';
      $('navTitle').innerHTML = BRAND_WORDMARK_HTML;
      renderHome(); replayPane($('viewHome'));
    } else if (tab === 'progress') {
      $('viewHome').hidden = true; $('viewProgress').hidden = false;
      $('navTitle').className = 'app-title';
      $('navTitle').textContent = '进度';
      renderProgress(); replayPane($('viewProgress'));
    } else if (tab === 'widget') {
      openWidgetModal();
    } else if (tab === 'share') {
      $('shareLinkOutput').value = buildShareUrl(null); openModal('shareModal');
    }
  }

  const THEME_TOP_COLORS = {
    paper: '#F6F6F8',
    dark: '#0D0D10',
    sunset: '#FAF8D8',
    ocean: '#F0F7FF',
    sage: '#F4F9F5',
    aurora: '#141736'
  };

  const THEME_BOTTOM_COLORS = {
    paper: '#F6F6F8',
    dark: '#0D0D10',
    sunset: '#C14E08',
    ocean: '#9EC9F7',
    sage: '#C2DCCB',
    aurora: '#0D0F24'
  };

  function applyAppearance(prefs) {
    const themeId = prefs.theme || 'paper';
    // Apply theme attribute to BOTH <html> and <body> so the root canvas paints seamlessly behind iOS safe areas
    document.documentElement.setAttribute('data-app-theme', themeId);
    document.body.setAttribute('data-app-theme', themeId);
    document.body.setAttribute('data-num-font', prefs.font || 'rounded');
    document.body.setAttribute('data-zh-font', prefs.zhFont || 'sans');
    document.body.classList.toggle('grad-num', prefs.gradNum !== false);
    const hasWp = Boolean(prefs.wallpaper);
    const isDarkTheme = themeId === 'dark' || themeId === 'aurora';
    const topColor = hasWp && isDarkTheme
      ? '#0D0D10'
      : (THEME_TOP_COLORS[themeId] || '#F6F6F8');
    const bottomColor = hasWp
      ? '#0D0D10'
      : (THEME_BOTTOM_COLORS[themeId] || topColor);
    document.documentElement.classList.toggle('has-wallpaper', hasWp);
    document.body.classList.toggle('has-wallpaper', hasWp);
    document.documentElement.style.backgroundColor = bottomColor;
    const metaTheme = $('metaThemeColor');
    if (metaTheme) metaTheme.setAttribute('content', topColor);
    if (hasWp) {
      const scrim = isDarkTheme
        ? 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.38) 100%)'
        : 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.08) 50%, rgba(0,0,0,0.18) 100%)';
      document.documentElement.style.backgroundImage = `${scrim}, url('${prefs.wallpaper}')`;
      document.documentElement.style.backgroundSize = 'cover';
      document.documentElement.style.backgroundPosition = 'center center';
      $('btnClearWallpaper').hidden = false;
    } else {
      document.documentElement.style.backgroundImage = '';
      document.documentElement.style.backgroundSize = '';
      document.documentElement.style.backgroundPosition = '';
      $('btnClearWallpaper').hidden = true;
    }
    $('toggleGradNum').checked = prefs.gradNum !== false;
    $('toggleHomeShowDate').checked = prefs.showDate !== false;
    $('toggleHomeShowWeekday').checked = Boolean(prefs.showWeekday);
    document.querySelectorAll('#heroDatePosSeg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.hpos === (prefs.heroDatePos || 'top'));
    });
    document.querySelectorAll('#fontSeg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.font === (prefs.font || 'rounded'));
    });
    document.querySelectorAll('#zhFontSeg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.zhFont === (prefs.zhFont || 'sans'));
    });
    document.querySelectorAll('#appThemeGrid .app-theme-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.appTheme === (prefs.theme || 'paper'));
    });
  }

  function loadAppearance() {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { theme: 'sunset', font: 'rounded', zhFont: 'sans', gradNum: true, wallpaper: '', showDate: true, showWeekday: false, heroDatePos: 'top' };
  }

  function saveAppearance(prefs) {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch (_) {
      showToast('壁纸图片太大，换一张小点的试试');
    }
  }

  let appearance = { theme: 'sunset', font: 'rounded', zhFont: 'sans', gradNum: true, wallpaper: '', showDate: true, showWeekday: false, heroDatePos: 'top' };

  function renderAppThemeGrid() {
    $('appThemeGrid').innerHTML = APP_THEMES.map((t) => `
      <button type="button" class="app-theme-card ${appearance.theme === t.id ? 'active' : ''}" data-app-theme="${t.id}">
        <div class="theme-thumb" style="background:${t.thumb};color:${t.fg}">14</div>
        <span>${t.name}</span>
      </button>
    `).join('');
    $('appThemeGrid').querySelectorAll('.app-theme-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        appearance.theme = btn.dataset.appTheme;
        saveAppearance(appearance);
        applyAppearance(appearance);
      });
    });
  }

  function bindEvents() {
    $('btnMenu').addEventListener('click', () => {
      const isOpen = $('catDrawer').classList.toggle('open');
      $('btnMenu').classList.toggle('open', isOpen);
    });
    $('btnAdd').addEventListener('click', () => openEventModal());
    $('btnEmptyAdd').addEventListener('click', () => openEventModal());
    function getHomeAspectRatio() {
      const appEl = document.querySelector('.app');
      if (appEl && appEl.clientWidth > 0 && appEl.clientHeight > 0) {
        return Math.min(0.65, Math.max(0.42, appEl.clientWidth / appEl.clientHeight));
      }
      return 0.46;
    }

    $('btnNavPoster').addEventListener('click', () => {
      $('homeBgQuickFile').click();
    });
    $('homeBgQuickFile').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const src = await readFileAsDataUrl(f);
        openCropper(src, getHomeAspectRatio(), (cropped) => {
          appearance.wallpaper = cropped;
          saveAppearance(appearance);
          applyAppearance(appearance);
          showToast('首页背景已更新');
        }, { locked: true, title: '裁剪首页背景' });
      } catch (_) {
        showToast('图片读取失败');
      }
      e.target.value = '';
    });

    $('btnAppearance').addEventListener('click', () => {
      renderAppThemeGrid();
      applyAppearance(appearance);
      openModal('appearanceModal');
    });

    document.querySelectorAll('#fontSeg button').forEach((btn) => {
      btn.addEventListener('click', () => {
        appearance.font = btn.dataset.font;
        saveAppearance(appearance);
        applyAppearance(appearance);
      });
    });

    document.querySelectorAll('#zhFontSeg button').forEach((btn) => {
      btn.addEventListener('click', () => {
        appearance.zhFont = btn.dataset.zhFont;
        saveAppearance(appearance);
        applyAppearance(appearance);
      });
    });

    $('toggleGradNum').addEventListener('change', (e) => {
      appearance.gradNum = e.target.checked;
      saveAppearance(appearance);
      applyAppearance(appearance);
    });

    $('toggleHomeShowDate').addEventListener('change', (e) => {
      appearance.showDate = e.target.checked;
      saveAppearance(appearance);
      renderHome();
    });

    $('toggleHomeShowWeekday').addEventListener('change', (e) => {
      appearance.showWeekday = e.target.checked;
      saveAppearance(appearance);
      renderHome();
    });

    document.querySelectorAll('#heroDatePosSeg button').forEach((btn) => {
      btn.addEventListener('click', () => {
        appearance.heroDatePos = btn.dataset.hpos;
        saveAppearance(appearance);
        applyAppearance(appearance);
        renderHome();
      });
    });

    $('appWallpaperFile').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const src = await readFileAsDataUrl(f);
        openCropper(src, getHomeAspectRatio(), (cropped) => {
          appearance.wallpaper = cropped;
          saveAppearance(appearance);
          applyAppearance(appearance);
          showToast('全局壁纸已应用');
        }, { locked: true, title: '裁剪首页背景' });
      } catch (_) {
        showToast('图片读取失败');
      }
      e.target.value = '';
    });

    $('btnClearWallpaper').addEventListener('click', () => {
      appearance.wallpaper = '';
      saveAppearance(appearance);
      applyAppearance(appearance);
      showToast('已清除壁纸');
    });

    const forceBtn = $('btnForceUpdate');
    if (forceBtn) {
      forceBtn.addEventListener('click', async () => {
        showToast('正在清除缓存并拉取最新版…');
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
          }
        } catch (_) {}
        location.replace(location.pathname + '?v=' + Date.now());
      });
    }

    document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
    document.querySelectorAll('.modal-backdrop').forEach((b) => b.addEventListener('click', (e) => { if (e.target === b) closeModal(b.id); }));

    ['eventCalendarType', 'eventSolarDate', 'eventLunarMonth', 'eventLunarDay', 'eventLunarYear'].forEach((id) => {
      $(id).addEventListener(id === 'eventLunarYear' ? 'input' : 'change', updateCalendarPreviews);
    });

    // Interactive Poster Image Cropper
    const rawPosterSources = Object.create(null);
    const cropState = {
      img: null,
      ratio: 0.75,
      zoom: 1,
      tx: 0,
      ty: 0,
      dragging: false,
      startX: 0,
      startY: 0,
      startTx: 0,
      startTy: 0,
      onConfirm: null
    };

    function getCropMetrics() {
      const stage = $('cropStage');
      const sw = stage.clientWidth || 248;
      const sh = stage.clientHeight || Math.round(sw / cropState.ratio);
      const img = cropState.img;
      const baseScale = img ? Math.max(sw / img.naturalWidth, sh / img.naturalHeight) : 1;
      const scale = baseScale * cropState.zoom;
      const drawW = img ? img.naturalWidth * scale : sw;
      const drawH = img ? img.naturalHeight * scale : sh;
      const maxX = Math.max(0, (drawW - sw) / 2);
      const maxY = Math.max(0, (drawH - sh) / 2);
      return { sw, sh, baseScale, scale, drawW, drawH, maxX, maxY };
    }

    function applyCropTransform() {
      if (!cropState.img) return;
      const m = getCropMetrics();
      cropState.tx = Math.max(-m.maxX, Math.min(m.maxX, cropState.tx));
      cropState.ty = Math.max(-m.maxY, Math.min(m.maxY, cropState.ty));
      const el = $('cropImg');
      el.style.width = `${m.drawW}px`;
      el.style.height = `${m.drawH}px`;
      el.style.transform = `translate(calc(-50% + ${cropState.tx}px), calc(-50% + ${cropState.ty}px))`;
    }

    function setCropRatio(ratio) {
      cropState.ratio = ratio;
      const stage = $('cropStage');
      stage.style.aspectRatio = String(ratio);
      stage.style.width = ratio < 0.6 ? '190px' : (ratio > 1.2 ? '296px' : '248px');
      document.querySelectorAll('#cropRatioChips button').forEach((b) => {
        b.classList.toggle('active', Math.abs(Number(b.dataset.ratio) - ratio) < 0.02);
      });
      requestAnimationFrame(() => applyCropTransform());
      setTimeout(() => applyCropTransform(), 260);
    }

    function openCropper(src, defaultRatio, onConfirm, opts = {}) {
      const img = new Image();
      img.onload = () => {
        cropState.img = img;
        cropState.zoom = 1;
        cropState.tx = 0;
        cropState.ty = 0;
        cropState.onConfirm = onConfirm;
        $('cropImg').src = src;
        $('cropZoomRange').value = '1';
        $('cropRatioChips').hidden = Boolean(opts.locked);
        const titleEl = document.querySelector('#cropModal .crop-header h2');
        if (titleEl) titleEl.textContent = opts.title || '调整背景位置与裁剪';
        setCropRatio(defaultRatio || 0.75);
        openModal('cropModal');
        requestAnimationFrame(() => applyCropTransform());
      };
      img.onerror = () => showToast('图片加载失败');
      img.src = src;
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
    }

    function renderCroppedResult() {
      const img = cropState.img;
      if (!img) return null;
      const m = getCropMetrics();
      const outW = 900;
      const outH = Math.round(outW / cropState.ratio);
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      const sx = ((m.drawW - m.sw) / 2 - cropState.tx) / m.scale;
      const sy = ((m.drawH - m.sh) / 2 - cropState.ty) / m.scale;
      const sw = m.sw / m.scale;
      const sh = m.sh / m.scale;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      return canvas.toDataURL('image/jpeg', 0.84);
    }

    document.querySelectorAll('#cropRatioChips button').forEach((btn) => {
      btn.addEventListener('click', () => setCropRatio(Number(btn.dataset.ratio)));
    });

    $('cropZoomRange').addEventListener('input', (e) => {
      cropState.zoom = Number(e.target.value);
      applyCropTransform();
    });

    $('btnCropReset').addEventListener('click', () => {
      cropState.zoom = 1;
      cropState.tx = 0;
      cropState.ty = 0;
      $('cropZoomRange').value = '1';
      applyCropTransform();
    });

    const cropStage = $('cropStage');
    cropStage.addEventListener('pointerdown', (e) => {
      if (!cropState.img) return;
      cropState.dragging = true;
      cropState.startX = e.clientX;
      cropState.startY = e.clientY;
      cropState.startTx = cropState.tx;
      cropState.startTy = cropState.ty;
      cropStage.classList.add('dragging');
      cropStage.setPointerCapture(e.pointerId);
    });
    cropStage.addEventListener('pointermove', (e) => {
      if (!cropState.dragging) return;
      cropState.tx = cropState.startTx + (e.clientX - cropState.startX);
      cropState.ty = cropState.startTy + (e.clientY - cropState.startY);
      applyCropTransform();
    });
    const endCropDrag = () => {
      cropState.dragging = false;
      cropStage.classList.remove('dragging');
    };
    cropStage.addEventListener('pointerup', endCropDrag);
    cropStage.addEventListener('pointercancel', endCropDrag);
    cropStage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const next = Math.max(1, Math.min(3, cropState.zoom - e.deltaY * 0.0015));
      cropState.zoom = next;
      $('cropZoomRange').value = next.toFixed(2);
      applyCropTransform();
    }, { passive: false });

    $('btnCropCancel').addEventListener('click', () => {
      closeModal('cropModal');
      cropState.onConfirm = null;
    });
    $('btnCropConfirm').addEventListener('click', () => {
      const dataUrl = renderCroppedResult();
      const cb = cropState.onConfirm;
      closeModal('cropModal');
      cropState.onConfirm = null;
      if (dataUrl && cb) cb(dataUrl);
    });

    $('eventBgFile').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const src = await readFileAsDataUrl(f);
        openCropper(src, 0.75, (cropped) => {
          state.uploadedBg = cropped;
          updateBgPreview();
          showToast('背景已裁剪');
        });
      } catch (_) { showToast('图片读取失败'); }
      e.target.value = '';
    });
    $('btnClearBg').addEventListener('click', () => { state.uploadedBg = ''; updateBgPreview(); });

    $('eventForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('eventId').value;
      const isPinned = $('eventPinned').checked;
      if (isPinned) state.events.forEach((x) => { x.pinned = false; });
      const existing = id ? state.events.find((x) => x.id === id) : null;
      const data = {
        id: id || uid(), title: $('eventTitle').value.trim(), category: $('eventCategory').value,
        calendarType: $('eventCalendarType').value, solarDate: $('eventSolarDate').value,
        lunarMonth: Number($('eventLunarMonth').value), lunarDay: Number($('eventLunarDay').value),
        lunarYear: Number($('eventLunarYear').value) || new Date().getFullYear(),
        repeat: $('eventRepeat').value, mode: $('eventMode').value, startDate: $('eventStartDate').value,
        theme: state.selectedTheme, bgImage: state.uploadedBg, pinned: isPinned,
        posterStyle: existing?.posterStyle || 'minimal',
        posterPalette: existing?.posterPalette || state.selectedTheme,
        posterUseCustomColor: Boolean(existing?.posterUseCustomColor),
        posterColorA: existing?.posterColorA || '#18181B',
        posterColorB: existing?.posterColorB || '#2B2B31',
        posterInkMode: existing?.posterInkMode || 'auto',
        posterDim: typeof existing?.posterDim === 'number' ? existing.posterDim : 0.4,
        posterNumFont: existing?.posterNumFont || 'global',
        posterZhFont: existing?.posterZhFont || 'global',
        posterQuote: existing?.posterQuote || '',
        posterShowDate: existing ? existing.posterShowDate !== false : true,
        posterShowWeekday: Boolean(existing?.posterShowWeekday),
        posterDatePos: existing?.posterDatePos || 'under',
        posterShowProg: existing ? existing.posterShowProg !== false : true,
        posterShowBrand: existing ? existing.posterShowBrand !== false : true
      };
      if (id) { const idx = state.events.findIndex((x) => x.id === id); if (idx >= 0) state.events[idx] = data; }
      else state.events.unshift(data);
      saveEvents(); renderHome(); if (!$('viewProgress').hidden) renderProgress();
      closeModal('eventModal'); showToast(id ? '已保存' : '已添加');
    });

    $('btnDeleteEvent').addEventListener('click', () => {
      const id = $('eventId').value;
      if (id && confirm('确定删除这个日子？')) {
        state.events = state.events.filter((x) => x.id !== id);
        saveEvents(); renderHome(); closeModal('eventModal'); showToast('已删除');
      }
    });

    $('btnDetailSaveImg').addEventListener('click', () => {
      if (state.currentPosterEventId) downloadEventPoster(state.currentPosterEventId);
    });
    $('btnDetailCustomize').addEventListener('click', () => {
      const open = $('posterStudio').classList.toggle('open');
      $('btnDetailCustomize').classList.toggle('active', open);
    });
    $('btnDetailEdit').addEventListener('click', () => {
      const id = state.currentPosterEventId;
      closeModal('detailModal');
      if (id) setTimeout(() => openEventModal(id), 140);
    });
    $('btnDetailShare').addEventListener('click', () => {
      if (state.currentPosterEventId) copyText(buildShareUrl([state.currentPosterEventId]), '分享链接已复制');
    });

    document.querySelectorAll('#studioTabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.stab;
        document.querySelectorAll('#studioTabs button').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.studio-pane').forEach((p) => { p.hidden = p.dataset.spane !== target; });
      });
    });

    document.querySelectorAll('#posterStyleChips button').forEach((btn) => {
      btn.addEventListener('click', () => updateCurrentPoster({ posterStyle: btn.dataset.pstyle }));
    });
    const applyCustomGrad = () => {
      updateCurrentPoster({
        posterUseCustomColor: true,
        posterColorA: $('posterColorA').value,
        posterColorB: $('posterColorB').value
      });
    };
    $('posterColorA').addEventListener('input', applyCustomGrad);
    $('posterColorB').addEventListener('input', applyCustomGrad);
    $('btnPosterUseCustomColor').addEventListener('click', applyCustomGrad);
    document.querySelectorAll('#posterInkChips button').forEach((btn) => {
      btn.addEventListener('click', () => updateCurrentPoster({ posterInkMode: btn.dataset.pink }));
    });
    $('posterDimRange').addEventListener('input', (e) => {
      updateCurrentPoster({ posterDim: Number(e.target.value) / 100 });
    });
    document.querySelectorAll('#posterNumFontChips button').forEach((btn) => {
      btn.addEventListener('click', () => updateCurrentPoster({ posterNumFont: btn.dataset.pnumfont }));
    });
    document.querySelectorAll('#posterZhFontChips button').forEach((btn) => {
      btn.addEventListener('click', () => updateCurrentPoster({ posterZhFont: btn.dataset.pzhfont }));
    });
    $('posterQuoteInput').addEventListener('input', (e) => {
      updateCurrentPoster({ posterQuote: e.target.value });
    });
    $('togShowDate').addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === state.currentPosterEventId);
      if (ev) updateCurrentPoster({ posterShowDate: !(ev.posterShowDate !== false) });
    });
    $('togShowWeekday').addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === state.currentPosterEventId);
      if (ev) updateCurrentPoster({ posterShowWeekday: !ev.posterShowWeekday });
    });
    document.querySelectorAll('#posterDatePosChips button').forEach((btn) => {
      btn.addEventListener('click', () => updateCurrentPoster({ posterDatePos: btn.dataset.pdpos }));
    });
    $('togShowProg').addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === state.currentPosterEventId);
      if (!ev) return;
      if (!computeEvent(ev).progress) {
        showToast('这个日子暂无区间进度，请先点「修改」填写起始日期');
        return;
      }
      updateCurrentPoster({ posterShowProg: !(ev.posterShowProg !== false) });
    });
    $('togShowBrand').addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === state.currentPosterEventId);
      if (ev) updateCurrentPoster({ posterShowBrand: !(ev.posterShowBrand !== false) });
    });
    $('widgetBgFile').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const src = await readFileAsDataUrl(f);
        const isMed = widgetPrefs.size === 'medium';
        openCropper(src, isMed ? 2.15 : 1, async (cropped) => {
          widgetPrefs.bgImage = cropped;
          if (window.__refreshWidgetCode) await window.__refreshWidgetCode();
          showToast('小组件背景图已内嵌，复制代码即可用');
        }, { locked: true, title: isMed ? '裁剪中号小组件背景' : '裁剪小号小组件背景' });
      } catch (_) {
        showToast('图片读取失败');
      }
      e.target.value = '';
    });

    $('posterBgFile').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const src = await readFileAsDataUrl(f);
        const ev = state.events.find((x) => x.id === state.currentPosterEventId);
        const ratio = ev && ev.posterStyle === 'polaroid' ? 0.86 : 0.75;
        openCropper(src, ratio, (cropped) => {
          if (state.currentPosterEventId) rawPosterSources[state.currentPosterEventId] = src;
          updateCurrentPoster({ bgImage: cropped });
          showToast('海报背景已裁剪应用');
        });
      } catch (_) {
        showToast('图片读取失败');
      }
      e.target.value = '';
    });
    $('btnPosterRecrop').addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === state.currentPosterEventId);
      if (!ev || !ev.bgImage) return;
      const src = rawPosterSources[ev.id] || ev.bgImage;
      const ratio = ev.posterStyle === 'polaroid' ? 0.86 : 0.75;
      openCropper(src, ratio, (cropped) => {
        updateCurrentPoster({ bgImage: cropped });
        showToast('已更新背景位置');
      });
    });
    $('btnPosterClearBg').addEventListener('click', () => {
      if (state.currentPosterEventId) delete rawPosterSources[state.currentPosterEventId];
      updateCurrentPoster({ bgImage: '' });
      showToast('已移除海报背景图');
    });

    $('btnEditPoster').addEventListener('click', () => { const id = $('eventId').value; closeModal('eventModal'); if (id) openPosterModal(id); });
    $('btnEditShare').addEventListener('click', () => { const id = $('eventId').value; if (id) copyText(buildShareUrl([id]), '分享链接已复制'); });
    $('btnDownloadPoster').addEventListener('click', () => {
      const ev = state.events.find((e) => e.id === state.currentPosterEventId);
      const a = document.createElement('a'); a.download = `${ev ? ev.title : 'day-lite'}.png`;
      a.href = $('posterCanvas').toDataURL('image/png'); a.click(); showToast('海报已开始下载');
    });
    $('btnCopyCardLink').addEventListener('click', () => { if (state.currentPosterEventId) copyText(buildShareUrl([state.currentPosterEventId]), '分享链接已复制'); });
    $('btnCopyAllLink').addEventListener('click', () => { const u = buildShareUrl(null); $('shareLinkOutput').value = u; copyText(u, '已复制全部链接'); });
    $('btnExportJson').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.events, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `day-lite-backup-${formatISO(new Date())}.json`; a.click(); URL.revokeObjectURL(a.href);
    });
    $('importJsonFile').addEventListener('change', (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try { const p = JSON.parse(r.result); if (!Array.isArray(p)) throw new Error(); state.events = p; saveEvents(); renderHome(); closeModal('shareModal'); showToast(`已导入 ${p.length} 条`); }
        catch (_) { showToast('备份格式错误'); }
      };
      r.readAsText(f); e.target.value = '';
    });
    $('btnManageCatInline').addEventListener('click', (e) => {
      e.preventDefault();
      openCatModal();
    });

    $('catAddForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('newCatInput').value.trim().slice(0, 10);
      if (!name) return showToast('请输入分类名称');
      if (name === '全部' || state.categories.includes(name)) return showToast('该分类已存在');
      state.categories.push(name);
      saveCategories();
      $('newCatInput').value = '';
      renderCatManageList();
      renderCategories();
      populateEventCategorySelect(name);
      showToast(`已添加分类「${name}」`);
    });

    $('btnResetDemo').addEventListener('click', () => {
      if (confirm('恢复示例数据会覆盖当前列表，确定吗？')) { state.events = getDefaultEvents(); ensureEventCategoriesPresent(); saveEvents(); renderCategories(); renderHome(); closeModal('shareModal'); showToast('已恢复示例'); }
    });
    $('btnCopyWidgetCode').addEventListener('click', () => {
      const ev = state.events.find((x) => x.id === $('widgetEventSelect').value) || state.events[0];
      if (!ev) return;
      const hasEmbeddedBg = widgetPrefs.style === 'custom' && Boolean(widgetPrefs.bgImage) && Boolean(widgetBgBase64Cache);
      const code = generateScriptableCode(ev, hasEmbeddedBg ? widgetBgBase64Cache : '');
      $('widgetCodeOutput').value = code;
      copyText(
        code,
        hasEmbeddedBg ? '已复制（含背景图），贴进 Scriptable 运行即可' : '代码已复制，贴进 Scriptable 运行即可',
        () => {
          const fold = document.querySelector('.widget-code-fold');
          if (fold) fold.open = true;
          const out = $('widgetCodeOutput');
          out.focus();
          out.select();
          out.setSelectionRange(0, out.value.length);
          showToast('已全选代码，请长按选择「拷贝」');
        }
      );
    });
  }

  appearance = loadAppearance();
  renderAppThemeGrid();
  applyAppearance(appearance);
  populateLunarSelects();
  loadCategories();
  loadEvents();
  ensureEventCategoriesPresent();
  populateEventCategorySelect();
  bindEvents();
  renderCategories();
  renderHome();
  checkIncomingShare();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
