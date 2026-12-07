import { Client, type IMessage } from '@stomp/stompjs'
import { useEffect, useMemo, useRef, useState } from 'react'

type MessageStatus = 'SENDING' | 'SENT' | 'FAILED'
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

interface AuthUser {
  _id: number
  email: string
  name: string
  type: string
  loginType?: string
  phone?: string
  address?: string
  createdAt?: string
  updatedAt?: string
  notifications?: number
}

interface AuthSession {
  user: AuthUser
  accessToken: string
  refreshToken: string
}

interface LoginResponse {
  ok: number
  item: AuthUser & {
    token: {
      accessToken: string
      refreshToken: string
    }
  }
}

const DEFAULT_ROOM_ID = 1
const THEME_KEY = 'chathub-theme'
const SESSION_KEY = 'chathub-session'
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential: string }) => void
          }) => void
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
          prompt: () => void
        }
      }
    }
  }
}

interface GoogleJwtPayload {
  sub: string
  email?: string
  name?: string
  picture?: string
}

function getInitialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY)
  return saved === 'light' ? 'light' : 'dark'
}

function getInitialSession(): AuthSession | null {
  const raw = localStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AuthSession
    if (!parsed?.accessToken || !parsed?.user?._id) return null
    return parsed
  } catch {
    return null
  }
}

