import LogoutButton from "@/components/LogoutButton";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <span className="font-semibold">Inventory Admin</span> <LogoutButton />
      </header>

      {children}
    </>
  );
}
