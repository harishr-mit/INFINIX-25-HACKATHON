"""Generates content/problems.json. Expected outputs come from the reference solutions below, never hand-written.
Input format for every problem: line 1 = T, then T cases, token-based. Field kinds: int (1 token), arr (n then n ints), str (1 token).
Output kinds: int | arr (space separated) | str | yesno (solve returns bool, printed YES/NO)."""
import json, random, sys
from collections import Counter

TOPICS = [("arrays", "Arrays"), ("strings", "Strings"), ("hashing", "Hashing"), ("binary-search", "Binary Search"),
          ("dp", "Dynamic Programming"), ("stacks", "Stacks & Queues")]

P = []  # problems
def prob(slug, title, diff, topic, fields, out, stmt, sample, ref, gen):
    P.append(dict(slug=slug, title=title, diff=diff, topic=topic, fields=fields, out=out, stmt=stmt, sample=sample, ref=ref, gen=gen))

R = random.Random(42)
def arr(n, lo=-50, hi=50): return [R.randint(lo, hi) for _ in range(n)]
def sizes(): return [1, 2, 3, 5, 8, 20, 50, 200, 500, 1000]
def word(n, alpha="abcde"): return "".join(R.choice(alpha) for _ in range(n))

# ---------------- Arrays
prob("array-sum", "Sum of Array", "easy", "arrays", ["arr"], "int", "Print the sum of all elements.", ([1, 2, 3, 4],),
     lambda a: sum(a), lambda: [(arr(n),) for n in sizes()])
def second(a): return sorted(set(a))[-2]
prob("second-largest", "Second Largest Element", "easy", "arrays", ["arr"], "int",
     "Return the second largest **distinct** value. The array always has at least 2 distinct values.", ([5, 1, 5, 3],),
     second, lambda: [(R.sample(range(-1000, 1000), max(n, 2)),) for n in sizes()] + [([4, 4, 9, 9, 2],)])
def kadane(a):
    best = cur = a[0]
    for x in a[1:]:
        cur = max(x, cur + x); best = max(best, cur)
    return best
prob("max-subarray", "Maximum Subarray Sum", "medium", "arrays", ["arr"], "int",
     "Return the largest sum of a non-empty contiguous subarray.", ([-2, 1, -3, 4, -1, 2, 1, -5, 4],),
     kadane, lambda: [(arr(n),) for n in sizes()] + [([-3, -1, -2],)])
def rotate(a, k):
    k %= len(a); return a[-k:] + a[:-k] if k else a[:]
prob("rotate-array", "Rotate Array", "medium", "arrays", ["arr", "int"], "arr",
     "Rotate the array to the **right** by `k` steps and print the result.", ([1, 2, 3, 4, 5], 2),
     rotate, lambda: [(arr(n), R.randint(0, 2 * n)) for n in sizes()])

# ---------------- Strings
prob("reverse-string", "Reverse a String", "easy", "strings", ["str"], "str", "Print the string reversed. The string has no spaces.", ("hello",),
     lambda s: s[::-1], lambda: [(word(n, "abcxyz"),) for n in [1, 2, 3, 5, 8, 20, 50, 200]])
prob("palindrome-check", "Palindrome Check", "easy", "strings", ["str"], "yesno", "Print `YES` if the string reads the same both ways, else `NO`.", ("racecar",),
     lambda s: s == s[::-1], lambda: [(w,) for w in ["a", "ab", "aa", "abba", "abcba", "abcd"] + [word(n, "ab") for n in [5, 6, 9]] + [(lambda h: h + h[::-1])(word(10, "abc"))]])
prob("valid-anagram", "Valid Anagram", "easy", "strings", ["str", "str"], "yesno", "Print `YES` if the two strings are anagrams of each other, else `NO`.", ("listen", "silent"),
     lambda a, b: Counter(a) == Counter(b),
     lambda: [("a", "a"), ("ab", "ba"), ("ab", "bb"), ("abc", "ab"), ("listen", "silent"), ("rat", "car")] + [((w := word(n)), "".join(R.sample(w, len(w)))) for n in [10, 30, 100]] + [(word(10), word(10))])
def first_unique(s):
    c = Counter(s)
    for i, ch in enumerate(s):
        if c[ch] == 1: return i
    return -1
