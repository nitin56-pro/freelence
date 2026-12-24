const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const handleControllerError = require('../utils/handleControllerError');

const isParticipant = (conversation, userId) =>
    conversation.participants.some((participant) => participant.toString() === userId);

const listConversations = async (req, res) => {
    try {
        const conversations = await Conversation.find({ participants: req.user.id })
            .populate('participants', 'name avatar role')
            .populate('project', 'title status')
            .sort({ lastMessageAt: -1 })
            .limit(50);
        res.json(conversations);
    } catch (error) {
        handleControllerError(res, error, 'Conversation listing');
    }
};

const getOrCreateConversation = async (req, res) => {
    try {
        const { participantId, projectId } = req.body;
        if (!participantId || typeof participantId !== 'string') {
            return res.status(400).json({ message: 'A valid participant is required' });
        }
        if (participantId === req.user.id) {
            return res.status(400).json({ message: 'You cannot start a conversation with yourself' });
        }
        const participantIds = [req.user.id, participantId].sort();
        const filter = { participants: { $all: participantIds, $size: 2 } };
        if (projectId) filter.project = projectId;
        let conversation = await Conversation.findOne(filter);
        if (!conversation) {
            conversation = await Conversation.create({
                participants: participantIds,
                project: projectId || undefined
            });
        }
        await conversation.populate('participants', 'name avatar role');
        res.status(200).json(conversation);
    } catch (error) {
        handleControllerError(res, error, 'Conversation creation');
    }
};

const listMessages = async (req, res) => {
    try {
        const conversation = await Conversation.findById(req.params.id);
        if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
        if (!isParticipant(conversation, req.user.id) && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to view this conversation' });
        }
        const messages = await Message.find({ conversation: conversation._id })
            .populate('sender', 'name avatar role')
            .sort({ createdAt: 1 })
            .limit(200);
        res.json(messages);
    } catch (error) {
        handleControllerError(res, error, 'Message listing');
    }
};

const sendMessage = async (req, res) => {
    try {
        const conversation = await Conversation.findById(req.params.id);
        if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
        if (!isParticipant(conversation, req.user.id)) {
            return res.status(403).json({ message: 'Not authorized to send messages here' });
        }
        const body = typeof req.body.body === 'string' ? req.body.body.trim() : '';
        if (!body || body.length > 5000) {
            return res.status(400).json({ message: 'Message must be between 1 and 5000 characters' });
        }
        const attachments = Array.isArray(req.body.attachments)
            ? req.body.attachments.filter((item) => typeof item === 'string').slice(0, 5)
            : [];
        const message = await Message.create({
            conversation: conversation._id,
            sender: req.user.id,
            body,
            attachments,
            readBy: [req.user.id]
        });
        conversation.lastMessageAt = new Date();
        await conversation.save();
        await message.populate('sender', 'name avatar role');
        res.status(201).json(message);
    } catch (error) {
        handleControllerError(res, error, 'Message sending');
    }
};

module.exports = { listConversations, getOrCreateConversation, listMessages, sendMessage };
