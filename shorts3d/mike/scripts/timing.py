"""Story timing for THE CHICKEN THAT LIVED WITHOUT A HEAD: word times of the narration (voice/words.json, ElevenLabs
voice Brian), the shot list (which set, from when to when), captions and on-screen pills. Shared by the Blender build,
the caption overlay and the sound mix. Film time t (s) = narration time + VOFF."""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.join(HERE, "..")
FPS = 30
VOFF = 0.5
WS = json.load(open(os.path.join(PROJ, "voice", "words.json")))["words"]
norm = lambda s: "".join(c for c in s.lower() if c.isalnum() or c in "'-")  # noqa: E731


def P(phrase, nth=0):
    q = [norm(x) for x in phrase.split()]
    seen = 0
    for i in range(len(WS) - len(q) + 1):
        if all(norm(WS[i + k]["w"]) == x for k, x in enumerate(q)):
            if seen == nth:
                return WS[i]["start"] + VOFF
            seen += 1
    raise KeyError(phrase)


VEND = WS[-1]["end"] + VOFF
DUR = VEND + 2.4
NF = round(DUR * FPS)
T = dict(
    lost=P("lost his head"), living=P("kept living"), months=P("For eighteen"), farm=P("On a farm"), lloyd=P("farmer Lloyd"),
    picked=P("picked out"), dinner=P("dinner."), swung=P("He swung"), axe=P("axe…"), but=P("but the chicken"), die=P("didn't die."),
    next=P("The next morning"), walking=P("walking around"), peck=P("peck."), axe2=P("The axe had"), jugular=P("jugular"),
    brain=P("brain stem."), thats=P("That's the part"), breathing=P("breathing,"), heartbeat=P("heartbeat"), walking2=P("walking.", 1),
    so=P("So Lloyd"), milk=P("milk"), throat=P("throat", 0), eyedropper=P("eyedropper."), named=P("They named"), mike=P("Mike.", 0),
    survive=P("Mike didn't just"), grew=P("He grew,"), two=P("two and a half"), eight=P("eight."), tour=P("He went on tour"),
    america=P("America."), people=P("People paid"), cents=P("25 cents"), life=P("Life magazine."), insured=P("He was insured"),
    tenk=P("10,000 dollars."), but47=P("But in 1947,"), motel=P("motel"), arizona=P("Arizona,"), choked=P("Mike choked"),
    night=P("night."), tool=P("The tool"), behind=P("behind."), today=P("Today,"), festival=P("festival"), legend=P("A chicken with no"),
    follow=P("Follow for"),
)
HOOK_END = 3.0

# (t0, t1, set, name)
SHOTS = [
    (0.0, HOOK_END, "farm", "hook"),
    (HOOK_END, T["farm"] - 0.1, "farm", "strut"),
    (T["farm"] - 0.1, T["swung"] - 0.1, "farm", "dusk"),
    (T["swung"] - 0.1, T["but"] + 0.1, "farm", "shadow"),
    (T["but"] + 0.1, T["next"] - 0.1, "farm", "shock"),
    (T["next"] - 0.1, T["axe2"] - 0.1, "farm", "morning"),
    (T["axe2"] - 0.1, T["so"] - 0.1, "xray", "xray"),
    (T["so"] - 0.1, T["named"] - 0.1, "kitchen", "feed"),
    (T["named"] - 0.1, T["survive"] - 0.1, "kitchen", "named"),
    (T["survive"] - 0.1, T["tour"] - 0.1, "kitchen", "scale"),
    (T["tour"] - 0.1, T["people"] - 0.1, "road", "road"),
    (T["people"] - 0.1, T["life"] - 0.1, "tent", "tent"),
    (T["life"] - 0.1, T["insured"] - 0.1, "desk", "magazine"),
    (T["insured"] - 0.1, T["but47"] - 0.1, "desk", "insured"),
    (T["but47"] - 0.1, T["choked"] - 0.1, "motel", "motel"),
    (T["choked"] - 0.1, T["tool"] - 0.1, "room", "room"),
    (T["tool"] - 0.1, T["today"] - 0.1, "tent", "dropper"),
    (T["today"] - 0.1, T["legend"] - 0.1, "fest", "fest"),
    (T["legend"] - 0.1, T["follow"] - 0.1, "fest", "legend"),
    (T["follow"] - 0.1, DUR + 0.1, "fest", "end"),
]


def shot_at(t):
    for i, s in enumerate(SHOTS):
        if s[0] <= t < s[1]:
            return i, s
    return len(SHOTS) - 1, SHOTS[-1]


