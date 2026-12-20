/**
 * Thin bridge onto the host `llm` service for the todo sidebar plugin.
 *
 * The host composition mounts `ctx.llm` (provider registry + streaming calls).
 * The plugin uses it for two background jobs the dsh-knowledge plugin also
 * does: distilling conversations into durable memory notes, and re-organizing
 * the persona document. Everything here degrades to "unavailable" instead of
 * failing the panel when the service or a provider is missing.
 *
 * A provider/model pair can be pinned through the profile patch
 * (`config.llm = { provider, model }`); otherwise the first provider that
 * reports at least one model is used.
 */

/** No usable model route exists in this host. */
export class LlmUnavailableError extends Error {
  constructor(message) {
    super(message)
    this.name = 'LlmUnavailableError'
  }
}

/** Strip code fences and slice the outermost JSON object from a model answer. */
export function parseJsonLoosely(raw) {
  const text = String(raw).trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const body = fenced === null ? text : fenced[1].trim()
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('the model answer carries no JSON object')
  return JSON.parse(body.slice(start, end + 1))
}

/**
 * @param ctx - host context carrying `get` and the llm service.
 * @param config - optional `{ provider, model }` pin from the profile patch.
 */
export function createLlmBridge(ctx, config = {}) {
  /** The llm service, or undefined when the composition lacks it. */
  function service() {
    try {
      return typeof ctx.get === 'function' ? ctx.get('llm') : undefined
    } catch {
      return undefined
    }
  }

  /** The resolved route, once picked. */
  let route = null

  /** Pick the pinned route, else the first provider with any model. */
  async function pickRoute() {
    if (route !== null) return route
    if (typeof config.provider === 'string' && config.provider.length > 0
      && typeof config.model === 'string' && config.model.length > 0) {
      route = { provider: config.provider, model: config.model }
      return route
    }
    const llm = service()
    if (llm === undefined || typeof llm.listProviders !== 'function') {
      throw new LlmUnavailableError('the host did not mount ctx.llm')
    }
    const providers = llm.listProviders() ?? []
    for (const provider of providers) {
      let models
      try {
        models = typeof llm.listModels === 'function' ? await llm.listModels(provider.id) : []
      } catch {
        continue
      }
      const first = Array.isArray(models) ? models.find(model => typeof model?.id === 'string') : undefined
      if (first !== undefined) {
        route = { provider: provider.id, model: first.id }
        return route
      }
    }
    throw new LlmUnavailableError('no llm provider with an available model is configured')
  }

  /** Whether the host mounted the service at all (cheap readiness probe). */
  function available() {
    return service() !== undefined
  }

  /** The resolved route for diagnostics, or null before the first call. */
  function currentRoute() {
    return route === null ? null : { ...route }
  }

  /**
   * One bounded one-shot completion.
   * @param options - system prompt, user payload, budget, timeout.
   * @param options.task - short tag for the host's request routing metadata.
   */
  async function complete({ system, user, maxTokens = 800, temperature = 0, timeoutMs = 60000, task = 'todo-sidebar' }) {
    const { provider, model } = await pickRoute()
    const llm = service()
    if (llm === undefined || typeof llm.stream !== 'function') {
      throw new LlmUnavailableError('the host did not mount ctx.llm')
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(new Error('todo-sidebar model call timed out')), timeoutMs)
    let text = ''
    try {
      const stream = llm.stream({
        provider,
        model,
        messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
        system,
        maxTokens,
        temperature,
        signal: controller.signal,
        sessionId: task,
        purpose: task,
      })
      for await (const chunk of stream) {
        if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
        if (chunk?.type === 'block-end' && chunk.block?.type === 'text' && text.length === 0) {
          text = chunk.block.text ?? ''
        }
      }
    } finally {
      clearTimeout(timeout)
    }
    if (text.trim().length === 0) throw new Error('the model returned an empty answer')
    return text
  }

  /** One completion parsed as the JSON object it promised. */
  async function completeJson(options) {
    return parseJsonLoosely(await complete(options))
  }

  return { available, pickRoute, currentRoute, complete, completeJson }
}