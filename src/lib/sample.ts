import type { Answers, CallStatus } from "./types";

/*
 * Made-up content for exploring Jawab without calling anyone. The shops don't exist, and the
 * page labels all of this as a sample.
 */

export type SampleTurn = {
  who: "jawab" | "shop";
  lang: "hi" | "en";
  text: string;
  en?: string;
  /** Which answers Jawab took from this line. */
  gives?: (keyof Answers)[];
};

export type SampleCall = {
  id: string;
  shop: string;
  /** Which corner of the board: 0 red, 1 green, 2 blue, 3 yellow. */
  seat: number;
  km: number;
  /** When the phone starts ringing and when the call is over, in beats. */
  starts: number;
  ends: number;
  status: CallStatus;
  headline: string;
  detail: string;
  /** How well the answers meet the request, out of 100. */
  score?: number;
  answers?: Answers;
  turns: SampleTurn[];
};

const greeting: SampleTurn = {
  who: "jawab",
  lang: "hi",
  text: "नमस्ते, AC repair के लिए call किया है। मैं एक customer की AI assistant हूँ। क्या आप Indiranagar में कल सुबह किसी को भेज सकते हैं?",
  en: "Hello, I'm calling about an AC repair. I'm a customer's AI assistant. Can you send someone to Indiranagar tomorrow morning?",
};
const askVisit: SampleTurn = {
  who: "jawab",
  lang: "hi",
  text: "ठीक है। Visit charge कितना होगा?",
  en: "All right. What is the visit charge?",
};
const askRepair: SampleTurn = {
  who: "jawab",
  lang: "hi",
  text: "AC ठंडा नहीं कर रहा है। Repair में लगभग कितना लगेगा?",
  en: "The AC isn't cooling. Roughly what would the repair cost?",
};

export const BEST = "cool-kaka";

