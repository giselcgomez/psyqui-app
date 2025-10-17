import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAppointmentSchema, insertClientSchema, insertSessionNoteSchema, insertUserSchema, type User } from "@shared/schema";
import passport from "./auth";
import { isAuthenticated, isSuperAdmin } from "./auth";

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

  // Create new therapist (super admin only)
  app.post("/api/therapists", isAuthenticated, isSuperAdmin, async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse({
        ...req.body,
        role: "therapist", // Force role to therapist
      });
      const therapist = await storage.createUser(validatedData);
      // Don't send password to client
      const { password, ...therapistWithoutPassword } = therapist;
      res.status(201).json(therapistWithoutPassword);
    } catch (error) {
      console.error("Error creating therapist:", error);
      res.status(400).json({ error: "Invalid therapist data" });
    }
  });

  // Get all appointments (filtered by therapist for non-super-admins)
  app.get("/api/appointments", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      const therapistId = user.role === "superadmin" ? undefined : user.id;
      const appointments = await storage.getAppointments(therapistId);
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
  app.post("/api/appointments", async (req, res) => {
    try {
      const validatedData = insertAppointmentSchema.parse(req.body);
      const appointment = await storage.createAppointment(validatedData);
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
      res.json(appointment);
    } catch (error) {
      console.error("Error updating appointment:", error);
      res.status(400).json({ error: "Invalid appointment data" });
    }
  });

  // Get all clients (filtered by therapist for non-super-admins)
  app.get("/api/clients", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      const therapistId = user.role === "superadmin" ? undefined : user.id;
      const clients = await storage.getClients(therapistId);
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
  app.post("/api/clients", async (req, res) => {
    try {
      const validatedData = insertClientSchema.parse(req.body);
      const client = await storage.createClient(validatedData);
      res.status(201).json(client);
    } catch (error) {
      console.error("Error creating client:", error);
      res.status(400).json({ error: "Invalid client data" });
    }
  });

  // Update client
  app.patch("/api/clients/:id", async (req, res) => {
    try {
      const validatedData = insertClientSchema.partial().parse(req.body);
      const client = await storage.updateClient(req.params.id, validatedData);
      if (!client) {
        return res.status(404).json({ error: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      console.error("Error updating client:", error);
      res.status(400).json({ error: "Invalid client data" });
    }
  });

  // Get all session notes (filtered by therapist for non-super-admins)
  app.get("/api/notes", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      const therapistId = user.role === "superadmin" ? undefined : user.id;
      const notes = await storage.getSessionNotes(therapistId);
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
  app.post("/api/notes", async (req, res) => {
    try {
      const validatedData = insertSessionNoteSchema.parse(req.body);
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

  // Get dashboard stats (filtered by therapist for non-super-admins)
  app.get("/api/stats", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      const therapistId = user.role === "superadmin" ? undefined : user.id;
      const clients = await storage.getClients(therapistId);
      const appointments = await storage.getAppointments(therapistId);

      // Get current week boundaries
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      // Calculate stats
      const activeClients = clients.length;
      
      const weekAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.date);
        return aptDate >= startOfWeek && aptDate <= endOfWeek;
      });

      const stats = {
        activeClients,
        weeklyAppointments: weekAppointments.length,
        monthlyIncome: 0, // Will be calculated from invoices when implemented
      };

      res.json(stats);
    } catch (error) {
      console.error("Error calculating stats:", error);
      res.status(500).json({ error: "Error calculating stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
