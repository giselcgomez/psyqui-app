import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Clients table
export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  therapistId: varchar("therapist_id").references(() => users.id).notNull(), // Multi-tenant isolation
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  dateOfBirth: text("date_of_birth"),
  address: text("address"),
  emergencyContact: text("emergency_contact"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
});

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

// Appointments table
export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  therapistId: varchar("therapist_id").references(() => users.id).notNull(), // Multi-tenant isolation
  clientId: varchar("client_id").references(() => clients.id, { onDelete: 'cascade' }),
  clientName: text("client_name").notNull(), // Keeping for backward compatibility
  clientPhone: text("client_phone"), // Phone number for WhatsApp links
  time: text("time").notNull(),
  sessionType: text("session_type").notNull(), // "Primera Vez", "Seguimiento", "Evaluación"
  locationType: text("location_type").notNull().default("presencial"), // "online" | "presencial"
  status: text("status").notNull(), // "Confirmada", "Pendiente", "Por Pagar"
  date: text("date").notNull(),
  // Payment tracking fields
  paymentStatus: text("payment_status").notNull().default("Pendiente"), // "Pagado", "Pendiente", "Parcial"
  paymentMethod: text("payment_method"), // "Efectivo", "Transferencia", "Stripe", "Pro-Bono"
  sessionPrice: integer("session_price").default(0), // Price in MXN
  amountPaid: integer("amount_paid").default(0), // Amount paid in MXN
  paymentDate: text("payment_date"), // Date when payment was made
  paymentNotes: text("payment_notes"), // Optional notes about payment
  // Stripe integration fields
  stripePaymentLink: text("stripe_payment_link"), // Stripe Payment Link URL
  stripePaymentId: text("stripe_payment_id"), // Stripe Payment Intent ID
  stripePaidAt: timestamp("stripe_paid_at"), // When payment was completed via Stripe
});

// Backend validation schema (includes therapistId)
export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
}).extend({
  therapistId: z.string().optional(), // Optional - backend will inject from session
  clientPhone: z.string().optional().refine(
    (val) => !val || /^\+?[0-9]{10,15}$/.test(val),
    { message: "Formato de teléfono inválido" }
  ),
  locationType: z.enum(["online", "presencial"]).default("presencial"),
  paymentStatus: z.enum(["Pagado", "Pendiente", "Parcial"]).default("Pendiente"),
  paymentMethod: z.enum(["Efectivo", "Transferencia", "Stripe", "Pro-Bono"]).optional(),
  sessionPrice: z.number().int().min(0).default(0),
  amountPaid: z.number().int().min(0).default(0),
  paymentDate: z.string().optional(),
  paymentNotes: z.string().optional(),
  stripePaymentLink: z.string().optional(),
  stripePaymentId: z.string().optional(),
});

// Frontend form schema (without therapistId for react-hook-form)
export const appointmentFormSchema = insertAppointmentSchema.omit({
  therapistId: true,
});

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type AppointmentFormData = z.infer<typeof appointmentFormSchema>;
export type Appointment = typeof appointments.$inferSelect;

