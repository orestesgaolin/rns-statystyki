'use strict';

// ---------- State ----------
const state = {
    data: null,
    year: 'all',
    artist: null,
    browserTab: 'artists',
    playTimer: null,
};
const charts = {};
const tables = {};
const views = {};

const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
const MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const WEEKDAYS = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
const WEEKDAYS_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];

const nf = new Intl.NumberFormat('pl-PL');
const fmt = n => nf.format(Math.round(n));
const compact = n => (n >= 10000 ? new Intl.NumberFormat('pl-PL', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : fmt(n));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = s => new Date(s.replace(' ', 'T')).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Theme ----------
function tokens() {
    const cs = getComputedStyle(document.documentElement);
    const v = name => cs.getPropertyValue(name).trim();
    return {
        surface: v('--surface'), surface2: v('--surface-2'), ink: v('--ink'), ink2: v('--ink-2'), ink3: v('--ink-3'),
        grid: v('--grid'), axis: v('--axis'), accent: v('--accent'), accentSoft: v('--accent-soft'), other: v('--other'),
        series: [1, 2, 3, 4, 5, 6, 7, 8].map(i => v(`--s${i}`)),
        seq: v('--seq').split(',').map(s => s.trim()),
        dark: currentTheme() === 'dark',
    };
}

function currentTheme() {
    const set = document.documentElement.dataset.theme;
    if (set) return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function setupTheme() {
    document.getElementById('theme-toggle').addEventListener('click', () => {
        const next = currentTheme() === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        localStorage.setItem('rns-theme', next);
        renderCharts();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (!document.documentElement.dataset.theme) renderCharts();
    });
}

// Shared chart chrome
function base(t) {
    return {
        backgroundColor: 'transparent',
        textStyle: { fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', color: t.ink2 },
        animationDuration: prefersReducedMotion ? 0 : 700,
        animationDurationUpdate: prefersReducedMotion ? 0 : 650,
        animationEasingUpdate: 'cubicInOut',
        tooltip: {
            backgroundColor: t.surface,
            borderColor: t.dark ? '#2e2e32' : '#e4e4e4',
            borderWidth: 1,
            padding: [8, 12],
            textStyle: { color: t.ink, fontSize: 13 },
            extraCssText: 'border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);',
        },
    };
}
const axisCommon = t => ({
    axisLine: { lineStyle: { color: t.axis } },
    axisTick: { show: false },
    axisLabel: { color: t.ink2, fontSize: 12 },
    splitLine: { lineStyle: { color: t.grid, width: 1 } },
});
const tipRow = (color, label, value, shape = 'line') => {
    const key = shape === 'line'
        ? `<span style="display:inline-block;width:12px;height:2px;border-radius:1px;background:${color};vertical-align:middle;margin-right:8px"></span>`
        : `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${color};vertical-align:middle;margin-right:8px"></span>`;
    return `<div style="display:flex;justify-content:space-between;gap:18px;align-items:center"><span style="opacity:.75">${key}${esc(label)}</span><b>${value}</b></div>`;
};
const tipTitle = s => `<div style="font-size:12px;opacity:.7;margin-bottom:4px">${esc(s)}</div>`;

function chart(id) {
    if (!charts[id]) {
        const el = document.getElementById(id);
        charts[id] = echarts.init(el, null, { renderer: 'canvas' });
        new ResizeObserver(() => charts[id].resize()).observe(el);
    }
    return charts[id];
}

// ---------- Data helpers ----------
const years = () => state.data.years_timeline;
const yearRow = y => state.data.years_data.find(r => r.year === y);

function topArtists(limit = 15) {
    const d = state.data;
    return (state.year === 'all' ? d.top_artists : d.top_artists_by_year[state.year] || []).slice(0, limit);
}
function topSongs(limit = 15) {
    const d = state.data;
    return (state.year === 'all' ? d.top_songs : d.top_songs_by_year[state.year] || []).slice(0, limit);
}
function monthlySeries() {
    const out = [];
    for (const y of years()) {
        const plays = Object.fromEntries((state.data.monthly_data_by_year[y] || []).map(m => [m.month, m.song_count]));
        const fresh = Object.fromEntries((state.data.new_songs_by_year[y] || []).map(m => [m.month, m.new_song_count]));
        for (let m = 1; m <= 12; m++) {
            const mm = String(m).padStart(2, '0');
            if (plays[mm] === undefined) continue;
            out.push({ key: `${y}-${mm}`, year: y, month: m, plays: plays[mm], fresh: fresh[mm] || 0 });
        }
    }
    return out;
}
const monthLabel = r => `${MONTHS[r.month - 1]} ${r.year}`;

// ---------- Hero ----------
function animateNumber(el, to) {
    const from = Number(el.dataset.value || 0);
    el.dataset.value = to;
    if (prefersReducedMotion || from === to) { el.textContent = fmt(to); return; }
    const start = performance.now();
    const dur = 900;
    const step = now => {
        const p = Math.min(1, (now - start) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(from + (to - from) * e);
        if (p < 1 && Number(el.dataset.value) === to) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

function renderHero() {
    const d = state.data;
    const m = d.metadata;
    const all = state.year === 'all';
    const row = all ? null : yearRow(state.year);
    const plays = all ? m.total_plays : row.song_count;
    const days = all ? d.years_data.reduce((s, r) => s + r.days, 0) : row.days;
    const newSongs = all ? 0 : (d.new_songs_by_year[state.year] || []).reduce((s, r) => s + r.new_song_count, 0);

    animateNumber(document.getElementById('hero-plays'), plays);
    document.getElementById('hero-caption').textContent = all ? 'odtworzonych utworów od lipca 2020' : `odtworzonych utworów w ${state.year} roku`;
    document.getElementById('hero-eyebrow').textContent = all
        ? `Radio Nowy Świat · ${fmtDate(m.min_date)} – ${fmtDate(m.max_date)}`
        : `Radio Nowy Świat · rok ${state.year}`;

    const prev = all ? null : yearRow(String(Number(state.year) - 1));
    const delta = (cur, before) => {
        if (!before) return '';
        const pct = ((cur - before) / before) * 100;
        return `${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(1).replace('.', ',')}% vs ${Number(state.year) - 1}`;
    };
    const tiles = [
        { label: 'Różne utwory', value: all ? m.total_songs : row.unique_songs, note: all ? '' : delta(row.unique_songs, prev?.unique_songs) },
        { label: 'Artyści', value: all ? m.total_artists : row.unique_artists, note: all ? '' : delta(row.unique_artists, prev?.unique_artists) },
        all ? { label: 'Dni z playlistą', value: days, note: `${years().length} lata danych` } : { label: 'Nowe utwory', value: newSongs, note: 'zagrane po raz pierwszy' },
        { label: 'Średnio dziennie', value: plays / days, note: all ? 'utworów' : `${fmt(days)} dni z danymi` },
    ];
    const wrap = document.getElementById('tiles');
    wrap.replaceChildren(...tiles.map(t => {
        const el = document.createElement('div');
        el.className = 'tile';
        const l = document.createElement('div'); l.className = 'tile-label'; l.textContent = t.label;
        const v = document.createElement('div'); v.className = 'tile-value'; v.textContent = fmt(t.value);
        const n = document.createElement('div'); n.className = 'tile-note'; n.textContent = t.note || ' ';
        el.append(l, v, n);
        return el;
    }));
}

function renderRecent() {
    const list = document.getElementById('recent-strip');
    const plays = state.data.recent_plays || [];
    if (!plays.length) { document.querySelector('.recent').hidden = true; return; }
    document.getElementById('recent-date').textContent = fmtDate(plays[0].date_play);
    list.replaceChildren(...plays.map((p, i) => {
        const li = document.createElement('li');
        li.className = 'recent-item';
        li.style.animationDelay = `${i * 40}ms`;
        let cover;
        if (p.img) {
            cover = document.createElement('img');
            cover.src = p.img; cover.alt = ''; cover.loading = 'lazy'; cover.referrerPolicy = 'no-referrer';
            cover.onerror = () => cover.replaceWith(Object.assign(document.createElement('div'), { className: 'cover-fallback' }));
        } else {
            cover = Object.assign(document.createElement('div'), { className: 'cover-fallback' });
        }
        const meta = document.createElement('div'); meta.className = 'recent-meta';
        const t = document.createElement('div'); t.className = 'recent-title'; t.textContent = p.title; t.title = p.title;
        const a = document.createElement('div'); a.className = 'recent-artist'; a.textContent = p.artist; a.title = p.artist;
        const tm = document.createElement('div'); tm.className = 'recent-time'; tm.textContent = p.date_play.slice(11, 16);
        meta.append(t, a, tm);
        li.append(cover, meta);
        return li;
    }));
}

// ---------- Year filter ----------
function renderYearChips() {
    const wrap = document.getElementById('year-chips');
    const opts = [['all', 'Wszystkie lata'], ...years().map(y => [y, y])];
    wrap.replaceChildren(...opts.map(([value, label]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.dataset.year = value; b.textContent = label;
        b.setAttribute('aria-pressed', String(value === state.year));
        b.addEventListener('click', () => { stopPlaying(); setYear(value); });
        return b;
    }));
}

function setYear(y) {
    state.year = y;
    document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.year === y)));
    revealActiveChip();
    const url = new URL(location.href);
    if (y === 'all') url.searchParams.delete('rok'); else url.searchParams.set('rok', y);
    history.replaceState(null, '', url);
    document.getElementById('live').textContent = y === 'all' ? 'Pokazuję wszystkie lata' : `Pokazuję rok ${y}`;
    renderHero();
    renderCharts();
    renderBrowser();
}

// Keep the selected chip visible when the chip row scrolls horizontally (mobile).
function revealActiveChip() {
    const wrap = document.getElementById('year-chips');
    const chip = wrap.querySelector('.chip[aria-pressed="true"]');
    if (!chip || wrap.scrollWidth <= wrap.clientWidth) return;
    wrap.scrollTo({ left: chip.offsetLeft - wrap.offsetLeft - (wrap.clientWidth - chip.offsetWidth) / 2, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

function stopPlaying() {
    if (!state.playTimer) return;
    clearInterval(state.playTimer);
    state.playTimer = null;
    document.getElementById('play-years').setAttribute('aria-pressed', 'false');
}

function setupPlay() {
    const btn = document.getElementById('play-years');
    btn.addEventListener('click', () => {
        if (state.playTimer) { stopPlaying(); return; }
        btn.setAttribute('aria-pressed', 'true');
        const ys = years();
        let i = state.year === 'all' || state.year === ys[ys.length - 1] ? 0 : ys.indexOf(state.year) + 1;
        setYear(ys[i]);
        state.playTimer = setInterval(() => {
            i += 1;
            if (i >= ys.length) { stopPlaying(); return; }
            setYear(ys[i]);
        }, 2200);
    });
    document.addEventListener('keydown', e => {
        if (e.target.closest('input')) return;
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const opts = ['all', ...years()];
        const i = opts.indexOf(state.year) + (e.key === 'ArrowRight' ? 1 : -1);
        if (i >= 0 && i < opts.length) { stopPlaying(); setYear(opts[i]); }
    });
}

// ---------- Charts ----------
function renderCharts() {
    const t = tokens();
    renderTimeline(t);
    renderTopArtists(t);
    renderTopSongs(t);
    renderBump(t);
    renderHeatmap(t);
    renderLanguages(t);
    renderArtist(t);
    refreshTables();
}

function zoomRange(rows) {
    if (state.year === 'all') return { startValue: 0, endValue: rows.length - 1 };
    const idx = rows.map((r, i) => (r.year === state.year ? i : -1)).filter(i => i >= 0);
    return { startValue: Math.max(0, idx[0] - 1), endValue: Math.min(rows.length - 1, idx[idx.length - 1] + 1) };
}

function renderTimeline(t) {
    const rows = monthlySeries();
    const keys = rows.map(r => r.key);
    const range = zoomRange(rows);
    const xAxis = {
        type: 'category', data: keys, boundaryGap: true, ...axisCommon(t),
        axisLabel: {
            color: t.ink2, fontSize: 12, hideOverlap: true,
            formatter: k => { const [y, m] = k.split('-'); return m === '01' ? `{y|${y}}` : MONTHS_SHORT[Number(m) - 1]; },
            rich: { y: { color: t.ink, fontWeight: 600 } },
        },
        splitLine: { show: false },
    };
    const markArea = state.year === 'all' ? undefined : {
        silent: true, itemStyle: { color: t.accentSoft },
        data: [[{ xAxis: `${state.year}-${rows.find(r => r.year === state.year).key.slice(5)}` }, { xAxis: rows.filter(r => r.year === state.year).at(-1).key }]],
    };

    const plays = chart('timeline');
    plays.setOption({
        ...base(t),
        grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
        tooltip: {
            ...base(t).tooltip, trigger: 'axis',
            axisPointer: { type: 'line', lineStyle: { color: t.axis, width: 1 } },
            formatter: ps => { const r = rows[ps[0].dataIndex]; return tipTitle(monthLabel(r)) + tipRow(t.accent, 'Odtworzenia', fmt(r.plays)); },
        },
        xAxis,
        yAxis: { type: 'value', ...axisCommon(t), axisLine: { show: false }, axisLabel: { color: t.ink2, formatter: compact }, splitNumber: 4 },
        dataZoom: [{ type: 'inside', ...range, zoomOnMouseWheel: 'shift' }],
        series: [{
            id: 'plays', type: 'line', data: rows.map(r => r.plays), symbol: 'circle', symbolSize: 8, showSymbol: false,
            lineStyle: { width: 2, color: t.accent }, itemStyle: { color: t.accent, borderColor: t.surface, borderWidth: 2 },
            areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: t.accentSoft }, { offset: 1, color: 'transparent' }]) },
            emphasis: { focus: 'none' }, markArea,
        }],
    }, { replaceMerge: ['series', 'dataZoom'] });

    const fresh = chart('newsongs');
    const peak = rows.slice(1).reduce((a, b) => (b.fresh > a.fresh ? b : a));
    fresh.setOption({
        ...base(t),
        grid: { left: 8, right: 16, top: 24, bottom: 48, containLabel: true },
        tooltip: {
            ...base(t).tooltip, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: t.dark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)' } },
            formatter: ps => {
                const r = rows[ps[0].dataIndex];
                return tipTitle(monthLabel(r)) + tipRow(t.series[0], 'Nowe utwory', fmt(r.fresh), 'box') + tipRow('transparent', 'udział w odtworzeniach', `${((r.fresh / r.plays) * 100).toFixed(1).replace('.', ',')}%`);
            },
        },
        xAxis,
        yAxis: { type: 'value', ...axisCommon(t), axisLine: { show: false }, axisLabel: { color: t.ink2, formatter: compact }, splitNumber: 4 },
        dataZoom: [
            { type: 'inside', ...range, zoomOnMouseWheel: 'shift' },
            {
                type: 'slider', ...range, height: 22, bottom: 6, borderColor: 'transparent', backgroundColor: t.surface2,
                fillerColor: t.accentSoft, handleStyle: { color: t.surface, borderColor: t.axis }, moveHandleSize: 0,
                dataBackground: { lineStyle: { color: t.axis }, areaStyle: { color: t.grid } },
                selectedDataBackground: { lineStyle: { color: t.accent }, areaStyle: { color: t.accentSoft } },
                labelFormatter: (i, k) => k, textStyle: { color: t.ink2 },
            },
        ],
        series: [{
            id: 'fresh', type: 'bar', data: rows.map(r => ({
                value: r.fresh,
                itemStyle: { opacity: state.year === 'all' || r.year === state.year ? 1 : 0.35 },
            })),
            barMaxWidth: 14, itemStyle: { color: t.series[0], borderRadius: [4, 4, 0, 0] },
            emphasis: { itemStyle: { color: t.series[0], opacity: 1 } },
            markPoint: {
                symbol: 'circle', symbolSize: 0, silent: true,
                label: { show: true, position: 'top', color: t.ink2, fontSize: 11, formatter: `${fmt(peak.fresh)} · rekord` },
                data: [{ coord: [peak.key, peak.fresh] }],
            },
        }],
    }, { replaceMerge: ['series', 'dataZoom'] });

    echarts.connect([plays, fresh]);

    tables.timeline = () => ({ head: ['Miesiąc', 'Odtworzenia'], num: [1], rows: rows.filter(r => state.year === 'all' || r.year === state.year).map(r => [monthLabel(r), fmt(r.plays)]) });
    tables.newsongs = () => ({ head: ['Miesiąc', 'Nowe utwory', 'Udział'], num: [1, 2], rows: rows.filter(r => state.year === 'all' || r.year === state.year).map(r => [monthLabel(r), fmt(r.fresh), `${((r.fresh / r.plays) * 100).toFixed(1)}%`]) });
}

function barOption(t, items, labelOf, opts = {}) {
    const max = Math.max(...items.map(i => i.play_count));
    return {
        ...base(t),
        grid: { left: 8, right: 56, top: 4, bottom: 4, containLabel: true },
        tooltip: {
            ...base(t).tooltip, trigger: 'item',
            formatter: p => tipTitle(`#${p.dataIndex + 1}`) + `<div style="font-weight:600;margin-bottom:4px;max-width:280px;white-space:normal">${esc(opts.tipLabel ? opts.tipLabel(items[p.dataIndex]) : labelOf(items[p.dataIndex]))}</div>` + tipRow(t.accent, 'odtworzenia', fmt(p.value), 'box'),
        },
        xAxis: { type: 'value', show: false, max: max * 1.04 },
        yAxis: {
            type: 'category', inverse: true, data: items.map((_, i) => i),
            axisLine: { show: false }, axisTick: { show: false },
            axisLabel: { color: t.ink, fontSize: 12.5, width: opts.labelWidth || 170, overflow: 'truncate', formatter: (v, i) => opts.axisLabel ? opts.axisLabel(items[i]) : labelOf(items[i]), rich: opts.rich },
        },
        series: [{
            id: 'bars', type: 'bar', data: items.map(i => i.play_count), barMaxWidth: 18, barCategoryGap: '30%',
            itemStyle: { color: t.accent, borderRadius: [0, 4, 4, 0] },
            emphasis: { itemStyle: { color: t.accent, shadowBlur: 0, opacity: 1 }, focus: 'self', blurScope: 'series' },
            blur: { itemStyle: { opacity: 0.45 } },
            label: { show: true, position: 'right', color: t.ink2, fontSize: 12, formatter: p => fmt(p.value) },
            showBackground: true, backgroundStyle: { color: 'transparent' },
            universalTransition: true,
        }],
    };
}

function yearSuffix() { return state.year === 'all' ? 'od 2020 roku' : `w ${state.year} roku`; }

function renderTopArtists(t) {
    const items = topArtists(15);
    document.getElementById('artists-sub').textContent = `Top 15 ${yearSuffix()}. Kliknij słupek, aby zobaczyć szczegóły artysty.`;
    const c = chart('topartists');
    c.setOption(barOption(t, items, i => i.artist), { replaceMerge: ['series'] });
    c.off('click');
    c.on('click', p => selectArtist(items[p.dataIndex].artist, true));
    tables.topartists = () => ({ head: ['#', 'Artysta', 'Odtworzenia'], num: [0, 2], rows: topArtists(100).map((a, i) => [i + 1, a.artist, fmt(a.play_count)]) });
}

function renderTopSongs(t) {
    const items = topSongs(15);
    document.getElementById('songs-sub').textContent = `Top 15 ${yearSuffix()}`;
    const c = chart('topsongs');
    c.setOption(barOption(t, items, i => `${i.title} — ${i.artist}`, {
        labelWidth: 190,
        axisLabel: i => `{t|${truncate(i.title, 26)}}\n{a|${truncate(i.artist, 30)}}`,
        rich: { t: { color: t.ink, fontSize: 12.5, fontWeight: 600, align: 'right', lineHeight: 16 }, a: { color: t.ink2, fontSize: 11.5, align: 'right', lineHeight: 15 } },
    }), { replaceMerge: ['series'] });
    c.off('click');
    c.on('click', p => { const a = items[p.dataIndex].artist; if (state.data.artist_details[a]) selectArtist(a, true); });
    tables.topsongs = () => ({ head: ['#', 'Utwór', 'Artysta', 'Odtworzenia'], num: [0, 3], rows: topSongs(100).map((s, i) => [i + 1, s.title, s.artist, fmt(s.play_count)]) });
}
const truncate = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s).replace(/[{}|]/g, '');

