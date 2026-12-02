import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SupabaseSetupNotice } from '../components/SupabaseSetupNotice';

export function RegisterPage() {
  const { user, signUp, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/account';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { error, requiresEmailConfirmation } = await signUp(
      fullName,
      email,
      password
    );
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
      return;
    }

    if (requiresEmailConfirmation) {
      setPendingConfirmation(true);
      return;
    }

    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="bg-[#F8F4EC] min-h-[82vh] py-16 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md">
        {!isConfigured ? (
          <SupabaseSetupNotice />
        ) : pendingConfirmation ? (
          <div className="border border-[#C5A46D]/50 bg-[#F8F4EC] p-8 sm:p-10 text-center space-y-5">
            <CheckCircle2 className="w-10 h-10 text-[#4A101D] mx-auto" strokeWidth={1.4} />
            <h1 className="font-serif text-3xl text-[#1C1614]">
              Confirm Your Email
            </h1>
            <p className="text-sm text-[#1C1614]/75 leading-relaxed">
              We have sent a verification link to <strong>{email}</strong>. Please confirm your email address, then sign in to complete your ÉLORA experience.
            </p>
            <Link
              to="/login"
              className="inline-block w-full py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.2em] uppercase hover:bg-[#1C1614] transition-colors"
            >
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <div className="bg-[#F8F4EC] border border-[#1C1614]/15 p-8 sm:p-10">
            <div className="text-center mb-8">
              <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
                Private Client Registry
              </p>
              <h1 className="font-serif text-4xl font-normal text-[#1C1614]">
                Create Your Profile
              </h1>
              <p className="text-sm text-[#1C1614]/65 mt-2">
                Save your fragrance selections and track orders seamlessly.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-6 border border-[#4A101D]/40 bg-[#4A101D]/5 px-4 py-3 text-xs text-[#4A101D]"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
                >
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ayesha Khan"
                  className="w-full px-4 py-3 bg-white/75 border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
                >
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="w-full px-4 py-3 bg-white/75 border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-4 pr-11 py-3 bg-white/75 border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#1C1614]/55 hover:text-[#1C1614] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
                >
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full px-4 py-3 bg-white/75 border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.2em] uppercase hover:bg-[#1C1614] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-[#1C1614]/10 text-center text-xs text-[#1C1614]/70">
              <span>Already registered? </span>
              <Link
                to="/login"
                state={{ from: redirectTo }}
                className="text-[#4A101D] font-medium underline underline-offset-4 hover:text-[#1C1614]"
              >
                Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
