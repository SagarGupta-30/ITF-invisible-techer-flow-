import mongoose from 'mongoose';

let isConnected = false;

/**
 * Resilient MongoDB Atlas Connection
 * If MONGODB_URI is empty or connection fails, falls back gracefully to in-memory cache
 * without crashing the server.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.trim() === '') {
    console.warn('⚠️ MONGODB_URI is empty — running with in-memory fallback cache');
    isConnected = false;
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000, // Fail fast if network / IP whitelist issue
    });
    isConnected = true;
    console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.warn(`⚠️ MongoDB connection failed (${error.message}) — running with in-memory fallback cache`);
    isConnected = false;
    return false;
  }
}

/**
 * Helper to check live database connection status
 */
export function isDbConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}