function renderBump(t) {
    const tl = state.data.artist_rank_timeline;
    const ys = years();
    const MAX_RANK = 30;
    const artists = Object.keys(tl).filter(a => tl[a].some(d => d.rank <= 10) && tl[a].filter(d => d.play_count > 0).length > 1);
    // Colour follows the artist: the 8 most played overall keep their slot in every view.
    const overallOrder = state.data.top_artists.map(a => a.artist);
    const colored = artists.slice().sort((a, b) => overallOrder.indexOf(a) - overallOrder.indexOf(b)).filter(a => overallOrder.includes(a)).slice(0, 8);
    const colorOf = a => (colored.includes(a) ? t.series[colored.indexOf(a)] : t.other);
    // Draw grey lines first so the coloured ones sit on top.
    const ordered = [...artists.filter(a => !colored.includes(a)), ...colored];

    const series = ordered.map(a => {
        const byYear = Object.fromEntries(tl[a].map(d => [d.year, d]));
        const isColored = colored.includes(a);
        return {
            name: a, type: 'line', z: isColored ? 3 : 2,
            data: ys.map(y => { const d = byYear[y]; return d && d.rank <= MAX_RANK ? { value: d.rank, plays: d.play_count } : { value: null }; }),
            connectNulls: false, symbol: 'circle', symbolSize: isColored ? 9 : 6, showSymbol: isColored,
            lineStyle: { width: isColored ? 2 : 1.5, color: colorOf(a), opacity: isColored ? 1 : 0.35 },
            itemStyle: { color: colorOf(a), borderColor: t.surface, borderWidth: 2, opacity: 1 },
            emphasis: { focus: 'series', scale: true, lineStyle: { width: 3, opacity: 1, color: isColored ? colorOf(a) : t.ink }, itemStyle: { color: isColored ? colorOf(a) : t.ink, opacity: 1 }, endLabel: { show: true } },
            blur: { lineStyle: { opacity: 0.12 }, itemStyle: { opacity: 0.12 } },
            endLabel: { show: isColored, color: t.ink, fontSize: 12, formatter: p => truncate(p.seriesName, 16), distance: 8 },
            labelLayout: { moveOverlap: 'shiftY' },
            markLine: a === ordered[0] && state.year !== 'all' ? { silent: true, symbol: 'none', lineStyle: { color: t.accentSoft, width: 28, type: 'solid', opacity: 1, cap: 'butt' }, label: { show: false }, data: [{ xAxis: state.year }] } : undefined,
        };
    });

    const c = chart('bump');
    const narrow = c.getWidth() < 640;
    c.setOption({
        ...base(t),
        grid: { left: 8, right: narrow ? 104 : 150, top: 40, bottom: 12, containLabel: true },
        legend: { type: narrow ? 'scroll' : 'plain', data: colored, top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 3, textStyle: { color: t.ink2 }, inactiveColor: t.grid, pageIconColor: t.ink2, pageTextStyle: { color: t.ink2 } },
        tooltip: {
            ...base(t).tooltip, trigger: 'item',
            formatter: p => tipTitle(`${p.name} · ${p.seriesName}`) + tipRow(colorOf(p.seriesName), 'pozycja', `#${p.value}`) + tipRow('transparent', 'odtworzenia', fmt(p.data.plays)),
        },
        xAxis: { type: 'category', data: ys, boundaryGap: false, ...axisCommon(t), axisLabel: { color: t.ink, fontWeight: 600 }, splitLine: { show: true, lineStyle: { color: t.grid } }, axisLine: { show: false } },
        yAxis: { type: 'value', inverse: true, min: 1, max: MAX_RANK, interval: 5, ...axisCommon(t), axisLine: { show: false }, splitLine: { show: false }, axisLabel: { color: t.ink2, formatter: v => (v === 1 || v % 10 === 0 ? `#${v}` : '') } },
        series,
    }, { replaceMerge: ['series', 'legend'] });
    c.off('click');
    c.on('click', p => { if (state.data.artist_details[p.seriesName]) selectArtist(p.seriesName, true); });

    tables.bump = () => ({
        head: ['Artysta', ...ys], num: ys.map((_, i) => i + 1),
        rows: artists.sort((a, b) => overallOrder.indexOf(a) - overallOrder.indexOf(b)).map(a => {
            const byYear = Object.fromEntries(tl[a].map(d => [d.year, d.rank]));
            return [a, ...ys.map(y => (byYear[y] && byYear[y] !== 999 ? byYear[y] : '–'))];
        }),
    });
}

