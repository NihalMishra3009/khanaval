import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  Eye,
  EyeOff,
  MapPin,
  Phone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { CurvedTabs } from '../components/CurvedTabs';
import { useApp } from '../context/AppContext';
import { getNormalizedOwnerCredential, SEEDED_MESSES } from '../data/messes';

type DinerMode = 'login' | 'signup';

export const AuthPage: React.FC = () => {
  const {
    location,
    loginWithEmail,
    signupWithDetails,
    loginWithPhone,
    loginAsOwner,
    continueAsGuest,
    navigateTo,
  } = useApp();

  const [dinerMode, setDinerMode] = useState<DinerMode>('login');
  const [ownerPortalMode, setOwnerPortalMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [phoneFlow, setPhoneFlow] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [selectedDemoMessId, setSelectedDemoMessId] = useState<string>(
    'annapurna-home-kitchen'
  );

  const handleQuickFillOwner = (messId: string) => {
    setSelectedDemoMessId(messId);
    const mess = SEEDED_MESSES.find((m) => m.id === messId);
    if (!mess) return;
    const creds = getNormalizedOwnerCredential(mess.name);
    setEmail(creds.email);
    setPassword(creds.password);
    setNotice(null);
  };

  const enterOwnerMode = () => {
    setOwnerPortalMode(true);
    setPhoneFlow(false);
    setNotice(null);
    handleQuickFillOwner(selectedDemoMessId);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (phoneFlow && !ownerPortalMode) {
      if (phone.trim().length < 8) {
        setNotice('Please enter a valid 10-digit mobile number.');
        return;
      }
      loginWithPhone(phone);
      return;
    }

    if (!email.trim() || !password.trim()) {
      setNotice('Please enter both your email and password.');
      return;
    }

    if (ownerPortalMode) {
      const result = loginAsOwner(email, password);
      if (!result.ok) {
        setNotice(result.error || 'Invalid mess owner credentials.');
      }
      return;
    }

    if (dinerMode === 'login') {
      loginWithEmail(email.trim());
    } else {
      if (!fullName.trim()) {
        setNotice('Please enter your full name.');
        return;
      }
      signupWithDetails(fullName.trim(), email.trim(), phone.trim());
    }
  };

  const demoCredsPreview = (() => {
    const mess = SEEDED_MESSES.find((m) => m.id === selectedDemoMessId);
    if (!mess) return null;
    return getNormalizedOwnerCredential(mess.name);
  })();

  return (
    <div className="min-h-screen w-full bg-[#FAF6F0] flex flex-col justify-center px-4 sm:px-6 lg:px-8 xl:px-10 py-8 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#C85A32]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#5C7363]/12 blur-3xl"
      />

      <div className="mx-auto w-full max-w-lg relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <img
              src="/khanaval-logo.jpg"
              alt="Khanaval logo"
              className="h-10 w-10 rounded-full object-cover border border-[#C85A32]/25 shadow-sm"
            />
            <div>
              <span className="font-display text-xl font-bold text-[#1F1C19] leading-none block">
                Khanaval
              </span>
              <span className="text-[10px] font-medium tracking-wide text-[#6B635B]">
                Aaj ka menu, 10 km ke andar.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('location-gate')}
            className="inline-flex items-center gap-1.5 rounded-full glass-surface px-3.5 py-1.5 text-xs font-medium text-[#1F1C19]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#C85A32]" />
            <span className="max-w-[170px] truncate">
              {location.areaLabel || 'Kalamboli, Navi Mumbai'}
            </span>
          </button>
        </div>

        <div className="glass-surface-strong rounded-[28px] p-6 sm:p-8 shadow-glass">
          <div className="text-center mb-5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1C19]">
              {ownerPortalMode
                ? 'Mess Owner / Admin Login'
                : phoneFlow
                ? 'Quick phone sign-in'
                : dinerMode === 'login'
                ? 'Welcome back'
                : 'Create account'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B635B] mt-1">
              {ownerPortalMode
                ? 'Update today’s thali menu, dish prices & 7-day schedule.'
                : 'Save favorite tiffins & discover fresh meals within 10 km.'}
            </p>
          </div>

          {/* Dual-mode Curved Tabs: Log in | Create account */}
          {!ownerPortalMode && !phoneFlow && (
            <div className="mb-5">
              <CurvedTabs<DinerMode>
                fullWidth
                size="sm"
                value={dinerMode}
                onChange={(next) => {
                  setDinerMode(next);
                  setNotice(null);
                }}
                options={[
                  { value: 'login', label: 'Log in' },
                  { value: 'signup', label: 'Create account' },
                ]}
              />
            </div>
          )}

          {/* Owner Mode Header Bar + Demo Quick-Fill Helper */}
          {ownerPortalMode && (
            <div className="mb-4 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setOwnerPortalMode(false);
                  setEmail('');
                  setPassword('');
                  setNotice(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B635B] hover:text-[#1F1C19]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Diner Log in / Create account</span>
              </button>

              <div className="rounded-2xl bg-[#F5EFE6] border border-[#C85A32]/15 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C85A32]">
                    <Sparkles className="h-3 w-3" />
                    Quick-Fill Demo Owner Credentials
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuickFillOwner(selectedDemoMessId)}
                    className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#1F1C19] shadow-sm hover:bg-[#C85A32] hover:text-white transition-colors"
                  >
                    Auto-fill
                  </button>
                </div>
                <select
                  aria-label="Select demo mess owner"
                  value={selectedDemoMessId}
                  onChange={(e) => handleQuickFillOwner(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#1F1C19]/10 px-3 py-2 text-xs font-medium text-[#1F1C19]"
                >
                  {SEEDED_MESSES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.area})
                    </option>
                  ))}
                </select>
                {demoCredsPreview && (
                  <p className="mt-2 text-[11px] text-[#6B635B]">
                    Email:{' '}
                    <strong className="text-[#1F1C19]">
                      {demoCredsPreview.email}
                    </strong>{' '}
                    • Pass:{' '}
                    <strong className="text-[#1F1C19]">
                      {demoCredsPreview.password}
                    </strong>
                  </p>
                )}
              </div>
            </div>
          )}

          {notice && (
            <div className="mb-4 rounded-2xl bg-[#F9ECE7] border border-[#C85A32]/25 px-3.5 py-2.5 text-xs text-[#C85A32] font-medium">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {phoneFlow && !ownerPortalMode ? (
              <div>
                <label className="block text-xs font-semibold text-[#1F1C19] mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98200 12345"
                  className="w-full rounded-2xl bg-white/90 border border-[#1F1C19]/10 px-4 py-2.5 text-sm text-[#1F1C19]"
                />
              </div>
            ) : (
              <>
                {!ownerPortalMode && dinerMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#1F1C19] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Deshmukh"
                      className="w-full rounded-2xl bg-white/90 border border-[#1F1C19]/10 px-4 py-2.5 text-sm text-[#1F1C19]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#1F1C19] mb-1">
                    {ownerPortalMode ? 'Owner Email' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      ownerPortalMode
                        ? 'annapurna@gmail.com'
                        : 'you@example.com'
                    }
                    className="w-full rounded-2xl bg-white/90 border border-[#1F1C19]/10 px-4 py-2.5 text-sm text-[#1F1C19]"
                  />
                </div>

                {!ownerPortalMode && dinerMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#1F1C19] mb-1">
                      Phone Number{' '}
                      <span className="font-normal text-[#6B635B]">
                        (optional)
                      </span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98200 12345"
                      className="w-full rounded-2xl bg-white/90 border border-[#1F1C19]/10 px-4 py-2.5 text-sm text-[#1F1C19]"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#1F1C19]">
                      Password
                    </label>
                    {!ownerPortalMode && dinerMode === 'login' && (
                      <button
                        type="button"
                        onClick={() =>
                          setNotice(
                            'Password reset link sent (demo mode — use any password to sign in).'
                          )
                        }
                        className="text-[11px] font-medium text-[#C85A32] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-2xl bg-white/90 border border-[#1F1C19]/10 pl-4 pr-11 py-2.5 text-sm text-[#1F1C19]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B635B] hover:text-[#1F1C19]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C85A32] hover:bg-[#B04B27] text-white px-6 py-3 text-sm font-semibold shadow-sm transition-all mt-1"
            >
              <span>
                {ownerPortalMode
                  ? 'Sign in to Owner Portal'
                  : phoneFlow
                  ? 'Continue'
                  : dinerMode === 'login'
                  ? 'Log in'
                  : 'Create account'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Secondary Actions: Phone Sign-in, Guest Login & Mess Owner / Admin Login */}
          <div className="mt-5 pt-4 border-t border-[#1F1C19]/8 space-y-2.5">
            {!ownerPortalMode && (
              <button
                type="button"
                onClick={() => {
                  setPhoneFlow((p) => !p);
                  setNotice(null);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] text-[#1F1C19] px-4 py-2 text-xs font-semibold transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-[#C85A32]" />
                <span>
                  {phoneFlow
                    ? 'Use Email & Password instead'
                    : 'Continue with phone number'}
                </span>
              </button>
            )}

            <div className="space-y-2.5 text-center">
              <button
                type="button"
                onClick={continueAsGuest}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-white/90 hover:bg-white border border-[#1F1C19]/10 text-[#1F1C19] px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#5C7363]" />
                <span>Guest Login</span>
              </button>

              {!ownerPortalMode && (
                <button
                  type="button"
                  onClick={enterOwnerMode}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#6B635B] hover:text-[#C85A32] underline underline-offset-4 transition-colors"
                >
                  <ChefHat className="h-3.5 w-3.5" />
                  <span>Mess Owner Login</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
