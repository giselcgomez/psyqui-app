import Agenda, { Job } from 'agenda';
import { TZDate } from '@date-fns/tz';
import { storage } from './storage';
import {
  sendClientAppointmentReminder,
  sendClientPaymentReminder,
  sendTherapistAppointmentReminder,
  sendTherapistDailySummary
} from './notification-dispatcher';
import type { Appointment, Client, User } from '@shared/schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set for Agenda job scheduler');
}

// Initialize Agenda with PostgreSQL
export const agenda = new Agenda({
  db: {
    address: process.env.DATABASE_URL,
    collection: 'agenda_jobs', // Table name for jobs
    options: {
      ssl: process.env.DATABASE_URL.includes('supabase') 
        ? { rejectUnauthorized: false } 
        : undefined,
    }
  },
  processEvery: '1 minute', // How often to check for jobs to run
  maxConcurrency: 20, // Max concurrent jobs
});

// ============================================
// JOB HANDLERS
// ============================================

// Handler: Client 30min appointment reminder
agenda.define('client-appointment-reminder', async (job: Job) => {
  const { appointmentId } = job.attrs.data as { appointmentId: string };
  
  try {
    console.log(`🔔 Running client 30min reminder for appointment ${appointmentId}`);
    
    const appointment = await storage.getAppointmentById(appointmentId);
    if (!appointment || !appointment.clientId) {
      console.log(`⏭️  Skipping - appointment ${appointmentId} not found or no client`);
      return;
    }
    
    const [client, therapist] = await Promise.all([
      storage.getClientById(appointment.clientId),
      storage.getUser(appointment.therapistId),
    ]);
    
    if (!client || !therapist) {
      console.log(`⏭️  Skipping - client or therapist not found`);
      return;
    }
    
    await sendClientAppointmentReminder({
      appointment,
      client,
      therapist,
    });
    
    // Update tracking
    await storage.updateAppointment(appointmentId, {
      lastReminderSent: new Date(),
    });
    
    console.log(`✅ Sent 30min reminder to ${client.name} for appointment ${appointmentId}`);
  } catch (error) {
    console.error(`❌ Error sending client reminder for ${appointmentId}:`, error);
    throw error; // Agenda will retry
  }
});

// Handler: Therapist 15min appointment reminder
agenda.define('therapist-appointment-reminder', async (job: Job) => {
  const { appointmentId } = job.attrs.data as { appointmentId: string };
  
  try {
    console.log(`🔔 Running therapist 15min reminder for appointment ${appointmentId}`);
    
    const appointment = await storage.getAppointmentById(appointmentId);
    if (!appointment || !appointment.clientId) {
      console.log(`⏭️  Skipping - appointment ${appointmentId} not found or no client`);
      return;
    }
    
    const [client, therapist] = await Promise.all([
      storage.getClientById(appointment.clientId),
      storage.getUser(appointment.therapistId),
    ]);
    
    if (!client || !therapist) {
      console.log(`⏭️  Skipping - client or therapist not found`);
      return;
    }
    
    await sendTherapistAppointmentReminder({
      appointment,
      client,
      therapist,
    });
    
    console.log(`✅ Sent 15min reminder to therapist ${therapist.fullName} for appointment ${appointmentId}`);
  } catch (error) {
    console.error(`❌ Error sending therapist reminder for ${appointmentId}:`, error);
    throw error;
  }
});

// Handler: Client 24hr payment reminder
agenda.define('client-payment-reminder-24h', async (job: Job) => {
  const { appointmentId } = job.attrs.data as { appointmentId: string };
  
  try {
    console.log(`🔔 Running 24h payment reminder for appointment ${appointmentId}`);
    
    const appointment = await storage.getAppointmentById(appointmentId);
    if (!appointment || !appointment.clientId) {
      console.log(`⏭️  Skipping - appointment ${appointmentId} not found or no client`);
      return;
    }
    
    // Skip if already paid
    if (appointment.paymentStatus === 'Pagado') {
      console.log(`⏭️  Skipping - appointment ${appointmentId} already paid`);
      return;
    }
    
    const [client, therapist] = await Promise.all([
      storage.getClientById(appointment.clientId),
      storage.getUser(appointment.therapistId),
    ]);
    
    if (!client || !therapist) {
      console.log(`⏭️  Skipping - client or therapist not found`);
      return;
    }
    
    await sendClientPaymentReminder({
      appointment,
      client,
      therapist,
      isFirstReminder: true,
    });
    
    // Update tracking
    await storage.updateAppointment(appointmentId, {
      paymentReminderCount: 1,
    });
    
    console.log(`✅ Sent 24h payment reminder to ${client.name} for appointment ${appointmentId}`);
  } catch (error) {
    console.error(`❌ Error sending 24h payment reminder for ${appointmentId}:`, error);
    throw error;
  }
});

