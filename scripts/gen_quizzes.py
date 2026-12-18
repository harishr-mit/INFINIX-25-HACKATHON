"""Generates content/quizzes.json. Quant + logical answers are computed by code; verbal answers are hand-written below.
Area is encoded in the topic slug prefix (quant-/logical-/verbal-) so the schema needs no extra column."""
import json, random

R = random.Random(11)
LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

def num(x):
    return str(int(x)) if float(x).is_integer() else f"{x:.1f}".rstrip("0").rstrip(".")

def mcq(q, correct, distractors):
    """options = correct + 3 distinct distractors, shuffled; returns (question dict, answer index)."""
    opts = [correct]
    for d in distractors:
        if d not in opts: opts.append(d)
    while len(opts) < 4:  # pad numerically if needed
        try: opts.append(num(float(correct) + R.choice([-7, -3, 3, 7, 11, 13]) * (len(opts))))
        except ValueError: opts.append(correct + str(len(opts)))
    opts = opts[:4]; R.shuffle(opts)
    return dict(q=q, options=opts), opts.index(correct)

def near(v, deltas):
    out = []
    for d in deltas:
        for c in (v + d, v - d):
            if c > 0 and c != v: out.append(num(c))
    R.shuffle(out); return out

# ---------- Quantitative: percentages
def pct_of():
    p = R.choice([5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75]); y = R.choice([40, 80, 120, 160, 200, 240, 360, 400, 600, 800, 1200])
    a = p * y / 100; return mcq(f"What is {p}% of {y}?", num(a), near(a, [p, 10, 20]))
def pct_inc():
    a = R.choice([40, 50, 80, 100, 120, 200, 250, 400]); p = R.choice([10, 20, 25, 30, 40, 50, 60, 75]); b = a * (100 + p) // 100
    if a * (100 + p) % 100: return pct_inc()
    return mcq(f"A price rises from {a} to {b}. What is the percentage increase?", f"{p}%", [f"{p + 5}%", f"{p - 5}%", f"{p + 10}%"] if p > 10 else [f"{p + 5}%", f"{p + 10}%", f"{p + 15}%"])
def pct_find():
    p = R.choice([10, 20, 25, 30, 40, 50, 60, 75]); n = R.choice([40, 80, 120, 200, 240, 400, 600, 800]); m = p * n // 100
    if p * n % 100: return pct_find()
    return mcq(f"If {p}% of a number is {m}, what is the number?", num(n), near(n, [20, 40, 100]))
def pct_disc():
    P = R.choice([1000, 2000, 500, 800, 1500, 2500]); d1, d2 = R.choice([(10, 10), (20, 10), (10, 20), (20, 20), (25, 20), (50, 10)])
    f = P * (100 - d1) * (100 - d2) / 10000
    if not float(f).is_integer(): return pct_disc()
    same = P * (100 - d1 - d2) / 100
    return mcq(f"A shirt marked {P} gets successive discounts of {d1}% and {d2}%. What is the final price?", num(f), [num(same)] + near(f, [50, 100]))
def pct_more():
    y = R.choice([40, 50, 60, 80, 100, 120, 200]); p = R.choice([10, 20, 25, 50])
    x = y * (100 + p) / 100
    if not float(x).is_integer(): return pct_more()
    return mcq(f"A is {p}% more than B. If B = {y}, what is A?", num(x), near(x, [p, 10, 20]))
PCT = [pct_of, pct_inc, pct_find, pct_disc, pct_more]

# ---------- Quantitative: profit & loss
def pl_sp():
    cp = R.choice([200, 400, 500, 800, 1000, 1200]); g = R.choice([10, 20, 25, 30, 40]); sp = cp * (100 + g) / 100
    if not float(sp).is_integer(): return pl_sp()
    return mcq(f"An article bought for {cp} is sold at a {g}% profit. What is the selling price?", num(sp), near(sp, [g, 20, 50]))
def pl_pct():
    cp = R.choice([200, 250, 400, 500, 800]); g = R.choice([10, 12, 20, 25, 30, 40]); sp = cp * (100 + g) // 100
    if cp * (100 + g) % 100: return pl_pct()
    return mcq(f"An item bought for {cp} is sold for {sp}. What is the profit percentage?", f"{g}%", [f"{g + 5}%", f"{g - 4 if g > 4 else g + 8}%", f"{g + 10}%"])