function heatmapData() {
    const grid = Array.from({ length: 7 }, () => new Array(24).fill(0));
    const src = state.year === 'all' ? Object.values(state.data.heatmap_by_year).flat() : state.data.heatmap_by_year[state.year] || [];
    src.forEach(([wd, h, c]) => { grid[wd][h] += c; });
    return grid;
}

function renderHeatmap(t) {
    const grid = heatmapData();
    const days = state.year === 'all' ? state.data.years_data.reduce((s, r) => s + r.days, 0) : yearRow(state.year).days;
    const weeks = days / 7;
    // Average songs per hour on that weekday
    const cells = [];
    grid.forEach((row, wd) => row.forEach((c, h) => cells.push([h, wd, +(c / weeks).toFixed(1)])));
    const vals = cells.map(c => c[2]);
    const c = chart('heatmap');
    c.setOption({
        ...base(t),
        grid: { left: 8, right: 8, top: 8, bottom: 56, containLabel: true },
        tooltip: {
            ...base(t).tooltip, trigger: 'item',
            formatter: p => tipTitle(`${WEEKDAYS[p.value[1]]}, ${String(p.value[0]).padStart(2, '0')}:00–${String(p.value[0]).padStart(2, '0')}:59`) + tipRow(p.color, 'średnio utworów', String(p.value[2]).replace('.', ','), 'box'),
        },
        xAxis: { type: 'category', data: [...Array(24).keys()].map(h => String(h).padStart(2, '0')), ...axisCommon(t), axisLine: { show: false }, splitArea: { show: false }, axisLabel: { color: t.ink2, interval: 2 } },
        yAxis: { type: 'category', data: WEEKDAYS_SHORT, inverse: true, ...axisCommon(t), axisLine: { show: false } },
        visualMap: {
            min: Math.min(...vals), max: Math.max(...vals), calculable: false, orient: 'horizontal', left: 'center', bottom: 4,
            itemWidth: 10, itemHeight: 180, text: ['więcej muzyki', 'mniej'], textGap: 10, textStyle: { color: t.ink2, fontSize: 11 },
            inRange: { color: t.seq.slice(1) },
        },
        series: [{
            id: 'heat', type: 'heatmap', data: cells,
            itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
            emphasis: { itemStyle: { borderColor: t.ink, borderWidth: 1.5 } },
        }],
    }, { replaceMerge: ['series'] });
    tables.heatmap = () => ({ head: ['Godzina', ...WEEKDAYS_SHORT], num: [1, 2, 3, 4, 5, 6, 7], rows: [...Array(24).keys()].map(h => [`${String(h).padStart(2, '0')}:00`, ...WEEKDAYS_SHORT.map((_, wd) => (grid[wd][h] / weeks).toFixed(1))]) });
}

