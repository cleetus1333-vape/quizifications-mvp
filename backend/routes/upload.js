import { Router } from 'express'
import multer from 'multer'
import { createRequire } from 'module'
import { supabase } from '../supabaseClient.js'
import { generateQuestionsForNote } from '../controllers/questionsController.js'

const require = createRequire(import.meta.url)

const router = Router()
const upload = multer({ storage: multer.memoryStorage() })

// Polyfill browser globals needed by pdf-parse (pdfjs-dist) and tesseract.js on Node 18.
// Must run before either library is loaded; called once on first upload.
function ensurePolyfills() {
  if (typeof globalThis.DOMMatrix === 'undefined') {
    globalThis.DOMMatrix = class DOMMatrix {
      constructor() { this.a=1; this.b=0; this.c=0; this.d=1; this.e=0; this.f=0; this.is2D=true }
      multiply()       { return new globalThis.DOMMatrix() }
      inverse()        { return new globalThis.DOMMatrix() }
      translate()      { return new globalThis.DOMMatrix() }
      scale()          { return new globalThis.DOMMatrix() }
      rotate()         { return new globalThis.DOMMatrix() }
      transformPoint(p){ return p || { x: 0, y: 0 } }
      toFloat32Array() { return new Float32Array(16) }
      toFloat64Array() { return new Float64Array(16) }
    }
  }
  if (typeof globalThis.ImageData === 'undefined') {
    globalThis.ImageData = class ImageData {
      constructor(data, width, height) { this.data = data; this.width = width; this.height = height }
    }
  }
  if (typeof globalThis.Path2D === 'undefined') {
    globalThis.Path2D = class Path2D {}
  }
}

async function extractText(file) {
  ensurePolyfills()

  const mime = file.mimetype

  if (mime === 'text/plain') {
    return file.buffer.toString('utf-8')
  }

  if (mime === 'application/pdf') {
    const pdfParse = require('pdf-parse')
    const result = await pdfParse(file.buffer)
    return result.text
  }

  if (mime.startsWith('image/')) {
    const { default: Tesseract } = await import('tesseract.js')
    const { data } = await Tesseract.recognize(file.buffer, 'eng')
    return data.text
  }

  throw new Error(`Unsupported file type: ${mime}`)
}

// POST /api/notes/upload
router.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' })
  }

  const { user_id, title } = req.body
  const noteTitle = title || req.file.originalname

  let content
  try {
    content = await extractText(req.file)
  } catch (err) {
    return res.status(422).json({ error: err.message })
  }

  const mimeToSourceType = (mime) => {
    if (mime === 'text/plain') return 'text'
    if (mime === 'application/pdf') return 'pdf'
    if (mime.startsWith('image/')) return 'image'
    return 'text'
  }

  const { data: note, error: noteError } = await supabase
    .from('notes')
    .insert({
      user_id: user_id || null,
      title: noteTitle,
      content,
      source_type: mimeToSourceType(req.file.mimetype),
      filepath: null,
    })
    .select()
    .single()

  if (noteError) return res.status(500).json({ error: noteError.message })

  let questions = []
  try {
    questions = await generateQuestionsForNote(note.id, 3)
  } catch (err) {
    console.error('Question generation failed:', err.message)
  }

  res.status(201).json({ note, questions })
})

export default router
