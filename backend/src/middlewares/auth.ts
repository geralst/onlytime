import { Request, Response, NextFunction } from 'express'
import { supabase } from '../config/supa'

export interface AuthRequest extends Request {
  user?: {
    id: string
    email: string
    role: string
    name: string
  }
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token no proporcionado' })
    return
  }

  const token = authHeader.split(' ')[1]

  const { data: { user }, error } = await supabase.auth.getUser(token)

  if (error || !user) {
    res.status(401).json({ error: 'Token inválido o expirado' })
    return
  }

  // Obtener perfil con rol desde la tabla profiles
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('name, role')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    res.status(401).json({ error: 'Perfil de usuario no encontrado' })
    return
  }

  req.user = {
    id: user.id,
    email: user.email!,
    role: profile.role,
    name: profile.name
  }

  next()
}