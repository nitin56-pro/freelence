const Contract = require('../models/Contract');
const handleControllerError = require('../utils/handleControllerError');

const getMyContracts = async (req, res) => {
    try {
        const ownership = req.user.role === 'client'
            ? { client: req.user.id }
            : req.user.role === 'freelancer'
                ? { freelancer: req.user.id }
                : {};
        const contracts = await Contract.find(ownership)
            .populate('job', 'title status')
            .populate('client', 'name company avatar')
            .populate('freelancer', 'name avatar location')
            .sort({ createdAt: -1 });
        res.json(contracts);
    } catch (error) {
        handleControllerError(res, error, 'Contract listing');
    }
};

const getContract = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.id)
            .populate('job', 'title description status')
            .populate('client', 'name company avatar')
            .populate('freelancer', 'name avatar location');
        if (!contract) return res.status(404).json({ message: 'Contract not found' });
        const participant = contract.client._id.toString() === req.user.id ||
            contract.freelancer._id.toString() === req.user.id;
        if (!participant && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to view this contract' });
        }
        res.json(contract);
    } catch (error) {
        handleControllerError(res, error, 'Contract details');
    }
};

const completeContract = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.id);
        if (!contract) return res.status(404).json({ message: 'Contract not found' });
        if (contract.client.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only the client or an administrator can complete this contract' });
        }
        if (contract.status !== 'active') {
            return res.status(400).json({ message: 'Only active contracts can be completed' });
        }
        contract.status = 'completed';
        await contract.save();
        res.json(contract);
    } catch (error) {
        handleControllerError(res, error, 'Contract completion');
    }
};

module.exports = { getMyContracts, getContract, completeContract };