prob("first-unique-char", "First Unique Character", "medium", "strings", ["str"], "int", "Print the 0-based index of the first character that appears exactly once, or `-1`.", ("leetcode",),
     first_unique, lambda: [("a",), ("aa",), ("aabb",), ("abcabc",), ("loveleetcode",)] + [(word(n, "abcdefgh"),) for n in [10, 20, 100, 500]])

# ---------------- Hashing
def pair_count(a, t):
    seen = Counter(); c = 0
    for x in a:
        c += seen[t - x]; seen[x] += 1
    return c
prob("pair-sum-count", "Pair Sum Count", "medium", "hashing", ["arr", "int"], "int", "Count pairs of indices `i < j` with `a[i] + a[j] = target`.", ([1, 5, 7, -1, 5], 6),
     pair_count, lambda: [(arr(n, -10, 10), R.randint(-10, 10)) for n in sizes()])
prob("has-duplicate", "Contains Duplicate", "easy", "hashing", ["arr"], "yesno", "Print `YES` if any value appears at least twice, else `NO`.", ([1, 2, 3, 1],),
     lambda a: len(set(a)) != len(a), lambda: [(arr(n, -1000, 1000),) for n in [1, 2, 3, 5, 8]] + [(R.sample(range(-500, 500), n),) for n in [5, 50, 300]] + [([7, 7],)])
def longest_consec(a):
    s = set(a); best = 0
    for x in s:
        if x - 1 not in s:
            y = x
            while y + 1 in s: y += 1
            best = max(best, y - x + 1)
    return best
prob("longest-consecutive", "Longest Consecutive Sequence", "medium", "hashing", ["arr"], "int", "Return the length of the longest run of consecutive integers (in any order) present in the array.", ([100, 4, 200, 1, 3, 2],),
     longest_consec, lambda: [(arr(n, -15, 15),) for n in sizes()])
def sub_k(a, k):
    pre = Counter({0: 1}); s = c = 0
    for x in a:
        s += x; c += pre[s - k]; pre[s] += 1
    return c
prob("subarray-sum-k", "Subarray Sum Equals K", "medium", "hashing", ["arr", "int"], "int", "Count contiguous subarrays whose sum equals `k`. Values can be negative.", ([1, 1, 1], 2),
     sub_k, lambda: [(arr(n, -5, 5), R.randint(-5, 5)) for n in sizes()])

# ---------------- Binary search
def bs(a, t):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        m = (lo + hi) // 2
        if a[m] == t: return m
        lo, hi = (m + 1, hi) if a[m] < t else (lo, m - 1)
    return -1
def sorted_distinct(n): return sorted(R.sample(range(-1000, 1000), n))
def bs_case(n):
    a = sorted_distinct(n); return (a, R.choice(a) if R.random() < .6 else R.randint(-1100, 1100))
prob("binary-search", "Binary Search", "easy", "binary-search", ["arr", "int"], "int", "The array is sorted ascending with distinct values. Print the index of `target`, or `-1`.", ([-1, 0, 3, 5, 9, 12], 9),
     bs, lambda: [bs_case(n) for n in sizes()])
def lower(a, x):
    lo, hi = 0, len(a)
    while lo < hi:
        m = (lo + hi) // 2
        lo, hi = (m + 1, hi) if a[m] < x else (lo, m)
    return lo
prob("lower-bound", "Lower Bound", "medium", "binary-search", ["arr", "int"], "int", "The array is sorted ascending (duplicates allowed). Print the first index `i` with `a[i] >= x`, or `n` if none.", ([1, 2, 2, 4, 6], 2),
     lower, lambda: [(sorted(arr(n, -20, 20)), R.randint(-25, 25)) for n in sizes()])
def min_rot(a): return min(a)
def rot_case(n):
    a = sorted_distinct(n); k = R.randint(0, n - 1); return (a[k:] + a[:k],)
prob("min-rotated", "Minimum in Rotated Array", "medium", "binary-search", ["arr"], "int", "A sorted array with distinct values was rotated at an unknown pivot. Print its minimum (aim for O(log n)).", ([4, 5, 6, 7, 0, 1, 2],),
     min_rot, lambda: [rot_case(n) for n in sizes()])

