

const bearVar = (name, fallback) => `var(--nb-${name}, ${fallback})`
const plugin = require('tailwindcss/plugin')

module.exports = {
  content: ['./app/**/*.{js,jsx}', './src/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bear: {
          bg: bearVar('bg', '#0A1020'),
          card: bearVar('card', '#121B33'),
          card2: bearVar('card2', '#111C38'),
          deep: bearVar('deep', '#0C1327'),
          pop: bearVar('pop', '#131E3A'),
          line: bearVar('line', 'rgba(255,255,255,0.08)'),

          bodyCard: bearVar('bodyCard', 'rgba(29,18,64,0.82)'),
          bodyLine: bearVar('bodyLine', 'rgba(168,85,247,0.30)'),
          text: bearVar('text', '#EEF2FB'),

          sub: bearVar('sub', '#A5AECB'),
          sub2: bearVar('sub2', '#98A2C2'),
          dim: bearVar('dim', '#8B96B8'),
          soft: bearVar('soft', '#AEB9D9'),
          bright: bearVar('bright', '#C7D2F0'),
          link: bearVar('link', '#6C8CFF'),

          accent: bearVar('accent', '#7B6CF6'),

          accentBright: bearVar('accentBright', '#7B6CF6'),
          accentSoft: bearVar('accentSoft', '#C4B5FD'),
          accentOn: bearVar('accentOn', '#FFFFFF'),
          accentFaint: bearVar('accentFaint', 'rgba(123,108,246,0.10)'),
          accentFaint2: bearVar('accentFaint2', 'rgba(123,108,246,0.16)'),
          accentFaint3: bearVar('accentFaint3', 'rgba(123,108,246,0.20)'),
          accentStrong: bearVar('accentStrong', 'rgba(123,108,246,0.80)'),
          accentBorder: bearVar('accentBorder', 'rgba(123,108,246,0.42)'),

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