def pl_loss_cp():
    sp = R.choice([480, 600, 720, 800, 960, 1200]); l = R.choice([20, 25, 40]); cp = sp * 100 / (100 - l)
    if not float(cp).is_integer(): return pl_loss_cp()
    return mcq(f"A trader sells an article at a {l}% loss for {sp}. What was the cost price?", num(cp), near(cp, [l, 50, 100]))
def pl_mark():
    m = R.choice([500, 800, 1000, 1200, 2000]); d = R.choice([10, 20, 25, 40]); sp = m * (100 - d) / 100
    if not float(sp).is_integer(): return pl_mark()
    return mcq(f"The marked price of a watch is {m}. A discount of {d}% is given. What is the selling price?", num(sp), near(sp, [d, 30, 60]))
def pl_gain():
    cp = R.choice([400, 500, 800, 1000]); sp = cp + R.choice([40, 50, 80, 100, 120])
    g = (sp - cp) * 100 / cp
    return mcq(f"An article is bought for {cp} and sold for {sp}. Find the gain percent.", num(g) + "%", [num(g + 5) + "%", num(g + 10) + "%", num(abs(g - 3)) + "%"])
PL = [pl_sp, pl_pct, pl_loss_cp, pl_mark, pl_gain]

# ---------- Quantitative: time, speed, distance
def tsd_dist():
    s = R.choice([40, 48, 60, 72, 80]); t = R.choice([2, 3, 4, 5]); d = s * t
    return mcq(f"A car travels at {s} km/h for {t} hours. How far does it go?", f"{d} km", [f"{d + s} km", f"{d - s} km", f"{d + 2 * s} km"])
def tsd_speed():
    s = R.choice([30, 45, 60, 75]); t = R.choice([2, 3, 4, 6]); d = s * t
    return mcq(f"A bus covers {d} km in {t} hours. What is its average speed?", f"{s} km/h", [f"{s + 5} km/h", f"{s - 5} km/h", f"{s + 10} km/h"])
def tsd_conv():
    k = R.choice([18, 36, 54, 72, 90, 108]); ms = k * 5 // 18
    return mcq(f"Convert {k} km/h into m/s.", f"{ms} m/s", [f"{ms + 2} m/s", f"{ms - 2} m/s", f"{ms + 5} m/s"])
def tsd_avg():
    a, b = R.choice([(40, 60), (30, 60), (20, 30), (60, 90), (40, 120)]); v = 2 * a * b / (a + b)
    return mcq(f"A man travels equal distances at {a} km/h and {b} km/h. What is his average speed for the whole trip?", num(v) + " km/h", [num((a + b) / 2) + " km/h", num(v + 4) + " km/h", num(v - 4 if v > 5 else v + 8) + " km/h"])
def tsd_train():
    m = R.choice([2, 3, 4, 5]); r = 5 * m; kmh = 18 * m; t = R.choice([6, 8, 10, 12]); total = r * t
    return mcq(f"Two trains of total length {total} m run in opposite directions at a combined speed of {kmh} km/h. In how many seconds do they cross each other?", f"{t} s", [f"{t + 2} s", f"{t - 2} s", f"{t + 4} s"])
TSD = [tsd_dist, tsd_speed, tsd_conv, tsd_avg, tsd_train]

# ---------- Logical: number series
def ser_ap():
    a, d = R.randint(2, 15), R.randint(2, 9); s = [a + i * d for i in range(5)]
    return mcq(f"Find the next number: {', '.join(map(str, s[:4]))}, ?", str(s[4]), near(s[4], [1, 2, d]))
def ser_gp():
    a, r = R.randint(1, 4), R.choice([2, 3]); s = [a * r ** i for i in range(5)]
    return mcq(f"Find the next number: {', '.join(map(str, s[:4]))}, ?", str(s[4]), near(s[4], [r, a + 1, 4]))
def ser_sq():
    c = R.choice([0, 1, 2, -1]); s = [i * i + c for i in range(2, 7)]
    return mcq(f"Find the next number: {', '.join(map(str, s[:4]))}, ?", str(s[4]), near(s[4], [1, 2, 3]))
def ser_inc():
    a, d = R.randint(1, 5), R.choice([1, 2]); s = [a]
    for i in range(1, 5): s.append(s[-1] + d * (i + 0) + i)
    return mcq(f"Find the next number: {', '.join(map(str, s[:4]))}, ?", str(s[4]), near(s[4], [1, 2, 3]))
