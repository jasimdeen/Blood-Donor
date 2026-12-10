export function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold text-zinc-950 tracking-tight">
        Privacy Policy
      </h1>
      <p className="text-xs text-zinc-500">Last updated: January 2026</p>

      <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-zinc-600 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">1. Information We Collect</h2>
          <p>
            When you register as a blood donor, we collect your name, age, gender, blood group,
            mobile number, optional email address, town/area, district, and optional last donation
            date. When submitting a blood request, we collect patient/bystander name, mobile number,
            hospital name, required blood group, and urgency details.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">
            2. Donor Mobile Number Protection
          </h2>
          <p>
            Donor mobile numbers are never published in full on public web pages or public API
            responses. Only a masked version (for example, 98XXXXXX21) is displayed publicly. Full
            contact details are accessible strictly to authenticated regional administrators for
            verifying and coordinating legitimate hospital blood requests.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">3. Zero Commercial Sharing</h2>
          <p>
            We never sell, rent, or disclose donor or patient contact details to third-party
            marketers or commercial entities. Data is used exclusively for voluntary blood donation
            coordination.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">
            4. Data Updates &amp; Removal
          </h2>
          <p>
            Donors may request availability changes, last donation date updates, or complete record
            deletion at any time via the Contact page.
          </p>
        </section>
      </div>
    </div>
  );
}
