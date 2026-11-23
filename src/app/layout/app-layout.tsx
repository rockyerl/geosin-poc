import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { AppHeader } from "./app-header";
import { CommandPalette } from "./command-palette";
import { PurposeDialog } from "./purpose-dialog";
import { Sidebar } from "./sidebar";

export function AppLayout() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [purposeOpen, setPurposeOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          onChangePurpose={() => setPurposeOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
        />
        <main className="min-h-0 flex-1 overflow-auto bg-background p-gutter">
          <Outlet />
        </main>
      </div>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onChangePurpose={() => setPurposeOpen(true)}
      />
      <PurposeDialog open={purposeOpen} onClose={() => setPurposeOpen(false)} />
    </div>
  );
}
