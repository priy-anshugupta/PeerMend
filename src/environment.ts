export const hosted = !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
export const aiLabel = hosted ? 'Workers AI' : 'Local AI'
export const aiDetail = hosted
  ? 'Cloudflare processes the question and selected evidence when you ask. Do not include secrets.'
  : 'Use Qwen 3 (1.7B) through Ollama on this computer. Questions and case evidence stay local.'
export const aiOffline = hosted
  ? 'The hosted assistant is unavailable. Guided help and the scripted Playground still work.'
  : 'Local AI is unavailable. Check Ollama or switch to guided help.'
