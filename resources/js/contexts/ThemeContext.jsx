import React, { createContext, useContext, useEffect } from 'react';

const ThemeContext = createContext();

/**
 * Unified Premium Light Theme Provider.
 * Locks the platform into the modern RaabtaNow Light Theme (#FFFDF9 / #F7F3FA / #29243A)
 * while maintaining full hook compatibility across all existing components.
 */
export function ThemeProvider({ children }) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('light');
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');

    try {
      localStorage.setItem('raabtanow_theme', 'light');
    } catch (e) {}
  }, []);

  const noop = () => {};

  return (
    <ThemeContext.Provider
      value={{
        theme: 'light',
        setTheme: noop,
        toggleTheme: noop,
        isDark: false,
        isLight: true,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
