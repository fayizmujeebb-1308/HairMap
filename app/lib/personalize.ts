import { ARTICLES, type Article } from './articles'

export type ArticleTag = {
  label: string
  style: 'green' | 'blue' | 'amber' | 'gray'
}

export type ScoredArticle = Article & {
  score: number
  tag: ArticleTag | null
  recommended: boolean
}

export function personalizeArticles(): ScoredArticle[] {
  return ARTICLES.map(article => ({ ...article, score: 0, tag: null, recommended: false }))
}

export type Callout = {
  heading: string
  body: string
  style: 'green' | 'blue' | 'amber'
}

const CALLOUTS: Record<string, Callout> = {
  'what-is-dht': {
    heading: 'Keep useful notes together',
    body: 'HairMap can organize dates, photos, and routine entries. It cannot determine the cause of hair changes.',
    style: 'blue',
  },
  'minoxidil-explained': {
    heading: 'Make photos easier to compare',
    body: 'Try to use a similar angle, lighting, and camera distance each time you save a photo.',
    style: 'green',
  },
  'finasteride-explained': {
    heading: 'Record the routine you already follow',
    body: 'Use your own product or treatment details. HairMap does not recommend routines or set doses.',
    style: 'green',
  },
  'norwood-scale': {
    heading: 'A personal reference, not an assessment',
    body: 'A self-selected visual reference cannot diagnose a condition. A healthcare professional can assess health concerns.',
    style: 'blue',
  },
  'shedding-phase': {
    heading: 'Write down what you noticed',
    body: 'A dated note helps you remember changes, but a timeline in the app cannot establish their cause.',
    style: 'amber',
  },
  'ketoconazole-shampoo': {
    heading: 'Keep product details organized',
    body: 'Record the timing you already follow. Check product labeling or ask a healthcare professional about use.',
    style: 'green',
  },
  'how-long-does-treatment-take': {
    heading: 'Review your own record',
    body: 'The app can show when you logged entries; it cannot determine whether a treatment is working.',
    style: 'blue',
  },
  'dutasteride-vs-finasteride': {
    heading: 'Prepare questions for a professional',
    body: 'HairMap cannot compare medicines or advise which is right for you. Use your notes to support a conversation with a qualified healthcare professional.',
    style: 'blue',
  },
  'topical-finasteride': {
    heading: 'Keep the source of instructions clear',
    body: 'You can note whether details came from product labeling or your healthcare professional. HairMap does not verify doses or schedules.',
    style: 'green',
  },
  'nutrition-and-hair': {
    heading: 'Keep personal observations factual',
    body: 'A note can help you remember what changed, but the app cannot identify a health cause.',
    style: 'blue',
  },
  'hair-transplant-basics': {
    heading: 'Organize notes for a consultation',
    body: 'Save the questions and dates you want to discuss. A qualified clinician can explain options and expected outcomes for your situation.',
    style: 'blue',
  },
}

export function getCallout(slug: string): Callout | null {
  return CALLOUTS[slug] ?? null
}
