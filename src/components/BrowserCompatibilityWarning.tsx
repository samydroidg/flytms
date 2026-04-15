import { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function BrowserCompatibilityWarning() {
  const [isUnsupported, setIsUnsupported] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const checkBrowser = () => {
      const ua = navigator.userAgent;
      
      // Detect Internet Explorer
      const isIE = /MSIE|Trident/.test(ua);
      
      // Detect old Chrome (< 80)
      const chromeMatch = ua.match(/Chrome\/(\d+)/);
      const isOldChrome = chromeMatch && parseInt(chromeMatch[1]) < 80;
      
      // Detect old Firefox (< 78)
      const firefoxMatch = ua.match(/Firefox\/(\d+)/);
      const isOldFirefox = firefoxMatch && parseInt(firefoxMatch[1]) < 78;
      
      // Detect old Safari (< 13)
      const safariMatch = ua.match(/Version\/(\d+).*Safari/);
      const isOldSafari = safariMatch && parseInt(safariMatch[1]) < 13 && !chromeMatch;
      
      // Detect old Edge (< 79, EdgeHTML-based)
      const isOldEdge = /Edge\/(\d+)/.test(ua) && !/Edg\//.test(ua);

      setIsUnsupported(isIE || isOldChrome || isOldFirefox || isOldSafari || isOldEdge);
    };

    checkBrowser();
  }, []);

  if (!isUnsupported || dismissed) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] bg-destructive text-destructive-foreground px-4 py-3">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 flex-shrink-0" />
          <p className="text-sm font-medium">
            Your browser is outdated and may not work correctly. Please update to a modern browser like{' '}
            <a 
              href="https://www.google.com/chrome/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="underline font-semibold hover:opacity-80"
            >
              Chrome
            </a>
            ,{' '}
            <a 
              href="https://www.mozilla.org/firefox/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="underline font-semibold hover:opacity-80"
            >
              Firefox
            </a>
            , or{' '}
            <a 
              href="https://www.microsoft.com/edge" 
              target="_blank" 
              rel="noopener noreferrer"
              className="underline font-semibold hover:opacity-80"
            >
              Microsoft Edge
            </a>
            .
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 hover:opacity-80 transition-opacity flex-shrink-0"
          aria-label="Dismiss warning"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
