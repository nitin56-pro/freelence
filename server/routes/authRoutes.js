const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    requestPasswordReset,
    resetPassword,
    verifyEmail,
    resendEmailVerification,
    listSessions,
    revokeSession
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');
const { validateBody } = require('../middleware/validate');
const { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } = require('../validation/authSchemas');

// Routes definitions
// Jaise hi koi in URLs par aayega, uske hisaab se function call hoga
router.post('/register', authLimiter, validateBody(registerSchema), registerUser);
router.post('/login', authLimiter, validateBody(loginSchema), loginUser);
router.get('/me', protect, getCurrentUser);
router.post('/logout', protect, logoutUser);
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), requestPasswordReset);
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), resetPassword);
router.get('/verify-email/:token', verifyEmail);
router.post('/verify-email/resend', protect, resendEmailVerification);
router.get('/sessions', protect, listSessions);
router.delete('/sessions/:id', protect, revokeSession);

module.exports = router;
