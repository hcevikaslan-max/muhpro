const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
const { Pool } = require('pg')

async function main() {
  const connectionString = process.env.DATABASE_URL
  console.log('Testing connection to:', connectionString ? connectionString.replace(/:([^:@]+)@/, ':****@') : 'UNDEFINED')

  if (!connectionString) {
    console.error('DATABASE_URL is missing')
    process.exit(1)
  }

  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  const prisma = new PrismaClient({ adapter })

  try {
    console.log('Attempting to connect...')
    await prisma.$connect()
    console.log('Connected successfully!')
    
    const userCount = await prisma.user.count()
    console.log('User count:', userCount)
    
  } catch (error) {
    console.error('Connection failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()
