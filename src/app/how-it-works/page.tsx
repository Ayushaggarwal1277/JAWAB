import type { Metadata } from "next";
import { Closing } from "@/components/Closing";
import { Footer } from "@/components/Footer";
import { Inside } from "@/components/Inside";
import { Languages } from "@/components/Languages";
import { SampleCalls } from "@/components/SampleCalls";
import { SampleRound } from "@/components/SampleRound";
import { TopBar } from "@/components/TopBar";

export const metadata: Metadata = {
  title: "How Jawab works",
  description: "Watch a sample round, read a sample call and see the six steps from your sentence to an answer.",
};

export default function HowItWorks() {
  return (
    <>
      <TopBar link={{ href: "/", label: "Ask Jawab" }}>
        <nav className="trail" aria-label="On this page">
          <a href="#sample-call">Sample call</a>
          <a href="#inside">Six steps</a>
          <a href="#languages">Languages</a>
        </nav>
      </TopBar>
      <main>
        <SampleRound />
        <SampleCalls />
        <Inside />
        <Languages />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
