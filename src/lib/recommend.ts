import { firstAsked, formatPrice, isGiven } from "./format";
import type { Answers, CallRecord, RepairRequest, ShopPick } from "./types";

export type Helpers = {
  /** How well each shop's answers meet the request, from 0 to 1, in order. */
  score: (request: RepairRequest, shops: Answers[]) => Promise<number[]>;
  /** English to the person's language. */
  translate: (text: string, language: string) => Promise<string>;
};

const SAID_NO = /^(no|nahin?|नहीं)(?!\p{L})/iu;

const QUESTION =
  "Does this shop's answer meet the customer's request? It must be able to come at about the time they want, within their budget if they gave one.";

const sarvamHelpers: Helpers = {
  async score({ service, when, budget, notes }, shops) {
    const { yesChances } = await import("./sarvam");
    const request = { service, when, budget: budget === null ? "not given" : `up to ₹${budget}`, problem: notes };
    return yesChances(request, QUESTION, shops.map((answers) => ({ shop_answer: answers })));
  },
  translate: async (text, language) => (await import("./sarvam")).translate(text, language),
};

/** Every number in a text, with Indian digits and thousands separators evened out. */
function numbers(text: string): string[] {
  const plain = text
    .replace(/\p{Nd}/gu, (digit) => {
      // Unicode places zero at a multiple of 16 for Urdu, and 6 above one for the other Indian scripts.
      const code = digit.codePointAt(0)!;
      if (code < 128) return digit;
      return String((code < 0x900 ? code : code - 6) % 16);
    })
    .replace(/(\d),(?=\d)/g, "$1");
  return plain.match(/\d+/g) ?? [];
}

/**
 * The reason is put together here from the shop's own answers, then translated. A model writing
 * it freely could add things nobody said.
 */
function explain(answers: Answers, mismatch: boolean): string {
  const said = (text: string) => (isGiven(text) ? text.trim().replace(/[.।\s]+$/, "") : "");
  const time = said(answers.earliest_time);
  const visit = said(answers.visit_charge) && formatPrice(said(answers.visit_charge));
  const price = said(answers.price_estimate) && formatPrice(said(answers.price_estimate));
  const note = said(answers.price_note);
  const first = firstAsked(note);
  // Short, plain sentences: labels such as "Earliest time:" were mistranslated in several languages.
  return [
    mismatch && "This does not fully match your request.",
    time
      ? `The mechanic can come ${time.charAt(0).toLowerCase()}${time.slice(1)}.`
      : isGiven(answers.available)
        ? "The mechanic can come."
        : "The shop did not say whether they can come.",
    visit && `The visit charge is ${visit}.`,
    price ? `The repair price is ${price}.` : "The shop did not tell the repair price.",
    first ? `The shop first asked for ${first}.` : note && `The shop said: "${note}".`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** Suggests one shop from the finished calls, or null if none can come. */
export async function recommend(
  request: RepairRequest,
  calls: CallRecord[],
  { score, translate }: Helpers = sarvamHelpers,
): Promise<ShopPick | null> {
  const shops = calls.flatMap(({ placeId, status, answers }) =>
    status === "answered" && answers && !SAID_NO.test(answers.available.trim()) ? [{ placeId, answers }] : [],
  );
  if (!shops.length) return null;

  let best = 0;
  let chance: number | undefined;
  try {
    const scores = await score(request, shops.map((shop) => shop.answers));
    chance = Math.max(...scores);
    best = scores.indexOf(chance);
  } catch (error) {
    console.error("scoring failed", error);
  }
  const fits = chance !== undefined && chance >= 0.5;

  const { placeId, answers } = shops[best];
  const reason = explain(answers, chance !== undefined && !fits);
  const english: ShopPick = { placeId, fits, reason, language: "en-IN" };
  const { language } = request;
  if (language.startsWith("en")) return english;
  try {
    const translated = (await translate(reason, language)).trim();
    const known = new Set(numbers(reason));
    if (translated && numbers(translated).every((number) => known.has(number))) {
      return { placeId, fits, reason: translated, language };
    }
  } catch (error) {
    console.error("translation failed", error);
  }
  return english;
}
