const crypto = require('crypto');
const Razorpay = require('razorpay');
const Payment = require('../models/Payment');
const Contract = require('../models/Contract');
const User = require('../models/User');
const handleControllerError = require('../utils/handleControllerError');

const getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return null;
    }
    return new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
    });
};

const createPaymentOrder = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.contractId);
        if (!contract) return res.status(404).json({ message: 'Contract not found' });
        if (contract.client.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Only the contract client can create a payment' });
        }
        if (contract.status !== 'active') {
            return res.status(400).json({ message: 'Payments require an active contract' });
        }
        const razorpay = getRazorpay();
        if (!razorpay) {
            return res.status(503).json({ message: 'Razorpay is not configured for this environment' });
        }
        const amountPaise = Math.round(contract.amount * 100);
        if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) {
            return res.status(400).json({ message: 'Contract amount is too small for payment processing' });
        }
        const order = await razorpay.orders.create({
            amount: amountPaise,
            currency: 'INR',
            receipt: `contract_${contract._id}`,
            notes: {
                contractId: String(contract._id),
                clientId: String(contract.client),
                freelancerId: String(contract.freelancer)
            }
        });
        await Payment.create({
            contract: contract._id,
            payer: contract.client,
            payee: contract.freelancer,
            provider: 'razorpay',
            providerOrderId: order.id,
            amountPaise,
            currency: 'INR',
            status: 'created'
        });
        res.status(201).json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID
        });
    } catch (error) {
        handleControllerError(res, error, 'Payment order creation');
    }
};

const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
        if (!orderId || !paymentId || !signature) {
            return res.status(400).json({ message: 'Payment verification fields are required' });
        }
        const secret = process.env.RAZORPAY_KEY_SECRET;
        if (!secret) return res.status(503).json({ message: 'Razorpay is not configured for this environment' });
        const expected = crypto.createHmac('sha256', secret)
            .update(`${orderId}|${paymentId}`)
            .digest('hex');
        const supplied = Buffer.from(signature);
        const calculated = Buffer.from(expected);
        if (supplied.length !== calculated.length || !crypto.timingSafeEqual(supplied, calculated)) {
            return res.status(400).json({ message: 'Payment signature verification failed' });
        }
        const payment = await Payment.findOne({ providerOrderId: orderId });
        if (!payment) return res.status(404).json({ message: 'Payment record not found' });
        if (payment.payer.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized to verify this payment' });
        }
        const razorpay = getRazorpay();
        if (!razorpay) return res.status(503).json({ message: 'Razorpay is not configured for this environment' });
        const providerPayment = await razorpay.payments.fetch(paymentId);
        if (providerPayment.order_id !== orderId ||
            providerPayment.amount !== payment.amountPaise ||
            providerPayment.currency !== payment.currency) {
            return res.status(400).json({ message: 'Payment details do not match the contract order' });
        }
        if (!['authorized', 'captured'].includes(providerPayment.status)) {
            return res.status(400).json({ message: 'Payment is not in a payable state' });
        }
        payment.providerPaymentId = paymentId;
        payment.status = providerPayment.status === 'captured' ? 'captured' : 'authorized';
        await payment.save();
        res.json({ status: 'authorized', paymentId });
    } catch (error) {
        handleControllerError(res, error, 'Payment verification');
    }
};

const listPayments = async (req, res) => {
    try {
        const filter = req.user.role === 'admin'
            ? {}
            : req.user.role === 'client'
                ? { payer: req.user.id }
                : { payee: req.user.id };
        const payments = await Payment.find(filter)
            .populate('contract', 'title status amount')
            .sort({ createdAt: -1 })
            .limit(100);
        res.json(payments);
    } catch (error) {
        handleControllerError(res, error, 'Payment listing');
    }
};

