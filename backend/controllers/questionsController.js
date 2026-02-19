import { anthropic } from '../claudeClient.js'
import { supabase } from '../supabaseClient.js'

const MCQ_PROMPT = (noteText, count) => `\
You are a quiz question generator. Given the study notes below, generate exactly ${count} multiple-choice questions.

Respond with ONLY a JSON array — no markdown, no explanation — in this exact shape:
[
  {
    "question_text": "...",
    "option_a": "...",
    "option_b": "...",
    "option_c": "...",
    "option_d": "...",
    "correct_option": "A",
    "difficulty": "medium"
  }
]

Rules:
- correct_option must be one uppercase letter: A, B, C, or D
- difficulty must be one of: easy, medium, hard
- All four options must be plausible but only one correct
- Return exactly ${count} questions in the array

Study notes:
${noteText}`

/**
 * GET /api/questions?note_id=<uuid>
 */
export async function getQuestions(req, res) {
  const { note_id } = req.query

  let query = supabase
    .from('questions')
    .select('id, note_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty, created_at')
    .order('created_at', { ascending: true })

  if (note_id) query = query.eq('note_id', note_id)

  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
}

/**
 * POST /api/questions/generate
 * Body: { note_id?, note_text?, count? }
 * At least one of note_id or note_text is required.
 */
export async function generateQuestions(req, res) {
  const { note_id, note_text, count = 3 } = req.body

  if (!note_id && !note_text) {
    return res.status(400).json({ error: 'Provide note_id or note_text' })
  }

  let resolvedText = note_text
  let resolvedNoteId = note_id

  if (note_id && !resolvedText) {
    const { data: note, error: noteError } = await supabase
      .from('notes')
      .select('id, content')
      .eq('id', note_id)
      .single()

    if (noteError || !note) {
      return res.status(404).json({ error: 'Note not found' })
    }

    resolvedText = note.content
    resolvedNoteId = note.id
  }

  let questions
  try {
    questions = await generateQuestionsForNote(resolvedNoteId, count, resolvedText)
  } catch (err) {
    return res.status(502).json({ error: err.message })
  }

  res.status(201).json(questions)
}

/**
 * Internal helper: generate `count` questions for a note and insert them.
 * Returns the inserted question rows.
 */
export async function generateQuestionsForNote(note_id, count = 3, noteText = null) {
  let resolvedText = noteText

  if (!resolvedText) {
    const { data: note, error: noteError } = await supabase
      .from('notes')
      .select('content')
      .eq('id', note_id)
      .single()

    if (noteError || !note) throw new Error('Note not found')
    resolvedText = note.content
  }

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: MCQ_PROMPT(resolvedText, count) }],
  })

  let mcqs
  try {
    mcqs = JSON.parse(message.content[0].text)
  } catch {
    throw new Error('Claude returned an unexpected response (not valid JSON)')
  }

  if (!Array.isArray(mcqs)) {
    throw new Error('Claude response is not a JSON array')
  }

  const required = ['question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option', 'difficulty']
  const rows = mcqs.map((mcq) => {
    const missing = required.filter((k) => !mcq[k])
    if (missing.length) throw new Error(`Claude response missing fields: ${missing.join(', ')}`)
    return {
      note_id: note_id ?? null,
      question_text: mcq.question_text,
      option_a: mcq.option_a,
      option_b: mcq.option_b,
      option_c: mcq.option_c,
      option_d: mcq.option_d,
      correct_option: mcq.correct_option.trim().toUpperCase().charAt(0),
      difficulty: mcq.difficulty,
    }
  })

  const { data: saved, error: insertError } = await supabase
    .from('questions')
    .insert(rows)
    .select()

  if (insertError) throw new Error(insertError.message)
  return saved
}
