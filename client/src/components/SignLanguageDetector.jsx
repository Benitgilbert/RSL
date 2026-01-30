import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import { Hands } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import * as tf from '@tensorflow/tfjs';
import { Scan, Volume2, VolumeX, RefreshCw, Camera as CameraIcon, CameraOff, Settings, X, Check, GraduationCap, Trophy, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti'; // We'll use a simple fallback if this package isn't installed, but let's assume standard visual feedback first.

const SignLanguageDetector = ({ isHighPerformance, isDarkMode, lang }) => {
    const webcamRef = useRef(null);
    const canvasRef = useRef(null);
    const cameraInstanceRef = useRef(null);

    // Translations Dictionary
    const translations = {
        "abantu benshi": "Many People",
        "amarenga": "Sign Language",
        "dufite": "We Have",
        "harimo": "Contains",
        "mama": "Mother",
        "mumuryango": "In The Family",
        "muraho": "Hello",
        "papa": "Father",
        "umuryango": "Family",
        "urugero": "Example"
    };

    // State
    const [model, setModel] = useState(null);
    const [labels, setLabels] = useState([]);
    const [history, setHistory] = useState([]);
    // Generate static particles once
    const [particles] = useState(() => Array.from({ length: 30 }).map(() => ({
        left: Math.random() * 100 + '%',
        size: Math.random() * 4 + 1 + 'px',
        duration: Math.random() * 20 + 10 + 's',
        delay: '-' + (Math.random() * 20) + 's',
        opacity: Math.random() * 0.5 + 0.1
    })));
    const [prediction, setPrediction] = useState(null);
    const [confidence, setConfidence] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isMuted, setIsMuted] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const utteranceRef = useRef(null);
    const [isCameraActive, setIsCameraActive] = useState(true);
    const [hasStarted, setHasStarted] = useState(false);
    const [voices, setVoices] = useState([]);
    const [showSettings, setShowSettings] = useState(false);
    const [selectedVoiceURI, setSelectedVoiceURI] = useState(null);

    // Modes: 'communicate' | 'learning'
    const [mode, setMode] = useState('communicate');

    // Game State
    const [targetWord, setTargetWord] = useState(null);
    const [score, setScore] = useState(0);
    const [showGameSuccess, setShowGameSuccess] = useState(false);

    // Refs
    const lastSpokenRef = useRef(null);
    const lastSpeechTimeRef = useRef(0);
    const labelsRef = useRef([]);
    const langRef = useRef(lang);
    const isMutedRef = useRef(isMuted);

    // Debug State
    const [debugLog, setDebugLog] = useState(["Initializing..."]);
    const addDebug = (msg) => setDebugLog(prev => [new Date().toLocaleTimeString() + ': ' + msg, ...prev].slice(0, 10));

    // Stability Logic
    const [stablePrediction, setStablePrediction] = useState(null);
    const frameCounterRef = useRef(0);
    const lastPredictionRef = useRef(null);
    const STABILITY_THRESHOLD = 10; // Frames to hold before confirming (approx 300ms)

    // Sync state to refs
    useEffect(() => {
        langRef.current = lang;
        setPrediction(null);
        lastSpokenRef.current = null;
    }, [lang]);

    useEffect(() => {
        isMutedRef.current = isMuted;
        if (isMuted) {
            window.speechSynthesis.cancel();
        }
    }, [isMuted]);

    // Custom drawing function
    const drawSkeleton = (ctx, landmarks, width, height) => {
        const color = isDarkMode ? '#10b981' : '#059669'; // Emerald 500 : Emerald 600

        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;

        for (let l of landmarks) {
            const x = l.x * width;
            const y = l.y * height;

            ctx.beginPath();
            ctx.arc(x, y, 4, 0, 2 * Math.PI);
            ctx.fill();

            if (isDarkMode) {
                ctx.shadowBlur = 10;
                ctx.shadowColor = color;
            }
        }
        ctx.shadowBlur = 0;
    };

    const normalizeLandmarks = (landmarks) => {
        const wrist = landmarks[0];
        const relative = [];
        let maxDist = 0;

        for (const lm of landmarks) {
            const x = lm.x - wrist.x;
            const y = lm.y - wrist.y;
            const z = lm.z - wrist.z;
            relative.push({ x, y, z });

            const dist = Math.sqrt(x * x + y * y + z * z);
            if (dist > maxDist) maxDist = dist;
        }

        if (maxDist === 0) maxDist = 1;

        const normalized = [];
        for (const p of relative) {
            normalized.push(p.x / maxDist);
            normalized.push(p.y / maxDist);
            normalized.push(p.z / maxDist);
        }
        return normalized;
    };

    // Voice Loading
    useEffect(() => {
        const loadVoices = () => {
            const avail = window.speechSynthesis.getVoices();
            setVoices(avail);
        };
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }, []);

    // Game Loop: Check Prediction against Target
    useEffect(() => {
        if (mode === 'learning' && targetWord && prediction) {
            // Normalize for comparison (case insensitive)
            if (prediction.toLowerCase() === targetWord.toLowerCase()) {
                handleGameSuccess();
            }
        }
    }, [mode, prediction, targetWord]);

    const handleGameSuccess = () => {
        if (showGameSuccess) return; // Prevent double firing
        setShowGameSuccess(true);
        setScore(prev => prev + 10);

        // Visual Reward
        try {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            });
        } catch (e) { console.log("Confetti not loaded"); }

        // Haptic Reward
        if (navigator.vibrate) try { navigator.vibrate([100, 50, 100]); } catch (e) { }

        // Voice Reward
        speak("Correct! " + targetWord);

        // Next word delay
        setTimeout(() => {
            setShowGameSuccess(false);
            nextChallenge();
        }, 2000);
    };

    const nextChallenge = () => {
        if (labelsRef.current.length > 0) {
            const random = labelsRef.current[Math.floor(Math.random() * labelsRef.current.length)];
            setTargetWord(random);
        }
    };

    // Initialize game when entering learning mode
    useEffect(() => {
        if (mode === 'learning' && !targetWord && labelsRef.current.length > 0) {
            nextChallenge();
        }
    }, [mode]);

    const speak = (text) => {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utteranceRef.current = utterance;

        let selectedVoice = null;
        const currentLang = langRef.current;
        let availableVoices = [];

        if (currentLang === 'EN') {
            availableVoices = voices.filter(v => v.lang.startsWith('en'));
        } else {
            availableVoices = voices.filter(v => v.lang.includes('rw') || v.lang.includes('RW'));
        }

        // 1. Try selected voice
        if (selectedVoiceURI) {
            selectedVoice = availableVoices.find(v => v.voiceURI === selectedVoiceURI);
        }

        // 2. Fallback to smart defaults
        if (!selectedVoice) {
            if (currentLang === 'EN') {
                selectedVoice = availableVoices.find(v =>
                    v.name.includes("Google US") ||
                    v.name.includes("Zira")
                );
            }
        }

        // 3. Last resort
        if (!selectedVoice && availableVoices.length > 0) {
            selectedVoice = availableVoices[0];
        }

        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }

        utterance.rate = currentLang === 'EN' ? 1.0 : 0.9;
        utterance.pitch = 1.1;
        window.speechSynthesis.speak(utterance);
    };

    const onResults = async (results) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        // Match canvas size to video
        if (webcamRef.current && webcamRef.current.video) {
            const video = webcamRef.current.video;
            if (canvas.width !== video.videoWidth) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
            }
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];

            drawSkeleton(ctx, landmarks, canvas.width, canvas.height);

            if (model) {
                const inputData = normalizeLandmarks(landmarks);

                try {
                    const tensor = tf.tensor2d([inputData]);
                    const output = model.predict(tensor);
                    const data = await output.data();
                    const maxIdx = await output.argMax(1).data();
                    const rawLabel = labelsRef.current[maxIdx[0]];

                    if (!rawLabel) {
                        tf.dispose([tensor, output]);
                        return;
                    }

                    // Translate logic
                    const currentLang = langRef.current;
                    const displayLabel = currentLang === 'EN' ? (translations[rawLabel] || rawLabel) : rawLabel;
                    const conf = data[maxIdx[0]];

                    tf.dispose([tensor, output]);

                    if (conf > 0.70) {
                        setPrediction(displayLabel);
                        setConfidence(conf);

                        // Speech Logic
                        if (!isMutedRef.current && lastSpokenRef.current !== displayLabel) {
                            const now = Date.now();
                            if (now - lastSpeechTimeRef.current > 2000) {
                                speak(displayLabel);
                                lastSpokenRef.current = displayLabel;
                                lastSpeechTimeRef.current = now;

                                // Haptic Feedback
                                if (navigator.vibrate) {
                                    try { navigator.vibrate(50); } catch (e) { /* ignore */ }
                                }

                                // Add to History
                                setHistory(prev => [...prev.slice(-4), displayLabel]);
                            }
                        }
                    } else {
                        setConfidence(0);
                        if (Date.now() - lastSpeechTimeRef.current > 3000) {
                            lastSpokenRef.current = null;
                        }
                    }
                } catch (e) {
                    console.error(e);
                }
            }
        } else {
            setPrediction(null);
            setConfidence(0);
        }
    };

    // Load Model and Labels
    useEffect(() => {
        const loadResources = async () => {
            try {
                addDebug("Loading model...");
                const loadedModel = await tf.loadLayersModel('/model/model.json');
                addDebug("Model loaded successfully");
                console.log('Model loaded');
                setModel(loadedModel);

                const response = await fetch('/model/labels.json');
                const loadedLabels = await response.json();
                addDebug(`Labels loaded: ${loadedLabels.length}`);
                setLabels(loadedLabels);
                labelsRef.current = loadedLabels;
                setLoading(false);
            } catch (err) {
                addDebug("ERR: " + err.message);
                console.error('Failed to load model or labels', err);
            }
        };
        loadResources();
    }, []);

    // Initialize MediaPipe & Camera
    useEffect(() => {
        if (!hasStarted || !model || !isCameraActive) {
            if (cameraInstanceRef.current) {
                cameraInstanceRef.current.stop();
                cameraInstanceRef.current = null;
            }
            return;
        }

        addDebug("Initializing MediaPipe Hands...");
        const hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            },
        });

        hands.setOptions({
            maxNumHands: 1,
            modelComplexity: isHighPerformance ? 0 : 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
        });

        hands.onResults(onResults);

        const startCamera = () => {
            if (webcamRef.current && webcamRef.current.video) {
                addDebug("Starting camera attached...");
                const camera = new Camera(webcamRef.current.video, {
                    onFrame: async () => {
                        if (webcamRef.current && webcamRef.current.video) {
                            await hands.send({ image: webcamRef.current.video });
                        }
                    },
                    width: 1280,
                    height: 720
                });
                camera.start();
                cameraInstanceRef.current = camera;
                addDebug("Camera started");
            } else {
                setTimeout(startCamera, 100);
            }
        }

        startCamera();

        return () => {
            if (cameraInstanceRef.current) {
                cameraInstanceRef.current.stop();
            }
            hands.close();
        };
        // eslint-disable-next-line
    }, [hasStarted, model, isCameraActive, isHighPerformance]);

    return (
        <div className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden ${isDarkMode ? 'bg-black' : 'bg-gray-100'}`}>

            {/* Ambient Particles (Dark Mode) */}
            {isDarkMode && particles.map((p, i) => (
                <div key={i} className="particle" style={{
                    left: p.left,
                    width: p.size,
                    height: p.size,
                    animationDuration: p.duration,
                    animationDelay: p.delay,
                    '--p-opacity': p.opacity
                }} />
            ))}

            {/* Start Screen Overlay */}
            {!hasStarted && (
                <div className="absolute inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 text-white p-6  backdrop-blur-xl">
                    <div className="max-w-md w-full text-center space-y-8">
                        {/* Logo / Icon */}
                        <div className="relative w-24 h-24 mx-auto mb-8">
                            <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20 animate-ping"></div>
                            <div className="absolute inset-0 rounded-full border border-emerald-500/50 flex items-center justify-center bg-emerald-500/10 backdrop-blur-md">
                                <Scan className="w-10 h-10 text-emerald-400" />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h1 className="text-4xl font-bold tracking-tighter bg-gradient-to-r from-emerald-400 to-cyan-500 bg-clip-text text-transparent">
                                RSL BRIDGE
                            </h1>
                            <p className="text-slate-400 font-mono text-sm leading-relaxed">
                                Neural Interface Loading... <br />
                                Ready to translate Sign Language to Voice.
                            </p>
                        </div>

                        <button
                            onClick={() => setHasStarted(true)}
                            className="group relative px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full font-bold tracking-widest transition-all hover:scale-105 hover:shadow-[0_0_20px_rgba(16,185,129,0.5)] active:scale-95"
                        >
                            <span className="relative z-10 flex items-center gap-2">
                                INITIALIZE SYSTEM <Scan className="w-4 h-4" />
                            </span>
                        </button>

                        <div className="bg-black/80 text-white/50 text-[10px] px-3 py-1 rounded-full backdrop-blur-md border border-white/5 font-mono">
                            v1.0 • Final Year Project • 2026

                            {/* Settings Overlay */}
                            {
                                showSettings && (
                                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
                                        <div className={`w-full max-w-sm rounded-2xl p-6 shadow-2xl ${isDarkMode ? 'bg-slate-900 border border-slate-700' : 'bg-white'}`}>
                                            <div className="flex items-center justify-between mb-6">
                                                <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Voice Settings</h3>
                                                <button onClick={() => setShowSettings(false)} className="p-2 rounded-full hover:bg-slate-700/20 transition-colors">
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>

                                            <div className="space-y-4">
                                                <div>
                                                    <label className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2 block">System Voices ({lang === 'EN' ? 'English' : 'Kinyarwanda'})</label>
                                                    <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                                        {voices.filter(v => (lang === 'EN' ? v.lang.startsWith('en') : v.lang.includes('rw'))).map((v) => (
                                                            <button
                                                                key={v.voiceURI}
                                                                onClick={() => { setSelectedVoiceURI(v.voiceURI); speak("Testing voice."); }}
                                                                className={`w-full flex items-center justify-between p-3 rounded-xl text-left text-sm transition-all ${selectedVoiceURI === v.voiceURI || (!selectedVoiceURI && (v.name.includes('Zira') || v.name.includes('Google US'))) ? 'bg-emerald-500 text-white shadow-lg' : isDarkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                                                            >
                                                                <span className="truncate pr-4">{v.name}</span>
                                                                {(selectedVoiceURI === v.voiceURI) && <Check className="w-4 h-4 shrink-0" />}
                                                            </button>
                                                        ))}
                                                        {voices.filter(v => (lang === 'EN' ? v.lang.startsWith('en') : v.lang.includes('rw'))).length === 0 && (
                                                            <div className="text-center py-4 text-slate-500 italic text-sm">No voices found for this language.</div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )
                            }

                            {/* Debug Console */}
                            <div className="absolute top-20 left-4 z-50 pointer-events-none opacity-70">
                                <div className="bg-black/80 text-green-400 font-mono text-[10px] p-2 rounded max-w-[200px]">
                                    {debugLog.map((log, i) => (
                                        <div key={i}>{log}</div>
                                    ))}
                                </div>
                            </div>

                            {/* Loading Overlay */}
                            {
                                loading && (
                                    <div className={`absolute z-50 flex flex-col items-center gap-4 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>
                                        <RefreshCw className="w-10 h-10 animate-spin" />
                                        <span className="font-mono text-sm tracking-widest uppercase animate-pulse">Initializing System...</span>
                                    </div>
                                )
                            }

                            {/* Main Camera Layer */}
                            <div className={`relative w-full h-full max-w-4xl aspect-video md:rounded-3xl overflow-hidden shadow-2xl border flex items-center justify-center ${isDarkMode ? 'border-white/5 bg-slate-900' : 'border-gray-200 bg-white'}`}>
                                {!isCameraActive && (
                                    <div className="flex flex-col items-center gap-4 text-slate-500">
                                        <CameraOff className="w-16 h-16 opacity-50" />
                                        <p className="tracking-widest uppercase text-sm">Camera Offline</p>
                                    </div>
                                )}

                                {isCameraActive && (
                                    <>
                                        <Webcam
                                            ref={webcamRef}
                                            className="absolute w-full h-full object-cover"
                                            mirrored={true}
                                        />
                                        <canvas
                                            ref={canvasRef}
                                            className="absolute w-full h-full object-cover"
                                        />

                                        {/* Scanner Animation Overlay (Only in Dark Mode) */}
                                        {isDarkMode && (
                                            <div className="absolute inset-0 pointer-events-none opacity-20">
                                                <div className="w-full h-full bg-[linear-gradient(rgba(16,185,129,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.1)_1px,transparent_1px)] bg-[size:40px_40px]"></div>
                                                <div className="absolute inset-0 animate-scan"></div>
                                            </div>
                                        )}
                                    </>
                                )}

                                {/* Corner Brackets UI */}
                                {isDarkMode && (
                                    <>
                                        <div className="absolute top-4 left-4 w-12 h-12 border-l-4 border-t-4 border-emerald-500/50 rounded-tl-xl"></div>
                                        <div className="absolute top-4 right-4 w-12 h-12 border-r-4 border-t-4 border-emerald-500/50 rounded-tr-xl"></div>
                                        <div className="absolute bottom-4 left-4 w-12 h-12 border-l-4 border-b-4 border-emerald-500/50 rounded-bl-xl"></div>
                                        <div className="absolute bottom-4 right-4 w-12 h-12 border-r-4 border-b-4 border-emerald-500/50 rounded-br-xl"></div>
                                    </>
                                )}
                            </div>

                            {/* Result Card & History */}
                            {
                                isCameraActive && (
                                    <div className="absolute bottom-8 z-40 w-full max-w-md px-4 flex flex-col gap-3">

                                        {/* History Log (Chat Style) */}
                                        <div className="flex flex-col items-center gap-2 mb-2 w-full">
                                            {history.slice(-3).map((item, i) => ( // Show last 3
                                                <div key={i} className={`text-sm font-medium py-1 px-3 rounded-full backdrop-blur-md transition-all animate-in slide-in-from-bottom ${isDarkMode ? 'bg-slate-800/60 text-slate-300 border border-slate-700/50' : 'bg-white/80 text-slate-600 shadow-sm'}`} style={{ opacity: (i + 1) * 0.3 + 0.1 }}>
                                                    {item}
                                                </div>
                                            ))}
                                        </div>

                                        {/* Main Prediction Card (Communication Mode) */}
                                        {mode === 'communicate' && (
                                            <div className={`rounded-2xl p-6 transition-all duration-300 transform ${prediction ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-50'} ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 shadow-2xl' : 'bg-white shadow-xl border border-gray-100'}`}>
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className={`text-xs font-mono uppercase tracking-widest ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>Detected Sign</span>
                                                    <div className="flex items-center gap-2">
                                                        {/* Visualizer */}
                                                        {isSpeaking && (
                                                            <div className="flex items-end gap-1 h-5 mx-2">
                                                                {[0, 1, 2, 1].map((d, i) => (
                                                                    <div key={i} className="visualizer-bar" style={{ animationDelay: d * 0.1 + 's' }} />
                                                                ))}
                                                            </div>
                                                        )}
                                                        {confidence > 0.9 && <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>}
                                                        <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{(confidence * 100).toFixed(0)}% Confidence</span>
                                                    </div>
                                                </div>

                                                <h2 className={`text-4xl font-bold tracking-tight text-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                                    {prediction || "Scanning..."}
                                                </h2>
                                            </div>
                                        )}

                                        {/* Learning Mode Interface */}
                                        {mode === 'learning' && (
                                            <div className={`rounded-2xl p-6 w-full max-w-md mx-auto text-center transition-all duration-300 ${isDarkMode ? 'bg-indigo-900/80 backdrop-blur-xl border border-indigo-500/50 shadow-2xl shadow-indigo-500/20' : 'bg-white shadow-xl border border-indigo-100'}`}>
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="flex items-center gap-2">
                                                        <Trophy className="w-5 h-5 text-yellow-400" />
                                                        <span className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{score} XP</span>
                                                    </div>
                                                    <span className="text-xs font-mono uppercase tracking-widest text-indigo-400">Challenge</span>
                                                </div>

                                                <div className="mb-6">
                                                    <p className={`text-sm mb-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>Please sign:</p>
                                                    <h2 className={`text-5xl font-black tracking-tight mb-2 ${isDarkMode ? 'text-white' : 'text-indigo-900'}`}>
                                                        {targetWord || "Loading..."}
                                                    </h2>
                                                </div>

                                                {showGameSuccess && (
                                                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/60 rounded-2xl backdrop-blur-sm animate-in zoom-in duration-300">
                                                        <Check className="w-16 h-16 text-emerald-400 mb-2 drop-shadow-lg" />
                                                        <h3 className="text-3xl font-bold text-white drop-shadow-md">NICE!</h3>
                                                        <p className="text-white/80">+10 XP</p>
                                                    </div>
                                                )}

                                                <div className={`mt-4 p-3 rounded-xl border ${isDarkMode ? 'bg-black/30 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="text-slate-400">You are signing:</span>
                                                        <span className={`font-bold ${prediction === targetWord ? 'text-emerald-500' : 'text-white'}`}>{prediction || "..."}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )
                            }

                            {/* Floating Controls */}
                            <div className="absolute right-6 bottom-10 flex flex-col gap-4 z-50">
                                <button
                                    onClick={() => setIsCameraActive(!isCameraActive)}
                                    className={`p-4 rounded-full active:scale-95 transition-all text-white ${isDarkMode ? 'bg-white/10 backdrop-blur-md border border-white/10 hover:bg-emerald-500/20 border-emerald-500/30' : 'bg-white shadow-lg text-slate-700 hover:text-emerald-600'} ${!isCameraActive ? 'bg-red-500/20 text-red-500 border-red-500/50' : ''}`}
                                    title={isCameraActive ? "Turn Camera Off" : "Turn Camera On"}
                                >
                                    {isCameraActive ? <CameraIcon className="w-6 h-6" /> : <CameraOff className="w-6 h-6" />}
                                </button>

                                <button
                                    onClick={() => setShowSettings(!showSettings)}
                                    className={`p-4 rounded-full active:scale-95 transition-all text-white ${isDarkMode ? 'bg-white/10 backdrop-blur-md border border-white/10 hover:bg-emerald-500/20 border-emerald-500/30' : 'bg-white shadow-lg text-slate-700 hover:text-emerald-600'}`}
                                    title="Voice Settings"
                                >
                                    <Settings className="w-6 h-6" />
                                </button>

                                <button
                                    onClick={() => setIsMuted(!isMuted)}
                                    className={`p-4 rounded-full active:scale-95 transition-all text-white ${isDarkMode ? 'glass hover:bg-emerald-500/20 border-emerald-500/30' : 'bg-white shadow-lg text-slate-700 hover:text-emerald-600'}`}
                                    title={isMuted ? "Unmute" : "Mute"}
                                >
                                    {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                                </button>
                            </div>

                        </div >
                        );
};

                        export default SignLanguageDetector;
