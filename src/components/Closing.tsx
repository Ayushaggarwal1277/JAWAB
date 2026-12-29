import Link from "next/link";
import { Pawn } from "./Pieces";

/** The last square of the board: an invitation to ask for a real repair. */
export function Closing() {
  return (
    <section className="explore close" aria-labelledby="close-heading">
      <div className="explore-in">
        <div className="last-square">
          <div className="line-up">
            {[0, 1, 2, 3].map((seat) => (
              <span key={seat} className={`seat-${seat}`}>
                <Pawn crown={seat === 0} />
              </span>
            ))}
          </div>
          <div>
            <h2 id="close-heading">What’s broken at your place?</h2>
            <Link className="go" href="/">
              Ask Jawab
            </Link>
          </div>
          <p>Jawab never gives a shop your name or number, and it never books anything. You call the shop you like.</p>
        </div>
      </div>
    </section>
  );
}
