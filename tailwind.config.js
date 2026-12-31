/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF6F0',
        linen: '#F5EFE6',
        terracotta: {
          DEFAULT: '#C85A32',
          hover: '#B04B27',
          soft: '#F9ECE7',
        },
        sage: {
          DEFAULT: '#5C7363',
          soft: '#EAF0EC',
        },
        ink: {
          DEFAULT: '#1F1C19',
          secondary: '#6B635B',
        },
        whatsapp: '#1F9D55',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 10px 30px rgba(31, 28, 25, 0.08)',
        'glass-lg': '0 18px 42px rgba(31, 28, 25, 0.12)',
      },
      borderRadius: {
        card: '22px',
      },
    },
  },
  plugins: [],
};
