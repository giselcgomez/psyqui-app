import { type User, type InsertUser, type Appointment, type InsertAppointment, appointments, users } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getAppointments(): Promise<Appointment[]>;
  getAppointmentById(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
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

  async initializeSampleData(): Promise<void> {
    const existingAppointments = await this.getAppointments();
    
    if (existingAppointments.length === 0) {
      const today = new Date().toISOString().split('T')[0];
      
      const sampleAppointments = [
        {
          clientName: "Ana López",
          time: "10:00 AM",
          sessionType: "Primera Vez",
          status: "Confirmada",
          date: today,
        },
        {
          clientName: "Carlos Ruiz",
          time: "14:30",
          sessionType: "Seguimiento",
          status: "Confirmada",
          date: today,
        },
        {
          clientName: "María González",
          time: "16:00",
          sessionType: "Evaluación",
          status: "Pendiente",
          date: today,
        },
        {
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
  private appointments: Map<string, Appointment>;

  constructor() {
    this.users = new Map();
    this.appointments = new Map();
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

  async getAppointments(): Promise<Appointment[]> {
    return Array.from(this.appointments.values());
  }

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    return this.appointments.get(id);
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const id = randomUUID();
    const appointment: Appointment = { ...insertAppointment, id };
    this.appointments.set(id, appointment);
    return appointment;
  }

  async initializeSampleData(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    
    const sampleAppointments: Appointment[] = [
      {
        id: "1",
        clientName: "Ana López",
        time: "10:00 AM",
        sessionType: "Primera Vez",
        status: "Confirmada",
        date: today,
      },
      {
        id: "2",
        clientName: "Carlos Ruiz",
        time: "14:30",
        sessionType: "Seguimiento",
        status: "Confirmada",
        date: today,
      },
      {
        id: "3",
        clientName: "María González",
        time: "16:00",
        sessionType: "Evaluación",
        status: "Pendiente",
        date: today,
      },
      {
        id: "4",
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
  getAppointments: async () => (await storagePromise).getAppointments(),
  getAppointmentById: async (id: string) => (await storagePromise).getAppointmentById(id),
  createAppointment: async (appointment: InsertAppointment) => (await storagePromise).createAppointment(appointment),
  initializeSampleData: async () => (await storagePromise).initializeSampleData(),
};
