import { useState, useCallback, createContext, useContext, useEffect } from "react";
import { useBrowserLocation } from "wouter/use-browser-location";

const NavigationLockContext = createContext(() => {});

// 1. Custom location hook that intercepts navigation
const usePromptLocation = () => {
  const [location, setLocation] = useBrowserLocation();
  const [isDirty, setIsDirty] = useState(false);

  const guardedSetLocation = useCallback(
    (to, options) => {
      if (isDirty && !window.confirm("You have unsaved changes. Leave anyway?")) {
        return; // Cancel navigation
      }
      setLocation(to, options);
    },
    [isDirty, setLocation]
  );

  // Also handle browser refresh / tab close
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  return [location, guardedSetLocation, setIsDirty];
};

export default NavigationLockContext;
