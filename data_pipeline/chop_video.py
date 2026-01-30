import os
from moviepy.video.io.VideoFileClip import VideoFileClip
import math

# Timestamps provided by user
# Format: "Label": (Start_Min, Start_Sec, End_Min, End_Sec)
TIMESTAMPS = {
    "Intro": (0, 0, 0, 26),
    "Title": (0, 26, 0, 31),
    "Umuryango": (0, 31, 0, 54),
    "Papa": (0, 54, 1, 21),
    "Mama": (1, 21, 1, 42),
    "Masenge": (1, 42, 2, 16),
    "Marume": (2, 16, 2, 39),
    "Abana": (2, 39, 3, 4),
    "Umwana": (3, 4, 3, 17),
    "Abahungu": (3, 17, 3, 22),
    "Abakobwa": (3, 22, 3, 30),
    "Umuhungu": (3, 30, 3, 42),
    "Umukobwa": (3, 42, 4, 0),
    "Umwana_w_umukobwa": (4, 0, 4, 3),
    "Umwana_w_umuhungu": (4, 3, 4, 7),
    "Abana_b_abakobwa": (4, 7, 4, 22),
    "Abana_b_abahungu": (4, 22, 4, 50),
    "Babyara_bacu": (4, 50, 5, 1),
    "Mubyara_w_umuntu": (5, 1, 5, 16),
    "Babyara_b_abakobwa": (5, 16, 5, 30),
    "Mubyara_w_umuhungu": (5, 30, 5, 40),
    "Ababyeyi_Bakuru": (5, 41, 6, 0),
    "Sogokuru": (6, 0, 6, 35),
    "Nyogokuru": (6, 35, 7, 0)
}

SOURCE_DIR = 'vid'
OUTPUT_DIR = 'processed_clips'

def get_seconds(min, sec):
    return min * 60 + sec

def process_video(video_filename):
    source_path = os.path.join(SOURCE_DIR, video_filename)
    if not os.path.exists(source_path):
        print(f"Error: {source_path} not found.")
        # Try finding any mp4 in the dir
        files = [f for f in os.listdir(SOURCE_DIR) if f.endswith('.mp4')]
        if files:
            source_path = os.path.join(SOURCE_DIR, files[0])
            print(f"Using found video: {source_path}")
        else:
            return

    if not os.path.exists(OUTPUT_DIR):
        os.makedirs(OUTPUT_DIR)

    clip = VideoFileClip(source_path)

    for label, (sm, ss, em, es) in TIMESTAMPS.items():
        start_time = get_seconds(sm, ss)
        end_time = get_seconds(em, es)
        
        print(f"Processing {label} ({start_time}s - {end_time}s)...")
        
        # Create subclip
        subclip = clip.subclip(start_time, end_time)
        
        # Save Video
        video_out = os.path.join(OUTPUT_DIR, f"{label}.mp4")
        subclip.write_videofile(video_out, codec="libx264", audio_codec="aac")
        
        # Save Audio
        audio_out = os.path.join(OUTPUT_DIR, f"{label}.mp3")
        subclip.audio.write_audiofile(audio_out)

    clip.close()
    print("Done processing!")

if __name__ == "__main__":
    # We will pass the filename detected from list_dir
    process_video("ISOMO UMURYANGO  FAMILY MEMBERS.mp4") 
