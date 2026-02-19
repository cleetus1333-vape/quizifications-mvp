import { Router } from 'express'
import { supabase } from '../supabaseClient.js'
import webpush from '../webPushClient.js'

const router = Router()

// POST /api/notifications/subscribe
router.post('/subscribe', async (req, res) => {
  const { user_id, endpoint, keys } = req.body

  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    return res.status(400).json({ error: 'endpoint, keys.p256dh and keys.auth are required' })
  }

  const { data, error } = await supabase
    .from('push_subscriptions')
    .upsert(
      { user_id: user_id || null, endpoint, p256dh: keys.p256dh, auth: keys.auth },
      { onConflict: 'endpoint' }
    )
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.status(201).json(data)
})

// POST /api/notifications/schedule
router.post('/schedule', async (req, res) => {
  const { user_id, question_id, scheduled_at } = req.body

  if (!question_id || !scheduled_at) {
    return res.status(400).json({ error: 'question_id and scheduled_at are required' })
  }

  const { data, error } = await supabase
    .from('notifications')
    .insert({
      user_id: user_id ? user_id : null,
      message: '',
      question_id,
      scheduled_at,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.status(201).json(data)
})

// POST /api/notifications/push
router.post('/push', async (req, res) => {
  const { user_id, question_id } = req.body

  if (!question_id) {
    return res.status(400).json({ error: 'question_id is required' })
  }

  // Fetch question
  const { data: question, error: qErr } = await supabase
    .from('questions')
    .select('id, question_text, option_a, option_b, option_c, option_d, correct_option')
    .eq('id', question_id)
    .single()

  if (qErr || !question) return res.status(404).json({ error: 'Question not found' })

  // Find pending notification for this question + user
  let notifQuery = supabase
    .from('notifications')
    .select('id')
    .eq('question_id', question_id)
    .eq('sent', false)
    .order('created_at', { ascending: false })
    .limit(1)

  if (user_id) notifQuery = notifQuery.eq('user_id', user_id)

  const { data: notifs } = await notifQuery
  const notification = notifs?.[0]

  // Fetch push subscription
  let subQuery = supabase
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .limit(1)

  if (user_id) subQuery = subQuery.eq('user_id', user_id)

  const { data: subs, error: subErr } = await subQuery
  if (subErr || !subs?.length) {
    return res.status(404).json({ error: 'No push subscription found for user' })
  }

  const sub = subs[0]
  const pushSubscription = {
    endpoint: sub.endpoint,
    keys: { p256dh: sub.p256dh, auth: sub.auth },
  }

  const payload = JSON.stringify({
    notification_id: notification?.id || null,
    question_id: question.id,
    question_text: question.question_text,
    option_a: question.option_a,
    option_b: question.option_b,
    option_c: question.option_c,
    option_d: question.option_d,
  })

  try {
    await webpush.sendNotification(pushSubscription, payload)
  } catch (err) {
    return res.status(502).json({ error: 'Push notification failed', detail: err.message })
  }

  // Mark notification as sent
  if (notification?.id) {
    await supabase
      .from('notifications')
      .update({ sent: true, sent_at: new Date().toISOString() })
      .eq('id', notification.id)
  }

  res.json({ sent: true, notification_id: notification?.id || null })
})

// GET /api/notifications/pending?user_id=
router.get('/pending', async (req, res) => {
  const { user_id } = req.query

  let query = supabase
    .from('notifications')
    .select('*')
    .eq('sent', false)
    .eq('dismissed', false)
    .order('scheduled_at', { ascending: true })

  if (user_id) query = query.eq('user_id', user_id)

  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

export default router
