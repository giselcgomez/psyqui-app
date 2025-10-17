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
});

export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
}).extend({
  clientPhone: z.string().regex(/^[0-9]{10}$/, "El teléfono debe tener 10 dígitos").optional().or(z.literal("")),
  locationType: z.enum(["online", "presencial"]).default("presencial"),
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
