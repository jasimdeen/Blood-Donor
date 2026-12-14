import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { COORDINATION_CONTACT } from '../../../shared/constants.ts';
import { api, extractApiError } from '../../services/api.ts';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/contact', {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(extractApiError(err, 'Unable to send your message right now.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight">
          Contact Coordination Desk
        </h1>
        <p className="mt-2 text-sm sm:text-base text-zinc-600">
          Reach out to organize a college or town blood donation camp, update your donor record, or
          partner with our Tamil Nadu volunteer network.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Contact details + Google Map embed */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-zinc-950">Direct Contact Details</h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-red-700 mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-zinc-900">Coordination Helpline</p>
                  <a
                    href={COORDINATION_CONTACT.phoneHref}
                    className="inline-block font-mono text-zinc-600 hover:text-red-700 mt-0.5 transition-colors"
                  >
                    {COORDINATION_CONTACT.phoneDisplay} (8 AM – 10 PM)
                  </a>
                  <p className="text-xs text-zinc-500 mt-0.5">24x7 State Emergency: 104 / 108</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MessageCircle className="w-4 h-4 text-emerald-700 mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-zinc-900">WhatsApp Direct</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Message our coordination desk directly on WhatsApp.
                  </p>
                  <a
                    href={COORDINATION_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat on WhatsApp ({COORDINATION_CONTACT.phoneDisplay})
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-red-700 mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-zinc-900">Email</p>
                  <a
                    href={`mailto:${COORDINATION_CONTACT.email}`}
                    className="inline-block text-zinc-600 hover:text-red-700 mt-0.5 transition-colors"
                  >
                    {COORDINATION_CONTACT.email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-red-700 mt-1 shrink-0" />
                <div>
                  <p className="font-medium text-zinc-900">Regional Coordination Office</p>
                  <p className="text-zinc-600 mt-0.5 leading-relaxed">
                    {COORDINATION_CONTACT.address}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Google Map Embed */}
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
            <iframe
              title="UyirBlood Coordination Desk Map — Thoothukudi, Tamil Nadu"
              src="https://maps.google.com/maps?q=Digisailor,PSS+Jayam+Towers,Teachers+Colony,Kandhasamypuram,Thoothukudi,Tamil+Nadu+628008&t=&z=15&ie=UTF8&iwloc=&output=embed"
              className="w-full h-64 border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Right: Message Form */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-zinc-950 mb-1">Send a Message</h2>
            <p className="text-sm text-zinc-600 mb-6">
              Messages are delivered directly to the UyirBlood admin inbox for follow-up.
            </p>

            {sent ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-green-50 text-green-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-zinc-950">Message Sent</h3>
                <p className="text-sm text-zinc-600 max-w-md mx-auto">
                  Thank you for writing to us. Our coordinator will review your message and reply to
                  your email shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-5 py-2.5 min-h-[44px] text-sm font-semibold text-zinc-800 border border-zinc-300 rounded-lg hover:bg-zinc-50"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">Subject *</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Update donor availability / Organize blood camp"
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-800 mb-1.5">Message *</label>
                  <textarea
                    rows={5}
                    required
                    minLength={10}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message with town/district details if relevant..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-6 py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  {submitting ? 'Sending Message...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
