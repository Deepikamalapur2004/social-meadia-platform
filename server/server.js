import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import connectDB from './config/db.js';
import User from './models/User.js';
import { seedDatabase } from './seed.js';

// Import Routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import postRoutes from './routes/postRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

// Enable trust proxy for Cloud Run / reverse proxy environment (required by express-rate-limit)
app.set('trust proxy', 1);

// Connect to MongoDB
connectDB().then(async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('Database empty! Running automatic initial seed...');
      await seedDatabase();
    }
  } catch (err) {
    console.warn('Auto-seed check failed:', err.message);
  }
});

// Security & Middleware
app.use(
  helmet({
    contentSecurityPolicy: false, // Allow cross-origin images for Unsplash & local uploads
    crossOriginEmbedderPolicy: false,
  })
);
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Rate limiter (1000 requests per 15 mins to accommodate active UI polling)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { message: 'Too many requests from this IP, please try again later.' },
});
app.use('/api/', limiter);

// Serve Static Uploads
const uploadsPath = path.join(process.cwd(), 'server', 'uploads');
app.use('/uploads', express.static(uploadsPath));

// API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Social Media API', timestamp: new Date() });
});

// Serve Frontend Static Files
const clientPath = path.join(process.cwd(), 'client');
app.use(express.static(clientPath));

// Catch-all route to serve client pages
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ message: 'API route not found' });
  }
  // If requesting a specific html file or fallback to index.html
  if (req.path.endsWith('.html')) {
    const pagePath = path.join(clientPath, req.path);
    return res.sendFile(pagePath);
  }
  res.sendFile(path.join(clientPath, 'index.html'));
});

// Start Server
app.listen(PORT, HOST, () => {
  const displayHost = HOST === '0.0.0.0' ? 'localhost' : HOST;
  console.log(`====================================================`);
  console.log(`🚀 Social Media Server running on http://${displayHost}:${PORT}`);
  console.log(`====================================================`);
});