# ---------------- DP
def stairs(n):
    a, b = 1, 1
    for _ in range(n): a, b = b, a + b
    return a
prob("climbing-stairs", "Climbing Stairs", "easy", "dp", ["int"], "int", "You climb 1 or 2 steps at a time. Print the number of distinct ways to climb `n` steps (1 ≤ n ≤ 80).", (5,),
     stairs, lambda: [(n,) for n in [1, 2, 3, 4, 5, 10, 20, 40, 60, 80]])
def rob(a):
    p = c = 0
    for x in a: p, c = c, max(c, p + x)
    return c
prob("house-robber", "House Robber", "medium", "dp", ["arr"], "int", "Each element is the money in a house; you cannot rob two adjacent houses. Print the maximum you can rob.", ([2, 7, 9, 3, 1],),
     rob, lambda: [(arr(n, 0, 100),) for n in sizes()])
def lis(a):
    import bisect
    t = []
    for x in a:
        i = bisect.bisect_left(t, x)
        if i == len(t): t.append(x)
        else: t[i] = x
    return len(t)
prob("lis", "Longest Increasing Subsequence", "medium", "dp", ["arr"], "int", "Print the length of the longest **strictly** increasing subsequence.", ([10, 9, 2, 5, 3, 7, 101, 18],),
     lis, lambda: [(arr(n, -100, 100),) for n in sizes()])
def coin(coins, amt):
    INF = 10**9; d = [0] + [INF] * amt
    for i in range(1, amt + 1):
        for c in coins:
            if c <= i: d[i] = min(d[i], d[i - c] + 1)
    return d[amt] if d[amt] < INF else -1
prob("coin-change", "Coin Change", "medium", "dp", ["arr", "int"], "int", "Given coin denominations (unlimited supply) and an amount, print the fewest coins needed, or `-1` if impossible.", ([1, 2, 5], 11),
     coin, lambda: [(R.sample(range(1, 30), R.randint(1, 5)), R.randint(0, 300)) for _ in range(8)] + [([2], 3), ([5, 10], 7)])
def knap(w, v, cap):
    d = [0] * (cap + 1)
    for wi, vi in zip(w, v):
        for c in range(cap, wi - 1, -1): d[c] = max(d[c], d[c - wi] + vi)
    return d[cap]
def knap_case(n):
    return ([R.randint(1, 20) for _ in range(n)], [R.randint(1, 50) for _ in range(n)], R.randint(1, 100))
prob("knapsack", "0/1 Knapsack", "hard", "dp", ["arr", "arr", "int"], "int", "Given item weights, item values and a capacity, print the maximum total value (each item used at most once).", ([1, 3, 4, 5], [1, 4, 5, 7], 7),
     knap, lambda: [knap_case(n) for n in [1, 2, 3, 5, 8, 15, 30, 50]])

# ---------------- Stacks & queues
def balanced(s):
    st = []; m = {")": "(", "]": "[", "}": "{"}
    for ch in s:
        if ch in "([{": st.append(ch)
        elif not st or st.pop() != m[ch]: return False
    return not st
def br_case(n):
    s = []
    for _ in range(n):
        o = R.choice("([{"); s += [o]
    c = {"(": ")", "[": "]", "{": "}"}
    good = "".join(x + c[x] for x in s)
    return (good if R.random() < .5 else good[:-1] + R.choice(")]}"),)
prob("balanced-brackets", "Balanced Brackets", "easy", "stacks", ["str"], "yesno", "The string contains only `()[]{}`. Print `YES` if the brackets are balanced, else `NO`.", ("{[()]}",),
     balanced, lambda: [("()",), ("(]",), ("(",), (")(",), ("{[()]}",)] + [br_case(n) for n in [3, 10, 50, 100]])
def next_greater(a):
    res = [-1] * len(a); st = []
    for i, x in enumerate(a):
        while st and a[st[-1]] < x: res[st.pop()] = x
        st.append(i)
    return res
prob("next-greater", "Next Greater Element", "medium", "stacks", ["arr"], "arr", "For each element print the next element to its right that is strictly greater, or `-1`.", ([4, 5, 2, 25],),
     next_greater, lambda: [(arr(n, -20, 20),) for n in sizes()])
