import { dictionary } from "./dictionary.js"
import { english } from "./english.js"
import {
  applyAnswer,
  compareWords,
  formatPercent,
  learningDeck,
  matchesQuery,
  normalizeStore,
  nextDirectionSlot,
  pickDirection,
  pickWord,
  promptSize,
  readStat,
  termOf,
} from "./review.js"
import { verbs } from "./verbs.js"

const STORES = {
  sr: "srb.review.v1",
  en: "srb.en.review.v1",
}

const view = document.querySelector("#view")
const nav = document.querySelector("#nav")
const logo = document.querySelector("#logo")
const live = document.querySelector("#live")
const moduleSr = document.querySelector("#module-sr")
const moduleEn = document.querySelector("#module-en")
const sectionAll = document.querySelector("#section-all")
const sectionVerbs = document.querySelector("#section-verbs")

const route = routeFromHash()
const state = {
  module: route.module,
  view: route.view,
  phase: "front",
  card: null,
  queries: { words: "", verbs: "", english: "" },
  stores: {
    sr: loadStore("sr"),
    en: loadStore("en"),
  },
}

init()

function init() {
  deal()
  window.addEventListener("hashchange", () => {
    const next = routeFromHash()
    state.module = next.module
    state.view = next.view
    render()
  })
  document.addEventListener("keydown", onKeydown)
  document.querySelector(".app").addEventListener("click", onViewClick)
  render()
}

