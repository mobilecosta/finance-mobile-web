import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { setAuthToken } from '@/App';
import { LayoutDashboard, CreditCard, Wallet, PieChart, LogOut, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const MainLayout = ({ children, setIsAuthenticated }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    setAuthToken(null);
    setIsAuthenticated(false);
    navigate('/login');
  };

  const menuItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/transactions', label: 'Transações', icon: CreditCard },
    { path: '/accounts', label: 'Contas', icon: Wallet },
    { path: '/reports', label: 'Relatórios', icon: PieChart },
  ];

  return (
    <div className="min-h-screen flex flex-col" data-testid="main-layout">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50" data-testid="header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <Wallet className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-heading font-bold text-primary">ZenWealth</h1>
            </div>

            <nav className="hidden md:flex items-center gap-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Button
                    key={item.path}
                    variant={isActive ? 'default' : 'ghost'}
                    onClick={() => navigate(item.path)}
                    className={`rounded-xl transition-all ${
                      isActive
                        ? 'shadow-lg shadow-primary/20'
                        : 'hover:bg-muted'
                    }`}
                    data-testid={`nav-${item.label.toLowerCase()}`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {item.label}
                  </Button>
                );
              })}
              <Button
                variant="ghost"
                onClick={handleLogout}
                className="rounded-xl hover:bg-destructive/10 hover:text-destructive transition-colors ml-4"
                data-testid="logout-button"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </nav>

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden rounded-xl"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="mobile-menu-button"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border/50 bg-card" data-testid="mobile-menu">
            <nav className="px-4 py-4 space-y-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Button
                    key={item.path}
                    variant={isActive ? 'default' : 'ghost'}
                    onClick={() => {
                      navigate(item.path);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full justify-start rounded-xl ${
                      isActive ? 'shadow-lg shadow-primary/20' : ''
                    }`}
                    data-testid={`mobile-nav-${item.label.toLowerCase()}`}
                  >
                    <Icon className="w-4 h-4 mr-3" />
                    {item.label}
                  </Button>
                );
              })}
              <Button
                variant="ghost"
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full justify-start rounded-xl hover:bg-destructive/10 hover:text-destructive"
                data-testid="mobile-logout-button"
              >
                <LogOut className="w-4 h-4 mr-3" />
                Sair
              </Button>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>

      <footer className="border-t border-border/50 bg-card/50 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-muted-foreground">
            <p>© 2026 ZenWealth. Gerencie suas finanças com sabedoria.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};