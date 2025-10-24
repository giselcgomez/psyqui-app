import PgBoss from 'pg-boss';
import { TZDate } from '@date-fns/tz';
import { storage } from './storage';
import {
  sendClientAppointmentReminder,
  sendClientPaymentReminder,
  sendTherapistAppointmentReminder,
  sendTherapistDailySummary
} from './notification-dispatcher';
import type { Appointment, User } from '@shared/schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set for PgBoss job scheduler');
}

// Initialize PgBoss with PostgreSQL
export const boss = new PgBoss({
  connectionString: process.env.DATABASE_URL,
  schema: 'pgboss', // Use separate schema for job tables
  retryLimit: 2, // Retry failed jobs twice
  retryDelay: 60, // Wait 60 seconds between retries
});

// ============================================
// JOB HANDLERS
// ============================================

// Handler: Client 30min appointment reminder
async function handleClientAppointmentReminder(jobs: PgBoss.Job<{ appointmentId: string }>[]) {
  for (const job of jobs) {
  const { appointmentId } = job.data;
  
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
    throw error; // PgBoss will retry
  }
  }
}

// Handler: Therapist 15min appointment reminder
async function handleTherapistAppointmentReminder(jobs: PgBoss.Job<{ appointmentId: string }>[]) {
  for (const job of jobs) {
  const { appointmentId } = job.data;
  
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
  }
}

// Handler: Client 24hr payment reminder
async function handlePaymentReminder24h(jobs: PgBoss.Job<{ appointmentId: string }>[]) {
  for (const job of jobs) {
  const { appointmentId } = job.data;
  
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
  }
}

// Handler: Client 1-week payment reminder
async function handlePaymentReminder1Week(jobs: PgBoss.Job<{ appointmentId: string }>[]) {
  for (const job of jobs) {
  const { appointmentId } = job.data;
  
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
  }
}

