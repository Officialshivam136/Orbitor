/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        wa: {
          teal: '#075E54',
          lightTeal: '#128C7E',
          green: '#25D366',
          darkGreen: '#054740',
          chatBg: '#EFEAE2',
          bubbleIn: '#FFFFFF',
          bubbleOut: '#D9FDD3',
          header: '#F0F2F5',
        }
      }
    },
  },
  plugins: [],
}
