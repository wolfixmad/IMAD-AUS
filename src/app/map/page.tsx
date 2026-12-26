import { MapView } from "@/components/map-view";
import { PageHeader } from "@/components/ui";

export default function MapPage() {
  return (
    <>
      <PageHeader title="خريطة ألمانيا" sub="كل نقطة هي مكان التكوين حسب الإعلان الرسمي. المقر الرئيسي (إلا لقيناه فـ Impressum) كيبان بوحدو فالنافذة." />
      <MapView />
    </>
  );
}
