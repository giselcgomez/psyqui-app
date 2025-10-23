import cron from 'node-cron';
import { TZDate } from '@date-fns/tz';
import { storage } from './storage';
import { 
  sendClientAppointmentReminder,
  sendClientPaymentReminder,
  sendTherapistAppointmentReminder,
  sendTherapistDailySummary
} from './notification-dispatcher';
import type { Appointment, Client } from '@shared/schema';

// Helper: Get current time in a specific timezone
function getNowInTimezone(timezone: string): Date {
  return new TZDate(new Date(), timezone);
}

// Helper: Parse appointment date+time in therapist's timezone
function parseAppointmentDateTime(dateStr: string, timeStr: string, timezone: string): Date {
  // dateStr format: "2025-10-22"
  // timeStr format: "15:43"
  const [hours, minutes] = timeStr.split(':').map(Number);
  const [year, month, day] = dateStr.split('-').map(Number);
  
  // Create date in therapist's timezone
  return new TZDate(year, month - 1, day, hours, minutes, 0, 0, timezone);
}

// Helper: Check if a date is approximately N minutes from now (in specific timezone)
function isApproximately(date: Date, minutesFromNow: number, timezone: string, tolerance: number = 5): boolean {
  const now = getNowInTimezone(timezone);
  const targetTime = new Date(now.getTime() + minutesFromNow * 60 * 1000);
  const diff = Math.abs(date.getTime() - targetTime.getTime());
  return diff <= tolerance * 60 * 1000; // tolerance in minutes
}

// Helper: Check if a date is approximately N hours ago (in specific timezone)
function isApproximatelyHoursAgo(date: Date, hoursAgo: number, timezone: string, tolerance: number = 1): boolean {
  const now = getNowInTimezone(timezone);
  const targetTime = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
  const diff = Math.abs(date.getTime() - targetTime.getTime());
  return diff <= tolerance * 60 * 60 * 1000; // tolerance in hours
}

// Helper: Check if last reminder was sent within the last N hours
function wasReminderSentRecently(lastSent: Date | null, hoursAgo: number): boolean {
  if (!lastSent) return false;
  const now = new Date(); // Use UTC for comparison since lastSent is stored in UTC
  const diff = now.getTime() - new Date(lastSent).getTime();
  return diff < hoursAgo * 60 * 60 * 1000;
}

// Rule 1: Client 30min before appointment (with payment check)
async function sendClientReminders() {
  try {
    const appointments = await storage.getAppointments();
    
    for (const appointment of appointments) {
      // Get therapist to access their timezone
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist) continue;
      
      const timezone = therapist.timezone || 'America/Mexico_City';
      const appointmentDate = parseAppointmentDateTime(appointment.date, appointment.time, timezone);
      
      // Check if appointment is approximately 30 minutes from now
      if (!isApproximately(appointmentDate, 30, timezone, 10)) continue;
      
      // Skip if reminder already sent recently (within 2 hours)
      if (wasReminderSentRecently(appointment.lastReminderSent, 2)) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
      // Send notification using dispatcher (therapist already fetched above)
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
      
      // Get therapist to access their timezone
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist) continue;
      
      const timezone = therapist.timezone || 'America/Mexico_City';
      const appointmentDate = parseAppointmentDateTime(appointment.date, appointment.time, timezone);
      
      // Check if appointment was approximately 24 hours ago
      if (!isApproximatelyHoursAgo(appointmentDate, 24, timezone, 2)) continue;
      
      // Skip if payment reminder already sent (count >= 1)
      if ((appointment.paymentReminderCount || 0) >= 1) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
      // Send notification using dispatcher (therapist already fetched above)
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
      
      // Get therapist to access their timezone
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist) continue;
      
      const timezone = therapist.timezone || 'America/Mexico_City';
      const appointmentDate = parseAppointmentDateTime(appointment.date, appointment.time, timezone);
      
      // Check if appointment was approximately 1 week (168 hours) ago
      if (!isApproximatelyHoursAgo(appointmentDate, 168, timezone, 12)) continue;
      
      // Skip if payment reminder already sent twice (count >= 2)
      if ((appointment.paymentReminderCount || 0) >= 2) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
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
      // Get therapist to access their timezone
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist || !therapist.email) continue;
      
      const timezone = therapist.timezone || 'America/Mexico_City';
      const appointmentDate = parseAppointmentDateTime(appointment.date, appointment.time, timezone);
      
      // Check if appointment is approximately 15 minutes from now
      if (!isApproximately(appointmentDate, 15, timezone, 10)) continue;
      
      // Skip if therapist reminder already sent recently (within 1 hour)
      if (wasReminderSentRecently(appointment.lastReminderSent, 1)) continue;
      
      // Skip if no client ID
      if (!appointment.clientId) continue;
      
      // Get client info
      const client = await storage.getClientById(appointment.clientId);
      if (!client) continue;
      
      // Send notification using dispatcher (therapist already fetched above)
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
    const therapists = await storage.getAllTherapists();
    
    for (const therapist of therapists) {
      if (!therapist.email) continue;
      
      // Get current time in therapist's timezone
      const timezone = therapist.timezone || 'America/Mexico_City';
      const now = getNowInTimezone(timezone);
      
      // Only send at 7am in therapist's timezone (with 5-minute tolerance)
      if (now.getHours() !== 7 || now.getMinutes() > 5) continue;
      
      const today = now.toISOString().split('T')[0];
      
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

// Lock to prevent overlapping executions
let isRunning = false;

// Main scheduler function
async function runScheduledNotifications() {
  // Prevent overlapping executions
  if (isRunning) {
    console.log('⏭️  Skipping scheduler run - previous execution still in progress');
    return;
  }
  
  isRunning = true;
  
  try {
    const nowUTC = new Date();
    console.log('🔔 Running notification scheduler...');
    console.log('   Server time (UTC):', nowUTC.toISOString());
  
  // Log upcoming appointments for debugging (using Mexico City timezone as reference)
  const appointments = await storage.getAppointments();
  const sampleTimezone = 'America/Mexico_City';
  const nowSample = getNowInTimezone(sampleTimezone);
  
  // Count appointments by how soon they are
  let upcomingCount = 0;
  for (const apt of appointments) {
    try {
      const therapist = await storage.getUser(apt.therapistId);
      const tz = therapist?.timezone || sampleTimezone;
      const aptDate = parseAppointmentDateTime(apt.date, apt.time, tz);
      const now = getNowInTimezone(tz);
      const diff = (aptDate.getTime() - now.getTime()) / (60 * 1000);
      
      if (diff > 0 && diff < 60) {
        upcomingCount++;
        if (upcomingCount <= 3) { // Only log first 3 to avoid spam
          console.log(`   📅 Upcoming: ${apt.date} ${apt.time} (${Math.round(diff)} min, TZ: ${tz.split('/')[1]})`);
        }
      }
    } catch (e) {
      // Skip if error parsing
    }
  }
  
  if (upcomingCount > 3) {
    console.log(`   ... and ${upcomingCount - 3} more upcoming appointments`);
  }
  
    await Promise.all([
      sendClientReminders(),
      sendPaymentReminder24h(),
      sendPaymentReminder1Week(),
      sendTherapistReminders(),
      sendDailySummary(),
    ]);
    
    console.log('✅ Notification scheduler completed');
  } catch (error) {
    console.error('❌ Scheduler error:', error);
  } finally {
    // Always release the lock
    isRunning = false;
  }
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
