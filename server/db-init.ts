import { db } from "./db";
import { sql } from "drizzle-orm";
import { resources } from "@shared/schema";

export async function ensureResourcesTable() {
  try {
    // Create resources table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS resources (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR NOT NULL,
        description TEXT NOT NULL,
        type VARCHAR NOT NULL CHECK (type IN ('pdf', 'audio')),
        file_url VARCHAR NOT NULL,
        category VARCHAR NOT NULL CHECK (category IN ('respiracion', 'meditacion', 'ejercicios', 'psicoeducacion')),
        tier VARCHAR NOT NULL CHECK (tier IN ('free', 'basic', 'pro')),
        thumbnail_url VARCHAR,
        duration_minutes INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Check if we need to add sample resources
    const existingResources = await db.select().from(resources).limit(1);

    if (existingResources.length === 0) {
      // Add sample resources
      await db.execute(sql`
        INSERT INTO resources (title, description, type, file_url, category, tier, duration_minutes) VALUES
        ('Ejercicio de Respiración 4-7-8', 'Técnica de respiración profunda para reducir ansiedad y promover la relajación. Ideal para usar antes de dormir o en momentos de estrés.', 'pdf', 'https://example.com/resources/respiracion-4-7-8.pdf', 'respiracion', 'free', NULL),
        ('Registro de Pensamientos Automáticos', 'Hoja de trabajo para identificar y cuestionar pensamientos automáticos negativos. Herramienta fundamental de la terapia cognitivo-conductual.', 'pdf', 'https://example.com/resources/registro-pensamientos.pdf', 'ejercicios', 'free', NULL),
        ('Meditación Guiada: Escaneo Corporal', 'Meditación de 10 minutos para conectar con el cuerpo y liberar tensiones. Narrada en español con música relajante de fondo.', 'audio', 'https://example.com/resources/escaneo-corporal.mp3', 'meditacion', 'free', 10),
        ('Entendiendo la Ansiedad', 'Guía psicoeducativa que explica qué es la ansiedad, sus síntomas y estrategias de manejo. Lenguaje claro y accesible.', 'pdf', 'https://example.com/resources/entendiendo-ansiedad.pdf', 'psicoeducacion', 'basic', NULL),
        ('Meditación para Dormir Mejor', 'Meditación de 15 minutos diseñada para facilitar el sueño. Incluye visualizaciones y ejercicios de relajación progresiva.', 'audio', 'https://example.com/resources/dormir-mejor.mp3', 'meditacion', 'basic', 15),
        ('Plan de Prevención de Recaídas', 'Herramienta para identificar señales de alarma y crear un plan de acción personalizado. Para uso en terapia avanzada.', 'pdf', 'https://example.com/resources/prevencion-recaidas.pdf', 'ejercicios', 'pro', NULL);
      `);
      console.log('✓ Sample resources added to database');
    }
    
    console.log('✓ Resources table ready');
  } catch (error) {
    console.error('Error ensuring resources table:', error);
    // Don't throw - let the app continue even if this fails
  }
}
