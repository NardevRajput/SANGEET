import { useEffect, useState } from "react";
import { useAuth } from "../context/Auth";
import BrandLoader from "./BrandLoader";

// Keep the branded startup screen visible for at least two seconds.
// If the initial session check takes longer, the screen stays until it finishes.
export default function StartupGate({ children }) {
  const { loading } = useAuth();
  const [minimumDelayPassed, setMinimumDelayPassed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMinimumDelayPassed(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  if (loading || !minimumDelayPassed) {
    return <BrandLoader label="Getting your music ready..." />;
  }

  return children;
}
