import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
      <h1 className="display">We can’t find that page</h1>
      <Link href="/" className={buttonVariants()}>Go home</Link>
    </main>
  );
}
