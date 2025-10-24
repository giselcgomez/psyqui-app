import { type User, type InsertUser, type Appointment, type InsertAppointment, type Client, type InsertClient, type SessionNote, type InsertSessionNote, type Resource, type InsertResource, type TherapistBalance, type InsertTherapistBalance, type NotificationLog, type InsertNotificationLog, appointments, users, clients, sessionNotes, resources, therapistBalances, notificationsLog } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByInvitationToken(token: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByResetToken(token: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  getAllTherapists(): Promise<User[]>;
  
  getClients(therapistId?: string): Promise<Client[]>;
  getClientById(id: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: string): Promise<void>;
  
  getAppointments(therapistId?: string): Promise<Appointment[]>;
  getAppointmentById(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
  deleteAppointment(id: string): Promise<boolean>;
  
  getSessionNotes(therapistId?: string): Promise<SessionNote[]>;
  getSessionNoteByAppointmentId(appointmentId: string): Promise<SessionNote | undefined>;
  createSessionNote(note: InsertSessionNote): Promise<SessionNote>;
  updateSessionNote(id: string, note: Partial<InsertSessionNote>): Promise<SessionNote | undefined>;
  
  getResources(userId: string, userTier: string, userRole: string): Promise<Resource[]>;
  getResourceById(id: string): Promise<Resource | undefined>;
  createResource(resource: InsertResource): Promise<Resource>;
  updateResource(id: string, resource: Partial<InsertResource>): Promise<Resource | undefined>;
  deleteResource(id: string): Promise<void>;
  
  getTherapistBalance(therapistId: string): Promise<TherapistBalance>;
  updateTherapistBalance(therapistId: string, balance: Partial<InsertTherapistBalance>): Promise<TherapistBalance>;
  
  createNotificationLog(log: InsertNotificationLog): Promise<NotificationLog>;
  getNotificationLogsByAppointmentId(appointmentId: string): Promise<NotificationLog[]>;
  
  initializeSampleData(): Promise<void>;
}

class DbStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async getUserByInvitationToken(token: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.invitationToken, token)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.resetPasswordToken, token)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    console.log(`📝 Storage.updateUser called for user ${id}`);
    console.log(`   Fields to update:`, Object.keys(userData));
    try {
      const result = await db.update(users).set(userData).where(eq(users.id, id)).returning();
      console.log(`   Database update ${result.length > 0 ? '✅ successful' : '❌ failed - no rows returned'}`);
      return result[0];
    } catch (error) {
      console.error(`   ❌ Database error in updateUser:`, error);
      throw error;
    }
  }

  async getAllTherapists(): Promise<User[]> {
    const result = await db.select().from(users).where(eq(users.role, "therapist"));
    return result;
  }

  async getClients(therapistId?: string): Promise<Client[]> {
    if (therapistId) {
      return await db.select().from(clients).where(eq(clients.therapistId, therapistId));
    }
    return await db.select().from(clients);
  }

  async getClientById(id: string): Promise<Client | undefined> {
    const result = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
    return result[0];
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const result = await db.insert(clients).values(insertClient).returning();
    return result[0];
  }

  async updateClient(id: string, clientData: Partial<InsertClient>): Promise<Client | undefined> {
    const result = await db.update(clients).set(clientData).where(eq(clients.id, id)).returning();
    return result[0];
  }

  async deleteClient(id: string): Promise<void> {
    // First, get the client to find their name
    const client = await this.getClientById(id);
    
    if (client) {
      // Delete appointments by clientName (for old appointments without clientId)
      // Note: Appointments with clientId will be cascade-deleted automatically by DB
      await db.delete(appointments).where(
        and(
          eq(appointments.clientName, client.name),
          eq(appointments.therapistId, client.therapistId)
        )
      );
      
      // Delete session notes for this client
      await db.delete(sessionNotes).where(eq(sessionNotes.clientId, id));
    }
    
    // Finally, delete the client (cascade will handle appointments with clientId)
    await db.delete(clients).where(eq(clients.id, id));
  }

  async getAppointments(therapistId?: string): Promise<Appointment[]> {
    if (therapistId) {
      return await db.select().from(appointments).where(eq(appointments.therapistId, therapistId));
    }
    return await db.select().from(appointments);
  }

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    const result = await db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
    return result[0];
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const result = await db.insert(appointments).values(insertAppointment).returning();
    return result[0];
  }

  async updateAppointment(id: string, appointmentData: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const result = await db.update(appointments).set(appointmentData).where(eq(appointments.id, id)).returning();
    return result[0];
  }

  async deleteAppointment(id: string): Promise<boolean> {
    const result = await db.delete(appointments).where(eq(appointments.id, id)).returning();
    return result.length > 0;
  }

  async getSessionNotes(therapistId?: string): Promise<SessionNote[]> {
    if (therapistId) {
      return await db.select().from(sessionNotes).where(eq(sessionNotes.therapistId, therapistId));
    }
    return await db.select().from(sessionNotes);
  }

  async getSessionNoteByAppointmentId(appointmentId: string): Promise<SessionNote | undefined> {
    const result = await db.select().from(sessionNotes).where(eq(sessionNotes.appointmentId, appointmentId)).limit(1);
    return result[0];
  }

  async createSessionNote(insertNote: InsertSessionNote): Promise<SessionNote> {
    const result = await db.insert(sessionNotes).values(insertNote).returning();
    return result[0];
  }

  async updateSessionNote(id: string, noteData: Partial<InsertSessionNote>): Promise<SessionNote | undefined> {
    const result = await db.update(sessionNotes).set(noteData).where(eq(sessionNotes.id, id)).returning();
    return result[0];
  }

  async getResources(userId: string, userTier: string, userRole: string): Promise<Resource[]> {
    // Super admin sees all resources
    if (userRole === "superadmin") {
      return await db.select().from(resources).orderBy(desc(resources.createdAt));
    }
    
    // Therapists see:
    // 1. System-wide resources matching their tier (free <= basic <= pro)
    // 2. Their own exclusive resources (isSystemWide = 0)
    const tierHierarchy: { [key: string]: string[] } = {
      free: ["free"],
      basic: ["free", "basic"],
      pro: ["free", "basic", "pro"],
    };
    
    const accessibleTiers = tierHierarchy[userTier] || ["free"];
    
    const result = await db.select().from(resources).where(
      or(
        // System-wide resources matching tier
        and(
          eq(resources.isSystemWide, 1),
          inArray(resources.tier, accessibleTiers)
        ),
        // User's own exclusive resources
        and(
          eq(resources.isSystemWide, 0),
          eq(resources.createdById, userId)
        )
      )
    ).orderBy(desc(resources.createdAt));
    
    return result;
  }

  async getResourceById(id: string): Promise<Resource | undefined> {
    const result = await db.select().from(resources).where(eq(resources.id, id)).limit(1);
    return result[0];
  }

  async createResource(insertResource: InsertResource): Promise<Resource> {
    const result = await db.insert(resources).values(insertResource).returning();
    return result[0];
  }

  async updateResource(id: string, resourceData: Partial<InsertResource>): Promise<Resource | undefined> {
    const result = await db.update(resources).set(resourceData).where(eq(resources.id, id)).returning();
    return result[0];
  }

  async deleteResource(id: string): Promise<void> {
    await db.delete(resources).where(eq(resources.id, id));
  }

  async getTherapistBalance(therapistId: string): Promise<TherapistBalance> {
    const result = await db.select().from(therapistBalances).where(eq(therapistBalances.therapistId, therapistId)).limit(1);
    
    // If balance doesn't exist, create one with zeros
    if (!result[0]) {
      const newBalance = await db.insert(therapistBalances).values({
        therapistId,
        availableBalance: 0,
        totalEarned: 0,
        totalCommission: 0,
        totalWithdrawn: 0,
      }).returning();
      return newBalance[0];
    }
    
    return result[0];
  }

  async updateTherapistBalance(therapistId: string, balanceData: Partial<InsertTherapistBalance>): Promise<TherapistBalance> {
    const result = await db.update(therapistBalances)
      .set(balanceData)
      .where(eq(therapistBalances.therapistId, therapistId))
      .returning();
    return result[0];
  }

  async createNotificationLog(insertLog: InsertNotificationLog): Promise<NotificationLog> {
    const result = await db.insert(notificationsLog).values(insertLog).returning();
    return result[0];
  }

  async getNotificationLogsByAppointmentId(appointmentId: string): Promise<NotificationLog[]> {
    const result = await db.select().from(notificationsLog).where(eq(notificationsLog.appointmentId, appointmentId));
    return result;
  }

  async initializeSampleData(): Promise<void> {
    // Check for demo therapist specifically
    const demoTherapist = await db.select().from(users).where(eq(users.username, "terapeuta1")).limit(1);
    const allUsers = await db.select().from(users);
    const allClients = await db.select().from(clients);
    
    console.log(`🔍 Database Status Check:`);
    console.log(`   - Total users: ${allUsers.length}`);
    console.log(`   - Total clients: ${allClients.length}`);
    console.log(`   - Demo therapist exists: ${demoTherapist.length > 0}`);
    console.log(`   - Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   - Database URL: ${process.env.DATABASE_URL ? process.env.DATABASE_URL.substring(0, 50) + '...' : 'NOT SET'}`);
    
    // Only initialize if completely empty (no users at all)
    const existingUsers = await db.select().from(users).limit(1);
    
    if (existingUsers.length === 0) {
      console.log('⚠️  Empty database detected - initializing sample data...');
      const today = new Date().toISOString().split('T')[0];
      
      // Create default super admin
      const superAdmin = await this.createUser({
        username: "admin",
        password: "admin123", // In production, this should be hashed
        role: "superadmin",
        fullName: "Super Administrador",
        email: "admin@mental-health.mx",
        phone: "+52 55 0000 0000",
        isActive: 1,
      });

      // Create demo therapist with Basic subscription tier (has video access)
      const demoTherapist = await this.createUser({
        username: "terapeuta1",
        password: "demo123", // In production, this should be hashed
        role: "therapist",
        fullName: "Dra. Laura Mendoza",
        email: "laura.mendoza@mental-health.mx",
        phone: "+52 55 1111 2222",
        isActive: 1,
        subscriptionTier: "basic", // Basic tier includes video calls
        subscriptionStatus: "active",
      });

      // Create sample clients for demo therapist
      const sampleClients = [
        {
          therapistId: demoTherapist.id,
          name: "Ana López",
          email: "ana.lopez@email.com",
          phone: "+52 55 1234 5678",
          dateOfBirth: "1985-03-15",
          address: "Av. Insurgentes Sur 1234, CDMX",
          emergencyContact: "Juan López - +52 55 8765 4321",
          notes: "Primera sesión - Ansiedad laboral",
        },
        {
          therapistId: demoTherapist.id,
          name: "Carlos Ruiz",
          email: "carlos.ruiz@email.com",
          phone: "+52 55 2345 6789",
          dateOfBirth: "1978-07-22",
          address: "Calle Reforma 567, CDMX",
          emergencyContact: "María Ruiz - +52 55 9876 5432",
          notes: "Seguimiento de depresión",
        },
        {
          therapistId: demoTherapist.id,
          name: "María González",
          email: "maria.gonzalez@email.com",
          phone: "+52 55 3456 7890",
          dateOfBirth: "1992-11-08",
          address: "Col. Condesa, CDMX",
          emergencyContact: "Pedro González - +52 55 6543 2109",
          notes: "Evaluación inicial solicitada",
        },
        {
          therapistId: demoTherapist.id,
          name: "José Hernández",
          email: "jose.hernandez@email.com",
          phone: "+52 55 4567 8901",
          dateOfBirth: "1988-05-30",
          address: "Col. Roma Norte, CDMX",
          emergencyContact: "Laura Hernández - +52 55 5432 1098",
          notes: "Terapia de pareja",
        },
      ];

      const createdClients = [];
      for (const clientData of sampleClients) {
        const client = await this.createClient(clientData);
        createdClients.push(client);
      }

      // Create sample appointments linked to clients for demo therapist
      const sampleAppointments = [
        {
          therapistId: demoTherapist.id,
          clientId: createdClients[0].id,
          clientName: "Ana López",
          clientPhone: "5512345678",
          time: "10:00 AM",
          sessionType: "Primera Vez",
          locationType: "presencial" as const,
          status: "Confirmada",
          date: today,
          paymentStatus: "Pagado" as const,
          paymentMethod: "Efectivo" as const,
          sessionPrice: 800,
          amountPaid: 800,
          paymentDate: today,
        },
        {
          therapistId: demoTherapist.id,
          clientId: createdClients[1].id,
          clientName: "Carlos Ruiz",
          clientPhone: "5523456789",
          time: "14:30",
          sessionType: "Seguimiento",
          locationType: "online" as const,
          status: "Confirmada",
          date: today,
          paymentStatus: "Pagado" as const,
          paymentMethod: "Transferencia" as const,
          sessionPrice: 800,
          amountPaid: 800,
          paymentDate: today,
        },
        {
          therapistId: demoTherapist.id,
          clientId: createdClients[2].id,
          clientName: "María González",
          clientPhone: "5534567890",
          time: "16:00",
          sessionType: "Evaluación",
          locationType: "presencial" as const,
          status: "Pendiente",
          date: today,
          paymentStatus: "Pendiente" as const,
          sessionPrice: 800,
          amountPaid: 0,
        },
        {
          therapistId: demoTherapist.id,
          clientId: createdClients[3].id,
          clientName: "José Hernández",
          clientPhone: "5545678901",
          time: "18:00",
          sessionType: "Seguimiento",
          locationType: "presencial" as const,
          status: "Por Pagar",
          date: today,
          paymentStatus: "Parcial" as const,
          paymentMethod: "Tarjeta" as const,
          sessionPrice: 800,
          amountPaid: 400,
          paymentDate: today,
        },
      ];

      for (const appointment of sampleAppointments) {
        await this.createAppointment(appointment);
      }

      // Create sample resources for the library (created by admin, so system-wide)
      const adminUser = await this.getUserByUsername("admin");
      const sampleResources = [
        {
          title: "Ejercicio de Respiración 4-7-8",
          description: "Técnica de respiración profunda para reducir ansiedad y promover la relajación. Ideal para usar antes de dormir o en momentos de estrés.",
          type: "pdf" as const,
          fileUrl: "https://example.com/resources/respiracion-4-7-8.pdf",
          category: "respiracion" as const,
          tier: "free" as const,
          isSystemWide: 1,
          createdById: adminUser!.id,
        },
        {
          title: "Registro de Pensamientos Automáticos",
          description: "Hoja de trabajo para identificar y cuestionar pensamientos automáticos negativos. Herramienta fundamental de la terapia cognitivo-conductual.",
          type: "pdf" as const,
          fileUrl: "https://example.com/resources/registro-pensamientos.pdf",
          category: "ejercicios" as const,
          tier: "free" as const,
          isSystemWide: 1,
          createdById: adminUser!.id,
        },
        {
          title: "Meditación Guiada: Escaneo Corporal",
          description: "Meditación de 10 minutos para conectar con el cuerpo y liberar tensiones. Narrada en español con música relajante de fondo.",
          type: "audio" as const,
          fileUrl: "https://example.com/resources/escaneo-corporal.mp3",
          category: "meditacion" as const,
          tier: "free" as const,
          durationMinutes: 10,
          isSystemWide: 1,
          createdById: adminUser!.id,
        },
        {
          title: "Entendiendo la Ansiedad",
          description: "Guía psicoeducativa que explica qué es la ansiedad, sus síntomas y estrategias de manejo. Lenguaje claro y accesible.",
          type: "pdf" as const,
          fileUrl: "https://example.com/resources/entendiendo-ansiedad.pdf",
          category: "psicoeducacion" as const,
          tier: "basic" as const,
          isSystemWide: 1,
          createdById: adminUser!.id,
        },
        {
          title: "Meditación para Dormir Mejor",
          description: "Meditación de 15 minutos diseñada para facilitar el sueño. Incluye visualizaciones y ejercicios de relajación progresiva.",
          type: "audio" as const,
          fileUrl: "https://example.com/resources/dormir-mejor.mp3",
          category: "meditacion" as const,
          tier: "basic" as const,
          durationMinutes: 15,
          isSystemWide: 1,
          createdById: adminUser!.id,
        },
        {
          title: "Plan de Prevención de Recaídas",
          description: "Herramienta para identificar señales de alarma y crear un plan de acción personalizado. Para uso en terapia avanzada.",
          type: "pdf" as const,
          fileUrl: "https://example.com/resources/prevencion-recaidas.pdf",
          category: "ejercicios" as const,
          tier: "pro" as const,
          isSystemWide: 1,
          createdById: adminUser!.id,
        },
      ];

      for (const resource of sampleResources) {
        await this.createResource(resource);
      }
      console.log('✅ Sample data initialization complete');
    } else {
      // Database has users - check if demo therapist exists and fix if needed
      if (demoTherapist.length === 0) {
        console.log('⚠️  Demo therapist missing - creating it now...');
        await this.createUser({
          username: "terapeuta1",
          password: "demo123",
          role: "therapist",
          fullName: "Dra. Laura Mendoza",
          email: "laura.mendoza@mental-health.mx",
          phone: "+52 55 1111 2222",
          isActive: 1,
          subscriptionTier: "basic",
          subscriptionStatus: "active",
        });
        console.log('✅ Demo therapist created');
      } else {
        // Demo therapist exists - ensure password and name are correct
        const therapist = demoTherapist[0];
        if (therapist.password !== "demo123" || therapist.fullName !== "Dra. Laura Mendoza") {
          console.log('⚠️  Demo therapist credentials need update - fixing...');
          await this.updateUser(therapist.id, {
            password: "demo123",
            fullName: "Dra. Laura Mendoza",
          });
          console.log('✅ Demo therapist credentials updated');
        } else {
          console.log('✅ Demo therapist already exists with correct credentials');
        }
      }
    }
  }
}