const LANGUAGE_GROUPS = [['pl', 'polski'], ['en', 'angielski'], ['fr', 'francuski'], ['de', 'niemiecki'], ['es', 'hiszpański'], ['it', 'włoski']];

function languageRows() {
    const groups = LANGUAGE_GROUPS;
    const known = new Set(groups.map(g => g[0]));
    return years().map(y => {
        const src = state.data.language_by_year[y] || {};
        const acc = Object.fromEntries([...groups.map(g => [g[0], 0]), ['other', 0]]);
        let total = 0;
        for (const [lang, count] of Object.entries(src)) {
            const k = lang.split('-')[0];
            acc[known.has(k) ? k : 'other'] += count;
            total += count;
        }
        return { year: y, total, shares: Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, total ? (v / total) * 100 : 0])), counts: acc };
    });
}

function renderLanguages(t) {
    const rows = languageRows();
    const names = Object.fromEntries([...LANGUAGE_GROUPS, ['other', 'inne']]);
    // Stack neighbours use the validated categorical order (slots 1-6), so adjacent segments stay distinguishable.
    const colors = { en: t.series[0], pl: t.series[1], fr: t.series[2], de: t.series[3], es: t.series[4], it: t.series[5], other: t.other };
    // Stack order bottom-up: English, Polish, then the rest.
    const order = ['en', 'pl', 'fr', 'de', 'es', 'it', 'other'];
    const c = chart('languages');
    c.setOption({
        ...base(t),
        grid: { left: 8, right: 8, top: 64, bottom: 4, containLabel: true },
        legend: { top: 0, left: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 10, textStyle: { color: t.ink2, fontSize: 12 } },
        tooltip: {
            ...base(t).tooltip, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: t.dark ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)' } },
            formatter: ps => tipTitle(ps[0].name) + ps.slice().reverse().map(p => tipRow(p.color, p.seriesName, `${p.value.toFixed(1).replace('.', ',')}%`, 'box')).join(''),
        },
        xAxis: { type: 'category', data: rows.map(r => r.year), ...axisCommon(t), axisLine: { show: false }, axisLabel: { color: t.ink, fontWeight: 600 } },
        yAxis: { type: 'value', max: 100, ...axisCommon(t), axisLine: { show: false }, axisLabel: { color: t.ink2, formatter: '{value}%' }, splitNumber: 4 },
        series: order.map((k, idx) => ({
            name: names[k], type: 'bar', stack: 'lang', barMaxWidth: 34,
            data: rows.map(r => ({ value: r.shares[k], itemStyle: { opacity: state.year === 'all' || r.year === state.year ? 1 : 0.3 } })),
            itemStyle: { color: colors[k], borderColor: t.surface, borderWidth: 1, borderRadius: idx === order.length - 1 ? [4, 4, 0, 0] : 0 },
            emphasis: { focus: 'series' }, blur: { itemStyle: { opacity: 0.25 } },
        })),
    }, { replaceMerge: ['series'] });
    tables.languages = () => ({ head: ['Rok', ...order.map(k => names[k])], num: order.map((_, i) => i + 1), rows: rows.map(r => [r.year, ...order.map(k => `${r.shares[k].toFixed(1)}%`)]) });
}

