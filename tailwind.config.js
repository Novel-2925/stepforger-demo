export default {
  content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
  theme: {
    extend: {
      colors: {
        ink: '#1b1d1f',
        sky: '#86cdfb',
        grass: '#5fb544',
        grassDark: '#3f8a2e',
        panelAlt: '#eef1f3',
        muted: '#4f565e',
        rblue: '#335fff',
        rgreen: '#02a35f',
        ryellow: '#ffb800',
        rred: '#e5373a',
      },
      fontFamily: {
        display: ['"Fredoka"', 'system-ui', 'sans-serif'],
        body: ['"Nunito"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        block: '0 5px 0 0 #1b1d1f',
        'block-sm': '0 2px 0 0 #1b1d1f',
        'block-lg': '0 8px 0 0 #1b1d1f',
      },
    },
  },
};