class MemStorage implements IStorage {
  private users: Map<string, User>;
  private clients: Map<string, Client>;
  private appointments: Map<string, Appointment>;
  private notes: Map<string, SessionNote>;
  private resources: Map<string, Resource>;

  constructor() {
    this.users = new Map();
    this.clients = new Map();
    this.appointments = new Map();
    this.notes = new Map();
    this.resources = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async getUserByInvitationToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.invitationToken === token,
    );
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.resetPasswordToken === token,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser,
      id,
      password: insertUser.password ?? '',
      email: insertUser.email ?? null,
      phone: insertUser.phone ?? null,
      invitationToken: insertUser.invitationToken ?? null,
      invitationStatus: insertUser.invitationStatus ?? null,
      invitationExpiresAt: insertUser.invitationExpiresAt ?? null,
      subscriptionTier: insertUser.subscriptionTier ?? null,
      subscriptionStatus: insertUser.subscriptionStatus ?? null,
      billingDate: insertUser.billingDate ?? null,
      trialEndsAt: insertUser.trialEndsAt ?? null,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    const existing = this.users.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...userData };
    this.users.set(id, updated);
    return updated;
  }

  async getAllTherapists(): Promise<User[]> {
    return Array.from(this.users.values()).filter(user => user.role === "therapist");
  }

  async getClients(therapistId?: string): Promise<Client[]> {
    const allClients = Array.from(this.clients.values());
    if (therapistId) {
      return allClients.filter(client => client.therapistId === therapistId);
    }
    return allClients;
  }

  async getClientById(id: string): Promise<Client | undefined> {
    return this.clients.get(id);
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const id = randomUUID();
    const client: Client = { 
      ...insertClient, 
      id, 
      createdAt: new Date(),
      email: insertClient.email ?? null,
      phone: insertClient.phone ?? null,
      dateOfBirth: insertClient.dateOfBirth ?? null,
      address: insertClient.address ?? null,
      emergencyContact: insertClient.emergencyContact ?? null,
      notes: insertClient.notes ?? null,
    };
    this.clients.set(id, client);
    return client;
  }

  async updateClient(id: string, clientData: Partial<InsertClient>): Promise<Client | undefined> {
    const existing = this.clients.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...clientData };
    this.clients.set(id, updated);
    return updated;
  }

  async deleteClient(id: string): Promise<void> {
    this.clients.delete(id);
    // Also delete related appointments and session notes
    const relatedAppointments = Array.from(this.appointments.values()).filter(apt => apt.clientId === id);
    for (const apt of relatedAppointments) {
      this.appointments.delete(apt.id);
    }
    const relatedNotes = Array.from(this.notes.values()).filter(note => note.clientId === id);
    for (const note of relatedNotes) {
      this.notes.delete(note.id);
    }
  }

  async getAppointments(therapistId?: string): Promise<Appointment[]> {
    const allAppointments = Array.from(this.appointments.values());
    if (therapistId) {
      return allAppointments.filter(apt => apt.therapistId === therapistId);
    }
    return allAppointments;
  }

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    return this.appointments.get(id);
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const id = randomUUID();
    const appointment: Appointment = { 
      ...insertAppointment, 
      id, 
      clientId: insertAppointment.clientId || null,
      clientPhone: insertAppointment.clientPhone || null,
      paymentStatus: insertAppointment.paymentStatus || "Pendiente",
      paymentMethod: insertAppointment.paymentMethod || null,
      sessionPrice: insertAppointment.sessionPrice || 0,
      amountPaid: insertAppointment.amountPaid || 0,
      paymentDate: insertAppointment.paymentDate || null,
      paymentNotes: insertAppointment.paymentNotes || null,
    };
    this.appointments.set(id, appointment);
    return appointment;
  }

  async updateAppointment(id: string, appointmentData: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const existing = this.appointments.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...appointmentData };
    this.appointments.set(id, updated);
    return updated;
  }

  async deleteAppointment(id: string): Promise<boolean> {
    return this.appointments.delete(id);
  }

  async getSessionNotes(therapistId?: string): Promise<SessionNote[]> {
    const allNotes = Array.from(this.notes.values());
    if (therapistId) {
      return allNotes.filter(note => note.therapistId === therapistId);
    }
    return allNotes;
  }

  async getSessionNoteByAppointmentId(appointmentId: string): Promise<SessionNote | undefined> {
    return Array.from(this.notes.values()).find(note => note.appointmentId === appointmentId);
  }

  async createSessionNote(insertNote: InsertSessionNote): Promise<SessionNote> {
    const id = randomUUID();
    const note: SessionNote = { 
      ...insertNote, 
      id, 
      createdAt: new Date(),
      notes: insertNote.notes ?? null,
      diagnosis: insertNote.diagnosis ?? null,
      treatmentPlan: insertNote.treatmentPlan ?? null,
      followUpNotes: insertNote.followUpNotes ?? null,
    };
    this.notes.set(id, note);
    return note;
  }

  async updateSessionNote(id: string, noteData: Partial<InsertSessionNote>): Promise<SessionNote | undefined> {
    const existing = this.notes.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...noteData };
    this.notes.set(id, updated);
    return updated;
  }

  async getResources(userId: string, userTier: string, userRole: string): Promise<Resource[]> {
    const allResources = Array.from(this.resources.values());
    
    // Super admin sees all resources
    if (userRole === "superadmin") {
      return allResources.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    
    // Tier hierarchy
    const tierHierarchy: { [key: string]: string[] } = {
      free: ["free"],
      basic: ["free", "basic"],
      pro: ["free", "basic", "pro"],
    };
    
    const accessibleTiers = tierHierarchy[userTier] || ["free"];
    
    // Filter: system-wide matching tier OR user's own exclusive resources
    const filtered = allResources.filter(resource => {
      const isSystemWide = resource.isSystemWide === 1;
      const isOwnResource = resource.createdById === userId && resource.isSystemWide === 0;
      const matchesTier = accessibleTiers.includes(resource.tier);
      
      return (isSystemWide && matchesTier) || isOwnResource;
    });
    
    return filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getResourceById(id: string): Promise<Resource | undefined> {
    return this.resources.get(id);
  }

  async createResource(insertResource: InsertResource): Promise<Resource> {
    const id = randomUUID();
    const resource: Resource = {
      ...insertResource,
      id,
      thumbnailUrl: insertResource.thumbnailUrl ?? null,
      durationMinutes: insertResource.durationMinutes ?? null,
      isSystemWide: insertResource.isSystemWide ?? 0,
      createdById: insertResource.createdById!,
      createdAt: new Date(),
    };
    this.resources.set(id, resource);
    return resource;
  }

  async updateResource(id: string, resourceData: Partial<InsertResource>): Promise<Resource | undefined> {
    const existing = this.resources.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...resourceData };
    this.resources.set(id, updated);
    return updated;
  }

  async deleteResource(id: string): Promise<void> {
    this.resources.delete(id);
  }

  private balances = new Map<string, TherapistBalance>();

  async getTherapistBalance(therapistId: string): Promise<TherapistBalance> {
    let balance = this.balances.get(therapistId);
    
    // If balance doesn't exist, create one with zeros
    if (!balance) {
      balance = {
        id: randomUUID(),
        therapistId,
        availableBalance: 0,
        totalEarned: 0,
        totalCommission: 0,
        totalPaidOut: 0,
        lastPayoutDate: null,
        updatedAt: new Date(),
      };
      this.balances.set(therapistId, balance);
    }
    
    return balance;
  }

  async updateTherapistBalance(therapistId: string, balanceData: Partial<InsertTherapistBalance>): Promise<TherapistBalance> {
    const balance = await this.getTherapistBalance(therapistId);
    const updated = {
      ...balance,
      ...balanceData,
      updatedAt: new Date(),
    };
    this.balances.set(therapistId, updated);
    return updated;
  }

  private notificationLogs = new Map<string, NotificationLog>();

  async createNotificationLog(insertLog: InsertNotificationLog): Promise<NotificationLog> {
    const log: NotificationLog = {
      id: randomUUID(),
      ...insertLog,
      sentAt: new Date(),
    };
    this.notificationLogs.set(log.id, log);
    return log;
  }

  async getNotificationLogsByAppointmentId(appointmentId: string): Promise<NotificationLog[]> {
    return Array.from(this.notificationLogs.values()).filter(log => log.appointmentId === appointmentId);
  }

  async initializeSampleData(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    
    // Create default super admin
    const adminUser = await this.createUser({
      username: "admin",
      password: "admin123",
      role: "superadmin",
      fullName: "Super Administrador",
      email: "admin@mental-health.mx",
      phone: "+52 55 0000 0000",
      isActive: 1,
    });

    // Create demo therapist with Basic subscription tier (has video access)
    const demoTherapist = await this.createUser({
      username: "terapeuta1",
      password: "demo123",
      role: "therapist",
      fullName: "Dra. Laura Mendoza",
      email: "laura.mendoza@mental-health.mx",
      phone: "+52 55 1111 2222",
      isActive: 1,
      subscriptionTier: "basic", // Basic tier includes video calls
      subscriptionStatus: "active",
    });
    
    const sampleClients: Client[] = [
      {
        id: "c1",
        therapistId: demoTherapist.id,
        name: "Ana López",
        email: "ana.lopez@email.com",
        phone: "+52 55 1234 5678",
        dateOfBirth: "1985-03-15",
        address: "Av. Insurgentes Sur 1234, CDMX",
        emergencyContact: "Juan López - +52 55 8765 4321",
        notes: "Primera sesión - Ansiedad laboral",
        createdAt: new Date(),
      },
      {
        id: "c2",
        therapistId: demoTherapist.id,
        name: "Carlos Ruiz",
        email: "carlos.ruiz@email.com",
        phone: "+52 55 2345 6789",
        dateOfBirth: "1978-07-22",
        address: "Calle Reforma 567, CDMX",
        emergencyContact: "María Ruiz - +52 55 9876 5432",
        notes: "Seguimiento de depresión",
        createdAt: new Date(),
      },
      {
        id: "c3",
        therapistId: demoTherapist.id,
        name: "María González",
        email: "maria.gonzalez@email.com",
        phone: "+52 55 3456 7890",
        dateOfBirth: "1992-11-08",
        address: "Col. Condesa, CDMX",
        emergencyContact: "Pedro González - +52 55 6543 2109",
        notes: "Evaluación inicial solicitada",
        createdAt: new Date(),
      },
      {
        id: "c4",
        therapistId: demoTherapist.id,
        name: "José Hernández",
        email: "jose.hernandez@email.com",
        phone: "+52 55 4567 8901",
        dateOfBirth: "1988-05-30",
        address: "Col. Roma Norte, CDMX",
        emergencyContact: "Laura Hernández - +52 55 5432 1098",
        notes: "Terapia de pareja",
        createdAt: new Date(),
      },
    ];

    sampleClients.forEach(client => {
      this.clients.set(client.id, client);
    });

    const sampleAppointments: Appointment[] = [
      {
        id: "1",
        therapistId: demoTherapist.id,
        clientId: "c1",
        clientName: "Ana López",
        clientPhone: "5512345678",
        time: "10:00",
        sessionType: "Primera Vez",
        locationType: "presencial",
        status: "Confirmada",
        date: today,
        paymentStatus: "Pagado",
        paymentMethod: "Efectivo",
        sessionPrice: 800,
        amountPaid: 800,
        paymentDate: today,
        paymentNotes: null,
        stripePaymentLink: null,
        stripePaymentId: null,
        stripePaidAt: null,
        stripeAccountType: null,
        commissionAmount: 0,
        therapistNetAmount: 0,
      },
      {
        id: "2",
        therapistId: demoTherapist.id,
        clientId: "c2",
        clientName: "Carlos Ruiz",
        clientPhone: "5523456789",
        time: "14:30",
        sessionType: "Seguimiento",
        locationType: "online",
        status: "Confirmada",
        date: today,
        paymentStatus: "Pagado",
        paymentMethod: "Transferencia",
        sessionPrice: 800,
        amountPaid: 800,
        paymentDate: today,
        paymentNotes: null,
        stripePaymentLink: null,
        stripePaymentId: null,
        stripePaidAt: null,
        stripeAccountType: null,
        commissionAmount: 0,
        therapistNetAmount: 0,
      },
      {
        id: "3",
        therapistId: demoTherapist.id,
        clientId: "c3",
        clientName: "María González",
        clientPhone: "5534567890",
        time: "16:00",
        sessionType: "Evaluación",
        locationType: "presencial",
        status: "Pendiente",
        date: today,
        paymentStatus: "Pendiente",
        paymentMethod: null,
        sessionPrice: 800,
        amountPaid: 0,
        paymentDate: null,
        paymentNotes: null,
        stripePaymentLink: null,
        stripePaymentId: null,
        stripePaidAt: null,
        stripeAccountType: null,
        commissionAmount: 0,
        therapistNetAmount: 0,
      },
      {
        id: "4",
        therapistId: demoTherapist.id,
        clientId: "c4",
        clientName: "José Hernández",
        clientPhone: "5545678901",
        time: "18:00",
        sessionType: "Seguimiento",
        locationType: "presencial",
        status: "Por Pagar",
        date: today,
        paymentStatus: "Parcial",
        paymentMethod: "Tarjeta",
        sessionPrice: 800,
        amountPaid: 400,
        paymentDate: today,
        paymentNotes: null,
        stripePaymentLink: null,
        stripePaymentId: null,
        stripePaidAt: null,
        stripeAccountType: null,
        commissionAmount: 0,
        therapistNetAmount: 0,
      },
    ];

    sampleAppointments.forEach(apt => {
      this.appointments.set(apt.id, apt);
    });

    // Create sample resources for the library (created by admin, so system-wide)
    const sampleResources = [
      await this.createResource({
        title: "Ejercicio de Respiración 4-7-8",
        description: "Técnica de respiración profunda para reducir ansiedad y promover la relajación. Ideal para usar antes de dormir o en momentos de estrés.",
        type: "pdf",
        fileUrl: "https://example.com/resources/respiracion-4-7-8.pdf",
        category: "respiracion",
        tier: "free",
        isSystemWide: 1,
        createdById: adminUser.id,  // adminUser is defined above in this function
      }),
      await this.createResource({
        title: "Registro de Pensamientos Automáticos",
        description: "Hoja de trabajo para identificar y cuestionar pensamientos automáticos negativos. Herramienta fundamental de la terapia cognitivo-conductual.",
        type: "pdf",
        fileUrl: "https://example.com/resources/registro-pensamientos.pdf",
        category: "ejercicios",
        tier: "free",
        isSystemWide: 1,
        createdById: adminUser.id,
      }),
      await this.createResource({
        title: "Meditación Guiada: Escaneo Corporal",
        description: "Meditación de 10 minutos para conectar con el cuerpo y liberar tensiones. Narrada en español con música relajante de fondo.",
        type: "audio",
        fileUrl: "https://example.com/resources/escaneo-corporal.mp3",
        category: "meditacion",
        tier: "free",
        durationMinutes: 10,
        isSystemWide: 1,
        createdById: adminUser.id,
      }),
      await this.createResource({
        title: "Entendiendo la Ansiedad",
        description: "Guía psicoeducativa que explica qué es la ansiedad, sus síntomas y estrategias de manejo. Lenguaje claro y accesible.",
        type: "pdf",
        fileUrl: "https://example.com/resources/entendiendo-ansiedad.pdf",
        category: "psicoeducacion",
        tier: "basic",
        isSystemWide: 1,
        createdById: adminUser.id,
      }),
      await this.createResource({
        title: "Meditación para Dormir Mejor",
        description: "Meditación de 15 minutos diseñada para facilitar el sueño. Incluye visualizaciones y ejercicios de relajación progresiva.",
        type: "audio",
        fileUrl: "https://example.com/resources/dormir-mejor.mp3",
        category: "meditacion",
        tier: "basic",
        durationMinutes: 15,
        isSystemWide: 1,
        createdById: adminUser.id,
      }),
      await this.createResource({
        title: "Plan de Prevención de Recaídas",
        description: "Herramienta para identificar señales de alarma y crear un plan de acción personalizado. Para uso en terapia avanzada.",
        type: "pdf",
        fileUrl: "https://example.com/resources/prevencion-recaidas.pdf",
        category: "ejercicios",
        tier: "pro",
        isSystemWide: 1,
        createdById: adminUser.id,
      }),
    ];
  }
}

