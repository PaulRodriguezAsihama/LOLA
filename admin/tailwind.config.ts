import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,css,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,css,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,css,mdx}', 
  ],
  // corePlugins: {
  //   preflight: false
  // },
  important: '#__next',
  plugins: [require('tailwindcss-logical'), require('./src/@core/tailwind/plugin')],
  theme: {
    extend: {
      colors: {
        'potosi-minter': {
          blue: '#0B2341',
          green: '#6BA539',
          organic: '#355E3B',
          graphite: '#2B2F36',
          mineral: '#F5F7F4',
          mist: '#D8DEE3'
        }
      },
      fontFamily: {
        heading: ['Space Grotesk', 'sans-serif'],
        body: ['IBM Plex Sans', 'Inter', 'sans-serif']
      }
    }
  }
}

export default config
