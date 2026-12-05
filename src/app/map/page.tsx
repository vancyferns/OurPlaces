import type { Metadata } from "next";
import { MemoryMapClient } from "@/components/memory-map";

export const metadata: Metadata = {
  title: "Memory Map — Our Places",
  description: "Explore every place you've been together on the map.",
};

export default function MapPage() {
  return <MemoryMapClient />;
}
