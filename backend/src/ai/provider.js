import OpenAI from 'openai'

export async function generate(instructions, input) {
  if (!process.env.OPENAI_API_KEY) throw new Error('Unavailable')
  const client = new OpenAI({timeout:35000, maxRetries:0})
  const response = await client.responses.create({
    model:process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    store:false, instructions, input, max_output_tokens:2000
  })
  if (response.status !== 'completed' || !response.output_text?.trim()) throw new Error('Incomplete')
  return response.output_text
}