const releasePayment = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.contractId);
        if (!contract) return res.status(404).json({ message: 'Contract not found' });
        if (contract.client.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only the contract client or an administrator can release payment' });
        }
        if (contract.status !== 'completed') {
            return res.status(400).json({ message: 'Payment can only be released after contract completion' });
        }

        const payment = await Payment.findOne({ contract: contract._id }).sort({ createdAt: -1 });
        if (!payment) return res.status(404).json({ message: 'Payment record not found' });
        if (payment.status === 'released') {
            return res.json({ status: 'released', transferId: payment.providerTransferId });
        }
        if (payment.status !== 'captured') {
            return res.status(400).json({ message: 'Payment must reach captured status before release' });
        }

        const payee = await User.findById(payment.payee).select('+razorpayLinkedAccountId +payoutStatus');
        if (!payee?.razorpayLinkedAccountId || payee.payoutStatus !== 'verified') {
            return res.status(409).json({ message: 'Freelancer payout account is not verified for Razorpay Route' });
        }

        const razorpay = getRazorpay();
        if (!razorpay) return res.status(503).json({ message: 'Razorpay is not configured for this environment' });

        const feePercent = Number(process.env.RAZORPAY_PLATFORM_FEE_PERCENT || 10);
        if (!Number.isFinite(feePercent) || feePercent < 0 || feePercent >= 100) {
            return res.status(500).json({ message: 'Razorpay platform fee configuration is invalid' });
        }
        const commissionPaise = Math.floor(payment.amountPaise * feePercent / 100);
        const payoutPaise = payment.amountPaise - commissionPaise;
        if (payoutPaise < 1) {
            return res.status(400).json({ message: 'Contract amount is too small for payout release' });
        }

        const transfer = await razorpay.payments.transfer(payment.providerPaymentId, {
            transfers: [{
                account: payee.razorpayLinkedAccountId,
                amount: payoutPaise,
                currency: 'INR',
                notes: {
                    contractId: String(contract._id),
                    commissionPaise: String(commissionPaise)
                }
            }]
        });
        const transferEntity = Array.isArray(transfer) ? transfer[0] : transfer?.items?.[0] || transfer;
        payment.providerTransferId = transferEntity?.id || payment.providerTransferId;
        payment.status = 'released';
        await payment.save();
        res.json({ status: 'released', transferId: payment.providerTransferId });
    } catch (error) {
        handleControllerError(res, error, 'Payment release');
    }
};

const refundPayment = async (req, res) => {
    try {
        const contract = await Contract.findById(req.params.contractId);
        if (!contract) return res.status(404).json({ message: 'Contract not found' });
        if (contract.client.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only the contract client or an administrator can request a refund' });
        }

        const payment = await Payment.findOne({ contract: contract._id }).sort({ createdAt: -1 });
        if (!payment) return res.status(404).json({ message: 'Payment record not found' });
        if (payment.status !== 'captured') {
            return res.status(400).json({ message: 'This payment cannot be refunded in its current status' });
        }
        if (!payment.providerPaymentId) {
            return res.status(400).json({ message: 'Razorpay payment ID is unavailable' });
        }

        const requestedAmount = req.body.amountPaise;
        const refundAmount = requestedAmount === undefined
            ? payment.amountPaise - payment.refundedAmountPaise
            : Number(requestedAmount);
        if (!Number.isSafeInteger(refundAmount) ||
            refundAmount < 1 ||
            refundAmount > payment.amountPaise - payment.refundedAmountPaise) {
            return res.status(400).json({ message: 'Invalid refundable amount' });
        }

        const razorpay = getRazorpay();
        if (!razorpay) return res.status(503).json({ message: 'Razorpay is not configured for this environment' });
        const refund = await razorpay.payments.refund(payment.providerPaymentId, {
            amount: refundAmount,
            notes: { contractId: String(contract._id) }
        });
        payment.refundedAmountPaise += refundAmount;
        if (!payment.providerRefundIds.includes(refund.id)) {
            payment.providerRefundIds.push(refund.id);
        }
        if (payment.refundedAmountPaise >= payment.amountPaise) {
            payment.status = 'refunded';
        }
        await payment.save();
        res.json({
            status: payment.status,
            refundId: refund.id,
            refundedAmountPaise: payment.refundedAmountPaise
        });
    } catch (error) {
        handleControllerError(res, error, 'Payment refund');
    }
};

