import User from '../models/User.js';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';
import fs from 'fs';
import path from 'path';

export const getUsers = async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};

    if (search) {
      const regex = new RegExp(search, 'i');
      query = {
        $or: [{ name: regex }, { username: regex }],
      };
    }

    const users = await User.find(query)
      .select('-password')
      .limit(30)
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (error) {
    console.error('getUsers error:', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('followers', 'name username profileImage bio')
      .populate('following', 'name username profileImage bio');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const posts = await Post.find({ userId: user._id })
      .populate('userId', 'name username profileImage')
      .populate('likes', 'name username profileImage')
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: 'name username profileImage' },
      })
      .sort({ createdAt: -1 });

    res.json({
      user,
      posts,
    });
  } catch (error) {
    console.error('getUserById error:', error);
    res.status(500).json({ message: 'Error fetching user profile' });
  }
};

export const editProfile = async (req, res) => {
  try {
    const {
      name,
      username,
      bio,
      profileImage,
      coverImage,
      privacy,
    } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (username && username.toLowerCase() !== user.username) {
      const existing = await User.findOne({ username: username.toLowerCase().trim() });
      if (existing) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
      user.username = username.toLowerCase().trim();
    }

    if (name) user.name = name.trim();
    if (bio !== undefined) user.bio = bio.trim();
    if (privacy && ['public', 'private'].includes(privacy)) user.privacy = privacy;

    // Helper to remove an uploaded file path (if stored under /uploads/)
    const removeUploadedFile = (filePath) => {
      try {
        if (filePath && typeof filePath === 'string' && filePath.startsWith('/uploads/')) {
          const filename = path.basename(filePath);
          const absPath = path.join(process.cwd(), 'server', 'uploads', filename);
          if (fs.existsSync(absPath)) {
            fs.unlinkSync(absPath);
          }
        }
      } catch (err) {
        console.warn('Failed to remove old upload', err.message);
      }
    };

    // Handle file uploads if present (multipart/form-data)
    if (req.files) {
      if (req.files.profileImageFile && req.files.profileImageFile[0]) {
        // remove previous uploaded file if any
        removeUploadedFile(user.profileImage);
        user.profileImage = `/uploads/${req.files.profileImageFile[0].filename}`;
      }
      if (req.files.coverImageFile && req.files.coverImageFile[0]) {
        removeUploadedFile(user.coverImage);
        user.coverImage = `/uploads/${req.files.coverImageFile[0].filename}`;
      }
    }

    // Allow explicit profileImage/coverImage values (including empty string to clear)
    if (profileImage !== undefined && typeof profileImage === 'string') {
      // if clearing and previous was uploaded, remove file
      if (!profileImage.trim()) {
        removeUploadedFile(user.profileImage);
      }
      user.profileImage = profileImage.trim();
    }

    if (coverImage !== undefined && typeof coverImage === 'string') {
      if (!coverImage.trim()) {
        removeUploadedFile(user.coverImage);
      }
      user.coverImage = coverImage.trim();
    }

    await user.save();

    const updatedUser = await User.findById(userId).select('-password');
    res.json({ message: 'Profile updated successfully', user: updatedUser });
  } catch (error) {
    console.error('editProfile error:', error);
    res.status(500).json({ message: 'Error updating profile', error: error.message });
  }
};

export const followUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user.id;

    if (targetUserId === currentUserId) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!currentUser.following.includes(targetUserId)) {
      currentUser.following.push(targetUserId);
      await currentUser.save();
    }

    if (!targetUser.followers.includes(currentUserId)) {
      targetUser.followers.push(currentUserId);
      await targetUser.save();

      // Send follow notification
      await Notification.create({
        receiver: targetUserId,
        sender: currentUserId,
        type: 'follow',
      });
    }

    res.json({ message: 'User followed successfully', followersCount: targetUser.followers.length });
  } catch (error) {
    console.error('followUser error:', error);
    res.status(500).json({ message: 'Error following user' });
  }
};

export const unfollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user.id;

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    currentUser.following = currentUser.following.filter(
      (id) => id.toString() !== targetUserId
    );
    await currentUser.save();

    targetUser.followers = targetUser.followers.filter(
      (id) => id.toString() !== currentUserId
    );
    await targetUser.save();

    res.json({ message: 'User unfollowed successfully', followersCount: targetUser.followers.length });
  } catch (error) {
    console.error('unfollowUser error:', error);
    res.status(500).json({ message: 'Error unfollowing user' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { oldPassword, currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const suppliedOldPassword = oldPassword || currentPassword;

    if (!suppliedOldPassword || !newPassword) {
      return res.status(400).json({ message: 'Please provide both old and new password' });
    }

    const user = await User.findById(userId);
    if (user.password !== suppliedOldPassword) {
      return res.status(400).json({ message: 'Incorrect current password' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('changePassword error:', error);
    res.status(500).json({ message: 'Error updating password' });
  }
};

export const deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;

    // Clean up posts
    await Post.deleteMany({ userId });
    // Clean up comments
    await Comment.deleteMany({ userId });
    // Clean up messages
    await Message.deleteMany({ $or: [{ sender: userId }, { receiver: userId }] });
    // Clean up notifications
    await Notification.deleteMany({ $or: [{ sender: userId }, { receiver: userId }] });
    // Delete User
    await User.findByIdAndDelete(userId);

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('deleteAccount error:', error);
    res.status(500).json({ message: 'Error deleting account' });
  }
};
