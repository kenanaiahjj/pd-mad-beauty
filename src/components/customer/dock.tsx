/** Holds the one main button of a screen, fixed to the bottom. Closed, it stays mounted so its content can leave. */
export function Dock({ open = true, children }: { open?: boolean; children: React.ReactNode }) {
  return (
    <div data-still inert={!open} className="fixed bottom-0 left-1/2 z-10 w-full max-w-[430px] -translate-x-1/2 bg-linear-to-t from-background from-55% to-transparent px-4 pt-12 pb-[max(env(safe-area-inset-bottom),24px)] transition-opacity duration-200 pointer-events-none *:pointer-events-auto inert:opacity-0 inert:*:pointer-events-none">
      {children}
    </div>
  );
}