export const SAMPLE_CALLS: SampleCall[] = [
  {
    id: BEST,
    shop: "Cool Kaka",
    seat: 0,
    km: 1.2,
    starts: 2,
    ends: 13,
    status: "answered",
    headline: "Tomorrow, 11 am",
    detail: "Visit ₹300",
    score: 94,
    answers: {
      available: "Yes",
      earliest_time: "Tomorrow 11 am",
      visit_charge: "300",
      price_estimate: "600-800",
      price_note: "",
    },
    turns: [
      greeting,
      {
        who: "shop",
        lang: "hi",
        text: "हाँ जी, कल ग्यारह बजे लड़का आ जाएगा।",
        en: "Yes, our man will be there at 11 tomorrow.",
        gives: ["available", "earliest_time"],
      },
      askVisit,
      { who: "shop", lang: "hi", text: "तीन सौ रुपये।", en: "300 rupees.", gives: ["visit_charge"] },
      askRepair,
      {
        who: "shop",
        lang: "hi",
        text: "सफ़ाई और service का छह सौ से आठ सौ।",
        en: "600 to 800 for cleaning and service.",
        gives: ["price_estimate"],
      },
      {
        who: "jawab",
        lang: "hi",
        text: "तो कल सुबह 11 बजे, और visit के 300 रुपये। धन्यवाद, मैं customer को बता दूँगी।",
        en: "So 11 tomorrow morning, and 300 rupees for the visit. Thank you, I'll tell the customer.",
      },
    ],
  },
  {
    id: "breeze-brothers",
    shop: "Breeze Brothers",
    seat: 1,
    km: 2.1,
    starts: 3,
    ends: 10,
    status: "answered",
    headline: "Not before Monday",
    detail: "Visit ₹350",
    score: 6,
    answers: {
      available: "No",
      earliest_time: "Monday afternoon",
      visit_charge: "350",
      price_estimate: "",
      price_note: "",
    },
    turns: [
      greeting,
      {
        who: "shop",
        lang: "en",
        text: "Sorry, we're fully booked. Monday afternoon is the earliest.",
        gives: ["available", "earliest_time"],
      },
      { who: "jawab", lang: "en", text: "I understand. What would the visit charge be?" },
      { who: "shop", lang: "en", text: "350. The repair depends on the machine.", gives: ["visit_charge"] },
      {
        who: "jawab",
        lang: "en",
        text: "So Monday afternoon, and 350 rupees for the visit. Thank you, I'll tell the customer.",
      },
    ],
  },
  {
    id: "thandi-hawa",
    shop: "Thandi Hawa",
    seat: 2,
    km: 0.8,
    starts: 4,
    ends: 19,
    status: "answered",
    headline: "Today, 6 pm",
    detail: "Visit ₹200",
    score: 38,
    answers: {
      available: "Not in the morning",
      earliest_time: "Today 6 pm",
      visit_charge: "200",
      price_estimate: "",
      price_note: "Will give the price after seeing it",
    },
    turns: [
      greeting,
      {
        who: "shop",
        lang: "hi",
        text: "कल तो पूरा दिन booked है। आज शाम छह बजे आ सकते हैं।",
        en: "Tomorrow is fully booked. We can come at 6 this evening.",
        gives: ["available", "earliest_time"],
      },
      askVisit,
      { who: "shop", lang: "hi", text: "दो सौ।", en: "200.", gives: ["visit_charge"] },
      askRepair,
      {
        who: "shop",
        lang: "hi",
        text: "वो तो देखकर ही बता पाएँगे।",
        en: "We can only say after seeing it.",
      },
      {
        who: "jawab",
        lang: "hi",
        text: "कोई बात नहीं। आज शाम 6 बजे, और visit के 200 रुपये। धन्यवाद, मैं customer को बता दूँगी।",
        en: "That's fine. 6 this evening, and 200 rupees for the visit. Thank you, I'll tell the customer.",
      },
    ],
  },
  {
    id: "chill-point",
    shop: "Chill Point",
    seat: 3,
    km: 1.7,
    starts: 5,
    ends: 11,
    status: "no_answer",
    headline: "No answer",
    detail: "Trying the next shop",
    turns: [],
  },
  {
    id: "doctor-ac",
    shop: "Doctor AC",
    seat: 3,
    km: 2.6,
    starts: 15,
    ends: 25,
    status: "answered",
    headline: "Tomorrow, 4 pm",
    detail: "Visit ₹250",
    score: 41,
    answers: {
      available: "Not in the morning",
      earliest_time: "Tomorrow 4 pm",
      visit_charge: "250",
      price_estimate: "500",
      price_note: "",
    },
    turns: [
      greeting,
      {
        who: "shop",
        lang: "hi",
        text: "सुबह तो नहीं, कल चार बजे आ पाएँगे।",
        en: "Not in the morning. We can come at 4 tomorrow.",
        gives: ["available", "earliest_time"],
      },
      askVisit,
      { who: "shop", lang: "hi", text: "ढाई सौ।", en: "250.", gives: ["visit_charge"] },
      askRepair,
      { who: "shop", lang: "hi", text: "क़रीब पाँच सौ।", en: "About 500.", gives: ["price_estimate"] },
      {
        who: "jawab",
        lang: "hi",
        text: "तो कल शाम 4 बजे, और visit के 250 रुपये। धन्यवाद, मैं customer को बता दूँगी।",
        en: "So 4 tomorrow afternoon, and 250 rupees for the visit. Thank you, I'll tell the customer.",
      },
    ],
  },
];

/** Squares between a corner and the middle. A pawn on the last one has brought back an answer. */
export const LANE = 4;
export const LAST_BEAT = 28;

export type SeatView = { call: SampleCall; status: CallStatus; at: number; best: boolean };

/** What the four corners show at one moment of the sample round. */
export function seatsAt(beat: number): SeatView[] {
  return [0, 1, 2, 3].map((seat) => {
    const calls = SAMPLE_CALLS.filter((call) => call.seat === seat);
    const call = calls.findLast((item) => item.starts <= beat) ?? calls[0];
    const best = beat >= LAST_BEAT && call.id === BEST;
    if (beat < call.starts) return { call, status: "queued", at: 0, best };
    if (beat < call.ends) {
      const walked = (beat - call.starts) / (call.ends - call.starts);
      return { call, status: "calling", at: Math.floor(walked * LANE), best };
    }
    return { call, status: call.status, at: call.status === "answered" ? LANE : 0, best };
  });
}

