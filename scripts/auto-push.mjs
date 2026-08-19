// Preload shim: make Payload's dev schema push non-interactive.
// The @payloadcms/drizzle pushDevSchema uses the `prompts` library for a
// confirm dialog; under a non-TTY CI/sandbox it cancels and exits without
// pushing. We override `prompts` to auto-accept so the schema actually applies.
import Module from 'node:module'

const orig = Module._load
Module._load = function (request, parent, isMain) {
  if (request === 'prompts' || request.endsWith('/prompts')) {
    const proxy = new Proxy(
      async (questions, _opts) => {
        const list = Array.isArray(questions) ? questions : [questions]
        const out = {}
        for (const q of list) out[q.name] = q.type === 'confirm' ? true : q.initial ?? ''
        return out
      },
      {
        get(_t, prop) {
          // support `prompts({...})` and `prompts.autocomplete` etc.
          if (prop === 'default') return undefined
          return async (questions, _opts) => {
            const list = Array.isArray(questions) ? questions : [questions]
            const out = {}
            for (const q of list) out[q.name] = q.type === 'confirm' ? true : q.initial ?? ''
            return out
          }
        },
        apply(_t, _this, args) {
          const questions = args[0]
          const list = Array.isArray(questions) ? questions : [questions]
          const out = {}
          for (const q of list) out[q.name] = q.type === 'confirm' ? true : q.initial ?? ''
          return Promise.resolve(out)
        },
      },
    )
    return proxy
  }
  return orig.apply(this, arguments)
}
