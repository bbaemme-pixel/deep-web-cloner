const cloner = {
    log: (msg, color = '#888') => {
        let p = document.createElement('p');
        p.style.color = color;
        p.innerText = `> ${msg}`;
        let status = document.getElementById('status-log');
        status.appendChild(p);
        status.scrollTop = status.scrollHeight;
    },
    proxies: [
        (url) => `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
        (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
        (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`
    ],
    fetchTarget: async (url) => {
        for (let i = 0; i < cloner.proxies.length; i++) {
            try {
                cloner.log(`Mencoba Proxy #${i+1}...`, '#e9b949');
                let res = await fetch(cloner.proxies[i](url));
                if (!res.ok) throw new Error("HTTP " + res.status);
                let text = await res.text();
                if (text.startsWith('{') && text.includes('"contents"')) {
                    let json = JSON.parse(text);
                    if (json.contents) return json.contents;
                } else if (text.length > 100) {
                    return text;
                }
                throw new Error("Empty response");
            } catch (err) {
                cloner.log(`Proxy #${i+1} gagal: ${err.message}`, '#ff003c');
            }
        }
        return null;
    },
    clone: async () => {
        let url = document.getElementById('target-url').value;
        if(!url) return alert("Masukkan URL!");
        if(!url.startsWith('http')) url = 'https://' + url;
        document.getElementById('status-log').innerHTML = '';
        cloner.log(`Connecting to ${url}...`, '#00ffcc');
        let htmlData = await cloner.fetchTarget(url);
        if (!htmlData) {
            cloner.log(`GAGAL TOTAL: Website memblokir semua Proxy atau offline.`, '#ff003c');
            return;
        }
        cloner.log(`HTML Downloaded (${htmlData.length} bytes)`, '#fff');
        try {
            let parser = new DOMParser();
            let doc = parser.parseFromString(htmlData, "text/html");
            let baseUrl = new URL(url);
            if(document.getElementById('opt-css').checked) {
                doc.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
                    if(link.getAttribute('href')) link.href = new URL(link.getAttribute('href'), baseUrl).href;
                });
            }
            if(document.getElementById('opt-img').checked) {
                doc.querySelectorAll('img').forEach(img => {
                    if(img.getAttribute('src')) img.src = new URL(img.getAttribute('src'), baseUrl).href;
                });
            }
            doc.querySelectorAll('a').forEach(a => {
                if(a.getAttribute('href')) {
                    let abs = new URL(a.getAttribute('href'), baseUrl).href;
                    a.href = abs; 
                    a.target = "_self";
                }
            });
            if(document.getElementById('opt-js').checked) {
                doc.querySelectorAll('script[src]').forEach(script => {
                    if(script.getAttribute('src')) script.src = new URL(script.getAttribute('src'), baseUrl).href;
                });
            }
            let baseTag = doc.createElement('base');
            baseTag.href = baseUrl.href;
            doc.head.prepend(baseTag);
            cloner.log(`DOM Reconstructed Successfully.`, '#00ffcc');
            cloner.log(`Rendering Mirror...`, '#fff');
            setTimeout(() => {
                let finalHTML = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
                let frame = document.getElementById('mirror-frame');
                frame.srcdoc = finalHTML;
                document.getElementById('current-url').innerText = url;
                document.getElementById('render-area').classList.remove('hidden');
            }, 500);
        } catch (err) { cloner.log(`RENDER ERROR: ${err.message}`, '#ff003c'); }
    },
    close: () => {
        document.getElementById('render-area').classList.add('hidden');
        document.getElementById('mirror-frame').srcdoc = "";
    }
};
