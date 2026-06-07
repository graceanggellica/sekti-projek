const OpenAI = require('openai');
require('dotenv').config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function main() {
  console.log('API Key set:', !!process.env.OPENAI_API_KEY);
  try {
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{role: 'user', content: 'Say hello in JSON { "hello": "world" }'}],
      response_format: { type: 'json_object' }
    });
    console.log(res.choices[0].message.content);
  } catch (e) {
    console.error('Error:', e.message);
  }
}
main();
