import { Router } from 'express';
import {
  postRecommendations,
  postChatSession,
  postChatMessage,
  getChatMessages,
} from '../controller/ai.controller';
import { optionalAuthenticate } from '../middleware/optional-auth.middleware';

const router = Router();

router.use(optionalAuthenticate);

router.post('/recommendations', postRecommendations);
router.post('/chat/sessions', postChatSession);
router.post('/chat/messages', postChatMessage);
router.get('/chat/sessions/:sessionId/messages', getChatMessages);

export default router;
