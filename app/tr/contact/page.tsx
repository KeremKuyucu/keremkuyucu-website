import { permanentRedirect } from "next/navigation";

export default function TurkishContactRedirect() {
  permanentRedirect("/tr#contact");
}
