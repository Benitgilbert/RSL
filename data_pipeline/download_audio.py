import yt_dlp
import os

URL = 'https://youtu.be/xbCgGGVh-zU'
OUTPUT_TEMPLATE = 'audio_source.%(ext)s'

def download_audio():
    ydl_opts = {
        'format': 'bestaudio/best',
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }],
        'outtmpl': OUTPUT_TEMPLATE,
        'quiet': False
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([URL])
        print("Download complete: audio_source.mp3")

if __name__ == "__main__":
    download_audio()
