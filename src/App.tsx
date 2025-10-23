import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Send, MessageCircle, X, ExternalLink, Zap, CheckCircle2, AlertTriangle } from 'lucide-react'
import parseLLMJson from '@/utils/jsonParser'
import { cn } from '@/lib/utils'

// Types
interface Source {
  title: string
  url: string
  snippet: string
}

interface RelatedArticle {
  title: string
  url: string
}

interface Metadata {
  query_processed: string
  knowledge_base_hits: number
  response_time: string
  conversation_turn: number
}

interface AgentResponse {
  response: string
  sources: Source[]
  confidence: number
  is_confident: boolean
  fallback_offered: boolean
  related_articles: RelatedArticle[]
  metadata: Metadata
}

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  data?: AgentResponse
  timestamp: Date
  isLoading?: boolean
}

// Utility to generate random IDs
function generateId(prefix: string = ''): string {
  return `${prefix}${Math.random().toString(36).substring(2, 11)}`
}

// Chat message bubble component
function MessageBubble({ message, isUser }: { message: Message; isUser: boolean }) {
  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="bg-blue-600 text-white rounded-2xl rounded-tr-none px-4 py-3 max-w-xs lg:max-w-sm break-words">
          <p className="text-sm">{message.content}</p>
          <p className="text-xs opacity-75 mt-1">{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
      </div>
    )
  }

  if (message.isLoading) {
    return (
      <div className="flex justify-start mb-4">
        <div className="bg-gray-100 rounded-2xl rounded-tl-none px-4 py-3 max-w-xs lg:max-w-sm">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
          </div>
        </div>
      </div>
    )
  }

  const data = message.data
  if (!data) {
    return (
      <div className="flex justify-start mb-4">
        <div className="bg-gray-100 rounded-2xl rounded-tl-none px-4 py-3 max-w-xs lg:max-w-sm break-words">
          <p className="text-sm text-gray-800">{message.content}</p>
          <p className="text-xs opacity-60 mt-1">{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start mb-4">
      <div className="bg-gray-50 border border-gray-200 rounded-2xl rounded-tl-none px-4 py-3 max-w-lg break-words space-y-3">
        {/* Main response */}
        <div>
          <p className="text-sm text-gray-800 leading-relaxed">{data.response}</p>
          <p className="text-xs opacity-60 mt-2">{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
        </div>

        {/* Confidence indicator */}
        <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
          {data.is_confident ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span className="text-xs text-green-700 font-medium">Confident answer</span>
              <Badge variant="secondary" className="ml-auto text-xs">{Math.round(data.confidence * 100)}% confident</Badge>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-xs text-amber-700 font-medium">Low confidence</span>
              <Badge variant="secondary" className="ml-auto text-xs">{Math.round(data.confidence * 100)}% confident</Badge>
            </>
          )}
        </div>

        {/* Sources */}
        {data.sources.length > 0 && (
          <div className="pt-2 border-t border-gray-200">
            <p className="text-xs font-semibold text-gray-700 mb-2">Sources:</p>
            <div className="space-y-2">
              {data.sources.map((source, idx) => (
                <div key={idx} className="bg-white rounded-lg p-2 border border-gray-200 hover:border-blue-300 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-blue-600 hover:underline block truncate"
                      >
                        {source.title}
                      </a>
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">{source.snippet}</p>
                    </div>
                    <ExternalLink className="w-3 h-3 text-gray-400 flex-shrink-0 mt-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Related articles */}
        {data.related_articles.length > 0 && (
          <div className="pt-2 border-t border-gray-200">
            <p className="text-xs font-semibold text-gray-700 mb-2">Related articles:</p>
            <div className="space-y-1">
              {data.related_articles.map((article, idx) => (
                <a
                  key={idx}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                >
                  <span>{article.title}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Fallback escalation */}
        {!data.is_confident && (
          <div className="pt-2 border-t border-gray-200">
            <p className="text-xs text-gray-700 mb-2">Not what you were looking for?</p>
            <Button
              size="sm"
              variant="outline"
              className="w-full text-xs h-7"
              onClick={() => window.open('mailto:support@company.com?subject=Support%20Request', '_blank')}
            >
              Contact support
            </Button>
          </div>
        )}

        {/* Metadata */}
        <div className="pt-2 border-t border-gray-200">
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
            <div>
              <span className="font-semibold">KB Hits:</span> {data.metadata.knowledge_base_hits}
            </div>
            <div>
              <span className="font-semibold">Response:</span> {data.metadata.response_time}
            </div>
            <div className="col-span-2">
              <span className="font-semibold">Turn:</span> {data.metadata.conversation_turn}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Main chat widget component
function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      type: 'agent',
      content: "👋 Hi! I'm here to help answer your questions about our product. Ask me anything!",
      timestamp: new Date(),
    },
  ])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [refreshTime, setRefreshTime] = useState(new Date())

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  // Call agent API
  async function callAgent(userMessage: string): Promise<AgentResponse | null> {
    try {
      const userId = generateId('user_')
      const sessionId = generateId('session_')
      const agentId = '68fa5f66058210757bf62861'

      const response = await fetch('https://agent-prod.studio.lyzr.ai/v3/inference/chat/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'sk-default-obhGvAo6gG9YT9tu6ChjyXLqnw7TxSGY',
        },
        body: JSON.stringify({
          user_id: userId,
          agent_id: agentId,
          session_id: sessionId,
          message: userMessage,
        }),
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()

      // Parse the response content
      let agentData: AgentResponse | null = null

      if (data.data && typeof data.data === 'string') {
        agentData = parseLLMJson(data.data, null)
      } else if (data.data && typeof data.data === 'object') {
        agentData = data.data as AgentResponse
      }

      if (!agentData) {
        throw new Error('Invalid response format')
      }

      return agentData
    } catch (error) {
      console.error('Error calling agent:', error)
      return null
    }
  }

  // Handle message submission
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!inputValue.trim()) return

    // Add user message
    const userMessage: Message = {
      id: generateId('msg_'),
      type: 'user',
      content: inputValue,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    // Add loading indicator
    const loadingMsg: Message = {
      id: generateId('msg_'),
      type: 'agent',
      content: '',
      timestamp: new Date(),
      isLoading: true,
    }
    setMessages(prev => [...prev, loadingMsg])

    // Call agent
    const response = await callAgent(userMessage.content)

    // Remove loading indicator and add response
    setIsLoading(false)
    setMessages(prev => {
      const filtered = prev.filter(m => !m.isLoading)
      return [
        ...filtered,
        {
          id: generateId('msg_'),
          type: 'agent',
          content: response?.response || 'Sorry, I encountered an error. Please try again.',
          data: response || undefined,
          timestamp: new Date(),
        },
      ]
    })
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 font-sans">
      {isOpen ? (
        <Card className="w-96 h-[32rem] flex flex-col shadow-2xl rounded-2xl border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h2 className="font-semibold text-sm">Chat Support</h2>
                <p className="text-xs opacity-90">Powered by AI</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-blue-500 rounded-lg transition-colors"
              aria-label="Close chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4 bg-white">
            <div className="space-y-2">
              {messages.map(msg => (
                <MessageBubble key={msg.id} message={msg} isUser={msg.type === 'user'} />
              ))}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          {/* Footer info */}
          <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
            <p className="text-xs text-gray-600 text-center">
              Last refresh: {refreshTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 bg-white rounded-b-2xl">
            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="Ask a question..."
                disabled={isLoading}
                className="rounded-full text-sm"
              />
              <Button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                size="sm"
                className="rounded-full px-4 bg-blue-600 hover:bg-blue-700"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2">💡 Pro tip: Be specific with your questions</p>
          </form>
        </Card>
      ) : (
        <button
          onClick={() => {
            setIsOpen(true)
            setRefreshTime(new Date())
          }}
          className={cn(
            'w-14 h-14 rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center',
            'bg-blue-600 hover:bg-blue-700 text-white',
            'animate-bounce'
          )}
          aria-label="Open chat"
          title="Open chat support"
        >
          <MessageCircle className="w-7 h-7" />
        </button>
      )}
    </div>
  )
}

// Demo page showing the widget in action
function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-800/50 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <h1 className="text-4xl font-bold mb-2">AI Support Chat Widget</h1>
          <p className="text-slate-400">Intercom-style customer support powered by AI</p>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left: Description */}
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-4">Features</h2>
              <ul className="space-y-3 text-slate-300">
                <li className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Natural language question answering</span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Source citations with URLs and excerpts</span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Confidence scoring and indicators</span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Related article recommendations</span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Human escalation fallback</span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Response metadata & analytics</span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Fully responsive & accessible design</span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
              <div className="flex gap-2 mb-2">
                <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <p className="text-sm font-semibold text-blue-300">How to use</p>
              </div>
              <p className="text-sm text-slate-400">
                Click the blue chat bubble in the bottom-right corner to open the widget. Ask any question about our product, and the AI will search our knowledge base to provide helpful answers with citations.
              </p>
            </div>
          </div>

          {/* Right: Info box */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 space-y-4">
            <h3 className="text-xl font-bold">About This Widget</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              This is a fully functional customer support chat widget that integrates with AI agents. It provides instant answers to customer questions by searching through your knowledge base, FAQs, and documentation.
            </p>
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-semibold text-slate-200 mb-1">Response Includes:</p>
                <ul className="text-slate-400 space-y-1 ml-4">
                  <li>• Natural conversational answer</li>
                  <li>• Relevant source materials</li>
                  <li>• Confidence score (0-100%)</li>
                  <li>• Related article links</li>
                  <li>• Response metadata</li>
                </ul>
              </div>
              <div>
                <p className="font-semibold text-slate-200 mb-1">Design:</p>
                <ul className="text-slate-400 space-y-1 ml-4">
                  <li>• Modern Intercom-style interface</li>
                  <li>• Mobile responsive</li>
                  <li>• Keyboard accessible</li>
                  <li>• WCAG compliant</li>
                  <li>• Typing indicators</li>
                </ul>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-700">
              <p className="text-xs text-slate-500">
                Powered by Lyzr AI Agent API
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat widget */}
      <ChatWidget />
    </div>
  )
}

export default App