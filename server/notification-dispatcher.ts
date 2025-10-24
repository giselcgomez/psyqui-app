import { storage } from './storage';
import * as EmailService from './email-service';
import * as WhatsAppService from './whatsapp-service';
import type { Client, Appointment, User, InsertNotificationLog } from '../shared/schema';

// ============================================
// UNIFIED NOTIFICATION DISPATCHER
// Handles Email + WhatsApp with smart channel selection
// ============================================

interface NotificationResult {
  success: boolean;
  channel: 'email' | 'whatsapp' | 'sms';
  messageId?: string;
  error?: string;
}

// ============================================
// CLIENT NOTIFICATIONS
// ============================================

interface ClientAppointmentReminderData {
  appointment: Appointment;
  client: Client;
  therapist: User;
}

export async function sendClientAppointmentReminder(data: ClientAppointmentReminderData): Promise<NotificationResult[]> {
  const { appointment, client, therapist } = data;
  const results: NotificationResult[] = [];

  // Determine which channels to use based on client preferences
  const useEmail = (client.notificationPreferences === 'email' || client.notificationPreferences === 'both') && client.email;
  const useWhatsApp = (client.notificationPreferences === 'whatsapp' || client.notificationPreferences === 'both') && client.phone;

  const isPaid = appointment.paymentStatus === 'Pagado';
  const sessionPrice = appointment.sessionPrice || 0;

  // Send Email
  if (useEmail) {
    try {
      await EmailService.sendClientAppointmentReminder({
        to: client.email!,
        clientName: client.name,
        therapistName: therapist.fullName,
        appointmentDate: appointment.date,
        appointmentTime: appointment.time,
        locationType: appointment.locationType as "online" | "presencial",
        isPaid,
        sessionPrice,
      });

      results.push({ success: true, channel: 'email' });

      // Log the notification
      await logNotification({
        therapistId: appointment.therapistId,
        appointmentId: appointment.id,
        clientId: client.id,
        recipientType: 'client',
        notificationType: 'appointment_reminder_30min',
        channel: 'email',
        recipientContact: client.email!,
        status: 'sent',
      });
    } catch (error: any) {
      console.error('Failed to send email notification:', error);
      results.push({ success: false, channel: 'email', error: error.message });

      // Log the failed notification
      await logNotification({
        therapistId: appointment.therapistId,
        appointmentId: appointment.id,
        clientId: client.id,
        recipientType: 'client',
        notificationType: 'appointment_reminder_30min',
        channel: 'email',
        recipientContact: client.email!,
        status: 'failed',
        errorMessage: error.message,
      });
    }
  }

  // Send WhatsApp
  if (useWhatsApp) {
    try {
      const result = await WhatsAppService.sendClientAppointmentReminderWhatsApp({
        to: client.phone!,
        clientName: client.name,
        therapistName: therapist.fullName,
        appointmentDate: appointment.date,
        appointmentTime: appointment.time,
        locationType: appointment.locationType as "online" | "presencial",
        isPaid,
        sessionPrice,
      });

      if (result.success) {
        const actualChannel = result.channel || 'whatsapp';
        results.push({ success: true, channel: actualChannel as any, messageId: result.messageId });

        // Log the notification with actual channel used (whatsapp or sms)
        await logNotification({
          therapistId: appointment.therapistId,
          appointmentId: appointment.id,
          clientId: client.id,
          recipientType: 'client',
          notificationType: 'appointment_reminder_30min',
          channel: actualChannel === 'sms' ? 'whatsapp' : 'whatsapp', // Log as whatsapp for now (schema limitation)
          recipientContact: client.phone!,
          status: 'sent',
          errorMessage: actualChannel === 'sms' ? 'Sent via SMS fallback (WhatsApp 24h window)' : undefined,
        });
        
        console.log(`✅ Notification sent via ${actualChannel.toUpperCase()}`);
      } else {
        results.push({ success: false, channel: 'whatsapp', error: result.error });

        // Log the failed notification
        await logNotification({
          therapistId: appointment.therapistId,
          appointmentId: appointment.id,
          clientId: client.id,
          recipientType: 'client',
          notificationType: 'appointment_reminder_30min',
          channel: 'whatsapp',
          recipientContact: client.phone!,
          status: 'failed',
          errorMessage: result.error,
        });
      }
    } catch (error: any) {
      console.error('Failed to send WhatsApp notification:', error);
      results.push({ success: false, channel: 'whatsapp', error: error.message });
    }
  }

  return results;
}

