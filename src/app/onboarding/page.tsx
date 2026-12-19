import { getHandles } from "@/lib/integrations";
import { ConnectForm } from "@/components/onboarding/connect-form";

export const metadata = { title: "Connect your accounts · PlacePrep" };

export default async function Onboarding() {
  return <ConnectForm initial={await getHandles()} />;
}
