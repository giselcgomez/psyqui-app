import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Determine if we're connecting to Supabase (production) or Replit (development)
const isSupabase = process.env.DATABASE_URL.includes('supabase') || 
                   process.env.DATABASE_URL.includes('pooler.supabase');

console.log(`🔌 Connecting to ${isSupabase ? 'Supabase (Production)' : 'Replit (Development)'} database...`);

// Configure SSL based on database type
const sslConfig = isSupabase 
  ? { rejectUnauthorized: false } // Supabase needs this
  : process.env.NODE_ENV === 'production' ? 'require' : 'prefer';

// Use postgres-js driver for better compatibility
const client = postgres(process.env.DATABASE_URL, {
  max: 1,
  ssl: sslConfig,
  connect_timeout: 30, // Increase timeout for Supabase
  idle_timeout: 30,
  max_lifetime: 60 * 30, // 30 minutes
});

export const db = drizzle(client, { schema });
