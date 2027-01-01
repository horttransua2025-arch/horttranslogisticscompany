document.addEventListener('DOMContentLoaded', async () => {
    const box = document.querySelector('[data-db]');
    if (!box) return;
    const type = box.dataset.db;
    const say = text => { box.innerHTML = `<p>${text}</p>`; };
    if (!SHEETS[type] && type !== 'partners') return say('Розділ ще не підключено.');

    const parse = text => {
        const rows = [[]];
        let cell = '', q = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (q) {
                if (c !== '"') cell += c;
                else if (text[i + 1] === '"') { cell += '"'; i++; }
                else q = false;
            } else if (c === '"') q = true;
            else if (c === ',' || c === '\n') {
                rows[rows.length - 1].push(cell.trim());
                cell = '';
                if (c === '\n') rows.push([]);
            } else if (c !== '\r') cell += c;
        }
        rows[rows.length - 1].push(cell.trim());
        return rows.slice(1).filter(r => r[0]);
    };
    const esc = s => String(s || '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const url = s => /^https?:\/\//i.test(s || '');
    const img = (src, alt) => url(src) ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer">` : '';
    const link = (href, text) => url(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>` : '';

    const view = {
        drivers: ([nick, role, joined, tmp, photo, km]) =>
            `${img(photo, nick)}<h3>${esc(nick)}</h3><p>${esc(role)}</p>
             <small>${joined ? 'У VTC з ' + esc(joined) : ''}${km ? ' · ' + esc(km) + ' км' : ''}</small>${link(tmp, 'TruckersMP')}`,
        news: ([date, title, text, photo, more]) =>
            `${img(photo, title)}<small>${esc(date)}</small><h3>${esc(title)}</h3><p>${esc(text)}</p>${link(more, 'Детальніше')}`,
        gallery: ([photo, caption, author]) =>
            `${link(photo, img(photo, caption))}<p>${esc(caption)}</p><small>${esc(author)}</small>`,
        partners: ([name, logo, site, about]) =>
            `${img(logo, name)}<h3>${esc(name)}</h3><p>${esc(about)}</p>${link(site, 'Перейти')}`,
        rules: ([num, title, text]) => `<h3>${esc(num)}. ${esc(title)}</h3><p>${esc(text)}</p>`
    };

    const loadSheet = async () => {
        if (!SHEETS[type]) return [];
        const res = await fetch(SHEETS[type], { cache: 'no-store' });
        if (!res.ok) throw new Error(res.status);
        return parse(await res.text());
    };

    // Партнери з TruckersMP (файл data/partners.json створює pages.yml)
    const findPartnerships = node => {
        if (!node || typeof node !== 'object') return [];
        if (node.sender && node.receiver) return [node];
        return Object.values(node).flatMap(findPartnerships);
    };

    const loadTmp = async () => {
        const res = await fetch('data/partners.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status);
        const json = await res.json();
        return findPartnerships(json.response).map(p => {
            const vtc = Number(p.sender.id) === 94234 ? p.receiver : p.sender;
            return [vtc.name, vtc.logo, `https://truckersmp.com/vtc/${vtc.id}`, ''];
        });
    };

    // Повтором вважаємо ту саму назву або посилання на ту саму VTC; запис із таблиці має перевагу
    const merge = (own, tmp) => {
        const vtcId = s => (String(s || '').match(/truckersmp\.com\/vtc\/(\d+)/i) || [])[1];
        const same = (a, b) => a[0].toLowerCase() === b[0].toLowerCase() ||
            (vtcId(a[2]) && vtcId(a[2]) === vtcId(b[2]));
        return own.concat(tmp.filter(t => !own.some(o => same(o, t))));
    };

    try {
        let rows;
        if (type === 'partners') {
            // Якщо одне з джерел не відповіло, показуємо друге
            const [own, tmp] = await Promise.allSettled([loadSheet(), loadTmp()]);
            [own, tmp].forEach(r => r.reason && console.error(r.reason));
            if (own.reason && tmp.reason) throw own.reason;
            rows = merge(own.value || [], tmp.value || []);
        } else {
            rows = await loadSheet();
        }
        if (type === 'news') rows.reverse();
        if (!rows.length) return say('Тут поки порожньо.');
        box.innerHTML = rows.map(r => `<article class="db-card">${view[type](r)}</article>`).join('');
    } catch (e) {
        console.error(e);
        say('Не вдалося завантажити дані.');
    }
});
