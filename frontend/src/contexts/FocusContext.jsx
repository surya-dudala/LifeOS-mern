import { createContext, useContext, useEffect, useState } from "react";

const FocusContext = createContext();

export function FocusProvider({ children }) {
  const [focusMode, setFocusMode] = useState(() => {
    return localStorage.getItem("lifeos_focus_mode") === "true";
  });

  useEffect(() => {
    localStorage.setItem("lifeos_focus_mode", focusMode);
  }, [focusMode]);

  const toggleFocusMode = () => {
    setFocusMode((prev) => !prev);
  };

  return (
    <FocusContext.Provider value={{ focusMode, toggleFocusMode }}>
      {children}
    </FocusContext.Provider>
  );
}

export function useFocus() {
  const context = useContext(FocusContext);
  if (context === undefined) {
    throw new Error("useFocus must be used within a FocusProvider");
  }
  return context;
}
