const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const chatController = require('../controllers/chatController');

router.get('/rooms', authMiddleware, chatController.getRooms);
router.post('/rooms', authMiddleware, chatController.createRoom);
router.get('/rooms/:roomId/messages', authMiddleware, chatController.getMessages);

module.exports = router;