def ser_fib():
    a, b = R.randint(1, 4), R.randint(2, 6); s = [a, b]
    for _ in range(3): s.append(s[-1] + s[-2])
    return mcq(f"Each term is the sum of the previous two. Find the next: {', '.join(map(str, s[:4]))}, ?", str(s[4]), near(s[4], [1, 2, 3]))
SER = [ser_ap, ser_gp, ser_sq, ser_inc, ser_fib]

# ---------- Logical: coding-decoding
WORDS = ["CAT", "DOG", "BAD", "FISH", "TREE", "MOON", "LAMP", "BOOK", "RAIN", "STAR"]
def shift(w, k): return "".join(LETTERS[(LETTERS.index(c) + k) % 26] for c in w)
def cod_shift():
    k = R.choice([1, 2, 3]); w1, w2 = R.sample(WORDS, 2)
    return mcq(f"In a certain code, {w1} is written as {shift(w1, k)}. How is {w2} written in that code?", shift(w2, k), [shift(w2, k + 1), shift(w2, -k), shift(w2, k + 2)])
def cod_sum():
    w = R.choice(WORDS); v = sum(LETTERS.index(c) + 1 for c in w)
    return mcq(f"If A=1, B=2, C=3 and so on, what is the sum of the letter values of the word {w}?", str(v), near(v, [1, 2, 3]))
def cod_rev():
    w = R.choice(WORDS)
    return mcq(f"If the word {w} is written backwards, which letter comes at the 2nd position from the left?", w[::-1][1], [c for c in dict.fromkeys(w) if c != w[::-1][1]] + ["Z", "Q"])
def cod_pos():
    w = R.choice(WORDS); i = R.randint(1, len(w))
    return mcq(f"Which letter is at position {i} from the left in the word {w}?", w[i - 1], [c for c in LETTERS if c not in w][:3])
COD = [cod_shift, cod_shift, cod_sum, cod_rev, cod_pos]

# ---------- Logical: direction sense
DIRS = ["North", "East", "South", "West"]
TRIPLES = [(3, 4, 5), (6, 8, 10), (5, 12, 13), (8, 15, 17), (9, 12, 15)]
def dir_dist():
    a, b, c = R.choice(TRIPLES); n = R.choice([1, 2])
    d1, d2 = R.choice([("north", "east"), ("south", "west"), ("east", "south"), ("west", "north")])
    return mcq(f"A person walks {a * n} m {d1}, then {b * n} m {d2}. How far is the person from the starting point?", f"{c * n} m", [f"{(a + b) * n} m", f"{(c + 2) * n} m", f"{(b - 1) * n} m"])
def dir_turn():
    start = R.randrange(4); turns = [R.choice("LR") for _ in range(R.choice([2, 3]))]; d = start
    for t in turns: d = (d + (1 if t == "R" else -1)) % 4
    steps = ", ".join("right" if t == "R" else "left" for t in turns)
    return mcq(f"A person facing {DIRS[start]} turns {steps}. Which direction is the person facing now?", DIRS[d], [x for x in DIRS if x != DIRS[d]])
def dir_back():
    start = R.randrange(4); k = R.choice([1, 2, 3]); d = (start + 2) % 4
    return mcq(f"A person facing {DIRS[start]} turns around (180 degrees). Which direction is the person facing now?", DIRS[d], [x for x in DIRS if x != DIRS[d]])
DIR = [dir_dist, dir_dist, dir_turn, dir_turn, dir_back]

