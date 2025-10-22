import cron from 'node-cron';
import { storage } from './storage';
import { 
  sendClientAppointmentReminder,
  sendClientPaymentReminder,
  sendTherapistAppointmentReminder,
  sendTherapistDailySummary
} from './notification-dispatcher';
import type { Appointment, Client } from '@shared/schema';

// Helper: Check if a date is approximately N minutes from now
function isApproximately(date: Date, minutesFromNow: number, tolerance: number = 5): boolean {
  const now = new Date();
  const targetTime = new Date(now.getTime() + minutesFromNow * 60 * 1000);
  const diff = Math.abs(date.getTime() - targetTime.getTime());
  return diff <= tolerance * 60 * 1000; // tolerance in minutes
}

// Helper: Check if a date is approximately N hours ago
function isApproximatelyHoursAgo(date: Date, hoursAgo: number, tolerance: number = 1): boolean {
  const now = new Date();
  const targetTime = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
  const diff = Math.abs(date.getTime() - targetTime.getTime());
  return diff <= tolerance * 60 * 60 * 1000; // tolerance in hours
}

// Helper: Check if last reminder was sent within the last N hours
function wasReminderSentRecently(lastSent: Date | null, hoursAgo: number): boolean {
  if (!lastSent) return false;
  const now = new Date();
  const diff = now.getTime() - new Date(lastSent).getTime();
  return diff < hoursAgo * 60 * 60 * 1000;
}

// Rule 1: Client 30min before appointment (with payment check)
async function sendClientReminders() {
  try {
    const appointments = await storage.getAppointments();
    
    for (const appointment of appointments) {
      const appointmentDate = new Date(appointment.date);
      
      // Check if appointment is approximately 30 minutes from now
      if (!isApproximately(appointmentDate, 30, 10)) continue;
      
      // Skip if reminder already sent recently (within 2 hours)
      if (wasReminderSentRecently(appointment.lastReminderSent, 2)) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
      // Get therapist info
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist) continue;
      
      // Send notification using dispatcher
      await sendClientAppointmentReminder({
        appointment,
        client,
        therapist,
      });
      
      // Update appointment tracking
      await storage.updateAppointment(appointment.id, {
        lastReminderSent: new Date(),
      });
      
      console.log(`✅ Sent 30min reminder to ${client.name} for appointment ${appointment.id}`);
    }
  } catch (error) {
    console.error('Error sending client reminders:', error);
  }
}

// Rule 2: Client 24hrs after unpaid appointment
async function sendPaymentReminder24h() {
  try {
    const appointments = await storage.getAppointments();
    
    for (const appointment of appointments) {
      // Skip if already paid
      if (appointment.paymentStatus === 'Pagado') continue;
      
      const appointmentDate = new Date(appointment.date);
      
      // Check if appointment was approximately 24 hours ago
      if (!isApproximatelyHoursAgo(appointmentDate, 24, 2)) continue;
      
      // Skip if payment reminder already sent (count >= 1)
      if ((appointment.paymentReminderCount || 0) >= 1) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
      // Get therapist info
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist) continue;
      
      // Send notification using dispatcher
      await sendClientPaymentReminder({
        appointment,
        client,
        therapist,
        isFirstReminder: true, // 24hrs reminder
      });
      
      // Update payment reminder count
      await storage.updateAppointment(appointment.id, {
        paymentReminderCount: 1,
      });
      
      console.log(`✅ Sent 24h payment reminder to ${client.name} for appointment ${appointment.id}`);
    }
  } catch (error) {
    console.error('Error sending 24h payment reminders:', error);
  }
}

// Rule 3: Client 1 week after unpaid appointment
async function sendPaymentReminder1Week() {
  try {
    const appointments = await storage.getAppointments();
    
    for (const appointment of appointments) {
      // Skip if already paid
      if (appointment.paymentStatus === 'Pagado') continue;
      
      const appointmentDate = new Date(appointment.date);
      
      // Check if appointment was approximately 1 week (168 hours) ago
      if (!isApproximatelyHoursAgo(appointmentDate, 168, 12)) continue;
      
      // Skip if payment reminder already sent twice (count >= 2)
      if ((appointment.paymentReminderCount || 0) >= 2) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
      // Get therapist info
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist) continue;
      
      // Send notification using dispatcher
      await sendClientPaymentReminder({
        appointment,
        client,
        therapist,
        isFirstReminder: false, // 1 week reminder
      });
      
      // Update payment reminder count
      await storage.updateAppointment(appointment.id, {
        paymentReminderCount: 2,
      });
      
      console.log(`✅ Sent 1-week payment reminder to ${client.name} for appointment ${appointment.id}`);
    }
  } catch (error) {
    console.error('Error sending 1-week payment reminders:', error);
  }
}

// Rule 4: Therapist 15min before appointment
async function sendTherapistReminders() {
  try {
    const appointments = await storage.getAppointments();
    
    for (const appointment of appointments) {
      const appointmentDate = new Date(appointment.date);
      
      // Check if appointment is approximately 15 minutes from now
      if (!isApproximately(appointmentDate, 15, 10)) continue;
      
      // Skip if therapist reminder already sent recently (within 1 hour)
      if (wasReminderSentRecently(appointment.lastReminderSent, 1)) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
      // Get therapist info
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist || !therapist.email) continue;
      
      // Send notification using dispatcher
      await sendTherapistAppointmentReminder({
        appointment,
        client,
        therapist,
      });
      
      console.log(`✅ Sent 15min reminder to therapist ${therapist.fullName} for appointment ${appointment.id}`);
    }
  } catch (error) {
    console.error('Error sending therapist reminders:', error);
  }
}

// Rule 5: Therapist 7am daily summary
async function sendDailySummary() {
  try {
    const now = new Date();
    
    // Only run at 7am (with 5-minute tolerance since cron runs every 5 minutes)
    if (now.getHours() !== 7 || now.getMinutes() > 5) return;
    
    const therapists = await storage.getAllTherapists();
    const today = now.toISOString().split('T')[0];
    
    for (const therapist of therapists) {
      if (!therapist.email) continue;
      
      // Get today's appointments for this therapist
      const allAppointments = await storage.getAppointments(therapist.id);
      const todayAppointments = allAppointments.filter(apt => apt.date === today);
      
      if (todayAppointments.length === 0) continue;
      
      // Build appointment list for daily summary
      const dailyAppointments = await Promise.all(
        todayAppointments.map(async (apt) => {
          const client = apt.clientId ? await storage.getClientById(apt.clientId) : null;
          return {
            time: apt.time,
            clientName: client?.name || 'Cliente',
            locationType: apt.locationType as "online" | "presencial",
          };
        })
      );
      
      // Send notification using dispatcher
      await sendTherapistDailySummary({
        therapist,
        date: today,
        appointments: dailyAppointments,
      });
      
      console.log(`✅ Sent daily summary to therapist ${therapist.fullName}`);
    }
  } catch (error) {
    console.error('Error sending daily summaries:', error);
  }
}

// Main scheduler function
async function runScheduledNotifications() {
  console.log('🔔 Running notification scheduler...');
  
  await Promise.all([
    sendClientReminders(),
    sendPaymentReminder24h(),
    sendPaymentReminder1Week(),
    sendTherapistReminders(),
    sendDailySummary(),
  ]);
  
  console.log('✅ Notification scheduler completed');
}

// Initialize the scheduler
export function initializeNotificationScheduler() {
  console.log('🚀 Initializing notification scheduler (runs every 5 minutes)');
  
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    await runScheduledNotifications();
  });
  
  console.log('✅ Notification scheduler initialized');
}
