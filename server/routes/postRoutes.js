import express from 'express';
import {
  createPost,
  getPosts,
  getSavedPosts,
  getPostById,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  savePost,
} from '../controllers/postController.js';
import auth from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.post('/', auth, upload.single('image'), createPost);
router.get('/', auth, getPosts);
router.get('/saved', auth, getSavedPosts);
router.get('/:id', auth, getPostById);
router.put('/:id', auth, upload.single('image'), updatePost);
router.delete('/:id', auth, deletePost);
router.put('/like/:id', auth, likePost);
router.put('/unlike/:id', auth, unlikePost);
router.put('/save/:id', auth, savePost);

export default router;
