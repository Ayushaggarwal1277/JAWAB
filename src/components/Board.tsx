import type { ReactNode } from "react";
import { Pawn } from "./Pieces";

const SEATS = [0, 1, 2, 3];

/** The board at rest, with the request form on its home square. Nothing here plays or can be clicked. */
export function Board({ children }: { children: ReactNode }) {
  return (
    <div className="board resting">
      <div className="home">
        <div className="home-in">{children}</div>
      </div>
      <div className="corners" aria-hidden="true">
        {SEATS.map((seat) => (
          <div key={seat} className={`yard yard-${seat} seat-${seat}`}>
            <div className="yard-rest">
              {SEATS.map((spot) => (
                <span key={spot} className="spot">
                  <Pawn />
                </span>
              ))}
            </div>
          </div>
        ))}
        {SEATS.map((seat) => (
          <div key={seat} className={`lane lane-${seat} seat-${seat}`} />
        ))}
        <div className="aisle aisle-left" />
        <div className="aisle aisle-right" />
      </div>
    </div>
  );
}
