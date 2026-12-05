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
      className="min-h-screen pb-28 md:pb-16"
      style={{
        background:
          "radial-gradient(ellipse at top right, rgba(200,169,110,0.07) 0%, transparent 55%), #1a1410",
      }}
    >
      <div className="max-w-2xl mx-auto px-6 pt-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex items-center gap-2 text-sm" style={{ fontFamily: "var(--font-inter), sans-serif", color: "#5c4d37" }}>
            <li>
              <Link href="/timeline" className="hover:text-[#c8a96e] transition-colors">
                Timeline
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li style={{ color: "#9c8878" }}>New Memory</li>
          </ol>
        </nav>

        {/* Page heading */}
        <h1
          className="text-4xl md:text-5xl mb-2"
          style={{ fontFamily: "var(--font-playfair), serif", color: "#f0ebe6", fontWeight: 700 }}
        >
          A new memory
        </h1>
        <p
          className="text-sm mb-10"
          style={{ color: "#7a6650", fontFamily: "var(--font-inter), sans-serif" }}
        >
          Save it before it fades. Every detail is worth keeping.
        </p>

        {/* Form */}
        <CreateMemoryForm />
      </div>
    </main>
  );
}
