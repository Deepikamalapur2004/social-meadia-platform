import dotenv from 'dotenv';
dotenv.config();

import connectDB from './config/db.js';
import User from './models/User.js';
import Post from './models/Post.js';
import Comment from './models/Comment.js';
import Message from './models/Message.js';
import Notification from './models/Notification.js';

const dummyUsersData = [
  {
    name: 'Sarah Connor',
    username: 'sarah_c',
    email: 'sarah@example.com',
    bio: 'Product Designer & Tech Enthusiast 🎨 | Building the future of UI/UX',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Alex Rivera',
    username: 'arivera',
    email: 'alex@example.com',
    bio: 'Full Stack Engineer 💻 | Open source contributor | Coffee addict ☕',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Elena Rostova',
    username: 'elena_art',
    email: 'elena@example.com',
    bio: 'Digital Artist & Photographer 📷 | Exploring color & light in Tokyo',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Marcus Chen',
    username: 'marcus_dev',
    email: 'marcus@example.com',
    bio: 'AI Researcher @ CyberLab 🤖 | Neural Networks & Vision Transformers',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Maya Patel',
    username: 'maya_fit',
    email: 'maya@example.com',
    bio: 'Fitness & Wellness Coach 🧘‍♀️ | Plant-based nutrition | Daily motivation',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'David Vance',
    username: 'david_v',
    email: 'david@example.com',
    bio: 'Startup Founder & Investor 🚀 | Building scalable SaaS solutions',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Sophia Martinez',
    username: 'sophia_m',
    email: 'sophia@example.com',
    bio: 'Travel Writer & Content Creator ✈️ | Currently in Barcelona 🇪🇸',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Lucas Dupont',
    username: 'lucas_sound',
    email: 'lucas@example.com',
    bio: 'Music Producer & Sound Engineer 🎧 | Synthwave & Ambient Beats',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Chloe Kim',
    username: 'chloe_codes',
    email: 'chloe@example.com',
    bio: 'UI Engineer & Design Systems lead 🌈 | React & Web Performance',
    profileImage: '',
    coverImage: '',
  },
  {
    name: 'Liam Jackson',
    username: 'liam_j',
    email: 'liam@example.com',
    bio: 'Automotive & Space Technology Enthusiast 🚗🚀 | Podcaster',
    profileImage: '',
    coverImage: '',
  },
];

const postImages = [
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&auto=format&fit=crop&q=80',
  '',
  '',
  '',
];

const captions = [
  'Just finished building a sleek new UI component library! Clean typography and fluid micro-interactions make all the difference. 🚀 #webdev #design',
  'Morning coffee setup in Tokyo! Ready to dive into Tokyo design week. ☕🎌 #tokyo #travel #coffee',
  'Exploring generative AI models and attention mechanisms today. The speed of evolution in tech is breathtaking! 🤖 #artificialintelligence #tech',
  'Sunrise yoga flow by the ocean. Movement is medicine. 🌊✨ #wellness #mindfulness #yoga',
  'Super excited to announce our seed funding round! Grateful for our incredible team and early adopters. 💼📈 #startup #founders #tech',
  'Late night studio jam session. Synthesis, rhythm, and coffee. 🎵🔊 #musicproducer #synthwave',
  'Mastering CSS Grid & Flexbox layout math. Nothing beats the feeling when responsive alignment snaps perfectly into place! 💻🔥 #frontend #css',
  'Barcelona sunset views from Park Güell. Traveling fuels the creative soul. 🌅🇪🇸 #barcelona #spain #travel',
  'New blog post published: "Architecting Scalable Microservices with Node.js & Mongo". Link in bio! 📄💡 #coding #backend',
  'Chasing light in urban architecture. Shadows tell as much story as the highlight. 🏢📷 #photography #architecture',
  'Simple clean code is better than clever complex code. Always craft for readability. 💡 #developer #programming',
  'Weekend road trip through the coastal highway! Nature is the ultimate recharge. 🚗🌲 #adventure #roadtrip',
  'Who else loves dark mode UI with soft neon accents? What are your favorite accent colors? 🖤💜 #uiux #design',
  'Productivity tip of the day: Block 2 hours of uninterrupted deep work every morning before checking emails. ⌛ #productivity',
  'Debugging a race condition for 3 hours only to find a missing await keyword... Classic! 😂 #developerlife',
];

const sampleComments = [
  'This looks absolutely amazing! 🔥',
  'Totally agree with this perspective. Great insights!',
  'Love the clean color palette here! 😍',
  'Could not have said it better myself. Thanks for sharing!',
  'Super inspiring work! Keep it up 🚀',
  'Where was this photo taken? Looks unreal!',
  'Bookmarked this post! Really helpful tips.',
  'Awesome update, congratulations! 🎉',
  'The detail on this is top notch. 👏',
  'Haha so relatable! Happened to me yesterday.',
  'Great shot! What camera setup did you use?',
  'Definitely trying this out in my next project!',
];