// Handler: Client 1-week payment reminder
agenda.define('client-payment-reminder-1week', async (job: Job) => {
  const { appointmentId } = job.attrs.data as { appointmentId: string };
  
  try {
    console.log(`🔔 Running 1-week payment reminder for appointment ${appointmentId}`);
    
    const appointment = await storage.getAppointmentById(appointmentId);
    if (!appointment || !appointment.clientId) {
      console.log(`⏭️  Skipping - appointment ${appointmentId} not found or no client`);
      return;
    }
    
    // Skip if already paid
    if (appointment.paymentStatus === 'Pagado') {
      console.log(`⏭️  Skipping - appointment ${appointmentId} already paid`);
      return;
    }
    
    const [client, therapist] = await Promise.all([
      storage.getClientById(appointment.clientId),
      storage.getUser(appointment.therapistId),
    ]);
    
    if (!client || !therapist) {
      console.log(`⏭️  Skipping - client or therapist not found`);
      return;
    }
    
    await sendClientPaymentReminder({
      appointment,
      client,
      therapist,
      isFirstReminder: false,
    });
    
    // Update tracking
    await storage.updateAppointment(appointmentId, {
      paymentReminderCount: 2,
    });
    
    console.log(`✅ Sent 1-week payment reminder to ${client.name} for appointment ${appointmentId}`);
  } catch (error) {
    console.error(`❌ Error sending 1-week payment reminder for ${appointmentId}:`, error);
    throw error;
  }
});

// Handler: Therapist daily summary (7am)
agenda.define('therapist-daily-summary', async (job: Job) => {
  const { therapistId, date } = job.attrs.data as { therapistId: string; date: string };
  
  try {
    console.log(`🔔 Running daily summary for therapist ${therapistId} on ${date}`);
    
    const therapist = await storage.getUser(therapistId);
    if (!therapist || !therapist.email) {
      console.log(`⏭️  Skipping - therapist ${therapistId} not found or no email`);
      return;
    }
    
    // Get today's appointments for this therapist
    const allAppointments = await storage.getAppointments(therapistId);
    const todayAppointments = allAppointments.filter(apt => apt.date === date);
    
    if (todayAppointments.length === 0) {
      console.log(`⏭️  Skipping - no appointments for ${therapistId} on ${date}`);
      return;
    }
    
    // Build appointment list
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
    
    await sendTherapistDailySummary({
      therapist,
      date,
      appointments: dailyAppointments,
    });
    
    console.log(`✅ Sent daily summary to therapist ${therapist.fullName}`);
  } catch (error) {
    console.error(`❌ Error sending daily summary for therapist ${therapistId}:`, error);
    throw error;
  }
});

// ============================================
// HELPER FUNCTIONS
// ============================================

// Helper: Parse appointment date+time in therapist's timezone
function parseAppointmentDateTime(dateStr: string, timeStr: string, timezone: string): Date {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const [year, month, day] = dateStr.split('-').map(Number);
  return new TZDate(year, month - 1, day, hours, minutes, 0, 0, timezone);
}

// ============================================
// SCHEDULE FUNCTIONS (called from routes.ts)
// ============================================

