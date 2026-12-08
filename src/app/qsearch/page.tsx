import QSearch from "@/components/veloce/QSearch";
import WelcomeScreen from "@/components/WelcomeScreen";
import { getSession } from "@/lib/auth/session";

export default async function QSearchPage() {
  const { isAuthenticated } = await getSession();

  return isAuthenticated ? <QSearch /> : <WelcomeScreen />;
}
