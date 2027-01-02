document.addEventListener('DOMContentLoaded', async () => {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const num = v => Number(v || 0).toLocaleString('uk-UA');
    const view = name => document.querySelector(`[data-view="${name}"]`);
    const table = (head, rows) => `<div class="tr-scroll"><table class="tr-table">
        <tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>
        ${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;

    // Меню з трьома смужками
    const menu = document.getElementById('tb-menu'), shade = document.getElementById('tb-shade');
    const openBtn = document.getElementById('tb-open');
    const toggle = on => {
        menu.classList.toggle('open', on);
        shade.hidden = !on;
        openBtn.setAttribute('aria-expanded', on);
    };
    openBtn.onclick = () => toggle(true);
    shade.onclick = () => toggle(false);
    menu.onclick = e => { if (e.target.closest('a')) toggle(false); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
    const route = () => {
        const page = view(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
        document.querySelectorAll('[data-view]').forEach(s => s.hidden = s.dataset.view !== page);
        menu.querySelectorAll('a').forEach(a => {
            const on = a.dataset.page === page;
            a.classList.toggle('on', on);
            if (on) document.getElementById('tb-title').textContent = a.textContent;
        });
    };
    addEventListener('hashchange', route);
    route();

    const overview = document.getElementById('overview');
    const fail = text => {
        overview.innerHTML = `<p>${text}</p>`;
        ['log', 'staff', 'stats', 'feed'].forEach(n => view(n).innerHTML = `<p>${text}</p>`);
    };
    if (!TRACKER_URL) return fail('Трекер ще не підключено.');
    try {
        const d = await (await fetch(TRACKER_URL, { cache: 'no-store' })).json();
        if (!d.ok) throw new Error('server');
        const t = d.total;
        overview.innerHTML = `<h2>Огляд компанії</h2><div class="db-grid">${
            [['Кілометрів', t.km], ['Доставок', t.trips], ['Водіїв', d.drivers.length], ['Дохід ETS 2, €', t.eur], ['Дохід ATS, $', t.usd]]
            .map(([n, v]) => `<div class="db-card"><h2>${num(v)}</h2>${n}</div>`).join('')}</div>`;

        view('staff').innerHTML = table(['№', 'Нік', 'Доставок', 'Км'],
            d.drivers.map((x, i) => [i + 1, x.nick, x.trips, num(x.km)]));

        view('stats').innerHTML = `<h2>Рейтинг водіїв</h2>
            <div class="db-grid">${d.drivers.slice(0, 3).map((x, i) =>
                `<div class="db-card"><h2>${i + 1}</h2>${esc(x.nick)}<br>${num(x.km)} км</div>`).join('')}</div>
            ${table(['№', 'Водій', 'Доставок', 'Км', '€', '$', 'Реальна', 'Гонка', 'WoT'],
                d.drivers.map((x, i) => [i + 1, x.nick, x.trips, x.km, x.eur, x.usd, x.real, x.race, x.wot]))}`;

        view('feed').innerHTML = d.last.map(x => `<div class="tb-card">
            <small>${esc(x.date)}</small><b>${esc(x.nick)}</b> · ${esc(x.game)}
            <p>${esc(x.from)} → ${esc(x.to)}</p>
            ${num(x.km)} км · ${esc(x.cargo)} · ${esc(x.mode)} · ${esc(x.status)}</div>`).join('') || '<p>Рейсів ще немає.</p>';

        // Бортовий журнал: рейси обраного водія
        const trips = d.daily || [];
        const names = [...new Set(trips.map(x => x.nick))].sort();
        const log = view('log');
        if (!names.length) log.innerHTML = '<p>Рейсів ще немає.</p>';
        else {
            log.innerHTML = `<label>Водій: <select>${names.map(n => `<option>${esc(n)}</option>`).join('')}</select></label><div></div>`;
            const select = log.querySelector('select');
            const draw = () => {
                const mine = trips.filter(x => x.nick === select.value).sort((a, b) => b.day.localeCompare(a.day));
                log.querySelector('div').innerHTML = table(['Дата', 'Гра', 'Звідки', 'Куди', 'Вантаж', 'Км', 'Режим'],
                    mine.map(x => [x.day.split('-').reverse().join('.'), x.game, x.from, x.to, x.cargo, x.km, x.mode]));
            };
            select.onchange = draw;
            draw();
        }
    } catch (e) {
        console.error(e);
        fail('Не вдалося завантажити статистику.');
    }
});
