import { Router } from 'express'
import { supabase } from '../supabaseClient.js'

const router = Router()

// POST /api/notifications/schedule
router.post('/schedule', async (req, res) => {
  const { user_id, message, scheduled_at } = req.body

  if (!message || !scheduled_at) {
    return res.status(400).json({ error: 'message and scheduled_at are required' })
  }

  const { data, error } = await supabase
    .from('notification_schedules')
    .insert({
      user_id: user_id || 'anonymous',
      message,
      scheduled_at,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.status(201).json(data)
})

// GET /api/notifications/schedule
router.get('/schedule', async (req, res) => {
  const { user_id } = req.query

  let query = supabase
    .from('notification_schedules')
    .select('*')
    .order('scheduled_at', { ascending: true })

  if (user_id) query = query.eq('user_id', user_id)

  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

export default router
