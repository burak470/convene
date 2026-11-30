import { useState } from "react";

export interface SupportModalProps {
  onClose: () => void;
}

export const SupportModal = ({ onClose }: SupportModalProps) => {
  const [activeTab, setActiveTab] = useState<"contact" | "faq">("contact");
  const [topic, setTopic] = useState("sponsorship");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !message) return;
    setSent(true);
    setTimeout(() => {
      setSent(false);
      onClose();
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="relative w-full max-w-[620px] max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#1e1e1f] p-6 sm:p-7 text-[#86868b] shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#fcd386]" />
            <h2 className="text-lg font-medium text-[#f2e7d5]">Convene Support & Help Desk</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#86868b] hover:text-[#f2e7d5] cursor-pointer p-1"
          >
            ✕ Close
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 border-b border-white/5 pb-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("contact")}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${activeTab === "contact"
                ? "bg-white/10 text-[#f2e7d5] font-semibold"
                : "text-[#86868b] hover:text-[#f2e7d5]"
              }`}
          >
            Contact Help Desk
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("faq")}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${activeTab === "faq"
                ? "bg-white/10 text-[#f2e7d5] font-semibold"
                : "text-[#86868b] hover:text-[#f2e7d5]"
              }`}
          >
            Frequently Asked Questions
          </button>
        </div>

        {activeTab === "contact" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#fcd386]">
                  Corporate Sponsor Desk
                </div>
                <div className="text-xs text-[#f2e7d5] font-medium">sponsors@Convene.org</div>
                <div className="text-[11px] text-[#86868b]">+1 (800) 555-SPON · Direct Hotline</div>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#fcd386]">
                  Academic & General Support
                </div>
                <div className="text-xs text-[#f2e7d5] font-medium">support@Convene.org</div>
                <div className="text-[11px] text-[#86868b]">+1 (800) 555-CONF · Mon-Fri UTC</div>
              </div>
            </div>

            {sent ? (
              <div className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-center space-y-2">
                <div className="text-base text-emerald-400 font-semibold">Message Dispatched!</div>
                <p className="text-xs text-emerald-300">
                  Our conference coordinator desk has received your ticket and will follow up
                  directly at {email || "your email"}.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                      Inquiry Category
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386]"
                    >
                      <option value="sponsorship">Corporate Sponsorship & Booths</option>
                      <option value="chair">Conference Chair / Decisions Inquiry</option>
                      <option value="papers">Paper Review & Submission</option>
                      <option value="account">Account Access & Roles</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. partner@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Brief description of your question"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2.5 text-xs outline-none focus:border-[#fcd386]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider mb-1 text-[#86868b]">
                    Message
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Provide details on how we can help..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-3.5 py-2 text-xs outline-none focus:border-[#fcd386]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs rounded-xl hover:bg-white/5 cursor-pointer text-[#86868b]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#fcd386] text-[#1d1d1f] hover:opacity-90 cursor-pointer transition shadow"
                  >
                    Send Support Request
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="text-[#f2e7d5] font-medium">
                How do sponsors browse and apply for packages?
              </div>
              <p className="text-[#86868b]">
                Click "Sponsors" in the upper-right corner of the login screen to sign in to the
                Sponsor Portal. You will immediately see all sponsorship packages created by
                conference chairs awaiting requests. Clicking any package reveals complete details
                and the application form.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="text-[#f2e7d5] font-medium">
                What is the review process for sponsorship pledges?
              </div>
              <p className="text-[#86868b]">
                Submitted sponsorship applications are delivered directly to the Conference General
                Chair under the Chair "Sponsorships" tab. The Chair evaluates the pledge, approves
                or rejects the application, and allocates exhibition booth locations.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="text-[#f2e7d5] font-medium">
                Can an academic account switch between Chair, Reviewer, and Author?
              </div>
              <p className="text-[#86868b]">
                Yes! When logged in through the main Academic login, a user can instantly switch
                between Chair, Reviewer, and Author roles using the role switcher at the top of the
                screen.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
