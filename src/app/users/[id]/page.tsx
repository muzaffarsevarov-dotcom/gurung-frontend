import type { Metadata } from "next";
import { PublicProfileView } from "@/components/profile/PublicProfileView";

export const metadata: Metadata = { title: "Profile" };

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicProfileView userId={decodeURIComponent(id)} />;
}
