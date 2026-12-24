const mongoose = require('mongoose');

// User schema defines the structure of a user in the database
// User ki details save karne ke liye schema
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    emailVerified: {
        type: Boolean,
        default: false
    },
    emailVerificationTokenHash: {
        type: String,
        select: false
    },
    emailVerificationExpires: {
        type: Date,
        select: false
    },
    passwordResetTokenHash: {
        type: String,
        select: false
    },
    passwordResetExpires: {
        type: Date,
        select: false
    },
    razorpayLinkedAccountId: {
        type: String,
        trim: true,
        maxlength: 255,
        select: false
    },
    mfaEnabled: {
        type: Boolean,
        default: false,
        select: false
    },
    mfaSecretEncrypted: {
        type: String,
        maxlength: 128,
        select: false
    },
    payoutStatus: {
        type: String,
        enum: ['not_configured', 'pending', 'verified', 'rejected'],
        default: 'not_configured',
        select: false
    },
    status: {
        type: String,
        enum: ['active', 'suspended', 'deactivated'],
        default: 'active',
        select: false
    },
    role: {
        type: String,
        enum: ['freelancer', 'client', 'admin'], // 3 types ke roles ho sakte hain
        default: 'freelancer'
    },
    avatar: {
        type: String,
        default: '' // Profile picture link
    },
    bio: {
        type: String,
        default: '',
        maxlength: 2000
    },
    skills: {
        type: [{ type: String, trim: true, maxlength: 40 }],
        validate: [(skills) => skills.length <= 30, 'A maximum of 30 skills is allowed']
    },
    hourlyRate: {
        type: Number,
        default: 0,
        min: 0,
        max: 1000000
    },
    company: {
        type: String,
        maxlength: 120
    },
    location: {
        type: String,
        maxlength: 100
    },
    rating: {
        type: Number,
        default: 0 // Average rating based on reviews
    },
    totalReviews: {
        type: Number,
        default: 0 // Number of reviews received
    },
    failedLoginAttempts: {
        type: Number,
        default: 0,
        select: false
    },
    lockUntil: {
        type: Date,
        select: false
    },
    createdAt: {
        type: Date,
        default: Date.now // Registration date
    }
});

userSchema.index({ role: 1, rating: -1, totalReviews: -1 });

// Create and export the model
module.exports = mongoose.model('User', userSchema);
