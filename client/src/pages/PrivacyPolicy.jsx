const PrivacyPolicy = () => (
  <div className="app-muted min-h-screen py-12">
    <article className="app-card mx-auto max-w-3xl px-6 py-8 sm:px-10">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Legal</p>
      <h1 className="mt-3 text-4xl font-extrabold">Privacy Policy</h1>
      <div className="mt-7 space-y-5 leading-7 text-muted-market">
        <p>FreelanceHub should publish its final privacy policy before accepting production data. This page is a legal integration point and not a substitute for counsel-reviewed terms.</p>
        <p>Only account data, marketplace records, security logs and provider transaction references needed to operate the platform should be collected. The application does not store card details.</p>
        <p>Production deployment requires a data-retention schedule, deletion workflow, consent record, processor inventory and regional privacy notice.</p>
      </div>
    </article>
  </div>
);

export default PrivacyPolicy;
