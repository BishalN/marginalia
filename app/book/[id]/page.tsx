import { BookScreen } from "@/components/book-screen";

export const instant = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookScreen bookId={id} />;
}
