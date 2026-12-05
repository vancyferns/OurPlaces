import type { Metadata } from "next";
import { CreateMemoryForm } from "@/components/create-memory-form";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Add a Memory — Our Places",
  description: "Preserve a shared moment with your friends.",
};

export default function NewMemoryPage() {
  return (
    <main
      id="new-memory-page"
      className="min-h-dvh pb-28 md:pb-16"
      style={{
        background:
          "radial-gradient(ellipse at top right, rgba(200,169,110,0.07) 0%, transparent 55%), #1a1410",
      }}
    >
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 sm:mb-8">
          <ol className="flex items-center gap-2 text-sm" style={{ fontFamily: "var(--font-inter), sans-serif", color: "#7a6650" }}>
            <li>
              <Link href="/timeline" className="inline-flex items-center min-h-[36px] hover:text-[#c8a96e] transition-colors">
                Timeline
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li style={{ color: "#c0b0a2" }}>New Memory</li>
          </ol>
        </nav>

        {/* Page heading */}
        <h1
          className="text-3xl sm:text-4xl md:text-5xl mb-1.5"
          style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6", fontWeight: 700 }}
        >
          A new memory
        </h1>
        <p
          className="text-sm mb-8"
          style={{ color: "#9c8878", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Save it before it fades. Every detail is worth keeping.
        </p>

        {/* Form */}
        <CreateMemoryForm />
      </div>
    </main>
  );
}
