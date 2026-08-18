import Message from '../models/Message.js';
import User from '../models/User.js';

const normalizeMessage = (messageDoc) => ({
  _id: messageDoc._id,
  senderId: messageDoc.sender?._id?.toString?.() || messageDoc.sender,
  receiverId: messageDoc.receiver?._id?.toString?.() || messageDoc.receiver,
  text: messageDoc.message || messageDoc.text,
  message: messageDoc.message || messageDoc.text,
  createdAt: messageDoc.createdAt,
});

export const sendMessage = async (req, res) => {
  try {
    const { receiver, receiverId, message, text } = req.body;
    const sender = req.user.id;
    const targetReceiver = receiver || receiverId;
    const messageText = message || text;

    if (!targetReceiver || !messageText || !messageText.trim()) {
      return res.status(400).json({ message: 'Receiver and message text are required' });
    }

    const newMessage = new Message({
      sender,
      receiver: targetReceiver,
      message: messageText.trim(),
    });

    await newMessage.save();

    const populated = await Message.findById(newMessage._id)
      .populate('sender', 'name username profileImage')
      .populate('receiver', 'name username profileImage');

    const responsePayload = normalizeMessage(populated);
    res.status(201).json(responsePayload);
  } catch (error) {
    console.error('sendMessage error:', error);
    res.status(500).json({ message: 'Error sending message' });
  }
};

export const getMessages = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user.id;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: targetUserId },
        { sender: targetUserId, receiver: currentUserId },
      ],
    })
      .populate('sender', 'name username profileImage')
      .populate('receiver', 'name username profileImage')
      .sort({ createdAt: 1 });

    res.json(messages.map(normalizeMessage));
  } catch (error) {
    console.error('getMessages error:', error);
    res.status(500).json({ message: 'Error fetching messages' });
  }
};

export const getConversations = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const messages = await Message.find({
      $or: [{ sender: currentUserId }, { receiver: currentUserId }],
    })
      .populate('sender', 'name username profileImage')
      .populate('receiver', 'name username profileImage')
      .sort({ createdAt: -1 });

    const conversationMap = new Map();

    messages.forEach((msg) => {
      const partner = msg.sender._id.toString() === currentUserId ? msg.receiver : msg.sender;
      if (partner && !conversationMap.has(partner._id.toString())) {
        conversationMap.set(partner._id.toString(), {
          otherUser: partner,
          lastMessage: normalizeMessage(msg),
        });
      }
    });

    res.json(Array.from(conversationMap.values()));
  } catch (error) {
    console.error('getConversations error:', error);
    res.status(500).json({ message: 'Error fetching conversations' });
  }
};
