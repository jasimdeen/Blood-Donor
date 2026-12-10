export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold text-zinc-950 tracking-tight">Terms of Use</h1>
      <p className="text-xs text-zinc-500">Last updated: January 2026</p>

      <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-zinc-600 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">
            1. Voluntary &amp; Unpaid Donation
          </h2>
          <p>
            UyirBlood operates strictly as a voluntary blood donor coordination platform. Buying,
            selling, or soliciting payment for blood is illegal in India and strictly prohibited on
            this platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">
            2. Medical Screening Responsibility
          </h2>
          <p>
            While UyirBlood tracks the 90-day donation cooldown and basic age eligibility (18–65),
            final medical fitness, blood grouping, cross-matching, and infectious disease screening
            must always be performed by a licensed hospital or licensed blood bank prior to
            transfusion.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-zinc-950">
            3. Accurate Emergency Information
          </h2>
          <p>
            Receivers submitting blood requests agree to provide accurate hospital and bystander
            details. False or prank requests will be rejected and blocked to preserve coordinator
            capacity for genuine medical emergencies.
          </p>
        </section>
      </div>
    </div>
  );
}
