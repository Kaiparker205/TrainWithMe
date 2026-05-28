import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const client = accountSid && authToken ? twilio(accountSid, authToken) : null;

function normalizePhoneNumber(phone: string): string {
  // Remove any non-digit characters
  const digits = phone.replace(/\D/g, "");
  // For Morocco (assuming based on your numbers), convert 06... to +2126...
  if (digits.startsWith("0") && digits.length === 10) {
    return `+212${digits.slice(1)}`;
  }
  // If it already looks like it has a country code but no prefix, add +
  if (!phone.startsWith("+") && digits.length > 10) {
    return `+${digits}`;
  }
  return phone.startsWith("+") ? phone : `+${digits}`;
}

export async function sendSMS(to: string, body: string) {
  if (!client) {
    console.error("Twilio client not initialized. Check your environment variables.");
    return { success: false, error: "SMS service not configured" };
  }

  const formattedTo = normalizePhoneNumber(to);

  try {
    const message = await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: formattedTo,
    });
    console.log(`SMS sent: ${message.sid}`);
    return { success: true, sid: message.sid };
  } catch (error: any) {
    console.error("Error sending SMS:", error);
    return { success: false, error: error.message };
  }
}
