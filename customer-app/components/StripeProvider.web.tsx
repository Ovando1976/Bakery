import * as React from "react";

/** No-op provider for web or when Stripe isn't used */
export default function StripeProvider({
  children,
}: { children: React.ReactNode }) {
  return <>{children}</>;
}