# RSL: Rwandan Sign Language Assistant 🇷🇼👋

**RSL** is an AI-powered Progressive Web App (PWA) designed to bridge the communication gap between the Deaf community and hearing individuals in Rwanda. It translates **Kinyarwanda Sign Language** into spoken text and vice-versa.

![Project Banner](https://img.shields.io/badge/Status-Active_Development-emerald) ![Tech Stack](https://img.shields.io/badge/Stack-React_|_TensorFlow.js_|_MediaPipe-blue)

## ✨ Key Features

### 1. **Communication Mode** 🗣️
*   **Real-time Translation**: Uses your webcam to detect signs instantly.
*   **Speech Synthesis**: Speaks the detected sign out loud (in English or Kinyarwanda).
*   **Visual Logic**: Smart stability checks prevent accidental false positives.
*   **History Log**: Keeps a chat-like history of the conversation.

### 2. **Gamification (Learn Mode)** 🎓
*   **Interactive Challenges**: The app asks you to sign a word (e.g., "MURAHO").
*   **Scoring System**: Earn XP for correct signs.
*   **Sensory Rewards**: Confetti explosions, haptic feedback, and victory sounds.

### 3. **High-End UI/UX** 💎
*   **Particle Effects**: Futuristic background animations.
*   **Audio Visualizer**: See the sound waves when the AI speaks.
*   **Haptic Feedback**: Feel a vibration when a sign is recognized.
*   **Voice Customization**: Choose from available system voices.

## 🚀 Getting Started

### Prerequisites
*   Node.js (v16 or higher)
*   A webcam

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/Benitgilbert/RSL.git
    cd RSL/client
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Run the App**
    ```bash
    npm run dev
    ```
    Open `http://localhost:5173` in your browser.

## 🧠 How it Works

1.  **See**: MediaPipe Hands tracks 21 points on your hand.
2.  **Think**: A TensorFlow.js model analyzes the hand shape.
3.  **Speak**: The app converts the prediction into audio.

## 🤝 Contributing

We welcome contributions! Please feel free to submit a Pull Request.

**Dataset Recording Guide**: See `recording_checklist.md` for instructions on how to help train the model.

---

**Built with ❤️ in Rwanda.**
*By Byiringiro Benit Gilbert*
