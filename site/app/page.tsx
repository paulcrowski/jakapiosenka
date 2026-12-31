import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Home({searchParams}: {searchParams: Promise<{utm_source?:string|string[]}>}) {
  const {utm_source}=await searchParams;
  // Preserve coarse attribution only, not arbitrary request parameters.
  redirect(utm_source==='x'||utm_source==='twitter' ? '/play/index.html?utm_source=x' : '/play/index.html');
}
