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

    console.log('✅ WhatsApp message sent successfully:', result.sid);
    return { success: true, messageId: result.sid };
  } catch (error: any) {
    console.error('❌ Error sending WhatsApp message:', error);
    return { success: false, error: error.message, errorCode: error.code };
  }
}

// ============================================
// SMS FALLBACK (Regular SMS without WhatsApp)
// ============================================

interface SMSMessage {
  to: string; // Phone number with country code, e.g., "+521234567890"
  message: string;
}

export async function sendSMSMessage({ to, message }: SMSMessage) {
  if (!twilioClient) {
    console.warn('Twilio not configured - skipping SMS message');
    return { success: false, error: 'Twilio not configured' };
  }

  try {
    // Clean phone number (remove any whatsapp: prefix if present)
    const cleanTo = to.replace(/^whatsapp:/g, '');
    
    // Use regular phone number (no whatsapp: prefix for SMS)
    console.log(`📱 Sending SMS to ${cleanTo} (fallback from WhatsApp)`);
    
    const result = await twilioClient.messages.create({
      from: cleanNumber, // Use the phone number without whatsapp: prefix
      to: cleanTo,
      body: message,
    });

    console.log('✅ SMS message sent successfully:', result.sid);
    return { success: true, messageId: result.sid };
  } catch (error: any) {
    console.error('❌ Error sending SMS message:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// SMART MESSAGING WITH AUTO-FALLBACK
// Tries WhatsApp first, falls back to SMS if WhatsApp fails
// ============================================

async function sendMessageWithFallback({ to, message }: { to: string; message: string }) {
  // Try WhatsApp first
  console.log(`📤 Attempting WhatsApp message first...`);
  const whatsappResult = await sendWhatsAppMessage({ to, message });
  
  if (whatsappResult.success) {
    return { success: true, channel: 'whatsapp', messageId: whatsappResult.messageId };
  }
  
  // Check if error is the 24-hour window error (63016)
  const isWindowError = whatsappResult.errorCode === 63016 || 
                        whatsappResult.error?.includes('outside the allowed window') ||
                        whatsappResult.error?.includes('63016');
  
  if (isWindowError) {
    console.log(`⚠️  WhatsApp failed (24-hour window error) - falling back to SMS...`);
    const smsResult = await sendSMSMessage({ to, message });
    
    if (smsResult.success) {
      return { success: true, channel: 'sms', messageId: smsResult.messageId };
    }
    
    return { success: false, channel: 'sms', error: smsResult.error };
  }
  
  // Other WhatsApp errors - don't fallback
  console.log(`❌ WhatsApp failed with non-window error - not falling back to SMS`);
  return { success: false, channel: 'whatsapp', error: whatsappResult.error };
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
  const paymentWarning = !isPaid ? `\n\nRecordatorio: El pago de $${sessionPrice} MXN aún está pendiente.` : '';

  const message = `Recordatorio de Cita

Hola ${clientName},

Tu cita con ${therapistName} comienza en 30 minutos.

Fecha: ${appointmentDate}
Hora: ${appointmentTime}
Modalidad: ${locationText}${paymentWarning}

Nos vemos pronto.

Enviado por Psyqui`;

  return await sendMessageWithFallback({ to, message });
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
  const message = `Recordatorio de Pago

Hola ${clientName},

Este es un recordatorio amigable sobre el pago pendiente de tu sesión con ${therapistName}.

Fecha de sesión: ${appointmentDate}
Monto: $${sessionPrice} MXN

Por favor, contacta a tu terapeuta para realizar el pago de la sesión.

Gracias por tu atención.

Enviado por Psyqui`;

  return await sendMessageWithFallback({ to, message });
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

  const message = `Próxima Cita

Hola ${therapistName}, tu cita con ${clientName} comienza en 15 minutos.

Hora: ${appointmentTime}
Modalidad: ${locationText}

Enviado por Psyqui`;

  return await sendMessageWithFallback({ to, message });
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
    return `${index + 1}. ${apt.time} - ${apt.clientName} (${locationType})`;
  }).join('\n');

  const message = `Buenos Días

Buenos días ${therapistName},

Tienes ${appointments.length} ${appointments.length === 1 ? 'cita programada' : 'citas programadas'} para hoy, ${date}:

${appointmentsList}

Que tengas un excelente día!

Enviado por Psyqui`;

  return await sendMessageWithFallback({ to, message });
}
