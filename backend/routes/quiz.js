import { Router } from 'express'
import { supabase } from '../supabaseClient.js'

const router = Router()

// POST /api/quiz/submit
router.post('/submit', async (req, res) => {
  const { noteId, user_id, answers } = req.body

  if (!Array.isArray(answers) || answers.length === 0) {
    return res.status(400).json({ error: 'answers array is required' })
  }

  // Score: compare userAnswer to correctAnswer (case-insensitive trim)
  const scored = answers.map((a) => ({
    ...a,
    correct:
      a.userAnswer.trim().toLowerCase() === a.correctAnswer.trim().toLowerCase(),
  }))

  const score = scored.filter((a) => a.correct).length
  const total = scored.length

  const { data, error } = await supabase
    .from('quiz_submissions')
    .insert({
      user_id: user_id || 'anonymous',
      note_id: noteId || null,
      score,
      total,
      answers: scored,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })

  res.status(201).json({ score, total, submission: data })
})

export default router
