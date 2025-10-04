#!/bin/bash

echo "🔧 Setting up MySQL for ESS Portal..."

# Kill any existing background processes
echo "📋 Stopping any running servers..."
pkill -f "npm run dev" 2>/dev/null || true
pkill -f "nodemon" 2>/dev/null || true

# MySQL setup
echo "🗄️ Setting up MySQL user and permissions..."
mysql -u root -p'Rohit@123' <<EOF
-- Clean up existing users
DROP USER IF EXISTS 'ess_user'@'localhost';
DROP USER IF EXISTS 'ess_user'@'127.0.0.1';
DROP USER IF EXISTS 'ess_user'@'%';
FLUSH PRIVILEGES;

-- Create new user with mysql_native_password
CREATE USER 'ess_user'@'%' IDENTIFIED WITH mysql_native_password BY 'Password@123';
GRANT ALL PRIVILEGES ON ess_portal.* TO 'ess_user'@'%';
FLUSH PRIVILEGES;

-- Verify user creation
SELECT user, host, plugin FROM mysql.user WHERE user = 'ess_user';
EOF

echo "📝 Updating .env configuration..."
cd /home/rohit/Public/intmavens/ess/backend

# Update .env file with working credentials
cat > .env << 'EOF'
# Development Environment Configuration
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1

# Database Configuration
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=ess_portal
DB_USER=ess_user
DB_PASSWORD=Password@123
DATABASE_URL=mysql://ess_user:Password@123@127.0.0.1:3306/ess_portal

# JWT Configuration
JWT_SECRET=ess-portal-secret-key
JWT_EXPIRE=24h
JWT_REFRESH_EXPIRE=7d

# File Upload Configuration
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads
ALLOWED_FILE_TYPES=jpg,jpeg,png,pdf,doc,docx

# Security Configuration
BCRYPT_ROUNDS=10
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX_REQUESTS=100

# CORS Configuration
FRONTEND_URL=http://localhost:5173
EOF

echo "🧪 Testing database connection..."
node test-connection.js

echo "🚀 Starting backend server..."
npm run dev &
BACKEND_PID=$!

echo "⏳ Waiting for backend to start..."
sleep 3

echo "🌐 Starting frontend server..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo "✅ Setup complete!"
echo "📡 Backend running on: http://localhost:5000"
echo "🌐 Frontend running on: http://localhost:5173"
echo ""
echo "🔐 Test login credentials:"
echo "Email: jane.doe@company.com"
echo "Password: password123"
echo ""
echo "To stop servers: pkill -f 'npm run dev'"