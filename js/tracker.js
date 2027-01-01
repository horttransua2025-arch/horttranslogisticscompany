document.addEventListener('DOMContentLoaded', async () => {
    const box = document.getElementById('tracker');
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const table = (head, rows) => `<div class="tr-scroll"><table class="tr-table">
        <tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>
        ${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    if (!TRACKER_URL) { box.innerHTML = '<p>Трекер ще не підключено.</p>'; return; }
    try {
        const d = await (await fetch(TRACKER_URL, { cache: 'no-store' })).json();
        if (!d.ok) throw new Error('server');
        const t = d.total;
        const cards = [['Доставок', t.trips], ['Кілометрів', t.km], ['Дохід ETS 2, €', t.eur], ['Дохід ATS, $', t.usd],
            ['Реальна', t.real], ['Гонка', t.race], ['WoT', t.wot], ['Водіїв', d.drivers.length]];
        box.innerHTML = `<div class="db-grid">${cards.map(([n, v]) =>
                `<div class="db-card"><h2>${Number(v).toLocaleString('uk-UA')}</h2>${n}</div>`).join('')}</div>
            <div class="btns"><a href="#" id="drivers-toggle">Показати водіїв</a></div>
            <div id="drivers-list" hidden>${table(['№', 'Нік'], d.drivers.map((x, i) => [i + 1, x.nick]))}</div>
            <h2>Рейтинг водіїв</h2>
            ${table(['№', 'Водій', 'Доставок', 'Км', '€', '$', 'Реальна', 'Гонка', 'WoT'],
                d.drivers.map((x, i) => [i + 1, x.nick, x.trips, x.km, x.eur, x.usd, x.real, x.race, x.wot]))}
            <h2>Останні рейси</h2>
            ${table(['Дата', 'Водій', 'Гра', 'Звідки', 'Куди', 'Вантаж', 'Км', 'Режим', 'Статус'],
                d.last.map(x => [x.date, x.nick, x.game, x.from, x.to, x.cargo, x.km, x.mode, x.status]))}`;
        const toggle = document.getElementById('drivers-toggle');
        const list = document.getElementById('drivers-list');
        toggle.onclick = ev => {
            ev.preventDefault();
            list.hidden = !list.hidden;
            toggle.textContent = list.hidden ? 'Показати водіїв' : 'Сховати водіїв';
        };
    } catch (e) {
        console.error(e);
        box.innerHTML = '<p>Не вдалося завантажити статистику.</p>';
    }
});
