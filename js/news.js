document.addEventListener('DOMContentLoaded', async () => {
    const VTC_ID = 94234;
    const CACHE_KEY = 'vtc-news';
    const grid = document.getElementById('news-grid');
    const skeleton = document.getElementById('news-skeleton');
    if (!grid) return;

    function buildCard(item) {
        const card = document.createElement('a');
        card.className = 'news-card' + (item.pinned ? ' news-card--pinned' : '');
        card.href = item.url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';

        card.innerHTML = `
            <div class="news-card__header">
                <div class="news-card__badges">
                    ${item.pinned ? `<span class="news-card__badge news-card__badge--pin">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <line x1="12" y1="17" x2="12" y2="22"/>
                            <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>
                        </svg>
                        Закріплено
                    </span>` : ''}
                </div>
                <div class="news-card__date">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2"/>
                        <path d="M16 2v4M8 2v4M3 10h18"/>
                    </svg>
                    <span>${item.date}</span>
                </div>
            </div>
            <h3 class="news-card__title">${item.title}</h3>
            ${item.excerpt ? `<p class="news-card__excerpt">${item.excerpt}</p>` : ''}
            <div class="news-card__footer">
                <div class="news-card__author">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                    </svg>
                    <span>${item.author}</span>
                </div>
                <span class="news-card__link">
                    Читати
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                        <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                </span>
            </div>`;
        return card;
    }

    function esc(value) {
        const div = document.createElement('div');
        div.textContent = value || '';
        return div.innerHTML;
    }

    function mapNews(n) {
        const date = new Date(n.published_at.replace(' ', 'T') + 'Z');
        return {
            title: esc(n.title),
            url: `https://truckersmp.com/vtc/${VTC_ID}/news/${Number(n.id)}`,
            excerpt: esc(n.content_summary),
            date: date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }),
            author: esc(n.author),
            pinned: !!n.pinned
        };
    }

    function render(items) {
        if (skeleton) skeleton.remove();
        grid.innerHTML = '';
        if (!items || !items.length) {
            grid.innerHTML = '<p class="news-section__empty">Наразі новин немає</p>';
            return;
        }
        items.forEach(item => grid.appendChild(buildCard(item)));
    }

    // 1. Миттєво показуємо збережене з минулого візиту
    let shown = false;
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
        if (cached?.length) {
            render(cached.map(mapNews));
            shown = true;
        }
    } catch (e) {}

    // 2. Оновлюємо свіжими даними
    try {
        const res = await fetch('data/news.json', { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json.error) throw new Error('API returned an error');

        const news = (json.response?.news || []).sort((a, b) =>
            b.pinned - a.pinned || b.published_at.localeCompare(a.published_at));
        render(news.map(mapNews));
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(news)); } catch (e) {}
    } catch (error) {
        console.error('News failed:', error);
        if (!shown) {
            if (skeleton) skeleton.remove();
            grid.innerHTML = '<p class="news-section__empty">Не вдалося завантажити новини</p>';
        }
    }
});
