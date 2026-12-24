const Job = require('../models/Job');
const Proposal = require('../models/Proposal');
const handleControllerError = require('../utils/handleControllerError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Create a new job
// @route   POST /api/jobs
// @access  Private (Only clients can create)
const createJob = async (req, res) => {
    try {
        if (req.user.role !== 'client') {
            return res.status(403).json({ message: 'Only clients can post jobs' });
        }

        const { title, description, category, skillsRequired, budgetMin, budgetMax, deadline } = req.body;

        if (!title || !description || !category || budgetMin === undefined || budgetMax === undefined) {
            return res.status(400).json({ message: 'Please provide all required job details' });
        }
        const minBudget = Number(budgetMin);
        const maxBudget = Number(budgetMax);
        if (typeof title !== 'string' || !title.trim() || title.trim().length > 120 ||
            typeof description !== 'string' || description.trim().length > 5000 ||
            !description.trim() || typeof category !== 'string' || !category.trim() || category.trim().length > 80 ||
            !Number.isFinite(minBudget) || !Number.isFinite(maxBudget) ||
            minBudget < 0 || maxBudget < minBudget || maxBudget > 100000000) {
            return res.status(400).json({ message: 'Please provide valid project details and budget values' });
        }

        // Parse skills from string or array
        let skills = skillsRequired || req.body.skills;
        if (typeof skills === 'string') {
            skills = skills.split(',').map(s => s.trim()).filter(Boolean).slice(0, 30);
        } else if (!Array.isArray(skills)) {
            skills = [];
        } else {
            skills = skills.filter((skill) => typeof skill === 'string').map((skill) => skill.trim()).filter(Boolean).slice(0, 30);
        }

        if (deadline && (Number.isNaN(new Date(deadline).getTime()) || new Date(deadline) <= new Date())) {
            return res.status(400).json({ message: 'Please provide a future project deadline' });
        }

        // Create the new job object
        const job = new Job({
            client: req.user.id,
            title,
            description,
            category,
            skillsRequired: skills,
            budgetMin: minBudget,
            budgetMax: maxBudget,
            deadline: deadline ? new Date(deadline) : undefined
        });

        const createdJob = await job.save();
        res.status(201).json(createdJob);
    } catch (error) {
        handleControllerError(res, error, 'Project creation');
    }
};

// @desc    Get all open jobs
// @route   GET /api/jobs
// @access  Public
const getAllJobs = async (req, res) => {
    try {
        const filter = {};

        // Keyword search in title or description
        if (typeof req.query.keyword === 'string' && req.query.keyword.trim()) {
            const keyword = escapeRegex(req.query.keyword.trim().slice(0, 80));
            filter.$or = [
                { title: { $regex: keyword, $options: 'i' } },
                { description: { $regex: keyword, $options: 'i' } },
                { skillsRequired: { $regex: keyword, $options: 'i' } }
            ];
        }

        // Category filter
        if (req.query.category && req.query.category !== 'All Categories') {
            filter.category = req.query.category;
        }

        // Status filter: defaults to open unless requested
        if (req.query.status) {
            filter.status = req.query.status;
        } else {
            filter.status = 'open';
        }

        const jobs = await Job.find(filter)
            .populate('client', 'name avatar company rating totalReviews')
            .sort({ createdAt: -1 })
            .limit(100);

        // Add proposals count for each job
        const jobIds = jobs.map(j => j._id);
        const proposalCounts = await Proposal.aggregate([
            { $match: { job: { $in: jobIds } } },
            { $group: { _id: '$job', count: { $sum: 1 } } }
        ]);

        const countMap = {};
        proposalCounts.forEach(pc => {
            countMap[pc._id.toString()] = pc.count;
        });

        const jobsWithCount = jobs.map(j => {
            const jobObj = j.toObject();
            jobObj.proposalsCount = countMap[j._id.toString()] || 0;
            return jobObj;
        });

        res.json(jobsWithCount);
    } catch (error) {
        handleControllerError(res, error, 'Project listing');
    }
};

// @desc    Get single job by ID
// @route   GET /api/jobs/:id
// @access  Public
const getJobById = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id)
            .populate('client', 'name avatar company location rating totalReviews');

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        const proposalsCount = await Proposal.countDocuments({ job: job._id });
        const jobObj = job.toObject();
        jobObj.proposalsCount = proposalsCount;

        res.json(jobObj);
    } catch (error) {
        handleControllerError(res, error, 'Project details');
    }
};

