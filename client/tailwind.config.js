/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: '#F6EEDC',
          light: '#FCF8F0',
          dark: '#EADDC3',
        },
        kraft: {
          DEFAULT: '#D9B98A',
          light: '#EFE2CC',
          dark: '#BA9863',
          border: '#C7A572',
        },
        soil: {
          DEFAULT: '#2A1F16',
          light: '#4E3C2D',
          muted: '#7A6652',
          faint: '#A6927E',
        },
        turmeric: {
          DEFAULT: '#E9A319',
          hover: '#D49110',
          light: '#FCECC9',
          dark: '#B87B08',
        },
        chilli: {
          DEFAULT: '#C23B22',
          light: '#F9E7E4',
          dark: '#9B2A15',
        },
        paddy: {
          DEFAULT: '#3E6B2E',
          light: '#E9F2E4',
          dark: '#2C4F1F',
        },
        chalk: '#FDFBF7',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        serif: ['Fraunces', 'Georgia', 'serif'],
        body: ['Public Sans', 'Noto Sans Devanagari', 'Noto Sans Gurmukhi', 'sans-serif'],
        sans: ['Public Sans', 'Noto Sans Devanagari', 'Noto Sans Gurmukhi', 'sans-serif'],
      },
      boxShadow: {
        'hard-sm': '2px 2px 0px #2A1F16',
        'hard': '4px 4px 0px #2A1F16',
        'hard-lg': '6px 6px 0px #2A1F16',
        'hard-xl': '8px 8px 0px #2A1F16',
        'hard-kraft': '4px 4px 0px #D9B98A',
        'hard-turmeric': '4px 4px 0px #E9A319',
        'hard-chilli': '4px 4px 0px #C23B22',
        'hard-paddy': '4px 4px 0px #3E6B2E',
      },
      borderWidth: {
        '2': '2px',
        '3': '3px',
      },
    },
  },
  plugins: [],
};
