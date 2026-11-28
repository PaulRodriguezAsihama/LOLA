// Next Imports
import { IBM_Plex_Sans, Space_Grotesk } from 'next/font/google'

// MUI Imports
import type { Theme } from '@mui/material/styles'

// Type Imports
import type { Settings } from '@core/contexts/settingsContext'
import type { SystemMode, Skin } from '@core/types'

// Theme Options Imports
import overrides from './overrides'
import colorSchemes from './colorSchemes'
import spacing from './spacing'
import shadows from './shadows'
import customShadows from './customShadows'
import typography from './typography'

const ibm_plex_sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] })
const space_grotesk = Space_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600', '700'] })

const theme = (settings: Settings, mode: SystemMode, direction: Theme['direction']): Theme => {
  return {
    direction,
    components: overrides(settings.skin as Skin),
    colorSchemes: colorSchemes(settings.skin as Skin),
    ...spacing,
    shape: {
      borderRadius: 6,
      customBorderRadius: {
        xs: 2,
        sm: 4,
        md: 6,
        lg: 8,
        xl: 10
      }
    },
    shadows: shadows(mode),
    typography: typography(ibm_plex_sans.style.fontFamily, space_grotesk.style.fontFamily),
    customShadows: customShadows(mode),
    mainColorChannels: {
      light: '43 47 54',
      dark: '245 247 244',
      lightShadow: '11 35 65',
      darkShadow: '11 35 65'
    }
  } as Theme
}

export default theme
