import { dictionary } from "./dictionary.js"

// Слова на -ti/-ći, которые в этом словаре не глаголы.
const NOT_INFINITIVES = new Set(["domaći", "zauzeti", "isti", "projekti", "vesti"])

const PRONOUNS = new Set(["ja", "ti", "on", "ona", "on/ona", "mi", "vi", "oni"])
const CLITICS = new Set([
  "se", "mi", "mu", "joj", "nam", "vam", "im", "me", "te", "ga", "ju", "ih", "li",
])
const AUX = new Set([
  "sam", "si", "je", "smo", "ste", "su",
  "nisam", "nisi", "nije", "nismo", "niste", "nisu",
])
const PARTICLES = new Set(["ne", "i", "a", "da", "pa", "ni"])

const WORD = /[A-Za-zČĆĐŠŽčćđšž]+(?:\/[A-Za-zČĆĐŠŽčćđšž]+)?/g

// \b не видит кириллицу, поэтому граница задана явно.
const VERB_GLOSS = /^(я|ты|мы|вы|он|она|они|меня)(?:\s|$)|^(был|была|было|были|шёл|шла|шли|пришёл|пришла|пришли|нашёл|нашла|нашли|успел|успела|успели|видел|видела|осталась|забыл|забыла|мог|могла|могли|переехал|переехала|переехали|успевает|отвечает|извините)(?:\s|$|[/.,])|нравится|нравятся|явля/

export function isVerb(entry) {
  const serbian = String(entry?.serbian || "").trim().replace(/[.?!…]+$/u, "")
  const tokens = (serbian.match(WORD) || []).map((token) => token.toLowerCase())
  const lexical = tokens.filter((token) => !PRONOUNS.has(token) && !CLITICS.has(token) && !PARTICLES.has(token) && !AUX.has(token))
  const gloss = VERB_GLOSS.test(String(entry.russian || "").trim().toLowerCase())
  if (lexical.length === 0) return AUX.has(tokens.find((token) => AUX.has(token))) && PRONOUNS.has(tokens[0])
  if (lexical.length !== 1 || lexical[0].length < 3) return false
  const word = lexical[0]
  if ((word.endsWith("ti") || word.endsWith("ći")) && !NOT_INFINITIVES.has(word)) return true
  if (PRONOUNS.has(tokens[0])) return true
  if (!gloss) return false
  const extras = tokens.filter((token) => token !== word && !PRONOUNS.has(token) && !CLITICS.has(token) && !PARTICLES.has(token))
  return extras.every((token) => AUX.has(token))
}

export const verbs = dictionary.filter(isVerb)
