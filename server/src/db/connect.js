import mongoose from 'mongoose';

mongoose.set('strictQuery', true);
// Fail fast: without buffering, a query while disconnected errors immediately (mapped to 503)
// instead of waiting ~10 s for a connection that may never come.
mongoose.set('bufferCommands', false);

export async function connectDb(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

export const isDbConnected = () => mongoose.connection.readyState === 1;
