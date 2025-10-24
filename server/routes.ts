import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAppointmentSchema, insertClientSchema, insertSessionNoteSchema, insertUserSchema, type User } from "@shared/schema";
import passport from "./auth";
import { isAuthenticated, isSuperAdmin } from "./auth";
import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import Stripe from "stripe";
import { sendTherapistInvitationEmail, sendWelcomeEmail, sendPasswordResetEmail } from "./email-service";
import bcrypt from "bcryptjs";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";

// Initialize Stripe
if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-09-30.clover",
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize sample data on startup
  try {
    await storage.initializeSampleData();
  } catch (error) {
    console.error("Error initializing sample data:", error);
  }

  // ============ Authentication Routes ============
  
  // Login
  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: User | false, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Error de autenticación" });
      }
      if (!user) {
        return res.status(401).json({ message: info.message || "Credenciales inválidas" });
      }
      req.logIn(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Error al iniciar sesión" });
        }
        // Don't send password to client
        const { password, ...userWithoutPassword } = user;
        return res.json(userWithoutPassword);
      });
    })(req, res, next);
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Error al cerrar sesión" });
      }
      res.json({ message: "Sesión cerrada exitosamente" });
    });
  });

  // Get current user
  app.get("/api/auth/me", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "No autenticado" });
    }
    const user = req.user as User;
    // Don't send password to client
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // Verify invitation token
  app.get("/api/auth/verify-invitation/:token", async (req, res) => {
    try {
      const therapist = await storage.getUserByInvitationToken(req.params.token);
      if (!therapist) {
        return res.status(404).json({ error: "Invitación no encontrada" });
      }
      if (therapist.invitationStatus !== "pending") {
        return res.status(400).json({ error: "Invitación ya utilizada" });
      }
      if (therapist.invitationExpiresAt && new Date(therapist.invitationExpiresAt) < new Date()) {
        return res.status(400).json({ error: "Invitación expirada" });
      }
      const { password, ...therapistWithoutPassword } = therapist;
      res.json(therapistWithoutPassword);
    } catch (error) {
      console.error("Error verifying invitation:", error);
      res.status(500).json({ error: "Error al verificar invitación" });
    }
  });

  // Accept invitation and set password
  app.post("/api/auth/accept-invitation", async (req, res) => {
    try {
      const { token, username, password } = req.body;
      
      const therapist = await storage.getUserByInvitationToken(token);
      if (!therapist) {
        return res.status(404).json({ error: "Invitación no encontrada" });
      }
      if (therapist.invitationStatus !== "pending") {
        return res.status(400).json({ error: "Invitación ya utilizada" });
      }
      if (therapist.invitationExpiresAt && new Date(therapist.invitationExpiresAt) < new Date()) {
        return res.status(400).json({ error: "Invitación expirada" });
      }
      
      // Update therapist with new credentials and activate account
      const updated = await storage.updateUser(therapist.id, {
        username,
        password,
        isActive: 1,
        invitationStatus: "accepted",
      });
      
      if (!updated) {
        return res.status(500).json({ error: "Error al aceptar invitación" });
      }
      
      // Send welcome email
      if (updated.email) {
        try {
          const appUrl = `${req.protocol}://${req.get('host')}`;
          await sendWelcomeEmail({
            to: updated.email,
            therapistName: updated.fullName,
            appUrl,
          });
          console.log(`Welcome email sent successfully to ${updated.email}`);
        } catch (emailError) {
          console.error("Error sending welcome email:", emailError);
          // Continue even if email fails
        }
      }
      
      const { password: _, ...userWithoutPassword } = updated;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error accepting invitation:", error);
      res.status(500).json({ error: "Error al aceptar invitación" });
    }
  });

  // Request password reset
  app.post("/api/auth/request-password-reset", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: "El email es requerido" });
      }
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        // Don't reveal if user exists - security best practice
        return res.json({ message: "Si el email existe, recibirás un link para restablecer tu contraseña" });
      }
      
      // Generate reset token
      const resetToken = randomUUID();
      const resetExpires = new Date();
      resetExpires.setHours(resetExpires.getHours() + 1); // 1 hour expiry
      
      // Save token to user
      await storage.updateUser(user.id, {
        resetPasswordToken: resetToken,
        resetPasswordExpires: resetExpires,
      });
      
      // Send reset email
      try {
        const appUrl = `${req.protocol}://${req.get('host')}`;
        await sendPasswordResetEmail({
          to: user.email!,
          therapistName: user.fullName,
          resetToken,
          appUrl,
        });
        console.log(`Password reset email sent successfully to ${user.email}`);
      } catch (emailError) {
        console.error("Error sending password reset email:", emailError);
        return res.status(500).json({ error: "Error al enviar el email de restablecimiento" });
      }
      
      res.json({ message: "Si el email existe, recibirás un link para restablecer tu contraseña" });
    } catch (error) {
      console.error("Error requesting password reset:", error);
      res.status(500).json({ error: "Error al procesar la solicitud" });
    }
  });

  // Verify reset token
  app.get("/api/auth/verify-reset-token/:token", async (req, res) => {
    try {
      const user = await storage.getUserByResetToken(req.params.token);
      
      if (!user) {
        return res.status(404).json({ error: "Token inválido" });
      }
      
      if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
        return res.status(400).json({ error: "Token expirado" });
      }
      
      res.json({ valid: true, email: user.email });
    } catch (error) {
      console.error("Error verifying reset token:", error);
      res.status(500).json({ error: "Error al verificar token" });
    }
  });

  // Reset password
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, password } = req.body;
      
      console.log(`🔑 Password reset request received`);
      console.log(`   Token: ${token?.substring(0, 10)}...`);
      
      if (!token || !password) {
        return res.status(400).json({ error: "Token y contraseña son requeridos" });
      }
      
      console.log(`   Looking up user by reset token...`);
      const user = await storage.getUserByResetToken(token);
      
      if (!user) {
        console.error(`❌ No user found with reset token`);
        return res.status(404).json({ error: "Token inválido" });
      }
      
      console.log(`   User found: ${user.username} (${user.id})`);
      
      if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
        console.error(`❌ Reset token expired for user ${user.username}`);
        return res.status(400).json({ error: "Token expirado" });
      }
      
      console.log(`   Hashing new password...`);
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      console.log(`   Password hashed successfully`);
      
      console.log(`   Updating user in database...`);
      // Update password and clear reset token
      const updated = await storage.updateUser(user.id, {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      });
      
      console.log(`   Update result:`, updated ? '✅ Success' : '❌ Failed');
      
      if (!updated) {
        console.error(`❌ Failed to update password in database for user ${user.id}`);
        return res.status(500).json({ error: "Error al actualizar contraseña" });
      }
      
      console.log(`✅ Password reset successful for user ${user.username} (${user.id})`);
      
      res.json({ message: "Contraseña actualizada exitosamente" });
    } catch (error) {
      console.error("❌ Error resetting password:", error);
      res.status(500).json({ error: "Error al restablecer contraseña" });
    }
  });

  // ============ Stripe Configuration Routes (Therapist only) ============
  
  // Get Stripe configuration for current therapist
  app.get("/api/therapist/stripe-config", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Only therapists can access their own Stripe config
      if (user.role !== "therapist") {
        return res.status(403).json({ error: "Solo terapeutas pueden acceder a esta configuración" });
      }
      
      const therapist = await storage.getUser(user.id);
      if (!therapist) {
        return res.status(404).json({ error: "Terapeuta no encontrado" });
      }
      
      // Mask the secret key for security (only show last 4 characters)
      const maskedSecretKey = therapist.stripeSecretKey 
        ? `sk_...${therapist.stripeSecretKey.slice(-4)}`
        : null;
      
      res.json({
        hasStripeConfigured: !!(therapist.stripeSecretKey && therapist.stripePublishableKey),
        stripePublishableKey: therapist.stripePublishableKey || null,
        stripeSecretKeyMasked: maskedSecretKey,
      });
    } catch (error) {
      console.error("Error fetching Stripe config:", error);
      res.status(500).json({ error: "Error al obtener configuración de Stripe" });
    }
  });
  
  // Update Stripe configuration for current therapist
  app.post("/api/therapist/stripe-config", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      console.log(`🔐 Saving Stripe config for user ${user.id} (${user.username})`);
      console.log(`   Subscription tier: ${user.subscriptionTier}`);
      
      // Only therapists can update their own Stripe config
      if (user.role !== "therapist") {
        return res.status(403).json({ error: "Solo terapeutas pueden actualizar esta configuración" });
      }
      
      const { stripeSecretKey, stripePublishableKey } = req.body;
      
      // Basic validation
      if (!stripeSecretKey || !stripePublishableKey) {
        return res.status(400).json({ error: "Se requieren ambas keys de Stripe" });
      }
      
      // Validate key formats
      if (!stripeSecretKey.startsWith("sk_")) {
        return res.status(400).json({ error: "Stripe Secret Key debe comenzar con 'sk_'" });
      }
      if (!stripePublishableKey.startsWith("pk_")) {
        return res.status(400).json({ error: "Stripe Publishable Key debe comenzar con 'pk_'" });
      }
      
      console.log(`   Secret key starts with: ${stripeSecretKey.substring(0, 7)}...`);
      console.log(`   Publishable key starts with: ${stripePublishableKey.substring(0, 7)}...`);
      console.log(`   Updating database...`);
      
      // Update user with Stripe keys
      const updated = await storage.updateUser(user.id, {
        stripeSecretKey,
        stripePublishableKey,
      });
      
      console.log(`   Update result:`, updated ? '✅ Success' : '❌ Failed');
      
      if (!updated) {
        console.error(`❌ Failed to update Stripe config in database for user ${user.id}`);
        return res.status(500).json({ error: "Error al actualizar configuración de Stripe" });
      }
      
      console.log(`✅ Stripe config saved successfully for user ${user.id}`);
      
      res.json({ 
        message: "Configuración de Stripe actualizada exitosamente",
        hasStripeConfigured: true,
      });
    } catch (error) {
      console.error("❌ Error updating Stripe config:", error);
      res.status(500).json({ error: "Error al actualizar configuración de Stripe" });
    }
  });

  // ============ Therapist Management Routes (Super Admin only) ============
  
  // Get all therapists (super admin only)
  app.get("/api/therapists", isAuthenticated, isSuperAdmin, async (req, res) => {
    try {
      const therapists = await storage.getAllTherapists();
      // Don't send passwords to client
      const therapistsWithoutPasswords = therapists.map(({ password, ...therapist }) => therapist);
      res.json(therapistsWithoutPasswords);
    } catch (error) {
      console.error("Error fetching therapists:", error);
      res.status(500).json({ error: "Error fetching therapists" });
    }
  });

  // Send invitation to new therapist (super admin only)
  app.post("/api/therapists/invite", isAuthenticated, isSuperAdmin, async (req, res) => {
    try {
      const { fullName, email, phone, subscriptionTier } = req.body;
      
      // Generate unique invitation token
      const invitationToken = randomUUID();
      const invitationExpiresAt = new Date();
      invitationExpiresAt.setDate(invitationExpiresAt.getDate() + 7); // 7 days expiry
      
      // Create therapist with pending invitation (no password yet)
      const therapist = await storage.createUser({
        username: email, // Use email as username temporarily
        password: randomUUID(), // Temporary password (will be replaced on invitation acceptance)
        role: "therapist",
        fullName,
        email,
        phone: phone || null,
        isActive: 0, // Inactive until invitation accepted
        invitationToken,
        invitationStatus: "pending",
        invitationExpiresAt,
        subscriptionTier: subscriptionTier || "free",
        subscriptionStatus: "trial",
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30-day trial
      });
      
      // Construct invitation URL
      const appUrl = `${req.protocol}://${req.get('host')}`;
      const invitationLink = `${appUrl}/accept-invitation/${invitationToken}`;
      
      // Send invitation email
      let emailSent = false;
      try {
        await sendTherapistInvitationEmail({
          to: email,
          therapistName: fullName,
          invitationToken,
          subscriptionTier: subscriptionTier || "free",
          expiresInDays: 7,
          appUrl,
        });
        console.log(`Invitation email sent successfully to ${email}`);
        emailSent = true;
      } catch (emailError) {
        console.error("Error sending invitation email:", emailError);
        // Continue even if email fails - admin can still manually share the link
      }
      
      // Don't send password to client
      const { password, ...therapistWithoutPassword } = therapist;
      res.status(201).json({
        ...therapistWithoutPassword,
        invitationLink,
        emailSent,
      });
    } catch (error) {
      console.error("Error sending invitation:", error);
      res.status(400).json({ error: "Error sending invitation" });
    }
  });

  // Get notification logs by appointment ID (for testing CASCADE delete)
  app.get("/api/admin/notification-logs", isAuthenticated, async (req, res) => {
    try {
      const { appointmentId } = req.query;
      
      if (!appointmentId || typeof appointmentId !== 'string') {
        return res.status(400).json({ error: "appointmentId query parameter required" });
      }
      
      const logs = await storage.getNotificationLogsByAppointmentId(appointmentId);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching notification logs:", error);
      res.status(500).json({ error: "Error fetching notification logs" });
    }
  });

  // Get super admin dashboard stats (super admin only - aggregated data only, no patient info)
  app.get("/api/admin/stats", isAuthenticated, isSuperAdmin, async (req, res) => {
    try {
      const therapists = await storage.getAllTherapists();
      
      // Calculate aggregated business metrics (no patient data)
      const totalTherapists = therapists.length;
      const activeTherapists = therapists.filter(t => t.isActive === 1).length;
      const pendingInvitations = therapists.filter(t => t.invitationStatus === "pending").length;
      const trialTherapists = therapists.filter(t => t.subscriptionStatus === "trial").length;
      const activeSubscriptions = therapists.filter(t => t.subscriptionStatus === "active").length;
      
      // Subscription tier breakdown
      const tierBreakdown = {
        free: therapists.filter(t => t.subscriptionTier === "free").length,
        basic: therapists.filter(t => t.subscriptionTier === "basic").length,
        pro: therapists.filter(t => t.subscriptionTier === "pro").length,
        enterprise: therapists.filter(t => t.subscriptionTier === "enterprise").length,
      };
      
      res.json({
        totalTherapists,
        activeTherapists,
        pendingInvitations,
        trialTherapists,
        activeSubscriptions,
        tierBreakdown,
      });
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ error: "Error fetching admin stats" });
    }
  });

  // Get all appointments (therapists only - super admins cannot access patient data)
  app.get("/api/appointments", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Super admins cannot access therapist data (HIPAA/privacy compliance)
      if (user.role === "superadmin") {
        return res.status(403).json({ error: "Super admins cannot access therapist data" });
      }
      
      const appointments = await storage.getAppointments(user.id);
      res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ error: "Error fetching appointments" });
    }
  });

  // Get appointment by ID
  app.get("/api/appointments/:id", async (req, res) => {
    try {
      const appointment = await storage.getAppointmentById(req.params.id);
      if (!appointment) {
        return res.status(404).json({ error: "Appointment not found" });
      }
      res.json(appointment);
    } catch (error) {
      console.error("Error fetching appointment:", error);
      res.status(500).json({ error: "Error fetching appointment" });
    }
  });

  // Create new appointment
  app.post("/api/appointments", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      console.log("📅 Creating appointment - received data:", JSON.stringify(req.body, null, 2));
      
      // Add therapistId from authenticated user
      const dataWithTherapistId = {
        ...req.body,
        therapistId: user.id,
      };
      
      const validatedData = insertAppointmentSchema.parse(dataWithTherapistId);
      console.log("✅ Validated appointment data:", JSON.stringify(validatedData, null, 2));
      
      const appointment = await storage.createAppointment(validatedData);
      console.log("✅ Created appointment in DB:", JSON.stringify(appointment, null, 2));
      
      // Schedule notification jobs for this appointment (non-blocking)
      try {
        console.log("🔔 Starting job scheduling for appointment:", appointment.id);
        const { scheduleAppointmentJobs } = await import('./job-scheduler');
        await scheduleAppointmentJobs(appointment, user);
        console.log("✅ Job scheduling completed successfully");
      } catch (jobError) {
        // Log the error but don't fail the appointment creation
        console.error("❌ ERROR scheduling jobs for appointment:", appointment.id);
        console.error("❌ Job scheduling error details:", jobError);
        console.error("❌ Error stack:", jobError instanceof Error ? jobError.stack : 'No stack trace');
        // Continue - appointment was created successfully
      }
      
      res.status(201).json(appointment);
    } catch (error) {
      console.error("Error creating appointment:", error);
      res.status(400).json({ error: "Invalid appointment data" });
    }
  });

  // Update appointment
  app.patch("/api/appointments/:id", async (req, res) => {
    try {
      const validatedData = insertAppointmentSchema.partial().parse(req.body);
      const appointment = await storage.updateAppointment(req.params.id, validatedData);
      if (!appointment) {
        return res.status(404).json({ error: "Appointment not found" });
      }
      
      // Update notification jobs for this appointment
      const therapist = await storage.getUser(appointment.therapistId);
      if (therapist) {
        const { updateAppointmentJobs } = await import('./job-scheduler');
        await updateAppointmentJobs(appointment, therapist);
      }
      
      res.json(appointment);
    } catch (error) {
      console.error("Error updating appointment:", error);
      res.status(400).json({ error: "Invalid appointment data" });
    }
  });

  // Delete appointment
  app.delete("/api/appointments/:id", isAuthenticated, async (req, res) => {
    try {
      // Cancel notification jobs before deleting
      const { cancelAppointmentJobs } = await import('./job-scheduler');
      await cancelAppointmentJobs(req.params.id);
      
      const deleted = await storage.deleteAppointment(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Cita no encontrada" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting appointment:", error);
      res.status(500).json({ error: "Error al cancelar la cita" });
    }
  });

  // Create Stripe Payment Link for an appointment
  app.post("/api/appointments/:id/create-payment-link", isAuthenticated, async (req, res) => {
    try {
      console.log(`🔗 Creating payment link for appointment ${req.params.id}`);
      
      const appointment = await storage.getAppointmentById(req.params.id);
      if (!appointment) {
        return res.status(404).json({ error: "Cita no encontrada" });
      }

      // Only create payment link if there's a price and it's not already paid
      if (!appointment.sessionPrice || appointment.sessionPrice === 0) {
        return res.status(400).json({ error: "La cita no tiene precio establecido" });
      }

      if (appointment.paymentStatus === "Pagado") {
        return res.status(400).json({ error: "La cita ya está pagada" });
      }

      // Get therapist info to determine which Stripe account to use
      console.log(`   Fetching therapist data for ID: ${appointment.therapistId}`);
      const therapist = await storage.getUser(appointment.therapistId);
      if (!therapist) {
        return res.status(404).json({ error: "Terapeuta no encontrado" });
      }

      console.log(`💼 Therapist found: ${therapist.username} (${therapist.id})`);
      console.log(`   Subscription tier: ${therapist.subscriptionTier}`);
      console.log(`   Stripe keys in DB:`);
      console.log(`     - stripeSecretKey: ${therapist.stripeSecretKey ? therapist.stripeSecretKey.substring(0, 10) + '...' : 'NULL'}`);
      console.log(`     - stripePublishableKey: ${therapist.stripePublishableKey ? therapist.stripePublishableKey.substring(0, 10) + '...' : 'NULL'}`);

      let stripeInstance: Stripe;
      let stripeAccountType: 'platform' | 'custom';
      let commissionAmount = 0;
      let therapistNetAmount = appointment.sessionPrice;

      // Determine which Stripe account to use based on subscription tier
      // Support both 'pro'/'profesional' for flexibility
      if (therapist.subscriptionTier === 'pro' || 
          therapist.subscriptionTier === 'profesional' || 
          therapist.subscriptionTier === 'enterprise') {
        // Pro/Enterprise: Use therapist's custom Stripe keys (0% commission)
        console.log(`🔍 Checking Stripe config for therapist ${therapist.id}...`);
        console.log(`   - Has stripeSecretKey: ${!!therapist.stripeSecretKey}`);
        console.log(`   - Has stripePublishableKey: ${!!therapist.stripePublishableKey}`);
        
        if (!therapist.stripeSecretKey) {
          console.error(`❌ Missing Stripe Secret Key for therapist ${therapist.id}`);
          return res.status(400).json({ 
            error: "Stripe no configurado. Por favor configura tus credenciales de Stripe en Configuración." 
          });
        }
        
        console.log(`🔑 Using custom Stripe keys (${therapist.stripeSecretKey.substring(0, 7)}...)`);
        
        try {
          stripeInstance = new Stripe(therapist.stripeSecretKey, {
            apiVersion: "2025-09-30.clover",
          });
          stripeAccountType = 'custom';
          console.log(`✅ Stripe instance initialized successfully`);
        } catch (stripeError: any) {
          console.error("❌ Error initializing custom Stripe instance:", stripeError.message);
          return res.status(400).json({ 
            error: "Credenciales de Stripe inválidas. Verifica tus keys en Configuración." 
          });
        }
      } else {
        // Basic tier: Use platform Stripe with commission
        if (!process.env.PLATFORM_STRIPE_SECRET_KEY) {
          return res.status(500).json({ 
            error: "Configuración de Stripe de la plataforma no disponible" 
          });
        }
        
        console.log(`🏢 Using platform Stripe with 3% commission`);
        
        stripeInstance = new Stripe(process.env.PLATFORM_STRIPE_SECRET_KEY, {
          apiVersion: "2025-09-30.clover",
        });
        stripeAccountType = 'platform';
        
        // Calculate 3% commission (configurable in the future)
        // Store amounts in cents (integers) for precision
        const commissionPercentage = 0.03; // 3%
        const priceInCents = appointment.sessionPrice * 100;
        const commissionInCents = Math.round(priceInCents * commissionPercentage);
        const therapistNetInCents = priceInCents - commissionInCents;
        
        // Convert back to pesos for display
        commissionAmount = commissionInCents / 100;
        therapistNetAmount = therapistNetInCents / 100;
      }

      console.log(`💳 Creating payment link with Stripe (${stripeAccountType})...`);

      // Create Stripe Payment Link
      const paymentLink = await stripeInstance.paymentLinks.create({
        line_items: [
          {
            price_data: {
              currency: "mxn",
              product_data: {
                name: `Sesión de Terapia - ${appointment.sessionType}`,
                description: `Fecha: ${appointment.date} a las ${appointment.time}`,
              },
              unit_amount: appointment.sessionPrice * 100, // Convert to cents
            },
            quantity: 1,
          },
        ],
        metadata: {
          appointmentId: appointment.id,
          therapistId: appointment.therapistId,
          clientName: appointment.clientName,
          stripeAccountType,
          commissionAmount: commissionAmount.toString(),
          therapistNetAmount: therapistNetAmount.toString(),
        },
        after_completion: {
          type: 'hosted_confirmation',
          hosted_confirmation: {
            custom_message: '¡Pago confirmado! Tu cita está confirmada.',
          },
        },
      });

      console.log(`✅ Payment link created: ${paymentLink.url}`);

      // Update appointment with payment link and commission details
      const updatedAppointment = await storage.updateAppointment(appointment.id, {
        stripePaymentLink: paymentLink.url,
        stripeAccountType,
        commissionAmount,
        therapistNetAmount,
      });

      res.json({
        paymentLink: paymentLink.url,
        appointment: updatedAppointment,
        accountType: stripeAccountType,
        commissionAmount,
        therapistNetAmount,
      });
    } catch (error: any) {
      console.error("❌ Error creating payment link:", error);
      console.error("Error details:", {
        message: error.message,
        type: error.type,
        code: error.code,
        raw: error.raw
      });
      
      // Provide more user-friendly error messages
      let errorMessage = "Error al crear link de pago";
      if (error.type === 'StripeAuthenticationError') {
        errorMessage = "Credenciales de Stripe inválidas. Verifica tus keys en Configuración.";
      } else if (error.type === 'StripePermissionError') {
        errorMessage = "Tus credenciales de Stripe no tienen permisos suficientes.";
      } else if (error.message) {
        errorMessage += ": " + error.message;
      }
      
      res.status(500).json({ error: errorMessage });
    }
  });

  // Stripe Webhook Handler (for platform payments)
  app.post("/api/stripe/webhook", async (req, res) => {
    const sig = req.headers['stripe-signature'];
    
    if (!sig || !process.env.PLATFORM_STRIPE_WEBHOOK_SECRET) {
      return res.status(400).json({ error: 'Webhook signature or secret missing' });
    }

    let event: Stripe.Event;

    try {
      // Verify webhook signature
      const platformStripe = new Stripe(process.env.PLATFORM_STRIPE_SECRET_KEY!, {
        apiVersion: "2025-09-30.clover",
      });
      
      event = platformStripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.PLATFORM_STRIPE_WEBHOOK_SECRET
      );
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).json({ error: `Webhook Error: ${err.message}` });
    }

    // Handle the event
    try {
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        
        // Get metadata from the payment link
        const metadata = session.metadata;
        if (!metadata || !metadata.appointmentId) {
          console.error('No metadata found in checkout session');
          return res.json({ received: true });
        }

        const appointmentId = metadata.appointmentId;
        const stripeAccountType = metadata.stripeAccountType as 'platform' | 'custom';
        const commissionAmountPesos = parseFloat(metadata.commissionAmount || '0');
        const therapistNetAmountPesos = parseFloat(metadata.therapistNetAmount || '0');

        // Update appointment to paid status
        const appointment = await storage.updateAppointment(appointmentId, {
          paymentStatus: "Pagado",
          paymentMethod: "Stripe",
          paymentDate: new Date().toISOString(),
          amountPaid: session.amount_total! / 100, // Convert from cents
        });

        // If platform payment, update therapist balance (amounts in cents)
        if (stripeAccountType === 'platform' && appointment) {
          const balance = await storage.getTherapistBalance(appointment.therapistId);
          
          // Convert pesos to cents for storage
          const therapistNetInCents = Math.round(therapistNetAmountPesos * 100);
          const commissionInCents = Math.round(commissionAmountPesos * 100);
          
          await storage.updateTherapistBalance(appointment.therapistId, {
            availableBalance: balance.availableBalance + therapistNetInCents,
            totalEarned: balance.totalEarned + therapistNetInCents,
            totalCommission: balance.totalCommission + commissionInCents,
          });

          console.log(`Platform payment processed: Appointment ${appointmentId}, Net: $${therapistNetAmountPesos} MXN, Commission: $${commissionAmountPesos} MXN`);
        }
      }
      
      res.json({ received: true });
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  });

  // Mark appointment as paid manually (efectivo, transferencia, pro-bono)
  app.post("/api/appointments/:id/mark-paid-manual", isAuthenticated, async (req, res) => {
    try {
      const { paymentMethod, paymentNotes } = req.body;
      
      if (!["Efectivo", "Transferencia", "Pro-Bono"].includes(paymentMethod)) {
        return res.status(400).json({ error: "Método de pago inválido" });
      }

      const appointment = await storage.getAppointmentById(req.params.id);
      if (!appointment) {
        return res.status(404).json({ error: "Cita no encontrada" });
      }

      // Validate that sessionPrice is set (except for Pro-Bono)
      if (paymentMethod !== "Pro-Bono" && (!appointment.sessionPrice || appointment.sessionPrice <= 0)) {
        return res.status(400).json({ error: "El precio de la sesión debe ser mayor a cero" });
      }

      const now = new Date().toISOString();
      const updatedAppointment = await storage.updateAppointment(req.params.id, {
        paymentStatus: "Pagado",
        paymentMethod,
        paymentDate: now,
        paymentNotes: paymentNotes || undefined,
        amountPaid: paymentMethod === "Pro-Bono" ? 0 : (appointment.sessionPrice || 0),
      });

      res.json(updatedAppointment);
    } catch (error) {
      console.error("Error marking payment:", error);
      res.status(500).json({ error: "Error al marcar como pagado" });
    }
  });

  // Get unpaid appointments for a client
  app.get("/api/clients/:id/unpaid-appointments", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      const appointments = await storage.getAppointments(user.id);
      
      // Filter appointments for this client that are not paid
      const unpaidAppointments = appointments.filter(
        apt => apt.clientId === req.params.id && 
               apt.paymentStatus !== "Pagado" &&
               (apt.sessionPrice || 0) > 0
      );

      res.json(unpaidAppointments);
    } catch (error) {
      console.error("Error fetching unpaid appointments:", error);
      res.status(500).json({ error: "Error al obtener citas sin pagar" });
    }
  });

  // Get all clients (therapists only - super admins cannot access patient data)
  app.get("/api/clients", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Super admins cannot access therapist data (HIPAA/privacy compliance)
      if (user.role === "superadmin") {
        return res.status(403).json({ error: "Super admins cannot access therapist data" });
      }
      
      const clients = await storage.getClients(user.id);
      res.json(clients);
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ error: "Error fetching clients" });
    }
  });

  // Get client by ID
  app.get("/api/clients/:id", async (req, res) => {
    try {
      const client = await storage.getClientById(req.params.id);
      if (!client) {
        return res.status(404).json({ error: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      console.error("Error fetching client:", error);
      res.status(500).json({ error: "Error fetching client" });
    }
  });

  // Create new client
  app.post("/api/clients", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Check tier restrictions for Free tier
      if (user.subscriptionTier === "free") {
        const existingClients = await storage.getClients(user.id);
        const FREE_TIER_CLIENT_LIMIT = 5;
        
        if (existingClients.length >= FREE_TIER_CLIENT_LIMIT) {
          return res.status(403).json({ 
            error: `Has alcanzado el límite de ${FREE_TIER_CLIENT_LIMIT} clientes para el plan Gratis. Actualiza tu plan para agregar más clientes.` 
          });
        }
      }
      
      // Add therapistId from authenticated user
      const dataWithTherapistId = {
        ...req.body,
        therapistId: user.id,
      };
      
      const validatedData = insertClientSchema.parse(dataWithTherapistId);
      const client = await storage.createClient(validatedData);
      res.status(201).json(client);
    } catch (error) {
      console.error("Error creating client:", error);
      res.status(400).json({ error: "Invalid client data" });
    }
  });

  // Update client
  app.patch("/api/clients/:id", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      const validatedData = insertClientSchema.partial().parse(req.body);
      
      // Verify client belongs to therapist
      const client = await storage.getClientById(req.params.id);
      if (!client || client.therapistId !== user.id) {
        return res.status(404).json({ error: "Cliente no encontrado" });
      }
      
      const updatedClient = await storage.updateClient(req.params.id, validatedData);
      if (!updatedClient) {
        return res.status(404).json({ error: "Cliente no encontrado" });
      }
      res.json(updatedClient);
    } catch (error) {
      console.error("Error updating client:", error);
      res.status(400).json({ error: "Datos de cliente inválidos" });
    }
  });

  // Delete client
  app.delete("/api/clients/:id", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Verify client belongs to therapist
      const client = await storage.getClientById(req.params.id);
      if (!client || client.therapistId !== user.id) {
        return res.status(404).json({ error: "Cliente no encontrado" });
      }
      
      await storage.deleteClient(req.params.id);
      res.json({ message: "Cliente eliminado exitosamente" });
    } catch (error) {
      console.error("Error deleting client:", error);
      res.status(500).json({ error: "Error al eliminar cliente" });
    }
  });

  // Update user timezone
  app.patch("/api/user/timezone", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      const { timezone } = req.body;
      
      // Validate timezone is a string
      if (typeof timezone !== "string" || !timezone) {
        return res.status(400).json({ error: "Zona horaria inválida" });
      }
      
      // Update user timezone
      const updatedUser = await storage.updateUser(user.id, { timezone });
      if (!updatedUser) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating timezone:", error);
      res.status(500).json({ error: "Error al actualizar zona horaria" });
    }
  });

  // Get all session notes (therapists only - super admins cannot access patient data)
  app.get("/api/notes", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Super admins cannot access therapist data (HIPAA/privacy compliance)
      if (user.role === "superadmin") {
        return res.status(403).json({ error: "Super admins cannot access therapist data" });
      }
      
      const notes = await storage.getSessionNotes(user.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching session notes:", error);
      res.status(500).json({ error: "Error fetching session notes" });
    }
  });

  // Get session note by appointment ID
  app.get("/api/notes/appointment/:appointmentId", async (req, res) => {
    try {
      const note = await storage.getSessionNoteByAppointmentId(req.params.appointmentId);
      if (!note) {
        return res.status(404).json({ error: "Session note not found" });
      }
      res.json(note);
    } catch (error) {
      console.error("Error fetching session note:", error);
      res.status(500).json({ error: "Error fetching session note" });
    }
  });

  // Create new session note
  app.post("/api/notes", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Add therapistId from authenticated user
      const dataWithTherapistId = {
        ...req.body,
        therapistId: user.id,
      };
      
      const validatedData = insertSessionNoteSchema.parse(dataWithTherapistId);
      const note = await storage.createSessionNote(validatedData);
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating session note:", error);
      res.status(400).json({ error: "Invalid session note data" });
    }
  });

  // Update session note
  app.patch("/api/notes/:id", async (req, res) => {
    try {
      const validatedData = insertSessionNoteSchema.partial().parse(req.body);
      const note = await storage.updateSessionNote(req.params.id, validatedData);
      if (!note) {
        return res.status(404).json({ error: "Session note not found" });
      }
      res.json(note);
    } catch (error) {
      console.error("Error updating session note:", error);
      res.status(400).json({ error: "Invalid session note data" });
    }
  });

  // Get dashboard stats (therapists only - super admins have separate dashboard)
  app.get("/api/stats", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Super admins cannot access therapist data (HIPAA/privacy compliance)
      if (user.role === "superadmin") {
        return res.status(403).json({ error: "Super admins cannot access therapist data" });
      }
      
      const clients = await storage.getClients(user.id);
      const appointments = await storage.getAppointments(user.id);

      // Get current week boundaries
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      // Get month boundaries
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfMonthString = startOfMonth.toISOString().split('T')[0];

      // Calculate stats
      const activeClients = clients.length;
      
      const weekAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.date);
        return aptDate >= startOfWeek && aptDate <= endOfWeek;
      });

      // Calculate monthly income from paid appointments
      const monthlyIncome = appointments
        .filter(apt => apt.date >= startOfMonthString && apt.paymentStatus === "Pagado")
        .reduce((sum, apt) => sum + (apt.amountPaid || 0), 0);

      const stats = {
        activeClients,
        weeklyAppointments: weekAppointments.length,
        monthlyIncome,
      };

      res.json(stats);
    } catch (error) {
      console.error("Error calculating stats:", error);
      res.status(500).json({ error: "Error calculating stats" });
    }
  });

  // ============ VideoSDK Routes ============
  
  // Generate VideoSDK JWT token (for authenticated therapists)
  app.post("/api/videosdk/token", isAuthenticated, (req, res) => {
    try {
      const VIDEOSDK_API_KEY = process.env.VIDEOSDK_API_KEY;
      const VIDEOSDK_SECRET_KEY = process.env.VIDEOSDK_SECRET_KEY;
      
      if (!VIDEOSDK_API_KEY || !VIDEOSDK_SECRET_KEY) {
        return res.status(500).json({ error: "VideoSDK credentials not configured" });
      }

      const options: jwt.SignOptions = { 
        expiresIn: '24h', // 24 hours
        algorithm: 'HS256'
      };
      
      const payload = {
        apikey: VIDEOSDK_API_KEY,
        permissions: ['allow_join', 'allow_mod'],
        version: 2,
        roles: ['CRAWLER', 'RTCPEER']
      };

      // Important: Sign with SECRET_KEY, not API_KEY
      const token = jwt.sign(payload, VIDEOSDK_SECRET_KEY, options);
      res.json({ token });
    } catch (error) {
      console.error("Error generating VideoSDK token:", error);
      res.status(500).json({ error: "Error generating token" });
    }
  });

  // Generate VideoSDK JWT token (public endpoint for clients joining calls)
  app.post("/api/videosdk/token/public", (req, res) => {
    try {
      const VIDEOSDK_API_KEY = process.env.VIDEOSDK_API_KEY;
      const VIDEOSDK_SECRET_KEY = process.env.VIDEOSDK_SECRET_KEY;
      
      if (!VIDEOSDK_API_KEY || !VIDEOSDK_SECRET_KEY) {
        return res.status(500).json({ error: "VideoSDK credentials not configured" });
      }

      const options: jwt.SignOptions = { 
        expiresIn: '24h', // 24 hours
        algorithm: 'HS256'
      };
      
      const payload = {
        apikey: VIDEOSDK_API_KEY,
        permissions: ['allow_join'], // Clients can only join, not moderate
        version: 2,
        roles: ['RTCPEER'] // Only peer-to-peer, no crawler
      };

      // Important: Sign with SECRET_KEY, not API_KEY
      const token = jwt.sign(payload, VIDEOSDK_SECRET_KEY, options);
      res.json({ token });
    } catch (error) {
      console.error("Error generating public VideoSDK token:", error);
      res.status(500).json({ error: "Error generating token" });
    }
  });

  // Create VideoSDK room
  app.post("/api/videosdk/create-room", isAuthenticated, async (req, res) => {
    try {
      const VIDEOSDK_API_KEY = process.env.VIDEOSDK_API_KEY;
      const VIDEOSDK_SECRET_KEY = process.env.VIDEOSDK_SECRET_KEY;
      
      if (!VIDEOSDK_API_KEY || !VIDEOSDK_SECRET_KEY) {
        return res.status(500).json({ error: "VideoSDK credentials not configured" });
      }

      // Generate token first
      const options: jwt.SignOptions = { 
        expiresIn: '24h', // 24 hours
        algorithm: 'HS256'
      };
      
      const payload = {
        apikey: VIDEOSDK_API_KEY,
        permissions: ['allow_join', 'allow_mod'],
        version: 2,
        roles: ['CRAWLER', 'RTCPEER']
      };

      // Important: Sign with SECRET_KEY, not API_KEY
      const token = jwt.sign(payload, VIDEOSDK_SECRET_KEY, options);

      // Create room using VideoSDK API
      const response = await fetch('https://api.videosdk.live/v2/rooms', {
        method: 'POST',
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`VideoSDK API error (${response.status}):`, errorText);
        throw new Error(`VideoSDK API error: ${response.statusText}`);
      }

      const data = await response.json();
      console.log("VideoSDK room created:", data.roomId);
      res.json(data);
    } catch (error) {
      console.error("Error creating VideoSDK room:", error);
      res.status(500).json({ 
        error: "Error creating room", 
        message: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // ============ Resource Library Routes ============

  // Get all resources (filtered by user's subscription tier and isSystemWide)
  app.get("/api/resources", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // Storage layer handles filtering by tier and isSystemWide
      const accessibleResources = await storage.getResources(
        user.id,
        user.subscriptionTier || "free",
        user.role
      );
      
      res.json(accessibleResources);
    } catch (error) {
      console.error("Error fetching resources:", error);
      res.status(500).json({ error: "Error al obtener recursos" });
    }
  });

  // Get a single resource by ID
  app.get("/api/resources/:id", isAuthenticated, async (req, res) => {
    try {
      const resource = await storage.getResourceById(req.params.id);
      if (!resource) {
        return res.status(404).json({ error: "Recurso no encontrado" });
      }
      res.json(resource);
    } catch (error) {
      console.error("Error fetching resource:", error);
      res.status(500).json({ error: "Error al obtener recurso" });
    }
  });

  // ============ Therapist Balance Routes ============
  
  // Get therapist's current balance
  app.get("/api/therapist/balance", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      if (user.role !== 'therapist') {
        return res.status(403).json({ error: "Solo terapeutas pueden acceder a esta información" });
      }
      
      const balance = await storage.getTherapistBalance(user.id);
      
      // Convert cents to pesos for frontend display
      const balanceInPesos = {
        ...balance,
        availableBalance: balance.availableBalance / 100,
        totalEarned: balance.totalEarned / 100,
        totalCommission: balance.totalCommission / 100,
        totalPaidOut: balance.totalPaidOut / 100,
      };
      
      res.json(balanceInPesos);
    } catch (error) {
      console.error("Error fetching therapist balance:", error);
      res.status(500).json({ error: "Error al obtener balance" });
    }
  });

  // ============ Object Storage Routes ============
  // Reference: blueprint:javascript_object_storage

  // Get presigned URL for uploading resources
  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Error al generar URL de carga" });
    }
  });

  // Serve public resources (PDFs, audio files that everyone can access)
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "Archivo no encontrado" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error searching for public object:", error);
      return res.status(500).json({ error: "Error interno del servidor" });
    }
  });

  // Serve uploaded resource files with ACL checks
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      // For resources, we make them public so anyone can access
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Get presigned URL for file upload
  app.post("/api/object-storage/get-presigned-url", isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const url = await objectStorageService.getObjectEntityUploadURL();
      res.json({ url });
    } catch (error) {
      console.error("Error getting presigned URL:", error);
      res.status(500).json({ error: "Error al obtener URL de subida" });
    }
  });

  // Create new resource (after file upload)
  app.post("/api/resources", isAuthenticated, async (req, res) => {
    try {
      const { title, description, type, category, tier, fileUrl, durationMinutes, thumbnailUrl } = req.body;

      if (!title || !description || !type || !category || !fileUrl) {
        return res.status(400).json({ error: "Faltan campos requeridos" });
      }

      const user = req.user as User;
      const objectStorageService = new ObjectStorageService();
      
      // Set ACL policy for the uploaded file (public visibility for resources)
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        fileUrl,
        {
          owner: user.id,
          visibility: "public",
        },
      );

      // Create resource in database
      // Admin creates system-wide resources, therapists create exclusive resources (tier="basic")
      const isSystemWide = user.role === "superadmin" ? 1 : 0;
      const finalTier = user.role === "superadmin" ? (tier || "free") : "basic";
      
      const resource = await storage.createResource({
        title,
        description,
        type,
        fileUrl: objectPath,
        category,
        tier: finalTier,
        thumbnailUrl,
        durationMinutes,
        isSystemWide,
        createdById: user.id,
      });

      res.status(201).json(resource);
    } catch (error) {
      console.error("Error creating resource:", error);
      res.status(500).json({ error: "Error al crear recurso" });
    }
  });

  // Update resource
  app.patch("/api/resources/:id", isAuthenticated, async (req, res) => {
    try {
      const { title, description, type, category, tier, fileUrl, durationMinutes, thumbnailUrl } = req.body;

      const resource = await storage.getResourceById(req.params.id);
      if (!resource) {
        return res.status(404).json({ error: "Recurso no encontrado" });
      }

      // If fileUrl changed, set ACL for new file
      let finalFileUrl = resource.fileUrl;
      if (fileUrl && fileUrl !== resource.fileUrl) {
        const user = req.user as User;
        const objectStorageService = new ObjectStorageService();
        finalFileUrl = await objectStorageService.trySetObjectEntityAclPolicy(
          fileUrl,
          {
            owner: user.id,
            visibility: "public",
          },
        );
      }

      const updated = await storage.updateResource(req.params.id, {
        title: title || resource.title,
        description: description || resource.description,
        type: type || resource.type,
        fileUrl: finalFileUrl,
        category: category || resource.category,
        tier: tier || resource.tier,
        thumbnailUrl: thumbnailUrl !== undefined ? thumbnailUrl : resource.thumbnailUrl,
        durationMinutes: durationMinutes !== undefined ? durationMinutes : resource.durationMinutes,
      });

      res.json(updated);
    } catch (error) {
      console.error("Error updating resource:", error);
      res.status(500).json({ error: "Error al actualizar recurso" });
    }
  });

  // Delete resource
  app.delete("/api/resources/:id", isAuthenticated, async (req, res) => {
    try {
      const resource = await storage.getResourceById(req.params.id);
      if (!resource) {
        return res.status(404).json({ error: "Recurso no encontrado" });
      }

      await storage.deleteResource(req.params.id);
      res.json({ message: "Recurso eliminado exitosamente" });
    } catch (error) {
      console.error("Error deleting resource:", error);
      res.status(500).json({ error: "Error al eliminar recurso" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
