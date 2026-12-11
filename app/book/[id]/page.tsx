import { ReaderScreen } from "@/components/reader-screen";

export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReaderScreen bookId={id} />;
}
