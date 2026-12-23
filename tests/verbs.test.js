import assert from "node:assert/strict"
import test from "node:test"
import { dictionary } from "../js/dictionary.js"
import { learningDeck, pickWord } from "../js/review.js"
import { isVerb, verbs } from "../js/verbs.js"

const NOT_INFINITIVES = new Set(["domaći", "zauzeti", "isti", "projekti", "vesti"])

function card(serbian) {
  const found = dictionary.find((entry) => entry.serbian === serbian)
  assert.ok(found, serbian)
  return found
}

test("the verb section is the verb cards already in the dictionary", () => {
  assert.equal(verbs.length, 577)
  assert.ok(verbs.length < dictionary.length)
  assert.ok(verbs.every((entry) => dictionary.some((word) => word.id === entry.id)))
  for (const serbian of [
    "raditi",
    "ja radim",
    "ja se vozim",
    "Sviđa mi se.",
    "žurim",
    "mogu",
    "Sećam se.",
    "bio",
    "Izvinite.",
    "ja sam",
    "Preselila sam se.",
    "Volim te.",
    "Nisam išla.",
    "stizati",
    "Dogovorili smo se.",
  ]) {
    assert.equal(isVerb(card(serbian)), true, serbian)
  }
})

test("nouns, adjectives and full sentences stay out of the verb section", () => {
  for (const serbian of [
    "kuća",
    "danas",
    "isti",
    "domaći",
    "projekti",
    "zauzeti",
    "umoran",
    "i ja",
    "Koliko košta?",
    "Kupila sam mnogo stvari.",
    "Šetam svaki dan.",
    "Bio je avgust.",
    "vesti",
    "pokušaj",
  ]) {
    assert.equal(isVerb(card(serbian)), false, serbian)
  }
})

test("a new word ending in ti or ći is a verb unless it is on the noun list", () => {
  for (const entry of dictionary) {
    const head = entry.serbian.trim().toLowerCase().replace(/[.?!…]+$/u, "")
    if (!/^[a-zčćđšž]+(?:ti|ći)$/u.test(head)) continue
    assert.equal(isVerb(entry), !NOT_INFINITIVES.has(head), entry.serbian)
  }
})

test("verb practice draws only from the verb section", () => {
  const ids = new Set(verbs.map((entry) => entry.id))
  for (let roll = 0; roll < 40; roll += 1) {
    const word = pickWord(verbs, {}, null, () => roll / 40)
    assert.equal(ids.has(word.id), true, word.serbian)
  }
  for (const word of learningDeck(verbs, {})) {
    assert.equal(ids.has(word.id), true, word.serbian)
  }
})
