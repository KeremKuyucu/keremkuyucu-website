import { permanentRedirect } from "next/navigation";

export default function TurkishAboutRedirect() {
  permanentRedirect("/tr#about");
}
