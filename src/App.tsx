import { Client, type IMessage } from '@stomp/stompjs'
import { useEffect, useMemo, useRef, useState } from 'react'

type MessageStatus = 'SENDING' | 'SENT'
type Theme = 'dark' | 'light'

interface ChatMessage {
  id?: number
  roomId: number
  seq?: number
  senderId: number
  clientMsgId: string
  content: string
  messageType?: string
  createdAt?: string
  status?: MessageStatus
}

interface ChatRoomResponse {
  id: number
  name: string
  lastSeq: number
  createdAt: string
}

const DEFAULT_ROOM_ID = 1
const DEFAULT_USER_ID = 1
const THEME_KEY = 'chathub-theme'

function getInitialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY)
  return saved === 'light' ? 'light' : 'dark'
}

function wsUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/ws-chat`
}

function formatTime(value?: string) {
  if (!value) return '방금'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

function sortMessages(items: ChatMessage[]) {
  return [...items].sort((a, b) => {
    const seqA = a.seq ?? Number.MAX_SAFE_INTEGER
    const seqB = b.seq ?? Number.MAX_SAFE_INTEGER
    if (seqA !== seqB) return seqA - seqB
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : Number.MAX_SAFE_INTEGER
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : Number.MAX_SAFE_INTEGER
    if (timeA !== timeB) return timeA - timeB
    return a.clientMsgId.localeCompare(b.clientMsgId)
  })
}

function mergeIncoming(prev: ChatMessage[], incoming: ChatMessage) {
  const next = [...prev]
  const byClientMsgId = next.findIndex((m) => m.clientMsgId === incoming.clientMsgId)
  if (byClientMsgId !== -1) {
    next[byClientMsgId] = { ...next[byClientMsgId], ...incoming, status: 'SENT' }
    return sortMessages(next)
  }

  if (incoming.id != null && next.some((m) => m.id === incoming.id)) {
    return sortMessages(next)
  }

  next.push({ ...incoming, status: 'SENT' })
  return sortMessages(next)
}

function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [roomIdInput, setRoomIdInput] = useState(String(DEFAULT_ROOM_ID))
  const [userIdInput, setUserIdInput] = useState(String(DEFAULT_USER_ID))
  const [roomName, setRoomName] = useState('일반 채팅방')
  const [connected, setConnected] = useState(false)
  const [statusText, setStatusText] = useState('연결 안 됨')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const clientRef = useRef<Client | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  const roomId = useMemo(() => {
    const value = Number(roomIdInput)
    return Number.isFinite(value) && value > 0 ? value : null
  }, [roomIdInput])

  const userId = useMemo(() => {
    const value = Number(userIdInput)
    return Number.isFinite(value) && value > 0 ? value : null
  }, [userIdInput])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      const el = listRef.current
      if (!el) return
      el.scrollTop = el.scrollHeight
    })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages.length])

  const loadHistory = async (targetRoomId: number) => {
    setLoadingHistory(true)
    try {
      const res = await fetch(`/api/rooms/${targetRoomId}/messages?afterSeq=0&limit=200`)
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `메시지 조회 실패 (${res.status})`)
      }
      const data = (await res.json()) as ChatMessage[]
      setMessages(sortMessages(data.map((m) => ({ ...m, status: 'SENT' }))))
      setError(null)
      scrollToBottom()
    } catch (e) {
      setError(e instanceof Error ? e.message : '메시지 조회 중 오류가 발생했습니다.')
    } finally {
      setLoadingHistory(false)
    }
  }

  const disconnect = async () => {
    const client = clientRef.current
    clientRef.current = null
    if (client) {
      await client.deactivate()
    }
    setConnected(false)
    setStatusText('연결 안 됨')
  }

  const connect = async () => {
    if (!roomId || !userId) {
      setError('roomId와 userId를 올바르게 입력하세요.')
      return
    }

    await disconnect()
    setError(null)
    setStatusText('연결 중...')

    const client = new Client({
      brokerURL: wsUrl(),
      connectHeaders: {
        'X-User-Id': String(userId),
      },
      reconnectDelay: 3000,
      debug: () => {},
      onConnect: () => {
        setConnected(true)
        setStatusText(`연결됨 (room #${roomId}, user #${userId})`)
        client.subscribe(`/topic/rooms.${roomId}`, (frame: IMessage) => {
          const incoming = JSON.parse(frame.body) as ChatMessage
          setMessages((prev) => mergeIncoming(prev, incoming))
        })
        client.subscribe('/user/queue/errors', (frame: IMessage) => {
          try {
            const payload = JSON.parse(frame.body) as { error?: string }
            setError(payload.error || '메시지 처리 중 오류가 발생했습니다.')
          } catch {
            setError(frame.body || '메시지 처리 중 오류가 발생했습니다.')
          }
        })
        void loadHistory(roomId)
      },
      onStompError: (frame) => {
        setError(frame.headers['message'] || 'STOMP 오류가 발생했습니다.')
      },
      onWebSocketClose: () => {
        setConnected(false)
        setStatusText('연결 종료됨 (재연결 시도 중일 수 있음)')
      },
      onWebSocketError: () => {
        setError('WebSocket 연결에 실패했습니다. 백엔드 서버 상태를 확인하세요.')
      },
    })

    clientRef.current = client
    client.activate()
  }

  useEffect(() => {
    return () => {
      void disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sendMessage = () => {
    if (!roomId || !userId) {
      setError('roomId와 userId를 먼저 설정하세요.')
      return
    }
    const content = input.trim()
    if (!content || !clientRef.current?.connected) return

    const clientMsgId = crypto.randomUUID()
    const optimistic: ChatMessage = {
      roomId,
      senderId: userId,
      clientMsgId,
      content,
      messageType: 'TEXT',
      status: 'SENDING',
      createdAt: new Date().toISOString(),
    }

    setMessages((prev) => sortMessages([...prev, optimistic]))
    clientRef.current.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({
        roomId,
        clientMsgId,
        content,
        messageType: 'TEXT',
      }),
    })
    setInput('')
  }

  const createRoom = async () => {
    const name = roomName.trim()
    if (!name) {
      setError('방 이름을 입력하세요.')
      return
    }
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (!res.ok) throw new Error(`방 생성 실패 (${res.status})`)
      const room = (await res.json()) as ChatRoomResponse
      setRoomIdInput(String(room.id))
      setMessages([])
      setError(null)
      setStatusText(`방 생성됨 (#${room.id}). 연결 버튼을 눌러 입장하세요.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '방 생성 중 오류가 발생했습니다.')
    }
  }

  const joinRoom = async () => {
    if (!roomId || !userId) {
      setError('roomId와 userId를 올바르게 입력하세요.')
      return
    }
    try {
      const res = await fetch(`/api/rooms/${roomId}/members?userId=${userId}`, { method: 'POST' })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `방 참여 실패 (${res.status})`)
      }
      setError(null)
      setStatusText(`room #${roomId}에 user #${userId} 참여 완료`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '방 참여 중 오류가 발생했습니다.')
    }
  }

  const handleInputKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 lg:flex-row">
        <aside className="w-full rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 lg:w-80">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">Chathub</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">그룹 채팅</h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">STOMP/WebSocket으로 백엔드와 실시간으로 메시지를 주고받습니다.</p>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              aria-label="설정 열기"
              aria-expanded={settingsOpen}
              title="설정"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            </button>
          </div>

          {settingsOpen && (
            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">설정</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">로컬에 저장됨</span>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">테마</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      theme === 'light'
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    라이트
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      theme === 'dark'
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    다크
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">기본값은 다크 테마입니다.</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">사용자 ID</label>
              <input
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                value={userIdInput}
                onChange={(e) => setUserIdInput(e.target.value)}
                placeholder="예: 1"
                inputMode="numeric"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Room ID</label>
              <input
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                value={roomIdInput}
                onChange={(e) => setRoomIdInput(e.target.value)}
                placeholder="예: 1"
                inputMode="numeric"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={connect}
                className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                연결
              </button>
              <button
                type="button"
                onClick={() => void disconnect()}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                해제
              </button>
            </div>

            <button
              type="button"
              onClick={joinRoom}
              className="w-full rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/70"
            >
              현재 사용자 방 참여
            </button>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">새 방 이름</label>
              <div className="flex gap-2">
                <input
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="방 이름"
                />
                <button
                  type="button"
                  onClick={createRoom}
                  className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  생성
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/70">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-500'}`} />
                <span className="font-medium text-slate-800 dark:text-slate-200">{connected ? '온라인' : '오프라인'}</span>
              </div>
              <p className="mt-2 break-words text-slate-600 dark:text-slate-400">{statusText}</p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">전송: /app/chat.send · 구독: /topic/rooms.{roomId || '{roomId}'}</p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}
          </div>
        </aside>

        <main className="flex min-h-[75vh] min-w-0 flex-1 flex-col rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Room #{roomId ?? '-'}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">그룹 멤버들과 실시간 대화를 나눠보세요.</p>
            </div>
            <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              내 사용자 ID: {userId ?? '-'}
            </div>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-5 dark:bg-slate-950/50">
            {loadingHistory && (
              <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">메시지 불러오는 중...</div>
            )}

            {!loadingHistory && messages.length === 0 && (
              <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
                <p className="text-base font-semibold text-slate-800 dark:text-slate-100">아직 메시지가 없습니다</p>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">방에 참여한 뒤 첫 메시지를 보내보세요.</p>
              </div>
            )}

            {messages.map((message) => {
              const mine = userId != null && message.senderId === userId
              return (
                <div key={message.clientMsgId || `${message.id}`} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[78%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                    <div className={`mb-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 ${mine ? 'flex-row-reverse' : ''}`}>
                      <span className="font-medium">{mine ? '나' : `사용자 ${message.senderId}`}</span>
                      <span>#{message.seq ?? '-'}</span>
                    </div>
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm leading-6 shadow-sm ${
                        mine
                          ? 'rounded-br-md bg-indigo-600 text-white'
                          : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    </div>
                    <div className={`mt-1 flex items-center gap-2 text-[11px] ${mine ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}>
                      <span>{formatTime(message.createdAt)}</span>
                      {mine && <span>{message.status === 'SENDING' ? '전송 중...' : '전송됨'}</span>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <footer className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-end gap-3">
              <textarea
                className="min-h-[52px] max-h-40 flex-1 resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                placeholder={connected ? '메시지를 입력하세요. Enter로 전송, Shift+Enter로 줄바꿈' : '먼저 연결하세요.'}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleInputKeyDown}
                disabled={!connected}
              />
              <button
                type="button"
                onClick={sendMessage}
                disabled={!connected || !input.trim()}
                className="h-[52px] rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
              >
                전송
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              백엔드에 메시지를 저장한 뒤(DB 커밋 후) STOMP 브로드캐스트로 방 전체에 전달됩니다.
            </p>
          </footer>
        </main>
      </div>
    </div>
  )
}

export default App
