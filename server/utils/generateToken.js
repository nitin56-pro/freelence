const jwt = require('jsonwebtoken');

// Function to generate JWT Token
// Ye token generate karke return karega (login ke baad kaam aayega)
const generateToken = (id, sessionId) => {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        throw new Error('JWT_SECRET must be set to a random value of at least 32 characters');
    }
    return jwt.sign({ id, sid: sessionId }, process.env.JWT_SECRET, {
        expiresIn: '24h'
    });
};

module.exports = generateToken;
