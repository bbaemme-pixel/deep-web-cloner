export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const { url } = req.query;

    if (!url) return res.status(400).json({ error: 'URL required' });

    try {
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
            }
        });

        let html = await response.text();
        const baseUrl = new URL(url);

        // TRIK HACKER: Rewrite semua link relatif jadi absolut biar aset (CSS/JS/Gambar) ke-load
        html = html.replace(/(src|href)=["'](?!https?:\/\/|\/\/|data:)([^"']+)["']/gi, (match, p1, p2) => {
            return `${p1}="${new URL(p2, baseUrl).href}"`;
        });

        // Inject Base Tag
        const baseTag = `<base href="${baseUrl.href}">`;
        if (html.includes('<head>')) {
            html = html.replace('<head>', `<head>${baseTag}`);
        } else {
            html = baseTag + html;
        }

        // Matikan X-Frame-Options biar bisa dirender di iframe kita
        res.removeHeader('X-Frame-Options');
        res.removeHeader('Content-Security-Policy');
        res.setHeader('Content-Type', 'text/html');
        res.status(200).send(html);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}
