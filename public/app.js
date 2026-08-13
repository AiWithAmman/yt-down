const $ = (id) => document.getElementById(id);

function setStatus(text) { $('status').textContent = text }
function setProgress(pct) { const bar = $('progress').querySelector('i'); bar.style.width = pct + '%' }

function addRecent(filename) {
  try {
    const key = 'yt_recent';
    const cur = JSON.parse(localStorage.getItem(key) || '[]');
    cur.unshift({name:filename, time: new Date().toISOString()});
    localStorage.setItem(key, JSON.stringify(cur.slice(0,10)));
    renderRecent();
  } catch(e){}
}

function renderRecent(){
  const ul = $('recent-list'); ul.innerHTML = '';
  const arr = JSON.parse(localStorage.getItem('yt_recent') || '[]');
  arr.forEach(it=>{
    const li = document.createElement('li');
    li.textContent = `${new Date(it.time).toLocaleString()} — ${it.name}`;
    ul.appendChild(li);
  });
}

async function streamDownload(resp){
  const reader = resp.body.getReader();
  const contentLength = resp.headers.get('content-length');
  const chunks = [];
  let received = 0;
  while(true){
    const {done, value} = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (contentLength) setProgress(Math.floor((received / contentLength) * 100));
  }
  const blob = new Blob(chunks);
  return blob;
}

$('download').addEventListener('click', async () => {
  const btn = $('download');
  const urlInput = $('url');
  const url = urlInput.value.trim();
  const audio = $('audio').checked;
  if (!url) { setStatus('Enter a URL'); return; }

  btn.disabled = true; urlInput.disabled = true; setProgress(0); setStatus('Starting download...');

  try {
    const resp = await fetch('/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, audio })
    });

    if (!resp.ok) {
      let msg = resp.statusText;
      try { const data = await resp.json(); if (data && data.error) msg = data.error } catch(e){}
      setStatus('Error: ' + msg);
      return;
    }

    setStatus('Receiving file...')
    const blob = await streamDownload(resp);

    const cd = resp.headers.get('content-disposition') || '';
    let filename = 'download';
    const m = /filename\*=UTF-8''(.+)$/.exec(cd);
    if (m) filename = decodeURIComponent(m[1]);

    const urlObj = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = urlObj; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    window.URL.revokeObjectURL(urlObj);

    setProgress(100); setStatus('Done'); addRecent(filename);
  } catch (e) {
    setStatus('Error: ' + e.message);
  } finally {
    btn.disabled = false; $('url').disabled = false;
    setTimeout(()=>setProgress(0), 800);
  }
});

renderRecent();
