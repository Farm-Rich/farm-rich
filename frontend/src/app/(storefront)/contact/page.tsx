import type { Metadata } from "next";
import { ContactClient } from "@/components/storefront/ContactClient";

export const metadata: Metadata = {
  title: "Contact Us & Feedback | Farm Rich Food Mart",
  description:
    "Reach Farm Rich Food Mart in Abuja by phone or email for order inquiries, box quality feedback, corporate inquiries, or delivery zone requests.",
};

export default function ContactPage() {
  return <ContactClient />;
}
