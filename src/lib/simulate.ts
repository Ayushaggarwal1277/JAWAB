import type { CallResult } from "./dispatch";
import type { Answers } from "./types";

const answers = (over: Partial<Answers>): Answers => ({
  available: "Yes",
  earliest_time: "",
  visit_charge: "",
  price_estimate: "",
  price_note: "",
  ...over,
});

const talk = (reply: string): CallResult["transcript"] => [
  { role: "agent", en_text: "Hello, I'm an AI assistant calling for a customer who needs a repair. Can someone come?" },
  { role: "user", en_text: reply },
  { role: "agent", en_text: "Thank you. I'll check with the customer." },
];

// Made-up results that cover what real calls do, including no answer and no price.
const RESULTS: CallResult[] = [
  {
    status: "answered",
    answers: answers({ earliest_time: "Tomorrow 11 am", visit_charge: "₹300", price_estimate: "₹600 to ₹800" }),
    transcript: talk("Yes, tomorrow at 11. The visit is 300 and the repair is usually 600 to 800."),
  },
  { status: "no_answer" },
  {
    status: "answered",
    answers: answers({ earliest_time: "Today 6 pm", visit_charge: "₹200", price_note: "Will give the price after seeing it" }),
    transcript: talk("We can come today at 6. The visit is 200. I can only tell the price after seeing it."),
  },
  {
    status: "answered",
    answers: answers({ available: "No", price_note: "Fully booked until next week" }),
    transcript: talk("No, we are fully booked until next week."),
  },
  {
    status: "answered",
    answers: answers({ earliest_time: "Tomorrow 4 pm", visit_charge: "₹250", price_estimate: "₹500" }),
    transcript: talk("Tomorrow at 4 is possible. The visit is 250 and the repair is about 500."),
  },
  { status: "busy" },
];

/** The made-up result for the shop at `index`, or null while its call is still "ringing". */
export function simulatedResult(index: number, elapsedMs: number): CallResult | null {
  const turn = index % RESULTS.length;
  return elapsedMs >= 4_000 + turn * 1_500 ? RESULTS[turn] : null;
}