// Users table - supports both super admin and therapists
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("therapist"), // "superadmin" | "therapist"
  fullName: text("full_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  isActive: integer("is_active").notNull().default(1), // 1 = active, 0 = inactive
  
  // Invitation system fields
  invitationToken: text("invitation_token"), // Unique token for invitation link
  invitationStatus: text("invitation_status").default("pending"), // "pending", "accepted", "expired"
  invitationExpiresAt: timestamp("invitation_expires_at"), // Expiry date for invitation
  
  // Subscription/tier fields
  subscriptionTier: text("subscription_tier").default("free"), // "free", "basic", "pro", "enterprise"
  subscriptionStatus: text("subscription_status").default("trial"), // "trial", "active", "cancelled", "suspended"
  billingDate: text("billing_date"), // Next billing date
  trialEndsAt: timestamp("trial_ends_at"), // Trial expiration date
  
  // Stripe integration fields (per-therapist)
  stripeSecretKey: text("stripe_secret_key"), // Therapist's Stripe secret key
  stripePublishableKey: text("stripe_publishable_key"), // Therapist's Stripe publishable key
  
  // Password reset fields
  resetPasswordToken: text("reset_password_token"), // Token for password reset
  resetPasswordExpires: timestamp("reset_password_expires"), // Expiry for reset token
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
}).extend({
  password: z.string().min(6).optional(), // Optional for invitation system (set on first login)
  role: z.enum(["superadmin", "therapist"]).default("therapist"),
  isActive: z.number().int().min(0).max(1).default(1),
  invitationStatus: z.enum(["pending", "accepted", "expired"]).default("pending").optional(),
  subscriptionTier: z.enum(["free", "basic", "pro", "enterprise"]).default("free").optional(),
  subscriptionStatus: z.enum(["trial", "active", "cancelled", "suspended"]).default("trial").optional(),
  stripeSecretKey: z.string().optional(),
  stripePublishableKey: z.string().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Session Notes table
export const sessionNotes = pgTable("session_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  therapistId: varchar("therapist_id").references(() => users.id).notNull(), // Multi-tenant isolation
  appointmentId: varchar("appointment_id").references(() => appointments.id).notNull(),
  clientId: varchar("client_id").references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  notes: text("notes"),
  diagnosis: text("diagnosis"),
  treatmentPlan: text("treatment_plan"),
  followUpNotes: text("follow_up_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Backend validation schema (includes therapistId)
export const insertSessionNoteSchema = createInsertSchema(sessionNotes).omit({
  id: true,
  createdAt: true,
}).extend({
  therapistId: z.string().optional(), // Optional - backend will inject from session
});

// Frontend form schema (without therapistId for react-hook-form)
export const sessionNoteFormSchema = insertSessionNoteSchema.omit({
  therapistId: true,
});

export type InsertSessionNote = z.infer<typeof insertSessionNoteSchema>;
export type SessionNoteFormData = z.infer<typeof sessionNoteFormSchema>;
export type SessionNote = typeof sessionNotes.$inferSelect;

// Session Transcriptions table - For video call AI transcription (Pro/Enterprise tiers)
export const sessionTranscriptions = pgTable("session_transcriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  therapistId: varchar("therapist_id").references(() => users.id).notNull(), // Multi-tenant isolation
  appointmentId: varchar("appointment_id").references(() => appointments.id).notNull(),
  clientId: varchar("client_id").references(() => clients.id, { onDelete: 'cascade' }).notNull(),
  meetingId: text("meeting_id"), // VideoSDK meeting/room ID
  transcriptionText: text("transcription_text"), // Full transcription of the session
  aiSummary: text("ai_summary"), // AI-generated summary of the session
  keyInsights: text("key_insights").array(), // Array of key insights extracted by AI
  sentiment: text("sentiment"), // Overall sentiment: "positive", "neutral", "negative"
  duration: integer("duration"), // Duration of the session in minutes
  processingStatus: text("processing_status").notNull().default("pending"), // "pending", "processing", "completed", "failed"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSessionTranscriptionSchema = createInsertSchema(sessionTranscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  therapistId: z.string().optional(), // Optional - backend will inject from session
  processingStatus: z.enum(["pending", "processing", "completed", "failed"]).default("pending"),
  sentiment: z.enum(["positive", "neutral", "negative"]).optional(),
  keyInsights: z.array(z.string()).optional(),
});

export type InsertSessionTranscription = z.infer<typeof insertSessionTranscriptionSchema>;
export type SessionTranscription = typeof sessionTranscriptions.$inferSelect;

// Resources table - PDF guides and meditation files for client support
export const resources = pgTable("resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(), // "pdf", "audio", "video"
  fileUrl: text("file_url").notNull(), // URL to the resource file
  category: text("category").notNull(), // "respiracion", "meditacion", "ejercicios", "psicoeducacion"
  tier: text("tier").notNull().default("free"), // "free", "basic", "pro" - which tier has access
  thumbnailUrl: text("thumbnail_url"), // Optional thumbnail image
  durationMinutes: integer("duration_minutes"), // For audio/video resources
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertResourceSchema = createInsertSchema(resources).omit({
  id: true,
  createdAt: true,
}).extend({
  type: z.enum(["pdf", "audio", "video"]),
  category: z.enum(["respiracion", "meditacion", "ejercicios", "psicoeducacion", "otros"]),
  tier: z.enum(["free", "basic", "pro"]).default("free"),
  durationMinutes: z.number().int().positive().optional(),
});

export type InsertResource = z.infer<typeof insertResourceSchema>;
export type Resource = typeof resources.$inferSelect;
