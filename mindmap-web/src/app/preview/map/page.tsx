import { MapView } from "@/components/redesign/MapView";

export default async function PreviewMap({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { state } = await searchParams;
  return <MapView empty={state === "empty"} />;
}
