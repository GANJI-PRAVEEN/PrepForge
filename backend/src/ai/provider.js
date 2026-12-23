import OpenAI from 'openai'

// Only return fixed messages. SDK errors can contain credentials or request data.
export function tutorFailure(error) {
  if (error?.status === 429) return 'The shared Groq usage limit was reached. Try again later or after the daily reset.'
  if (error?.status === 413) return 'This request exceeds the Groq token limit. Shorten the question or start a new chat.'
  if (error?.code === 'missing_key') return 'The site owner needs to configure GROQ_API_KEY on the backend.'
  if (error?.status === 401)
    return 'Tutor authentication failed. The site owner needs to check the backend API key.'
  if ([403,404].includes(error?.status) || error?.code === 'invalid_model') return 'The site owner needs to check access to the configured AI model.'
  if (error?.name === 'APIConnectionTimeoutError') return 'The tutor timed out. Please try again.'
  if (error?.code === 'empty_completion') return 'Groq returned no visible answer. Please retry.'
  return 'The tutor could not generate a response. Please try again.'
}

export async function generate(instructions, input) {
  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey) throw Object.assign(new Error('Unavailable'),{code:'missing_key'})
  const model = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b'
  if (!['openai/gpt-oss-120b','openai/gpt-oss-20b'].includes(model))
    throw Object.assign(new Error('Unsupported model'),{code:'invalid_model'})

  // Use Groq's compatible endpoint exclusively, even if OpenAI credentials exist.
  const client = new OpenAI({
    apiKey, baseURL:'https://api.groq.com/openai/v1',
    project:null, organization:null, timeout:35000, maxRetries:0
  })
  // Trim older user/assistant pairs first, retaining problem context and the current turn.
  const messages = [{role:'system',content:instructions}, ...input]
  const firstPair = input.length % 2 === 0 ? 2 : 1
  while (messages.length > firstPair + 1 &&
         messages.reduce((size,m)=>size+Buffer.byteLength(m.content),0)>14000) {
    messages.splice(firstPair,2)
  }
  const response = await client.chat.completions.create({
    model, messages, max_completion_tokens:3000, reasoning_effort:'low', include_reasoning:false
  })
  const choice = response.choices?.[0]
  if (choice?.finish_reason === 'length') {
    if (!choice.message?.content?.trim())
      throw Object.assign(new Error('Empty answer'),{code:'empty_completion'})
    return {partial:choice.message.content}
  }
  if (choice?.finish_reason !== 'stop' || !choice.message?.content?.trim()) throw new Error('Empty answer')
  return choice.message.content
}
