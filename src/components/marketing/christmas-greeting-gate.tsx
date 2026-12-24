import { ChristmasGreeting } from "@/components/marketing/christmas-greeting";
import { christmasGreetingIsRunning } from "@/lib/marketing/christmas-greeting";

/** Decides on the server whether the Christmas greeting exists at all. The dates are in `lib/marketing/christmas-greeting`. */
export function ChristmasGreetingGate() {
  if (!christmasGreetingIsRunning()) return null;
  return <ChristmasGreeting />;
}
