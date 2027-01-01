// Вкладка «Водії»: склад VTC із TruckersMP
document.addEventListener('DOMContentLoaded', () => {
    const box = document.getElementById('vtc-drivers');
    const add = (parent, tag, text = '') => {
        const e = document.createElement(tag);
        e.textContent = text;
        parent.append(e);
        return e;
    };
    const table = (parent, head) => {
        const wrap = add(parent, 'div');
        wrap.className = 'tr-scroll';
        const t = add(wrap, 'table');
        t.className = 'tr-table';
        const tr = add(t, 'tr');
        head.forEach(h => add(tr, 'th', h));
        return t;
    };

    // Склад VTC з TruckersMP (файл data/members.json створює pages.yml)
    async function roster() {
        const holder = add(box, 'div', 'Завантаження списку…');
        const draw = members => {
            holder.textContent = '';
            const t = table(holder, ['№', 'Нік', 'Роль']);
            members.forEach(([nick, role], i) => {
                const tr = add(t, 'tr');
                [i + 1, nick, role].forEach(v => add(tr, 'td', v));
            });
        };
        let shown = false;
        try {
            const cached = JSON.parse(localStorage.getItem('vtc-members'));
            if (cached?.length) { draw(cached); shown = true; }
        } catch (e) {}
        try {
            const res = await fetch('data/members.json', { cache: 'no-cache' });
            if (!res.ok) throw new Error(res.status);
            const members = (await res.json()).response.members.map(m => [m.username, m.role]);
            try { localStorage.setItem('vtc-members', JSON.stringify(members)); } catch (e) {}
            draw(members);
        } catch (e) {
            console.error(e);
            if (!shown) holder.textContent = 'Не вдалося завантажити список водіїв.';
        }
    }

    box.textContent = '';
    roster();
});
