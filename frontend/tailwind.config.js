/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Neo-Brutalism Color Palette
        'brutal-black': '#000000',
        'brutal-white': '#FFFFFF',
        'brutal-yellow': '#FFFF00',
        'brutal-red': '#FF0000',
        'brutal-blue': '#0000FF',
        'brutal-green': '#00FF00',
        'brutal-purple': '#FF00FF',
        'brutal-cyan': '#00FFFF',
      },
      fontFamily: {
        'space-grotesk': ['Space Grotesk', 'sans-serif'],
        'ibm-plex-mono': ['IBM Plex Mono', 'monospace'],
        'inter': ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'brutal-sm': '4px 4px 0px 0px rgba(0,0,0,1)',
        'brutal': '8px 8px 0px 0px rgba(0,0,0,1)',
        'brutal-lg': '12px 12px 0px 0px rgba(0,0,0,1)',
      },
      borderWidth: {
        'brutal': '4px',
        'brutal-lg': '6px',
      },
    },
  },
  plugins: [],
};