// @desc    Update a job
// @route   PUT /api/jobs/:id
// @access  Private
const updateJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        if (job.client.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'User not authorized to update this job' });
        }

        if (req.user.role !== 'client' && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only clients or admins can update jobs' });
        }

        const allowedFields = ['title', 'description', 'category', 'skillsRequired', 'budgetMin', 'budgetMax', 'deadline'];
        const updates = {};
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });
        if (req.body.skills !== undefined && updates.skillsRequired === undefined) {
            updates.skillsRequired = typeof req.body.skills === 'string'
                ? req.body.skills.split(',').map((skill) => skill.trim()).filter(Boolean)
                : req.body.skills;
        }

        if (updates.title !== undefined &&
            (typeof updates.title !== 'string' || !updates.title.trim() || updates.title.trim().length > 120)) {
            return res.status(400).json({ message: 'Project title must be between 1 and 120 characters' });
        }
        if (updates.description !== undefined &&
            (typeof updates.description !== 'string' || !updates.description.trim() || updates.description.length > 5000)) {
            return res.status(400).json({ message: 'Project description must be between 1 and 5000 characters' });
        }
        if (updates.category !== undefined &&
            (typeof updates.category !== 'string' || !updates.category.trim() || updates.category.trim().length > 80)) {
            return res.status(400).json({ message: 'Project category must be between 1 and 80 characters' });
        }
        if (updates.skillsRequired !== undefined) {
            if (!Array.isArray(updates.skillsRequired)) {
                return res.status(400).json({ message: 'Skills must be provided as an array' });
            }
            updates.skillsRequired = updates.skillsRequired
                .filter((skill) => typeof skill === 'string')
                .map((skill) => skill.trim())
                .filter(Boolean)
                .slice(0, 30);
        }

        const nextMin = updates.budgetMin !== undefined ? Number(updates.budgetMin) : job.budgetMin;
        const nextMax = updates.budgetMax !== undefined ? Number(updates.budgetMax) : job.budgetMax;
        if (!Number.isFinite(nextMin) || !Number.isFinite(nextMax) ||
            nextMin < 0 || nextMax < nextMin || nextMax > 100000000) {
            return res.status(400).json({ message: 'Budget range is invalid' });
        }
        if (updates.budgetMin !== undefined) updates.budgetMin = nextMin;
        if (updates.budgetMax !== undefined) updates.budgetMax = nextMax;
        if (updates.deadline !== undefined) {
            const deadline = new Date(updates.deadline);
            if (Number.isNaN(deadline.getTime()) || deadline <= new Date()) {
                return res.status(400).json({ message: 'Deadline must be a valid future date' });
            }
            updates.deadline = deadline;
        }

        const updatedJob = await Job.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });

        res.json(updatedJob);
    } catch (error) {
        handleControllerError(res, error, 'Project update');
    }
};

// @desc    Delete a job
// @route   DELETE /api/jobs/:id
// @access  Private
const deleteJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        if (job.client.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'User not authorized to delete this job' });
        }

        // Clean up proposals associated with this job
        await Proposal.deleteMany({ job: job._id });
        await job.deleteOne();

        res.json({ message: 'Job and related proposals removed successfully' });
    } catch (error) {
        handleControllerError(res, error, 'Project deletion');
    }
};

// @desc    Get logged in client's jobs
// @route   GET /api/jobs/my-jobs
// @access  Private (Only for clients)
const getMyJobs = async (req, res) => {
    try {
        if (req.user.role !== 'client' && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only clients can access posted jobs' });
        }

        const jobs = await Job.find({ client: req.user.id })
            .populate('client', 'name email avatar company rating totalReviews')
            .sort({ createdAt: -1 });

        // Add proposals count for each job
        const jobIds = jobs.map(j => j._id);
        const proposalCounts = await Proposal.aggregate([
            { $match: { job: { $in: jobIds } } },
            { $group: { _id: '$job', count: { $sum: 1 } } }
        ]);

        const countMap = {};
        proposalCounts.forEach(pc => {
            countMap[pc._id.toString()] = pc.count;
        });

        const jobsWithCount = jobs.map(j => {
            const jobObj = j.toObject();
            jobObj.proposalsCount = countMap[j._id.toString()] || 0;
            return jobObj;
        });

        res.json(jobsWithCount);
    } catch (error) {
        handleControllerError(res, error, 'Client project listing');
    }
};

// @desc    Mark a job as completed
// @route   PUT /api/jobs/:id/complete
// @access  Private (Client or Admin)
const completeJob = async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);

        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        if (job.client.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to complete this job' });
        }

        job.status = 'completed';
        await job.save();

        res.json({ message: 'Job marked as completed successfully', job });
    } catch (error) {
        handleControllerError(res, error, 'Project completion');
    }
};

module.exports = {
    createJob,
    getAllJobs,
    getJobById,
    updateJob,
    deleteJob,
    getMyJobs,
    completeJob
};
