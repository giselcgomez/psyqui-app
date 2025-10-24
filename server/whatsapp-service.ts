import twilio from 'twilio';

// Initialize Twilio client (gracefully handle missing credentials)
let twilioClient: ReturnType<typeof twilio> | null = null;

try {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  
  if (accountSid && authToken) {
    twilioClient = twilio(accountSid, authToken);
    console.log('✅ Twilio WhatsApp service initialized');
  } else {
    console.log('⚠️  Twilio credentials not found - WhatsApp notifications disabled');
  }
} catch (error) {
  console.error('❌ Failed to initialize Twilio:', error);
}

// Get WhatsApp number from env and ensure proper format (no duplicate prefix)
const rawWhatsAppNumber = process.env.TWILIO_WHATSAPP_NUMBER || '+14155238886';
console.log(`🔍 Raw TWILIO_WHATSAPP_NUMBER from env: "${rawWhatsAppNumber}"`);

// Extract ONLY the phone number using regex (handles any format)
// Matches: +14155238886, whatsapp:+14155238886, or even duplicated versions
const phoneMatch = rawWhatsAppNumber.match(/(\+\d{11,15})/);
const cleanNumber = phoneMatch ? phoneMatch[1] : '+14155238886';
console.log(`🔍 Extracted clean number: "${cleanNumber}"`);

const TWILIO_WHATSAPP_NUMBER = `whatsapp:${cleanNumber}`;
console.log(`🔍 Final TWILIO_WHATSAPP_NUMBER: "${TWILIO_WHATSAPP_NUMBER}"`);

interface WhatsAppMessage {
  to: string; // Phone number with country code, e.g., "+521234567890"
  message: string;
}

export async function sendWhatsAppMessage({ to, message }: WhatsAppMessage) {
  if (!twilioClient) {
    console.warn('Twilio not configured - skipping WhatsApp message');
    return { success: false, error: 'Twilio not configured' };
  }

  try {
    // Ensure phone number has whatsapp: prefix (remove duplicate if exists)
    const cleanTo = to.replace(/^whatsapp:/g, ''); // Remove any existing prefix
    const whatsappNumber = `whatsapp:${cleanTo}`;
    
    console.log(`📱 Sending WhatsApp from ${TWILIO_WHATSAPP_NUMBER} to ${whatsappNumber}`);
    
    const result = await twilioClient.messages.create({
      from: TWILIO_WHATSAPP_NUMBER,
      to: whatsappNumber,
      body: message,
    });

    console.log('WhatsApp message sent successfully:', result.sid);
    return { success: true, messageId: result.sid };
  } catch (error: any) {
    console.error('Error sending WhatsApp message:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// NOTIFICATION TEMPLATES - WhatsApp
// ============================================

interface ClientAppointmentReminderParams {
  to: string;
  clientName: string;
  therapistName: string;
  appointmentDate: string;
  appointmentTime: string;
  locationType: "online" | "presencial";
  isPaid: boolean;
  sessionPrice: number;
}

export async function sendClientAppointmentReminderWhatsApp({
  to,
  clientName,
  therapistName,
  appointmentDate,
  appointmentTime,
  locationType,
  isPaid,
  sessionPrice,
}: ClientAppointmentReminderParams) {
  const locationText = locationType === "online" ? "en línea (videollamada)" : "presencial";
  const paymentWarning = !isPaid ? `\n\n⚠️ *Recordatorio:* El pago de $${sessionPrice} MXN aún está pendiente.` : '';

  const message = `🔔 *Recordatorio de Cita*

Hola *${clientName}*,

Tu cita con *${therapistName}* comienza en *30 minutos*.

📅 *Fecha:* ${appointmentDate}
🕐 *Hora:* ${appointmentTime}
📍 *Modalidad:* ${locationText}${paymentWarning}

Nos vemos pronto.

_Enviado por Psyqui_`;

  return await sendWhatsAppMessage({ to, message });
}

interface ClientPaymentReminderParams {
  to: string;
  clientName: string;
  therapistName: string;
  appointmentDate: string;
  sessionPrice: number;
  isFirstReminder: boolean;
}

export async function sendClientPaymentReminderWhatsApp({
  to,
  clientName,
  therapistName,
  appointmentDate,
  sessionPrice,
  isFirstReminder,
}: ClientPaymentReminderParams) {
  const message = `💳 *Recordatorio de Pago*

Hola *${clientName}*,

Este es un recordatorio amigable sobre el pago pendiente de tu sesión con *${therapistName}*.

📅 *Fecha de sesión:* ${appointmentDate}
💰 *Monto:* $${sessionPrice} MXN

Por favor, contacta a tu terapeuta para realizar el pago de la sesión.

Gracias por tu atención.

_Enviado por Psyqui_`;

  return await sendWhatsAppMessage({ to, message });
}

interface TherapistAppointmentReminderParams {
  to: string;
  therapistName: string;
  clientName: string;
  appointmentTime: string;
  locationType: "online" | "presencial";
}

export async function sendTherapistAppointmentReminderWhatsApp({
  to,
  therapistName,
  clientName,
  appointmentTime,
  locationType,
}: TherapistAppointmentReminderParams) {
  const locationText = locationType === "online" ? "en línea" : "presencial";

  const message = `🔔 *Próxima Cita*

Hola *${therapistName}*, tu cita con *${clientName}* comienza en *15 minutos*.

🕐 *Hora:* ${appointmentTime}
📍 *Modalidad:* ${locationText}

_Enviado por Psyqui_`;

  return await sendWhatsAppMessage({ to, message });
}

interface DailyAppointment {
  time: string;
  clientName: string;
  locationType: "online" | "presencial";
}

interface TherapistDailySummaryParams {
  to: string;
  therapistName: string;
  date: string;
  appointments: DailyAppointment[];
}

export async function sendTherapistDailySummaryWhatsApp({
  to,
  therapistName,
  date,
  appointments,
}: TherapistDailySummaryParams) {
  const appointmentsList = appointments.map((apt, index) => {
    const locationType = apt.locationType === "online" ? "En línea" : "Presencial";
    return `${index + 1}. ${apt.time} - *${apt.clientName}* (${locationType})`;
  }).join('\n');

  const message = `☀️ *Buenos Días*

Buenos días *${therapistName}*,

Tienes *${appointments.length} ${appointments.length === 1 ? 'cita programada' : 'citas programadas'}* para hoy, ${date}:

${appointmentsList}

¡Que tengas un excelente día!

_Enviado por Psyqui_`;

  return await sendWhatsAppMessage({ to, message });
}
