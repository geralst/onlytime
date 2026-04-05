import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/auth'
import userRoutes from './routes/users'
import clientRoutes from './routes/clients'
import timeEntryRoutes from './routes/timeEntries'
import reportRoutes from './routes/reports'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

// Middlewares globales — SIEMPRE antes de las rutas
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}))
app.use(express.json())

// Rutas
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/clients', clientRoutes)
app.use('/api/time-entries', timeEntryRoutes)
app.use('/api/reports', reportRoutes)

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend funcionando correctamente' })
})

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`)
})