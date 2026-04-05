import { Router, Response } from 'express'
import { authenticate, AuthRequest } from '../middlewares/auth'
import { requireRole } from '../middlewares/requireRole'
import { supabase } from '../config/supa'

const router = Router()

// GET /api/time-entries/week?date=YYYY-MM-DD — STAFF ve su semana
router.get('/week', authenticate, requireRole('STAFF'), async (req: AuthRequest, res: Response) => {
  const { date } = req.query

  if (!date) {
    res.status(400).json({ error: 'El parámetro date es requerido' })
    return
  }

  // Calcular lunes y domingo de la semana
  const inputDate = new Date(String(date))
  const day = inputDate.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const monday = new Date(inputDate)
  monday.setDate(inputDate.getDate() + diff)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const from = monday.toISOString().split('T')[0]
  const to = sunday.toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('time_entries')
    .select('*, clients(id, name)')
    .eq('user_id', req.user!.id)
    .gte('date', from)
    .lte('date', to)
    .order('date', { ascending: true })

  if (error) {
    res.status(500).json({ error: 'Error al obtener entradas de tiempo' })
    return
  }

  res.json({ from, to, entries: data })
})

// POST /api/time-entries — Crear o actualizar entrada
router.post('/', authenticate, requireRole('STAFF'), async (req: AuthRequest, res: Response) => {
  const { client_id, date, planned_hours } = req.body

  if (!client_id || !date || planned_hours === undefined) {
    res.status(400).json({ error: 'Faltan campos requeridos' })
    return
  }

  if (planned_hours < 0 || planned_hours > 10) {
    res.status(400).json({ error: 'Las horas deben estar entre 0 y 10' })
    return
  }

  // Verificar que el cliente está asignado al staff
  const { data: assignment } = await supabase
    .from('client_assignments')
    .select('id')
    .eq('user_id', req.user!.id)
    .eq('client_id', client_id)
    .single()

  if (!assignment) {
    res.status(403).json({ error: 'Este cliente no está asignado a tu usuario' })
    return
  }

  // Verificar límite de 10 horas diarias
  const { data: dayEntries } = await supabase
    .from('time_entries')
    .select('planned_hours, id')
    .eq('user_id', req.user!.id)
    .eq('date', date)
    .neq('client_id', client_id)

  const totalOtherHours = (dayEntries || []).reduce(
    (sum, entry) => sum + Number(entry.planned_hours), 0
  )

  if (totalOtherHours + planned_hours > 10) {
    res.status(400).json({
      error: `Superas el límite de 10 horas diarias. Ya tienes ${totalOtherHours} horas asignadas.`
    })
    return
  }

  // Upsert (crear o actualizar)
  const { data, error } = await supabase
    .from('time_entries')
    .upsert({
      user_id: req.user!.id,
      client_id,
      date,
      planned_hours,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'user_id,client_id,date'
    })
    .select()
    .single()

  if (error) {
    res.status(500).json({ error: 'Error al guardar entrada de tiempo' })
    return
  }

  res.status(201).json(data)
})

// PUT /api/time-entries/:id — Actualizar horas reales
router.put('/:id', authenticate, requireRole('STAFF'), async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id)
  const { real_hours } = req.body

  if (real_hours === undefined) {
    res.status(400).json({ error: 'real_hours es requerido' })
    return
  }

  if (real_hours < 0 || real_hours > 10) {
    res.status(400).json({ error: 'Las horas reales deben estar entre 0 y 10' })
    return
  }

  // Verificar que la entrada pertenece al staff
  const { data: entry } = await supabase
    .from('time_entries')
    .select('id, date, client_id')
    .eq('id', id)
    .eq('user_id', req.user!.id)
    .single()

  if (!entry) {
    res.status(404).json({ error: 'Entrada no encontrada' })
    return
  }

  // Verificar límite de 10 horas reales diarias
  const { data: dayEntries } = await supabase
    .from('time_entries')
    .select('real_hours')
    .eq('user_id', req.user!.id)
    .eq('date', entry.date)
    .neq('id', id)

  const totalOtherReal = (dayEntries || []).reduce(
    (sum, e) => sum + Number(e.real_hours || 0), 0
  )

  if (totalOtherReal + real_hours > 10) {
    res.status(400).json({
      error: `Superas el límite de 10 horas reales diarias. Ya tienes ${totalOtherReal} horas registradas.`
    })
    return
  }

  const { data, error } = await supabase
    .from('time_entries')
    .update({ real_hours, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    res.status(500).json({ error: 'Error al actualizar horas reales' })
    return
  }

  res.json(data)
})

export default router