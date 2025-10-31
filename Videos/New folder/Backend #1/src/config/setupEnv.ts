/**
 * Setup environment variables before Prisma initialization
 * This ensures Railway's MYSQL_URL is mapped to DATABASE_URL if needed
 */
export const setupEnvironment = (): void => {
  // First, log ALL environment variables (keys only) to help debug Railway setup
  const allEnvKeys = Object.keys(process.env).sort();
  const mysqlRelatedKeys = allEnvKeys.filter(k => 
    k.toUpperCase().includes('MYSQL') || 
    k.toUpperCase().includes('DATABASE') ||
    k.toUpperCase().includes('RAILWAY') ||
    k.toUpperCase().includes('DB')
  );
  
  if (mysqlRelatedKeys.length > 0) {
    console.log('🔍 Found potentially relevant environment variables:', mysqlRelatedKeys);
  } else {
    console.log('⚠️  No MySQL/Database-related environment variables detected');
    console.log('   Total environment variables available:', allEnvKeys.length);
  }

  // Map Railway MySQL variables to DATABASE_URL if not already set
  // Try multiple naming conventions that Railway might use
  if (!process.env.DATABASE_URL) {
    let found = false;
    
    // Try all possible MySQL URL variable names (case-insensitive check)
    const possibleUrlVars = [
      'MYSQL_URL',
      'MYSQL_PUBLIC_URL',
      'MYSQLPUBLICURL',
      'MYSQLURL',
      'DATABASE_URL',
      'DB_URL',
      'RAILWAY_DATABASE_URL',
    ];
    
    for (const varName of possibleUrlVars) {
      // Check exact match first
      if (process.env[varName]) {
        process.env.DATABASE_URL = process.env[varName];
        console.log(`✅ Mapped ${varName} to DATABASE_URL`);
        found = true;
        break;
      }
      
      // Check case-insensitive variations
      const envKey = allEnvKeys.find(k => k.toUpperCase() === varName.toUpperCase());
      if (envKey && process.env[envKey]) {
        process.env.DATABASE_URL = process.env[envKey];
        console.log(`✅ Mapped ${envKey} (matched ${varName}) to DATABASE_URL`);
        found = true;
        break;
      }
    }
    
    // If no direct URL found, try building from individual components
    if (!found) {
      // Check all possible combinations of MySQL connection variables
      const user = process.env.MYSQLUSER || process.env.MYSQL_USER || 
                   process.env.MYSQLUSERNAME || process.env.MYSQL_USERNAME || 'root';
      const password = process.env.MYSQLPASSWORD || process.env.MYSQL_PASSWORD || 
                       process.env.MYSQL_ROOT_PASSWORD || '';
      const host = process.env.MYSQLHOST || process.env.MYSQL_HOST || 
                   process.env.MYSQL_HOSTNAME || process.env.MYSQLHOSTNAME;
      const port = process.env.MYSQLPORT || process.env.MYSQL_PORT || '3306';
      const database = process.env.MYSQLDATABASE || process.env.MYSQL_DATABASE || 
                       process.env.MYSQL_DB || process.env.MYSQLDB;
      
      // Also check case-insensitive variations
      const caseInsensitiveVars: Record<string, string | undefined> = {};
      for (const key of allEnvKeys) {
        const upperKey = key.toUpperCase();
        if (upperKey.includes('MYSQL') && upperKey.includes('USER') && !upperKey.includes('PASSWORD')) {
          caseInsensitiveVars.user = process.env[key];
        } else if (upperKey.includes('MYSQL') && (upperKey.includes('PASSWORD') || upperKey.includes('PWD'))) {
          caseInsensitiveVars.password = process.env[key];
        } else if (upperKey.includes('MYSQL') && (upperKey.includes('HOST') || upperKey.includes('SERVER'))) {
          caseInsensitiveVars.host = process.env[key];
        } else if (upperKey.includes('MYSQL') && upperKey.includes('PORT')) {
          caseInsensitiveVars.port = process.env[key];
        } else if (upperKey.includes('MYSQL') && (upperKey.includes('DATABASE') || upperKey.includes('DB') || upperKey.includes('NAME'))) {
          caseInsensitiveVars.database = process.env[key];
        }
      }
      
      const finalUser = user || caseInsensitiveVars.user || 'root';
      const finalPassword = password || caseInsensitiveVars.password || '';
      const finalHost = host || caseInsensitiveVars.host;
      const finalPort = port || caseInsensitiveVars.port || '3306';
      const finalDatabase = database || caseInsensitiveVars.database;
      
      if (finalHost && finalDatabase && finalUser) {
        // URL encode password to handle special characters
        const encodedPassword = encodeURIComponent(finalPassword);
        process.env.DATABASE_URL = `mysql://${finalUser}:${encodedPassword}@${finalHost}:${finalPort}/${finalDatabase}`;
        console.log('✅ Built DATABASE_URL from individual MySQL environment variables');
        found = true;
      }
    }
    
    // Final check - if still not set, provide detailed diagnostics
    if (!process.env.DATABASE_URL) {
      console.error('');
      console.error('❌ DATABASE_URL could not be automatically detected');
      console.error('');
      console.error('💡 Railway Setup Instructions:');
      console.error('   1. Ensure MySQL service is linked to your app service');
      console.error('   2. Go to MySQL service → Variables tab');
      console.error('   3. Copy MYSQL_URL or MYSQL_PUBLIC_URL value');
      console.error('   4. Go to your app service → Variables tab');
      console.error('   5. Add: DATABASE_URL = <paste the MySQL URL>');
      console.error('');
      
      // Show what we found
      if (mysqlRelatedKeys.length > 0) {
        console.error('📋 Detected MySQL-related variables (values hidden for security):');
        mysqlRelatedKeys.forEach(key => {
          const value = process.env[key];
          if (value) {
            // Mask sensitive parts
            const masked = key.includes('PASSWORD') || key.includes('PWD') 
              ? '***' 
              : value.length > 50 
                ? value.substring(0, 20) + '...' 
                : value;
            console.error(`   ${key} = ${masked}`);
          }
        });
      }
      console.error('');
    }
  } else {
    console.log('✅ DATABASE_URL is already set');
  }

  // Ensure required environment variables have defaults
  if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = 'development';
  }

  if (!process.env.PORT) {
    process.env.PORT = '3000';
  }
};