// Try to use database storage, fall back to memory storage if database connection fails
async function createStorage(): Promise<IStorage> {
  try {
    const dbStorage = new DbStorage();
    // Test database connection
    await dbStorage.getAppointments();
    console.log("✓ Connected to Supabase database");
    return dbStorage;
  } catch (error) {
    console.error("❌ Database connection failed, using in-memory storage");
    console.error("   Error details:", error instanceof Error ? error.message : String(error));
    console.error("   DATABASE_URL is", process.env.DATABASE_URL ? "configured" : "MISSING");
    if (error instanceof Error && error.stack) {
      console.error("   Stack trace:", error.stack.split('\n').slice(0, 3).join('\n'));
    }
    console.warn("   ⚠️ To use Supabase in production:");
    console.warn("      1. Go to your Supabase dashboard");
    console.warn("      2. Click 'Connect' → 'Transaction pooler'");
    console.warn("      3. Copy the connection string and set it as DATABASE_URL secret");
    console.warn("      4. Make sure to replace [YOUR-PASSWORD] with your actual database password");
    const memStorage = new MemStorage();
    await memStorage.initializeSampleData();
    return memStorage;
  }
}

export const storagePromise = createStorage();

export const storage = {
  getUser: async (id: string) => (await storagePromise).getUser(id),
  getUserByUsername: async (username: string) => (await storagePromise).getUserByUsername(username),
  getUserByInvitationToken: async (token: string) => (await storagePromise).getUserByInvitationToken(token),
  getUserByEmail: async (email: string) => (await storagePromise).getUserByEmail(email),
  getUserByResetToken: async (token: string) => (await storagePromise).getUserByResetToken(token),
  createUser: async (user: InsertUser) => (await storagePromise).createUser(user),
  updateUser: async (id: string, user: Partial<InsertUser>) => (await storagePromise).updateUser(id, user),
  getAllTherapists: async () => (await storagePromise).getAllTherapists(),
  getClients: async (therapistId?: string) => (await storagePromise).getClients(therapistId),
  getClientById: async (id: string) => (await storagePromise).getClientById(id),
  createClient: async (client: InsertClient) => (await storagePromise).createClient(client),
  updateClient: async (id: string, client: Partial<InsertClient>) => (await storagePromise).updateClient(id, client),
  deleteClient: async (id: string) => (await storagePromise).deleteClient(id),
  getAppointments: async (therapistId?: string) => (await storagePromise).getAppointments(therapistId),
  getAppointmentById: async (id: string) => (await storagePromise).getAppointmentById(id),
  createAppointment: async (appointment: InsertAppointment) => (await storagePromise).createAppointment(appointment),
  updateAppointment: async (id: string, appointment: Partial<InsertAppointment>) => (await storagePromise).updateAppointment(id, appointment),
  deleteAppointment: async (id: string) => (await storagePromise).deleteAppointment(id),
  getSessionNotes: async (therapistId?: string) => (await storagePromise).getSessionNotes(therapistId),
  getSessionNoteByAppointmentId: async (appointmentId: string) => (await storagePromise).getSessionNoteByAppointmentId(appointmentId),
  createSessionNote: async (note: InsertSessionNote) => (await storagePromise).createSessionNote(note),
  updateSessionNote: async (id: string, note: Partial<InsertSessionNote>) => (await storagePromise).updateSessionNote(id, note),
  getResources: async (userId: string, userTier: string, userRole: string) => (await storagePromise).getResources(userId, userTier, userRole),
  getResourceById: async (id: string) => (await storagePromise).getResourceById(id),
  createResource: async (resource: InsertResource) => (await storagePromise).createResource(resource),
  updateResource: async (id: string, resource: Partial<InsertResource>) => (await storagePromise).updateResource(id, resource),
  deleteResource: async (id: string) => (await storagePromise).deleteResource(id),
  getTherapistBalance: async (therapistId: string) => (await storagePromise).getTherapistBalance(therapistId),
  updateTherapistBalance: async (therapistId: string, balance: Partial<InsertTherapistBalance>) => (await storagePromise).updateTherapistBalance(therapistId, balance),
  createNotificationLog: async (log: InsertNotificationLog) => (await storagePromise).createNotificationLog(log),
  getNotificationLogsByAppointmentId: async (appointmentId: string) => (await storagePromise).getNotificationLogsByAppointmentId(appointmentId),
  initializeSampleData: async () => (await storagePromise).initializeSampleData(),
};
