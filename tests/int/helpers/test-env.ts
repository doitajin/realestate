import 'dotenv/config'

/**
 * Test-env guard for integration specs. MUST be imported before anything that
 * loads src/payload.config: the dev .env may carry SMTP/WhatsApp credentials,
 * and a dead SMTP server would stall every create-hook notification for
 * seconds per recipient. With these absent, the email adapter falls back to
 * the console adapter and the channel adapters become no-ops.
 */
delete process.env.SMTP_HOST
delete process.env.WHATSAPP_API_KEY
delete process.env.WHATSAPP_PHONE_NUMBER_ID
delete process.env.TWILIO_ACCOUNT_SID
delete process.env.SMS_API_KEY
