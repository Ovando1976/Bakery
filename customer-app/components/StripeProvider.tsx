// StripeProvider.tsx
import React, { ReactNode } from "react";

interface StripeProviderProps {
  children: ReactNode;
  publishableKey: string;
}

const StripeProvider = ({ children, publishableKey }: StripeProviderProps) => {
  // ...use publishableKey as needed
  return <>{children}</>;
};

export default StripeProvider;