def daily(a):
    res = [0] * len(a); st = []
    for i, x in enumerate(a):
        while st and a[st[-1]] < x: j = st.pop(); res[j] = i - j
        st.append(i)
    return res
prob("daily-temperatures", "Daily Temperatures", "medium", "stacks", ["arr"], "arr", "For each day print how many days until a warmer temperature, or `0` if none.", ([73, 74, 75, 71, 69, 72, 76, 73],),
     daily, lambda: [(arr(n, 30, 100),) for n in sizes()])
def hist(h):
    st = []; best = 0; h = h + [0]
    for i, x in enumerate(h):
        s = i
        while st and st[-1][1] >= x:
            s, hh = st.pop(); best = max(best, hh * (i - s))
        st.append((s, x))
    return best
prob("largest-rectangle", "Largest Rectangle in Histogram", "hard", "stacks", ["arr"], "int", "Given bar heights (width 1 each), print the area of the largest rectangle.", ([2, 1, 5, 6, 2, 3],),
     hist, lambda: [(arr(n, 0, 30),) for n in sizes()])

# ---------------- formatting / starter code
def fmt_in(fields, args):
    lines = []
    for k, v in zip(fields, args):
        lines.append(str(len(v)) + "\n" + " ".join(map(str, v)) if k == "arr" else str(v))
    return "\n".join(lines)
def fmt_out(kind, r):
    if kind == "arr": return " ".join(map(str, r))
    if kind == "yesno": return "YES" if r else "NO"
    return str(r)

NAMES = "abcdefgh"
def py(fields, out):
    ps = list(NAMES[:len(fields)]); body = []
    for k, n in zip(fields, ps):
        body += {"arr": [f"    n = int(data[p]); p += 1", f"    {n} = [int(x) for x in data[p:p+n]]; p += n"],
                 "int": [f"    {n} = int(data[p]); p += 1"], "str": [f"    {n} = data[p]; p += 1"]}[k]
    pr = {"arr": "print(*res)", "yesno": 'print("YES" if res else "NO")'}.get(out, "print(res)")
    return f"""import sys

def solve({', '.join(ps)}):
    # write your logic here and return the answer
    pass

data = sys.stdin.read().split()
p = 0
t = int(data[p]); p += 1
for _ in range(t):
{chr(10).join(body)}
    res = solve({', '.join(ps)})
    {pr}
"""
def js(fields, out):
    ps = list(NAMES[:len(fields)]); body = []
    for k, n in zip(fields, ps):
        body += {"arr": ["    n = +d[p++];", f"    const {n} = d.slice(p, p + n).map(Number); p += n;"],
                 "int": [f"    const {n} = +d[p++];"], "str": [f"    const {n} = d[p++];"]}[k]
    pr = {"arr": "out.push(res.join(' '));", "yesno": "out.push(res ? 'YES' : 'NO');"}.get(out, "out.push(String(res));")
    return f"""function solve({', '.join(ps)}) {{
  // write your logic here and return the answer
}}

const d = require('fs').readFileSync(0, 'utf8').split(/\\s+/).filter(Boolean);
let p = 0, n;
const t = +d[p++];
const out = [];
for (let i = 0; i < t; i++) {{
{chr(10).join(body)}
    const res = solve({', '.join(ps)});
    {pr}
}}
console.log(out.join('\\n'));
"""
JT = {"arr": "long[]", "int": "long", "str": "String"}
JR = {"arr": "long[]", "int": "long", "str": "String", "yesno": "boolean"}
def java(fields, out):
    ps = list(NAMES[:len(fields)]); body = []
    body = []; idx = 0
    for k, n in zip(fields, ps):
        if k == "arr":
            body += [f"            int n{n} = sc.nextInt();", f"            long[] {n} = new long[n{n}];", f"            for (int i = 0; i < n{n}; i++) {n}[i] = sc.nextLong();"]
        elif k == "int": body += [f"            long {n} = sc.nextLong();"]
        else: body += [f"            String {n} = sc.next();"]
    pr = {"arr": '''            StringBuilder s = new StringBuilder();
            for (int i = 0; i < res.length; i++) { if (i > 0) s.append(' '); s.append(res[i]); }
            sb.append(s).append('\\n');''', "yesno": "            sb.append(res ? \"YES\" : \"NO\").append('\\n');"}.get(out, "            sb.append(res).append('\\n');")
    args = ", ".join(f"{JT[k]} {n}" for k, n in zip(fields, ps))
    rv = "null" if JR[out] in ("long[]", "String") else ("false" if out == "yesno" else "0")
    return f"""import java.util.*;

public class Main {{
    static {JR[out]} solve({args}) {{
        // write your logic here and return the answer
        return {rv};
    }}

    public static void main(String[] args) {{
        Scanner sc = new Scanner(System.in);
        int t = sc.nextInt();
        StringBuilder sb = new StringBuilder();
        while (t-- > 0) {{
{chr(10).join(body)}
            {JR[out]} res = solve({', '.join(ps)});
{pr}
        }}
        System.out.print(sb);
    }}
}}
"""
CT = {"arr": "vector<long long>", "int": "long long", "str": "string"}
CR = {"arr": "vector<long long>", "int": "long long", "str": "string", "yesno": "bool"}
def cpp(fields, out):
    ps = list(NAMES[:len(fields)]); body = []
    for k, n in zip(fields, ps):
        if k == "arr": body += [f"        int n{n}; cin >> n{n};", f"        vector<long long> {n}(n{n});", f"        for (auto &x : {n}) cin >> x;"]
        elif k == "int": body += [f"        long long {n}; cin >> {n};"]
        else: body += [f"        string {n}; cin >> {n};"]
    pr = {"arr": "        for (size_t i = 0; i < res.size(); i++) cout << (i ? \" \" : \"\") << res[i];\n        cout << \"\\n\";",
          "yesno": '        cout << (res ? "YES" : "NO") << "\\n";'}.get(out, '        cout << res << "\\n";')
    args = ", ".join(f"{CT[k]} {n}" for k, n in zip(fields, ps))
    rv = {"arr": "return {};", "str": 'return "";', "int": "return 0;", "yesno": "return false;"}[out]
    return f"""#include <bits/stdc++.h>
using namespace std;

{CR[out]} solve({args}) {{
    // write your logic here and return the answer
    {rv}
}}

int main() {{
    int t; cin >> t;
    while (t--) {{
{chr(10).join(body)}
        {CR[out]} res = solve({', '.join(ps)});
{pr}
    }}
    return 0;
}}
"""

