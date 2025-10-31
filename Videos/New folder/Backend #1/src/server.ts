import app from './app';
import { config } from './config/env';
import { setupEnvironment } from './config/setupEnv';
import prisma from './config/database';
import { createServer } from 'http';
import { initializeSocketIO } from './services/socketService';

const startServer = async (): Promise<void> => {
  try {
    // Setup environment variables first (this maps MYSQL_URL to DATABASE_URL)
    setupEnvironment();

    // Verify DATABASE_URL is set after mapping
    if (!process.env.DATABASE_URL) {
      console.error('');
      console.error('❌ DATABASE_URL environment variable is required.');
      console.error('');
      console.error('💡 Railway Setup Instructions:');
      console.error('   1. Go to your Railway project dashboard');
      console.error('   2. Click on your MySQL service');
      console.error('   3. Go to the "Variables" tab');
      console.error('   4. Copy the value of MYSQL_URL or MYSQL_PUBLIC_URL');
      console.error('   5. Go to your app service (the one running this code)');
      console.error('   6. Go to the "Variables" tab');
      console.error('   7. Add a new variable:');
      console.error('      Name: DATABASE_URL');
      console.error('      Value: <paste the MySQL URL here>');
      console.error('');
      console.error('   OR ensure MySQL service is linked to your app service');
      console.error('   (Railway should auto-inject MYSQL_URL when services are linked)');
      console.error('');
      console.error('🔍 Diagnostic Info:');
      const allEnvKeys = Object.keys(process.env).sort();
      const relevantKeys = allEnvKeys.filter(k => 
        k.toUpperCase().includes('MYSQL') || 
        k.toUpperCase().includes('DATABASE') ||
        k.toUpperCase().includes('RAILWAY')
      );
      console.error('   Environment variables checked:', {
        DATABASE_URL: !!process.env.DATABASE_URL,
        MYSQL_URL: !!process.env.MYSQL_URL,
        MYSQL_PUBLIC_URL: !!process.env.MYSQL_PUBLIC_URL,
        MYSQLDATABASE: !!process.env.MYSQLDATABASE,
        MYSQL_DATABASE: !!process.env.MYSQL_DATABASE,
        MYSQLHOST: !!process.env.MYSQLHOST,
        MYSQL_HOST: !!process.env.MYSQL_HOST,
      });
      if (relevantKeys.length > 0) {
        console.error('   Relevant env keys found:', relevantKeys);
      } else {
        console.error('   ⚠️  No MySQL-related environment variables detected');
        console.error('   This usually means MySQL service is not connected to your app service');
      }
      console.error('');
      process.exit(1);
    }
    
    console.log('✅ DATABASE_URL is configured');

    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // Create HTTP server
    const httpServer = createServer(app);

    // Initialize Socket.IO
    const io = initializeSocketIO(httpServer);
    
    // Store io instance in app for use in routes
    (app as any).io = io;

    // Start server
    // Listen on 0.0.0.0 to accept connections from Railway's load balancer
    const host = '0.0.0.0';
    const port = config.port;

    console.log('🔧 Server configuration:');
    console.log(`   Host: ${host}`);
    console.log(`   Port: ${port}`);
    console.log(`   PORT env var: ${process.env.PORT || 'not set'}`);
    console.log(`   NODE_ENV: ${config.nodeEnv}`);
    
    if (process.env.APP_PORT && process.env.APP_PORT !== process.env.PORT) {
      console.warn(`⚠️  APP_PORT (${process.env.APP_PORT}) ignored. Using PORT (${process.env.PORT}) for Railway.`);
    }

    httpServer.listen(port, host, () => {
      console.log(`[server] Listening on http://${host}:${port}`);
      console.log(`[server] Environment: ${config.nodeEnv}`);
      console.log(`[server] Dashboard: http://${host}:${port}/dashboard`);
      console.log(`[server] WebSocket: ws://${host}:${port}/socket.io`);
      console.log(`[server] Public URL: ${process.env.RAILWAY_PUBLIC_DOMAIN || 'Not set'}`);
      console.log('[server] Ready to accept connections');
    });
    
    // Handle server errors
    httpServer.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${port} is already in use`);
      } else {
        console.error('❌ Server error:', error);
      }
      process.exit(1);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  console.error('❌ Uncaught Exception:', error);
  console.error('Stack:', error.stack);
  // Don't exit immediately - let Railway handle it
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  console.error('❌ Unhandled Rejection at:', promise);
  console.error('Reason:', reason);
  // Don't exit immediately - let Railway handle it
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

startServer();

