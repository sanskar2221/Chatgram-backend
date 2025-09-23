const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const friendController = require('../controllers/friendController');

router.post('/request', authMiddleware, friendController.sendRequest);
router.get('/requests', authMiddleware, friendController.getRequests);
router.post('/accept', authMiddleware, friendController.acceptRequest);
router.post('/reject', authMiddleware, friendController.rejectRequest);
router.get('/list', authMiddleware, friendController.getFriends);

module.exports = router;