// ---------- Artist explorer ----------
function setupArtistPicker() {
    const names = Object.keys(state.data.artist_details);
    const dl = document.getElementById('artist-options');
    dl.replaceChildren(...names.map(n => Object.assign(document.createElement('option'), { value: n })));
    const input = document.getElementById('artist-input');
    const pick = () => { const v = input.value.trim(); const match = names.find(n => n.toLowerCase() === v.toLowerCase()); if (match) selectArtist(match, false); };
    input.addEventListener('change', pick);
    input.addEventListener('input', pick);
}

function selectArtist(name, scroll) {
    state.artist = name;
    document.getElementById('artist-input').value = name;
    renderArtist(tokens());
    if (scroll) document.getElementById('artysta').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

function renderArtist(t) {
    if (!state.artist) state.artist = topArtists(1)[0]?.artist || state.data.top_artists[0].artist;
    const a = state.data.artist_details[state.artist];
    if (!a) return;
    document.getElementById('artist-name').textContent = state.artist;
    const rank = state.data.top_artists.findIndex(x => x.artist === state.artist);
    const tiles = [
        ['Odtworzenia', fmt(a.play_count)],
        ['Pozycja w rankingu', rank >= 0 ? `#${rank + 1}` : `#${Object.keys(state.data.artist_details).indexOf(state.artist) + 1}`],
        ['Różne utwory', fmt(a.song_count)],
        ['Pierwszy raz', new Date(a.first_play.replace(' ', 'T')).toLocaleDateString('pl-PL')],
    ];
    document.getElementById('artist-tiles').replaceChildren(...tiles.map(([k, v]) => {
        const d = document.createElement('div');
        d.append(Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v }));
        return d;
    }));
    const max = Math.max(...a.top_songs.map(s => s.play_count));
    document.getElementById('artist-songs').replaceChildren(...a.top_songs.map((s, i) => {
        const li = document.createElement('li');
        const name = Object.assign(document.createElement('span'), { textContent: s.title });
        const count = Object.assign(document.createElement('span'), { className: 'count', textContent: fmt(s.play_count) });
        const bar = Object.assign(document.createElement('span'), { className: 'bar' });
        const fill = document.createElement('span');
        fill.style.width = `${(s.play_count / max) * 100}%`;
        fill.style.animationDelay = `${i * 50}ms`;
        bar.append(fill);
        li.append(name, count, bar);
        return li;
    }));

    const ys = years();
    const c = chart('artistyears');
    c.setOption({
        ...base(t),
        title: { text: 'Odtworzenia w kolejnych latach', left: 0, top: 0, textStyle: { color: t.ink2, fontSize: 13, fontWeight: 500 } },
        grid: { left: 8, right: 8, top: 40, bottom: 4, containLabel: true },
        tooltip: { ...base(t).tooltip, trigger: 'item', formatter: p => tipTitle(`${state.artist} · ${p.name}`) + tipRow(t.accent, 'odtworzenia', fmt(p.value), 'box') },
        xAxis: { type: 'category', data: ys, ...axisCommon(t), axisLabel: { color: t.ink, fontWeight: 600 } },
        yAxis: { type: 'value', ...axisCommon(t), axisLine: { show: false }, axisLabel: { color: t.ink2, formatter: compact }, splitNumber: 4 },
        series: [{
            id: 'years', type: 'bar', barMaxWidth: 24,
            data: ys.map(y => ({ value: a.plays_by_year[y] || 0, itemStyle: { opacity: state.year === 'all' || y === state.year ? 1 : 0.35 } })),
            itemStyle: { color: t.accent, borderRadius: [4, 4, 0, 0] },
            label: { show: true, position: 'top', color: t.ink2, fontSize: 12, formatter: p => (p.value ? fmt(p.value) : '') },
        }],
    }, { replaceMerge: ['series'] });
}

