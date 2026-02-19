import { useState } from 'react'
import axios from 'axios'

export default function Quiz() {
  const [noteId, setNoteId] = useState('')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  async function handleLoad() {
    if (!noteId) return
    const res = await axios.get(`/api/questions?noteId=${noteId}`)
    setQuestions(res.data)
    setAnswers({})
    setResult(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const res = await axios.post('/api/quiz/submit', {
      noteId,
      answers: questions.map((q) => ({
        questionId: q.id,
        question: q.question,
        userAnswer: answers[q.id] || '',
        correctAnswer: q.answer,
      })),
    })
    setResult(res.data)
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Take a Quiz</h2>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <input
          placeholder="Note ID (UUID)"
          value={noteId}
          onChange={(e) => setNoteId(e.target.value)}
          style={{ flex: 1, padding: '0.5rem', borderRadius: 6, border: '1px solid #d1d5db' }}
        />
        <button onClick={handleLoad} style={{ padding: '0.5rem 1rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
          Load
        </button>
      </div>

      {questions.length > 0 && (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {questions.map((q, i) => (
            <div key={q.id} style={{ background: '#fff', padding: '1rem', borderRadius: 8, border: '1px solid #e5e7eb' }}>
              <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{i + 1}. {q.question}</p>
              <input
                placeholder="Your answer"
                value={answers[q.id] || ''}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                style={{ width: '100%', padding: '0.4rem', borderRadius: 6, border: '1px solid #d1d5db' }}
              />
            </div>
          ))}
          <button type="submit" style={{ padding: '0.6rem', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
            Submit Quiz
          </button>
        </form>
      )}

      {result && (
        <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8 }}>
          <strong>Score: {result.score} / {result.total}</strong>
        </div>
      )}
    </div>
  )
}
