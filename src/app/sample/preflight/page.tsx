import type { Metadata } from "next";
import GuestPreflight from "./guest-preflight";
export const metadata: Metadata = { title: "Guest preflight · CivicLint" };
export default function Page() {
  return <GuestPreflight />;
}
