import { useEffect, useState } from 'react';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContextValue';
import api from '../utils/api';
import Button from '../components/Button';

const Payments = () => {
  const { user } = useContext(AuthContext);
  const [payments, setPayments] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/payments'), api.get('/contracts/my-contracts')])
      .then(([paymentResponse, contractResponse]) => {
        if (!active) return;
        setPayments(paymentResponse.data);
        setContracts(contractResponse.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load payment information');
      });
    return () => {
      active = false;
    };
  }, []);

  const loadContractsAndPayments = async () => {
    const [paymentResponse, contractResponse] = await Promise.all([
      api.get('/payments'),
      api.get('/contracts/my-contracts')
    ]);
    setPayments(paymentResponse.data);
    setContracts(contractResponse.data);
  };

  const startCheckout = async (contract) => {
    setError('');
    setMessage('');
    try {
      const response = await api.post(`/payments/contracts/${contract._id}/order`);
      const order = response.data;
      if (!window.Razorpay) {
        setError('Razorpay Checkout is not available. Refresh and try again.');
        return;
      }
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'FreelanceHub',
        description: contract.job?.title || 'FreelanceHub contract',
        order_id: order.orderId,
        handler: async (payment) => {
          try {
            await api.post('/payments/verify', payment);
            setMessage('Payment verified. Capture confirmation will arrive through Razorpay webhook.');
            await loadContractsAndPayments();
          } catch (requestError) {
            setError(requestError.response?.data?.message || 'Payment verification failed');
          }
        },
        modal: { ondismiss: () => setMessage('Checkout closed before completion') },
        theme: { color: '#155D4A' }
      });
      checkout.open();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to start Razorpay Checkout');
    }
  };

  const releasePayment = async (contract) => {
    setError('');
    setMessage('');
    try {
      const response = await api.post(`/payments/contracts/${contract._id}/release`);
      setMessage(`Payment released. Transfer ${response.data.transferId || 'created'}.`);
      await loadContractsAndPayments();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to release payment');
    }
  };

  const refundPayment = async (contract) => {
    setError('');
    setMessage('');
    try {
      const response = await api.post(`/payments/contracts/${contract._id}/refund`);
      setMessage(`Refund initiated: ₹${(response.data.refundedAmountPaise / 100).toLocaleString('en-IN')}.`);
      await loadContractsAndPayments();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to refund payment');
    }
  };

  return (
    <div className="app-muted min-h-screen py-10">
      <div className="mx-auto max-w-5xl px-4">
        <h1 className="text-3xl font-extrabold">Payments</h1>
        {error && <p className="mt-3 text-sm text-[var(--color-danger)]" role="alert">{error}</p>}
        {message && <p className="mt-3 text-sm text-[var(--color-primary)]" role="status">{message}</p>}
        <div className="mt-6 app-card p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Razorpay India</p>
          <p className="mt-3 text-sm leading-6 text-muted-market">
            Checkout requires configured Razorpay credentials, marketplace eligibility and webhook setup. No customer or card details are stored by this application.
          </p>
        </div>
        <section className="mt-6">
          <h2 className="text-xl font-bold">Active contracts</h2>
          {contracts.length === 0 ? (
            <p className="mt-3 text-sm text-muted-market">No contracts available.</p>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {contracts.map((contract) => (
                <article key={contract._id} className="app-card p-5">
                  <p className="font-bold">{contract.job?.title || 'Contract'}</p>
                  <p className="mt-2 text-sm text-muted-market">₹{Number(contract.amount).toLocaleString('en-IN')} · {contract.status}</p>
                  {user?.role === 'client' && contract.status === 'active' && (
                    <Button size="sm" className="mt-4" onClick={() => startCheckout(contract)}>Pay securely</Button>
                  )}
                  {contract.status === 'completed' && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {user?.role === 'client' && (
                        <>
                          <Button size="sm" onClick={() => releasePayment(contract)}>Release Route payout</Button>
                          <Button size="sm" variant="secondary" onClick={() => refundPayment(contract)}>Refund</Button>
                        </>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
        <section className="mt-8">
          <h2 className="text-xl font-bold">Transaction history</h2>
          {payments.length === 0 ? (
            <p className="mt-3 text-sm text-muted-market">No payment transactions yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {payments.map((payment) => (
                <article key={payment._id} className="app-card flex items-center justify-between p-5">
                  <div>
                    <p className="text-sm font-bold">{payment.providerPaymentId || payment.providerOrderId || 'Razorpay payment'}</p>
                    <p className="mt-1 text-xs text-muted-market">{payment.status}</p>
                  </div>
                  <p className="font-bold">₹{(payment.amountPaise / 100).toLocaleString('en-IN')}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Payments;
