const path = require('path');
// Load environment variables from .env file (always resolves to server/.env)
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const connectDB = require('./config/db');
const validateEnvironment = require('./config/validateEnvironment');
const errorHandler = require('./middleware/errorHandler');
const csrfProtection = require('./middleware/csrfProtection');
const { apiLimiter } = require('./middleware/rateLimiters');

const environment = validateEnvironment(process.env);
if (!environment.valid) {
    console.error('Invalid server configuration:');
    environment.errors.forEach((error) => console.error(`- ${error}`));
    process.exit(1);
}

// Initialize express app
const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cookieParser());
const { razorpayWebhook } = require('./controllers/paymentController');
app.post('/api/payments/webhook',
    express.raw({ type: 'application/json', limit: '100kb' }),
    (req, res, next) => {
        req.rawBody = req.body;
        next();
    },
    razorpayWebhook
);
app.use(express.json({ limit: '100kb' }));
app.use(mongoSanitize());

const allowedOrigins = (process.env.CLIENT_ORIGIN || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'))
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        const error = new Error('Origin is not allowed by CORS');
        error.statusCode = 403;
        return callback(error);
    },
    credentials: true
}));
app.use(csrfProtection);
app.use('/api', apiLimiter);

// Basic Route to check if API is running
app.get('/', (req, res) => {
    res.send('API is running...');
});

app.get('/api/health', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
        status: dbReady ? 'ok' : 'degraded',
        database: dbReady ? 'connected' : 'disconnected'
    });
});

// Import all routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const jobRoutes = require('./routes/jobRoutes');
const proposalRoutes = require('./routes/proposalRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminRoutes = require('./routes/adminRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const contractRoutes = require('./routes/contractRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const mfaRoutes = require('./routes/mfaRoutes');
const moderationRoutes = require('./routes/moderationRoutes');
const User = require('./models/User');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const AuthSession = require('./models/AuthSession');

// Mount routes
// Base URLs for all resources
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/mfa', mfaRoutes);
app.use('/api/moderation', moderationRoutes);

// Error Handling Middleware (sabse last me)
app.use(errorHandler);

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true
    },
    transports: ['websocket', 'polling']
});

io.use(async (socket, next) => {
    try {
        const cookieHeader = socket.handshake.headers.cookie || '';
        const cookieToken = cookieHeader
            .split(';')
            .map((item) => item.trim())
            .find((item) => item.startsWith('accessToken='))
            ?.slice('accessToken='.length);
        const bearerToken = socket.handshake.auth?.token;
        const token = cookieToken ? decodeURIComponent(cookieToken) : bearerToken;
        if (!token) return next(new Error('Authentication required'));
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('+status');
        if (!user || user.status !== 'active') return next(new Error('Authentication required'));
        if (decoded.sid) {
            const session = await AuthSession.findOne({
                user: user._id,
                sessionIdHash: AuthSession.hashValue(decoded.sid),
                revokedAt: { $exists: false },
                expiresAt: { $gt: new Date() }
            });
            if (!session) return next(new Error('Authentication session revoked'));
        }
        socket.user = user;
        return next();
    } catch {
        return next(new Error('Authentication required'));
    }
});

io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);

    socket.on('conversation:join', async (conversationId, acknowledge = () => {}) => {
        try {
            if (typeof conversationId !== 'string') return acknowledge({ error: 'Invalid conversation' });
            const conversation = await Conversation.findById(conversationId);
            if (!conversation ||
                !conversation.participants.some((participant) => participant.toString() === socket.user.id)) {
                return acknowledge({ error: 'Not authorized' });
            }
            socket.join(`conversation:${conversationId}`);
            acknowledge({ joined: true });
        } catch {
            acknowledge({ error: 'Unable to join conversation' });
        }
    });

    socket.on('message:send', async ({ conversationId, body }, acknowledge = () => {}) => {
        try {
            if (typeof conversationId !== 'string' || typeof body !== 'string') {
                return acknowledge({ error: 'Invalid message' });
            }
            const trimmed = body.trim();
            if (!trimmed || trimmed.length > 5000) {
                return acknowledge({ error: 'Message must be between 1 and 5000 characters' });
            }
            const conversation = await Conversation.findById(conversationId);
            if (!conversation ||
                !conversation.participants.some((participant) => participant.toString() === socket.user.id)) {
                return acknowledge({ error: 'Not authorized' });
            }
            const message = await Message.create({
                conversation: conversation._id,
                sender: socket.user.id,
                body: trimmed,
                readBy: [socket.user.id]
            });
            conversation.lastMessageAt = new Date();
            await conversation.save();
            await message.populate('sender', 'name avatar role');
            io.to(`conversation:${conversationId}`).emit('message:new', message);
            acknowledge({ created: true, message });
        } catch {
            acknowledge({ error: 'Unable to send message' });
        }
    });
});

const startServer = async () => {
    await connectDB();

    const PORT = Number(process.env.PORT) || 5000;
    httpServer.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer().catch((error) => {
    console.error(error.message);
    process.exit(1);
});
