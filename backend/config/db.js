import mongoose from 'mongoose'

export async function connectDB() {
  const uri = process.env.MONGO_URL

  if (!uri) {
    throw new Error('MONGO_URL is missing. Add it to your .env file.')
  }

  mongoose.set('strictQuery', true)

  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 })
  console.log(`MongoDB connected: ${conn.connection.host}`)

  return conn
}
