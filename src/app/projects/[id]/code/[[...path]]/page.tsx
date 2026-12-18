import { redirect } from "next/navigation";

// The code browser now lives inside the project page (Code tab); old links keep working.
export default async function Code({ params }: { params: Promise<{ id: string; path?: string[] }> }) {
  const { id, path: segs = [] } = await params;
  const path = segs.map(decodeURIComponent).join("/");
  redirect(`/projects/${id}?tab=code${path ? "&path=" + encodeURIComponent(path) : ""}`);
}
