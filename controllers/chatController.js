const ChatRoom = require('../models/ChatRoom');
const Message = require('../models/Message');

exports.getRooms = async (req, res) => {
  try {
    const rooms = await ChatRoom.find({ members: req.user.id }).sort({ updatedAt: -1 });
    res.json({ rooms });
  } catch (err) {
    console.error('getRooms error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createRoom = async (req, res) => {
  const { name, memberIds, isGroup } = req.body;
  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    return res.status(400).json({ message: 'memberIds must be a non-empty array' });
  }
  try {
    if (!memberIds.includes(req.user.id)) {
      memberIds.push(req.user.id);
    }
    if (!isGroup && memberIds.length === 2) {
      const existingRoom = await ChatRoom.findOne({
        isGroup: false,
        members: { $all: memberIds, $size: 2 },
      });
      if (existingRoom) return res.json({ room: existingRoom });
    }
    const newRoom = new ChatRoom({ name: isGroup ? name : '', isGroup: !!isGroup, members: memberIds });
    await newRoom.save();

    res.json({ room: newRoom });
  } catch (err) {
    console.error('createRoom error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getMessages = async (req, res) => {
  const { roomId } = req.params;
  const limit = parseInt(req.query.limit) || 50;
  const skip = parseInt(req.query.skip) || 0;
  try {
    const room = await ChatRoom.findById(roomId);
    if (!room) return res.status(404).json({ message: 'Chat room not found' });
    if (!room.members.includes(req.user.id))
      return res.status(403).json({ message: 'Access forbidden' });
    const messages = await Message.find({ chatRoom: roomId })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'name');
    res.json({ messages });
  } catch (err) {
    console.error('getMessages error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};


