import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    // Check if this might be an OAuth callback redirect
    const fullUrl = window.location.href;
    const hasAuthParams =
      fullUrl.includes('access_token=') ||
      fullUrl.includes('refresh_token=') ||
      fullUrl.includes('code=') ||
      fullUrl.includes('token=') ||
      fullUrl.includes('error_description=') ||
      location.pathname.includes('callback') ||
      location.pathname.includes('auth');

    if (hasAuthParams) {
      // This is likely an OAuth callback that landed on a wrong path
      // Redirect to root so Supabase can process the auth tokens
      setIsProcessing(true);
      const hash = window.location.hash;
      const search = window.location.search;
      // Preserve hash and query params when redirecting to root
      window.location.replace('/' + search + hash);
      return;
    }

    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  if (isProcessing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Completing sign in...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">Oops! Page not found</p>
        <a href="/" className="text-primary underline hover:text-primary/90">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
