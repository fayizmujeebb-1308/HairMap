export const INTRO_QUESTIONS = [
  {id:'goal', title:'What brings you to HairMap?', options:['Build a consistent routine','Keep a visual progress journal','Organize my hair-care records']},
  {id:'focus', title:'What would you like to track first?', options:['Progress photos','My daily routine','Reminders and notes']},
  {id:'experience', title:'How do you track things today?', options:['I already use a tracker','I use notes or my camera roll','I’m starting fresh']},
  {id:'photo_cadence', title:'How often would you like a photo check-in?', options:['Every week','Every two weeks','Every month','I’ll decide later']},
  {id:'reminder_preference', title:'When would a reminder fit your day?', options:['Morning','Evening','Morning and evening','No reminders for now']},
  {id:'time_budget', title:'How much time suits your daily check-in?', options:['About a minute','A few minutes','I’ll take it day by day']},
  {id:'priority', title:'What matters most in your tracker?', options:['A simple routine','Seeing records over time','Keeping everything organized','Privacy and control']},
] as const
export function validIntroAnswers(value:unknown): value is Record<string,string> {
  if(!value || typeof value!=='object' || Array.isArray(value))return false
  return Object.entries(value).every(([key,answer])=>{
    const q=INTRO_QUESTIONS.find(q=>q.id===key)
    return q && typeof answer==='string' && (answer==='skip' || (q.options as readonly string[]).includes(answer))
  })
}

export function trackingPreferences(value:unknown){
  const answers=validIntroAnswers(value)?value:{}
  const cadence=['Every week','Every two weeks','Every month'].includes(answers.photo_cadence)?answers.photo_cadence:null
  const focus=answers.focus==='Progress photos'?'photos':answers.focus==='My daily routine'?'routine':answers.focus==='Reminders and notes'?'reminders':'photos'
  const time=answers.time_budget==='About a minute'?'A quick daily check-in':answers.time_budget==='A few minutes'?'A few minutes to log and review':'Check in at your own pace'
  const reminders=['Morning','Evening','Morning and evening'].includes(answers.reminder_preference)?answers.reminder_preference:'No reminder time selected'
  return {cadence,focus,time,reminders}
}