interface ClientPaymentReminderData {
  appointment: Appointment;
  client: Client;
  therapist: User;
  isFirstReminder: boolean; // true = 24hrs, false = 1 week
}

export async function sendClientPaymentReminder(data: ClientPaymentReminderData): Promise<NotificationResult[]> {
  const { appointment, client, therapist, isFirstReminder } = data;
  const results: NotificationResult[] = [];

  const useEmail = (client.notificationPreferences === 'email' || client.notificationPreferences === 'both') && client.email;
  const useWhatsApp = (client.notificationPreferences === 'whatsapp' || client.notificationPreferences === 'both') && client.phone;

  const sessionPrice = appointment.sessionPrice || 0;
  const notificationType = isFirstReminder ? 'payment_reminder_24hrs' : 'payment_reminder_1week';

  // Send Email
  if (useEmail) {
    try {
      await EmailService.sendClientPaymentReminder({
        to: client.email!,
        clientName: client.name,
        therapistName: therapist.fullName,
        appointmentDate: appointment.date,
        sessionPrice,
        isFirstReminder,
      });

      results.push({ success: true, channel: 'email' });

      await logNotification({
        therapistId: appointment.therapistId,
        appointmentId: appointment.id,
        clientId: client.id,
        recipientType: 'client',
        notificationType,
        channel: 'email',
        recipientContact: client.email!,
        status: 'sent',
      });
    } catch (error: any) {
      console.error('Failed to send payment reminder email:', error);
      results.push({ success: false, channel: 'email', error: error.message });
    }
  }

  // Send WhatsApp
  if (useWhatsApp) {
    try {
      const result = await WhatsAppService.sendClientPaymentReminderWhatsApp({
        to: client.phone!,
        clientName: client.name,
        therapistName: therapist.fullName,
        appointmentDate: appointment.date,
        sessionPrice,
        isFirstReminder,
      });

      if (result.success) {
        const actualChannel = result.channel || 'whatsapp';
        results.push({ success: true, channel: actualChannel as any, messageId: result.messageId });

        await logNotification({
          therapistId: appointment.therapistId,
          appointmentId: appointment.id,
          clientId: client.id,
          recipientType: 'client',
          notificationType,
          channel: 'whatsapp',
          recipientContact: client.phone!,
          status: 'sent',
          errorMessage: actualChannel === 'sms' ? 'Sent via SMS fallback (WhatsApp 24h window)' : undefined,
        });
        
        console.log(`✅ Payment reminder sent via ${actualChannel.toUpperCase()}`);
      } else {
        results.push({ success: false, channel: 'whatsapp', error: result.error });
      }
    } catch (error: any) {
      console.error('Failed to send payment reminder WhatsApp:', error);
      results.push({ success: false, channel: 'whatsapp', error: error.message });
    }
  }

  return results;
}

// ============================================
// THERAPIST NOTIFICATIONS
// ============================================

interface TherapistAppointmentReminderData {
  appointment: Appointment;
  client: Client;
  therapist: User;
}

