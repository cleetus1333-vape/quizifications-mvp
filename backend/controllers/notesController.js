import { supabase } from '../supabaseClient.js'

/**
 * GET /api/notes
 * Query params: user_id, subject_id (at least one recommended)
 * Returns notes ordered newest first.
 */
export async function getNotes(req, res) {
  const { user_id, subject_id } = req.query

  let query = supabase
    .from('notes')
    .select('id, title, content, user_id, subject_id, created_at')
    .order('created_at', { ascending: false })

  if (user_id) query = query.eq('user_id', user_id)
  if (subject_id) query = query.eq('subject_id', subject_id)

  const { data, error } = await query

  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
}

/**
 * POST /api/notes
 * Body: { title, content, user_id?, subject_id? }
 * Inserts a note and returns the created record.
 */
export async function createNote(req, res) {
  const { title, content, user_id, subject_id } = req.body

  if (!title || !content) {
    return res.status(400).json({ error: 'title and content are required' })
  }

  const { data, error } = await supabase
    .from('notes')
    .insert({
      title,
      content,
      user_id: user_id ?? null,
      subject_id: subject_id ?? null,
    })
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.status(201).json(data)
}
