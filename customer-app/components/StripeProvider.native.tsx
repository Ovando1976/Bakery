import React from "react";
import { StripeProvider as RNStripeProvider } from "@stripe/stripe-react-native";

type StripeChildren = React.ReactElement | React.ReactElement[];
type Props = { publishableKey: string; children: StripeChildren };

export function StripeProvider({ publishableKey, children }: Props) {
  return <RNStripeProvider publishableKey={publishableKey}>{children}</RNStripeProvider>;
}