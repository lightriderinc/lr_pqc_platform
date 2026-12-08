import WelcomeScreen from "@/components/WelcomeScreen";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export default async function Home() {
  const { isAuthenticated } = await getSession();

  if (isAuthenticated) {
    redirect("/qsearch");
  }

  return <WelcomeScreen />;
}
