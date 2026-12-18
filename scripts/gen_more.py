"""Adds ~80 LeetCode-style problems on top of gen_content.py and writes content/problems.json. Run from repo root: python scripts/gen_more.py
Expected outputs always come from the reference solutions here. Same stdin format as gen_content (T cases; int | arr | str)."""
import json, math, bisect
from collections import Counter
import gen_content as g
from gen_content import prob, R, arr, sizes, word

g.TOPICS += [("two-pointers", "Two Pointers"), ("sliding-window", "Sliding Window"), ("greedy", "Greedy"), ("math", "Math & Bit Manipulation"), ("intervals", "Sorting & Intervals")]
SM = [1, 2, 3, 5, 8, 20, 50, 120]
MOD = 10**9 + 7
def A(lo=-50, hi=50, S=None): return lambda: [(arr(n, lo, hi),) for n in (S or sizes())]
def AK(lo, hi, kf, S=None): return lambda: [(arr(n, lo, hi), kf(n)) for n in (S or sizes())]
def W(al="abc", S=None): return lambda: [(word(n, al),) for n in (S or sizes())]
def sorted_arr(n, lo=-30, hi=30): return sorted(arr(n, lo, hi))
def distinct(n, lo=-1000, hi=1000): return R.sample(range(lo, hi), n)

# ================= Arrays
prob("move-zeroes", "Move Zeroes", "easy", "arrays", ["arr"], "arr", "Move all `0`s to the end while keeping the order of the other elements. Print the array.", ([0, 1, 0, 3, 12],),
     lambda a: [x for x in a if x] + [0] * a.count(0), A(-3, 3))
prob("remove-duplicates-sorted", "Remove Duplicates from Sorted Array", "easy", "arrays", ["arr"], "arr", "The array is sorted. Print it with duplicates removed (keep one of each, order preserved).", ([1, 1, 2, 2, 3],),
     lambda a: sorted(set(a)), lambda: [(sorted_arr(n),) for n in sizes()])
def stock(a):
    lo, best = a[0], 0
    for x in a: lo = min(lo, x); best = max(best, x - lo)
    return best
