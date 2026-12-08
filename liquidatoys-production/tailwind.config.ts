import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: { red: '#D92332', orange: '#FF791F', yellow: '#FFC928', graphite: '#252A35', ice: '#F5F6FA' }
      },
      fontFamily: { sans: ['system-ui', 'Arial', 'sans-serif'] }
    }
  },
  plugins: []
};
export default config;
