const express = require('express');
const bodyParser = require('body-parser');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

function mkdtemp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ytdl-'));
  return dir;
}

app.post('/download', async (req, res) => {
  const { url, audio } = req.body || {};
  if (!url) return res.status(400).json({ error: 'missing url' });

  const outDir = mkdtemp();
  const outTemplate = path.join(outDir, '%(title)s.%(ext)s');

  const args = [];
  if (audio) {
    args.push('-f', 'bestaudio', '--extract-audio', '--audio-format', 'mp3');
  } else {
    args.push('-f', 'bestvideo+bestaudio/best');
  }
  args.push('-o', outTemplate, url);

  const ytdl = spawn('yt-dlp', args, { stdio: 'inherit' });

  ytdl.on('error', (err) => {
    console.error('yt-dlp spawn error', err);
    res.status(500).json({ error: 'failed to start downloader' });
  });

  ytdl.on('close', (code) => {
    if (code !== 0) {
      res.status(500).json({ error: `download failed (code ${code})` });
      return;
    }

    const files = fs.readdirSync(outDir).filter(f => !f.startsWith('.'));
    if (files.length === 0) {
      res.status(500).json({ error: 'no output file found' });
      return;
    }
    const filePath = path.join(outDir, files[0]);
    res.download(filePath, files[0], (err) => {
      // cleanup
      try { fs.rmSync(outDir, { recursive: true, force: true }); } catch (e) {}
      if (err) console.error('send error', err);
    });
  });
});

app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