function routeFromHash() {
  const hash = location.hash.replace(/^#/, "").replace(/\/$/, "")
  if (hash === "/en") return { module: "en", view: "cards" }
  if (hash === "/en/words") return { module: "en", view: "words" }
  if (hash === "/words") return { module: "sr", view: "words" }
  if (hash === "/verbs") return { module: "sr", view: "verbs" }
  if (hash === "/verbs/words") return { module: "sr", view: "verb-words" }
  return { module: "sr", view: "cards" }
}

function isEnglish() {
  return state.module === "en"
}

function isVerbSection() {
  return state.view === "verbs" || state.view === "verb-words"
}

function isPractice() {
  return state.view === "cards" || state.view === "verbs"
}

function activePool() {
  if (isEnglish()) return english
  return isVerbSection() ? verbs : dictionary
}

function store() {
  return state.stores[state.module]
}

function cardInPool(card) {
  return Boolean(card && activePool().some((word) => word.id === card.word.id))
}

function loadStore(module) {
  try {
    return normalizeStore(JSON.parse(localStorage.getItem(STORES[module]) || "null"))
  } catch {
    return normalizeStore(null)
  }
}

function saveStore() {
  try {
    localStorage.setItem(STORES[state.module], JSON.stringify(store()))
  } catch {
    // Приватный режим или переполненное хранилище: сессия всё равно жива.
  }
}

function deal() {
  const current = store()
  const word = pickWord(activePool(), current.stats, current.lastId)
  state.card = { word, direction: pickDirection(current.directionSlot) }
  state.phase = "front"
  current.lastId = word.id
  saveStore()
}

function reveal() {
  if (!isPractice() || state.phase !== "front" || !state.card) return
  state.phase = "back"
  render()
}

function answer(isCorrect) {
  if (!isPractice() || state.phase !== "back" || !state.card) return
  const current = store()
  const { word } = state.card
  current.stats[word.id] = applyAnswer(current.stats[word.id], isCorrect)
  current.directionSlot = nextDirectionSlot(current.directionSlot)
  deal()
  render()
}

function onViewClick(event) {
  if (event.target.closest("[data-clear]")) {
    state.queries[listKey()] = ""
    const search = document.querySelector("#search")
    if (search) {
      search.value = ""
      search.focus()
    }
    paintWords()
    return
  }
  const answerButton = event.target.closest("[data-answer]")
  if (answerButton) {
    answer(answerButton.dataset.answer === "correct")
    return
  }
  if (isPractice() && state.phase === "front") reveal()
}

function onKeydown(event) {
  if (event.target.closest("input, textarea") || !isPractice()) return
  const onControl = Boolean(event.target.closest("a, button"))
  if (state.phase === "front" && (event.key === " " || event.key === "Enter")) {
    if (onControl) return
    event.preventDefault()
    reveal()
    return
  }
  if (state.phase !== "back" || (onControl && (event.key === "Enter" || event.key === " "))) return
  if (event.key === "ArrowLeft" || event.key === "1" || event.key === "x" || event.key === "X") {
    event.preventDefault()
    answer(false)
  } else if (event.key === "ArrowRight" || event.key === "2" || event.key === "Enter") {
    event.preventDefault()
    answer(true)
  }
}

function render() {
  document.body.dataset.view = state.view
  document.body.dataset.module = state.module
  markNav()
  if (isPractice() && !cardInPool(state.card)) deal()
  if (!isPractice()) {
    const verbs = isVerbSection()
    nav.textContent = "Карточки"
    nav.href = isEnglish() ? "#/en" : verbs ? "#/verbs" : "#/"
    document.title = isEnglish() ? "Английский — srb" : verbs ? "Глаголы — srb" : "Слова — srb"
    if (view.dataset.screen !== screenId()) mountWords()
    paintWords()
    return
  }
  nav.textContent = isVerbSection() ? "Список" : "Слова"
  nav.href = isEnglish() ? "#/en/words" : isVerbSection() ? "#/verbs/words" : "#/words"
  document.title = isEnglish() ? "Английский — srb" : isVerbSection() ? "Глаголы — srb" : "srb"
  view.dataset.screen = screenId()
  paintCards()
}

function screenId() {
  return `${state.module}:${state.view}`
}

function markNav() {
  const english = isEnglish()
  const verbs = isVerbSection()
  logo.href = english ? "#/en" : "#/"
  moduleSr.setAttribute("aria-current", english ? "false" : "page")
  moduleEn.setAttribute("aria-current", english ? "page" : "false")
  sectionAll.setAttribute("aria-current", !english && !verbs ? "page" : "false")
  sectionVerbs.setAttribute("aria-current", verbs ? "page" : "false")
}

function listKey() {
  if (isEnglish()) return "english"
  return isVerbSection() ? "verbs" : "words"
}

function paintCards() {
  const { word, direction } = state.card
  const revealed = state.phase === "back"
  view.innerHTML = revealed ? backMarkup(word, direction) : frontMarkup(word, direction)
  live.textContent = revealed ? announcement(word, true) : announcement(word, false, direction)
}

function foreignKicker() {
  return isEnglish() ? "английский" : "сербский"
}

function foreignLang() {
  return isEnglish() ? "en" : "sr"
}

function readingMarkup(word) {
  if (!word.transcription) return ""
  return `<span class="reading" lang="ru">${esc(word.transcription)}</span>`
}

function frontMarkup(word, direction) {
  const foreign = direction === "sr-ru"
  const prompt = foreign ? termOf(word) : word.russian
  const reading = foreign ? readingMarkup(word) : ""
  return `
    <div class="stage">
      ${deckLine()}
      <button type="button" class="card">
        <span class="kicker">${foreign ? foreignKicker() : "русский"}</span>
        <span class="prompt" lang="${foreign ? foreignLang() : "ru"}" data-size="${promptSize(prompt)}">${esc(prompt)}</span>
        ${reading}
        <span class="tap-hint">нажмите, чтобы открыть</span>
      </button>
    </div>
  `
}

function backMarkup(word, direction) {
  const answerIsRussian = direction === "sr-ru"
  const term = termOf(word)
  return `
    <div class="stage is-revealed">
      ${deckLine()}
      <div class="card is-back">
        <span class="line serbian ${answerIsRussian ? "is-known" : "is-answer"}" lang="${foreignLang()}" data-size="${promptSize(term)}">${esc(term)}</span>
        ${readingMarkup(word)}
        <span class="line russian ${answerIsRussian ? "is-answer" : "is-known"}" lang="ru" data-size="${promptSize(word.russian)}">${esc(word.russian)}</span>
      </div>
      <div class="answers">
        <button type="button" class="answer wrong" data-answer="wrong">
          <span class="glyph" aria-hidden="true">✕</span>
          <span>Неправильно</span>
        </button>
        <button type="button" class="answer correct" data-answer="correct">
          <span class="glyph" aria-hidden="true">✓</span>
          <span>Правильно</span>
        </button>
      </div>
    </div>
  `
}

function announcement(word, revealed, direction) {
  const term = termOf(word)
  const reading = word.transcription ? ` ${word.transcription}.` : ""
  if (revealed) {
    return `${term}.${reading} ${word.russian}.`
  }
  if (direction === "sr-ru") {
    const language = isEnglish() ? "Английский" : "Сербский"
    return `${language}. ${term}.${reading}`
  }
  return `Русский. ${word.russian}.`
}

function deckLine() {
  const source = activePool()
  const size = learningDeck(source, store().stats).length
  const name = isEnglish() ? "Английский" : isVerbSection() ? "Глаголы" : ""
  if (size >= source.length) return name ? `<p class="deck">${name}</p>` : ""
  return `<p class="deck">${name ? `${name} · ` : ""}${size} в колоде</p>`
}

function mountWords() {
  const verbs = isVerbSection()
  const heading = isEnglish() ? "Английский" : verbs ? "Глаголы" : "Слова"
  const lede = isEnglish()
    ? "Только английский. Сначала те, что запоминаются хуже."
    : verbs
      ? "Только глаголы. Сначала те, что запоминаются хуже."
      : "Сначала те, что запоминаются хуже."
  view.dataset.screen = screenId()
  view.innerHTML = `
    <section class="words">
      <div class="words-head">
        <h1>${heading}</h1>
        <p class="lede" id="lede">${lede}</p>
        <div class="search-row">
          <label class="sr-only" for="search">Поиск по словарю</label>
          <input id="search" type="search" enterkeyhint="search" placeholder="Поиск" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(state.queries[listKey()])}">
          <button type="button" class="clear" data-clear hidden>Стереть</button>
        </div>
        <p class="count" id="count"></p>
      </div>
      <ul class="entries" id="entries"></ul>
    </section>
  `
  document.querySelector("#search").addEventListener("input", (event) => {
    state.queries[listKey()] = event.target.value
    paintWords()
  })
}

function paintWords() {
  const list = document.querySelector("#entries")
  const count = document.querySelector("#count")
  const clear = document.querySelector("[data-clear]")
  if (!list || !count || !clear) return
  const source = activePool()
  const query = state.queries[listKey()].trim()
  const items = source
    .filter((word) => matchesQuery(word, state.queries[listKey()]))
    .sort((a, b) => compareWords(a, b, store().stats))
  clear.hidden = query.length === 0
  const lede = document.querySelector("#lede")
  if (lede && !query) {
    const size = learningDeck(source, store().stats).length
    const prefix = isEnglish() ? "Только английский. " : isVerbSection() ? "Только глаголы. " : ""
    lede.textContent = size < source.length
      ? `${prefix}Сначала те, что запоминаются хуже. В карточках сейчас ${size}.`
      : `${prefix}Сначала те, что запоминаются хуже.`
  }
  const noun = isEnglish() ? "карточек" : isVerbSection() ? "глаголов" : "слов"
  count.textContent = query
    ? `${items.length} из ${source.length}`
    : `${source.length} ${noun}`
  if (!items.length) {
    list.innerHTML = `<li class="empty">Ничего не нашлось</li>`
    return
  }
  list.innerHTML = items.map((word) => entryMarkup(word)).join("")
}

function entryMarkup(word) {
  const stat = readStat(store().stats[word.id])
  const tone = percentTone(stat)
  const meta =
    stat.shown === 0
      ? "ещё не было"
      : `${stat.shown} показано · ✓ ${stat.correct} · ✕ ${stat.wrong}`
  return `
    <li class="entry">
      <div class="entry-copy">
        <p class="entry-sr" lang="${foreignLang()}">${esc(termOf(word))}</p>
        <p class="entry-ru" lang="ru">${esc(word.russian)}</p>
      </div>
      <p class="entry-pct" data-tone="${tone}">${formatPercent(stat)}</p>
      <p class="entry-meta">${meta}</p>
    </li>
  `
}

function percentTone(stat) {
  if (stat.shown === 0) return "none"
  const ratio = stat.correct / stat.shown
  if (ratio < 0.6) return "bad"
  if (ratio >= 0.85) return "good"
  return "mid"
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]
  })
}
