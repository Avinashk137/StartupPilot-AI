import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { LandingPage } from './components/LandingPage';
import { ToastContainer } from './components/ToastContainer';
import { FinanceProvider } from './context/FinanceContext';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { BudgetPage } from './pages/BudgetPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { IncomePage } from './pages/IncomePage';
import { InsightsPage } from './pages/InsightsPage';
import { ProfitCalculatorPage } from './pages/ProfitCalculatorPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import type { NavSection } from './types/finance';

function FinSmartRouter() {
  const [view, setView] = useState<'landing' | 'app'>('landing');
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');

  const openSection = (section: NavSection) => {
    setActiveSection(section);
    setView('app');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          onGetStarted={() => openSection('dashboard')}
          onJumpToSection={(s) => openSection(s)}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={(s) => setActiveSection(s)}
        onBackToLanding={() => {
          setView('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        {activeSection === 'dashboard' && <DashboardPage onNavigate={openSection} />}
        {activeSection === 'expenses' && <ExpensesPage />}
        {activeSection === 'income' && <IncomePage />}
        {activeSection === 'budget' && <BudgetPage />}
        {activeSection === 'profit' && <ProfitCalculatorPage />}
        {activeSection === 'assistant' && <AIAssistantPage />}
        {activeSection === 'insights' && <InsightsPage />}
        {activeSection === 'reports' && <ReportsPage />}
        {activeSection === 'settings' && <SettingsPage />}
      </AppShell>
      <ToastContainer />
    </>
  );
}

export function App() {
  return (
    <FinanceProvider>
      <FinSmartRouter />
    </FinanceProvider>
  );
}

export default App;
