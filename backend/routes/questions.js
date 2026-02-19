import { Router } from 'express'
import { getQuestions, generateQuestion } from '../controllers/questionsController.js'

const router = Router()

router.get('/', getQuestions)
router.post('/generate', generateQuestion)

export default router
