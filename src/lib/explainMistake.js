// src/lib/explainMistake.js
import { supabase } from './supabaseClient'

const EXPLAIN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/explain-mistake`
const CALL_TIMEOUT_MS = 15000   // the review screen only waits a few seconds; a slow call still finishes and is saved

// Asks the explain-mistake Edge Function for a short explanation of ONE wrong answer.
// Called in the background the moment a child gets a question wrong.
// Never throws and never blocks the quiz: resolves to the explanation text, or null if anything goes wrong
// (no login, no subscription, timeout, server error...). A null just means that mistake gets no review card.
export async function requestExplanation({ examId, questionId, givenAnswer }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CALL_TIMEOUT_MS)
  try {
    if (!examId || !questionId) return null
    const { data: { session } } = await supabase.auth.getSession()
    const jwt = session?.access_token
    if (!jwt) return null

    const response = await fetch(EXPLAIN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jwt}`,
      },
      body: JSON.stringify({
        exam_id: examId,
        question_id: String(questionId),
        given_answer: String(givenAnswer ?? ''),
      }),
      signal: controller.signal,
    })
    if (!response.ok) return null

    const data = await response.json()
    const text = typeof data?.explanation === 'string' ? data.explanation.trim() : ''
    return text || null
  } catch (e) {
    console.error('explain-mistake failed (non-fatal):', e)
    return null
  } finally {
    clearTimeout(timer)
  }
}
