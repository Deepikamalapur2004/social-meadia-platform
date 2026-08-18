import express from 'express';
import { addComment, deleteComment } from '../controllers/commentController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/:postId', auth, addComment);
router.delete('/:id', auth, deleteComment);

export default router;
