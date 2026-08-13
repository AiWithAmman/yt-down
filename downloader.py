#!/usr/bin/env python3
"""
YouTube Shorts downloader CLI using yt-dlp.
"""
import argparse
import logging
import shutil
from pathlib import Path
import sys

try:
    import yt_dlp
except Exception:
    print("Missing dependency: install with `pip install -r requirements.txt`")
    raise


def configure_logger(verbose: bool):
    level = logging.DEBUG if verbose else logging.INFO
    logging.basicConfig(level=level, format="%(message)s")


def download(urls, out_dir: str, audio: bool, threads: int):
    out_dir = Path(out_dir).expanduser()
    out_dir.mkdir(parents=True, exist_ok=True)

    ydl_opts = {
        'outtmpl': str(out_dir / '%(title)s.%(ext)s'),
        'noplaylist': True,
        'quiet': True,
        'no_warnings': True,
    }

    has_ffmpeg = shutil.which('ffmpeg') is not None

    if audio:
        # If ffmpeg is available, extract to mp3. Otherwise download best audio
        # as a single file (original extension) to avoid requiring ffmpeg.
        if has_ffmpeg:
            ydl_opts.update({
                'format': 'bestaudio/best',
                'postprocessors': [{
                    'key': 'FFmpegExtractAudio',
                    'preferredcodec': 'mp3',
                    'preferredquality': '192',
                }],
            })
        else:
            logging.warning('ffmpeg not found — saving audio in original format (no MP3 conversion)')
            ydl_opts.update({'format': 'bestaudio/best'})
    else:
        # For video, avoid merging separate audio/video if ffmpeg is missing.
        if has_ffmpeg:
            ydl_opts.update({'format': 'bestvideo+bestaudio/best'})
        else:
            logging.warning('ffmpeg not found — downloading single-file best available format')
            ydl_opts.update({'format': 'best'})

    if threads and threads > 1:
        # yt-dlp supports concurrent fragment downloads for certain extractors
        ydl_opts['concurrent_fragment_downloads'] = threads

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        for url in urls:
            logging.info(f"Downloading: {url}")
            try:
                ydl.download([url])
            except Exception as e:
                logging.error(f"Failed to download {url}: {e}")


def main():
    p = argparse.ArgumentParser(description="YouTube Shorts downloader")
    p.add_argument('urls', nargs='+', help='YouTube short URL(s)')
    p.add_argument('-o', '--output', default='downloads', help='Output directory')
    p.add_argument('-a', '--audio', action='store_true', help='Extract audio (mp3)')
    p.add_argument('-t', '--threads', type=int, default=1, help='Concurrent fragment downloads')
    p.add_argument('-v', '--verbose', action='store_true', help='Verbose logging')
    args = p.parse_args()

    configure_logger(args.verbose)
    download(args.urls, args.output, args.audio, args.threads)


if __name__ == '__main__':
    main()