export async function scheduleAppointmentJobs(appointment: Appointment, therapist: User) {
  const timezone = therapist.timezone || 'America/Mexico_City';
  const appointmentDateTime = parseAppointmentDateTime(appointment.date, appointment.time, timezone);
  
  // Calculate job run times
  const client30minReminder = new Date(appointmentDateTime.getTime() - 30 * 60 * 1000);
  const therapist15minReminder = new Date(appointmentDateTime.getTime() - 15 * 60 * 1000);
  const payment24hReminder = new Date(appointmentDateTime.getTime() + 24 * 60 * 60 * 1000);
  const payment1weekReminder = new Date(appointmentDateTime.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  console.log(`📅 Scheduling jobs for appointment ${appointment.id}:`);
  console.log(`   - Client 30min: ${client30minReminder.toISOString()}`);
  console.log(`   - Therapist 15min: ${therapist15minReminder.toISOString()}`);
  console.log(`   - Payment 24h: ${payment24hReminder.toISOString()}`);
  console.log(`   - Payment 1week: ${payment1weekReminder.toISOString()}`);
  
  // Schedule all jobs with unique names (so we can cancel/update them later)
  await Promise.all([
    // Client 30min reminder
    agenda.schedule(client30minReminder, 'client-appointment-reminder', {
      appointmentId: appointment.id,
    }).then(job => {
      if (job) job.unique({ 'data.appointmentId': appointment.id, name: 'client-appointment-reminder' });
      return job?.save();
    }),
    
    // Therapist 15min reminder
    agenda.schedule(therapist15minReminder, 'therapist-appointment-reminder', {
      appointmentId: appointment.id,
    }).then(job => {
      if (job) job.unique({ 'data.appointmentId': appointment.id, name: 'therapist-appointment-reminder' });
      return job?.save();
    }),
    
    // Payment 24h reminder (only if not already paid)
    appointment.paymentStatus !== 'Pagado' ? 
      agenda.schedule(payment24hReminder, 'client-payment-reminder-24h', {
        appointmentId: appointment.id,
      }).then(job => {
        if (job) job.unique({ 'data.appointmentId': appointment.id, name: 'client-payment-reminder-24h' });
        return job?.save();
      }) : 
      Promise.resolve(),
    
    // Payment 1-week reminder (only if not already paid)
    appointment.paymentStatus !== 'Pagado' ? 
      agenda.schedule(payment1weekReminder, 'client-payment-reminder-1week', {
        appointmentId: appointment.id,
      }).then(job => {
        if (job) job.unique({ 'data.appointmentId': appointment.id, name: 'client-payment-reminder-1week' });
        return job?.save();
      }) : 
      Promise.resolve(),
  ]);
  
  console.log(`✅ Scheduled all jobs for appointment ${appointment.id}`);
}

export async function cancelAppointmentJobs(appointmentId: string) {
  console.log(`🗑️  Cancelling all jobs for appointment ${appointmentId}`);
  
  await Promise.all([
    agenda.cancel({ 'data.appointmentId': appointmentId, name: 'client-appointment-reminder' }),
    agenda.cancel({ 'data.appointmentId': appointmentId, name: 'therapist-appointment-reminder' }),
    agenda.cancel({ 'data.appointmentId': appointmentId, name: 'client-payment-reminder-24h' }),
    agenda.cancel({ 'data.appointmentId': appointmentId, name: 'client-payment-reminder-1week' }),
  ]);
  
  console.log(`✅ Cancelled all jobs for appointment ${appointmentId}`);
}

export async function updateAppointmentJobs(appointment: Appointment, therapist: User) {
  // Cancel old jobs and schedule new ones
  await cancelAppointmentJobs(appointment.id);
  await scheduleAppointmentJobs(appointment, therapist);
}

// Schedule daily summary for a therapist (run once per day at 7am in their timezone)
export async function scheduleDailySummary(therapist: User) {
  const timezone = therapist.timezone || 'America/Mexico_City';
  
  // For now, we'll schedule it to run at 7am every day
  // Agenda supports cron-style scheduling
  await agenda.every('0 7 * * *', 'therapist-daily-summary', {
    therapistId: therapist.id,
    date: new Date().toISOString().split('T')[0], // Will be updated each run
  }, {
    timezone,
  }).then(job => {
    if (job) {
      job.unique({ 'data.therapistId': therapist.id, name: 'therapist-daily-summary' });
      return job.save();
    }
  });
  
  console.log(`✅ Scheduled daily summary for therapist ${therapist.fullName} at 7am ${timezone}`);
}

// ============================================
// INITIALIZATION
// ============================================

export async function initializeAgenda() {
  console.log('🚀 Initializing Agenda job scheduler...');
  
  await agenda.start();
  
  console.log('✅ Agenda job scheduler initialized and running');
  
  // Schedule daily summaries for all active therapists
  const therapists = await storage.getAllTherapists();
  for (const therapist of therapists) {
    if (therapist.isActive) {
      await scheduleDailySummary(therapist);
    }
  }
  
  console.log(`✅ Scheduled daily summaries for ${therapists.length} therapists`);
}

// Graceful shutdown
export async function shutdownAgenda() {
  console.log('🛑 Shutting down Agenda...');
  await agenda.stop();
  console.log('✅ Agenda shut down gracefully');
}
