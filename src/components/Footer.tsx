/** `promise` is for the form's page, where people decide whether to trust Jawab with a request. */
export function Footer({ promise = false }: { promise?: boolean }) {
  return (
    <footer className="foot">
      {promise && <p>Jawab never gives a shop your name or number, and it never books anything.</p>}
      <p>
        Built for the Sarvam Year-End Hackathon 2026.{" "}
        <a className="link" href="https://github.com/Ayushaggarwal1277/JAWAB">
          Read the code on GitHub
        </a>
      </p>
    </footer>
  );
}
