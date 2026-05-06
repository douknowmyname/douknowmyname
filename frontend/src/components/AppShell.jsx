import Sidebar from "@/components/Sidebar";

export default function AppShell({ children }) {
  return (
    <div className="flex min-h-screen bg-[#050505]" data-testid="app-shell">
      <Sidebar />
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-8 py-10">{children}</div>
      </main>
    </div>
  );
}
