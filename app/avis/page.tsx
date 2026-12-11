import type { Metadata } from "next";
import { AvisForm } from "@/components/millesime/avis-form";

export const metadata: Metadata = {
  title: "Donner mon avis | MILLESIME AUTO",
  description: "Partagez votre expérience avec MILLESIME AUTO.",
  robots: { index: false, follow: false },
};

export default function AvisPage() {
  return <AvisForm />;
}
