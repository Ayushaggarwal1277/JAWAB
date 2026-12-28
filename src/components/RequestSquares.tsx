import { slipRows } from "@/lib/format";
import type { RepairRequest } from "@/lib/types";

const bringIntoView = (section: HTMLElement | null) => section?.scrollIntoView({ block: "start" });

/** What Jawab understood, one fact to a square. */
export function RequestSquares({ request }: { request: RepairRequest }) {
  return (
    <section ref={bringIntoView} className="request" aria-labelledby="request-title">
      <h2 id="request-title">Your request</h2>
      <dl className="squares">
        {slipRows(request).map((row, index) => (
          <div key={row.label} className={row.given ? "square" : "square blank"} style={{ animationDelay: `${index * 90}ms` }}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="request-foot">
        Filled in by Sarvam 105B. If something is wrong, <a href="#request">change your sentence</a>.
      </p>
    </section>
  );
}