clamp = lambda v, a=0.0, b=1.0: max(a, min(b, v))  # noqa: E731
lerp = lambda a, b, u: a + (b - a) * u  # noqa: E731
seg = lambda t, a, b: clamp((t - a) / (b - a)) if b != a else (1.0 if t >= b else 0.0)  # noqa: E731
ease = lambda u: u * u * (3 - 2 * u)  # noqa: E731
eout = lambda u: 1 - (1 - u) ** 3  # noqa: E731
back = lambda u: 0.0 if u <= 0 else 1 + (u - 1) ** 2 * (2.7 * (u - 1) + 1.7)  # noqa: E731
inT = lambda t, a, b: a <= t < b  # noqa: E731

# ---------------- captions: one word at a time, HOT words in yellow ----------------
HOT = {"1945", "chicken", "head", "living", "eighteen", "months", "fruita", "colorado", "lloyd", "olsen", "dinner", "axe", "didn't", "die",
       "morning", "walking", "peck", "missed", "jugular", "vein", "brain", "stem", "breathing", "heartbeat", "milk", "water", "eyedropper",
       "mike", "survive", "grew", "two", "half", "eight", "tour", "america", "25", "cents", "life", "magazine", "insured", "10000", "dollars",
       "1947", "motel", "arizona", "choked", "night", "tool", "behind", "festival", "every", "year", "legend", "follow"}
CAPS = []
for i, w in enumerate(WS):
    nxt = WS[i + 1] if i + 1 < len(WS) else None
    t1 = nxt["start"] if nxt and nxt["start"] - w["end"] < 0.35 else w["end"] + 0.15
    clean = w["w"].strip("\"“”.,:?!…").rstrip("!.,:?…")
    CAPS.append(dict(w=clean, t=w["start"] + VOFF, t1=t1 + VOFF, hot=norm(clean).replace(",", "") in HOT))


def caption_at(t):
    for c in CAPS:
        if c["t"] - 0.03 <= t < c["t1"] - 0.03:
            return dict(word=c["w"], hot=c["hot"], scale=1 + 0.22 * (1 - eout(seg(t, c["t"] - 0.03, c["t"] + 0.09))))
    return None


# ---------------- pills and titles at the top ----------------
def hud_at(t):
    out = []
    pop = lambda t0: back(seg(t, t0, t0 + 0.3))  # noqa: E731

    def pill(a, b, text, size, top=0.08):
        if inT(t, a - 0.05, b):
            out.append(dict(text=text, top=top, scale=pop(a - 0.05), size=size, style="pill"))
    if t < HOOK_END + 0.1:
        out.append(dict(text="HE LIVED 18 MONTHS\nLIKE THIS", top=0.07, scale=back(seg(t, 0.05, 0.4)), size=0.085, style="title"))
    pill(HOOK_END, T["farm"] - 0.1, "1945", 0.12)
    pill(T["farm"], T["swung"] - 0.1, "FRUITA, COLORADO", 0.08)
    pill(T["jugular"] - 0.1, T["thats"] - 0.1, "JUGULAR: MISSED", 0.085)
    pill(T["brain"], T["thats"] - 0.1, "BRAIN STEM: STILL THERE", 0.07, top=0.16)
    pill(T["breathing"], T["so"] - 0.1, "BREATHING · HEARTBEAT · WALKING", 0.06)
    pill(T["named"], T["survive"] - 0.1, "MEET MIKE", 0.12)
    if inT(t, T["two"] - 0.05, T["tour"] - 0.1):
        w = lerp(2.5, 8.0, ease(seg(t, T["two"] + 0.2, T["eight"] + 0.2)))
        out.append(dict(text=f"{w:.1f} LB", top=0.08, scale=pop(T["two"] - 0.05), size=0.12, style="pill"))
    pill(T["tour"], T["people"] - 0.1, "ON TOUR ACROSS AMERICA", 0.07)
    pill(T["cents"], T["life"] - 0.1, "25¢ A LOOK", 0.11)
    pill(T["life"], T["insured"] - 0.1, "LIFE MAGAZINE", 0.1)
    pill(T["tenk"], T["but47"] - 0.1, "INSURED: $10,000", 0.09)
    pill(T["but47"], T["choked"] - 0.1, "ARIZONA, 1947", 0.1)
    pill(T["festival"], T["legend"] - 0.1, "EVERY YEAR IN FRUITA", 0.08)
    if t >= T["legend"] - 0.1:
        out.append(dict(text="MIKE THE\nHEADLESS\nCHICKEN", top=0.06, scale=pop(T["legend"] - 0.1), size=0.12, style="title"))
    return out
