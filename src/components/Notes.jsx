import { useState, useEffect } from 'react'
import axios from 'axios'

export default function Notes() {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [generating, setGenerating] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    axios.get('/api/notes').then((res) => setNotes(res.data))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    const res = await axios.post('/api/notes', { title, content })
    setNotes([res.data, ...notes])
    setTitle('')
    setContent('')
  }

  async function handleGenerate(noteId) {
    setGenerating(noteId)
    setMessage('')
    try {
      const res = await axios.post('/api/questions/generate', { noteId })
      setMessage(`Generated ${res.data.count} question(s) for note.`)
    } catch {
      setMessage('Failed to generate questions.')
    } finally {
      setGenerating(null)
    }
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Notes</h2>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
        <input
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          style={{ padding: '0.5rem', borderRadius: 6, border: '1px solid #d1d5db' }}
        />
        <textarea
          placeholder="Paste your notes here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          required
          rows={5}
          style={{ padding: '0.5rem', borderRadius: 6, border: '1px solid #d1d5db', resize: 'vertical' }}
        />
        <button type="submit" style={{ padding: '0.5rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
          Save Note
        </button>
      </form>

      {message && <p style={{ marginBottom: '1rem', color: '#15803d' }}>{message}</p>}

      <ul style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {notes.map((note) => (
          <li key={note.id} style={{ background: '#fff', padding: '1rem', borderRadius: 8, border: '1px solid #e5e7eb' }}>
            <strong>{note.title}</strong>
            <p style={{ marginTop: '0.5rem', color: '#6b7280', fontSize: '0.9rem' }}>{note.content.slice(0, 120)}...</p>
            <button
              onClick={() => handleGenerate(note.id)}
              disabled={generating === note.id}
              style={{ marginTop: '0.75rem', padding: '0.4rem 0.8rem', background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
            >
              {generating === note.id ? 'Generating...' : 'Generate Questions'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
