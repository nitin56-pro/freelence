const Report = require('../models/Report');
const Dispute = require('../models/Dispute');
const Contract = require('../models/Contract');
const writeAuditLog = require('../utils/writeAuditLog');
const handleControllerError = require('../utils/handleControllerError');

const createReport = async (req, res) => {
    try {
        const { reportedUser, reportedJob, reportedService, reason, description } = req.body;
        if (!reason || !description || !['spam', 'harassment', 'fraud', 'copyright', 'unsafe-content', 'other'].includes(reason)) {
            return res.status(400).json({ message: 'A valid report reason and description are required' });
        }
        if (typeof description !== 'string' || !description.trim() || description.length > 2000) {
            return res.status(400).json({ message: 'Report description must be between 1 and 2000 characters' });
        }
        if (!reportedUser && !reportedJob && !reportedService) {
            return res.status(400).json({ message: 'A reported account, project or service is required' });
        }
        const report = await Report.create({
            reporter: req.user.id,
            reportedUser: reportedUser || undefined,
            reportedJob: reportedJob || undefined,
            reportedService: reportedService || undefined,
            reason,
            description: description.trim()
        });
        await writeAuditLog(req, 'report.created', 'report', report._id);
        res.status(201).json({ _id: report._id, status: report.status });
    } catch (error) {
        handleControllerError(res, error, 'Report creation');
    }
};

const openDispute = async (req, res) => {
    try {
        const { contractId, reason } = req.body;
        if (!contractId || typeof reason !== 'string' || !reason.trim() || reason.length > 2000) {
            return res.status(400).json({ message: 'A contract and valid dispute reason are required' });
        }
        const contract = await Contract.findById(contractId);
        if (!contract) return res.status(404).json({ message: 'Contract not found' });
        if (contract.client.toString() !== req.user.id &&
            contract.freelancer.toString() !== req.user.id &&
            req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only contract participants can open disputes' });
        }
        const existing = await Dispute.findOne({ contract: contract._id, status: { $in: ['open', 'under-review'] } });
        if (existing) return res.status(409).json({ message: 'An active dispute already exists for this contract' });
        const dispute = await Dispute.create({
            contract: contract._id,
            openedBy: req.user.id,
            reason: reason.trim()
        });
        contract.status = 'disputed';
        await contract.save();
        await writeAuditLog(req, 'dispute.opened', 'dispute', dispute._id);
        res.status(201).json(dispute);
    } catch (error) {
        handleControllerError(res, error, 'Dispute creation');
    }
};

const listModeration = async (req, res) => {
    try {
        const [reports, disputes] = await Promise.all([
            Report.find({}).populate('reporter reportedUser reportedJob reportedService').sort({ createdAt: -1 }).limit(100),
            Dispute.find({}).populate('contract openedBy reviewedBy').sort({ createdAt: -1 }).limit(100)
        ]);
        res.json({ reports, disputes });
    } catch (error) {
        handleControllerError(res, error, 'Moderation listing');
    }
};

const resolveModeration = async (req, res) => {
    try {
        const { type, id, status, resolution } = req.body;
        if (!['report', 'dispute'].includes(type) ||
            !id ||
            typeof resolution !== 'string' ||
            !resolution.trim()) {
            return res.status(400).json({ message: 'Invalid moderation resolution' });
        }
        const Model = type === 'report' ? Report : Dispute;
        const item = await Model.findById(id);
        if (!item) return res.status(404).json({ message: 'Moderation item not found' });
        if (type === 'report' &&
            !['open', 'investigating', 'resolved', 'dismissed'].includes(status)) {
            return res.status(400).json({ message: 'Invalid report status' });
        }
        if (type === 'dispute' &&
            !['open', 'under-review', 'resolved', 'closed'].includes(status)) {
            return res.status(400).json({ message: 'Invalid dispute status' });
        }
        item.status = status;
        item.resolution = resolution.trim();
        item.reviewedBy = req.user.id;
        await item.save();
        await writeAuditLog(req, `${type}.resolved`, type, item._id);
        res.json(item);
    } catch (error) {
        handleControllerError(res, error, 'Moderation resolution');
    }
};

module.exports = { createReport, openDispute, listModeration, resolveModeration };
