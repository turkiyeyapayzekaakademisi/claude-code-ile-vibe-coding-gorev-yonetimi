import { redirect } from "next/navigation";
import TaskDashboard from "@/components/TaskDashboard";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  // The proxy already redirects; this check keeps the page safe on its own.
  const user = await getCurrentUser();
  if (!user) redirect("/giris");

  return <TaskDashboard userEmail={user.email ?? ""} />;
}
