const mongoose = require('mongoose');

// Job schema defines the structure of a project/job posted by a client
// Client jo kaam post karega uski details
const jobSchema = new mongoose.Schema({
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Reference to the User model (who posted the job)
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },
    description: {
        type: String,
        required: true,
        maxlength: 5000
    },
    category: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },
    skillsRequired: {
        type: [{ type: String, trim: true, maxlength: 40 }],
        validate: [(skills) => skills.length <= 30, 'A maximum of 30 skills is allowed']
    },
    budgetMin: {
        type: Number,
        required: true,
        min: 0
    },
    budgetMax: {
        type: Number,
        required: true,
        min: 0
    },
    deadline: {
        type: Date // Kab tak kaam complete chahiye
    },
    status: {
        type: String,
        enum: ['open', 'in-progress', 'completed', 'cancelled'],
        default: 'open' // By default naya job 'open' rahega
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

jobSchema.index({ status: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model('Job', jobSchema);
