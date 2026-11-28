import React, { useEffect, useState } from 'react';

export const Banner: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const body = document.body;
    if (isDark) {
      body.classList.remove('light-theme');
      body.classList.add('dark-theme');
      try {
        localStorage.setItem('theme', 'dark');
      } catch {
        // ignore storage errors
      }
    } else {
      body.classList.remove('dark-theme');
      body.classList.add('light-theme');
      try {
        localStorage.setItem('theme', 'light');
      } catch {
        // ignore storage errors
      }
    }
  }, [isDark]);

  return (
    <div className="banner">
      <div className="banner-container">
        <a href="https://fox-velocity.vercel.app/" target="_blank" rel="noopener noreferrer">
          <img
            src="./images/logoRenardavecblanc.png"
            alt="Logo Renard"
            className="banner-logo"
          />
        </a>
        <div className="banner-text">Fox Velocity Création</div>
      </div>
      <button
        type="button"
        className="theme-switch"
        id="themeToggle"
        onClick={() => setIsDark(prev => !prev)}
        aria-label={isDark ? 'Passer au thème clair' : 'Passer au thème sombre'}
      >
        <svg className="theme-icon sun-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="5" fill="currentColor" />
          <line x1="12" y1="2" x2="12" y2="5" stroke="currentColor" strokeWidth="2" />
          <line x1="12" y1="19" x2="12" y2="22" stroke="currentColor" strokeWidth="2" />
          <line x1="2" y1="12" x2="5" y2="12" stroke="currentColor" strokeWidth="2" />
          <line x1="19" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="2" />
          <line x1="4.22" y1="4.22" x2="6.34" y2="6.34" stroke="currentColor" strokeWidth="2" />
          <line x1="17.66" y1="17.66" x2="19.78" y2="19.78" stroke="currentColor" strokeWidth="2" />
          <line x1="4.22" y1="19.78" x2="6.34" y2="17.66" stroke="currentColor" strokeWidth="2" />
          <line x1="17.66" y1="6.34" x2="19.78" y2="4.22" stroke="currentColor" strokeWidth="2" />
        </svg>
        <svg className="theme-icon moon-icon" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-3.03 0-5.5-2.47-5.5-5.5 0-1.82.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z"
          />
        </svg>
      </button>
    </div>
  );
};
