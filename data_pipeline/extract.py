import cv2
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import numpy as np
import os
import csv

DATA_DIR = 'videos'
OUTPUT_FILE = 'dataset.csv'
MODEL_PATH = 'hand_landmarker.task'

def normalize_landmarks(landmarks):
    """
    Normalize landmarks relative to the wrist (landmark 0).
    Input: list of NormalizedLandmark objects.
    Returns a flattened list of (x, y, z) coordinates.
    """
    # Get wrist coordinates
    wrist = landmarks[0]
    wx, wy, wz = wrist.x, wrist.y, wrist.z
    
    relative_coords = []
    max_dist = 0.0

    for lm in landmarks:
        # Relative to wrist
        nx = lm.x - wx
        ny = lm.y - wy
        nz = lm.z - wz
        relative_coords.append((nx, ny, nz))
        
        # Track max distance for scaling
        dist = (nx**2 + ny**2 + nz**2) ** 0.5
        if dist > max_dist:
            max_dist = dist

    # Prevent division by zero
    if max_dist == 0: max_dist = 1.0
    
    normalized = []
    for nx, ny, nz in relative_coords:
        normalized.extend([nx / max_dist, ny / max_dist, nz / max_dist])
    
    return normalized

def process_video(video_path, label, csv_writer, options):
    cap = cv2.VideoCapture(video_path)
    frame_count = 0
    
    if not cap.isOpened():
        print(f"Error opening video: {video_path}")
        return

    fps = cap.get(cv2.CAP_PROP_FPS)
    if fps == 0: fps = 30 # Default fallback
    
    # Accumulate frames for this video
    frames_buffer = []

    with vision.HandLandmarker.create_from_options(options) as detector:
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
                
            # Convert to RGB
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            # Create MediaPipe Image
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)
            
            # Calculate timestamp in ms
            timestamp_ms = int(frame_count * 33.333)
            
            try:
                detection_result = detector.detect_for_video(mp_image, timestamp_ms)
                
                if detection_result.hand_landmarks:
                    for hand_landmarks in detection_result.hand_landmarks:
                        # Extract and normalize - Store in buffer
                        row = normalize_landmarks(hand_landmarks)
                        row.insert(0, label)
                        frames_buffer.append(row)
            except Exception as e:
                print(f"Frame error: {e}")
    
            frame_count += 1
    
    # Trim Buffer (Remove first 15% and last 15% to avoid start/end noise)
    total_frames = len(frames_buffer)
    if total_frames > 10:
        trim_start = int(total_frames * 0.15)
        trim_end = int(total_frames * 0.85)
        final_frames = frames_buffer[trim_start:trim_end]
    else:
        final_frames = frames_buffer
    
    # Write to CSV
    for row in final_frames:
        csv_writer.writerow(row)
                 
    cap.release()
    print(f"Processed {video_path}: {len(final_frames)}/{total_frames} valid frames saved.")

def main():
    model_path = os.path.abspath(MODEL_PATH)
    if not os.path.exists(model_path):
        print(f"Model file {model_path} not found. Please download it.")
        return

    # Setup options
    base_options = python.BaseOptions(model_asset_path=model_path)
    options = vision.HandLandmarkerOptions(
        base_options=base_options,
        num_hands=1,
        min_hand_detection_confidence=0.5,
        min_hand_presence_confidence=0.5,
        min_tracking_confidence=0.5,
        running_mode=vision.RunningMode.VIDEO)
        
    # Setup CSV
    # 21 landmarks * 3 coords = 63 columns
    header = ['label'] + [f'v{i}' for i in range(63)]
    
    mode = 'w'
    with open(OUTPUT_FILE, mode, newline='') as f:
        writer = csv.writer(f)
        if mode == 'w':
            writer.writerow(header)
        
        if not os.path.exists(DATA_DIR):
            print(f"Directory {DATA_DIR} not found.")
            return

        for label in os.listdir(DATA_DIR):
            if label == 'README.txt': continue
            label_dir = os.path.join(DATA_DIR, label)
            if os.path.isdir(label_dir):
                for video_file in os.listdir(label_dir):
                    if video_file.endswith(('.mp4', '.mov', '.avi')):
                        video_path = os.path.join(label_dir, video_file)
                        print(f"Processing {label} - {video_file}...")
                        process_video(video_path, label, writer, options)

    print(f"Data extraction complete. Saved to {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