# ---------- Verbal (hand-written, correct answer first; shuffled below)
VERBAL = {
 "verbal-synonyms": ("Synonyms", [
  ("Choose the word closest in meaning to ABUNDANT", "Plentiful", ["Scarce", "Tiny", "Rare"]),
  ("Choose the word closest in meaning to CANDID", "Frank", ["Secretive", "Rude", "Shy"]),
  ("Choose the word closest in meaning to DILIGENT", "Hardworking", ["Lazy", "Careless", "Clever"]),
  ("Choose the word closest in meaning to ELOQUENT", "Fluent", ["Silent", "Confused", "Angry"]),
  ("Choose the word closest in meaning to FRUGAL", "Thrifty", ["Wasteful", "Generous", "Wealthy"]),
  ("Choose the word closest in meaning to OBSOLETE", "Outdated", ["Modern", "Useful", "Fragile"]),
  ("Choose the word closest in meaning to METICULOUS", "Careful", ["Hasty", "Rude", "Lazy"]),
  ("Choose the word closest in meaning to PRAGMATIC", "Practical", ["Idealistic", "Emotional", "Theoretical"])]),
 "verbal-antonyms": ("Antonyms", [
  ("Choose the word opposite in meaning to BENEVOLENT", "Malicious", ["Kind", "Generous", "Gentle"]),
  ("Choose the word opposite in meaning to EXPAND", "Contract", ["Grow", "Stretch", "Widen"]),
  ("Choose the word opposite in meaning to ANCIENT", "Modern", ["Old", "Historic", "Antique"]),
  ("Choose the word opposite in meaning to RELUCTANT", "Willing", ["Hesitant", "Unwilling", "Slow"]),
  ("Choose the word opposite in meaning to TRANSPARENT", "Opaque", ["Clear", "Thin", "Glassy"]),
  ("Choose the word opposite in meaning to OPTIMISTIC", "Pessimistic", ["Hopeful", "Cheerful", "Confident"]),
  ("Choose the word opposite in meaning to SCARCE", "Plentiful", ["Rare", "Limited", "Tiny"]),
  ("Choose the word opposite in meaning to VICTORY", "Defeat", ["Triumph", "Success", "Win"])]),
 "verbal-grammar": ("Fill in the blanks", [
  ("She ___ to school every day.", "goes", ["go", "going", "gone"]),
  ("Neither of the boys ___ present.", "was", ["were", "are", "have been"]),
  ("I have been living here ___ 2015.", "since", ["for", "from", "by"]),
  ("He is senior ___ me.", "to", ["than", "from", "over"]),
  ("The committee ___ its decision yesterday.", "announced", ["announce", "announcing", "have announced"]),
  ("If I ___ you, I would apply for the job.", "were", ["am", "was", "be"]),
  ("Each of the students ___ a laptop.", "has", ["have", "are", "were"]),
  ("She is good ___ mathematics.", "at", ["in", "on", "with"])]),
}

def build_set(gens, n):
    qs, ans, seen = [], [], set()
    i = 0
    while len(qs) < n:
        q, a = gens[i % len(gens)](); i += 1
        if q["q"] in seen: continue
        seen.add(q["q"]); qs.append(q); ans.append(a)
    return qs, ans

TOPICS = [("quant-percentages", "Percentages", PCT, 10), ("quant-profit-loss", "Profit & Loss", PL, 10), ("quant-time-speed-distance", "Time, Speed & Distance", TSD, 10),
          ("logical-number-series", "Number Series", SER, 10), ("logical-coding-decoding", "Coding-Decoding", COD, 10), ("logical-direction-sense", "Direction Sense", DIR, 10)]
topics, quizzes, pool = [], [], {"quant": [], "logical": [], "verbal": []}
for i, (slug, name, gens, n) in enumerate(TOPICS):
    topics.append(dict(slug=slug, name=name, area="aptitude", sort=100 + i))
    qs, ans = build_set(gens, n)
    quizzes.append(dict(topic=slug, title=f"{name} practice", kind="practice", time_limit_s=600, questions=qs, answer_key=ans))
    pool[slug.split("-")[0]] += list(zip(qs, ans))
for j, (slug, (name, items)) in enumerate(VERBAL.items()):
    topics.append(dict(slug=slug, name=name, area="aptitude", sort=106 + j))
    qs, ans = [], []
    for q, c, ds in items:
        m, a = mcq(q, c, ds); qs.append(m); ans.append(a)
    quizzes.append(dict(topic=slug, title=f"{name} practice", kind="practice", time_limit_s=480, questions=qs, answer_key=ans))
    pool["verbal"] += list(zip(qs, ans))
mock = [x for area in ("quant", "logical", "verbal") for x in R.sample(pool[area], 5)]
quizzes.append(dict(topic=None, title="Full aptitude mock test", kind="mock", time_limit_s=900, questions=[q for q, _ in mock], answer_key=[a for _, a in mock]))

json.dump(dict(topics=topics, quizzes=quizzes), open("content/quizzes.json", "w"), indent=1)
print(len(topics), "topics,", len(quizzes), "quizzes,", sum(len(q["questions"]) for q in quizzes), "questions")
# self-check: every question has 4 distinct options and a valid answer index
for qz in quizzes:
    for q, a in zip(qz["questions"], qz["answer_key"]):
        assert len(set(q["options"])) == 4 and 0 <= a < 4, (qz["title"], q)
