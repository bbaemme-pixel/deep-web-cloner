const cloner = {
    log: (msg, color = '#888') => {
        let p = document.createElement('p');
        p.style.color = color;
        p.innerText = `> ${msg}`;
        let status = document.getElementById('status-log');
        status.appendChild(p);
        status.scrollTop = status.scrollHeight;
    },
    
    // Pake API Scraper beneran (Bypass Cloudflare & CORS)
    proxies: [
        (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`, // Raw HTML
        (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
        (url) => `https://cors-anywhere.herokuapp.com/${url}`, // Butuh demo mode, kadang work
        (url) => `https://thingproxy.freeboard.io/fetch/${url}`
    ],

    fetchTarget: async (url) => {
        for (let i = 0; i < cloner.proxies.length; i++) {
            try {
                cloner.log(`[HACK] Mencoba Proxy #${i+1}...`, '#e9b949');
                
                // Pake AbortController biar gak nge-hang kalau proxy lemot
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 8000);
                
                let res = await fetch(cloner.proxies[i](url), { 
                    signal: controller.signal,
                    headers: { 'Accept': 'text/html' } 
                });
                
                clearTimeout(timeoutId);
                
                if (!res.ok) throw new Error("HTTP " + res.status);
                
                let text = await res.text();
                
                // Bersihin kode JSON dari AllOrigins kalau ada
                if (text.startsWith('{"contents"')) {
                    try {
                        let json = JSON.parse(text);
                        text = json.contents;
                    } catch(e){}
                }

                if (text.length > 500) {
                    cloner.log(`[SUCCESS] Dapet data ${text.length} bytes`, '#00ffcc');
                    return text;
                }
                throw new Error("Data terlalu kecil / kosong");
                
            } catch (err) {
                cloner.log(`[FAIL] Proxy #${i+1}: ${err.message}`, '#ff003c');
            }
        }
        return null;
    },

    clone: async () => {
        let url = document.getElementById('target-url').value;
        if(!url) return alert("Masukkan URL!");
        if(!url.startsWith('http')) url = 'https://' + url;
        
        document.getElementById('status-log').innerHTML = '';
        cloner.log(`[START] Target: ${url}`, '#00ffcc');
        
        let htmlData = await cloner.fetchTarget(url);
        
        if (!htmlData) {
            cloner.log(`[FATAL] Semua proxy diblokir. Butuh VPN / Backend Sendiri.`, '#ff003c');
            return;
        }

        cloner.log(`[BUILD] Reconstructing DOM & Rewriting Assets...`, '#00ffcc');

        try {
            let parser = new DOMParser();
            let doc = parser.parseFromString(htmlData, "text/html");
            let baseUrl = new URL(url);

            // Rewrite Absolute Paths
            doc.querySelectorAll('link[rel="stylesheet"], script[src], img[src]').forEach(el => {
                let attr = el.tagName === 'LINK' ? 'href' : 'src';
                let val = el.getAttribute(attr);
                if(val && !val.startsWith('data:') && !val.startsWith('http')) {
                    el.setAttribute(attr, new URL(val, baseUrl).href);
                }
            });

            // Fix Links biar gak kemana-mana
            doc.querySelectorAll('a').forEach(a => {
                if(a.getAttribute('href')) {
                    a.setAttribute('href', new URL(a.getAttribute('href'), baseUrl).href);
                    a.setAttribute('target', "_blank");
                }
            });

            // Inject Base Tag
            let baseTag = doc.createElement('base');
            baseTag.href = baseUrl.href;
            doc.head.prepend(baseTag);

            // Suntik script biar iframe bisa fullscreen
            let styleTag = doc.createElement('style');
            styleTag.innerHTML = "html, body { overflow: auto !important; }";
            doc.head.appendChild(styleTag);

            cloner.log(`[RENDER] Injecting to Iframe...`, '#fff');

            setTimeout(() => {
                let finalHTML = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
                let frame = document.getElementById('mirror-frame');
                
                // Pakai Blob URL (Lebih stabil dari srcdoc buat script eksternal)
                let blob = new Blob([finalHTML], {type: 'text/html'});
                let blobUrl = URL.createObjectURL(blob);
                
                frame.src = blobUrl;
                
                document.getElementById('current-url').innerText = url;
                document.getElementById('render-area').classList.remove('hidden');
            }, 500);

        } catch (err) { 
            cloner.log(`[ERR] Render Error: ${err.message}`, '#ff003c'); 
        }
    },

    close: () => {
        document.getElementById('render-area').classList.add('hidden');
        document.getElementById('mirror-frame').src = "about:blank";
    }
};
