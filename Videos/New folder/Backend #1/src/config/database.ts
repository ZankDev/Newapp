// IMPORTANT: Import setupEnv FIRST to map Railway variables
// This must happen before PrismaClient is instantiated
import { setupEnvironment } from './setupEnv';

// Setup environment variables immediately
setupEnvironment();

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});

export default prisma;

