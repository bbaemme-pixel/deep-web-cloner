const cloner = {
    log: (msg, color = '#888') => {
        let p = document.createElement('p');
        p.style.color = color;
        p.innerText = `> ${msg}`;
        let status = document.getElementById('status-log');
        status.appendChild(p);
        status.scrollTop = status.scrollHeight;
    },

    clone: async () => {
        let url = document.getElementById('target-url').value;
        if(!url) return alert("Masukkan URL!");
        if(!url.startsWith('http')) url = 'https://' + url;
        
        document.getElementById('status-log').innerHTML = '';
        cloner.log(`[START] Target: ${url}`, '#00ffcc');
        cloner.log(`[HACK] Menembak via Vercel Serverless API...`, '#e9b949');
        
        try {
            // Nembak ke backend Vercel sendiri
            let res = await fetch(`/api/clone?url=${encodeURIComponent(url)}`);
            
            if(!res.ok) {
                let errData = await res.json();
                throw new Error(errData.error || "Server Error");
            }
            
            let htmlData = await res.text();
            cloner.log(`[SUCCESS] HTML Diterima (${htmlData.length} bytes)`, '#00ffcc');
            cloner.log(`[BUILD] Reconstructing DOM...`, '#fff');

            let parser = new DOMParser();
            let doc = parser.parseFromString(htmlData, "text/html");
            let baseUrl = new URL(url);

            // Rewrite CSS, JS, IMG
            doc.querySelectorAll('link[rel="stylesheet"], script[src], img[src]').forEach(el => {
                let attr = el.tagName === 'LINK' ? 'href' : 'src';
                let val = el.getAttribute(attr);
                if(val && !val.startsWith('data:') && !val.startsWith('http')) {
                    el.setAttribute(attr, new URL(val, baseUrl).href);
                }
            });

            // Rewrite Links
            doc.querySelectorAll('a').forEach(a => {
                if(a.getAttribute('href')) {
                    a.setAttribute('href', new URL(a.getAttribute('href'), baseUrl).href);
                    a.setAttribute('target', "_blank");
                }
            });

            // Base Tag
            let baseTag = doc.createElement('base');
            baseTag.href = baseUrl.href;
            doc.head.prepend(baseTag);

            cloner.log(`[RENDER] Injecting to Iframe...`, '#fff');

            setTimeout(() => {
                let finalHTML = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
                let frame = document.getElementById('mirror-frame');
                let blob = new Blob([finalHTML], {type: 'text/html'});
                frame.src = URL.createObjectURL(blob);
                
                document.getElementById('current-url').innerText = url;
                document.getElementById('render-area').classList.remove('hidden');
            }, 500);

        } catch (err) { 
            cloner.log(`[FATAL] ${err.message}`, '#ff003c'); 
            cloner.log(`Situs ini pake Cloudflare WAF Super Ketat.`, '#ff003c');
        }
    },

    close: () => {
        document.getElementById('render-area').classList.add('hidden');
        document.getElementById('mirror-frame').src = "about:blank";
    }
};
