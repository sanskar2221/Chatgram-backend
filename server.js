require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const authRoutes = require('./routes/auth');
const friendRoutes = require('./routes/friends');
const chatRoutes = require('./routes/chat');
const authMiddleware = require('./middleware/auth');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*', // You can restrict in production
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/chat', chatRoutes);

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Socket.IO authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error('Authentication error: Token missing'));
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = payload;
    next();
  } catch (err) {
    return next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.id}`);

  socket.on('joinRoom', (roomId) => {
    socket.join(roomId);
  });

  socket.on('leaveRoom', (roomId) => {
    socket.leave(roomId);
  });

  socket.on('sendMessage', async ({ roomId, content }) => {
    if (!roomId || !content || typeof content !== 'string' || !content.trim()) return;

    try {
      const ChatRoom = require('./models/ChatRoom');
      const Message = require('./models/Message');

      const room = await ChatRoom.findById(roomId);
      if (!room || !room.members.find((id) => id.toString() === socket.user.id)) return;

      const message = new Message({
        chatRoom: roomId,
        sender: socket.user.id,
        content: content.trim(),
      });

      await message.save();
      await message.populate('sender', 'name');

      io.to(roomId).emit('newMessage', message);
    } catch (err) {
      console.error('Error in sendMessage:', err);
    }
  });

  socket.on('typing', ({ roomId, typing }) => {
    if (roomId) {
      socket.to(roomId).emit('typing', { userId: socket.user.id, typing: !!typing });
    }
  });

  // WebRTC signaling events
  socket.on('webrtc-offer', ({ roomId, offer }) => {
    socket.to(roomId).emit('webrtc-offer', { from: socket.user.id, offer });
  });
  socket.on('webrtc-answer', ({ roomId, answer }) => {
    socket.to(roomId).emit('webrtc-answer', { from: socket.user.id, answer });
  });
  socket.on('webrtc-ice-candidate', ({ roomId, candidate }) => {
    socket.to(roomId).emit('webrtc-ice-candidate', { from: socket.user.id, candidate });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

