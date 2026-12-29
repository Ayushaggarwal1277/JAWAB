import { slipRows } from "@/lib/format";
import type { RepairRequest } from "@/lib/types";

type Props = { request: RepairRequest; onChange: () => void; busy: boolean };

/** What Jawab understood, one fact to a square. */
export function RequestSquares({ request, onChange, busy }: Props) {
  return (
    <section className="request" aria-labelledby="request-title">
      <div className="round-head">
        <h1 id="request-title" tabIndex={-1}>
          Your request
        </h1>
        <button type="button" className="plain" disabled={busy} onClick={onChange}>
          Change request
        </button>
      </div>
      <dl className="squares">
        {slipRows(request).map((row, index) => (
          <div key={row.label} className={row.given ? "square" : "square blank"} style={{ animationDelay: `${index * 90}ms` }}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
