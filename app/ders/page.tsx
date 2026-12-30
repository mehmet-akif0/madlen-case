import { redirect } from "next/navigation";

// Ders Hazırlığı artık ayrı bir sayfa değil, kitabın içi. Eski adres oraya götürür.
export default function Page() {
  redirect("/#ders");
}
