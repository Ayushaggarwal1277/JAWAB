import { ServiceIcon } from "./Pieces";

const STARTERS = [
  { service: "ac_repair", label: "AC repair", lang: "hi-Latn", text: "Indiranagar mein AC thanda nahi kar raha, kal subah chahiye, 800 tak" },
  { service: "electrician", label: "Electrician", lang: "hi", text: "करोल बाग दिल्ली में परसों सुबह इलेक्ट्रीशियन चाहिए, स्विच खराब है" },
  { service: "plumber", label: "Plumber", lang: "en", text: "Plumber in Andheri West this evening, the kitchen tap is leaking" },
] as const;

type Props = { busy: boolean; onStarter: (text: string) => void };

/** Ready-made requests that fill in the form. */
export function Starters({ busy, onStarter }: Props) {
  return (
    <div className="starters" role="group" aria-labelledby="starters-label">
      <p id="starters-label">Try an example</p>
      {STARTERS.map(({ service, label, lang, text }) => {
        const Icon = ServiceIcon[service];
        return (
          <button key={service} type="button" disabled={busy} title={text} onClick={() => onStarter(text)}>
            <Icon />
            {label}
            <span className="sr-only" lang={lang}>: {text}</span>
          </button>
        );
      })}
    </div>
  );
}