export type Language = { code: string; name: string; english: string; text: string; answers: string };

export const SAMPLE_SENTENCE = "The AC is not cooling. I need a mechanic in Indiranagar tomorrow morning.";

/** Indiranagar in Bengaluru. */
export const SAMPLE_PINCODE = "560038";

const BOTH = "written and spoken";

export const LANGUAGES: Language[] = [
  { code: "hi", name: "हिन्दी", english: "Hindi", answers: BOTH, text: "एसी ठंडा नहीं कर रहा है। मुझे कल सुबह इंदिरानगर में एक मैकेनिक चाहिए।" },
  { code: "hi-Latn", name: "Hinglish", english: "Hindi", answers: BOTH, text: "AC thanda nahi kar raha. Kal subah Indiranagar mein ek mechanic chahiye." },
  { code: "bn", name: "বাংলা", english: "Bengali", answers: BOTH, text: "এসি ঠান্ডা করছে না। কাল সকালে ইন্দিরানগরে আমার একজন মেকানিক দরকার।" },
  { code: "ta", name: "தமிழ்", english: "Tamil", answers: BOTH, text: "ஏசி கூலிங் ஆகவில்லை. எனக்கு நாளை காலை இந்திராநகரில் ஒரு மெக்கானிக் தேவை." },
  { code: "te", name: "తెలుగు", english: "Telugu", answers: BOTH, text: "ఏసీ చల్లబడటం లేదు. నాకు రేపు ఉదయం ఇందిరానగర్‌లో ఒక మెకానిక్ కావాలి." },
  { code: "mr", name: "मराठी", english: "Marathi", answers: BOTH, text: "एसी थंड करत नाहीये. मला उद्या सकाळी इंदिरानगरमध्ये मेकॅनिक हवा आहे." },
  { code: "gu", name: "ગુજરાતી", english: "Gujarati", answers: BOTH, text: "એસી ઠંડું નથી કરતું. મારે કાલે સવારે ઇન્દિરાનગરમાં એક મિકેનિક જોઈએ છે." },
  { code: "kn", name: "ಕನ್ನಡ", english: "Kannada", answers: BOTH, text: "ಏಸಿ ತಂಪಾಗುತ್ತಿಲ್ಲ. ನಾಳೆ ಬೆಳಿಗ್ಗೆ ಇಂದಿರಾನಗರದಲ್ಲಿ ನನಗೆ ಒಬ್ಬ ಮೆಕ್ಯಾನಿಕ್ ಬೇಕು." },
  { code: "ml", name: "മലയാളം", english: "Malayalam", answers: BOTH, text: "എസി തണുക്കുന്നില്ല. എനിക്ക് നാളെ രാവിലെ ഇന്ദിരാനഗറിൽ ഒരു മെക്കാനിക്കിനെ വേണം." },
  { code: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi", answers: BOTH, text: "ਏਸੀ ਠੰਢਾ ਨਹੀਂ ਕਰ ਰਿਹਾ। ਮੈਨੂੰ ਕੱਲ੍ਹ ਸਵੇਰੇ ਇੰਦਿਰਾਨਗਰ ਵਿੱਚ ਇੱਕ ਮਕੈਨਿਕ ਚਾਹੀਦਾ ਹੈ।" },
  { code: "or", name: "ଓଡ଼ିଆ", english: "Odia", answers: BOTH, text: "ଏସି ଥଣ୍ଡା କରୁନାହିଁ। ମୋତେ କାଲି ସକାଳେ ଇନ୍ଦିରାନଗରରେ ଜଣେ ମେକାନିକ୍ ଦରକାର।" },
  { code: "ur", name: "اردو", english: "Urdu", answers: "written only", text: "اے سی ٹھنڈا نہیں کر رہا ہے۔ مجھے کل صبح اندرا نگر میں ایک میکینک چاہیے۔" },
];
