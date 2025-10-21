# Database Sync Workflow: Development → Production

## Overview

Psyqui uses **two separate databases**:
- **Development**: Replit PostgreSQL (`helium`) - managed automatically by Drizzle
- **Production**: Supabase PostgreSQL (`psyquidb`) - requires manual schema updates

## When to Sync

Sync your databases whenever you:
- ✅ Add new tables to `shared/schema.ts`
- ✅ Add new columns to existing tables
- ✅ Change column types or constraints
- ✅ Add indexes or foreign keys

## Step-by-Step Sync Process

### 1. Make Changes in Development

Edit `shared/schema.ts` with your new tables/columns:

```typescript
// Example: Adding a new column
export const appointments = pgTable("appointments", {
  // ... existing columns ...
  newColumn: text("new_column"), // ← Your new column
});
```

### 2. Test in Development

The development database (Replit PostgreSQL) updates automatically on restart. Test your changes:

```bash
# Development server restarts automatically
# Check logs for: ✓ Connected to database
```

### 3. Update Supabase Schema

**Option A: Run the Complete Schema** (safest for major changes)

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project: **psyqui**
3. Click **SQL Editor** in the left sidebar
4. Copy the entire contents of `supabase-schema.sql`
5. Paste and click **Run**

**Option B: Add Only New Columns** (for small changes)

1. Go to Supabase SQL Editor
2. Run SQL for just your new column:

```sql
-- Example: Adding a single column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS new_column TEXT;
```

### 4. Verify Schema Match

Run this verification query in Supabase SQL Editor:

```sql
-- Check appointments table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
ORDER BY ordinal_position;
```

Compare the output with your `shared/schema.ts` to ensure they match.

### 5. Republish Production

After updating Supabase schema:

1. Click **Publish** in Replit
2. Wait for deployment to complete
3. Check production logs for: `✓ Connected to Supabase database`
4. Verify your data persists after republish

## Common Schema Changes

### Adding a New Table

```sql
-- Template for new table
CREATE TABLE IF NOT EXISTS new_table (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid()::text,
  therapist_id VARCHAR NOT NULL REFERENCES users(id),
  -- ... your columns ...
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_new_table_therapist_id 
ON new_table(therapist_id);
```

### Adding a New Column

```sql
-- Safe column addition (won't error if exists)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='table_name' AND column_name='new_column'
    ) THEN
        ALTER TABLE table_name ADD COLUMN new_column TEXT;
    END IF;
END $$;
```

### Adding Foreign Key Constraints

```sql
-- Add foreign key with CASCADE delete
ALTER TABLE child_table
ADD CONSTRAINT fk_parent 
FOREIGN KEY (parent_id) 
REFERENCES parent_table(id) 
ON DELETE CASCADE;
```

## Troubleshooting

### Production Shows: "❌ Database connection failed"

**Cause**: Schema mismatch between development and Supabase

**Fix**: 
1. Check the error message for missing column name
2. Add that column in Supabase SQL Editor
3. Republish

### Data Disappearing After Republish

**Cause**: Production falling back to in-memory storage

**Fix**:
1. Verify Supabase schema matches `shared/schema.ts`
2. Check DATABASE_URL secret is set correctly
3. Republish after schema fix

### Column Already Exists Error

**Cause**: Running schema script multiple times

**Fix**: Use `IF NOT EXISTS` in all CREATE/ALTER statements (already included in `supabase-schema.sql`)

## Best Practices

1. ✅ **Always test in development first** before updating production
2. ✅ **Use IF NOT EXISTS** in SQL scripts to avoid errors
3. ✅ **Add indexes** for columns used in WHERE/JOIN clauses
4. ✅ **Use CASCADE delete** for child records (appointments, session_notes tied to clients)
5. ✅ **Document changes** in replit.md Recent Changes section
6. ⚠️ **Never delete columns in production** without backing up data first
7. ⚠️ **Test with demo data** before using with real client data

## Quick Reference

| Action | Development | Production (Supabase) |
|--------|-------------|----------------------|
| Add table | Edit `schema.ts` | Run `supabase-schema.sql` |
| Add column | Edit `schema.ts` | Run `ALTER TABLE` in SQL Editor |
| Test changes | Auto-restarts | Must republish |
| View data | Execute SQL tool | Supabase Table Editor |
| Rollback | Replit checkpoints | Supabase Time Travel (paid) |

## Emergency Rollback

If production breaks after a schema change:

1. Click **View Checkpoints** in Replit chat
2. Restore to checkpoint before schema change
3. Fix schema mismatch in Supabase
4. Re-apply changes carefully

---

**Last Updated**: October 21, 2025  
**Database Version**: PostgreSQL 14 (Supabase) / PostgreSQL 16 (Replit)
