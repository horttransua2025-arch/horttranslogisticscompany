document.addEventListener('DOMContentLoaded', async () => {
    const VTC_ID = 94234;
    const CACHE_KEY = 'vtc-partners-v2';
    const viewport = document.getElementById('marquee-viewport');
    const skeleton = document.getElementById('marquee-skeleton');

    if (!viewport) return;

    function getInitials(name) {
        return (name || '').split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?';
    }

    function createPartnerCard(partner) {
        const cardLink = document.createElement('a');
        cardLink.className = 'partner-card';
        cardLink.href = partner.url;
        cardLink.target = '_blank';
        cardLink.rel = 'noopener noreferrer';
        cardLink.title = partner.name;

        const logoWrapper = document.createElement('div');
        logoWrapper.className = 'partner-card__logo-wrapper';

        if (partner.logo) {
            const img = document.createElement('img');
            img.className = 'partner-card__logo';
            img.src = partner.logo;
            img.alt = partner.name;
            img.loading = 'lazy';
            img.referrerPolicy = 'no-referrer';

            img.addEventListener('error', function handleImgError() {
                img.removeEventListener('error', handleImgError);
                img.remove();
                const placeholder = document.createElement('div');
                placeholder.className = 'partner-card__placeholder';
                placeholder.textContent = getInitials(partner.name);
                logoWrapper.appendChild(placeholder);
            });
            logoWrapper.appendChild(img);
        } else {
            const placeholder = document.createElement('div');
            placeholder.className = 'partner-card__placeholder';
            placeholder.textContent = getInitials(partner.name);
            logoWrapper.appendChild(placeholder);
        }

        const nameElement = document.createElement('div');
        nameElement.className = 'partner-card__name';
        nameElement.textContent = partner.name;

        cardLink.appendChild(logoWrapper);
        cardLink.appendChild(nameElement);
        return cardLink;
    }

    function renderMarqueeTrack(partnersList) {
        if (skeleton && skeleton.parentNode) {
            skeleton.parentNode.removeChild(skeleton);
        }

        if (!partnersList || partnersList.length === 0) {
            const errorElement = document.createElement('div');
            errorElement.className = 'partners-section__error';
            errorElement.textContent = 'Наразі список партнерів порожній.';
            viewport.appendChild(errorElement);
            return;
        }

        const marqueeTrack = document.createElement('div');
        marqueeTrack.className = 'partner-marquee__track';

        const minElements = 12;
        const repeatCount = Math.ceil(minElements / partnersList.length) + 1;
        const combinedPartners = Array.from({ length: repeatCount }, () => partnersList).flat();

        [...combinedPartners, ...combinedPartners].forEach(partner => {
            marqueeTrack.appendChild(createPartnerCard(partner));
        });

        const animationDuration = Math.max(35, partnersList.length * 3.5);
        marqueeTrack.style.animationDuration = animationDuration + 's';

        viewport.appendChild(marqueeTrack);
    }

    async function fetchWithTimeout(url, timeoutMs) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, { cache: 'no-cache', signal: controller.signal });
            return response;
        } finally {
            clearTimeout(timer);
        }
    }

    const findPartnerships = node => {
        if (!node || typeof node !== 'object') return [];
        if (node.sender && node.receiver) return [node];
        return Object.values(node).flatMap(findPartnerships);
    };

    function mapPartnership(partnership) {
        const other = Number(partnership.sender.id) === VTC_ID ? partnership.receiver : partnership.sender;
        return {
            id: other.id,
            name: other.name,
            logo: other.logo,
            url: `https://truckersmp.com/vtc/${other.id}`
        };
    }

    // Партнери з Google Таблиці (ті самі, що на вкладці «Партнери»)
    function parseCsv(text) {
        const rows = [[]];
        let cell = '', quoted = false;
        for (let i = 0; i < text.length; i++) {
            const c = text[i];
            if (quoted) {
                if (c !== '"') cell += c;
                else if (text[i + 1] === '"') { cell += '"'; i++; }
                else quoted = false;
            } else if (c === '"') quoted = true;
            else if (c === ',' || c === '\n') {
                rows[rows.length - 1].push(cell.trim());
                cell = '';
                if (c === '\n') rows.push([]);
            } else if (c !== '\r') cell += c;
        }
        rows[rows.length - 1].push(cell.trim());
        return rows.slice(1).filter(r => r[0]);
    }

    const isUrl = value => /^https?:\/\//i.test(value || '');

    async function loadSheet() {
        const response = await fetchWithTimeout(SHEETS.partners, 8000);
        if (!response.ok) throw new Error(`Sheet failed with status ${response.status}`);
        return parseCsv(await response.text()).map(([name, logo, site]) => ({
            name,
            logo: isUrl(logo) ? logo : '',
            url: isUrl(site) ? site : 'partners'
        }));
    }

    async function loadTmp() {
        const response = await fetchWithTimeout('data/partners.json', 8000);
        if (!response.ok) throw new Error(`data/partners.json: ${response.status}`);
        const json = await response.json();
        return findPartnerships(json.response).map(mapPartnership);
    }

    // 1. Миттєво показуємо збережене з минулого візиту
    let shown = false;
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
        if (cached?.length) {
            renderMarqueeTrack(cached);
            shown = true;
        }
    } catch (e) {}

    // 2. Оновлюємо дані. Якщо одне джерело не відповіло, показуємо друге
    const results = await Promise.allSettled([loadSheet(), loadTmp()]);
    results.forEach(r => r.reason && console.error('Partners marquee:', r.reason));
    const [own, tmp] = results.map(r => r.value || []);
    const names = new Set(own.map(p => p.name.toLowerCase()));
    const partners = own.concat(tmp.filter(p => !names.has(p.name.toLowerCase())));

    if (partners.length) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(partners)); } catch (e) {}
    }
    if (!shown) renderMarqueeTrack(partners);
});
