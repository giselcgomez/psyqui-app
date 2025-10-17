import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAppointmentSchema, insertClientSchema, insertSessionNoteSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize sample data on startup
  try {
    await storage.initializeSampleData();
  } catch (error) {
    console.error("Error initializing sample data:", error);
  }

  // Get all appointments
  app.get("/api/appointments", async (req, res) => {
    try {
      const appointments = await storage.getAppointments();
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

  // Get all clients
  app.get("/api/clients", async (req, res) => {
    try {
      const clients = await storage.getClients();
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

  // Get all session notes
  app.get("/api/notes", async (req, res) => {
    try {
      const notes = await storage.getSessionNotes();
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

  // Get dashboard stats
  app.get("/api/stats", async (req, res) => {
    try {
      const clients = await storage.getClients();
      const appointments = await storage.getAppointments();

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