export async function sendTherapistAppointmentReminder(data: TherapistAppointmentReminderData): Promise<NotificationResult[]> {
  const { appointment, client, therapist } = data;
  const results: NotificationResult[] = [];

  // Therapists always get both email and WhatsApp if available
  const useEmail = !!therapist.email;
  const useWhatsApp = !!therapist.phone;

  // Send Email
  if (useEmail) {
    try {
      await EmailService.sendTherapistAppointmentReminder({
        to: therapist.email!,
        therapistName: therapist.fullName,
        clientName: client.name,
        appointmentTime: appointment.time,
        locationType: appointment.locationType as "online" | "presencial",
      });

      results.push({ success: true, channel: 'email' });

      await logNotification({
        therapistId: therapist.id,
        appointmentId: appointment.id,
        clientId: client.id,
        recipientType: 'therapist',
        notificationType: 'appointment_reminder_15min',
        channel: 'email',
        recipientContact: therapist.email!,
        status: 'sent',
      });
    } catch (error: any) {
      console.error('Failed to send therapist email notification:', error);
      results.push({ success: false, channel: 'email', error: error.message });
    }
  }

  // Send WhatsApp
  if (useWhatsApp) {
    try {
      const result = await WhatsAppService.sendTherapistAppointmentReminderWhatsApp({
        to: therapist.phone!,
        therapistName: therapist.fullName,
        clientName: client.name,
        appointmentTime: appointment.time,
        locationType: appointment.locationType as "online" | "presencial",
      });

      if (result.success) {
        const actualChannel = result.channel || 'whatsapp';
        results.push({ success: true, channel: actualChannel as any, messageId: result.messageId });

        await logNotification({
          therapistId: therapist.id,
          appointmentId: appointment.id,
          clientId: client.id,
          recipientType: 'therapist',
          notificationType: 'appointment_reminder_15min',
          channel: 'whatsapp',
          recipientContact: therapist.phone!,
          status: 'sent',
          errorMessage: actualChannel === 'sms' ? 'Sent via SMS fallback (WhatsApp 24h window)' : undefined,
        });
        
        console.log(`✅ Therapist reminder sent via ${actualChannel.toUpperCase()}`);
      } else {
        results.push({ success: false, channel: 'whatsapp', error: result.error });
      }
    } catch (error: any) {
      console.error('Failed to send therapist WhatsApp notification:', error);
      results.push({ success: false, channel: 'whatsapp', error: error.message });
    }
  }

  return results;
}

interface DailyAppointment {
  time: string;
  clientName: string;
  locationType: "online" | "presencial";
}

interface TherapistDailySummaryData {
  therapist: User;
  date: string;
  appointments: DailyAppointment[];
}

export async function sendTherapistDailySummary(data: TherapistDailySummaryData): Promise<NotificationResult[]> {
  const { therapist, date, appointments } = data;
  const results: NotificationResult[] = [];

  const useEmail = !!therapist.email;
  const useWhatsApp = !!therapist.phone;

  // Send Email
  if (useEmail) {
    try {
      await EmailService.sendTherapistDailySummary({
        to: therapist.email!,
        therapistName: therapist.fullName,
        date,
        appointments,
      });

      results.push({ success: true, channel: 'email' });

      // Log notification (use first appointment ID if available)
      const firstAppointmentId = appointments.length > 0 ? 'daily-summary' : 'daily-summary';
      await logNotification({
        therapistId: therapist.id,
        appointmentId: firstAppointmentId, // Placeholder for daily summary
        clientId: null,
        recipientType: 'therapist',
        notificationType: 'daily_summary',
        channel: 'email',
        recipientContact: therapist.email!,
        status: 'sent',
      });
    } catch (error: any) {
      console.error('Failed to send daily summary email:', error);
      results.push({ success: false, channel: 'email', error: error.message });
    }
  }

  // Send WhatsApp
  if (useWhatsApp) {
    try {
      const result = await WhatsAppService.sendTherapistDailySummaryWhatsApp({
        to: therapist.phone!,
        therapistName: therapist.fullName,
        date,
        appointments,
      });

      if (result.success) {
        const actualChannel = result.channel || 'whatsapp';
        results.push({ success: true, channel: actualChannel as any, messageId: result.messageId });

        await logNotification({
          therapistId: therapist.id,
          appointmentId: 'daily-summary',
          clientId: null,
          recipientType: 'therapist',
          notificationType: 'daily_summary',
          channel: 'whatsapp',
          recipientContact: therapist.phone!,
          status: 'sent',
          errorMessage: actualChannel === 'sms' ? 'Sent via SMS fallback (WhatsApp 24h window)' : undefined,
        });
        
        console.log(`✅ Daily summary sent via ${actualChannel.toUpperCase()}`);
      } else {
        results.push({ success: false, channel: 'whatsapp', error: result.error });
      }
    } catch (error: any) {
      console.error('Failed to send daily summary WhatsApp:', error);
      results.push({ success: false, channel: 'whatsapp', error: error.message });
    }
  }

  return results;
}

// ============================================
// NOTIFICATION LOGGING
// ============================================

async function logNotification(data: InsertNotificationLog) {
  try {
    await storage.createNotificationLog(data);
  } catch (error) {
    console.error('Failed to log notification:', error);
    // Don't throw - logging failure shouldn't block notifications
  }
}
