import { Resend } from 'resend'

export function escapeEmailText(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export function reminderSender() {
  return process.env.REMINDER_FROM_EMAIL || 'HairMap <onboarding@resend.dev>'
}

export function getResend() {
  return new Resend(process.env.RESEND_API_KEY)
}

export async function sendReminderEmail({
  to,
  firstName,
  treatmentName,
  streak,
}: {
  to: string
  firstName: string
  treatmentName: string
  streak: number
}) {
  const resend = getResend()
  const safeFirstName = escapeEmailText(firstName)
  const safeTreatmentName = escapeEmailText(treatmentName)
  const streakLine = streak >= 2
    ? `You have recorded activity on <strong>${streak} consecutive days</strong>.`
    : `Keep a record of the routine you actually follow.`

  const { error } = await resend.emails.send({
    from: reminderSender(),
    to,
    replyTo: 'hairmap.support@gmail.com',
    subject: 'Your HairMap routine reminder',
    html: `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
          <tr><td align="center">
            <table width="480" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;border:0.5px solid #e5e7eb;">

              <!-- Header -->
              <tr>
                <td style="background:#1D9E75;padding:24px 32px;">
                  <p style="margin:0;color:rgba(255,255,255,0.7);font-size:11px;letter-spacing:0.1em;text-transform:uppercase;">HairMap</p>
                  <h1 style="margin:4px 0 0;color:#fff;font-size:22px;font-weight:600;">Your routine reminder</h1>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding:32px;">
                  <p style="margin:0 0 8px;color:#374151;font-size:16px;">Hey ${safeFirstName},</p>
                  <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">
                    Your saved reminder for <strong style="color:#111827;">${safeTreatmentName}</strong>.<br/>
                    ${streakLine}
                  </p>

                  <!-- CTA -->
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="background:#1D9E75;border-radius:12px;">
                        <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'https://hair-map.vercel.app'}/log"
                          style="display:inline-block;padding:14px 28px;color:#fff;font-size:14px;font-weight:600;text-decoration:none;">
                          Open your routine →
                        </a>
                      </td>
                    </tr>
                  </table>

                  <p style="margin:24px 0 0;color:#9ca3af;font-size:12px;line-height:1.6;">
                    Log what you actually take to keep an accurate record of your routine.
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:16px 32px;border-top:0.5px solid #f3f4f6;">
                  <p style="margin:0;color:#d1d5db;font-size:11px;">
                    You&apos;re receiving this because you set a reminder in HairMap.<br/>
                    <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'https://hair-map.vercel.app'}/account" style="color:#1D9E75;">Manage reminders</a>
                  </p>
                </td>
              </tr>

            </table>
          </td></tr>
        </table>
      </body>
      </html>
    `,
  })
  if (error) throw new Error('Reminder email delivery failed')
}
