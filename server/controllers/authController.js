import jwtPkg from 'jsonwebtoken';
import User from '../models/User.js';

const { sign } = jwtPkg;

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.warn('JWT_SECRET is not set. Authentication tokens will not be signed securely. Set JWT_SECRET in your environment.');
}

export const register = async (req, res) => {
  try {
    const { name, username, email, password, bio } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({ message: 'Please enter all required fields' });
    }

    const cleanUsername = username.toLowerCase().trim();
    const cleanEmail = email.toLowerCase().trim();
    const uploadedProfileImage = req.file ? `/uploads/${req.file.filename}` : '';

    // Check existing user
    const existingUser = await User.findOne({
      $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });

    if (existingUser) {
      if (existingUser.email === cleanEmail) {
        return res.status(400).json({ message: 'Email already registered' });
      }
      return res.status(400).json({ message: 'Username is already taken' });
    }

    // Create user with the requested plain-text password value
    const newUser = new User({
      name,
      username: cleanUsername,
      email: cleanEmail,
      password,
      bio: bio || 'Hello! I just joined the network. ✨',
      profileImage: uploadedProfileImage,
    });

    await newUser.save();

    // Generate Token
    const token = sign({ id: newUser._id }, JWT_SECRET, { expiresIn: '7d' });

    const userObj = newUser.toObject();
    delete userObj.password;

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: userObj,
    });
  } catch (error) {
    console.error('Register Error:', error);
    res.status(500).json({ message: 'Server error during registration', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { loginInput, password } = req.body;

    if (!loginInput || !password) {
      return res.status(400).json({ message: 'Please provide email/username and password' });
    }

    const cleanInput = loginInput.toLowerCase().trim();

    // Find user by email or username
    const user = await User.findOne({
      $or: [{ email: cleanInput }, { username: cleanInput }],
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password directly against the stored password value
    if (user.password !== password) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate Token
    const token = sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    const userObj = user.toObject();
    delete userObj.password;

    res.json({
      message: 'Logged in successfully',
      token,
      user: userObj,
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server error during login', error: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('followers', 'name username profileImage bio')
      .populate('following', 'name username profileImage bio')
      .populate('savedPosts');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('GetMe Error:', error);
    res.status(500).json({ message: 'Server error fetching user profile' });
  }
};