prob("best-time-to-buy-sell-stock", "Best Time to Buy and Sell Stock", "easy", "arrays", ["arr"], "int", "`a[i]` is the price on day `i`. Buy once and sell later once; print the maximum profit (`0` if none).", ([7, 1, 5, 3, 6, 4],), stock, A(1, 100))
prob("merge-sorted-arrays", "Merge Two Sorted Arrays", "easy", "arrays", ["arr", "arr"], "arr", "Both arrays are sorted. Print them merged into one sorted array.", ([1, 3, 5], [2, 4, 6]),
     lambda a, b: sorted(a + b), lambda: [(sorted_arr(n), sorted_arr(max(1, n // 2 + 1))) for n in sizes()])
def pes(a):
    n = len(a); res = [1] * n; p = 1
    for i in range(n): res[i] = p; p *= a[i]
    p = 1
    for i in range(n - 1, -1, -1): res[i] *= p; p *= a[i]
    return res
prob("product-except-self", "Product of Array Except Self", "medium", "arrays", ["arr"], "arr", "Print an array where element `i` is the product of all elements except `a[i]`. Do it without division.", ([1, 2, 3, 4],), pes, A(-3, 3, [1, 2, 3, 5, 8, 12, 15]))
def maxprod(a):
    hi = lo = best = a[0]
    for x in a[1:]:
        c = (x, hi * x, lo * x); hi, lo = max(c), min(c); best = max(best, hi)
    return best
prob("max-product-subarray", "Maximum Product Subarray", "medium", "arrays", ["arr"], "int", "Return the largest product of a non-empty contiguous subarray.", ([2, 3, -2, 4],), maxprod, A(-3, 3, [1, 2, 3, 5, 8, 12, 18]))
def miss_case(n):
    a = list(range(n + 1)); a.pop(R.randrange(n + 1)); R.shuffle(a); return (a,)
prob("missing-number", "Missing Number", "easy", "arrays", ["arr"], "int", "The array holds `n` distinct numbers taken from `0..n`. Print the one missing number.", ([3, 0, 1],), lambda a: len(a) * (len(a) + 1) // 2 - sum(a), lambda: [miss_case(n) for n in sizes()])
def next_perm(a):
    a = a[:]; i = len(a) - 2
    while i >= 0 and a[i] >= a[i + 1]: i -= 1
    if i >= 0:
        j = len(a) - 1
        while a[j] <= a[i]: j -= 1
        a[i], a[j] = a[j], a[i]
    a[i + 1:] = reversed(a[i + 1:]); return a
prob("next-permutation", "Next Permutation", "medium", "arrays", ["arr"], "arr", "Print the next lexicographically greater permutation of the array; if it is the last one, print the smallest (sorted ascending).", ([1, 2, 3],), next_perm, A(0, 5))
prob("sort-colors", "Sort Colors", "medium", "arrays", ["arr"], "arr", "The array has only `0`, `1` and `2`. Sort it in one pass without a library sort.", ([2, 0, 2, 1, 1, 0],), sorted, A(0, 2))
def circ(a):
    def kad(b, f):
        best = cur = b[0]
        for x in b[1:]: cur = f(x, cur + x); best = f(best, cur)
        return best
    mx = kad(a, max); tot = sum(a)
    return mx if mx < 0 else max(mx, tot - kad(a, min))
prob("max-sum-circular-subarray", "Maximum Sum Circular Subarray", "medium", "arrays", ["arr"], "int", "The array is circular. Return the largest sum of a non-empty subarray (it may wrap around the end).", ([5, -3, 5],), circ, A())

# ================= Hashing
def two_sum(a, t):
    seen = {}
    for j, x in enumerate(a):
        if t - x in seen: return [seen[t - x], j]
        seen[x] = j
def ts_case(n):
    a = distinct(n); i, j = sorted(R.sample(range(n), 2)); return (a, a[i] + a[j])
prob("two-sum", "Two Sum", "easy", "hashing", ["arr", "int"], "arr", "All values are distinct and exactly one pair sums to the target. Print the two **0-based** indices `i j` with `i < j`.", ([2, 7, 11, 15], 9), two_sum, lambda: [ts_case(n) for n in sizes()[1:]])
def majority(a): return Counter(a).most_common(1)[0][0]
def maj_case(n):
    n |= 1; v = R.randint(-9, 9); a = [v] * (n // 2 + 1) + arr(n // 2, -9, 9); R.shuffle(a); return (a,)
prob("majority-element", "Majority Element", "easy", "hashing", ["arr"], "int", "One value appears more than `n/2` times. Print it.", ([2, 2, 1, 1, 2],), majority, lambda: [maj_case(n) for n in sizes()])
def topk(a, k): return [x for x, _ in sorted(Counter(a).items(), key=lambda p: (-p[1], p[0]))[:k]]
prob("top-k-frequent", "Top K Frequent Elements", "medium", "hashing", ["arr", "int"], "arr", "Print the `k` most frequent values, most frequent first. Break ties by the **smaller value first**.", ([1, 1, 1, 2, 2, 3], 2), topk,
     lambda: [(a, R.randint(1, len(set(a)))) for a in [arr(n, -6, 6) for n in sizes()]])
def sub_div(a, k):
    c = Counter({0: 1}); s = res = 0
    for x in a: s = (s + x) % k; res += c[s]; c[s] += 1
    return res
prob("subarray-sums-divisible-by-k", "Subarray Sums Divisible by K", "medium", "hashing", ["arr", "int"], "int", "Count the non-empty contiguous subarrays whose sum is divisible by `k`.", ([4, 5, 0, -2, -3, 1], 5), sub_div, AK(-20, 20, lambda n: R.randint(2, 9)))
def contig(a):
    first = {0: -1}; s = best = 0
    for i, x in enumerate(a):
        s += 1 if x else -1
        if s in first: best = max(best, i - first[s])
        else: first[s] = i
    return best
prob("contiguous-array", "Contiguous Array", "medium", "hashing", ["arr"], "int", "The array has only `0` and `1`. Print the length of the longest subarray with equally many `0`s and `1`s.", ([0, 1, 0],), contig, A(0, 1))
def isomorphic(s, t):
    return len(set(zip(s, t))) == len(set(s)) == len(set(t))
def iso_case(n):
    s = word(n, "abc"); m = dict(zip("abc", R.sample("xyz", 3)))
    t = "".join(m[c] for c in s) if R.random() < .5 else word(n, "xyz"); return (s, t)
prob("isomorphic-strings", "Isomorphic Strings", "easy", "hashing", ["str", "str"], "yesno", "Two equal-length strings are isomorphic if the characters of the first can be replaced one-to-one to get the second. Print `YES` or `NO`.", ("egg", "add"), isomorphic, lambda: [iso_case(n) for n in sizes()])

# ================= Two pointers
def ts_sorted(a, t):
    i, j = 0, len(a) - 1
    while i < j:
        s = a[i] + a[j]
        if s == t: return [i + 1, j + 1]
        if s < t: i += 1
        else: j -= 1
def tss_case(n):
    a = sorted(distinct(n)); i, j = sorted(R.sample(range(n), 2)); return (a, a[i] + a[j])
prob("two-sum-ii-sorted", "Two Sum II - Sorted Array", "medium", "two-pointers", ["arr", "int"], "arr", "The array is sorted with distinct values; exactly one pair sums to the target. Print the **1-based** indices `i j` (`i < j`).", ([2, 7, 11, 15], 9), ts_sorted, lambda: [tss_case(n) for n in sizes()[1:]])
def water(h):
    i, j, best = 0, len(h) - 1, 0
    while i < j:
        best = max(best, min(h[i], h[j]) * (j - i))
        if h[i] < h[j]: i += 1
        else: j -= 1
    return best
prob("container-with-most-water", "Container With Most Water", "medium", "two-pointers", ["arr"], "int", "`h[i]` are vertical lines. Pick two lines that, with the x-axis, hold the most water; print that area.", ([1, 8, 6, 2, 5, 4, 8, 3, 7],), water, A(0, 100, sizes()[1:]))
def three_sum(a):
    a = sorted(a); res = 0
    for i in range(len(a) - 2):
        if i and a[i] == a[i - 1]: continue
        l, r = i + 1, len(a) - 1
        while l < r:
            s = a[i] + a[l] + a[r]
            if s < 0: l += 1
            elif s > 0: r -= 1
            else:
                res += 1; l += 1
                while l < r and a[l] == a[l - 1]: l += 1
    return res
prob("three-sum", "3Sum (count)", "medium", "two-pointers", ["arr"], "int", "Count the **unique** triplets of values (by value, not index) that sum to `0`.", ([-1, 0, 1, 2, -1, -4],), three_sum, A(-10, 10, SM))
def rain(h):
    l, r, lm, rm, t = 0, len(h) - 1, 0, 0, 0
    while l < r:
        if h[l] < h[r]: lm = max(lm, h[l]); t += lm - h[l]; l += 1
        else: rm = max(rm, h[r]); t += rm - h[r]; r -= 1
    return t
prob("trapping-rain-water", "Trapping Rain Water", "hard", "two-pointers", ["arr"], "int", "Given elevation heights (width 1 each), print how much water is trapped after raining.", ([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],), rain, A(0, 10))
def vp2(s):
    i, j = 0, len(s) - 1
    while i < j:
        if s[i] != s[j]:
            a, b = s[i + 1:j + 1], s[i:j]
            return a == a[::-1] or b == b[::-1]
        i += 1; j -= 1
    return True
def vp2_case(n):
    h = word(max(n // 2, 1), "ab"); s = h + h[::-1]
    r = R.random()
    if r < .4: i = R.randrange(len(s) + 1); s = s[:i] + R.choice("ab") + s[i:]
    elif r < .7: i = R.randrange(len(s)); s = s[:i] + R.choice("ab") + s[i + 1:]
    return (s,)
prob("valid-palindrome-ii", "Valid Palindrome II", "easy", "two-pointers", ["str"], "yesno", "Print `YES` if the string can become a palindrome after deleting **at most one** character, else `NO`.", ("abca",), vp2, lambda: [vp2_case(n) for n in sizes()])
def is_sub(s, t):
    it = iter(t); return all(c in it for c in s)
def sub_case(n):
    t = word(n, "abc"); s = "".join(c for c in t if R.random() < .5) or "a"
    return (s, t) if R.random() < .6 else (word(max(1, n // 3), "abc"), t)
prob("is-subsequence", "Is Subsequence", "easy", "two-pointers", ["str", "str"], "yesno", "Print `YES` if the first string is a subsequence of the second, else `NO`.", ("abc", "ahbgdc"), is_sub, lambda: [sub_case(n) for n in sizes()])

# ================= Sliding window
def lsnr(s):
    last, l, best = {}, 0, 0
    for i, c in enumerate(s):
        if last.get(c, -1) >= l: l = last[c] + 1
        last[c] = i; best = max(best, i - l + 1)
    return best
prob("longest-substring-without-repeating", "Longest Substring Without Repeating Characters", "medium", "sliding-window", ["str"], "int", "Print the length of the longest substring with all distinct characters.", ("abcabcbb",), lsnr, W("abcde"))
def char_rep(s, k):
    cnt, l, mx, best = Counter(), 0, 0, 0
    for r, c in enumerate(s):
        cnt[c] += 1; mx = max(mx, cnt[c])
        while r - l + 1 - mx > k: cnt[s[l]] -= 1; l += 1
        best = max(best, r - l + 1)
    return best
prob("longest-repeating-character-replacement", "Longest Repeating Character Replacement", "medium", "sliding-window", ["str", "int"], "int", "You may replace at most `k` characters. Print the length of the longest substring of one repeated letter you can obtain.", ("AABABBA", 1), char_rep,
     lambda: [(word(n, "ABC"), R.randint(0, 4)) for n in sizes()])
def perm_in(a, b):
    n = len(a)
    return any(Counter(b[i:i + n]) == Counter(a) for i in range(len(b) - n + 1))
prob("permutation-in-string", "Permutation in String", "medium", "sliding-window", ["str", "str"], "yesno", "Print `YES` if the second string contains a permutation of the first as a substring, else `NO`.", ("ab", "eidbaooo"),
     perm_in, lambda: [(word(max(1, n // 4), "abc"), word(n, "abc")) for n in SM])
def min_win(s, t):
    need = Counter(t); best = 0
    for i in range(len(s)):
        c = Counter()
        for j in range(i, len(s)):
            c[s[j]] += 1
            if all(c[k] >= v for k, v in need.items()):
                if best == 0 or j - i + 1 < best: best = j - i + 1
                break
    return best
prob("minimum-window-substring", "Minimum Window Substring", "hard", "sliding-window", ["str", "str"], "int", "Print the length of the shortest substring of `s` containing every character of `t` (with multiplicity), or `0` if none.", ("ADOBECODEBANC", "ABC"),
     min_win, lambda: [(word(n, "abcd"), word(max(1, n // 5), "abcd")) for n in SM])
def slide_max(a, k): return [max(a[i:i + k]) for i in range(len(a) - k + 1)]
prob("sliding-window-maximum", "Sliding Window Maximum", "hard", "sliding-window", ["arr", "int"], "arr", "Print the maximum of every window of size `k` as it slides from left to right.", ([1, 3, -1, -3, 5, 3, 6, 7], 3), slide_max,
     lambda: [(a, R.randint(1, len(a))) for a in [arr(n) for n in sizes()]])
def min_sub(a, t):
    best = 0
    for i in range(len(a)):
        s = 0
        for j in range(i, len(a)):
            s += a[j]
            if s >= t: best = j - i + 1 if not best else min(best, j - i + 1); break
    return best
prob("minimum-size-subarray-sum", "Minimum Size Subarray Sum", "medium", "sliding-window", ["arr", "int"], "int", "All numbers are positive. Print the length of the shortest subarray with sum `>= target`, or `0` if none.", ([2, 3, 1, 2, 4, 3], 7), min_sub,
     lambda: [(a, R.randint(1, sum(a) + 5)) for a in [arr(n, 1, 20) for n in sizes()]])
def ones3(a, k):
    l = z = best = 0
    for r, x in enumerate(a):
        z += x == 0
        while z > k: z -= a[l] == 0; l += 1
        best = max(best, r - l + 1)
    return best
prob("max-consecutive-ones-iii", "Max Consecutive Ones III", "medium", "sliding-window", ["arr", "int"], "int", "The array has `0`s and `1`s. You may flip at most `k` zeros. Print the longest run of `1`s possible.", ([1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2), ones3, AK(0, 1, lambda n: R.randint(0, 4)))
def fruit(a):
    c, l, best = Counter(), 0, 0
    for r, x in enumerate(a):
        c[x] += 1
        while len(c) > 2:
            c[a[l]] -= 1
            if not c[a[l]]: del c[a[l]]
            l += 1
        best = max(best, r - l + 1)
    return best
prob("fruit-into-baskets", "Fruit Into Baskets", "medium", "sliding-window", ["arr"], "int", "`a[i]` is a fruit type. With two baskets (one type each), print the longest run of consecutive trees you can pick from.", ([1, 2, 3, 2, 2],), fruit, A(0, 4))

# ================= Greedy
prob("best-time-to-buy-sell-stock-ii", "Best Time to Buy and Sell Stock II", "medium", "greedy", ["arr"], "int", "You may buy and sell many times (one share at a time). Print the maximum total profit.", ([7, 1, 5, 3, 6, 4],),
     lambda a: sum(max(0, a[i] - a[i - 1]) for i in range(1, len(a))), A(1, 100))
def jump(a):
    far = 0
    for i, x in enumerate(a):
        if i > far: return False
        far = max(far, i + x)
    return True
prob("jump-game", "Jump Game", "medium", "greedy", ["arr"], "yesno", "`a[i]` is the maximum jump length from index `i`. Print `YES` if you can reach the last index from index `0`.", ([2, 3, 1, 1, 4],), jump, A(0, 3))
def jump2(a):
    jumps = end = far = 0
    for i in range(len(a) - 1):
        far = max(far, i + a[i])
        if i == end: jumps += 1; end = far
    return jumps
prob("jump-game-ii", "Jump Game II", "medium", "greedy", ["arr"], "int", "The last index is always reachable. Print the minimum number of jumps to get there.", ([2, 3, 1, 1, 4],), jump2, A(1, 4))
def gas(g_, c):
    n = len(g_)
    for s in range(n):
        t = 0
        for k in range(n):
            t += g_[(s + k) % n] - c[(s + k) % n]
            if t < 0: break
        else: return s
    return -1
prob("gas-station", "Gas Station", "medium", "greedy", ["arr", "arr"], "int", "Stations are on a circle: `gas[i]` is the fuel at station `i`, `cost[i]` the fuel to reach `i+1`. Print the **smallest** start index that completes the circuit, or `-1`.", ([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]), gas,
     lambda: [(arr(n, 0, 5), arr(n, 0, 5)) for n in SM])
def candy(r):
    n = len(r); c = [1] * n
    for i in range(1, n):
        if r[i] > r[i - 1]: c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):
        if r[i] > r[i + 1]: c[i] = max(c[i], c[i + 1] + 1)
    return sum(c)
prob("candy", "Candy", "hard", "greedy", ["arr"], "int", "Every child gets at least one candy, and a child with a higher rating than a neighbour gets more than that neighbour. Print the minimum total candies.", ([1, 0, 2],), candy, A(0, 20))
def cookies(g_, s):
    g_, s = sorted(g_), sorted(s); i = 0
    for x in s:
        if i < len(g_) and g_[i] <= x: i += 1
    return i
prob("assign-cookies", "Assign Cookies", "easy", "greedy", ["arr", "arr"], "int", "First array: each child's greed; second: cookie sizes. A child is content with a cookie `>=` their greed (one cookie each). Print the max content children.", ([1, 2, 3], [1, 1]), cookies, lambda: [(arr(n, 1, 10), arr(max(1, n // 2 + R.randint(0, 2)), 1, 10)) for n in sizes()])
def lemon(b):
    f = t = 0
    for x in b:
        if x == 5: f += 1
        elif x == 10:
            if not f: return False
            f -= 1; t += 1
        else:
            if t and f: t -= 1; f -= 1
            elif f >= 3: f -= 3
            else: return False
    return True
prob("lemonade-change", "Lemonade Change", "easy", "greedy", ["arr"], "yesno", "Each lemonade costs `5`; customers pay `5`, `10` or `20` in order. Print `YES` if you can give correct change to everyone (start with no change).", ([5, 5, 5, 10, 20],), lemon, lambda: [([R.choice([5, 5, 5, 10, 20]) for _ in range(n)],) for n in sizes()])
def flowers(a, n):
    a = [0] + a + [0]; c = 0
    for i in range(1, len(a) - 1):
        if a[i - 1] == a[i] == a[i + 1] == 0: a[i] = 1; c += 1
    return c >= n
def fl_case(n):
    a = [0] * n
    for i in range(n):
        if R.random() < .3 and (i == 0 or a[i - 1] == 0): a[i] = 1
    return (a, R.randint(0, max(1, n // 2)))
prob("can-place-flowers", "Can Place Flowers", "easy", "greedy", ["arr", "int"], "yesno", "`1` = planted, `0` = empty; no two flowers may be adjacent. Print `YES` if `n` more flowers can be planted.", ([1, 0, 0, 0, 1], 1), flowers, lambda: [fl_case(n) for n in sizes()])
def rm_k(s, k):
    st = []
    for c in s:
        while k and st and st[-1] > c: st.pop(); k -= 1
        st.append(c)
    if k: st = st[:-k]
    return "".join(st).lstrip("0") or "0"
prob("remove-k-digits", "Remove K Digits", "medium", "greedy", ["str", "int"], "str", "Remove exactly `k` digits from the number string to make the smallest possible number. Print it without leading zeros (`0` if empty).", ("1432219", 3), rm_k,
     lambda: [(word(n, "0123456789"), R.randint(0, n)) for n in sizes()])

# ================= Math & bits
def single(a):
    r = 0
    for x in a: r ^= x
    return r
def single_case(n):
    v = distinct(n // 2 + 1, -1000, 1000); a = v[:-1] * 2 + [v[-1]]; R.shuffle(a); return (a,)
prob("single-number", "Single Number", "easy", "math", ["arr"], "int", "Every value appears twice except one. Print the one that appears once.", ([4, 1, 2, 1, 2],), single, lambda: [single_case(n) for n in sizes()])
prob("count-primes", "Count Primes", "medium", "math", ["int"], "int", "Print the number of primes **strictly less than** `n`.", (10,),
     lambda n: sum(all(i % d for d in range(2, int(i ** .5) + 1)) for i in range(2, n)), lambda: [(n,) for n in [0, 1, 2, 3, 10, 30, 100, 1000, 5000, 10000]])
prob("power-of-two", "Power of Two", "easy", "math", ["int"], "yesno", "Print `YES` if `n` is a power of two, else `NO`.", (16,), lambda n: n > 0 and n & (n - 1) == 0, lambda: [(n,) for n in [1, 2, 3, 4, 6, 8, 16, 31, 32, 64, 100, 1024, 4096, 65536, 2 ** 30, 0, -4]])
prob("number-of-1-bits", "Number of 1 Bits", "easy", "math", ["int"], "int", "Print the number of `1` bits in the binary form of `n` (`n >= 0`).", (11,), lambda n: bin(n).count("1"), lambda: [(n,) for n in [0, 1, 2, 7, 11, 255, 1023, 2 ** 31 - 1, 123456789]])
def rev_int(n):
    r = int(str(abs(n))[::-1]) * (1 if n >= 0 else -1)
    return r if -2 ** 31 <= r < 2 ** 31 else 0
prob("reverse-integer", "Reverse Integer", "medium", "math", ["int"], "int", "Print the digits of `n` reversed (keep the sign). If the result leaves the signed 32-bit range, print `0`.", (-123,), rev_int,
     lambda: [(n,) for n in [123, -123, 120, 0, 7, 100, 900000, 1534236469, -2147483648, 2147483647, -1563847412]])
prob("palindrome-number", "Palindrome Number", "easy", "math", ["int"], "yesno", "Print `YES` if the integer reads the same forwards and backwards (negatives are never palindromes).", (121,), lambda n: n >= 0 and str(n) == str(n)[::-1],
     lambda: [(n,) for n in [121, -121, 10, 0, 7, 12321, 123, 1000021, 99999, 1221]])
def happy(n):
    seen = set()
    while n != 1 and n not in seen: seen.add(n); n = sum(int(d) ** 2 for d in str(n))
    return n == 1
prob("happy-number", "Happy Number", "easy", "math", ["int"], "yesno", "Repeatedly replace `n` by the sum of the squares of its digits. Print `YES` if it reaches `1`, `NO` if it loops forever.", (19,), happy, lambda: [(n,) for n in [1, 2, 7, 19, 4, 20, 100, 116, 999, 10000]])
prob("gcd-of-array", "GCD of Array", "easy", "math", ["arr"], "int", "Print the greatest common divisor of all elements (all positive).", ([12, 18, 30],), lambda a: math.gcd(*a),
     lambda: [([R.randint(1, 30) * g_ for _ in range(n)],) for n, g_ in zip(sizes(), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])])
prob("pow-mod", "Pow(x, n) mod 1e9+7", "medium", "math", ["int", "int"], "int", "Print `x^n mod 1000000007` (`n >= 0`).", (2, 10), lambda x, n: pow(x, n, MOD),
     lambda: [(2, 10), (3, 0), (5, 1), (7, 200), (123, 456789), (1000, 10 ** 9), (2, 10 ** 9 - 1), (999999, 123456789)])
prob("excel-sheet-column", "Excel Sheet Column Number", "easy", "math", ["str"], "int", "Convert a column title (`A`=1, `B`=2, ... `Z`=26, `AA`=27, ...) to its number.", ("AB",),
     lambda s: sum((ord(c) - 64) * 26 ** i for i, c in enumerate(reversed(s))), lambda: [(word(n, "ABCXYZ"),) for n in [1, 1, 2, 2, 3, 4, 5, 6, 7]])
def tz(n):
    c = 0
    while n: n //= 5; c += n
    return c
prob("factorial-trailing-zeroes", "Factorial Trailing Zeroes", "medium", "math", ["int"], "int", "Print the number of trailing zeroes in `n!`.", (25,), tz, lambda: [(n,) for n in [0, 3, 5, 10, 25, 100, 1000, 12345, 10 ** 9]])
prob("counting-bits", "Counting Bits", "easy", "math", ["int"], "arr", "Print, for every `i` from `0` to `n`, the number of `1` bits in `i`.", (5,), lambda n: [bin(i).count("1") for i in range(n + 1)], lambda: [(n,) for n in [0, 1, 2, 5, 10, 50, 100, 500]])

# ================= Sorting & intervals
def flat(iv): return [x for p in iv for x in p]
def pairs(a): return sorted(zip(a[::2], a[1::2]))
def iv_case(m, span=100, ln=15):
    out = []
    for _ in range(m):
        s = R.randint(0, span); out.append((s, s + R.randint(0, ln)))
    R.shuffle(out); return (flat(out),)
def merge_iv(a):
    res = []
    for s, e in pairs(a):
        if res and s <= res[-1][1]: res[-1][1] = max(res[-1][1], e)
        else: res.append([s, e])
    return flat(res)
MS = [1, 2, 3, 5, 10, 30, 100]
prob("merge-intervals", "Merge Intervals", "medium", "intervals", ["arr"], "arr", "The array lists intervals as `s1 e1 s2 e2 ...`. Merge all overlapping (touching counts) intervals and print them in the same flat form, sorted by start.", ([1, 3, 2, 6, 8, 10, 15, 18],), merge_iv, lambda: [iv_case(m) for m in MS])
def can_attend(a):
    p = pairs(a); return all(p[i][0] >= p[i - 1][1] for i in range(1, len(p)))
prob("meeting-rooms", "Meeting Rooms", "easy", "intervals", ["arr"], "yesno", "Meetings are listed as `start end` pairs. Print `YES` if one person can attend all of them (a meeting may start exactly when another ends).", ([0, 30, 5, 10, 15, 20],), can_attend, lambda: [iv_case(m, 300, 6) for m in MS])
def rooms(a):
    p = pairs(a); ev = sorted([(s, 1) for s, _ in p] + [(e, -1) for _, e in p]); cur = best = 0
    for _, d in ev: cur += d; best = max(best, cur)
    return best
prob("meeting-rooms-ii", "Meeting Rooms II", "medium", "intervals", ["arr"], "int", "Meetings are `start end` pairs (a meeting may start when another ends). Print the minimum number of rooms needed.", ([0, 30, 5, 10, 15, 20],), rooms, lambda: [iv_case(m) for m in MS])
def non_overlap(a):
    p = sorted(zip(a[::2], a[1::2]), key=lambda x: x[1]); end = -10 ** 9; keep = 0
    for s, e in p:
        if s >= end: keep += 1; end = e
    return len(p) - keep
prob("non-overlapping-intervals", "Non-overlapping Intervals", "medium", "intervals", ["arr"], "int", "Intervals are `s e` pairs (touching is fine). Print the minimum number to remove so the rest do not overlap.", ([1, 2, 2, 3, 3, 4, 1, 3],), non_overlap, lambda: [iv_case(m, 40, 10) for m in MS])
def hidx(c):
    c = sorted(c, reverse=True); return max([i + 1 for i, x in enumerate(c) if x >= i + 1] or [0])
prob("h-index", "H-Index", "medium", "intervals", ["arr"], "int", "`a[i]` is the citation count of a paper. Print the largest `h` such that `h` papers have at least `h` citations.", ([3, 0, 6, 1, 5],), hidx, A(0, 30))
prob("kth-largest-element", "Kth Largest Element in an Array", "medium", "intervals", ["arr", "int"], "int", "Print the `k`-th largest element (counting duplicates).", ([3, 2, 1, 5, 6, 4], 2), lambda a, k: sorted(a, reverse=True)[k - 1],
     lambda: [(a, R.randint(1, len(a))) for a in [arr(n) for n in sizes()]])

# ================= Binary search
def peak(a):
    n = len(a)
    for i in range(n):
        if (i == 0 or a[i] > a[i - 1]) and (i == n - 1 or a[i] > a[i + 1]): return i
def peak_case(n):
    a = arr(n, -50, 50)
    for i in range(1, n):
        if a[i] == a[i - 1]: a[i] += 1
    return (a,)
prob("find-peak-element", "Find Peak Element", "medium", "binary-search", ["arr"], "int", "Adjacent values differ. A peak is strictly greater than its neighbours (outside the array counts as `-infinity`). Print the **smallest** peak index.", ([1, 2, 3, 1],), peak, lambda: [peak_case(n) for n in sizes()])
def rotated_case(n):
    a = sorted(distinct(n, -500, 500)); k = R.randrange(n); a = a[k:] + a[:k]
    return (a, R.choice(a) if R.random() < .7 else R.randint(-500, 500))
prob("search-in-rotated-sorted-array", "Search in Rotated Sorted Array", "medium", "binary-search", ["arr", "int"], "int", "A sorted array of distinct values was rotated. Print the index of `target`, or `-1`.", ([4, 5, 6, 7, 0, 1, 2], 0),
     lambda a, t: a.index(t) if t in a else -1, lambda: [rotated_case(n) for n in sizes()])
def first_last(a, t):
    i = bisect.bisect_left(a, t); return [i, bisect.bisect_right(a, t) - 1] if i < len(a) and a[i] == t else [-1, -1]
prob("first-last-position", "Find First and Last Position", "medium", "binary-search", ["arr", "int"], "arr", "The array is sorted. Print the first and last index of `target` as `first last`, or `-1 -1`.", ([5, 7, 7, 8, 8, 10], 8), first_last,
     lambda: [(sorted_arr(n, -10, 10), R.randint(-12, 12)) for n in sizes()])
prob("sqrt-x", "Sqrt(x)", "easy", "binary-search", ["int"], "int", "Print the integer part of the square root of `x` (no sqrt function).", (8,), math.isqrt, lambda: [(n,) for n in [0, 1, 2, 3, 4, 8, 15, 16, 99, 10 ** 6, 2147395599]])
prob("search-insert-position", "Search Insert Position", "easy", "binary-search", ["arr", "int"], "int", "The array is sorted with distinct values. Print the index of `target`, or where it would be inserted.", ([1, 3, 5, 6], 5), lambda a, t: bisect.bisect_left(a, t),
     lambda: [(sorted(distinct(n, -2000, 2000)), R.randint(-310, 310)) for n in sizes()])
def koko(p, h):
    lo, hi = 1, max(p)
    while lo < hi:
        m = (lo + hi) // 2
        if sum(-(-x // m) for x in p) <= h: hi = m
        else: lo = m + 1
    return lo
prob("koko-eating-bananas", "Koko Eating Bananas", "medium", "binary-search", ["arr", "int"], "int", "Piles of bananas; each hour Koko eats up to `k` from one pile. Print the minimum `k` so she finishes within `h` hours (`h >= n`).", ([3, 6, 7, 11], 8), koko,
     lambda: [(a, len(a) + R.randint(0, 2 * len(a))) for a in [arr(n, 1, 100) for n in sizes()]])
def ship(w, d):
    lo, hi = max(w), sum(w)
    while lo < hi:
        m = (lo + hi) // 2; days = 1; cur = 0
        for x in w:
            if cur + x > m: days += 1; cur = 0
            cur += x
        if days <= d: hi = m
        else: lo = m + 1
    return lo
prob("capacity-to-ship-packages", "Capacity To Ship Packages", "medium", "binary-search", ["arr", "int"], "int", "Packages must ship in order, one ship per day. Print the smallest ship capacity that delivers all within `d` days.", ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5), ship,
     lambda: [(a, R.randint(1, len(a))) for a in [arr(n, 1, 50) for n in sizes()]])

# ================= Strings
def roman_of(n):
    s = ""
    for v, r in [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]:
        while n >= v: s += r; n -= v
    return s
def roman_to_int(s):
    v = dict(I=1, V=5, X=10, L=50, C=100, D=500, M=1000); t = 0
    for i, c in enumerate(s): t += -v[c] if i + 1 < len(s) and v[c] < v[s[i + 1]] else v[c]
    return t
prob("roman-to-integer", "Roman to Integer", "easy", "strings", ["str"], "int", "Convert a Roman numeral (1..3999) to an integer.", ("MCMXCIV",), roman_to_int, lambda: [(roman_of(n),) for n in [1, 4, 9, 58, 1994, 3999, 3, 40, 90, 400] + [R.randint(1, 3999) for _ in range(3)]])
def lps(s):
    best = 0
    for c in range(len(s)):
        for l, r in ((c, c), (c, c + 1)):
            while l >= 0 and r < len(s) and s[l] == s[r]: l -= 1; r += 1
            best = max(best, r - l - 1)
    return best
prob("longest-palindromic-substring", "Longest Palindromic Substring (length)", "medium", "strings", ["str"], "int", "Print the **length** of the longest palindromic substring.", ("babad",), lps, W("abc"))
def rep_sub(s): return (s + s)[1:-1].find(s) != -1
def rep_case(n):
    b = word(max(1, n // R.randint(1, 4)), "ab"); return ((b * R.randint(1, 4)) if R.random() < .6 else word(n, "ab"),)
prob("repeated-substring-pattern", "Repeated Substring Pattern", "easy", "strings", ["str"], "yesno", "Print `YES` if the string is made of a smaller substring repeated two or more times, else `NO`.", ("abab",), rep_sub, lambda: [rep_case(n) for n in sizes()])

# ================= DP
def trib(n):
    a, b, c = 0, 1, 1
    for _ in range(n): a, b, c = b, c, a + b + c
    return a
prob("n-th-tribonacci", "N-th Tribonacci Number", "easy", "dp", ["int"], "int", "`T0=0, T1=1, T2=1`, `Tn = Tn-1 + Tn-2 + Tn-3`. Print `Tn` (`n <= 37`).", (4,), trib, lambda: [(n,) for n in [0, 1, 2, 3, 4, 10, 25, 37]])
def min_cost(c):
    a, b = c[0], c[1]
    for x in c[2:]: a, b = b, min(a, b) + x
    return min(a, b)
prob("min-cost-climbing-stairs", "Min Cost Climbing Stairs", "easy", "dp", ["arr"], "int", "Paying `cost[i]` lets you climb one or two steps from step `i`. Start at step 0 or 1; print the minimum cost to reach the top (past the last step).", ([10, 15, 20],), min_cost, A(0, 100, sizes()[1:]))
prob("unique-paths", "Unique Paths", "medium", "dp", ["int", "int"], "int", "A robot on an `m x n` grid moves only right or down from the top-left to the bottom-right. Print the number of unique paths.", (3, 7),
     lambda m, n: math.comb(m + n - 2, m - 1), lambda: [(1, 1), (3, 7), (3, 2), (10, 10), (15, 15), (1, 20), (18, 18), (2, 30)])
def subset(a):
    t = sum(a)
    if t % 2: return False
    dp = {0}
    for x in a: dp |= {s + x for s in dp}
    return t // 2 in dp
prob("partition-equal-subset-sum", "Partition Equal Subset Sum", "medium", "dp", ["arr"], "yesno", "Print `YES` if the array can be split into two subsets with equal sum.", ([1, 5, 11, 5],), subset, A(1, 20, SM))
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a)):
        for j in range(len(b)): dp[i + 1][j + 1] = dp[i][j] + 1 if a[i] == b[j] else max(dp[i][j + 1], dp[i + 1][j])
    return dp[-1][-1]
prob("longest-common-subsequence", "Longest Common Subsequence", "medium", "dp", ["str", "str"], "int", "Print the length of the longest common subsequence of the two strings.", ("abcde", "ace"), lcs, lambda: [(word(n, "abc"), word(n + 2, "abc")) for n in SM])
def edit(a, b):
    dp = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        prev, dp[0] = dp[0], i
        for j in range(1, len(b) + 1):
            prev, dp[j] = dp[j], min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] != b[j - 1]))
    return dp[-1]
prob("edit-distance", "Edit Distance", "hard", "dp", ["str", "str"], "int", "Print the minimum insert / delete / replace operations to turn the first string into the second.", ("horse", "ros"), edit, lambda: [(word(n, "abc"), word(n + 1, "abd")) for n in SM])
def decode(s):
    n = len(s); dp = [0] * (n + 1); dp[0] = 1
    for i in range(1, n + 1):
        if s[i - 1] != "0": dp[i] += dp[i - 1]
        if i > 1 and 10 <= int(s[i - 2:i]) <= 26: dp[i] += dp[i - 2]
    return dp[n]
prob("decode-ways", "Decode Ways", "medium", "dp", ["str"], "int", "`A=1 ... Z=26`. Print the number of ways to decode the digit string (`0` if impossible).", ("226",), decode, lambda: [(word(n, "1234567890"),) for n in [1, 2, 3, 5, 8, 12, 20, 30]])
def ccii(c, amt):
    dp = [1] + [0] * amt
    for x in c:
        for i in range(x, amt + 1): dp[i] += dp[i - x]
    return dp[amt]
prob("coin-change-ii", "Coin Change II", "medium", "dp", ["arr", "int"], "int", "Distinct coin values, unlimited supply. Print the number of **combinations** that make `amount`.", ([1, 2, 5], 5), ccii,
     lambda: [(R.sample(range(1, 15), k), R.randint(0, 100)) for k in [1, 2, 3, 3, 4, 5, 6]])
def psq(n):
    dp = [0] + [10 ** 9] * n
    for i in range(1, n + 1):
        j = 1
        while j * j <= i: dp[i] = min(dp[i], dp[i - j * j] + 1); j += 1
    return dp[n]
prob("perfect-squares", "Perfect Squares", "medium", "dp", ["int"], "int", "Print the least number of perfect squares that sum to `n`.", (12,), psq, lambda: [(n,) for n in [1, 2, 12, 13, 27, 100, 1000, 5000]])
def rob2(a):
    def r(b):
        x = y = 0
        for v in b: x, y = y, max(y, x + v)
        return y
    return a[0] if len(a) == 1 else max(r(a[1:]), r(a[:-1]))
prob("house-robber-ii", "House Robber II", "medium", "dp", ["arr"], "int", "Houses are in a circle (first and last are adjacent); you cannot rob two adjacent houses. Print the maximum amount.", ([2, 3, 2],), rob2, A(0, 50))
def cooldown(p):
    hold, sold, rest = -10 ** 9, 0, 0
    for x in p: hold, sold, rest = max(hold, rest - x), hold + x, max(rest, sold)
    return max(sold, rest)
prob("stock-with-cooldown", "Best Time to Buy and Sell Stock with Cooldown", "medium", "dp", ["arr"], "int", "Unlimited transactions, but after selling you must rest one day. Print the maximum profit.", ([1, 2, 3, 0, 2],), cooldown, A(1, 50))
def cps(s):
    c = 0
    for i in range(len(s)):
        for l, r in ((i, i), (i, i + 1)):
            while l >= 0 and r < len(s) and s[l] == s[r]: c += 1; l -= 1; r += 1
    return c
prob("palindromic-substrings", "Palindromic Substrings", "medium", "dp", ["str"], "int", "Count the palindromic substrings (by position, so equal ones at different places count separately).", ("aaa",), cps, W("ab"))
def target_sum(a, t):
    d = Counter({0: 1})
    for x in a:
        n = Counter()
        for s, c in d.items(): n[s + x] += c; n[s - x] += c
        d = n
    return d[t]
def ts2_case(n):
    a = arr(n, 0, 5); return (a, R.randint(-sum(a), sum(a)))
prob("target-sum", "Target Sum", "medium", "dp", ["arr", "int"], "int", "Put `+` or `-` before every number. Print how many sign choices make the total equal `target`.", ([1, 1, 1, 1, 1], 3), target_sum, lambda: [ts2_case(n) for n in [1, 2, 3, 5, 8, 12, 15]])

# ================= Stacks
def lvp(s):
    st, best = [-1], 0
    for i, c in enumerate(s):
        if c == "(": st.append(i)
        else:
            st.pop()
            if not st: st.append(i)
            else: best = max(best, i - st[-1])
    return best
prob("longest-valid-parentheses", "Longest Valid Parentheses", "hard", "stacks", ["str"], "int", "The string has only `(` and `)`. Print the length of the longest well-formed substring.", ("(()",), lvp, W("()"))
def min_add(s):
    bal = ans = 0
    for c in s:
        if c == "(": bal += 1
        elif bal: bal -= 1
        else: ans += 1
    return ans + bal
prob("min-add-to-make-valid", "Minimum Add to Make Parentheses Valid", "medium", "stacks", ["str"], "int", "The string has only `(` and `)`. Print the minimum number of parentheses to add to make it valid.", ("())",), min_add, W("()"))
def sum_mins(a):
    tot = 0
    for i in range(len(a)):
        m = a[i]
        for j in range(i, len(a)): m = min(m, a[j]); tot += m
    return tot % MOD
prob("sum-of-subarray-minimums", "Sum of Subarray Minimums", "medium", "stacks", ["arr"], "int", "Print the sum of `min(subarray)` over all contiguous subarrays, modulo `1000000007`.", ([3, 1, 2, 4],), sum_mins, A(1, 50))

# ================= emit
HINTS = {
    "arrays": ["Try a single pass; track a running value (best so far / current).", "Think about what extra state lets you avoid a nested loop."],
    "strings": ["Can you solve it by scanning once with a pointer or counter?", "Check edge cases: length 1 and all characters equal."],
    "hashing": ["A hash map / counter turns a nested loop into one pass.", "Store what you have already seen, keyed by what you need to look up."],
    "binary-search": ["Define a monotonic condition, then binary search on the answer or the index.", "Decide carefully whether the boundary is inclusive and avoid infinite loops."],
    "dp": ["Write the state in words first: what does `dp[i]` mean?", "Find the recurrence from the last choice, then look for a smaller space."],
    "stacks": ["A stack keeps candidates that are still 'open'.", "Each element is pushed and popped at most once, so O(n)."],
    "two-pointers": ["Sorting or a sorted input lets two pointers move toward each other.", "Move the pointer that cannot improve the answer."],
    "sliding-window": ["Grow the right end; shrink the left end while the window is invalid.", "Keep counts of what is in the window, not the window itself."],
    "greedy": ["Find the local choice that never hurts the global answer.", "Try a small counter-example before trusting a greedy rule."],
    "math": ["Look for a pattern or a formula before simulating.", "Watch for overflow; use 64-bit integers."],
    "intervals": ["Sort first (by start, or by end for selection problems).", "Then one sweep compares each item with the previous one."],
}
if __name__ == "__main__":
    data = g.build()
    for p in data["problems"]:
        p["statement_md"] += "\n\n::hints::\n" + "\n".join(HINTS[p["topic"]])
    assert len({p["slug"] for p in data["problems"]}) == len(data["problems"]), "duplicate slug"
    json.dump(data, open("content/problems.json", "w"), indent=1)
    print(len(data["problems"]), "problems,", sum(len(p["tests"]) for p in data["problems"]), "tests")
