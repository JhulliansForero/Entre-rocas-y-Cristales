/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink:    '#17181a',
        bark:   '#2c2f33',
        bronze: '#4a4f55',
        amber:  '#a93a18',
        clay:   '#c8643c',
        forest: '#24402f',
        moss:   '#a93a18',
        sage:   '#6f8577',
        fern:   '#dfe6df',
        cream:  '#ffffff',
        paper:  '#ffffff',
        bone:   '#d9dcdf',
        snow:   '#ffffff',
        muted:  '#50555b',
        faint:  '#6a7077',
        danger: '#b3261e',
        warn:   '#8a5a00',
        ok:     '#24603b',
      },
      fontFamily: {
        display: ['Sansita', 'Georgia', 'serif'],
        body:    ['"Archivo Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        sm: '0 1px 2px rgba(42,31,23,.06), 0 1px 1px rgba(42,31,23,.04)',
        md: '0 6px 24px -8px rgba(42,31,23,.18), 0 2px 6px rgba(42,31,23,.06)',
        lg: '0 24px 60px -20px rgba(42,31,23,.28), 0 8px 16px -8px rgba(42,31,23,.08)',
      },
    },
  },
  plugins: [],
}
