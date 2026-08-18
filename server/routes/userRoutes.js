import express from 'express';
import {
  getUsers,
  getUserById,
  editProfile,
  deleteAccount,
  followUser,
  unfollowUser,
  changePassword,
} from '../controllers/userController.js';
import auth from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.get('/', auth, getUsers);
router.get('/:id', auth, getUserById);

router.put(
  '/edit',
  auth,
  upload.fields([
    { name: 'profileImageFile', maxCount: 1 },
    { name: 'coverImageFile', maxCount: 1 },
  ]),
  editProfile
);

router.delete('/delete', auth, deleteAccount);
router.put('/follow/:id', auth, followUser);
router.put('/unfollow/:id', auth, unfollowUser);
router.put('/change-password', auth, changePassword);

export default router;
