import Post from '../models/Post.js';
import User from '../models/User.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';

export const createPost = async (req, res) => {
  try {
    const { caption, image } = req.body;
    let imageUrl = image || '';

    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    if (!caption && !imageUrl) {
      return res.status(400).json({ message: 'Post must contain either text caption or image' });
    }

    const newPost = new Post({
      userId: req.user.id,
      caption: caption || '',
      image: imageUrl,
    });

    await newPost.save();

    const populatedPost = await Post.findById(newPost._id)
      .populate('userId', 'name username profileImage')
      .populate('likes', 'name username profileImage')
      .populate('comments');

    res.status(201).json(populatedPost);
  } catch (error) {
    console.error('createPost error:', error);
    res.status(500).json({ message: 'Error creating post', error: error.message });
  }
};

export const getPosts = async (req, res) => {
  try {
    const { search, filter } = req.query;
    let query = {};

    if (search) {
      const regex = new RegExp(search, 'i');
      query = { caption: regex };
    }

    let posts = await Post.find(query)
      .populate('userId', 'name username profileImage')
      .populate('likes', 'name username profileImage')
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: 'name username profileImage' },
      })
      .sort({ createdAt: -1 });

    if (filter === 'following' && req.user) {
      const currentUser = await User.findById(req.user.id);
      if (currentUser) {
        const followingIds = currentUser.following.map((id) => id.toString());
        followingIds.push(req.user.id.toString());
        posts = posts.filter((p) => p.userId && followingIds.includes(p.userId._id.toString()));
      }
    } else if (filter === 'popular') {
      posts.sort((a, b) => b.likes.length - a.likes.length);
    }

    res.json(posts);
  } catch (error) {
    console.error('getPosts error:', error);
    res.status(500).json({ message: 'Error fetching posts' });
  }
};

export const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('userId', 'name username profileImage')
      .populate('likes', 'name username profileImage')
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: 'name username profileImage' },
      });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.json(post);
  } catch (error) {
    console.error('getPostById error:', error);
    res.status(500).json({ message: 'Error fetching post' });
  }
};

export const updatePost = async (req, res) => {
  try {
    const { caption, image } = req.body;
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to edit this post' });
    }

    if (caption !== undefined) post.caption = caption;
    if (image !== undefined) post.image = image;
    if (req.file) post.image = `/uploads/${req.file.filename}`;

    await post.save();

    const updated = await Post.findById(post._id)
      .populate('userId', 'name username profileImage')
      .populate('likes', 'name username profileImage')
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: 'name username profileImage' },
      });

    res.json(updated);
  } catch (error) {
    console.error('updatePost error:', error);
    res.status(500).json({ message: 'Error updating post' });
  }
};

export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    await Comment.deleteMany({ postId: post._id });
    await Notification.deleteMany({ post: post._id });
    await Post.findByIdAndDelete(post._id);

    res.json({ message: 'Post deleted successfully', postId: req.params.id });
  } catch (error) {
    console.error('deletePost error:', error);
    res.status(500).json({ message: 'Error deleting post' });
  }
};

export const likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    const userId = req.user.id;

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (!post.likes.includes(userId)) {
      post.likes.push(userId);
      await post.save();

      // Create notification for post owner
      if (post.userId.toString() !== userId) {
        await Notification.create({
          receiver: post.userId,
          sender: userId,
          type: 'like',
          post: post._id,
        });
      }
    }

    const updated = await Post.findById(post._id).populate('likes', 'name username profileImage');
    res.json({ likes: updated.likes, count: updated.likes.length });
  } catch (error) {
    console.error('likePost error:', error);
    res.status(500).json({ message: 'Error liking post' });
  }
};

export const unlikePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    const userId = req.user.id;

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.likes = post.likes.filter((id) => id.toString() !== userId);
    await post.save();

    const updated = await Post.findById(post._id).populate('likes', 'name username profileImage');
    res.json({ likes: updated.likes, count: updated.likes.length });
  } catch (error) {
    console.error('unlikePost error:', error);
    res.status(500).json({ message: 'Error unliking post' });
  }
};

export const savePost = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const postId = req.params.id;

    const isSaved = user.savedPosts.includes(postId);

    if (isSaved) {
      user.savedPosts = user.savedPosts.filter((id) => id.toString() !== postId);
    } else {
      user.savedPosts.push(postId);
    }

    await user.save();
    res.json({ isSaved: !isSaved, savedPosts: user.savedPosts });
  } catch (error) {
    console.error('savePost error:', error);
    res.status(500).json({ message: 'Error saving post' });
  }
};

export const getSavedPosts = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'savedPosts',
      populate: [
        { path: 'userId', select: 'name username profileImage' },
        { path: 'likes', select: 'name username profileImage' },
        { path: 'comments', populate: { path: 'userId', select: 'name username profileImage' } },
      ],
    });

    res.json(user.savedPosts || []);
  } catch (error) {
    console.error('getSavedPosts error:', error);
    res.status(500).json({ message: 'Error fetching saved posts' });
  }
};
