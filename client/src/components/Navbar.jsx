import React, { useState } from 'react';
import { ScanFace, Settings, Globe, X } from 'lucide-react';

const Navbar = ({ isDarkMode, toggleTheme, isHighPerformance, togglePerformance, lang, setLang }) => {
    const [showSettings, setShowSettings] = useState(false);

    const toggleLang = () => {
        const newLang = lang === 'RW' ? 'EN' : 'RW';
        setLang(newLang);
    };

    return (
        <>
            <div className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
                <div className={`max-w-7xl mx-auto flex items-center justify-between rounded-full px-6 py-3 transition-all ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 shadow-2xl' : 'bg-white/80 backdrop-blur-md shadow-lg border border-gray-200'}`}>

                    {/* Logo Area */}
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${isDarkMode ? 'bg-emerald-500/20' : 'bg-emerald-100'}`}>
                            <ScanFace className={`w-6 h-6 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                        </div>
                        <div>
                            <h1 className={`text-lg font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>RSL Bridge</h1>
                            <p className="text-[10px] text-emerald-500 font-mono tracking-wider uppercase">AI Live Translation</p>
                        </div>
                    </div>

                    {/* Status / Actions */}
                    <div className="flex items-center gap-4">
                        <div className={`flex items-center gap-2 px-3 py-1 rounded-full border ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-gray-100 border-gray-200'}`}>
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                            <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>Online</span>
                        </div>

                        <button
                            onClick={toggleLang}
                            className={`p-2 rounded-full transition-colors relative group ${isDarkMode ? 'hover:bg-white/5 text-slate-400 hover:text-white' : 'hover:bg-black/5 text-slate-500 hover:text-slate-900'}`}
                            title="Switch Language"
                        >
                            <Globe className="w-5 h-5" />
                            <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] bg-black text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                {lang === 'RW' ? 'EN' : 'RW'}
                            </span>
                        </button>

                        <button
                            onClick={() => setShowSettings(true)}
                            className={`p-2 rounded-full transition-colors ${isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-500 hover:text-slate-900 hover:bg-black/5'}`}
                            title="Settings"
                        >
                            <Settings className="w-5 h-5" />
                        </button>
                    </div>

                </div>
            </div>

            {/* Settings Modal */}
            {showSettings && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
                    <div className={`w-full max-w-sm rounded-2xl p-6 shadow-2xl ${isDarkMode ? 'bg-slate-900 border border-slate-700' : 'bg-white'}`} onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-6">
                            <h2 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Settings</h2>
                            <button onClick={() => setShowSettings(false)} className={`${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Performance Toggle */}
                            <div className={`flex items-center justify-between p-3 rounded-lg border ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-gray-50 border-gray-200'}`}>
                                <span className={`text-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>High Performance Mode</span>
                                <div
                                    onClick={togglePerformance}
                                    className={`w-10 h-6 rounded-full relative cursor-pointer transition-colors ${isHighPerformance ? 'bg-emerald-500' : 'bg-slate-600'}`}
                                >
                                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${isHighPerformance ? 'right-1' : 'left-1'}`}></div>
                                </div>
                            </div>

                            {/* Theme Toggle */}
                            <div className={`flex items-center justify-between p-3 rounded-lg border ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-gray-50 border-gray-200'}`}>
                                <span className={`text-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Dark Mode</span>
                                <div
                                    onClick={toggleTheme}
                                    className={`w-10 h-6 rounded-full relative cursor-pointer transition-colors ${isDarkMode ? 'bg-emerald-500' : 'bg-slate-600'}`}
                                >
                                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${isDarkMode ? 'right-1' : 'left-1'}`}></div>
                                </div>
                            </div>

                            <div className="text-xs text-slate-500 text-center pt-4">
                                RSL Bridge v1.0.1
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Navbar;
