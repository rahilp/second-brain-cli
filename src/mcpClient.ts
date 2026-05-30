import { loadConfig } from './config.js'

interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: number
  method: string
  params?: unknown
}

interface JsonRpcResponse {
  jsonrpc: '2.0'
  id: number
  result?: { content: Array<{ type: string; text: string }> }
  error?: { code: number; message: string }
}

async function readJsonRpc(res: Response): Promise<JsonRpcResponse | null> {
  const ct = res.headers.get('content-type') ?? ''
  if (ct.includes('text/event-stream')) {
    const body = await res.text()
    for (const line of body.split('\n')) {
      if (!line.startsWith('data: ')) continue
      try {
        const msg = JSON.parse(line.slice(6))
        if (msg && ('result' in msg || 'error' in msg)) return msg as JsonRpcResponse
      } catch {}
    }
    return null
  }
  return res.json() as Promise<JsonRpcResponse>
}

export async function mcpToolCall(toolName: string, args: Record<string, unknown>): Promise<string> {
  const { workerUrl, authToken } = loadConfig()
  const endpoint = `${workerUrl.replace(/\/$/, '')}/mcp`

  const post = (body: JsonRpcRequest, extra: Record<string, string> = {}) =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Authorization': `Bearer ${authToken}`,
        ...extra,
      },
      body: JSON.stringify(body),
    })

  const initRes = await post({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'brain-cli', version: '0.1.0' },
    },
  })

  if (!initRes.ok) throw new Error(`MCP init failed: ${initRes.status}`)

  const sessionHeader: Record<string, string> = {}
  const sessionId = initRes.headers.get('mcp-session-id')
  if (sessionId) sessionHeader['mcp-session-id'] = sessionId

  const toolRes = await post(
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: toolName, arguments: args } },
    sessionHeader
  )

  if (!toolRes.ok) throw new Error(`MCP error ${toolRes.status}: ${await toolRes.text()}`)

  const msg = await readJsonRpc(toolRes)
  if (!msg) throw new Error('Empty MCP response')
  if (msg.error) throw new Error(msg.error.message)

  return msg.result?.content?.map(c => c.text).join('') ?? ''
}
