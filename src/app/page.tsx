import { RequestDesk } from "@/components/RequestDesk";

export default function Home() {
  return (
    <main className="shell">
      <header className="masthead">
        <h1>
          <span lang="hi">जवाब</span> Jawab
        </h1>
        <p>Repairs, without the phone calls.</p>
      </header>
      <RequestDesk />
    </main>
  );
}
