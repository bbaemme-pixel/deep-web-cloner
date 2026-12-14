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
            // Langsung tembak API-nya
            let apiUrl = `/api/clone?url=${encodeURIComponent(url)}`;
            
            cloner.log(`[RENDER] Bypassing Iframe Sandbox...`, '#fff');

            // Tembak langsung pake src iframe, bukan fetch (biar script aslinya jalan)
            let frame = document.getElementById('mirror-frame');
            frame.src = apiUrl;

            document.getElementById('current-url').innerText = url;
            document.getElementById('render-area').classList.remove('hidden');
            cloner.log(`[SUCCESS] Berhasil dimuat.`, '#00ffcc');

        } catch (err) { 
            cloner.log(`[FATAL] ${err.message}`, '#ff003c'); 
        }
    },

    close: () => {
        document.getElementById('render-area').classList.add('hidden');
        document.getElementById('mirror-frame').src = "about:blank";
    }
};
