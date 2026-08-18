import express from 'express';
import { body } from 'express-validator';
import { register, login, getMe } from '../controllers/authController.js';
import auth from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.post(
  '/register',
  upload.single('profileImageFile'),
  [
    body('name', 'Name is required').notEmpty(),
    body('username', 'Username is required').notEmpty(),
    body('email', 'Please include a valid email').isEmail(),
    body('password', 'Password must be at least 6 characters').isLength({ min: 6 }),
  ],
  register
);

router.post(
  '/login',
  [
    body('loginInput', 'Email or username is required').notEmpty(),
    body('password', 'Password is required').exists(),
  ],
  login
);

router.get('/me', auth, getMe);

export default router;