// ---------- Tables ----------
function buildTable({ head, rows, num = [] }, onRowClick) {
    const table = document.createElement('table');
    table.className = 'data';
    const thead = table.createTHead().insertRow();
    head.forEach((h, i) => { const th = document.createElement('th'); th.textContent = h; if (num.includes(i)) th.className = 'num'; thead.append(th); });
    const body = table.createTBody();
    rows.forEach(r => {
        const tr = body.insertRow();
        r.forEach((cell, i) => { const td = tr.insertCell(); td.textContent = cell; if (num.includes(i)) td.className = 'num'; });
        if (onRowClick) { tr.className = 'row-link'; tr.addEventListener('click', () => onRowClick(r)); }
    });
    return table;
}

function setupToggles() {
    document.querySelectorAll('.seg[data-card]').forEach(seg => {
        const id = seg.dataset.card;
        views[id] = 'chart';
        seg.addEventListener('click', e => {
            const btn = e.target.closest('button');
            if (!btn) return;
            views[id] = btn.dataset.view;
            seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === btn));
            const isTable = views[id] === 'table';
            document.getElementById(id).hidden = isTable;
            document.getElementById(`${id}-table`).hidden = !isTable;
            if (id === 'timeline' || id === 'newsongs') document.getElementById(id).style.display = isTable ? 'none' : '';
            if (isTable) refreshTables(); else charts[id]?.resize();
        });
    });
}

