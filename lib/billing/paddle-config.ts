// Accept the names already configured in Vercel as well as the documented aliases.
export function configuredProPriceIds() {
  return {
    weekly: process.env.NEXT_PUBLIC_PADDLE_PRICE_ID_WEEKLY || '',
    monthly: process.env.NEXT_PUBLIC_PADDLE_PRICE_ID_MONTHLY || process.env.NEXT_PUBLIC_PADDLE_PRO_MONTHLY_PRICE_ID || '',
    yearly: process.env.NEXT_PUBLIC_PADDLE_PRICE_ID_YEARLY || process.env.NEXT_PUBLIC_PADDLE_PRO_ANNUAL_PRICE_ID || '',
  }
}
