import { slipRows } from "@/lib/format";
import type { RepairRequest } from "@/lib/types";

const LABELS = ["Service", "Area", "When", "Budget", "Problem"];

export function JobSlip({ request, reading }: { request: RepairRequest | null; reading: boolean }) {
  const rows = request ? slipRows(request) : null;

  return (
    <section className="slip-shadow" aria-labelledby="slip-title" aria-busy={reading}>
      <div className="slip">
        <h2 id="slip-title" className="slip-title">
          Job slip
        </h2>
        <dl>
          {LABELS.map((label, index) => {
            const row = rows?.[index];
            return (
              <div key={label} className="slip-row">
                <dt>{label}</dt>
                <dd>
                  {reading ? (
                    <span className="slip-reading" style={{ animationDelay: `${index * 90}ms` }} />
                  ) : row ? (
                    <span
                      className={row.given ? "slip-value" : "slip-value slip-value-blank"}
                      style={{ animationDelay: `${index * 140}ms` }}
                    >
                      {row.value}
                    </span>
                  ) : null}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="slip-foot">
          {reading
            ? "Reading your request…"
            : request
              ? "Filled in by Sarvam 105B. Shop search is coming next."
              : "Jawab fills this in from your sentence."}
        </p>
      </div>
    </section>
  );
}
