import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.SUPABASE_URL!);

async function init() {
  try {
    console.log('Creando usuarios...');
    
    // Create super admin
    await sql`
      INSERT INTO users (id, username, password, full_name, email, phone, role, is_active, subscription_tier, subscription_status, trial_ends_at, billing_date, invitation_token, invitation_status, invitation_expires_at)
      VALUES (gen_random_uuid(), 'admin', 'admin123', 'Super Admin', 'admin@psyqui.app', NULL, 'superadmin', 1, 'enterprise', 'active', NULL, NOW()::text, NULL, NULL, NULL)
      ON CONFLICT (username) DO NOTHING
    `;
    
    // Create demo therapist
    const therapist = await sql`
      INSERT INTO users (id, username, password, full_name, email, phone, role, is_active, subscription_tier, subscription_status, trial_ends_at, billing_date, invitation_token, invitation_status, invitation_expires_at)
      VALUES (gen_random_uuid(), 'terapeuta1', 'demo123', 'Dr. García', 'garcia@psyqui.app', '5555555555', 'therapist', 1, 'free', 'trial', NOW() + INTERVAL '7 days', NOW()::text, NULL, 'accepted', NULL)
      ON CONFLICT (username) DO UPDATE SET subscription_tier = 'free', trial_ends_at = NOW() + INTERVAL '7 days'
      RETURNING id
    `;
    
    const therapistId = therapist[0]?.id || (await sql`SELECT id FROM users WHERE username = 'terapeuta1'`)[0].id;
    
    console.log('Creando clientes...');
    const clients = await sql`
      INSERT INTO clients (id, therapist_id, name, phone, email, notes)
      VALUES 
        (gen_random_uuid(), ${therapistId}, 'María López', '5512345678', 'maria@email.com', 'Ansiedad leve'),
        (gen_random_uuid(), ${therapistId}, 'Carlos Rodríguez', '5523456789', 'carlos@email.com', 'Depresión moderada'),
        (gen_random_uuid(), ${therapistId}, 'Ana Martínez', '5534567890', 'ana@email.com', 'Trastorno adaptativo'),
        (gen_random_uuid(), ${therapistId}, 'José Hernández', '5545678901', 'jose@email.com', 'Ansiedad generalizada')
      ON CONFLICT DO NOTHING
      RETURNING id, name, phone
    `;
    
    console.log('Creando citas...');
    for (let i = 0; i < clients.length && i < 4; i++) {
      const client = clients[i];
      const times = ['10:00', '12:00', '14:00', '16:00'];
      const sessionTypes = ['Evaluación', 'Seguimiento', 'Terapia Cognitiva', 'Sesión Individual'];
      const locationTypes = ['presencial', 'online', 'presencial', 'presencial'];
      const statuses = ['Confirmado', 'Confirmado', 'Pendiente', 'Confirmado'];
      const paymentStatuses = ['Pagado', 'Pendiente', 'Pendiente', 'Parcial'];
      const paymentMethods = ['Efectivo', null, null, 'Tarjeta'];
      const amountsPaid = [800, 0, 0, 400];
      
      await sql`
        INSERT INTO appointments (id, therapist_id, client_id, client_name, client_phone, time, date, session_type, location_type, status, payment_status, payment_method, session_price, amount_paid, payment_date, payment_notes)
        VALUES (
          gen_random_uuid(), 
          ${therapistId}, 
          ${client.id}, 
          ${client.name}, 
          ${client.phone}, 
          ${times[i]}, 
          CURRENT_DATE::text, 
          ${sessionTypes[i]}, 
          ${locationTypes[i]}, 
          ${statuses[i]}, 
          ${paymentStatuses[i]}, 
          ${paymentMethods[i]}, 
          800, 
          ${amountsPaid[i]}, 
          ${i === 0 || i === 3 ? 'CURRENT_DATE::text' : null}, 
          NULL
        )
      `;
    }
    
    console.log('✅ Base de datos inicializada exitosamente');
    console.log('   - Usuario admin: admin/admin123');
    console.log('   - Usuario terapeuta: terapeuta1/demo123');
    console.log('   - 4 clientes creados');
    console.log('   - 4 citas creadas para hoy');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

init().then(() => process.exit(0));
