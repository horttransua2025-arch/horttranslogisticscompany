// Щоденний огляд: гра, режим, день
document.addEventListener('DOMContentLoaded', async () => {
    const box = document.getElementById('daily');
    const add = (parent, tag, text = '') => {
        const e = document.createElement(tag);
        e.textContent = text;
        parent.append(e);
        return e;
    };
    const kyivDay = shift => new Date(Date.now() + shift * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Kyiv' });
    const km = n => `${Math.round(n).toLocaleString('uk-UA')} км`;
    let data, game = '', mode = '', shift = 0, opened = null;

    const button = (parent, text, on, fn) => {
        const b = add(parent, 'button', text);
        b.type = 'button';
        b.style.cssText = `margin:3px;padding:8px 14px;border:1px solid #2ea3f2;border-radius:6px;cursor:pointer;color:#fff;background:${on ? '#0072ff' : 'transparent'}`;
        b.onclick = () => { fn(); draw(); };
        return b;
    };
    const table = (head, rows) => {
        const wrap = add(box, 'div');
        wrap.className = 'tr-scroll';
        const t = add(wrap, 'table');
        t.className = 'tr-table';
        const tr = add(t, 'tr');
        head.forEach(h => add(tr, 'th', h));
        rows.forEach(r => {
            const line = add(t, 'tr');
            r.forEach(v => {
                const td = add(line, 'td');
                v instanceof Node ? td.append(v) : td.textContent = v;
            });
        });
    };

    function draw() {
        box.textContent = '';
        add(box, 'h2', 'Щоденний огляд');
        const games = add(box, 'div');
        [['', 'Усі ігри'], ['ETS2', 'ETS2'], ['ATS', 'ATS']].forEach(([v, n]) =>
            button(games, n, game === v, () => game = v));
        const modes = add(box, 'div');
        const limit = game === 'ATS' ? ' (≤ 81 миль/год)' : game === 'ETS2' ? ' (≤ 100 км/год)' : '';
        [['', 'Усі режими'], ['Реальна', 'Реальна' + limit], ['Гонка', 'Гонка'], ['WoT', 'WoT']].forEach(([v, n]) =>
            button(modes, n, mode === v, () => mode = v));
        const days = add(box, 'div');
        const date = kyivDay(shift);
        button(days, '←', false, () => { shift--; opened = null; }).disabled = shift <= -30;
        button(days, shift === 0 ? 'Сьогодні' : date.split('-').reverse().join('.'), false, () => { shift = 0; opened = null; });
        button(days, '→', false, () => { shift++; opened = null; }).disabled = shift >= 0;

        const trips = data.filter(t => t.day === date && (!game || t.game === game) && (!mode || t.mode === mode));
        if (!trips.length) return add(box, 'p', 'За цей день доставок немає.');
        const by = new Map();
        trips.forEach(t => {
            if (!by.has(t.id)) by.set(t.id, { id: t.id, nick: t.nick, km: 0, trips: [] });
            const d = by.get(t.id);
            d.km += t.km;
            d.trips.push(t);
        });
        const rows = [...by.values()].sort((a, b) => b.km - a.km).map((d, i) => {
            const holder = document.createElement('span');
            button(holder, 'Журнал', opened === d.id, () => opened = opened === d.id ? null : d.id);
            return [`${i + 1}.`, d.nick, km(d.km), d.trips.length, holder];
        });
        rows.push(['Σ', '', km(trips.reduce((s, t) => s + t.km, 0)), trips.length, '']);
        table(['№', 'Водій', 'Відстань', 'Доставок', 'Дії'], rows);
        const d = by.get(opened);
        if (d) {
            add(box, 'h3', `Бортовий журнал: ${d.nick}`);
            table(['Гра', 'Звідки', 'Куди', 'Вантаж', 'Км', 'Режим'],
                d.trips.map(t => [t.game, t.from, t.to, t.cargo, t.km, t.mode]));
        }
    }

    try {
        const r = await (await fetch(TRACKER_URL, { cache: 'no-store' })).json();
        if (!r.ok || !r.daily) throw new Error('Сервер ще не оновлено');
        data = r.daily;
        draw();
    } catch (e) {
        console.error(e);
        box.textContent = 'Не вдалося завантажити щоденний огляд.';
    }
});
