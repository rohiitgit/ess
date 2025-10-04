/**
 * Environment Variable Validation
 * Validates required environment variables on application startup
 */

const requiredEnvVars = [
  'NODE_ENV',
  'PORT',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET',
  'JWT_EXPIRE',
];

const optionalEnvVars = [
  'API_PREFIX',
  'FRONTEND_URL',
  'MAX_FILE_SIZE',
  'UPLOAD_PATH',
  'ALLOWED_FILE_TYPES',
  'BCRYPT_ROUNDS',
  'RATE_LIMIT_WINDOW',
  'RATE_LIMIT_MAX_REQUESTS',
  'COMPANY_NAME',
  'HR_SIGNATORY',
];

/**
 * Validates that all required environment variables are present
 * @throws {Error} If any required environment variable is missing
 */
function validateEnv() {
  const missingVars = [];
  const warnings = [];

  // Check required variables
  for (const varName of requiredEnvVars) {
    if (!process.env[varName]) {
      missingVars.push(varName);
    }
  }

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables:\n  - ${missingVars.join('\n  - ')}\n\n` +
      'Please check your .env file and ensure all required variables are set.'
    );
  }

  // Check optional variables and provide defaults
  const defaults = {
    API_PREFIX: '/api/v1',
    FRONTEND_URL: 'http://localhost:5173',
    MAX_FILE_SIZE: '5242880', // 5MB
    UPLOAD_PATH: './uploads',
    ALLOWED_FILE_TYPES: 'jpg,jpeg,png,pdf,doc,docx',
    BCRYPT_ROUNDS: '10',
    RATE_LIMIT_WINDOW: '15',
    RATE_LIMIT_MAX_REQUESTS: '100',
    COMPANY_NAME: 'ESS Portal Company',
    HR_SIGNATORY: 'HR Manager',
  };

  for (const [key, defaultValue] of Object.entries(defaults)) {
    if (!process.env[key]) {
      process.env[key] = defaultValue;
      warnings.push(`${key} not set, using default: ${defaultValue}`);
    }
  }

  // Validate JWT_SECRET strength
  if (process.env.JWT_SECRET.length < 32) {
    warnings.push(
      'JWT_SECRET is too short. For production, use a secret key of at least 32 characters.'
    );
  }

  // Validate NODE_ENV
  const validNodeEnvs = ['development', 'production', 'test'];
  if (!validNodeEnvs.includes(process.env.NODE_ENV)) {
    warnings.push(
      `NODE_ENV is set to '${process.env.NODE_ENV}'. Valid values are: ${validNodeEnvs.join(', ')}`
    );
  }

  // Production warnings
  if (process.env.NODE_ENV === 'production') {
    if (process.env.JWT_SECRET === 'ess-portal-secret-key') {
      warnings.push(
        'WARNING: Using default JWT_SECRET in production! Please change it immediately.'
      );
    }

    if (process.env.DB_PASSWORD && process.env.DB_PASSWORD.length < 8) {
      warnings.push(
        'WARNING: Database password is weak. Use a stronger password for production.'
      );
    }

    if (!process.env.DATABASE_URL) {
      warnings.push(
        'DATABASE_URL not set. Consider using DATABASE_URL for production deployments.'
      );
    }
  }

  // Log configuration summary
  console.log('✓ Environment validation successful');
  console.log('Configuration:');
  console.log(`  - Environment: ${process.env.NODE_ENV}`);
  console.log(`  - Port: ${process.env.PORT}`);
  console.log(`  - Database: ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}`);
  console.log(`  - API Prefix: ${process.env.API_PREFIX}`);
  console.log(`  - Frontend URL: ${process.env.FRONTEND_URL}`);
  console.log(`  - Upload Path: ${process.env.UPLOAD_PATH}`);
  console.log(`  - Max File Size: ${(parseInt(process.env.MAX_FILE_SIZE) / 1024 / 1024).toFixed(2)}MB`);

  if (warnings.length > 0) {
    console.log('\n⚠ Warnings:');
    warnings.forEach(warning => console.log(`  - ${warning}`));
  }

  console.log('');
}

module.exports = { validateEnv };