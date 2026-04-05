import { Router, Response } from 'express'
import { authenticate, AuthRequest } from '../middlewares/auth'
import { requireRole } from '../middlewares/requireRole'
import { supabase } from '../config/supa'

const router = Router()

// GET /api/users — Solo ADMIN
router.get('/', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, role, supervisor_id, created_at')
    .order('created_at', { ascending: true })

  if (error) {
    res.status(500).json({ error: 'Error al obtener usuarios' })
    return
  }

  res.json(data)
})

// POST /api/users — Solo ADMIN
router.post('/', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { name, email, password, role, supervisor_id } = req.body

  if (!name || !email || !password || !role) {
    res.status(400).json({ error: 'Faltan campos requeridos' })
    return
  }

  // Crear usuario en Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  })

  if (authError || !authData.user) {
    res.status(400).json({ error: authError?.message || 'Error al crear usuario' })
    return
  }

  // Crear perfil
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: authData.user.id,
      name,
      role,
      supervisor_id: supervisor_id || null
    })
    .select()
    .single()

  if (profileError) {
    // Revertir creación del usuario en Auth
    await supabase.auth.admin.deleteUser(authData.user.id)
    res.status(500).json({ error: 'Error al crear perfil de usuario' })
    return
  }

  res.status(201).json(profile)
})

// PUT /api/users/:id — Solo ADMIN
router.put('/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { id } = req.params
  const { name, role, supervisor_id } = req.body

  const { data, error } = await supabase
    .from('profiles')
    .update({ name, role, supervisor_id: supervisor_id || null })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    res.status(500).json({ error: 'Error al actualizar usuario' })
    return
  }

  res.json(data)
})

// DELETE /api/users/:id — Solo ADMIN
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id)

  const { error: authError } = await supabase.auth.admin.deleteUser(id)

  if (authError) {
    res.status(500).json({ error: 'Error al eliminar usuario' })
    return
  }

  res.json({ message: 'Usuario eliminado correctamente' })
})

export default router