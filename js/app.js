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
        cloner.log(`Connecting to ${url}...`, '#00ffcc');
        try {
            let proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
            let response = await fetch(proxyUrl);
            let data = await response.json();
            if (!data.contents) { cloner.log(`FAILED: Website blocks proxy or offline.`, '#ff003c'); return; }
            cloner.log(`HTML Downloaded (${data.contents.length} bytes)`, '#fff');
            let parser = new DOMParser();
            let doc = parser.parseFromString(data.contents, "text/html");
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
                    a.href = abs; a.target = "_blank";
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
            setTimeout(() => {
                let finalHTML = "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
                let frame = document.getElementById('mirror-frame');
                frame.srcdoc = finalHTML;
                document.getElementById('current-url').innerText = url;
                document.getElementById('render-area').classList.remove('hidden');
            }, 1000);
        } catch (err) { cloner.log(`ERROR: ${err.message}`, '#ff003c'); }
    },
    close: () => {
        document.getElementById('render-area').classList.add('hidden');
        document.getElementById('mirror-frame').srcdoc = "";
    }
};
