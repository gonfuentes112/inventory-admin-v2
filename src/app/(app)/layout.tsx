import LogoutButton from "@/components/LogoutButton";
import Providers from "@/components/Providers";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <span className="font-semibold">Inventory Admin</span> <LogoutButton />
      </header>

      {children}
    </Providers>
  );
}
