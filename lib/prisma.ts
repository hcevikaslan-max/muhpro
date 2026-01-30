import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const prismaClientSingleton = () => {
  const connectionString = process.env.DATABASE_URL
  
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set!')
  }

  const pool = new Pool({ 
    connectionString,
    max: 20, // Increase pool size
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  })
  
  pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err)
  })

  const adapter = new PrismaPg(pool)
  
  console.log("Initializing PrismaClient with adapter... (updated 2026-01-29)");
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = (() => {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma
  }

  const client = prismaClientSingleton()
  
  if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = client
  }
  
  return client
})()

export default prisma;