const razorpayWebhook = async (req, res) => {
    try {
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
        const signature = req.get('x-razorpay-signature');
        if (!secret || !signature) return res.status(503).json({ message: 'Webhook verification is not configured' });
        const expected = crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
        const supplied = Buffer.from(signature);
        const calculated = Buffer.from(expected);
        if (supplied.length !== calculated.length || !crypto.timingSafeEqual(supplied, calculated)) {
            return res.status(400).json({ message: 'Webhook signature verification failed' });
        }
        const event = JSON.parse(req.rawBody.toString('utf8'));
        const entity = event.payload?.payment?.entity ||
            event.payload?.refund?.entity ||
            event.payload?.transfer?.entity ||
            {};
        const eventId = event.event_id || `${event.event}:${entity.id || crypto.randomUUID()}`;
        if (event.event === 'payment.captured') {
            const providerPaymentId = event.payload?.payment?.entity?.id;
            const providerOrderId = event.payload?.payment?.entity?.order_id;
            const payment = await Payment.findOne({
                $or: [{ providerPaymentId }, { providerOrderId }]
            });
            if (payment && !payment.webhookEventIds.includes(eventId)) {
                payment.status = 'captured';
                payment.providerPaymentId = providerPaymentId || payment.providerPaymentId;
                payment.webhookEventIds.push(eventId);
                await payment.save();
            }
        }
        if (event.event === 'payment.failed') {
            const providerPaymentId = event.payload?.payment?.entity?.id;
            const providerOrderId = event.payload?.payment?.entity?.order_id;
            const payment = await Payment.findOne({
                $or: [{ providerPaymentId }, { providerOrderId }]
            });
            if (payment && !payment.webhookEventIds.includes(eventId)) {
                payment.status = 'failed';
                payment.providerPaymentId = providerPaymentId || payment.providerPaymentId;
                payment.webhookEventIds.push(eventId);
                await payment.save();
            }
        }
        if (event.event === 'refund.processed') {
            const refund = event.payload?.refund?.entity;
            const paymentId = refund?.payment_id;
            const payment = await Payment.findOne({ providerPaymentId: paymentId });
            if (payment && !payment.webhookEventIds.includes(eventId)) {
                const refundAmount = Number(refund?.amount);
                if (refund?.id && !payment.providerRefundIds.includes(refund.id)) {
                    payment.providerRefundIds.push(refund.id);
                    if (Number.isSafeInteger(refundAmount) && refundAmount > 0) {
                        payment.refundedAmountPaise += refundAmount;
                    }
                    if (payment.refundedAmountPaise >= payment.amountPaise) {
                        payment.status = 'refunded';
                    }
                }
                payment.webhookEventIds.push(eventId);
                await payment.save();
            }
        }
        if (event.event === 'transfer.processed') {
            const transfer = event.payload?.transfer?.entity;
            const payment = await Payment.findOne({ providerTransferId: transfer?.id })
                || await Payment.findOne({ providerPaymentId: transfer?.payment_id });
            if (payment && !payment.webhookEventIds.includes(eventId)) {
                payment.status = 'released';
                payment.providerTransferId = transfer?.id || payment.providerTransferId;
                payment.webhookEventIds.push(eventId);
                await payment.save();
            }
        }
        res.status(200).json({ received: true });
    } catch (error) {
        console.error('Razorpay webhook processing failed:', error.message);
        res.status(400).json({ message: 'Unable to process webhook' });
    }
};

module.exports = {
    createPaymentOrder,
    verifyPayment,
    listPayments,
    releasePayment,
    refundPayment,
    razorpayWebhook
};