FMT = {"int": "an integer", "arr": "`n`, then `n` integers", "str": "a string (no spaces)"}
def build():
    topics = [dict(slug=s, name=n, area="dsa", sort=i) for i, (s, n) in enumerate(TOPICS)]
    step = Counter(); problems = []
    order = {"easy": 0, "medium": 1, "hard": 2}
    for pr in sorted(P, key=lambda p: ([t for t, _ in TOPICS].index(p["topic"]), order[p["diff"]])):
        step[pr["topic"]] += 1
        sample_in = "1\n" + fmt_in(pr["fields"], pr["sample"])
        sample_out = fmt_out(pr["out"], pr["ref"](*pr["sample"]))
        cases = pr["gen"]()
        tests = [dict(input=fmt_in(pr["fields"], c), expected_output=fmt_out(pr["out"], pr["ref"](*c))) for c in cases]
        inp = "; ".join(FMT[k] for k in pr["fields"])
        stmt = (f"{pr['stmt']}\n\n**Input** — first line `T` (number of test cases). Each test case: {inp}, each on its own line(s).\n\n"
                f"**Output** — one line per test case.\n\n"
                "*The starter code already reads the input and prints the output. Write the logic in `solve` and return the answer.*")
        problems.append(dict(slug=pr["slug"], title=pr["title"], difficulty=pr["diff"], topic=pr["topic"], roadmap_step=step[pr["topic"]],
                             statement_md=stmt, sample_input=sample_in, sample_output=sample_out,
                             starter_code=dict(python=py(pr["fields"], pr["out"]), javascript=js(pr["fields"], pr["out"]), java=java(pr["fields"], pr["out"]), cpp=cpp(pr["fields"], pr["out"])),
                             tests=tests))
    return dict(topics=topics, problems=problems)

if __name__ == "__main__":
    data = build()
    json.dump(data, open("content/problems.json", "w"), indent=1)
    print(len(data["problems"]), "problems,", sum(len(p["tests"]) for p in data["problems"]), "tests")
