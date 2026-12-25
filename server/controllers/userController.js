const User = require('../models/User');
const handleControllerError = require('../utils/handleControllerError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getFreelancers = async (req, res) => {
    try {
        const pageValue = Number.parseInt(req.query.page, 10);
        const page = Number.isInteger(pageValue) && pageValue > 0 ? Math.min(pageValue, 1000) : 1;
        const limit = 12;
        const filter = { role: 'freelancer' };
        if (typeof req.query.keyword === 'string' && req.query.keyword.trim()) {
            const keyword = escapeRegex(req.query.keyword.trim().slice(0, 80));
            filter.$or = [
                { name: { $regex: keyword, $options: 'i' } },
                { bio: { $regex: keyword, $options: 'i' } },
                { skills: { $regex: keyword, $options: 'i' } }
            ];
        }

        const [freelancers, total] = await Promise.all([
            User.find(filter)
                .select('name avatar bio skills hourlyRate location rating totalReviews')
                .sort({ rating: -1, totalReviews: -1, createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            User.countDocuments(filter)
        ]);
        res.json({ freelancers, total, page, pages: Math.ceil(total / limit) });
    } catch (error) {
        handleControllerError(res, error, 'Freelancer directory');
    }
};

// @desc    Get user profile data
// @route   GET /api/users/profile
// @access  Private (Needs token)
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id || req.user.id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(user);
    } catch (error) {
        handleControllerError(res, error, 'Profile retrieval');
    }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id || req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (req.body.name !== undefined) {
            if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 80) {
                return res.status(400).json({ message: 'Name must be between 1 and 80 characters' });
            }
            user.name = req.body.name.trim();
        }
        if (req.body.bio !== undefined) {
            if (typeof req.body.bio !== 'string' || req.body.bio.length > 2000) {
                return res.status(400).json({ message: 'Bio must be 2000 characters or fewer' });
            }
            user.bio = req.body.bio.trim();
        }
        if (req.body.avatar !== undefined) {
            if (req.body.avatar === '') {
                user.avatar = '';
            } else {
                try {
                    const avatarUrl = new URL(req.body.avatar);
                    if (avatarUrl.protocol !== 'https:') throw new Error('Invalid avatar URL');
                    user.avatar = avatarUrl.toString();
                } catch {
                    return res.status(400).json({ message: 'Avatar must be a valid HTTPS URL' });
                }
            }
        }
        if (req.body.location !== undefined) {
            if (typeof req.body.location !== 'string' || req.body.location.length > 100) {
                return res.status(400).json({ message: 'Location must be 100 characters or fewer' });
            }
            user.location = req.body.location.trim();
        }

        // For freelancers
        if (req.body.skills !== undefined) {
            if (typeof req.body.skills === 'string') {
                user.skills = req.body.skills.split(',').map(s => s.trim()).filter(Boolean).slice(0, 30);
            } else if (Array.isArray(req.body.skills)) {
                user.skills = req.body.skills.filter((skill) => typeof skill === 'string').map((skill) => skill.trim()).filter(Boolean).slice(0, 30);
            }
        }
        if (req.body.hourlyRate !== undefined) {
            const hourlyRate = Number(req.body.hourlyRate);
            if (!Number.isFinite(hourlyRate) || hourlyRate < 0 || hourlyRate > 1000000) {
                return res.status(400).json({ message: 'Please provide a valid hourly rate' });
            }
            user.hourlyRate = hourlyRate;
        }

        if (req.body.company !== undefined) {
            if (typeof req.body.company !== 'string' || req.body.company.length > 120) {
                return res.status(400).json({ message: 'Company name must be 120 characters or fewer' });
            }
            user.company = req.body.company.trim();
        }

        const updatedUser = await user.save();

        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
            avatar: updatedUser.avatar || '',
            bio: updatedUser.bio || '',
            skills: updatedUser.skills || [],
            hourlyRate: updatedUser.hourlyRate || 0,
            company: updatedUser.company || '',
            location: updatedUser.location || '',
            rating: updatedUser.rating || 0,
            totalReviews: updatedUser.totalReviews || 0
        });
    } catch (error) {
        handleControllerError(res, error, 'Profile update');
    }
};

// @desc    Get any user by ID (Public profile)
// @route   GET /api/users/:id
// @access  Public
const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('name role avatar bio skills hourlyRate company location rating totalReviews createdAt');

        if (user && user.role === 'freelancer') {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        handleControllerError(res, error, 'Public profile retrieval');
    }
};

module.exports = {
    getFreelancers,
    getProfile,
    updateProfile,
    getUserById
};
