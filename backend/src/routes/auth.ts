import { Router, Request, Response } from 'express'
import { supabase } from '../config/supa'
import { authenticate, AuthRequest } from '../middlewares/auth'

const router = Router()

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body

  if (!email || !password) {
    res.status(400).json({ error: 'Email y contraseña son requeridos' })
    return
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  if (error || !data.user) {
    res.status(401).json({ error: 'Credenciales inválidas' })
    return
  }

  // Obtener perfil con rol
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', data.user.id)
    .single()

  if (profileError || !profile) {
    res.status(401).json({ error: 'Perfil no encontrado' })
    return
  }

  res.json({
    token: data.session.access_token,
    user: {
      id: data.user.id,
      email: data.user.email,
      name: profile.name,
      role: profile.role
    }
  })
})

// POST /api/auth/logout
router.post('/logout', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization
  if (authHeader) {
    await supabase.auth.signOut()
  }
  res.json({ message: 'Sesión cerrada correctamente' })
})

// GET /api/auth/me
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ user: req.user })
})

export default router