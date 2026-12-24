import assert from "node:assert/strict"
import test from "node:test"
import { dictionary } from "../js/dictionary.js"
import { english } from "../js/english.js"
import { learningDeck, matchesQuery, pickWord } from "../js/review.js"

function card(englishText) {
  const found = english.find((entry) => entry.english === englishText)
  assert.ok(found, englishText)
  return found
}

test("the English module is its own deck of the lesson notes", () => {
  assert.equal(english.length, 628)
  const ids = new Set(english.map((entry) => entry.id))
  assert.equal(ids.size, english.length)
  const serbianIds = new Set(dictionary.map((entry) => entry.id))
  for (const entry of english) {
    assert.ok(entry.english)
    assert.ok(entry.russian)
    assert.equal(entry.serbian, undefined)
    assert.equal(serbianIds.has(entry.id), false, entry.english)
  }
  assert.equal(card("Adjust").russian, "корректировать, настраивать, подстраивать")
  assert.equal(card("I suggest...").added, 1)
  assert.equal(card("I'll take care of it.").russian, "Я этим займусь.")
  assert.equal(english.filter((entry) => entry.english === "Occasionally").length, 1)
  assert.equal(english.filter((entry) => entry.english === "I'll take care of it.").length, 1)
  assert.equal(card("Against").russian, "против, в сравнении с, на соответствие")
  assert.equal(card("Execute").added, 2)
  assert.equal(card("Expectations").russian, "ожидания")
  assert.equal(card("Eventually").russian, "в конце концов, со временем")
  assert.equal(card("Leverage").russian, "использовать, задействовать")
  assert.equal(card("Constantly").russian, "постоянно")
  assert.equal(card("Constantly").added, 2)
  assert.equal(card("Extant").russian, "существующий, сохранившийся")
  assert.equal(card("Extant").added, 3)
  assert.equal(card("Fable").russian, "басня, вымысел")
  assert.equal(card("Fable").added, 4)
  assert.equal(card("Expand").russian, "расширять, расширяться")
  assert.equal(card("Expand").added, 5)
  assert.equal(card("Expose").russian, "раскрывать, подвергать воздействию")
  assert.equal(card("Expose").added, 5)
  assert.equal(card("Investigation").russian, "расследование, исследование")
  assert.equal(card("Investigation").added, 6)
  assert.equal(card("Claim").russian, "заявлять, утверждение, претензия")
  assert.equal(card("Claim").added, 6)
  assert.equal(card("Rarely").russian, "редко")
  assert.equal(english.filter((entry) => entry.english === "Rarely").length, 1)
  assert.equal(english.filter((entry) => entry.english === "Cover").length, 1)
  assert.ok(matchesQuery(card("Adjust the schedule"), "расписание"))
  assert.ok(matchesQuery(card("Adjust the schedule"), "schedule"))
})

test("English practice draws only English cards", () => {
  const ids = new Set(english.map((entry) => entry.id))
  for (let roll = 0; roll < 40; roll += 1) {
    const word = pickWord(english, {}, null, () => roll / 40)
    assert.equal(ids.has(word.id), true, word.english)
  }
  for (const word of learningDeck(english, {})) {
    assert.equal(ids.has(word.id), true, word.english)
  }
})
