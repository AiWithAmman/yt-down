# YouTube Shorts Downloader

Simple CLI to download YouTube Shorts using yt-dlp.

Requirements
- Python 3.8+
- ffmpeg (for audio extraction)
- Install Python deps: `pip install -r requirements.txt`

Usage

Download a short:

```
python downloader.py "https://youtube.com/shorts/VIDEO_ID"
```

Save audio as MP3:

```
python downloader.py -a -o myaudio "https://youtube.com/shorts/VIDEO_ID"
```

Output directory defaults to `downloads`.

Notes
- This is a minimal tool built on `yt-dlp` — it supports regular YouTube URLs as well as `/shorts/` links.

Deployment (Render)

This repo includes a `Dockerfile` and `render.yaml` for deploying to Render as a Docker web service. Steps:

1. Push this repository to GitHub.
2. In Render dashboard, connect your GitHub repo and choose "Deploy from render.yaml" or create a new Web Service and select "Docker".
3. Ensure the service exposes port `8080` (default in `index.js`).

When deployed, the service serves a small UI at `/` where users can paste a Shorts URL and download the video or audio.

