

const bearVar = (name, fallback) => `var(--nb-${name}, ${fallback})`
const plugin = require('tailwindcss/plugin')

module.exports = {
  content: ['./app/**/*.{js,jsx}', './src/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bear: {
          bg: bearVar('bg', '#07040F'),
          card: bearVar('card', '#130C26'),
          card2: bearVar('card2', '#110A21'),
          deep: bearVar('deep', '#0A0616'),
          pop: bearVar('pop', '#1A1233'),
          line: bearVar('line', 'rgba(139,124,246,0.30)'),

          bodyCard: bearVar('bodyCard', 'rgba(22,14,42,0.90)'),
          bodyLine: bearVar('bodyLine', 'rgba(139,124,246,0.46)'),
          text: bearVar('text', '#EEF2FB'),

          sub: bearVar('sub', '#A8A3C9'),
          sub2: bearVar('sub2', '#9C97BE'),
          dim: bearVar('dim', '#8F8AB8'),
          soft: bearVar('soft', '#B4AEDC'),
          bright: bearVar('bright', '#D2CBF5'),
          link: bearVar('link', '#8B7CFF'),

          accent: bearVar('accent', '#7B6CF6'),

          accentBright: bearVar('accentBright', '#9E90FF'),
          accentSoft: bearVar('accentSoft', '#C4B5FD'),
          accentOn: bearVar('accentOn', '#FFFFFF'),
          accentFaint: bearVar('accentFaint', 'rgba(123,108,246,0.12)'),
          accentFaint2: bearVar('accentFaint2', 'rgba(123,108,246,0.18)'),
          accentFaint3: bearVar('accentFaint3', 'rgba(123,108,246,0.24)'),
          accentStrong: bearVar('accentStrong', 'rgba(123,108,246,0.88)'),
          accentBorder: bearVar('accentBorder', 'rgba(123,108,246,0.62)'),

          good: bearVar('good', '#4ade80'),
          warn: bearVar('warn', '#FBBF24'),
          bad: bearVar('bad', '#FB7185'),
          nutP: bearVar('nutP', '#A78BFA'),
          nutF: bearVar('nutF', '#FB923C'),
          nutC: bearVar('nutC', '#38BDF8'),
          nutFib: bearVar('nutFib', '#34D399'),
          nutSug: bearVar('nutSug', '#F472B6'),
          mSteps: bearVar('mSteps', '#A78BFA'),
          mKcal: bearVar('mKcal', '#A78BFA'),
          mWater: bearVar('mWater', '#C4B5FD'),
          mBurned: bearVar('mBurned', '#A78BFA'),
          mSleep: bearVar('mSleep', '#C4B5FD'),
          mWeight: bearVar('mWeight', '#A78BFA'),

          overlay: bearVar('overlay', 'rgba(255,255,255,0.05)'),
          overlay2: bearVar('overlay2', 'rgba(255,255,255,0.10)'),
        },
      },
      fontFamily: {

        sans: ['Inter_400Regular'],
        medium: ['Inter_400Regular'],
        semibold: ['Inter_600SemiBold'],
        bold: ['Inter_600SemiBold'],
        extrabold: ['Inter_800ExtraBold'],
      },
    },
  },
  plugins: [

    plugin(({ addUtilities }) => {
      addUtilities({
        '.font-sans': { fontFamily: 'Inter_400Regular', fontWeight: '400' },
        '.font-medium': { fontFamily: 'Inter_400Regular', fontWeight: '400' },
        '.font-semibold': { fontFamily: 'Inter_600SemiBold', fontWeight: '600' },
        '.font-bold': { fontFamily: 'Inter_600SemiBold', fontWeight: '600' },
        '.font-extrabold': { fontFamily: 'Inter_800ExtraBold', fontWeight: '800' },
      })
    }),
  ],
}
