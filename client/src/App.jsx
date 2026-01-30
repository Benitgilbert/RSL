import React from 'react';
import Navbar from './components/Navbar';
import SignLanguageDetector from './components/SignLanguageDetector';
import './index.css';

function App() {
  const [isDarkMode, setIsDarkMode] = React.useState(true);
  const [isHighPerformance, setIsHighPerformance] = React.useState(false);
  const [lang, setLang] = React.useState('RW'); // 'RW' or 'EN'

  return (
    <div className={`relative min-h-screen font-sans transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-gray-100 text-slate-900'}`}>
      <Navbar
        isDarkMode={isDarkMode}
        toggleTheme={() => setIsDarkMode(!isDarkMode)}
        isHighPerformance={isHighPerformance}
        togglePerformance={() => setIsHighPerformance(!isHighPerformance)}
        lang={lang}
        setLang={setLang}
      />
      <main className="h-screen w-full">
        <SignLanguageDetector
          isHighPerformance={isHighPerformance}
          isDarkMode={isDarkMode}
          lang={lang}
        />
      </main>
    </div>
  );
}

export default App;
