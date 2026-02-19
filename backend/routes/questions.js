import { Router } from 'express'
import { getQuestions, generateQuestions } from '../controllers/questionsController.js'

const router = Router()

router.get('/', getQuestions)
router.post('/generate', generateQuestions)

export default router
