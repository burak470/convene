import React, { useState } from "react";

interface ForgotPasswordProps {
  onBackToLogin: () => void;
}

export const ForgotPassword = ({ onBackToLogin }: ForgotPasswordProps) => {
  const [email, setEmail] = useState("michael.stonebraker@mit.edu");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleFillDemo = () => {
    setEmail("michael.stonebraker@mit.edu");
    setNewPassword("TuringAwardWinner2014!");
    setConfirmPassword("TuringAwardWinner2014!");
    setErrorMsg(null);
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Please enter a valid registered email address.");
      return;
    }

    if (!newPassword) {
      setErrorMsg("Please enter your new password.");
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please verify both fields.");
      return;
    }

    // Step 1: SELECT user_id, first_name FROM `User` WHERE email = :email;
    // Step 2: UPDATE `User` SET password = :new_password_hash WHERE user_id = :user_id;
    setIsSuccess(true);
  };

  return (
    <div className="relative flex-1 flex items-center min-h-[460px] max-w-[440px] w-full">
      <div className="relative z-10 flex flex-col gap-5 w-full">
        {!isSuccess ? (
          <form onSubmit={handleResetSubmit} className="flex flex-col gap-4">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#fcd386]/15 border border-[#fcd386]/30 text-[#fcd386] text-[11px] font-semibold uppercase tracking-wider mb-2">
                Security & Account Recovery
              </span>
              <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#f2e7d5] mb-1.5">
                Reset Password
              </h1>
              <p className="text-xs leading-relaxed text-[#86868b]">
                Enter your registered account email and set your new password below.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] uppercase tracking-wider text-[#86868b] font-medium">
                  Registered Email Address
                </label>
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="text-[11px] text-[#fcd386] hover:underline cursor-pointer"
                >
                  Fill Demo
                </button>
              </div>
              <input
                type="email"
                required
                placeholder="name@institution.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-4 py-3.5 outline-none focus:border-[#fcd386] text-sm"
              />
              {email.toLowerCase().includes("stonebraker") && (
                <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-400">
                  <span>✓</span>
                  <span>Account identified: Prof. Michael Stonebraker (MIT CSAIL)</span>
                </div>
              )}
            </div>

            {/* New Password */}
            <div className="space-y-1">
              <label className="block text-[11px] uppercase tracking-wider text-[#86868b] font-medium">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-4 py-3.5 outline-none focus:border-[#fcd386] text-sm pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#86868b] hover:text-[#f2e7d5] cursor-pointer"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <label className="block text-[11px] uppercase tracking-wider text-[#86868b] font-medium">
                Confirm New Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#4d4d4d] bg-[#2d2d2d] text-white px-4 py-3.5 outline-none focus:border-[#fcd386] text-sm"
              />
            </div>

            <button
              type="submit"
              className="mt-2 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold py-4 hover:opacity-90 cursor-pointer transition shadow-lg text-sm"
            >
              Reset Password →
            </button>

            <div className="flex items-center justify-between text-xs text-[#86868b] pt-1">
              <button
                type="button"
                onClick={onBackToLogin}
                className="hover:text-[#f2e7d5] transition cursor-pointer flex items-center gap-1.5"
              >
                <span>←</span>
                <span>Back to Login</span>
              </button>
              <span className="text-[11px] text-[#86868b]/70">SSL Encrypted</span>
            </div>
          </form>
        ) : (
          /* SUCCESS STATE */
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.04] p-6 sm:p-8 space-y-5 animate-fadeIn">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-2xl font-bold shrink-0">
                ✓
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold text-[#f2e7d5]">
                  Password Reset Complete!
                </h2>
                <p className="text-xs text-[#86868b] leading-relaxed">
                  The password hash for <strong className="text-white">{email}</strong> has been updated.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#1e1e1f] p-4 space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-[#86868b]">Target Account</span>
                <span className="text-[#f2e7d5] font-medium">{email}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-[#86868b]">Security Status</span>
                <span className="text-emerald-400 font-semibold">✓ Password Hash Replaced</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#86868b]">Active Sessions</span>
                <span className="text-[#86868b]">Revoked for security</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onBackToLogin}
                className="w-full px-5 py-4 rounded-xl bg-[#fcd386] text-[#1d1d1f] font-semibold text-sm hover:opacity-90 transition cursor-pointer shadow-lg text-center"
              >
                Sign In to Convene Now →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
