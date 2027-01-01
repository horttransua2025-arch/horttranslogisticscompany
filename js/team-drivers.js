// Список водіїв: вхід, реєстрація, бортовий журнал, керування для адміна
document.addEventListener('DOMContentLoaded', () => {
    const box = document.getElementById('team');
    let token = null;
    try { token = localStorage.getItem('ht'); } catch (e) {}
    const setToken = t => {
        token = t;
        try { t ? localStorage.setItem('ht', t) : localStorage.removeItem('ht'); } catch (e) {}
    };
    const add = (parent, tag, text = '') => {
        const e = document.createElement(tag);
        e.textContent = text;
        parent.append(e);
        return e;
    };
    const button = (parent, text, color, fn) => {
        const b = add(parent, 'button', text);
        b.style.cssText = `margin:4px;padding:8px 14px;border:0;border-radius:6px;color:#fff;cursor:pointer;background:${color}`;
        b.onclick = () => Promise.resolve(fn()).catch(e => alert(e.message));
        return b;
    };
    const api = async (action, data = {}) => {
        const r = await (await fetch(TRACKER_URL, {
            method: 'POST', headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ ...data, action, token })
        })).json();
        if (!r.ok) throw new Error(r.error || 'Помилка сервера');
        return r;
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

    function form(reg) {
        const f = add(box, 'form');
        const field = (hint, type = 'text') => {
            const i = add(f, 'input');
            i.placeholder = hint;
            i.type = type;
            i.required = true;
            i.style.cssText = 'margin:4px;padding:9px;border-radius:6px;border:1px solid #2ea3f2';
            return i;
        };
        const login = field('Логін (латиницею)'), nick = reg && field('Нік у TruckersMP'), pass = field('Пароль', 'password');
        button(f, reg ? 'Зареєструватися' : 'Увійти', '#0072ff', () => {}).type = 'submit';
        button(f, reg ? 'Уже є акаунт' : 'Реєстрація', '#1565c0', () => { f.remove(); form(!reg); }).type = 'button';
        f.onsubmit = async ev => {
            ev.preventDefault();
            try {
                const r = await api(reg ? 'register' : 'login',
                    { login: login.value.trim(), password: pass.value, nick: nick ? nick.value.trim() : '' });
                if (reg) { alert(r.message); f.remove(); return form(false); }
                setToken(r.token);
                show();
            } catch (e) { alert(e.message); }
        };
    }

    async function logbook(driver) {
        const { log } = await api('logbook', { id: driver.id });
        const old = document.getElementById('log');
        if (old) old.remove();
        const panel = add(box, 'div');
        panel.id = 'log';
        add(panel, 'h2', `Бортовий журнал: ${driver.nick}`);
        if (!log.length) add(panel, 'p', 'Доставок ще немає.');
        else {
            const t = table(panel, ['Дата', 'Гра', 'Звідки', 'Куди', 'Вантаж', 'Км', 'Статус']);
            log.forEach(row => { const tr = add(t, 'tr'); row.forEach(v => add(tr, 'td', v)); });
        }
        panel.scrollIntoView({ behavior: 'smooth' });
    }

    const manage = async (login, op, extra) => { await api('admin_set', { login, op, ...extra }); await show(); };

    async function show() {
        try {
            if (!token) {
                const data = await (await fetch(TRACKER_URL)).json();
                box.textContent = '';
                form(false);
                const t = table(box, ['№', 'Нік']);
                data.drivers.forEach((d, i) => { const tr = add(t, 'tr'); add(tr, 'td', i + 1); add(tr, 'td', d.nick); });
                return;
            }
            const data = await api('team');
            box.textContent = '';
            button(box, 'Вийти', '#64748b', () => { setToken(null); return show(); });
            if (data.pending.length) {
                add(box, 'h2', 'Заявки');
                const p = table(box, ['Нік', 'Дії']);
                data.pending.forEach(u => {
                    const tr = add(p, 'tr');
                    add(tr, 'td', `${u.nick} (${u.login})`);
                    const cell = add(tr, 'td');
                    button(cell, 'Прийняти', '#5cb85c', () => manage(u.login, 'driver'));
                    button(cell, 'Відхилити', '#d9534f', () => confirm(`Відхилити ${u.nick}?`) && manage(u.login, 'delete'));
                });
            }
            const t = table(box, ['№', 'Нік', 'Дії']);
            data.team.forEach((d, i) => {
                const tr = add(t, 'tr');
                add(tr, 'td', i + 1);
                add(tr, 'td', d.nick);
                const cell = add(tr, 'td');
                button(cell, 'Бортовий журнал', '#5cb85c', () => logbook(d));
                if (!data.admin || d.self) return;
                button(cell, 'Редагувати', '#3b71bd', () => {
                    const nick = prompt('Новий нік', d.nick);
                    return nick && manage(d.login, 'nick', { nick });
                });
                button(cell, 'Звільнити', '#d9534f', () => confirm(`Звільнити ${d.nick}?`) && manage(d.login, 'delete'));
            });
        } catch (e) {
            if (e.message === 'Увійдіть знову') { setToken(null); return show(); }
            box.textContent = e.message;
        }
    }
    show();
});
