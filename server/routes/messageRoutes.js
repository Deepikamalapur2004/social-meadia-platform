import express from 'express';
import { sendMessage, getMessages, getConversations } from '../controllers/messageController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/', auth, sendMessage);
router.get('/conversations', auth, getConversations);
router.get('/conversations/all', auth, getConversations);
router.get('/:userId', auth, getMessages);

export default router;
