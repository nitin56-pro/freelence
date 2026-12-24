const Service = require('../models/Service');
const handleControllerError = require('../utils/handleControllerError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listServices = async (req, res) => {
    try {
        const pageValue = Number.parseInt(req.query.page, 10);
        const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
        const limit = 12;
        const filter = { status: 'active' };
        if (typeof req.query.category === 'string' && req.query.category.trim()) {
            filter.category = req.query.category.trim().slice(0, 80);
        }
        if (typeof req.query.keyword === 'string' && req.query.keyword.trim()) {
            const keyword = escapeRegex(req.query.keyword.trim().slice(0, 80));
            filter.$or = [
                { title: { $regex: keyword, $options: 'i' } },
                { description: { $regex: keyword, $options: 'i' } },
                { skills: { $regex: keyword, $options: 'i' } }
            ];
        }
        const [services, total] = await Promise.all([
            Service.find(filter)
                .populate('freelancer', 'name avatar location rating totalReviews')
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Service.countDocuments(filter)
        ]);
        res.json({ services, total, page, pages: Math.ceil(total / limit) });
    } catch (error) {
        handleControllerError(res, error, 'Service listing');
    }
};

const getService = async (req, res) => {
    try {
        const service = await Service.findOne({ _id: req.params.id, status: 'active' })
            .populate('freelancer', 'name avatar bio location rating totalReviews skills');
        if (!service) return res.status(404).json({ message: 'Service not found' });
        res.json(service);
    } catch (error) {
        handleControllerError(res, error, 'Service details');
    }
};

const createService = async (req, res) => {
    try {
        if (req.user.role !== 'freelancer') {
            return res.status(403).json({ message: 'Only freelancers can create services' });
        }
        const { title, description, category, startingPrice, deliveryDays, skills, portfolioImages, status } = req.body;
        if (typeof title !== 'string' || !title.trim() || title.length > 120 ||
            typeof description !== 'string' || !description.trim() || description.length > 5000 ||
            typeof category !== 'string' || !category.trim() || category.length > 80 ||
            !Number.isFinite(Number(startingPrice)) || Number(startingPrice) < 0 ||
            !Number.isInteger(Number(deliveryDays)) || Number(deliveryDays) < 1 || Number(deliveryDays) > 365) {
            return res.status(400).json({ message: 'Please provide valid service details' });
        }
        const parsedSkills = Array.isArray(skills)
            ? skills.filter((skill) => typeof skill === 'string').map((skill) => skill.trim()).filter(Boolean).slice(0, 30)
            : [];
        const parsedImages = Array.isArray(portfolioImages)
            ? portfolioImages.filter((image) => typeof image === 'string').slice(0, 10)
            : [];
        const service = await Service.create({
            freelancer: req.user.id,
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            startingPrice: Number(startingPrice),
            deliveryDays: Number(deliveryDays),
            skills: parsedSkills,
            portfolioImages: parsedImages,
            status: status === 'active' ? 'active' : 'draft'
        });
        res.status(201).json(service);
    } catch (error) {
        handleControllerError(res, error, 'Service creation');
    }
};

const updateService = async (req, res) => {
    try {
        const service = await Service.findById(req.params.id);
        if (!service) return res.status(404).json({ message: 'Service not found' });
        if (service.freelancer.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to update this service' });
        }
        const allowed = ['title', 'description', 'category', 'startingPrice', 'deliveryDays', 'skills', 'portfolioImages', 'status'];
        for (const field of allowed) {
            if (req.body[field] !== undefined) service[field] = req.body[field];
        }
        await service.save();
        res.json(service);
    } catch (error) {
        handleControllerError(res, error, 'Service update');
    }
};

const deleteService = async (req, res) => {
    try {
        const service = await Service.findById(req.params.id);
        if (!service) return res.status(404).json({ message: 'Service not found' });
        if (service.freelancer.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to delete this service' });
        }
        await service.deleteOne();
        res.json({ message: 'Service removed successfully' });
    } catch (error) {
        handleControllerError(res, error, 'Service deletion');
    }
};

module.exports = { listServices, getService, createService, updateService, deleteService };
