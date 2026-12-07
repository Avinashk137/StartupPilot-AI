import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Palette,
  RotateCcw,
  Save,
  User,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  CURRENCY_CONFIG,
  type CurrencyCode,
  type ThemeMode,
  type UserProfile,
} from '../types/finance';
import { getThemeClasses } from '../utils/themeClasses';

export function SettingsPage() {
  const { settings, updateSettings, resetDemoData } = useFinance();
  const tc = getThemeClasses(settings.theme);

  const [name, setName] = useState(settings.profile.name);
  const [businessName, setBusinessName] = useState(settings.profile.businessName);
  const [email, setEmail] = useState(settings.profile.email);
  const [role, setRole] = useState<UserProfile['role']>(settings.profile.role);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (businessName.trim().length < 2) {
      setError('Business / Workspace name must be at least 2 characters.');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    setError(null);
    updateSettings({
      profile: {
        name: name.trim(),
        businessName: businessName.trim(),
        email: email.trim(),
        role,
      },
      currency,
      theme,
    });
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmReset(false);
    setName('Aarav Sharma');
    setBusinessName('CampusTech Studio');
    setEmail('aarav@finsmart.demo');
    setRole('Small Business Owner');
    setCurrency('INR');
    setTheme('navy-white');
  };

  const themes: Array<{ id: ThemeMode; label: string; desc: string }> = [
    {
      id: 'navy-white',
      label: 'Navy & White (Default)',
      desc: 'Dark navy sidebar with crisp white analytical surfaces',
    },
    {
      id: 'dark-navy',
      label: 'Dark Navy Pro',
      desc: 'Full midnight navy fintech workspace for low-light focus',
    },
    {
      id: 'clean-light',
      label: 'Minimal Light',
      desc: 'Clean slate surfaces with high-contrast navy controls',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-extrabold">Settings</h2>
        <p className={`text-sm ${tc.mutedText}`}>
          Manage your profile, currency, theme preferences, and demo workspace data
        </p>
      </div>

      <form onSubmit={handleSave} noValidate className="space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold p-3">
            {error}
          </div>
        )}

        {/* User Profile */}
        <div className={`rounded-2xl p-5 sm:p-6 space-y-4 ${tc.card}`}>
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/70 dark:border-slate-800">
            <User className="w-5 h-5 text-emerald-500" />
            <h3 className="font-display font-bold text-lg">User Profile</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
                Full Name *
              </label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
              />
            </div>

            <div>
              <label htmlFor="set-biz" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
                Business / Workspace Name *
              </label>
              <input
                id="set-biz"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
              />
            </div>

            <div>
              <label htmlFor="set-email" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
                Email Address *
              </label>
              <input
                id="set-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none ${tc.input}`}
              />
            </div>

            <div>
              <label htmlFor="set-role" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
                Account Profile
              </label>
              <select
                id="set-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserProfile['role'])}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none cursor-pointer ${tc.input}`}
              >
                <option value="Student">Student</option>
                <option value="Individual">Individual</option>
                <option value="Freelancer">Freelancer</option>
                <option value="Small Business Owner">Small Business Owner</option>
              </select>
            </div>
          </div>
        </div>

        {/* Currency & Theme Selection */}
        <div className={`rounded-2xl p-5 sm:p-6 space-y-5 ${tc.card}`}>
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/70 dark:border-slate-800">
            <Palette className="w-5 h-5 text-emerald-500" />
            <h3 className="font-display font-bold text-lg">Currency &amp; Theme</h3>
          </div>

          <div>
            <label htmlFor="set-currency" className={`block text-xs font-semibold mb-1.5 ${tc.labelText}`}>
              Display Currency (Default: Indian Rupees ₹)
            </label>
            <select
              id="set-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className={`w-full sm:w-72 px-3.5 py-2.5 rounded-xl text-sm font-medium outline-none cursor-pointer ${tc.input}`}
            >
              {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_CONFIG[code].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className={`text-xs font-semibold mb-2.5 ${tc.labelText}`}>Theme Selection</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {themes.map((t) => {
                const selected = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                        : tc.isDark
                          ? 'border-slate-700 bg-[#091327] hover:border-slate-600'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm">{t.label}</span>
                      {selected && <Check className="w-4 h-4 text-emerald-500" />}
                    </div>
                    <p className={`text-xs mt-1 ${tc.mutedText}`}>{t.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-md transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Settings
            </button>
          </div>
        </div>
      </form>

      {/* Reset Demo Data */}
      <div className={`rounded-2xl p-5 sm:p-6 border border-rose-500/30 ${tc.card}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-base text-rose-500 flex items-center gap-2">
              <AlertTriangle className="w-4.5 h-4.5" />
              Reset Demo Data
            </h3>
            <p className={`text-xs mt-1 ${tc.mutedText}`}>
              Restore the initial realistic sample dataset (expenses, income, budgets, scenarios, and INR currency) in LocalStorage.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-500 hover:text-white font-semibold text-xs transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Data
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  tc.isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-700'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
