const Review = require('../models/Review');
const Job = require('../models/Job');
const Proposal = require('../models/Proposal');
const User = require('../models/User');
const handleControllerError = require('../utils/handleControllerError');

const getRecentReviews = async (req, res) => {
    try {
        const reviews = await Review.find({})
            .populate('reviewer', 'name avatar role')
            .populate('reviewee', 'name avatar role')
            .populate('job', 'title')
            .sort({ createdAt: -1 })
            .limit(3);
        res.json(reviews);
    } catch (error) {
        handleControllerError(res, error, 'Recent review listing');
    }
};

// @desc    Create a new review
// @route   POST /api/reviews
// @access  Private
const createReview = async (req, res) => {
    try {
        const { job: jobId, reviewee, rating, comment } = req.body;

        if (!jobId || !reviewee || rating === undefined || typeof comment !== 'string' || !comment.trim()) {
            return res.status(400).json({ message: 'All review fields are required' });
        }
        const numericRating = Number(rating);
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5 || comment.trim().length > 2000) {
            return res.status(400).json({ message: 'Rating must be 1-5 and review text must be 2000 characters or fewer' });
        }

        const job = await Job.findById(jobId);
        if (!job) return res.status(404).json({ message: 'Job not found' });
        if (job.status !== 'completed') {
            return res.status(400).json({ message: 'A review can only be submitted after the project is completed' });
        }

        const acceptedProposal = await Proposal.findOne({ job: jobId, status: 'accepted' });
        if (!acceptedProposal) {
            return res.status(400).json({ message: 'This project has no accepted proposal to review' });
        }
        const isClient = job.client.toString() === req.user.id;
        const isAcceptedFreelancer = acceptedProposal.freelancer.toString() === req.user.id;
        const expectedReviewee = isClient
            ? acceptedProposal.freelancer.toString()
            : isAcceptedFreelancer ? job.client.toString() : null;
        if (!expectedReviewee || expectedReviewee !== reviewee.toString()) {
            return res.status(403).json({ message: 'Only project participants can review each other' });
        }

        // Check if review already exists for this job by this user
        const existingReview = await Review.findOne({
            job: jobId,
            reviewer: req.user.id
        });

        if (existingReview) {
            return res.status(400).json({ message: 'You have already reviewed this project' });
        }

        // Create review
        const review = new Review({
            job: jobId,
            reviewer: req.user.id,
            reviewee,
            rating: numericRating,
            comment: comment.trim()
        });

        await review.save();

        // Update User's average rating
        const reviews = await Review.find({ reviewee });
        const totalReviews = reviews.length;
        
        const sumRating = reviews.reduce((acc, curr) => acc + curr.rating, 0);
        const avgRating = totalReviews > 0 ? Math.round((sumRating / totalReviews) * 10) / 10 : 0;

        await User.findByIdAndUpdate(reviewee, {
            rating: avgRating,
            totalReviews: totalReviews
        });

        const populatedReview = await Review.findById(review._id)
            .populate('reviewer', 'name avatar role')
            .populate('job', 'title');

        res.status(201).json(populatedReview);
    } catch (error) {
        handleControllerError(res, error, 'Review submission');
    }
};

// @desc    Get all reviews for a specific user
// @route   GET /api/reviews/user/:userId
// @access  Public
const getReviewsForUser = async (req, res) => {
    try {
        const reviews = await Review.find({ reviewee: req.params.userId })
            .populate('reviewer', 'name avatar role')
            .populate('job', 'title')
            .sort({ createdAt: -1 });

        res.json(reviews);
    } catch (error) {
        handleControllerError(res, error, 'User review listing');
    }
};

// @desc    Get all reviews for a specific job
// @route   GET /api/reviews/job/:jobId
// @access  Public
const getReviewsForJob = async (req, res) => {
    try {
        const reviews = await Review.find({ job: req.params.jobId })
            .populate('reviewer', 'name avatar role')
            .populate('reviewee', 'name avatar role');

        res.json(reviews);
    } catch (error) {
        handleControllerError(res, error, 'Project review listing');
    }
};

module.exports = {
    createReview,
    getRecentReviews,
    getReviewsForUser,
    getReviewsForJob
};
