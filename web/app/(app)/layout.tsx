import { Suspense, type ReactNode } from "react";
import { WalletAppProvider } from "../components/WalletContext";
import { WalletShell } from "../components/WalletShell";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div data-landing className="min-h-[calc(100dvh-3.5rem)] bg-[#f5f4f0]" />}>
      <WalletAppProvider>
        <WalletShell>{children}</WalletShell>
      </WalletAppProvider>
    </Suspense>
  );
}