function decodeGoogleCredential(credential: string): GoogleJwtPayload {
  const parts = credential.split('.')
  if (parts.length < 2) throw new Error('Google 인증 응답 형식이 올바르지 않습니다.')
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
  const json = decodeURIComponent(
    Array.from(atob(padded))
      .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
      .join(''),
  )
  return JSON.parse(json) as GoogleJwtPayload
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

async function apiFetch(input: string, init: RequestInit = {}, accessToken?: string) {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  return fetch(input, { ...init, headers })
}

function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [session, setSession] = useState<AuthSession | null>(getInitialSession)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [signupName, setSignupName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)
  const googleButtonRef = useRef<HTMLDivElement | null>(null)

  const [roomIdInput, setRoomIdInput] = useState(String(DEFAULT_ROOM_ID))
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

  const userId = session?.user._id ?? null

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  }, [session])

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

  const loadHistory = async (targetRoomId: number, accessToken?: string) => {
    setLoadingHistory(true)
    try {
      const res = await apiFetch(`/api/rooms/${targetRoomId}/messages?afterSeq=0&limit=200`, {}, accessToken)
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
    if (!roomId || !userId || !session) {
      setError('roomId 또는 로그인 세션을 확인하세요.')
      return
    }

    await disconnect()
    setError(null)
    setStatusText('연결 중...')

    const client = new Client({
      brokerURL: wsUrl(),
      connectHeaders: {
        'X-User-Id': String(userId),
        Authorization: `Bearer ${session.accessToken}`,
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
          setMessages((prev) =>
            prev.map((m) => (m.status === 'SENDING' ? { ...m, status: 'FAILED' } : m)),
          )
        })
        void loadHistory(roomId, session.accessToken)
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
      setError('로그인 세션 또는 roomId를 확인하세요.')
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
      const res = await apiFetch('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }, session?.accessToken)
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
      setError('roomId 또는 로그인 세션을 확인하세요.')
      return
    }
    try {
      const res = await apiFetch(`/api/rooms/${roomId}/members?userId=${userId}`, { method: 'POST' }, session?.accessToken)
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `방 참여 실패 (${res.status})`)
      }
      setError(null)
      setStatusText(`room #${roomId}에 ${session?.user.name ?? `user #${userId}`} 참여 완료`)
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

  const completeGoogleLogin = async (credential: string) => {
    setLoginError(null)
    setLoginLoading(true)
    try {
      const profile = decodeGoogleCredential(credential)
      if (!profile.sub || !profile.email) {
        throw new Error('Google 계정 정보(이메일)를 가져오지 못했습니다.')
      }

      const signupRes = await fetch('/users/signup/oauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginType: 'google',
          email: profile.email,
          name: profile.name || profile.email.split('@')[0],
          image: profile.picture,
          providerAccountId: profile.sub,
          extra: { providerAccountId: profile.sub },
        }),
      })
      const signupData = (await signupRes.json().catch(() => null)) as { ok?: number; message?: string; error?: string } | null
      if (!signupRes.ok || !signupData?.ok) {
        const message = signupData?.message || signupData?.error
        throw new Error(message ? `Google 회원가입/연동 실패: ${message}` : `Google 회원가입/연동에 실패했습니다. (HTTP ${signupRes.status})`)
      }

      const loginRes = await fetch('/users/login/with', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerAccountId: profile.sub }),
      })
      const loginData = (await loginRes.json().catch(() => null)) as (AuthUser & { token?: { accessToken: string; refreshToken: string }; message?: string; error?: string }) | null
      if (!loginRes.ok || !loginData?.token?.accessToken || !loginData?._id) {
        const message = loginData?.message || loginData?.error
        throw new Error(message ? `Google 로그인 실패: ${message}` : `Google 로그인에 실패했습니다. (HTTP ${loginRes.status})`)
      }

      const { token, message: _message, ...user } = loginData
      setSession({
        user,
        accessToken: token.accessToken,
        refreshToken: token.refreshToken,
      })
      setError(null)
      setStatusText('로그인 완료. 방에 참여한 뒤 연결하세요.')
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Google 로그인 중 오류가 발생했습니다.')
    } finally {
      setLoginLoading(false)
    }
  }

  useEffect(() => {
    if (session) return
    if (!GOOGLE_CLIENT_ID) return

    const renderGoogleButton = () => {
      if (!window.google || !googleButtonRef.current) return
      googleButtonRef.current.innerHTML = ''
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          void completeGoogleLogin(response.credential)
        },
      })
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: theme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        width: 320,
        logo_alignment: 'left',
      })
    }

    const existing = document.querySelector('script[data-google-gsi="true"]') as HTMLScriptElement | null
    if (existing) {
      if (window.google) renderGoogleButton()
      else existing.addEventListener('load', renderGoogleButton, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.dataset.googleGsi = 'true'
    script.onload = renderGoogleButton
    document.head.appendChild(script)
  }, [session, theme, authMode])

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoginError(null)

    const name = signupName.trim()
    const email = signupEmail.trim()
    const password = signupPassword
    if (!name || !email || !password) {
      setLoginError('이름, 이메일, 비밀번호를 입력하세요.')
      return
    }

    setLoginLoading(true)
    try {
      const res = await fetch('/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: number; message?: string } | null
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || '회원가입에 실패했습니다.')
      }

      setAuthMode('login')
      setLoginEmail(email)
      setLoginPassword('')
      setSignupPassword('')
      setLoginError(null)
      setStatusText('회원가입이 완료되었습니다. 로그인해 주세요.')
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : '회원가입 중 오류가 발생했습니다.')
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoginError(null)

    const email = loginEmail.trim()
    const password = loginPassword
    if (!email || !password) {
      setLoginError('이메일과 비밀번호를 입력하세요.')
      return
    }

    setLoginLoading(true)
    try {
      const res = await fetch('/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = (await res.json().catch(() => null)) as LoginResponse | { message?: string; error?: string } | null
      if (!res.ok) {
        const message = (data && ('message' in data ? data.message : undefined)) || (data && ('error' in data ? data.error : undefined))
        throw new Error(message || '로그인에 실패했습니다.')
      }

      const payload = data as LoginResponse
      if (!payload?.item?.token?.accessToken || !payload?.item?._id) {
        throw new Error('로그인 응답 형식이 올바르지 않습니다.')
      }

      const { token, ...user } = payload.item
      setSession({
        user,
        accessToken: token.accessToken,
        refreshToken: token.refreshToken,
      })
      setLoginPassword('')
      setError(null)
      setStatusText('로그인 완료. 방에 참여한 뒤 연결하세요.')
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : '로그인 중 오류가 발생했습니다.')
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogout = async () => {
    await disconnect()
    setSession(null)
    setMessages([])
    setInput('')
    setSettingsOpen(false)
    setError(null)
    setStatusText('연결 안 됨')
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-100 px-4 py-10 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center">
          <div className="w-full rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">Chathub</p>
              <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
                {authMode === 'login' ? '로그인' : '회원가입'}
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {authMode === 'login'
                  ? '로그인한 사용자만 채팅을 이용할 수 있습니다.'
                  : '계정을 만들고 채팅을 시작하세요.'}
              </p>
            </div>

            {GOOGLE_CLIENT_ID ? (
              <div className="mb-5">
                <div ref={googleButtonRef} className="min-h-[44px] w-full overflow-hidden [&>div]:!w-full" />
              </div>
            ) : (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                Google 로그인 설정이 없습니다. <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code>를 확인하세요.
              </div>
            )}

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs text-slate-500 dark:text-slate-400">또는 이메일로 계속</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>

            {authMode === 'login' ? (
              <form className="space-y-4" onSubmit={handleLogin}>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300" htmlFor="email">이메일</label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    placeholder="user@example.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300" htmlFor="password">비밀번호</label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    placeholder="비밀번호"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </div>

                {loginError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400 dark:disabled:bg-slate-700"
                >
                  {loginLoading ? '로그인 중...' : '로그인'}
                </button>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleSignup}>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300" htmlFor="signup-name">이름</label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    placeholder="홍길동"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300" htmlFor="signup-email">이메일</label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    placeholder="user@example.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300" htmlFor="signup-password">비밀번호</label>
                  <input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none ring-indigo-500 transition placeholder:text-slate-400 focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    placeholder="비밀번호 (4자 이상)"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                  />
                </div>

                {loginError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-400 dark:disabled:bg-slate-700"
                >
                  {loginLoading ? '회원가입 중...' : '회원가입'}
                </button>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              {authMode === 'login' ? (
                <>
                  계정이 없으신가요?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup')
                      setLoginError(null)
                    }}
                    className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    회원가입
                  </button>
                </>
              ) : (
                <>
                  이미 계정이 있으신가요?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login')
                      setLoginError(null)
                    }}
                    className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    로그인
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 lg:flex-row">
        <aside className="w-full rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 lg:w-80">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">Chathub</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">그룹 채팅</h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {session.user.name}님으로 로그인됨
              </p>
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

              <div className="space-y-4">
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

                <div className="border-t border-slate-200 pt-4 dark:border-slate-700">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">계정</p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{session.user.name} ({session.user.email})</p>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="mt-3 w-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                  >
                    로그아웃
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/70">
              <p className="font-medium text-slate-800 dark:text-slate-200">내 계정</p>
              <p className="mt-1 text-slate-600 dark:text-slate-400">{session.user.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-500">{session.user.email} · ID {session.user._id}</p>
            </div>

            <div>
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

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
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
              {session.user.name} (ID: {session.user._id})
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
                      {mine && (
                        <span className={message.status === 'FAILED' ? 'text-rose-500 dark:text-rose-400' : ''}>
                          {message.status === 'SENDING' ? '전송 중...' : message.status === 'FAILED' ? '전송 실패' : '전송됨'}
                        </span>
                      )}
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
