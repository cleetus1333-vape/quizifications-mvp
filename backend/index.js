import 'dotenv/config'
import express from 'express'
import cors from 'cors'

import notesRouter from './routes/notes.js'
import questionsRouter from './routes/questions.js'
import notificationsRouter from './routes/notifications.js'
import quizRouter from './routes/quiz.js'
import authRouter from './routes/auth.js'
import uploadRouter from './routes/upload.js'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRouter)
app.use('/api/notes/upload', uploadRouter)
app.use('/api/notes', notesRouter)
app.use('/api/questions', questionsRouter)
app.use('/api/notifications', notificationsRouter)
app.use('/api/quiz', quizRouter)

app.get('/health', (_req, res) => res.json({ status: 'ok' }))

app.listen(PORT, () => {
  console.log(`Quizifications backend running on http://localhost:${PORT}`)
})
