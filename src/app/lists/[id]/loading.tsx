import { PageSkeleton } from "@/components/Skeletons";

// loading.tsx wraps page.tsx in <Suspense>, so the page can await
// params and database queries while this skeleton is shown.
export default function Loading() {
  return <PageSkeleton />;
}
