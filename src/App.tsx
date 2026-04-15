import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { BrowserCompatibilityWarning } from "@/components/BrowserCompatibilityWarning";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import SelectCompany from "./pages/SelectCompany";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import CompanyMaster from "./pages/masters/CompanyMaster";
import CustomerMaster from "./pages/masters/CustomerMaster";
import ProductMaster from "./pages/masters/ProductMaster";
import RateMaster from "./pages/masters/RateMaster";
import TownMaster from "./pages/masters/TownMaster";
import LREntry from "./pages/operations/LREntry";
import ManifestEntry from "./pages/operations/ManifestEntry";
import DeliveryEntry from "./pages/operations/DeliveryEntry";
import TBBInvoice from "./pages/operations/TBBInvoice";
import UserMaster from "./pages/masters/UserMaster";
import LRRegister from "./pages/reports/LRRegister";
import ManifestRegister from "./pages/reports/ManifestRegister";
import PendingDelivery from "./pages/reports/PendingDelivery";
import PODPending from "./pages/reports/PODPending";
import TripCostReport from "./pages/reports/TripCostReport";
import CustomerReport from "./pages/reports/CustomerReport";
import CompanyReport from "./pages/reports/CompanyReport";
import TownReport from "./pages/reports/TownReport";
import ProductReport from "./pages/reports/ProductReport";
import RateReport from "./pages/reports/RateReport";
import VendorMaster from "./pages/masters/VendorMaster";
import TATMaster from "./pages/masters/TATMaster";
import VendorReport from "./pages/reports/VendorReport";
import PODUpload from "./pages/public/PODUpload";
import ConsignorTracking from "./pages/public/ConsignorTracking";
import HubDashboard from "./pages/HubDashboard";
import InstallApp from "./pages/InstallApp";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, selectedCompany, isAdmin, isGoogleUser, isSuperAdmin, mustResetPassword } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect to reset password if required (for new users)
  if (mustResetPassword) {
    return <Navigate to="/reset-password" replace />;
  }

  // All users must have a company selected (company selection happens at login)
  if (!selectedCompany) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, selectedCompany, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  // For admin routes like company master, allow access even without selected company
  return <>{children}</>;
}

function AuthRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, selectedCompany, isAdmin, isGoogleUser, isSuperAdmin, mustResetPassword } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If user is logged in
  if (user) {
    // Redirect to reset password if required
    if (mustResetPassword) {
      return <Navigate to="/reset-password" replace />;
    }
    // All users: only redirect to dashboard if a company is already selected
    if (selectedCompany) {
      return <Navigate to="/dashboard" replace />;
    }
    // No company selected — stay on login page so inline company selector can work
  }

  return <>{children}</>;
}

// Component to handle OAuth callback at root - preserves auth params
function RootRedirect() {
  const { user, loading, selectedCompany, isAdmin, isGoogleUser, isSuperAdmin, mustResetPassword } = useAuth();
  const fullUrl = window.location.href;
  const hasAuthParams =
    fullUrl.includes('access_token=') ||
    fullUrl.includes('refresh_token=') ||
    fullUrl.includes('code=') ||
    fullUrl.includes('token_type=');

  // While loading or processing auth params, show spinner
  if (loading || hasAuthParams) {
    if (hasAuthParams && !loading && user) {
      // Auth processed successfully - redirect based on user state
      if (mustResetPassword) return <Navigate to="/reset-password" replace />;
      if (selectedCompany) return <Navigate to="/dashboard" replace />;
      return <Navigate to="/login" replace />;
    }
    if (hasAuthParams && !loading && !user) {
      // Auth params present but no user - params might still be processing
      // Wait a moment then redirect to login
      return <Navigate to="/login" replace />;
    }
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // No auth params and not loading - redirect to login
  if (user) {
    if (mustResetPassword) return <Navigate to="/reset-password" replace />;
    if (selectedCompany) return <Navigate to="/dashboard" replace />;
    return <Navigate to="/login" replace />;
  }

  return <Navigate to="/login" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
      <Route path="/signup" element={<AuthRoute><Signup /></AuthRoute>} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/select-company" element={<SelectCompany />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      <Route path="/masters/company" element={<AdminRoute><CompanyMaster /></AdminRoute>} />
      <Route path="/masters/users" element={<AdminRoute><UserMaster /></AdminRoute>} />
      <Route path="/masters/customer" element={<ProtectedRoute><CustomerMaster /></ProtectedRoute>} />
      <Route path="/masters/product" element={<ProtectedRoute><ProductMaster /></ProtectedRoute>} />
      <Route path="/masters/rate" element={<ProtectedRoute><RateMaster /></ProtectedRoute>} />
      <Route path="/masters/towns" element={<ProtectedRoute><TownMaster /></ProtectedRoute>} />
      <Route path="/masters/vendor" element={<ProtectedRoute><VendorMaster /></ProtectedRoute>} />
      <Route path="/masters/tat" element={<ProtectedRoute><TATMaster /></ProtectedRoute>} />
      <Route path="/operations/lr-entry" element={<ProtectedRoute><LREntry /></ProtectedRoute>} />
      <Route path="/operations/manifest" element={<ProtectedRoute><ManifestEntry /></ProtectedRoute>} />
      <Route path="/operations/delivery" element={<ProtectedRoute><DeliveryEntry /></ProtectedRoute>} />
      <Route path="/operations/tbb-invoice" element={<ProtectedRoute><TBBInvoice /></ProtectedRoute>} />
      <Route path="/reports/lr-register" element={<ProtectedRoute><LRRegister /></ProtectedRoute>} />
      <Route path="/reports/manifest-register" element={<ProtectedRoute><ManifestRegister /></ProtectedRoute>} />
      <Route path="/reports/pending-delivery" element={<ProtectedRoute><PendingDelivery /></ProtectedRoute>} />
      <Route path="/reports/pod-pending" element={<ProtectedRoute><PODPending /></ProtectedRoute>} />
        <Route path="/reports/trip-cost" element={<ProtectedRoute><TripCostReport /></ProtectedRoute>} />
        <Route path="/reports/customer" element={<ProtectedRoute><CustomerReport /></ProtectedRoute>} />
        <Route path="/reports/company" element={<AdminRoute><CompanyReport /></AdminRoute>} />
        <Route path="/reports/town" element={<ProtectedRoute><TownReport /></ProtectedRoute>} />
        <Route path="/reports/product" element={<ProtectedRoute><ProductReport /></ProtectedRoute>} />
        <Route path="/reports/rate" element={<ProtectedRoute><RateReport /></ProtectedRoute>} />
        <Route path="/reports/vendor" element={<ProtectedRoute><VendorReport /></ProtectedRoute>} />
        <Route path="/hub-dashboard" element={<HubDashboard />} />
        <Route path="/pod-upload" element={<PODUpload />} />
        <Route path="/track/:token" element={<ConsignorTracking />} />
        <Route path="/install" element={<InstallApp />} />
        <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserCompatibilityWarning />
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
