#!/bin/bash

# ESS Portal PostgreSQL Database Setup Script
# This script sets up the PostgreSQL database for the ESS Portal

set -e

echo "🚀 ESS Portal PostgreSQL Database Setup"
echo "========================================"

# Configuration
DB_NAME="ess_app"
DB_USER="ess_user"
DB_PASSWORD="EssPortal@123"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    print_error "PostgreSQL is not installed. Please install PostgreSQL first."
    echo "Ubuntu/Debian: sudo apt install postgresql postgresql-contrib"
    echo "macOS: brew install postgresql"
    echo "Windows: Download from https://www.postgresql.org/download/"
    exit 1
fi

print_status "PostgreSQL is installed"

# Check if PostgreSQL service is running
if ! sudo systemctl is-active --quiet postgresql 2>/dev/null && ! brew services list | grep postgresql | grep started &>/dev/null; then
    print_warning "PostgreSQL service is not running. Attempting to start..."
    if command -v systemctl &> /dev/null; then
        sudo systemctl start postgresql
    elif command -v brew &> /dev/null; then
        brew services start postgresql
    fi
fi

print_status "Creating database and user..."

# Create database and user
sudo -u postgres psql -c "CREATE DATABASE $DB_NAME;" 2>/dev/null || print_warning "Database $DB_NAME may already exist"
sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';" 2>/dev/null || print_warning "User $DB_USER may already exist"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
sudo -u postgres psql -c "GRANT ALL ON SCHEMA public TO $DB_USER;" -d $DB_NAME

print_status "Database and user created successfully"

# Run schema if files exist
if [ -f "docs/database_schema.sql" ]; then
    print_status "Running database schema..."
    PGPASSWORD=$DB_PASSWORD psql -U $DB_USER -d $DB_NAME -f docs/database_schema.sql
    print_status "Schema applied successfully"
else
    print_warning "Schema file not found at docs/database_schema.sql"
fi

if [ -f "docs/seed_data.sql" ]; then
    print_status "Running seed data..."
    PGPASSWORD=$DB_PASSWORD psql -U $DB_USER -d $DB_NAME -f docs/seed_data.sql
    print_status "Seed data applied successfully"
else
    print_warning "Seed data file not found at docs/seed_data.sql"
fi

# Update .env file if it exists
if [ -f "backend/.env" ]; then
    print_status "Updating backend/.env file..."
    sed -i.bak "s/DB_NAME=.*/DB_NAME=$DB_NAME/" backend/.env
    sed -i.bak "s/DB_USER=.*/DB_USER=$DB_USER/" backend/.env
    sed -i.bak "s/DB_PASSWORD=.*/DB_PASSWORD=$DB_PASSWORD/" backend/.env
    sed -i.bak "s|DATABASE_URL=.*|DATABASE_URL=postgresql://$DB_USER:$DB_PASSWORD@127.0.0.1:5432/$DB_NAME|" backend/.env
    print_status ".env file updated"
fi

echo ""
print_status "✅ PostgreSQL database setup complete!"
echo ""
echo "Database Configuration:"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo "  Password: $DB_PASSWORD"
echo "  Host: localhost (127.0.0.1)"
echo "  Port: 5432"
echo ""
echo "Connection URL:"
echo "  postgresql://$DB_USER:$DB_PASSWORD@127.0.0.1:5432/$DB_NAME"
echo ""
print_status "You can now start the backend server with: cd backend && npm run dev"