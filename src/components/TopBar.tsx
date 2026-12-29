import Link from "next/link";
import type { ReactNode } from "react";
import { Pawn, Tick } from "./Pieces";

type Props = {
  /** The other page: how it works from the form, and the form from how it works. */
  link: { href: "/" | "/how-it-works"; label: string };
  /** On the form's own page, the name loads the page afresh, so Back still returns to a running request. */
  fresh?: boolean;
  children?: ReactNode;
};

export function TopBar({ link, fresh, children }: Props) {
  const Home = fresh ? "a" : Link;
  return (
    <header className="top">
      <Home href="/" className="logo">
        <span lang="hi">जवाब</span> Jawab
      </Home>
      {children}
      <Link href={link.href} className="top-link">
        {link.label}
      </Link>
    </header>
  );
}

const STEPS = ["Ask", "Pick", "Calls", "Answer"] as const;
export type Step = (typeof STEPS)[number];

/** Where a request has got to. */
export function Trail({ step }: { step: Step }) {
  const now = STEPS.indexOf(step);
  return (
    <ol className="trail" aria-label="Your request, step by step">
      {STEPS.map((name, index) => (
        <li key={name} className={index < now ? "done" : ""} aria-current={index === now ? "step" : undefined}>
          {index === now ? <Pawn className="seat-0" /> : index < now && <Tick />}
          {name}
          {index < now && <span className="sr-only">, done</span>}
        </li>
      ))}
    </ol>
  );
}
