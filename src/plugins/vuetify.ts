import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'

/**
 * A light blue tint overall, and one accent per type of news ("type-sports").
 * Accents are used for text, so each has a contrast of at least 4.5 to 1.
 */
export default createVuetify({
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#0B57A4',
          secondary: '#4A6572',
          warning: '#855400',
          background: '#EFF4FA',
          header: '#DCE8F6',
          'type-politics': '#3F51B5',
          'type-sports': '#2A7230',
          'type-arts': '#8A3FA8',
          'type-business': '#855400',
          'type-science': '#00707F',
          'type-health': '#B8205A',
          'type-weather': '#0A6AA8',
        },
        // Vuetify's 0.6 is too faint for small text on a tint.
        variables: { 'medium-emphasis-opacity': 0.7 },
      },
      dark: {
        colors: {
          primary: '#8AB8F0',
          secondary: '#A9BFCA',
          error: '#F2A09A',
          warning: '#E3BC6C',
          background: '#10161F',
          surface: '#1A222D',
          header: '#1A2C43',
          'type-politics': '#AAB6F5',
          'type-sports': '#8CD092',
          'type-arts': '#D0A8E8',
          'type-business': '#E3BC6C',
          'type-science': '#70D0DC',
          'type-health': '#F39DBB',
          'type-weather': '#86C6F4',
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
