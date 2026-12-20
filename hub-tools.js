/**
 * Model-facing tools for memory (knowledge, persona, conversation recall) and reports.
 *
 * These extend the todo tools in `index.js`. Each tool keeps its own output
 * renderer so a model sees a compact text result while the panel API returns
 * the same data as JSON.
 */

import { buildReport, saveReport } from './report.js'

/**
 * Register knowledge, session, and report tools.
 * @param ctx - host context carrying `tools`.
 * @param deps - stores and bridge owned by the plugin.
 * @returns disposers for every registration.
 */
export function registerExtraTools(ctx, { knowledge, sessions, store, vaultDir, memories, persona }) {
  const disposers = []

  disposers.push(ctx.tools.register({
    name: 'hub_kb_add',
    host: 'independent',
    description:
      'Save durable personal knowledge into the right-sidebar 个人中心 knowledge base (backed by ~/dsh-vault): '
      + 'a conversation digest, a decision, a reference note, or a useful excerpt. '
      + 'Use it after summarizing a conversation or when the user says "记到知识库", "存一下", or "以后参考". '
      + 'Always save conversation summaries here so cross-session search can find them later. '
      + 'Tags are short retrieval keys such as 会话摘要, 决策, 项目名.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        title: { type: 'string', description: 'Short descriptive title.' },
        body: { type: 'string', description: 'Full note or digest; Markdown is welcome.' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Optional retrieval tags.' },
        source: { type: 'string', description: 'Optional origin, for example session:<id>.' },
      },
      required: ['title', 'body'],
    },
    output: {
      schema: {
        type: 'object',
        properties: { ok: { type: 'boolean' }, entry: { type: 'object' }, message: { type: 'string' } },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? 'Knowledge saved.' }],
    },
    async execute(args) {
      const entry = await knowledge.add(args ?? {})
      return { ok: true, entry, message: `Saved knowledge "${entry.title}" (${entry.id}).` }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_kb_search',
    host: 'independent',
    description:
      'Search the personal knowledge base (RAG retrieval) for notes, digests, and decisions saved earlier. '
      + 'Use it before answering questions that may depend on prior work, or when the user asks "我们之前研究过什么". '
      + 'Results are ranked by a local BM25 index over paragraph chunks, with a snippet around the match.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: { type: 'string', description: 'Keywords or a natural-language question.' },
        tag: { type: 'string', description: 'Optional exact tag filter.' },
        limit: { type: 'integer', minimum: 1, maximum: 20, description: 'Maximum hits; defaults to 8.' },
      },
      required: ['query'],
    },
    output: {
      schema: {
        type: 'object',
        properties: { count: { type: 'integer' }, items: { type: 'array', items: { type: 'object' } }, text: { type: 'string' } },
        required: ['count', 'items'],
      },
      render: (_args, value) => [{ type: 'text', text: value.text ?? `${value.count} hit(s).` }],
    },
    async execute(args) {
      const items = await knowledge.search({ query: args?.query, tag: args?.tag, limit: args?.limit })
      const lines = items.length === 0
        ? ['No matching knowledge entries.']
        : items.map((item, index) => {
          const tags = item.tags.length === 0 ? '' : ` [${item.tags.join(', ')}]`
          return `${index + 1}. ${item.title}${tags} (score ${item.score}) id=${item.id}\n   ${item.snippet}`
        })
      return { count: items.length, items, text: lines.join('\n') }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_kb_list',
    host: 'independent',
    description:
      'List knowledge-base entries, optionally filtered by tag or keyword. '
      + 'Use it to inventory what the personal hub already remembers before adding duplicates.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        tag: { type: 'string', description: 'Optional exact tag filter.' },
        keyword: { type: 'string', description: 'Optional substring over title, body, tags, and source.' },
        limit: { type: 'integer', minimum: 1, maximum: 200, description: 'Maximum entries; defaults to 50.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        properties: { count: { type: 'integer' }, items: { type: 'array', items: { type: 'object' } }, text: { type: 'string' } },
        required: ['count', 'items'],
      },
      render: (_args, value) => [{ type: 'text', text: value.text ?? `${value.count} entr(ies).` }],
    },
    async execute(args) {
      const items = await knowledge.list({ tag: args?.tag, keyword: args?.keyword, limit: args?.limit ?? 50 })
      const lines = items.length === 0
        ? ['The knowledge base has no matching entries.']
        : items.map((item, index) => {
          const tags = item.tags.length === 0 ? '' : ` [${item.tags.join(', ')}]`
          const source = item.source === null ? '' : ` source=${item.source}`
          return `${index + 1}. ${item.title}${tags}${source} id=${item.id}`
        })
      return { count: items.length, items: items.map(({ body, ...rest }) => rest), text: lines.join('\n') }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_kb_remove',
    host: 'independent',
    description: 'Delete one knowledge-base entry by exact id or an unambiguous title keyword.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        idOrTitle: { type: 'string', description: 'Entry id or an unambiguous title keyword.' },
      },
      required: ['idOrTitle'],
    },
    output: {
      schema: {
        type: 'object',
        properties: { ok: { type: 'boolean' }, message: { type: 'string' } },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? 'Knowledge removed.' }],
    },
    async execute(args) {
      const entry = await knowledge.remove(args?.idOrTitle)
      return { ok: true, entry, message: `Removed knowledge "${entry.title}".` }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_session_search',
    host: 'independent',
    description:
      'Full-text search across the user\'s prior dsh conversations (all sessions in this profile), returning the '
      + 'strongest matching excerpt from each conversation. Use it when the user asks "上次那个问题", '
      + '"之前我们聊过…", or needs context that may live in another conversation. '
      + 'Follow a useful hit with hub_session_read to read the conversation, then hub_kb_add to save its digest.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: { type: 'string', description: 'Full-text query; treated as data, not FTS syntax.' },
        limit: { type: 'integer', minimum: 1, maximum: 20, description: 'Maximum session hits; defaults to 10.' },
      },
      required: ['query'],
    },
    output: {
      schema: {
        type: 'object',
        properties: { ok: { type: 'boolean' }, count: { type: 'integer' }, items: { type: 'array', items: { type: 'object' } }, text: { type: 'string' } },
        required: ['ok', 'count', 'items'],
      },
      render: (_args, value) => [{ type: 'text', text: value.text ?? `${value.count} session(s).` }],
    },
    async execute(args) {
      if (!sessions.available()) {
        return { ok: false, count: 0, items: [], text: 'Session search is unavailable: neither the host session service nor the on-disk session store is readable.' }
      }
      const items = await sessions.search({ query: args?.query, limit: args?.limit ?? 10 })
      const lines = items.length === 0
        ? ['No matching conversations.']
        : items.map((item, index) => {
          const title = item.title ?? '(untitled session)'
          return `${index + 1}. ${title} · ${item.createdAt.slice(0, 10)} id=${item.id}\n   ${item.snippet}`
        })
      return { ok: true, count: items.length, items, text: lines.join('\n') }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_session_read',
    host: 'independent',
    description:
      'Read one prior conversation as a bounded user/assistant transcript, for summarizing or extracting decisions. '
      + 'The result includes a quick local excerpt and the transcript. After summarizing, save the digest with '
      + 'hub_kb_add (tags should include 会话摘要) so it becomes searchable knowledge.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'string', description: 'Session id from hub_session_search or the sidebar conversation list.' },
        maxChars: { type: 'integer', minimum: 1000, maximum: 20000, description: 'Transcript character budget; defaults to 12000.' },
      },
      required: ['id'],
    },
    output: {
      schema: {
        type: 'object',
        properties: { ok: { type: 'boolean' }, title: { type: 'string' }, excerpt: { type: 'string' }, transcript: { type: 'string' }, message: { type: 'string' } },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? value.transcript ?? 'Session read.' }],
    },
    async execute(args) {
      if (!sessions.available()) {
        return { ok: false, message: 'Session read is unavailable: neither the host session service nor the on-disk session store is readable.' }
      }
      const detail = await sessions.read(args?.id)
      const budget = Math.min(20000, Math.max(1000, Number(args?.maxChars) || 12000))
      const transcript = detail.transcript.length > budget ? `${detail.transcript.slice(0, budget)}…` : detail.transcript
      const title = detail.title ?? '(untitled session)'
      return {
        ok: true,
        title,
        excerpt: detail.excerpt,
        transcript,
        message: `Session: ${title}\n\n${transcript}`,
      }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_memory_distill',
    host: 'independent',
    description:
      'Distill the user\'s earlier conversations into durable memory notes for the personal hub. '
      + 'The host scans persisted dsh sessions that changed since the last pass, asks the model for the reusable '
      + 'takeaways (decisions, preferences, methods, lessons, follow-ups), drops notes already covered by the knowledge '
      + 'base, and stores the rest as knowledge entries tagged with status "auto". '
      + 'Use it when the user asks to 整理记忆 / 记住这些对话, or after a long working session worth remembering. '
      + 'Safe to call repeatedly: unchanged conversations are skipped, so only new activity is processed.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 10, description: 'Maximum conversations to process this pass; defaults to 2.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          processed: { type: 'integer' },
          created: { type: 'integer' },
          skipped: { type: 'integer' },
          failures: { type: 'array', items: { type: 'object' } },
          message: { type: 'string' },
        },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? 'Memory distilled.' }],
    },
    async execute(args) {
      if (memories === undefined) {
        return { ok: false, message: 'Memory distillation is not configured in this host.' }
      }
      const state = await memories.status()
      if (!state.available) {
        return { ok: false, message: state.lastError ?? 'Memory distillation is unavailable: the host did not mount ctx.llm or the session store is unreadable.' }
      }
      const result = await memories.run({ limit: args?.limit ?? 2 })
      if (result.running === true) {
        return { ok: true, processed: 0, created: 0, skipped: 0, failures: [], message: 'A memory pass is already running; retry when it finishes.' }
      }
      const counts = await knowledge.counts()
      const failures = result.failures ?? []
      const message = `Processed ${result.processed} conversation(s): ${result.created} new memory note(s), ${result.skipped} duplicate(s) skipped`
        + `${failures.length === 0 ? '' : `, ${failures.length} failed`}. Knowledge base holds ${counts.total} entries.`
      return { ok: true, processed: result.processed, created: result.created, skipped: result.skipped, failures, message }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_report_generate',
    host: 'independent',
    description:
      'Generate a Chinese/English period report from the personal todos: week, month, or year, optionally narrowed '
      + 'to one category or one project. The report is deterministic (counts and lists from todos.json), and is saved '
      + 'as Markdown under ~/dsh-vault/reports unless save is false. Use it for 周报, 月报, 年终总结, or "总结一下这周".',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        range: { type: 'string', enum: ['week', 'month', 'year'], description: 'Report period; defaults to week.' },
        offset: { type: 'integer', description: 'Periods back from the current one; 0 means the current week/month/year.' },
        category: { type: 'string', description: 'Optional exact category scope.' },
        project: { type: 'string', description: 'Optional exact project scope.' },
        save: { type: 'boolean', description: 'Save the Markdown under reports/; defaults to true.' },
        lang: { type: 'string', enum: ['zh', 'en'], description: 'Report language; defaults to zh.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          label: { type: 'string' },
          markdown: { type: 'string' },
          saved: { type: 'object' },
          message: { type: 'string' },
        },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? value.markdown ?? 'Report generated.' }],
    },
    async execute(args) {
      const items = await store.list({ status: 'all' })
      const entries = await knowledge.list({ limit: 1000 })
      const report = buildReport(items, entries, {
        range: args?.range ?? 'week',
        offset: Number(args?.offset ?? 0),
        category: args?.category,
        project: args?.project,
        lang: args?.lang === 'en' ? 'en' : 'zh',
      })
      const shouldSave = args?.save !== false
      const saved = shouldSave ? await saveReport(vaultDir, report) : null
      return {
        ok: true,
        label: report.label,
        markdown: report.markdown,
        saved,
        message: `${report.markdown}${saved === null ? '' : `\n\nSaved to ${saved.filePath}`}`,
      }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_persona_read',
    host: 'independent',
    description:
      'Read the user\'s about-me profile (persona.md in the personal hub vault). It records who the user is, '
      + 'what they work on, their preferences, and current goals. Read it at the start of a personal task, '
      + 'or before generating a report or saving a digest, so answers fit the user.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
    output: {
      schema: {
        type: 'object',
        properties: { ok: { type: 'boolean' }, path: { type: 'string' }, content: { type: 'string' } },
        required: ['ok', 'content'],
      },
      render: (_args, value) => [{
        type: 'text',
        text: value.content.trim() === ''
          ? 'The about-me profile is empty. Ask the user for a short self-introduction, then save it with hub_persona_update.'
          : value.content,
      }],
    },
    async execute() {
      const persona = await knowledge.getPersona()
      return { ok: true, path: persona.path, content: persona.content }
    },
  }))

  disposers.push(ctx.tools.register({
    name: 'hub_persona_update',
    host: 'independent',
    description:
      'Replace the user\'s about-me profile after reading their memory (hub_kb_list / hub_session_search) '
      + 'and their previous profile (hub_persona_read). Write in the first person: who they are, what they '
      + 'care about, working preferences, and current goals. Only rewrite when the user asks, or when asked to '
      + 'organize their memory; pass the full new Markdown text, not a diff.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        content: { type: 'string', description: 'Full replacement Markdown for persona.md.' },
      },
      required: ['content'],
    },
    output: {
      schema: {
        type: 'object',
        properties: { ok: { type: 'boolean' }, path: { type: 'string' }, message: { type: 'string' } },
        required: ['ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.message ?? 'Persona updated.' }],
    },
    async execute(args) {
      if (typeof args?.content !== 'string') throw new Error('content must be a string')
      const content = args.content
      const personaDoc = await knowledge.savePersona(content)
      if (persona !== undefined) await persona.touch({ manual: true })
      return { ok: true, path: personaDoc.path, message: `Updated the about-me profile (${content.length} chars).` }
    },
  }))

  return disposers
}