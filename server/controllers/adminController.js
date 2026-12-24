const User = require('../models/User');
const Job = require('../models/Job');
const Proposal = require('../models/Proposal');
const Review = require('../models/Review');
const AuditLog = require('../models/AuditLog');
const writeAuditLog = require('../utils/writeAuditLog');
const handleControllerError = require('../utils/handleControllerError');

// @desc    Get all users (Admin only)
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized as admin' });
        }

        const users = await User.find({}).select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        handleControllerError(res, error, 'Admin user listing');
    }
};

// @desc    Get all jobs (Admin only)
// @route   GET /api/admin/jobs
// @access  Private/Admin
const getAllJobsAdmin = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized as admin' });
        }

        const jobs = await Job.find({}).populate('client', 'name email company').sort({ createdAt: -1 });
        res.json(jobs);
    } catch (error) {
        handleControllerError(res, error, 'Admin project listing');
    }
};

// @desc    Delete a user (Admin only)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized as admin' });
        }

        if (req.params.id === req.user.id) {
            return res.status(400).json({ message: 'Admin cannot delete their own account' });
        }

        const user = await User.findById(req.params.id);
        
        if (user) {
            await writeAuditLog(req, 'user.deleted', 'user', user._id);
            // Delete user's jobs and proposals
            await Job.deleteMany({ client: user._id });
            await Proposal.deleteMany({ freelancer: user._id });
            await Review.deleteMany({ $or: [{ reviewer: user._id }, { reviewee: user._id }] });
            await user.deleteOne();
            res.json({ message: 'User and all related records deleted successfully' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        handleControllerError(res, error, 'Admin user deletion');
    }
};

// @desc    Delete a job (Admin only)
// @route   DELETE /api/admin/jobs/:id
// @access  Private/Admin
const deleteJobAdmin = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized as admin' });
        }

        const job = await Job.findById(req.params.id);
        if (job) {
            await writeAuditLog(req, 'job.deleted', 'job', job._id);
            await Proposal.deleteMany({ job: job._id });
            await job.deleteOne();
            res.json({ message: 'Job deleted successfully' });
        } else {
            res.status(404).json({ message: 'Job not found' });
        }
    } catch (error) {
        handleControllerError(res, error, 'Admin project deletion');
    }
};

// @desc    Get app statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
const getStats = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized as admin' });
        }

        const totalUsers = await User.countDocuments();
        const totalClients = await User.countDocuments({ role: 'client' });
        const totalFreelancers = await User.countDocuments({ role: 'freelancer' });
        const totalJobs = await Job.countDocuments();
        const activeJobs = await Job.countDocuments({ status: { $in: ['open', 'in-progress'] } });
        const completedJobs = await Job.countDocuments({ status: 'completed' });
        const totalProposals = await Proposal.countDocuments();
        const totalReviews = await Review.countDocuments();

        res.json({
            users: totalUsers,
            totalUsers,
            clients: totalClients,
            freelancers: totalFreelancers,
            jobs: totalJobs,
            totalJobs,
            activeJobs,
            completedJobs,
            proposals: totalProposals,
            totalProposals,
            reviews: totalReviews,
            totalReviews
        });
    } catch (error) {
        handleControllerError(res, error, 'Admin statistics');
    }
};

const getSecurityLogs = async (req, res) => {
    try {
        const logs = await AuditLog.find({})
            .populate('actor', 'name email role')
            .sort({ createdAt: -1 })
            .limit(100);
        res.json(logs);
    } catch (error) {
        handleControllerError(res, error, 'Security log listing');
    }
};

const updatePayoutAccount = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized as admin' });
        }
        const user = await User.findById(req.params.id).select('+razorpayLinkedAccountId +payoutStatus');
        if (!user) return res.status(404).json({ message: 'User not found' });
        if (user.role !== 'freelancer') {
            return res.status(400).json({ message: 'Payout accounts can only be assigned to freelancers' });
        }
        const linkedAccountId = typeof req.body.razorpayLinkedAccountId === 'string'
            ? req.body.razorpayLinkedAccountId.trim()
            : '';
        const payoutStatus = req.body.payoutStatus;
        if (linkedAccountId && !/^acc_[A-Za-z0-9]+$/.test(linkedAccountId)) {
            return res.status(400).json({ message: 'Invalid Razorpay linked account ID' });
        }
        if (!['not_configured', 'pending', 'verified', 'rejected'].includes(payoutStatus)) {
            return res.status(400).json({ message: 'Invalid payout status' });
        }
        if (payoutStatus === 'verified' && !linkedAccountId) {
            return res.status(400).json({ message: 'A linked account ID is required for verified payouts' });
        }
        user.razorpayLinkedAccountId = linkedAccountId || undefined;
        user.payoutStatus = payoutStatus;
        await user.save();
        await writeAuditLog(req, 'payout.account_updated', 'user', user._id);
        res.json({ payoutStatus: user.payoutStatus });
    } catch (error) {
        handleControllerError(res, error, 'Payout account update');
    }
};

module.exports = {
    getAllUsers,
    getAllJobsAdmin,
    deleteUser,
    deleteJobAdmin,
    getStats,
    getSecurityLogs,
    updatePayoutAccount
};
