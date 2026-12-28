/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#ff5733',
        'primary-hover': '#ff643b',
        'primary-soft': '#fff1ee',
        secondary: '#4d6074',
        accent: '#f59e0b',
        surface: '#ffffff',
        'surface-dim': '#f8fafc',
        'surface-container': '#f1f5f9',
        'text-primary': '#0f172a',
        'text-secondary': '#475569',
        'text-muted': '#94a3b8',
        border: '#e2e8f0',
        'border-subtle': '#f1f5f9',
        error: '#ef4444',
        success: '#10b981',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
      },
    },
  },
  plugins: [],
};
