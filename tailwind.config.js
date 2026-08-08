/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,tsx}'],

  // Class-based dark mode: `dark:` variants only apply when a `dark` class is
  // set on the root — nothing does that, so the app always renders light
  // regardless of the device's system color scheme (media default would flip
  // the whole UI dark on dark-mode devices).
  darkMode: 'class',

  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // SkyPlan brand palette — the project's primary blue shades.
        // #E3F2FD – very light blue (backgrounds, subtle surfaces)
        // #90CAF9 – light blue (borders, secondary elements, accents)
        // #2196F3 – primary blue (primary buttons, links, active states)
        // #0D47A1 – dark blue (headings, emphasis, high-contrast text)
        brand: {
          50: '#E3F2FD',
          200: '#90CAF9',
          500: '#2196F3',
          900: '#0D47A1',
        },
      },
    },
  },
  plugins: [],
};
