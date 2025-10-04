# PostgreSQL Setup Instructions for ESS Portal

## Complete Setup Steps

### 1. Grant Database Permissions

You need to run these commands as the postgres superuser:

```bash
# Switch to postgres user
sudo -u postgres psql

# In PostgreSQL shell, run these commands:
GRANT ALL PRIVILEGES ON DATABASE ess_app TO rohit;
\c ess_app
GRANT ALL PRIVILEGES ON SCHEMA public TO rohit;
GRANT CREATE ON SCHEMA public TO rohit;
GRANT USAGE ON SCHEMA public TO rohit;
\q
```

### 2. Run Database Schema

After granting permissions:

```bash
cd /home/rohit/Public/intmavens/ess/backend
PGPASSWORD='Rohit@123' psql -U rohit -d ess_app -f database/schema.sql
```

### 3. Test Connection

```bash
node test-connection.js
```

### 4. Start the Application

```bash
npm run dev
```

## Alternative: Use postgres superuser

If you prefer to use the postgres superuser, update the `.env` file:

```env
DB_USER=postgres
DB_PASSWORD=<postgres_user_password>
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/ess_app
```

Then run the schema setup:
```bash
sudo -u postgres psql -d ess_app -f database/schema.sql
```

## Migration Summary

✅ **Completed Tasks:**
1. Replaced mysql2 with pg driver
2. Updated database configuration for PostgreSQL
3. Updated environment files
4. Converted all SQL schemas from MySQL to PostgreSQL syntax
5. Updated all model queries to use PostgreSQL parameter binding ($1, $2, etc.)
6. Added PostgreSQL-specific features (SERIAL, ENUMs, triggers)

⏳ **Remaining:** Database setup with proper permissions

Once PostgreSQL permissions are set up correctly, the migration will be complete and the application will run on PostgreSQL instead of MySQL.