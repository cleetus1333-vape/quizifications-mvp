import { Router } from 'express'
import { supabase } from '../supabaseClient.js'

const router = Router()

// POST /api/quiz/submit
router.post('/submit', async (req, res) => {
  const { notification_id, selected_option, user_id } = req.body

  if (!notification_id || !selected_option) {
    return res.status(400).json({ error: 'notification_id and selected_option are required' })
  }

  // Fetch notification to get question_id
  const { data: notification, error: notifErr } = await supabase
    .from('notifications')
    .select('id, question_id')
    .eq('id', notification_id)
    .single()

  if (notifErr || !notification) {
    return res.status(404).json({ error: 'Notification not found' })
  }

  if (!notification.question_id) {
    return res.status(400).json({ error: 'Notification has no associated question' })
  }

  // Fetch question to get correct_option
  const { data: question, error: qErr } = await supabase
    .from('questions')
    .select('id, correct_option')
    .eq('id', notification.question_id)
    .single()

  if (qErr || !question) {
    return res.status(404).json({ error: 'Question not found' })
  }

  const is_correct = selected_option.toUpperCase() === question.correct_option

  // Insert quiz answer
  await supabase.from('quiz_answers').insert({
    session_id: null,
    question_id: question.id,
    user_answer: selected_option,
    is_correct,
  })

  // Update notification status
  if (is_correct) {
    await supabase
      .from('notifications')
      .update({ dismissed: true })
      .eq('id', notification_id)
  } else {
    await supabase
      .from('notifications')
      .update({ opened_app: true })
      .eq('id', notification_id)
  }

  res.json({
    is_correct,
    correct_option: question.correct_option,
    redirect_open: !is_correct,
  })
})

// GET /api/quiz/stats?user_id=
router.get('/stats', async (req, res) => {
  const { user_id } = req.query

  // quiz_answers doesn't have user_id — we join via questions → notes
  // For a simple MVP, fetch all answers and return counts
  const { data: answers, error } = await supabase
    .from('quiz_answers')
    .select('id, is_correct, question_id, questions(note_id, question_text, notes(title))')

  if (error) return res.status(500).json({ error: error.message })

  const total = answers.length
  const correct = answers.filter((a) => a.is_correct).length
  const incorrect = total - correct
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0

  // Weak topics: incorrect answers grouped by note title
  const weakMap = {}
  for (const a of answers) {
    if (!a.is_correct && a.questions?.notes?.title) {
      const title = a.questions.notes.title
      weakMap[title] = (weakMap[title] || 0) + 1
    }
  }
  const weak_topics = Object.entries(weakMap)
    .sort((a, b) => b[1] - a[1])
    .map(([title, count]) => ({ title, incorrect_count: count }))

  res.json({ total, correct, incorrect, accuracy, weak_topics })
})

export default router
