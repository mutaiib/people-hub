import { Banner } from "@astryxdesign/core/Banner";

type Props = {
  status: "info" | "success" | "warning" | "error";
  title: React.ReactNode;
  description?: React.ReactNode;
  role?: "alert" | "status";
  endContent?: React.ReactNode;
};

/** A calm message inside a screen: a warning before Send, a problem, a fact. Only this part draws a Banner. */
export function InlineBanner(props: Props) {
  return <Banner {...props} className="ph-banner-in" />;
}
