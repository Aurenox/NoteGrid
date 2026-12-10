import mongoose from 'mongoose';

export function readDatabaseConfig(env = process.env) {
  const uri = (env.MONGODB_URI || '').trim();
  if (!uri) throw new Error('MONGODB_URI is missing. Copy .env.example to .env and add your connection string.');
  if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) throw new Error('MONGODB_URI must begin with mongodb:// or mongodb+srv://.');
  if (/<[^>]+>/.test(uri)) throw new Error('Replace the placeholders in MONGODB_URI with your database credentials.');
  const dbName = (env.MONGODB_DATABASE || 'notegrid').trim();
  if (!dbName || /[\/\\."$\s]/.test(dbName)) throw new Error('MONGODB_DATABASE must be a valid database name.');
  return { uri, dbName };
}

export async function connectDatabase(env = process.env) {
  const { uri, dbName } = readDatabaseConfig(env);
  await mongoose.connect(uri, {
    dbName,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000
  });
  await mongoose.connection.db.command({ ping: 1 });
  return mongoose.connection;
}

export function databaseErrorMessage(error) {
  // Do not print raw driver errors: they may contain connection details.
  if (error.name === 'MongoServerError' && (error.code === 18 || error.code === 8000)) {
    return 'MongoDB authentication failed. Check the database username and password.';
  }
  if (error.name === 'MongooseServerSelectionError' || error.name === 'MongoServerSelectionError') {
    return 'MongoDB is unreachable. Check the cluster status, IP access list and network connection.';
  }
  if (error.name === 'MongoParseError') return 'The MongoDB connection string is invalid.';
  if (error.code === 'ENOTFOUND' || error.code === 'EAI_AGAIN') return 'MongoDB DNS lookup failed. Check the cluster hostname and network.';
  if (error.message?.startsWith('MONGODB_') || error.message?.startsWith('Replace the placeholders')) return error.message;
  return 'Unable to connect to MongoDB. Check the database configuration and network.';
}

let connectionPromise;
export function ensureDatabase() {
  if (connectionPromise) return connectionPromise;
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);

  // Concurrent requests in one function instance share a connection attempt.
  connectionPromise = connectDatabase().finally(() => { connectionPromise = undefined; });
  return connectionPromise;
}