function refreshTables() {
    Object.entries(views).forEach(([id, v]) => {
        if (v !== 'table' || !tables[id]) return;
        document.getElementById(`${id}-table`).replaceChildren(buildTable(tables[id]()));
    });
}

// ---------- Browser ----------
function setupBrowser() {
    document.getElementById('browser-tabs').addEventListener('click', e => {
        const btn = e.target.closest('button');
        if (!btn) return;
        state.browserTab = btn.dataset.tab;
        document.querySelectorAll('#browser-tabs button').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderBrowser();
    });
    document.getElementById('browser-search').addEventListener('input', renderBrowser);
}

function renderBrowser() {
    const q = document.getElementById('browser-search').value.trim().toLowerCase();
    const isArtists = state.browserTab === 'artists';
    const items = isArtists ? topArtists(100) : topSongs(100);
    document.getElementById('browser-sub').textContent = `Top ${items.length} ${isArtists ? 'artystów' : 'utworów'} ${yearSuffix()}${isArtists ? '. Kliknij wiersz, aby zobaczyć artystę.' : ''}`;
    const rows = items.map((x, i) => (isArtists ? [i + 1, x.artist, fmt(x.play_count)] : [i + 1, x.title, x.artist, fmt(x.play_count)]))
        .filter(r => !q || r.slice(1, -1).some(c => String(c).toLowerCase().includes(q)));
    const spec = isArtists ? { head: ['#', 'Artysta', 'Odtworzenia'], num: [0, 2], rows } : { head: ['#', 'Utwór', 'Artysta', 'Odtworzenia'], num: [0, 3], rows };
    const onClick = isArtists ? r => { if (state.data.artist_details[r[1]]) selectArtist(r[1], true); } : null;
    document.getElementById('browser-list').replaceChildren(buildTable(spec, onClick));
}

// ---------- Boot ----------
async function boot() {
    try {
        const res = await fetch('data/statistics.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        state.data = await res.json();
    } catch (err) {
        console.error('Error fetching data:', err);
        document.querySelector('main').replaceChildren(Object.assign(document.createElement('div'), { className: 'error', textContent: 'Nie udało się wczytać danych. Spróbuj ponownie później.' }));
        return;
    }
    const fromUrl = new URL(location.href).searchParams.get('rok');
    if (fromUrl && years().includes(fromUrl)) state.year = fromUrl;

    document.getElementById('last-update').textContent = fmtDate(state.data.metadata.max_date);
    setupTheme();
    renderYearChips();
    requestAnimationFrame(revealActiveChip);
    setupPlay();
    setupToggles();
    setupArtistPicker();
    setupBrowser();
    renderRecent();
    renderHero();
    renderCharts();
    renderBrowser();
}

document.addEventListener('DOMContentLoaded', boot);
