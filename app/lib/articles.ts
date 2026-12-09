export type Article = {
  slug: string
  title: string
  subtitle: string
  readTime: string
  category: string
  content: Section[]
}

type Section = {
  heading?: string
  body: string
}

// Practical guides focused on recording and organizing personal routines.
// Medical treatment information should be reviewed by a qualified clinician before publication.
export const ARTICLES: Article[] = [
  {
    slug: 'what-is-dht',
    title: 'Keeping useful hair progress notes',
    subtitle: 'A clear record helps you remember what changed and when.',
    readTime: '3 min',
    category: 'Progress',
    content: [
      { body: 'HairMap helps you keep photos, routine entries, and personal notes together. Your record can help you describe what you have noticed, but it cannot determine the cause of a change.' },
      { heading: 'Add context', body: 'When something changes in your routine, note the date and what changed. You can also note hair length, styling, lighting, or other context that may affect how a photo looks.' },
      { heading: 'Review the record calmly', body: 'Look at entries across time rather than judging a single day or photo. A log records what you entered; it does not measure a medical result.' },
      { heading: 'Questions about a change', body: 'If you have a health concern or want to understand a change, share your notes with a qualified healthcare professional.' },
    ],
  },
  {
    slug: 'minoxidil-explained',
    title: 'Build a consistent photo routine',
    subtitle: 'Make progress photos easier to compare over time.',
    readTime: '3 min',
    category: 'Progress',
    content: [
      { body: 'A repeatable setup makes your personal photo archive easier to review. Choose a place where you can return regularly and save photos with their date and angle.' },
      { heading: 'Keep the setup similar', body: 'Use similar lighting, distance, camera position, and hair styling where practical. If a photo is different, add a note so you remember why.' },
      { heading: 'Use the same angles', body: 'HairMap supports six photo angles. Use the same labels each time and skip an angle if you cannot capture it clearly.' },
      { heading: 'Treat comparisons as records', body: 'Photos can look different for many reasons. HairMap can help organize them, but it cannot interpret a medical change.' },
    ],
  },
  {
    slug: 'finasteride-explained',
    title: 'Keep a clear routine record',
    subtitle: 'Log the products or treatments you already follow.',
    readTime: '3 min',
    category: 'Treatments',
    content: [
      { body: 'Use the routine log to record items that are already part of your personal care plan. HairMap is a tracker and does not choose products or create treatment plans.' },
      { heading: 'Make entries recognizable', body: 'Use the name you know, and add the timing or notes that help you remember your own routine. Keep personal details out of notes you do not need.' },
      { heading: 'Record changes', body: 'If your routine changes, update the entry and note when it changed. This keeps your personal history easier to understand.' },
      { heading: 'Follow professional instructions', body: 'For medicines or treatment decisions, follow the product information and the instructions of your healthcare professional.' },
    ],
  },
  {
    slug: 'norwood-scale',
    title: 'Use visual references thoughtfully',
    subtitle: 'Keep your own observations separate from a clinical assessment.',
    readTime: '3 min',
    category: 'Science',
    content: [
      { body: 'Some people use hairline diagrams or other visual references to describe what they notice. A self-selected reference is only a personal note; it is not a diagnosis or a clinical assessment.' },
      { heading: 'Describe what you see', body: 'You can add a neutral note about a photo, such as the angle, lighting, or the area you wanted to document. Avoid treating one image as a definitive measurement.' },
      { heading: 'Keep comparisons consistent', body: 'Similar photos and dates make an archive easier to review. Differences in styling, length, and lighting can change how a photo appears.' },
      { heading: 'For an assessment', body: 'A qualified healthcare professional can assess health concerns and explain what a visual reference can or cannot tell you.' },
    ],
  },
  {
    slug: 'shedding-phase',
    title: 'Record a change you notice',
    subtitle: 'Capture the details without guessing at the cause.',
    readTime: '3 min',
    category: 'Progress',
    content: [
      { body: 'When you notice a change, a dated note can help you remember what you saw and what was happening around that time.' },
      { heading: 'Write down the basics', body: 'Note when you first noticed it, whether it continued, and any routine changes you want to remember. Keep the wording factual and personal.' },
      { heading: 'Do not infer a cause from the log', body: 'A timeline can show what you recorded, but it cannot establish why a change happened or whether a product caused it.' },
      { heading: 'When you want help', body: 'If a change concerns you, or you have questions about a product or treatment, contact a qualified healthcare professional.' },
    ],
  },
  {
    slug: 'ketoconazole-shampoo',
    title: 'Organize hair-care products',
    subtitle: 'Keep the names and routine details you choose in one place.',
    readTime: '3 min',
    category: 'Treatments',
    content: [
      { body: 'A routine list can include products, appointments, and other personal care entries that you want to remember. Add only the details that are useful to you.' },
      { heading: 'Use your own schedule', body: 'Enter the timing that matches the label or the plan you already follow. HairMap does not recommend how often to use a product.' },
      { heading: 'Keep notes private and relevant', body: 'Avoid entering unnecessary sensitive details. You can update or remove a routine entry when your personal record changes.' },
      { heading: 'Product questions', body: 'For use, safety, or suitability questions, check the product information and consult a qualified healthcare professional.' },
    ],
  },
  {
    slug: 'how-long-does-treatment-take',
    title: 'Review your record over time',
    subtitle: 'Use dates, photos, and logs to see what you have recorded.',
    readTime: '3 min',
    category: 'Progress',
    content: [
      { body: 'HairMap brings your saved photos and routine logs together so you can review your own history. The app records entries; it does not determine whether a treatment is effective.' },
      { heading: 'Choose a review rhythm', body: 'Pick a regular time to look back through your notes and photos. A steady habit makes it easier to find entries without checking constantly.' },
      { heading: 'Compare like with like', body: 'When reviewing photos, look at the date, angle, lighting, and styling. Mark differences that may affect a comparison.' },
      { heading: 'Keep expectations personal', body: 'Individual health outcomes vary. For questions about results or next steps, discuss your record with a qualified healthcare professional.' },
    ],
  },
  {
    slug: 'dutasteride-vs-finasteride',
    title: 'Prepare notes for an appointment',
    subtitle: 'Bring dates and questions that help explain your history.',
    readTime: '3 min',
    category: 'Science',
    content: [
      { body: 'Your saved notes can help you remember what you wanted to discuss at an appointment. They are a personal record, not a medical evaluation.' },
      { heading: 'Useful details to collect', body: 'You may want to note when you first observed a change, products or treatments you have logged, questions you have, and photos you would like to discuss.' },
      { heading: 'Ask about your own situation', body: 'A healthcare professional can consider your individual history and explain options, risks, and follow-up. HairMap cannot compare medicines or advise which is right for you.' },
      { heading: 'Keep your record current', body: 'After an appointment, update your routine only according to the instructions you receive and want to record.' },
    ],
  },
  {
    slug: 'topical-finasteride',
    title: 'Keep track of product instructions',
    subtitle: 'Save the details you need to follow your own routine.',
    readTime: '3 min',
    category: 'Treatments',
    content: [
      { body: 'Product names and instructions can be easy to mix up. Use your personal log to keep the details you choose to track together.' },
      { heading: 'Record the source', body: 'If useful, note whether an instruction came from product packaging, a prescription label, or a healthcare professional.' },
      { heading: 'Do not substitute the app for instructions', body: 'HairMap does not set or verify doses, schedules, or product suitability. Follow the label and your healthcare professional’s directions.' },
      { heading: 'Review changes', body: 'When instructions change, update your own record so older notes are not mistaken for current directions.' },
    ],
  },
  {
    slug: 'nutrition-and-hair',
    title: 'Record routine changes and context',
    subtitle: 'Keep observations factual and useful to you.',
    readTime: '3 min',
    category: 'Progress',
    content: [
      { body: 'If you want to remember a change in your personal care routine, add a short dated note. You decide what context is useful to keep.' },
      { heading: 'Keep observations neutral', body: 'Write what you noticed without assuming that one event caused another. A personal log cannot identify a medical cause.' },
      { heading: 'Avoid unnecessary sensitive information', body: 'Only save details that you want in your account. You can edit or delete your records using the app’s account controls.' },
      { heading: 'Questions about health', body: 'For questions about nutrition, symptoms, or health changes, consult a qualified healthcare professional.' },
    ],
  },
  {
    slug: 'hair-transplant-basics',
    title: 'Organize records for a consultation',
    subtitle: 'Keep a timeline of photos, appointments, and questions.',
    readTime: '3 min',
    category: 'Progress',
    content: [
      { body: 'If you plan to speak with a hair-care or healthcare professional, a dated photo and routine history may help you explain what you have recorded.' },
      { heading: 'Collect what matters to you', body: 'Save a few representative photos, note approximate dates, and write down the questions you want answered.' },
      { heading: 'Let a professional assess options', body: 'A consultation is the place to discuss whether a procedure or other care is suitable for your situation. HairMap does not assess candidacy or predict outcomes.' },
      { heading: 'Keep expectations grounded', body: 'Use the app to organize your own record. Ask the clinician to explain expected results, risks, recovery, and follow-up for your individual case.' },
    ],
  },
]

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find(a => a.slug === slug)
}

export const CATEGORIES = ARTICLES.map(a => a.category).filter((c, i, arr) => arr.indexOf(c) === i)
