const User = require('../models/User');

exports.sendRequest = async (req, res) => {
  const { email } = req.body;
  const fromUserId = req.user.id;
  if (!email) return res.status(400).json({ message: 'Email is required' });

  try {
    const toUser = await User.findOne({ email: email.toLowerCase() });
    if (!toUser) return res.status(404).json({ message: 'User not found' });
    if (toUser._id.equals(fromUserId))
      return res.status(400).json({ message: 'Cannot send friend request to yourself' });

    const fromUser = await User.findById(fromUserId);

    if (fromUser.friends.includes(toUser._id)) {
      return res.status(400).json({ message: 'User is already your friend' });
    }
    if (fromUser.friendRequestsSent.includes(toUser._id)) {
      return res.status(400).json({ message: 'Friend request already sent' });
    }
    if (fromUser.friendRequestsReceived.includes(toUser._id)) {
      // Accept friend request automatically
      fromUser.friends.push(toUser._id);
      toUser.friends.push(fromUser._id);
      fromUser.friendRequestsReceived = fromUser.friendRequestsReceived.filter(
        (id) => !id.equals(toUser._id)
      );
      toUser.friendRequestsSent = toUser.friendRequestsSent.filter(
        (id) => !id.equals(fromUser._id)
      );
      await fromUser.save();
      await toUser.save();

      return res.json({ message: 'Friend request accepted automatically' });
    }

    fromUser.friendRequestsSent.push(toUser._id);
    toUser.friendRequestsReceived.push(fromUser._id);
    await fromUser.save();
    await toUser.save();

    return res.json({ message: 'Friend request sent' });
  } catch (err) {
    console.error('sendRequest error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.getRequests = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('friendRequestsReceived', 'name email');
    res.json({ requests: user.friendRequestsReceived });
  } catch (err) {
    console.error('getRequests error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.acceptRequest = async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: 'userId is required' });

  try {
    const currentUser = await User.findById(req.user.id);
    const requestingUser = await User.findById(userId);

    if (!requestingUser) return res.status(404).json({ message: 'Requesting user not found' });

    if (
      !currentUser.friendRequestsReceived.includes(requestingUser._id) ||
      !requestingUser.friendRequestsSent.includes(currentUser._id)
    ) {
      return res.status(400).json({ message: 'No pending friend request' });
    }

    currentUser.friends.push(requestingUser._id);
    requestingUser.friends.push(currentUser._id);

    currentUser.friendRequestsReceived = currentUser.friendRequestsReceived.filter(
      (id) => !id.equals(requestingUser._id)
    );
    requestingUser.friendRequestsSent = requestingUser.friendRequestsSent.filter(
      (id) => !id.equals(currentUser._id)
    );

    await currentUser.save();
    await requestingUser.save();

    res.json({ message: 'Friend request accepted' });
  } catch (err) {
    console.error('acceptRequest error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.rejectRequest = async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: 'userId is required' });

  try {
    const currentUser = await User.findById(req.user.id);
    const requestingUser = await User.findById(userId);
    if (!requestingUser) return res.status(404).json({ message: 'Requesting user not found' });

    if (
      !currentUser.friendRequestsReceived.includes(requestingUser._id) ||
      !requestingUser.friendRequestsSent.includes(currentUser._id)
    ) {
      return res.status(400).json({ message: 'No pending friend request' });
    }

    currentUser.friendRequestsReceived = currentUser.friendRequestsReceived.filter(
      (id) => !id.equals(requestingUser._id)
    );
    requestingUser.friendRequestsSent = requestingUser.friendRequestsSent.filter(
      (id) => !id.equals(currentUser._id)
    );

    await currentUser.save();
    await requestingUser.save();

    res.json({ message: 'Friend request rejected' });
  } catch (err) {
    console.error('rejectRequest error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('friends', 'name email');
    res.json({ friends: user.friends });
  } catch (err) {
    console.error('getFriends error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

