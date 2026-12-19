import React, { useState } from 'react';
import { motion } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  ShieldCheck,
  CheckCircle2,
  Building2,
} from 'lucide-react';

export const ContactPage: React.FC = () => {
  const { estates, submitMarketplaceEnquiry } = usePlatform();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [estateId, setEstateId] = useState(estates[0]?.id || 'estate-velvet-villa');
  const [subject, setSubject] = useState('Property Inspection & Purchase Advisory');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMarketplaceEnquiry({
      estateId,
      fullName,
      email,
      phone,
      budgetBand: subject,
      notes: message,
    });
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Banner */}
      <section className="bg-slate-950 text-white py-16 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 w-full">
        <div className="w-full">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400 mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>ShieldNetCore Technologies · Client & Partner Desk</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-3">
            Contact ShieldNet Hub
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-3xl leading-relaxed">
            Reach our Abuja and Lagos property advisory teams for estate inspections, title verification support, buyer onboarding, or enterprise developer partnerships.
          </p>
        </div>
      </section>

      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-20 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Office & Support Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-5 space-y-5"
        >
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Official Contact Channels</h2>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Abuja Headquarters (FCT)</div>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Plot 14B, Cadastral Zone B08, Jahi District, Abuja FCT, Nigeria
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Lagos Regional Desk</div>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  12 Admiralty Way, Lekki Phase 1, Lagos State, Nigeria
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Sales & Inspection Hotline</div>
                <p className="text-xs text-slate-600 mt-0.5">+234 (0) 803 555 0192 · +234 (0) 809 777 4422</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Official Email & Portal Domain</div>
                <p className="text-xs text-slate-600 mt-0.5">support@shieldnethub.com.ng · www.shieldnethub.com.ng</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Inspection & Desk Hours</div>
                <p className="text-xs text-slate-600 mt-0.5">Monday – Saturday · 8:30 AM – 6:00 PM WAT</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Direct Enquiry Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="lg:col-span-7"
        >
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            {submitted ? (
              <div className="text-center py-10 space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Enquiry Received</h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong>{fullName}</strong>. Your message has been routed to our verified ShieldNet Hub property advisory desk and the assigned developer representative.
                </p>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setMessage('');
                  }}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Send a Direct Enquiry</h2>
                <p className="text-xs text-slate-500 mb-6">
                  No account is required to ask about approved plots, title documentation, or physical site inspections.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Chinedu Okonkwo"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+234 803 000 0000"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Estate of Interest</label>
                      <select
                        value={estateId}
                        onChange={(e) => setEstateId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      >
                        {estates.map((est) => (
                          <option key={est.id} value={est.id}>
                            {est.name} ({est.locationCity})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Enquiry Topic</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    >
                      <option>Property Inspection & Purchase Advisory</option>
                      <option>Land Title, TDP & Document Verification</option>
                      <option>Payment Plan & Allocation Inquiry</option>
                      <option>Developer / Agent Partnership Inquiry</option>
                      <option>Platform Support & Account Help</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Message *</label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us your preferred estate, plot size, or inspection schedule..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submit Enquiry</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </motion.div>
      </section>
    </div>
  );
};
