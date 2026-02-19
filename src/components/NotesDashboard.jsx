import { useState, useEffect } from 'react'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'

const btn = (color = '#4f46e5') => ({
  padding: '0.4rem 0.8rem',
  background: color,
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  cursor: 'pointer',
  fontSize: '0.85rem',
})

const input = {
  display: 'block',
  width: '100%',
  padding: '0.5rem',
  marginBottom: '0.5rem',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontSize: '0.95rem',
  boxSizing: 'border-box',
}

function AddNoteForm({ user_id, onAdded }) {
  const [tab, setTab] = useState('type')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [file, setFile] = useState(null)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)

  async function submitText(e) {
    e.preventDefault()
    setLoading(true)
    setStatus('')
    try {
      const { data } = await axios.post(`${API}/api/notes`, { user_id, title, content })
      setStatus(`Note saved (ID: ${data.id})`)
      setTitle('')
      setContent('')
      onAdded()
    } catch (err) {
      setStatus('Error: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  async function submitFile(e) {
    e.preventDefault()
    if (!file) return
    setLoading(true)
    setStatus('')
    try {
      const form = new FormData()
      if (user_id) form.append('user_id', user_id)
      if (title) form.append('title', title)
      form.append('file', file)
      const { data } = await axios.post(`${API}/api/notes/upload`, form)
      setStatus(`Uploaded! ${data.questions?.length || 0} questions generated.`)
      setTitle('')
      setFile(null)
      onAdded()
    } catch (err) {
      setStatus('Error: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const tabBtn = (t) => ({
    padding: '0.3rem 0.8rem',
    background: tab === t ? '#4f46e5' : '#e5e7eb',
    color: tab === t ? '#fff' : '#374151',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    marginRight: '0.5rem',
  })

  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '1rem', marginBottom: '1.5rem' }}>
      <h3 style={{ marginTop: 0 }}>Add Note</h3>
      <div style={{ marginBottom: '1rem' }}>
        <button style={tabBtn('type')} onClick={() => setTab('type')}>Type Note</button>
        <button style={tabBtn('upload')} onClick={() => setTab('upload')}>Upload File</button>
      </div>

      {tab === 'type' ? (
        <form onSubmit={submitText}>
          <input style={input} placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} required />
          <textarea
            style={{ ...input, height: 100, resize: 'vertical' }}
            placeholder="Note content…"
            value={content}
            onChange={e => setContent(e.target.value)}
            required
          />
          <button type="submit" style={btn()} disabled={loading}>{loading ? 'Saving…' : 'Save Note'}</button>
        </form>
      ) : (
        <form onSubmit={submitFile}>
          <input style={input} placeholder="Title (optional)" value={title} onChange={e => setTitle(e.target.value)} />
          <input
            style={input}
            type="file"
            accept=".txt,.pdf,.jpg,.jpeg,.png"
            onChange={e => setFile(e.target.files[0])}
            required
          />
          <button type="submit" style={btn('#059669')} disabled={loading}>{loading ? 'Uploading…' : 'Upload & Generate'}</button>
        </form>
      )}
      {status && <p style={{ marginTop: '0.5rem', color: '#374151', fontSize: '0.9rem' }}>{status}</p>}
    </div>
  )
}

function NoteCard({ note, user_id }) {
  const [qCount, setQCount] = useState(null)
  const [schedStatus, setSchedStatus] = useState('')
  const [loading, setLoading] = useState(false)

  async function generateQuestions() {
    setLoading(true)
    try {
      const { data } = await axios.post(`${API}/api/questions/generate`, { note_id: note.id, count: 3 })
      setQCount(Array.isArray(data) ? data.length : 1)
    } catch (err) {
      setQCount('Error: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  async function scheduleNotification() {
    setLoading(true)
    setSchedStatus('')
    try {
      // Fetch questions for this note
      const { data: questions } = await axios.get(`${API}/api/questions?note_id=${note.id}`)
      if (!questions?.length) {
        setSchedStatus('No questions yet — generate some first.')
        setLoading(false)
        return
      }
      const question = questions[0]
      const scheduled_at = new Date(Date.now() + 5000).toISOString()

      // Schedule notification
      await axios.post(`${API}/api/notifications/schedule`, {
        user_id: user_id || null,
        question_id: question.id,
        scheduled_at,
      })

      // Push immediately
      await axios.post(`${API}/api/notifications/push`, {
        user_id: user_id || null,
        question_id: question.id,
      })

      setSchedStatus('Notification sent!')
    } catch (err) {
      setSchedStatus('Error: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '1rem', marginBottom: '0.75rem' }}>
      <strong>{note.title}</strong>
      <p style={{ color: '#6b7280', fontSize: '0.85rem', margin: '0.25rem 0 0.75rem' }}>
        {note.content?.slice(0, 120)}{note.content?.length > 120 ? '…' : ''}
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button style={btn()} onClick={generateQuestions} disabled={loading}>
          Generate Questions {qCount !== null ? `(${qCount} created)` : ''}
        </button>
        <button style={btn('#d97706')} onClick={scheduleNotification} disabled={loading}>
          Schedule Quiz Notification
        </button>
      </div>
      {schedStatus && <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#374151' }}>{schedStatus}</p>}
    </div>
  )
}

export default function NotesDashboard({ user_id }) {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)

  async function fetchNotes() {
    setLoading(true)
    try {
      const url = user_id ? `${API}/api/notes?user_id=${user_id}` : `${API}/api/notes`
      const { data } = await axios.get(url)
      setNotes(data)
    } catch (err) {
      console.error('Failed to fetch notes:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchNotes() }, [user_id])

  return (
    <div>
      <AddNoteForm user_id={user_id} onAdded={fetchNotes} />
      <h3>Your Notes</h3>
      {loading ? (
        <p>Loading notes…</p>
      ) : notes.length === 0 ? (
        <p style={{ color: '#6b7280' }}>No notes yet. Add one above!</p>
      ) : (
        notes.map(note => <NoteCard key={note.id} note={note} user_id={user_id} />)
      )}
    </div>
  )
}
