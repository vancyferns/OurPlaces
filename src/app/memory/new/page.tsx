import type { Metadata } from "next";
import { CreateMemoryForm } from "@/components/create-memory-form";
import Link from "next/link";

export const metadata: Metadata = {
  title: "New Collaborative Gallery — Keepsly",
  description: "Create a shared photo gallery with collaborators, viewers, and privacy controls.",
};

export default function NewMemoryPage() {
  return (
    <main
      id="new-memory-page"
      className="min-h-dvh pb-28 md:pb-16"
      style={{
        background:
          "radial-gradient(ellipse at top right, rgba(242,169,59,0.09) 0%, transparent 55%), #130E0B",
      }}
    >
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <nav aria-label="Breadcrumb" className="mb-5 sm:mb-8">
          <ol className="flex items-center gap-2 text-sm text-[#857263]">
            <li>
              <Link
                href="/timeline"
                className="inline-flex items-center min-h-[36px] hover:text-[#F2A93B] transition-colors"
              >
                Feed
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li className="text-[#F7F1E8]">New Gallery</li>
          </ol>
        </nav>

        <h1
          className="text-3xl sm:text-4xl md:text-5xl mb-1.5 font-bold text-[#F7F1E8]"
          style={{ fontFamily: "var(--font-playfair), serif" }}
        >
          New Collaborative Gallery
        </h1>
        <p className="text-sm mb-8 text-[#B3A293]">
          Invite the friends who were there to upload their own photos, grant view-only access to
          trusted close ones, and lock downloads or resharing anytime.
        </p>

        <CreateMemoryForm />
      </div>
    </main>
  );
}
