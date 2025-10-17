import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Clients table
export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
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
  clientId: varchar("client_id").references(() => clients.id),
  clientName: text("client_name").notNull(), // Keeping for backward compatibility
  clientPhone: text("client_phone"), // Phone number for WhatsApp links
  time: text("time").notNull(),
  sessionType: text("session_type").notNull(), // "Primera Vez", "Seguimiento", "Evaluación"
  locationType: text("location_type").notNull().default("presencial"), // "online" | "presencial"
  status: text("status").notNull(), // "Confirmada", "Pendiente", "Por Pagar"
  date: text("date").notNull(),
  // Payment tracking fields
  paymentStatus: text("payment_status").notNull().default("Pendiente"), // "Pagado", "Pendiente", "Parcial"
  paymentMethod: text("payment_method"), // "Efectivo", "Transferencia", "Tarjeta", "OXXO", "PayPal"
  sessionPrice: integer("session_price").default(0), // Price in MXN
  amountPaid: integer("amount_paid").default(0), // Amount paid in MXN
  paymentDate: text("payment_date"), // Date when payment was made
  paymentNotes: text("payment_notes"), // Optional notes about payment
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
}).extend({
  clientPhone: z.string().regex(/^[0-9]{10}$/, "El teléfono debe tener 10 dígitos").optional().or(z.literal("")),
  locationType: z.enum(["online", "presencial"]).default("presencial"),
  paymentStatus: z.enum(["Pagado", "Pendiente", "Parcial"]).default("Pendiente"),
  paymentMethod: z.enum(["Efectivo", "Transferencia", "Tarjeta", "OXXO", "PayPal"]).optional(),
  sessionPrice: z.number().int().min(0).default(0),
  amountPaid: z.number().int().min(0).default(0),
  paymentDate: z.string().optional(),
  paymentNotes: z.string().optional(),
});

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;

// Keep existing users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Session Notes table
export const sessionNotes = pgTable("session_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  appointmentId: varchar("appointment_id").references(() => appointments.id).notNull(),
  clientId: varchar("client_id").references(() => clients.id).notNull(),
  notes: text("notes"),
  diagnosis: text("diagnosis"),
  treatmentPlan: text("treatment_plan"),
  followUpNotes: text("follow_up_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSessionNoteSchema = createInsertSchema(sessionNotes).omit({
  id: true,
  createdAt: true,
});

export type InsertSessionNote = z.infer<typeof insertSessionNoteSchema>;
export type SessionNote = typeof sessionNotes.$inferSelect;
