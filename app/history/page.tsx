import type { Metadata } from "next";
import { featuredSummaries } from "@/data/featured";
import { HistoryClient } from "./HistoryClient";

export const metadata: Metadata = { title: "History · ClientArena" };

export default function HistoryPage() {
  return <HistoryClient featured={featuredSummaries()} />;
}
