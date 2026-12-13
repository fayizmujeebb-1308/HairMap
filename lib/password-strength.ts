export const MIN_PASSWORD_LENGTH = 8

export function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  if (password.length < MIN_PASSWORD_LENGTH) return { score: 0, label: 'Too short', color: 'bg-red-400' }
  let score = 1
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  if (score <= 1) return { score, label: 'Weak', color: 'bg-red-400' }
  if (score === 2) return { score, label: 'Fair', color: 'bg-yellow-400' }
  if (score === 3) return { score, label: 'Good', color: 'bg-blue-400' }
  return { score, label: 'Strong', color: 'bg-green-500' }
}
