import yt_dlp
import os

URL = 'https://youtu.be/xbCgGGVh-zU'
OUTPUT_TEMPLATE = 'reference_video.%(ext)s'

def download_video():
    ydl_opts = {
        'format': 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
        'outtmpl': OUTPUT_TEMPLATE,
        'quiet': False
    }

    print("Downloading video...")
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([URL])
    print("Download complete!")

if __name__ == "__main__":
    download_video()
