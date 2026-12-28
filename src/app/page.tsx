import { Pawn } from "@/components/Pieces";
import { RequestDesk } from "@/components/RequestDesk";

export default function Home() {
  return (
    <>
      <main>
        <RequestDesk />
      </main>
      <footer className="explore close">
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
              <h2>What’s broken at your place?</h2>
              <a className="go" href="#request">
                Ask Jawab
              </a>
            </div>
            <p>
              Jawab never gives a shop your name or number, and it never books anything. You call the shop you like.
            </p>
          </div>
          <p>
            Built for the Sarvam Year-End Hackathon 2026.{" "}
            <a href="https://github.com/Ayushaggarwal1277/JAWAB">Read the code on GitHub</a>
          </p>
        </div>
      </footer>
    </>
  );
}
