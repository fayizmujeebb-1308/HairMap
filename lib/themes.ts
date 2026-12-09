export const THEMES = [
  { id: 'botanical', name: 'Light', description: 'Fresh white, soft green and forest accents', preview: '#F3F7F3', accent: '#216F50', text: '#23382D' },
  { id: 'editorial', name: 'Warm', description: 'Warm ivory and calm leafy green', preview: '#F7F6EF', accent: '#39734E', text: '#343B2E' },
  { id: 'midnight', name: 'Dark', description: 'Soft charcoal with fresh green accents', preview: '#161B1E', accent: '#8ED4AD', text: '#EDF4EE' },
] as const

export type ThemeId = typeof THEMES[number]['id']

export const LEGACY_THEMES: Record<string, ThemeId> = {
  clinical: 'botanical', mint: 'botanical', 'calm-blue': 'botanical',
  blossom: 'editorial', lavender: 'editorial', sand: 'editorial',
  dark: 'midnight', 'high-contrast': 'botanical', light: 'botanical',
}

export function normalizeTheme(value: unknown): ThemeId {
  if (value === 'botanical' || value === 'editorial' || value === 'midnight') return value
  if (value === 'system') return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'botanical'
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_THEMES, value)
    ? LEGACY_THEMES[value] : 'botanical'
}

export const themeScript = `try {
  var t = localStorage.getItem('hairmap-theme');
  var aliases = ${JSON.stringify(LEGACY_THEMES)};
  var theme = ['botanical','editorial','midnight'].includes(t) ? t : t === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'botanical') : Object.prototype.hasOwnProperty.call(aliases, t) ? aliases[t] : 'botanical';
  document.documentElement.setAttribute('data-theme', theme);
  try { if (t) localStorage.setItem('hairmap-theme', theme); } catch(e) {}
} catch(e) { document.documentElement.setAttribute('data-theme', 'botanical'); }`
