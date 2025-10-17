import { db } from "./db";
import { appointments } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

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

  // Check if appointments already exist
  const existingAppointments = await db.select().from(appointments);
  
  if (existingAppointments.length === 0) {
    await db.insert(appointments).values(sampleAppointments);
    console.log("Sample appointments inserted successfully!");
  } else {
    console.log("Database already has appointments, skipping seed.");
  }

  console.log("Seeding complete!");
}

seed()
  .catch((error) => {
    console.error("Error seeding database:", error);
    process.exit(1);
  })
  .then(() => {
    process.exit(0);
  });