const sampleMessages = [
  'Hey! Saw your latest post, loved the design work!',
  'Thanks so much! Really appreciate the kind words.',
  'Are you attending the tech summit next week?',
  'Yes I am! Let’s catch up for coffee there.',
  'Awesome, see you there!',
  'Hey, do you have a quick minute to review this UI layout?',
  'Sure thing, send over the link!',
  'Just sent it. Let me know your thoughts!',
];

export const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing database collections...');
    await User.deleteMany({});
    await Post.deleteMany({});
    await Comment.deleteMany({});
    await Message.deleteMany({});
    await Notification.deleteMany({});

    console.log('Seeding 10 Dummy Users...');

    const createdUsers = [];
    for (const u of dummyUsersData) {
      const user = new User({
        ...u,
        password: 'Password123!',
      });
      await user.save();
      createdUsers.push(user);
    }

    console.log('Building follow/following connections...');
    // Connect users with followers/following
    for (let i = 0; i < createdUsers.length; i++) {
      const u = createdUsers[i];
      const otherUsers = createdUsers.filter((_, idx) => idx !== i);
      // Pick 3 to 6 random users to follow
      const followCount = Math.floor(Math.random() * 4) + 3;
      const shuffled = [...otherUsers].sort(() => 0.5 - Math.random());
      const chosenToFollow = shuffled.slice(0, followCount);

      for (const target of chosenToFollow) {
        if (!u.following.includes(target._id)) {
          u.following.push(target._id);
        }
        if (!target.followers.includes(u._id)) {
          target.followers.push(u._id);
          await target.save();
        }
      }
      await u.save();
    }

    console.log('Seeding 30 Dummy Posts...');
    const createdPosts = [];
    for (let i = 0; i < 30; i++) {
      const randomUser = createdUsers[Math.floor(Math.random() * createdUsers.length)];
      const caption = captions[i % captions.length];
      const image = postImages[i % postImages.length];

      // Pick random likes
      const likesCount = Math.floor(Math.random() * 7);
      const randomLikers = [...createdUsers]
        .sort(() => 0.5 - Math.random())
        .slice(0, likesCount)
        .map((usr) => usr._id);

      const post = new Post({
        userId: randomUser._id,
        caption,
        image,
        likes: randomLikers,
      });

      await post.save();
      createdPosts.push(post);
    }

    console.log('Seeding 100 Comments...');
    let totalComments = 0;
    for (let i = 0; i < 100; i++) {
      const randomPost = createdPosts[Math.floor(Math.random() * createdPosts.length)];
      const randomUser = createdUsers[Math.floor(Math.random() * createdUsers.length)];
      const commentText = sampleComments[i % sampleComments.length];

      const comment = new Comment({
        postId: randomPost._id,
        userId: randomUser._id,
        text: commentText,
      });

      await comment.save();

      randomPost.comments.push(comment._id);
      await randomPost.save();
      totalComments++;
    }

    console.log('Seeding Direct Messages...');
    for (let i = 0; i < createdUsers.length - 1; i++) {
      const sender = createdUsers[i];
      const receiver = createdUsers[i + 1];

      for (let m = 0; m < 4; m++) {
        const msgText = sampleMessages[m % sampleMessages.length];
        const msg = new Message({
          sender: m % 2 === 0 ? sender._id : receiver._id,
          receiver: m % 2 === 0 ? receiver._id : sender._id,
          message: msgText,
        });
        await msg.save();
      }
    }

    console.log('Seeding Notifications...');
    for (let i = 0; i < 15; i++) {
      const randomPost = createdPosts[i % createdPosts.length];
      const sender = createdUsers[(i + 1) % createdUsers.length];
      const receiver = randomPost.userId;

      if (sender._id.toString() !== receiver.toString()) {
        const types = ['like', 'comment', 'follow'];
        const type = types[i % types.length];

        await Notification.create({
          receiver,
          sender: sender._id,
          type,
          post: type !== 'follow' ? randomPost._id : null,
          isRead: i % 3 === 0,
        });
      }
    }

    console.log('====================================================');
    console.log('SEEDING COMPLETE SUCCESS!');
    console.log(`- Created ${createdUsers.length} Users (Default password: Password123!)`);
    console.log(`- Created ${createdPosts.length} Posts`);
    console.log(`- Created ${totalComments} Comments`);
    console.log('- Populated Followers, Following, Messages & Notifications');
    console.log('====================================================');
  } catch (err) {
    console.error('Error seeding database:', err);
  }
};

// If run directly via `node server/seed.js` or `npm run seed`
if (process.argv[1].includes('seed.js')) {
  seedDatabase().then(() => {
    process.exit(0);
  });
}
