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

    // Порядок як у TruckersMP: за порядком ролей VTC, власник завжди зверху
    function byRole(members, roles) {
        const sorted = [...roles].sort((a, b) => a.order - b.order);
        const owner = sorted.findIndex(r => r.owner);
        if (owner >= sorted.length / 2) sorted.reverse();
        const rank = new Map(sorted.map((r, i) => [r.id, i]));
        // у водія може бути кілька ролей: беремо найвищу
        const best = m => Math.min(sorted.length,
            ...[m.role_id, ...(m.roles || []).map(r => r.id)].map(id => rank.get(id) ?? sorted.length));
        return [...members].sort((a, b) => best(a) - best(b));
    }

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
            let list = (await res.json()).response.members;
            try {
                list = byRole(list, (await (await fetch('data/roles.json', { cache: 'no-cache' })).json()).response.roles);
            } catch (e) { console.error(e); }
            const members = list.map(m => [m.username, m.role]);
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
