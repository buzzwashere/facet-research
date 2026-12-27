import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'

export default createVuetify({
  theme: {
    defaultTheme: 'light',
    themes: {
      light: { colors: { primary: '#0B57A4', secondary: '#4A6572', background: '#F5F7F9' } },
      dark: {
        colors: {
          primary: '#8AB8F0',
          secondary: '#A9BFCA',
          error: '#F2A09A',
          background: '#121417',
          surface: '#1D2025',
        },
      },
    },
  },
  defaults: {
    VCheckbox: { density: 'compact', hideDetails: true, color: 'primary' },
    VRadioGroup: { density: 'compact', hideDetails: true, color: 'primary' },
    VSelect: { density: 'compact', variant: 'outlined', hideDetails: true },
    VTextField: { density: 'compact', variant: 'outlined', hideDetails: true },
  },
})
