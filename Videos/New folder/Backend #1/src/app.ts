import express, { Express } from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import flash from 'connect-flash';
import { config } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { apiLogger } from './middleware/apiLogger';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import dashboardRoutesNew from './routes/dashboardRoutesNew';
// Mobile App Routes
import mobileAuthRoutes from './routes/mobileAuthRoutes';
import mobileUserRoutes from './routes/mobileUserRoutes';
import mobileSubscriptionRoutes from './routes/mobileSubscriptionRoutes';
import mobileMessageRoutes from './routes/mobileMessageRoutes';
import mobileFolderRoutes from './routes/mobileFolderRoutes';
import mobileSettingsRoutes from './routes/mobileSettingsRoutes';

declare module 'express-session' {
  interface SessionData {
    userId?: string; // Changed to string for UUID support
    userRole?: string;
  }
}

const app: Express = express();

// Trust proxy - Railway uses a reverse proxy
app.set('trust proxy', 1);

// Early request logging middleware (before anything else)
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.path} - IP: ${req.ip}`);
  next();
});

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Allow inline scripts for EJS templates
}));

// Logging - only log errors and important requests
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'tiny'));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Session configuration
// Use Redis store in production if available, otherwise use MemoryStore
let sessionStore: any = undefined;
if (config.nodeEnv === 'production' && process.env.REDIS_URL) {
  try {
    const RedisStore = require('connect-redis').default;
    const { createClient } = require('redis');
    const redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.connect().catch((err: any) => {
      console.warn('Redis connection error:', err);
    });
    sessionStore = new RedisStore({ client: redisClient });
    console.log('✅ Using Redis for session storage');
  } catch (e) {
    console.warn('⚠️  Redis not available, using MemoryStore (not recommended for production):', e);
  }
} else if (config.nodeEnv === 'production') {
  console.warn('⚠️  Using MemoryStore for sessions. Add REDIS_URL for production session storage.');
}

app.use(
  session({
    ...(sessionStore && { store: sessionStore }),
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      // Only set secure if we're behind a proxy (Railway) with HTTPS
      // Railway handles HTTPS termination, so secure should be true
      secure: config.nodeEnv === 'production' && process.env.RAILWAY_PUBLIC_DOMAIN ? true : false,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax', // Help with CSRF protection
    },
  })
);

// Flash messages
app.use(flash());

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Static files
app.use('/public', express.static(path.join(__dirname, '../public')));

// Health check endpoint for Railway (must be before any auth middleware)
app.get('/health', (req, res) => {
  try {
    res.status(200).json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      message: 'Server is healthy'
    });
  } catch (error: any) {
    console.error('Health check error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Simple root endpoint for testing (before auth)
app.get('/ping', (req, res) => {
  res.status(200).json({ 
    message: 'pong',
    timestamp: new Date().toISOString()
  });
});

// API Logging middleware (for API routes only)
app.use('/api', apiLogger);

// Note: Rate limiting is handled per-route in individual route files

// Routes
// Admin Dashboard Routes (session-based)
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/dashboard', dashboardRoutesNew); // New RTL dashboard
// app.use('/dashboard-old', dashboardRoutes); // Old dashboard (backup)

// Mobile App Routes (JWT-based)
app.use('/api/auth', mobileAuthRoutes); // Mobile auth endpoints
app.use('/api/user', mobileUserRoutes); // Mobile user profile endpoints (includes /me, /name, /logo)
app.use('/api/users', mobileUserRoutes); // Also support /api/users/:userId for consistency
app.use('/api', mobileSubscriptionRoutes); // Plans & subscriptions
app.use('/api', mobileMessageRoutes); // Messages & attachments
app.use('/api', mobileFolderRoutes); // Folders
app.use('/api', mobileSettingsRoutes); // Settings & folder colors

// Home route
app.get('/', (req, res) => {
  try {
    if (req.session?.userId) {
      res.redirect('/dashboard');
    } else {
      res.redirect('/login');
    }
  } catch (error: any) {
    console.error('Error in home route:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login page
app.get('/login', (req, res) => {
  try {
    if (req.session?.userId) {
      res.redirect('/dashboard');
      return;
    }
    res.render('auth/login-rtl', {
      title: 'Login',
      error: req.flash('error'),
      success: req.flash('success'),
    });
  } catch (error: any) {
    console.error('Error rendering login page:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Register page
app.get('/register', (req, res) => {
  if (req.session?.userId) {
    res.redirect('/dashboard');
    return;
  }
  res.render('auth/register', {
    title: 'Register',
    error: req.flash('error'),
    success: req.flash('success'),
  });
});

// 404 handler - must be before error handler
app.use((req, res, next) => {
  try {
    res.status(404).json({
      error: 'Not Found',
      message: `Route ${req.method} ${req.path} not found`,
    });
  } catch (error: any) {
    console.error('Error in 404 handler:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Error handler - must be last (Express recognizes 4-parameter functions as error handlers)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('🚨 Unhandled error in Express:', err);
  console.error('Stack:', err?.stack);
  console.error('Request:', req.method, req.path);
  
  // Call the error handler
  errorHandler(err, req, res, next);
});

export default app;

