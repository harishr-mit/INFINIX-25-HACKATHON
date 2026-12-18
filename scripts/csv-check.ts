import assert from "node:assert/strict";
import { parseCsv, guessMapping, normDifficulty, normDate, matchTopic, isSolved } from "../src/lib/csv.ts";

const rows = parseCsv('﻿Title,Difficulty,Topic Tags,URL,Date\r\n"Two Sum",Easy,"Array, Hash Table",https://leetcode.com/problems/two-sum,2024-03-01\r\n"He said ""hi""\nthere",Med.,String,,1709251200\r\n\r\n');
assert.equal(rows.length, 3);
assert.equal(rows[2][0], 'He said "hi"\nthere');
assert.deepEqual(guessMapping(rows[0]), { title: 0, difficulty: 1, topic: 2, url: 3, date: 4 });
assert.equal(normDifficulty("Med."), "medium"); assert.equal(normDifficulty("?"), null);
assert.equal(normDate("1709251200"), "2024-03-01T00:00:00.000Z"); assert.equal(normDate("nope"), null); assert.equal(normDate("2999-01-01"), null);
const topics = [{ id: 1, slug: "arrays" }, { id: 3, slug: "hashing" }, { id: 4, slug: "binary-search" }, { id: 5, slug: "dp" }];
assert.equal(matchTopic("Hash Table, Array", topics), 3); // first tag wins
assert.equal(matchTopic("Binary Search", topics), 4); assert.equal(matchTopic("Graph", topics), null);
assert.ok(isSolved("Accepted") && !isSolved("Wrong Answer"));
console.log("csv ok");
