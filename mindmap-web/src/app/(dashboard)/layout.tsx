import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/shared/Sidebar";
import Navbar from "@/components/shared/Navbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{
        background:
          "radial-gradient(120% 90% at 0% 0%, var(--app-glow-1), transparent 55%)," +
          "radial-gradient(100% 80% at 100% 100%, var(--app-glow-2), transparent 50%)," +
          "var(--app-bg)",
      }}
    >
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar user={user} />

        <main
          className="flex-1 overflow-y-auto"
          style={{
            position: "relative",
            background:
              "linear-gradient(180deg, color-mix(in oklab, var(--user-accent, #8b5cf6) 5%, transparent) 0%, transparent 140px)",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}