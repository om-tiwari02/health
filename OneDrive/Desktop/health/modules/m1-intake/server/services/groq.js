import { fail } from '../../../../base/server/http.js'
import { specialties } from '../../../../base/shared/guidance.js'
import { publicTests, sourceFor } from '../../terms.js'
import { departments, concerns } from './questions.js'
import { providerStatus } from './providers.js'
import topics from './healthTopics.json' with { type: 'json' }
import { genericQuestion, prompts } from './topicIndex.js'

const choices = { ...specialties, ...departments }
const cache = new Map()

// Only catalog entries are accepted. No raw request, report, values, patient headers or history.
export async function lookup(kind, id, language, send = fetch) {
  if (!providerStatus().groq || !['hi', 'en'].includes(language)) return null
  const report = kind === 'term'
  const clarify = kind === 'clarify'
  const name =
    report && typeof id === 'string' && Object.hasOwn(publicTests, id)
      ? publicTests[id]
      : kind === 'topic' && typeof id === 'string' && Object.hasOwn(topics, id)
        ? topics[id][0]
        : clarify
          ? genericQuestion(id)
          : kind === 'department' && Number.isInteger(id)
            ? concerns[id]?.[1]
            : null
  if (!name) return null
  const key = kind + '|' + name + '|' + (report ? language : 'all')
  const saved = cache.get(key)
  if (saved && saved.until > Date.now()) return saved.value
  const system = [
    'Healthcare navigation only. Never diagnose, recommend treatment or medicines, give doses, prices, personal advice or ask for personal details. If uncertain return UNKNOWN.',
    clarify
      ? 'These are general medical descriptors. If enough is known to suggest a starting department, return one exact name from: ' +
        Object.keys(choices).join(', ') +
        '. If incomplete, choose a clarifying question code: injury, procedure, medicine, symptom, unclear. Never infer a disease. No prose.'
      : report
        ? 'Explain the listed medical test or report term in one short factual sentence in ' +
          (language === 'hi' ? 'Hindi (Devanagari)' : 'English') +
          '. Explain only what it measures or what the term means. No individual interpretation, causes, risks, diseases it might indicate, instructions, measurements, numbers, normal ranges or links. Plain text only.'
        : 'Which medical department could be consulted for the general topic? Reply with just one exact English name from this list: ' +
          Object.keys(choices).join(', '),
  ].join(' ')
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: name },
  ]
  const value = request(messages, send)
    .then((output) => {
      if (!report) {
        const normalized = output.toLowerCase().replace(/[.]+$/, '')
        if (clarify && Object.hasOwn(prompts, normalized)) return normalized
        return Object.keys(choices).find((choice) => choice.toLowerCase() === normalized) || null
      }
      if (
        output.length < 12 ||
        output.length > 360 ||
        /unknown|https?|www\.|[₹$@#<>\n]|\b\d+(?:\.\d+)?\b|\b(?:your?|diagnos\w*|prescri\w*|take|dose|medication|treatment|normal|abnormal|likely|indicates|recommend|should|must|start|stop|avoid)\b|आपक|तुम|खुराक|दवा|निदान|इलाज|लेना चाहिए|करें|लीजिए|सामान्य सीमा/i.test(
          output,
        )
      )
        return null
      if (language === 'hi' && !/[\u0900-\u097f]/u.test(output)) return null
      return { id, name, meaning: output, source: sourceFor(id) }
    })
    .catch(() => null)
  if (cache.size >= 512) cache.delete(cache.keys().next().value)
  cache.set(key, { value, until: Date.now() + 3600000 })
  if (!(await value)) cache.delete(key)
  return value
}

async function request(messages, send) {
  const key = process.env.GROQ_API_KEY.trim()
  let response
  try {
    response = await send('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(9500),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
        ...((process.env.GROQ_MODEL || 'openai/gpt-oss-20b').startsWith('openai/gpt-oss-')
          ? { reasoning_effort: 'low' }
          : {}),
        messages,
        temperature: 0.2,
        max_completion_tokens: 350,
      }),
    })
  } catch {
    throw fail(502, 'AI_UNAVAILABLE', 'Groq could not be reached. Try again later.')
  }
  // Never log or forward raw provider errors, prompts or credentials.
  if (response.status === 429)
    throw fail(429, 'AI_LIMIT', 'Groq request limit reached. Try again later.')
  if ([401, 403].includes(response.status))
    throw fail(409, 'AI_CREDENTIALS', 'Check the Groq key and model permissions on the server.')
  if (!response.ok) throw fail(502, 'AI_UNAVAILABLE', 'Groq is unavailable.')
  const body = await response.json().catch(() => null)
  const reply = body?.choices?.[0]?.message?.content
  if (typeof reply !== 'string' || !reply.trim() || body.choices[0].finish_reason === 'length')
    throw fail(502, 'AI_INCOMPLETE', 'No complete answer received.')
  return reply.trim()
}
