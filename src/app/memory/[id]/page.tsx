/**
 * app/memory/[id]/page.tsx
 *
 * Server Component — awaits the async `params`, then hands off
 * to the MemoryDetail client component for real-time features.
 */
import type { Metadata } from "next";
import { MemoryDetail } from "@/components/memory-detail";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Memory — Our Places`,
    description: `View memory and its collaborative thread.`,
  };
}

export default async function MemoryPage({ params }: Props) {
  const { id } = await params;
  return <MemoryDetail memoryId={id} />;
}
