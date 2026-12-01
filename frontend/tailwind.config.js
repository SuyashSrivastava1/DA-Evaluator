/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vit: {
          blue: {
            DEFAULT: '#002855',
            dark: '#001a38',
            light: '#0a3d74',
            subtle: '#e8f0fe',
          },
          gold: {
            DEFAULT: '#d4af37',
            light: '#f3e5ab',
            dark: '#aa8c2c',
          },
          red: {
            DEFAULT: '#990000',
            dark: '#730000',
            subtle: '#fee2e2',
          },
        },
      },
    },
  },
  plugins: [],
}

