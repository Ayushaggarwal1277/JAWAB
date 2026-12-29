import type { CallMode } from "@/lib/types";

export type Ring = { mode: CallMode; phone: string; own: boolean; passcode: string };

export const PRACTICE: Ring = { mode: "simulate", phone: "", own: false, passcode: "" };

const NAMES: Record<CallMode, string> = {
  simulate: "Nobody",
  demo: "My phone",
  live: "These shops, for real",
};

type Props = {
  choices: CallMode[];
  ring: Ring;
  /** The shop a person stands in for when their own phone rings. */
  firstShop?: string;
  disabled: boolean;
  onChange: (ring: Ring) => void;
};

/** Only the chosen way shows its fields, so nobody types a passcode into the wrong box. */
export function RingChoice({ choices, ring, firstShop = "the shop", disabled, onChange }: Props) {
  const how: Record<CallMode, string> = {
    simulate: "A practice run. The answers are made up.",
    demo: `Needs a passcode. Jawab rings you once, and you answer as if you were ${firstShop}.`,
    live: "Needs a passcode. Between 9 am and 7 pm. If a shop can't be reached, Jawab tries the next best one.",
  };
  return (
    <fieldset className="ring-choice" disabled={disabled}>
      <legend>Who should Jawab ring?</legend>
      <div className="ring-ways">
        {choices.map((mode) => (
          <div key={mode} className={ring.mode === mode ? "ring-way chosen" : "ring-way"}>
            <label className="ring-name">
              <input
                type="radio"
                name="ring"
                checked={ring.mode === mode}
                onChange={() => onChange({ ...PRACTICE, mode })}
              />
              <span>
                <strong>{NAMES[mode]}</strong>
                <span className="ring-how">{how[mode]}</span>
              </span>
            </label>
            {ring.mode === mode && mode !== "simulate" && (
              <div className="ring-fields">
                {mode === "demo" && (
                  <label>
                    Your mobile number
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={20}
                      aria-describedby="ring-phone-note"
                      value={ring.phone}
                      onChange={(event) => onChange({ ...ring, phone: event.target.value })}
                    />
                  </label>
                )}
                <label>
                  Passcode
                  <input
                    name="passcode"
                    type="password"
                    autoComplete="off"
                    maxLength={200}
                    value={ring.passcode}
                    onChange={(event) => onChange({ ...ring, passcode: event.target.value })}
                  />
                </label>
                {mode === "demo" && (
                  <>
                    <label className="ring-own">
                      <input
                        name="own"
                        type="checkbox"
                        checked={ring.own}
                        onChange={(event) => onChange({ ...ring, own: event.target.checked })}
                      />
                      This is my own number, and Jawab may ring it.
                    </label>
                    <p id="ring-phone-note">Your number is used for this call only. Jawab doesn&apos;t save it.</p>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
