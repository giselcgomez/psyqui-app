import { type User, type InsertUser, type Appointment, type InsertAppointment, type Client, type InsertClient, type SessionNote, type InsertSessionNote, appointments, users, clients, sessionNotes } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getClients(): Promise<Client[]>;
  getClientById(id: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined>;
  
  getAppointments(): Promise<Appointment[]>;
  getAppointmentById(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  
  getSessionNotes(): Promise<SessionNote[]>;
  getSessionNoteByAppointmentId(appointmentId: string): Promise<SessionNote | undefined>;
  createSessionNote(note: InsertSessionNote): Promise<SessionNote>;
  updateSessionNote(id: string, note: Partial<InsertSessionNote>): Promise<SessionNote | undefined>;
  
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

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async getClients(): Promise<Client[]> {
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

  async getAppointments(): Promise<Appointment[]> {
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

  async getSessionNotes(): Promise<SessionNote[]> {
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

  async initializeSampleData(): Promise<void> {
    const existingClients = await this.getClients();
    
    if (existingClients.length === 0) {
      const today = new Date().toISOString().split('T')[0];
      
      // Create sample clients first
      const sampleClients = [
        {
          name: "Ana López",
          email: "ana.lopez@email.com",
          phone: "+52 55 1234 5678",
          dateOfBirth: "1985-03-15",
          address: "Av. Insurgentes Sur 1234, CDMX",
          emergencyContact: "Juan López - +52 55 8765 4321",
          notes: "Primera sesión - Ansiedad laboral",
        },
        {
          name: "Carlos Ruiz",
          email: "carlos.ruiz@email.com",
          phone: "+52 55 2345 6789",
          dateOfBirth: "1978-07-22",
          address: "Calle Reforma 567, CDMX",
          emergencyContact: "María Ruiz - +52 55 9876 5432",
          notes: "Seguimiento de depresión",
        },
        {
          name: "María González",
          email: "maria.gonzalez@email.com",
          phone: "+52 55 3456 7890",
          dateOfBirth: "1992-11-08",
          address: "Col. Condesa, CDMX",
          emergencyContact: "Pedro González - +52 55 6543 2109",
          notes: "Evaluación inicial solicitada",
        },
        {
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

      // Create sample appointments linked to clients
      const sampleAppointments = [
        {
          clientId: createdClients[0].id,
          clientName: "Ana López",
          time: "10:00 AM",
          sessionType: "Primera Vez",
          status: "Confirmada",
          date: today,
        },
        {
          clientId: createdClients[1].id,
          clientName: "Carlos Ruiz",
          time: "14:30",
          sessionType: "Seguimiento",
          status: "Confirmada",
          date: today,
        },
        {
          clientId: createdClients[2].id,
          clientName: "María González",
          time: "16:00",
          sessionType: "Evaluación",
          status: "Pendiente",
          date: today,
        },
        {
          clientId: createdClients[3].id,
          clientName: "José Hernández",
          time: "18:00",
          sessionType: "Seguimiento",
          status: "Por Pagar",
          date: today,
        },
      ];

      for (const appointment of sampleAppointments) {
        await this.createAppointment(appointment);
      }
    }
  }
}

class MemStorage implements IStorage {
  private users: Map<string, User>;
  private clients: Map<string, Client>;
  private appointments: Map<string, Appointment>;
  private notes: Map<string, SessionNote>;

  constructor() {
    this.users = new Map();
    this.clients = new Map();
    this.appointments = new Map();
    this.notes = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getClients(): Promise<Client[]> {
    return Array.from(this.clients.values());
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

  async getAppointments(): Promise<Appointment[]> {
    return Array.from(this.appointments.values());
  }

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    return this.appointments.get(id);
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const id = randomUUID();
    const appointment: Appointment = { ...insertAppointment, id, clientId: insertAppointment.clientId || null };
    this.appointments.set(id, appointment);
    return appointment;
  }

  async getSessionNotes(): Promise<SessionNote[]> {
    return Array.from(this.notes.values());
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

  async initializeSampleData(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    
    const sampleClients: Client[] = [
      {
        id: "c1",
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
        clientId: "c1",
        clientName: "Ana López",
        time: "10:00 AM",
        sessionType: "Primera Vez",
        status: "Confirmada",
        date: today,
      },
      {
        id: "2",
        clientId: "c2",
        clientName: "Carlos Ruiz",
        time: "14:30",
        sessionType: "Seguimiento",
        status: "Confirmada",
        date: today,
      },
      {
        id: "3",
        clientId: "c3",
        clientName: "María González",
        time: "16:00",
        sessionType: "Evaluación",
        status: "Pendiente",
        date: today,
      },
      {
        id: "4",
        clientId: "c4",
        clientName: "José Hernández",
        time: "18:00",
        sessionType: "Seguimiento",
        status: "Por Pagar",
        date: today,
      },
    ];

    sampleAppointments.forEach(apt => {
      this.appointments.set(apt.id, apt);
    });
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
    console.warn("⚠ Database connection failed, using in-memory storage:", error instanceof Error ? error.message : error);
    console.warn("  To use Supabase, please ensure DATABASE_URL is configured correctly with SSL settings");
    const memStorage = new MemStorage();
    await memStorage.initializeSampleData();
    return memStorage;
  }
}

export const storagePromise = createStorage();

export const storage = {
  getUser: async (id: string) => (await storagePromise).getUser(id),
  getUserByUsername: async (username: string) => (await storagePromise).getUserByUsername(username),
  createUser: async (user: InsertUser) => (await storagePromise).createUser(user),
  getClients: async () => (await storagePromise).getClients(),
  getClientById: async (id: string) => (await storagePromise).getClientById(id),
  createClient: async (client: InsertClient) => (await storagePromise).createClient(client),
  updateClient: async (id: string, client: Partial<InsertClient>) => (await storagePromise).updateClient(id, client),
  getAppointments: async () => (await storagePromise).getAppointments(),
  getAppointmentById: async (id: string) => (await storagePromise).getAppointmentById(id),
  createAppointment: async (appointment: InsertAppointment) => (await storagePromise).createAppointment(appointment),
  getSessionNotes: async () => (await storagePromise).getSessionNotes(),
  getSessionNoteByAppointmentId: async (appointmentId: string) => (await storagePromise).getSessionNoteByAppointmentId(appointmentId),
  createSessionNote: async (note: InsertSessionNote) => (await storagePromise).createSessionNote(note),
  updateSessionNote: async (id: string, note: Partial<InsertSessionNote>) => (await storagePromise).updateSessionNote(id, note),
  initializeSampleData: async () => (await storagePromise).initializeSampleData(),
};
