// Цифри на головній: водії з TruckersMP, доставки та кілометри з Hort Tracker
document.addEventListener('DOMContentLoaded', () => {
    const set = (name, value) => {
        const e = document.querySelector(`[data-stat="${name}"]`);
        if (e && Number.isFinite(value)) e.textContent = value.toLocaleString('uk-UA');
    };
    const load = async url => {
        const res = await fetch(url, { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status);
        return res.json();
    };

    // Склад VTC (файл data/members.json створює pages.yml)
    load('data/members.json')
        .then(d => set('drivers', d.response.members.length))
        .catch(console.error);

    load(TRACKER_URL)
        .then(d => {
            if (!d.ok) throw new Error('server');
            set('trips', Number(d.total.trips));
            set('km', Math.round(Number(d.total.km)));
        })
        .catch(console.error);
});
