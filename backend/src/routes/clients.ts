import { Router, Response } from 'express'
import { authenticate, AuthRequest } from '../middlewares/auth'
import { requireRole } from '../middlewares/requireRole'
import { supabase } from '../config/supa'

const router = Router()

// GET /api/clients — ADMIN y GERENTE
router.get('/', authenticate, requireRole('ADMIN', 'GERENTE'), async (req: AuthRequest, res: Response) => {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    res.status(500).json({ error: 'Error al obtener clientes' })
    return
  }

  res.json(data)
})

// GET /api/clients/assigned — STAFF ve solo sus clientes asignados
router.get('/assigned', authenticate, requireRole('STAFF'), async (req: AuthRequest, res: Response) => {
  const { data, error } = await supabase
    .from('client_assignments')
    .select('client_id, clients(id, name, description)')
    .eq('user_id', req.user!.id)

  if (error) {
    res.status(500).json({ error: 'Error al obtener clientes asignados' })
    return
  }

  res.json(data)
})

// POST /api/clients — Solo ADMIN
router.post('/', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const { name, description } = req.body

  if (!name) {
    res.status(400).json({ error: 'El nombre del cliente es requerido' })
    return
  }

  const { data, error } = await supabase
    .from('clients')
    .insert({ name, description })
    .select()
    .single()

  if (error) {
    res.status(500).json({ error: 'Error al crear cliente' })
    return
  }

  res.status(201).json(data)
})

// PUT /api/clients/:id — Solo ADMIN
router.put('/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id)
  const { name, description, is_active } = req.body

  const { data, error } = await supabase
    .from('clients')
    .update({ name, description, is_active })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    res.status(500).json({ error: 'Error al actualizar cliente' })
    return
  }

  res.json(data)
})

// DELETE /api/clients/:id — Solo ADMIN
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id)

  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', id)

  if (error) {
    res.status(500).json({ error: 'Error al eliminar cliente' })
    return
  }

  res.json({ message: 'Cliente eliminado correctamente' })
})

// POST /api/clients/:id/assign — Asignar cliente a empleado (ADMIN)
router.post('/:id/assign', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const client_id = String(req.params.id)
  const { user_id } = req.body

  if (!user_id) {
    res.status(400).json({ error: 'user_id es requerido' })
    return
  }

  const { data, error } = await supabase
    .from('client_assignments')
    .insert({ user_id, client_id })
    .select()
    .single()

  if (error) {
    res.status(500).json({ error: 'Error al asignar cliente' })
    return
  }

  res.status(201).json(data)
})

// DELETE /api/clients/:id/assign/:userId — Quitar asignación (ADMIN)
router.delete('/:id/assign/:userId', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const client_id = String(req.params.id)
  const user_id = String(req.params.userId)

  const { error } = await supabase
    .from('client_assignments')
    .delete()
    .eq('client_id', client_id)
    .eq('user_id', user_id)

  if (error) {
    res.status(500).json({ error: 'Error al quitar asignación' })
    return
  }

  res.json({ message: 'Asignación eliminada correctamente' })
})

// GET /api/clients/:id/assignments — Ver asignaciones de un cliente
router.get('/:id/assignments', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  const client_id = String(req.params.id)

  const { data, error } = await supabase
    .from('client_assignments')
    .select('user_id, client_id')
    .eq('client_id', client_id)

  if (error) {
    res.status(500).json({ error: 'Error al obtener asignaciones' })
    return
  }

  res.json(data)
})

export default router