// Handler: Therapist daily summary (7am)
async function handleDailySummary(jobs: PgBoss.Job<{ therapistId: string; date: string }>[]) {
  for (const job of jobs) {
  const { therapistId, date } = job.data;
  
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
  }
}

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
  try {
    console.log(`📅 scheduleAppointmentJobs called for appointment:`, appointment.id);
    console.log(`   Therapist: ${therapist.fullName} (${therapist.id})`);
    console.log(`   Appointment date: ${appointment.date}, time: ${appointment.time}`);
    
    // Check if PgBoss is started
    if (!boss) {
      throw new Error('PgBoss instance not initialized');
    }
    
    const timezone = therapist.timezone || 'America/Mexico_City';
    console.log(`   Using timezone: ${timezone}`);
    
    const appointmentDateTime = parseAppointmentDateTime(appointment.date, appointment.time, timezone);
    console.log(`   Parsed appointment datetime: ${appointmentDateTime.toISOString()}`);
    
    // Calculate job run times
    const client30minReminder = new Date(appointmentDateTime.getTime() - 30 * 60 * 1000);
    const therapist15minReminder = new Date(appointmentDateTime.getTime() - 15 * 60 * 1000);
    const payment24hReminder = new Date(appointmentDateTime.getTime() + 24 * 60 * 60 * 1000);
    const payment1weekReminder = new Date(appointmentDateTime.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    console.log(`📅 Job schedule times:`);
    console.log(`   - Client 30min: ${client30minReminder.toISOString()}`);
    console.log(`   - Therapist 15min: ${therapist15minReminder.toISOString()}`);
    console.log(`   - Payment 24h: ${payment24hReminder.toISOString()}`);
    console.log(`   - Payment 1week: ${payment1weekReminder.toISOString()}`);
    
    console.log(`🚀 Sending jobs to PgBoss...`);
    
    // Get "now" in the therapist's timezone for accurate comparison
    const now = new TZDate(new Date(), timezone);
    console.log(`   Current time in ${timezone}: ${now.toISOString()}`);
    
    const jobPromises: Promise<any>[] = [];
    
    // Client 30min reminder (only if in future)
    if (client30minReminder > now) {
      console.log(`   ✓ Scheduling client 30min reminder (future)`);
      try {
        const jobId = await boss.send(
          'client-appointment-reminder',
          { appointmentId: appointment.id },
          {
            startAfter: client30minReminder,
            singletonKey: `client-reminder-${appointment.id}`,
          }
        );
        console.log(`   → Client 30min job ID: ${jobId}`);
        if (!jobId) {
          console.error(`   ❌ WARNING: boss.send() returned null for client 30min reminder`);
        }
        jobPromises.push(Promise.resolve(jobId));
      } catch (sendError) {
        console.error(`   ❌ ERROR sending client 30min job:`, sendError);
        throw sendError;
      }
    } else {
      console.log(`   ⏭️  Skipping client 30min reminder (already passed)`);
    }
    
    // Therapist 15min reminder (only if in future)
    if (therapist15minReminder > now) {
      console.log(`   ✓ Scheduling therapist 15min reminder (future)`);
      jobPromises.push(
        boss.send(
          'therapist-appointment-reminder',
          { appointmentId: appointment.id },
          {
            startAfter: therapist15minReminder,
            singletonKey: `therapist-reminder-${appointment.id}`,
          }
        )
      );
    } else {
      console.log(`   ⏭️  Skipping therapist 15min reminder (already passed)`);
    }
    
    // Payment 24h reminder (only if not paid and in future)
    if (appointment.paymentStatus !== 'Pagado' && payment24hReminder > now) {
      console.log(`   ✓ Scheduling payment 24h reminder (future)`);
      jobPromises.push(
        boss.send(
          'payment-reminder-24h',
          { appointmentId: appointment.id },
          {
            startAfter: payment24hReminder,
            singletonKey: `payment-24h-${appointment.id}`,
          }
        )
      );
    } else if (appointment.paymentStatus === 'Pagado') {
      console.log(`   ⏭️  Skipping payment 24h reminder (already paid)`);
    } else {
      console.log(`   ⏭️  Skipping payment 24h reminder (already passed)`);
    }
    
    // Payment 1-week reminder (only if not paid and in future)
    if (appointment.paymentStatus !== 'Pagado' && payment1weekReminder > now) {
      console.log(`   ✓ Scheduling payment 1week reminder (future)`);
      jobPromises.push(
        boss.send(
          'payment-reminder-1week',
          { appointmentId: appointment.id },
          {
            startAfter: payment1weekReminder,
            singletonKey: `payment-1week-${appointment.id}`,
          }
        )
      );
    } else if (appointment.paymentStatus === 'Pagado') {
      console.log(`   ⏭️  Skipping payment 1week reminder (already paid)`);
    } else {
      console.log(`   ⏭️  Skipping payment 1week reminder (already passed)`);
    }
    
    // Schedule all future jobs
    await Promise.all(jobPromises);
  
  console.log(`✅ Scheduled all jobs for appointment ${appointment.id}`);
  } catch (error) {
    console.error(`❌ Error in scheduleAppointmentJobs for ${appointment.id}:`, error);
    console.error(`❌ Error details:`, error instanceof Error ? error.message : 'Unknown error');
    console.error(`❌ Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
    throw error; // Re-throw to be caught by routes.ts
  }
}

export async function cancelAppointmentJobs(appointmentId: string) {
  console.log(`🗑️  Cancelling all jobs for appointment ${appointmentId}`);
  
  try {
    // PgBoss: cancel jobs by queue name with filter
    await Promise.all([
      boss.cancel('client-appointment-reminder', `client-reminder-${appointmentId}`),
      boss.cancel('therapist-appointment-reminder', `therapist-reminder-${appointmentId}`),
      boss.cancel('payment-reminder-24h', `payment-24h-${appointmentId}`),
      boss.cancel('payment-reminder-1week', `payment-1week-${appointmentId}`),
    ]);
    
    console.log(`✅ Cancelled all jobs for appointment ${appointmentId}`);
  } catch (error) {
    // Non-blocking: Log error but don't throw - allow appointment deletion to proceed
    console.warn(`⚠️  Could not cancel jobs for appointment ${appointmentId}:`, error);
    console.warn(`   (This is OK - appointment will still be deleted)`);
  }
}

export async function updateAppointmentJobs(appointment: Appointment, therapist: User) {
  // Cancel old jobs and schedule new ones
  await cancelAppointmentJobs(appointment.id);
  await scheduleAppointmentJobs(appointment, therapist);
}

// Schedule daily summary for a therapist (run once per day at 7am in their timezone)
export async function scheduleDailySummary(therapist: User) {
  const timezone = therapist.timezone || 'America/Mexico_City';
  const queueName = `daily-summary-${therapist.id}`;
  
  // Create queue first, then schedule
  await boss.createQueue(queueName);
  
  // Schedule daily at 7am in therapist's timezone
  // Use cron expression: "0 7 * * *" means every day at 7:00 AM
  await boss.schedule(
    queueName,
    '0 7 * * *',
    { therapistId: therapist.id, date: new Date().toISOString().split('T')[0] },
    { tz: timezone }
  );
  
  console.log(`✅ Scheduled daily summary for therapist ${therapist.fullName} at 7am ${timezone}`);
}

// ============================================
// INITIALIZATION
// ============================================

export async function initializePgBoss() {
  console.log('🚀 Initializing PgBoss job scheduler...');
  
  await boss.start();
  
  // Create queues for appointment reminders
  await boss.createQueue('client-appointment-reminder');
  await boss.createQueue('therapist-appointment-reminder');
  await boss.createQueue('payment-reminder-24h');
  await boss.createQueue('payment-reminder-1week');
  
  // Register job handlers
  await boss.work('client-appointment-reminder', handleClientAppointmentReminder);
  await boss.work('therapist-appointment-reminder', handleTherapistAppointmentReminder);
  await boss.work('payment-reminder-24h', handlePaymentReminder24h);
  await boss.work('payment-reminder-1week', handlePaymentReminder1Week);
  await boss.work(`daily-summary-*`, handleDailySummary);
  
  console.log('✅ PgBoss job scheduler initialized and running');
  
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
export async function shutdownPgBoss() {
  console.log('🛑 Shutting down PgBoss...');
  await boss.stop();
  console.log('✅ PgBoss shut down gracefully');
}
