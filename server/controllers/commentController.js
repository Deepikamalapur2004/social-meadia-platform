import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import Notification from '../models/Notification.js';

export const addComment = async (req, res) => {
  try {
    const { text } = req.body;
    const { postId } = req.params;
    const userId = req.user.id;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text cannot be empty' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const newComment = new Comment({
      postId,
      userId,
      text: text.trim(),
    });

    await newComment.save();

    post.comments.push(newComment._id);
    await post.save();

    // Create notification for post owner
    if (post.userId.toString() !== userId) {
      await Notification.create({
        receiver: post.userId,
        sender: userId,
        type: 'comment',
        post: postId,
      });
    }

    const populatedComment = await Comment.findById(newComment._id).populate(
      'userId',
      'name username profileImage'
    );

    res.status(201).json(populatedComment);
  } catch (error) {
    console.error('addComment error:', error);
    res.status(500).json({ message: 'Error adding comment' });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const post = await Post.findById(comment.postId);

    // Only comment creator or post creator can delete
    if (comment.userId.toString() !== req.user.id && post && post.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    if (post) {
      post.comments = post.comments.filter((id) => id.toString() !== comment._id.toString());
      await post.save();
    }

    await Comment.findByIdAndDelete(comment._id);

    res.json({ message: 'Comment deleted successfully', commentId: req.params.id });
  } catch (error) {
    console.error('deleteComment error:', error);
    res.status(500).json({ message: 'Error deleting comment' });
  }
};
