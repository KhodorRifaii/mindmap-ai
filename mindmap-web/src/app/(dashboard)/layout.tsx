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
        // Base void with two soft radial pools of light — one violet from the
        // top-left where the sidebar/brand sits, one cyan low-right — so the
        // frame has depth instead of a flat fill. Pages render their own
        // backgrounds on top; this only shows through gaps and padding.
        background:
          "radial-gradient(120% 90% at 0% 0%, rgba(124,58,237,0.10), transparent 55%)," +
          "radial-gradient(100% 80% at 100% 100%, rgba(34,211,238,0.06), transparent 50%)," +
          "#050410",
      }}
    >
      <Sidebar />

      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar user={user} />

        <main
          className="flex-1 overflow-y-auto"
          style={{
            position: "relative",
            // Top inner highlight: a 1px violet hairline that continues the
            // navbar's bottom edge into the content, plus a faint downward
            // fade so content lifts off the void rather than starting abruptly.
            background:
              "linear-gradient(180deg, rgba(139,92,246,0.04) 0%, transparent 140px)",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}