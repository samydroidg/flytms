import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  FileText,
  Truck,
  MapPin,
  Package,
  BarChart3,
  Building2,
  Settings,
  Menu,
  X,
  ChevronRight,
  Upload,
  Users,
  UserCircle,
  Box,
  IndianRupee,
  LogOut,
  Check,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Plane } from 'lucide-react';

interface NavItem {
  label: string;
  icon: React.ElementType;
  path?: string;
  adminOnly?: boolean;
  children?: NavItem[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  {
    label: 'Operations',
    icon: Truck,
    children: [
      { label: 'LR Entry', icon: FileText, path: '/operations/lr-entry' },
      { label: 'Manifest', icon: Package, path: '/operations/manifest' },
      { label: 'Delivery Update', icon: Truck, path: '/operations/delivery' },
      { label: 'Invoicing', icon: FileText, path: '/operations/tbb-invoice' },
    ],
  },
  {
    label: 'Reports',
    icon: BarChart3,
    children: [
      { label: 'LR Register', icon: FileText, path: '/reports/lr-register' },
      { label: 'Manifest Register', icon: Package, path: '/reports/manifest-register' },
      { label: 'Trip Cost Report', icon: IndianRupee, path: '/reports/trip-cost' },
      { label: 'Pending Delivery', icon: Truck, path: '/reports/pending-delivery' },
      { label: 'POD Pending', icon: Upload, path: '/reports/pod-pending' },
      { label: 'Vendor Report', icon: Truck, path: '/reports/vendor' },
    ],
  },
  {
    label: 'Masters',
    icon: Building2,
    children: [
      { label: 'Company Master', icon: Building2, path: '/masters/company', adminOnly: true },
      { label: 'Customer Master', icon: UserCircle, path: '/masters/customer' },
      { label: 'Product Master', icon: Box, path: '/masters/product' },
      { label: 'Rate Master', icon: IndianRupee, path: '/masters/rate' },
      { label: 'Vendor Master', icon: Truck, path: '/masters/vendor' },
      { label: 'User Master', icon: Users, path: '/masters/users', adminOnly: true },
    ],
  },
];

// Bottom nav items - quick access
const bottomNavItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'LR Entry', icon: FileText, path: '/operations/lr-entry' },
  { label: 'Manifest', icon: Package, path: '/operations/manifest' },
  { label: 'Reports', icon: BarChart3, path: '/reports/lr-register' },
];

export function MobileNavigation() {
  const { signOut, isAdmin, selectedCompany, companies, selectCompany, profile, user, isGoogleUser, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) =>
      prev.includes(label)
        ? prev.filter((g) => g !== label)
        : [...prev, label]
    );
  };

  const handleNavClick = (path?: string) => {
    if (path) {
      navigate(path);
      setIsOpen(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const renderNavItem = (item: NavItem) => {
    if (item.adminOnly && !isAdmin) {
      return null;
    }

    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedGroups.includes(item.label);
    const isActive = item.path === location.pathname;
    const Icon = item.icon;

    if (hasChildren) {
      const visibleChildren = item.children?.filter(
        (child) => !child.adminOnly || isAdmin
      );

      if (!visibleChildren || visibleChildren.length === 0) {
        return null;
      }

      return (
        <div key={item.label} className="mb-1">
          <button
            onClick={() => toggleGroup(item.label)}
            className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-foreground hover:bg-muted transition-colors"
          >
            <div className="flex items-center gap-3">
              <Icon className="h-5 w-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </div>
            <ChevronRight className={cn(
              "h-4 w-4 transition-transform",
              isExpanded && "rotate-90"
            )} />
          </button>
          {isExpanded && (
            <div className="ml-4 mt-1 space-y-1 border-l border-border pl-4">
              {visibleChildren.map((child) => {
                const ChildIcon = child.icon;
                const childActive = child.path === location.pathname;
                return (
                  <button
                    key={child.label}
                    onClick={() => handleNavClick(child.path)}
                    className={cn(
                      "flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors",
                      childActive 
                        ? "bg-primary text-primary-foreground" 
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <ChildIcon className="h-4 w-4" />
                    <span>{child.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <button
        key={item.label}
        onClick={() => handleNavClick(item.path)}
        className={cn(
          "flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm transition-colors",
          isActive 
            ? "bg-primary text-primary-foreground" 
            : "text-foreground hover:bg-muted"
        )}
      >
        <Icon className="h-5 w-5" />
        <span className="font-medium">{item.label}</span>
      </button>
    );
  };

  return (
    <>
      {/* Top Header with Menu */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border h-14 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary">
            <Plane className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="text-base font-bold text-foreground">FLY TMS</span>
        </div>
        
        <div className="flex items-center gap-2">
          {selectedCompany && (
            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded">
              {selectedCompany.company_name}
            </span>
          )}
          
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 p-0 flex flex-col h-full overflow-hidden">
              <SheetHeader className="p-4 border-b border-border flex-shrink-0">
                <SheetTitle className="flex items-center gap-2">
                  <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary">
                    <Plane className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <span>FLY TMS</span>
                </SheetTitle>
              </SheetHeader>

              {/* Scrollable area for profile, company switcher, and nav */}
              <div className="flex-1 overflow-y-auto min-h-0">
              {/* Profile Section */}
              <div className="p-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                    <User className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {isGoogleUser && user
                        ? user.user_metadata?.full_name || user.email || 'User'
                        : `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'User'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {isSuperAdmin ? 'Super Admin' : isAdmin ? 'Admin' : 'User'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Company Switcher */}
              {companies.length > 1 && (
                <div className="p-4 border-b border-border space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Switch Company</p>
                  {companies.map((company) => (
                    <button
                      key={company.id}
                      onClick={() => {
                        selectCompany(company);
                        setIsOpen(false);
                      }}
                      className={cn(
                        "flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm transition-colors",
                        selectedCompany?.id === company.id
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        <span className="truncate">{company.company_name}</span>
                      </div>
                      {selectedCompany?.id === company.id && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              )}
              
              <nav className="p-4 space-y-1">
                {navItems.map((item) => renderNavItem(item))}
              </nav>
              </div>

              <div className="border-t border-border p-4 space-y-1 flex-shrink-0">
                <button
                  onClick={() => {
                    navigate('/settings');
                    setIsOpen(false);
                  }}
                  className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-foreground hover:bg-muted transition-colors"
                >
                  <Settings className="h-5 w-5" />
                  <span className="font-medium">Settings</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="h-5 w-5" />
                  <span className="font-medium">Logout</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border h-16 flex items-center justify-around px-2 safe-area-bottom">
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || 
            (item.path === '/reports/lr-register' && location.pathname.startsWith('/reports'));
          
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
        
        {/* More button to open full menu */}
        <button
          onClick={() => setIsOpen(true)}
          className="flex flex-col items-center justify-center gap-1 flex-1 py-2 text-muted-foreground"
        >
          <Menu className="h-5 w-5" />
          <span className="text-[10px] font-medium">More</span>
        </button>
      </nav>
    </>
  );
}
