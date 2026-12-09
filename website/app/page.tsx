"use client";

import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  ShieldCheck,
  Lock,
  Server,
  Cpu,
  EyeOff,
  FileCheck,
  Users,
  CheckCircle2,
  XCircle,
  Send,
  Terminal,
  Activity,
  Database,
  ArrowRight,
  Menu,
  X,
  Building2,
  KeyRound,
  Download,
  RefreshCw,
  HardDrive,
  Network,
  Sparkles,
  Check,
  ChevronRight,
  AlertCircle,
  Hash,
  FileText,
  Sliders
} from 'lucide-react';

// 커스텀 ChatHub 브랜드 로고 (방패 + 말풍선 SVG 조합)
const ChatHubLogo = ({ className = "w-8 h-8", textClass = "text-xl" }) => (
  <div className="flex items-center gap-2.5 select-none">
    <div className="relative flex items-center justify-center">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <defs>
          <linearGradient id="chathubGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#4338CA" />
          </linearGradient>
        </defs>
        {/* 방패 외곽 */}
        <path
          d="M20 3L6 8.5V19.2C6 27.8 11.9 35.6 20 38C28.1 35.6 34 27.8 34 19.2V8.5L20 3Z"
          fill="url(#chathubGrad)"
        />
        {/* 내부 말풍선 & 보안 점 */}
        <path
          d="M13 15.5C13 13.8431 14.3431 12.5 16 12.5H24C25.6569 12.5 27 13.8431 27 15.5V21.5C27 23.1569 25.6569 24.5 24 24.5H18.5L14.5 27.5V24.5C13.6716 24.5 13 23.8284 13 23V15.5Z"
          fill="white"
        />
        <circle cx="17.2" cy="18.5" r="1.3" fill="#1E3A8A" />
        <circle cx="20.2" cy="18.5" r="1.3" fill="#3730A3" />
        <circle cx="23.2" cy="18.5" r="1.3" fill="#4F46E5" />
      </svg>
    </div>
    <div className="flex items-baseline gap-1.5">
      <span className={`font-extrabold tracking-tight text-slate-900 ${textClass}`}>
        Chat<span className="text-indigo-700">Hub</span>
      </span>
      <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
        Enterprise
      </span>
    </div>
  </div>
);

export default function App() {
  // 네비게이션 및 모달 상태
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [selectedPlanForModal, setSelectedPlanForModal] = useState('Enterprise');

  // 히어로 라이브 데모 메신저 상태
  const [activeChannel, setActiveChannel] = useState('security-notice');
  const [watermarkEnabled, setWatermarkEnabled] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [isEncrypting, setIsEncrypting] = useState(false);
  const chatEndRef = useRef(null);

  const [channelMessages, setChannelMessages] = useState({
    'security-notice': [
      {
        id: 1,
        sender: '김도윤 수석보안관',
        role: '정보보안팀',
        time: '오전 09:30',
        text: '전사 폐쇄망 환경의 ChatHub v2.4 TLS 1.3 및 JWT 로테이션 정책 업데이트가 완료되었습니다.',
        encrypted: true,
        readCount: 142
      },
      {
        id: 2,
        sender: '이서연 팀장',
        role: '인프라운영팀',
        time: '오전 09:34',
        text: '사내 PostgreSQL 이중화 클러스터 동기화 지연 4ms 유지 중입니다. 외부 트래픽 0건 확인되었습니다.',
        encrypted: true,
        readCount: 138
      }
    ],
    'infra-ops': [
      {
        id: 1,
        sender: '박지훈 프로',
        role: '코어플랫폼팀',
        time: '오전 10:12',
        text: 'Spring Boot 3.3 / Java 21 가상 스레드 적용 후 동시접속 5,000명 부하 테스트 통과했습니다.',
        encrypted: true,
        readCount: 28
      },
      {
        id: 2,
        sender: '최유진 매니저',
        role: 'DB엔지니어링',
        time: '오전 10:15',
        text: '첨부파일 AES-256-GCM 암호화 스토리지 볼륨 상태 정상입니다.',
        encrypted: true,
        readCount: 25
      }
    ],
    'rnd-secret': [
      {
        id: 1,
        sender: '정민수 연구소장',
        role: '차세대기술연구소',
        time: '오전 11:05',
        text: '[대외비] 신규 반도체 공정 설계 스펙 문서는 본 채널 내 뷰어로만 열람하시기 바랍니다. (다운로드 차단됨)',
        encrypted: true,
        readCount: 14
      }
    ]
  });

  // 아키텍처 탭 상태
  const [archTab, setArchTab] = useState('diagram');

  // 견적 시뮬레이터 상태
  const [userCount, setUserCount] = useState(250);
  const [deployType, setDeployType] = useState('ha'); // 'single' | 'ha' | 'airgapped'

  // 도입 문의 폼 상태 (섹션 폼 & 모달 폼 공용)
  const [formData, setFormData] = useState({
    company: '',
    name: '',
    email: '',
    phone: '',
    users: '100 ~ 500명',
    environment: '사내 IDC / 프라이빗 클라우드 (HA 이중화)',
    message: ''
  });
  const [formSubmitted, setFormSubmitted] = useState(false);

  // 메시지 전송 핸들러 (실시간 암호화 애니메이션 포함)
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    setIsEncrypting(true);
    const textToSend = chatInput;
    setChatInput('');

    setTimeout(() => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit'
      });

      const newMsg = {
        id: Date.now(),
        sender: '나 (홍길동 책임)',
        role: 'IT기획팀 · 사번 2026041',
        time: timeStr,
        text: textToSend,
        encrypted: true,
        readCount: 1,
        isMine: true
      };

      setChannelMessages((prev) => ({
        ...prev,
        [activeChannel]: [...prev[activeChannel], newMsg]
      }));
      setIsEncrypting(false);
    }, 280);
  };

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [channelMessages, activeChannel]);

  // 견적 계산 로직
  const calculateQuoteEstimate = () => {
    const basePerUser = deployType === 'single' ? 3500 : deployType === 'ha' ? 5200 : 7500;
    const setupFee = deployType === 'single' ? 300 : deployType === 'ha' ? 800 : 1500; // 만원 단위
    const annualLicenseManwon = Math.round((userCount * basePerUser * 12) / 10000);

    const specMap = {
      single: {
        title: 'Standard 단독 서버 구성',
        serverSpec: '8 vCPU / 32GB RAM / 500GB NVMe (단일 노드)',
        dbSpec: 'PostgreSQL 16 Single Instance + 일일 암호화 백업',
        timeline: '계약 후 3영업일 이내 원격/방문 설치 완료'
      },
      ha: {
        title: 'Enterprise 고가용성(HA) 이중화 구성',
        serverSpec: '16 vCPU / 64GB RAM × 2대 (Active-Active L4 로드밸런싱)',
        dbSpec: 'PostgreSQL 16 Primary-Standby 자동 Failover + Redis Sentinel',
        timeline: '계약 후 1~2주 이내 아키텍처 설계 및 구축 완료'
      },
      airgapped: {
        title: 'Air-Gapped 완전 폐쇄망 전용 패키지',
        serverSpec: '오프라인 바이너리/컨테이너 레지스트리 + HSM 키 연동 지원',
        dbSpec: '이중화 DB + WORM(변조방지) 감사로그 전용 스토리지',
        timeline: '전담 보안 엔지니어 파견 및 망연계 보안 심의 지원 (2~3주)'
      }
    };

    return {
      annualLicenseManwon,
      setupFee,
      ...specMap[deployType]
    };
  };

  const quoteResult = calculateQuoteEstimate();

  const handleOpenContactWithPlan = (planName) => {
    setSelectedPlanForModal(planName);
    setFormData((prev) => ({
      ...prev,
      environment:
        planName === 'Standard'
          ? '단독 온프레미스 서버 (Standard)'
          : planName === 'Enterprise'
          ? '이중화 고가용성 구성 (Enterprise HA)'
          : '완전 폐쇄망 맞춤형 (Air-Gapped)'
    }));
    setFormSubmitted(false);
    setContactModalOpen(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setFormSubmitted(true);
  };

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans antialiased selection:bg-indigo-100 selection:text-indigo-900">
      {/* 1. 상단 네비게이션 바 (Sticky Header) */}
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="focus:outline-none"
            >
              <ChatHubLogo />
            </a>

            {/* 데스크톱 내비게이션 */}
            <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
              <button
                onClick={() => scrollToSection('features')}
                className="hover:text-indigo-700 transition-colors cursor-pointer"
              >
                핵심 보안 기능
              </button>
              <button
                onClick={() => scrollToSection('architecture')}
                className="hover:text-indigo-700 transition-colors cursor-pointer"
              >
                아키텍처
              </button>
              <button
                onClick={() => scrollToSection('plans')}
                className="hover:text-indigo-700 transition-colors cursor-pointer"
              >
                도입 플랜
              </button>
              <button
                onClick={() => scrollToSection('quote-contact')}
                className="hover:text-indigo-700 transition-colors cursor-pointer"
              >
                도입 문의
              </button>
            </nav>

            {/* 우측 CTA 버튼 */}
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => scrollToSection('live-demo')}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-all cursor-pointer"
              >
                데모 체험하기
              </button>
              <button
                onClick={() => handleOpenContactWithPlan('Enterprise')}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg shadow-sm shadow-indigo-700/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>도입 문의</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* 모바일 햄버거 버튼 */}
            <div className="md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2.5 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none"
                aria-label="메뉴 열기"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* 모바일 드롭다운 메뉴 */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-2 shadow-lg">
            <button
              onClick={() => scrollToSection('features')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              핵심 보안 기능
            </button>
            <button
              onClick={() => scrollToSection('architecture')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              아키텍처
            </button>
            <button
              onClick={() => scrollToSection('plans')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              도입 플랜
            </button>
            <button
              onClick={() => scrollToSection('quote-contact')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              도입 문의
            </button>
            <div className="pt-3 flex flex-col gap-2.5 border-t border-slate-100">
              <button
                onClick={() => scrollToSection('live-demo')}
                className="w-full py-3 text-center text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg"
              >
                데모 체험하기
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenContactWithPlan('Enterprise');
                }}
                className="w-full py-3 text-center text-sm font-semibold text-white bg-indigo-700 rounded-lg"
              >
                무료 구축 상담 신청
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. 히어로 섹션 (Hero Section) */}
      <section
        id="top"
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-200/70"
      >
        {/* 은은한 엔터프라이즈 그리드 배경 */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.35]"
          style={{
            backgroundImage:
              'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* 좌측 카피라이팅 및 CTA */}
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-800 text-xs sm:text-sm font-bold shadow-xs">
                <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>100% On-Premise · 폐쇄망 완벽 지원</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-slate-900 tracking-tight leading-[1.22]">
                데이터 주권을 지키는
                <br />
                가장 안전한 사내 메신저,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-900 to-indigo-600">
                  ChatHub
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                외부 클라우드 전송 <strong className="text-slate-900 font-semibold">Zero</strong>.
                사내 서버에 직접 구축하는 초경량·고성능 엔터프라이즈 보안 메신저로
                기업의 핵심 기밀과 연구 자산을 완벽하게 보호하세요.
              </p>

              {/* 핵심 기술 스펙 뱃지 바 */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold text-slate-600">
                <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200">
                  Java 21 & Spring Boot
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200">
                  WebSocket (STOMP/TLS)
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200">
                  PostgreSQL 엔진
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200">
                  JWT 보안 인증
                </span>
              </div>

              {/* CTA 버튼 */}
              <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
                <button
                  onClick={() => handleOpenContactWithPlan('Enterprise')}
                  className="px-6 py-3.5 text-base font-bold text-white bg-indigo-700 hover:bg-indigo-800 rounded-xl shadow-lg shadow-indigo-700/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>무료 구축 상담 신청</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  onClick={() => scrollToSection('live-demo')}
                  className="px-6 py-3.5 text-base font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Terminal className="w-5 h-5 text-indigo-600" />
                  <span>인터랙티브 데모 보기</span>
                </button>
              </div>

              {/* 신뢰 지표 */}
              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-slate-200/80 max-w-lg">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900">0%</div>
                  <div className="text-xs text-slate-500 mt-0.5">외부 클라우드 경유율</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-indigo-700">&lt; 15ms</div>
                  <div className="text-xs text-slate-500 mt-0.5">사내망 평균 메시지 지연</div>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900">AES-256</div>
                  <div className="text-xs text-slate-500 mt-0.5">저장 및 전송 구간 암호화</div>
                </div>
              </div>
            </div>

            {/* 우측 인터랙티브 메신저 & 폐쇄망 모니터 UI */}
            <div id="live-demo" className="lg:col-span-6 scroll-mt-24">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl shadow-slate-900/10 overflow-hidden">
                {/* 윈도우 타이틀 바 */}
                <div className="bg-slate-900 text-slate-200 px-4 py-3 flex items-center justify-between border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                    <span className="w-3 h-3 rounded-full bg-amber-400/80" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                    <span className="ml-2 text-xs font-mono text-slate-400 truncate">
                      wss://chat.corp.internal:8443/stomp
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      폐쇄망 연결됨
                    </span>
                  </div>
                </div>

                {/* 폐쇄망 서버 상태 모니터 위젯 */}
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 text-slate-600 font-medium">
                    <span className="flex items-center gap-1">
                      <Server className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Node: OnPrem-01</span>
                    </span>
                    <span className="hidden sm:flex items-center gap-1">
                      <Database className="w-3.5 h-3.5 text-emerald-600" />
                      <span>PostgreSQL: OK (4ms)</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                      <span>JWT TLS 1.3</span>
                    </span>
                  </div>

                  {/* 보안 워터마크 토글 */}
                  <button
                    type="button"
                    onClick={() => setWatermarkEnabled(!watermarkEnabled)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                      watermarkEnabled
                        ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>워터마크 {watermarkEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>

                {/* 메신저 본문 레이아웃 */}
                <div className="grid grid-cols-1 sm:grid-cols-12 h-[410px]">
                  {/* 좌측 채널 사이드바 */}
                  <div className="sm:col-span-4 bg-slate-900 text-slate-300 p-3 flex flex-col justify-between border-b sm:border-b-0 sm:border-r border-slate-800">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
                        보안 인증 채널
                      </div>
                      <div className="space-y-1">
                        {[
                          { id: 'security-notice', label: '개발팀-보안공지', badge: '필독' },
                          { id: 'infra-ops', label: '인프라-운영', badge: null },
                          { id: 'rnd-secret', label: 'R&D-핵심설계', badge: '대외비' }
                        ].map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => setActiveChannel(ch.id)}
                            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              activeChannel === ch.id
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <Hash className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              <span className="truncate">{ch.label}</span>
                            </span>
                            {ch.badge && (
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-bold shrink-0 ${
                                  activeChannel === ch.id
                                    ? 'bg-white/20 text-white'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {ch.badge}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="hidden sm:block pt-3 border-t border-slate-800 text-[11px] text-slate-400 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span>외부 인터넷 망</span>
                        <span className="text-rose-400 font-bold">차단됨 (Air-Gap)</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>접속자 사번</span>
                        <span className="text-slate-200 font-mono">EMP-2026041</span>
                      </div>
                    </div>
                  </div>

                  {/* 우측 대화창 영역 */}
                  <div className="sm:col-span-8 relative flex flex-col bg-white h-full overflow-hidden">
                    {/* 동적 보안 워터마크 오버레이 */}
                    {watermarkEnabled && (
                      <div
                        className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-around items-center overflow-hidden opacity-[0.07] select-none"
                        aria-hidden="true"
                      >
                        <div className="-rotate-12 text-xs font-mono font-bold text-slate-900 whitespace-nowrap">
                          CONFIDENTIAL · 사번 2026041 · IP 10.240.18.92 · 무단반출금지
                        </div>
                        <div className="-rotate-12 text-xs font-mono font-bold text-slate-900 whitespace-nowrap">
                          CHATHUB ON-PREMISE · 사번 2026041 · 10.240.18.92
                        </div>
                        <div className="-rotate-12 text-xs font-mono font-bold text-slate-900 whitespace-nowrap">
                          CONFIDENTIAL · 사번 2026041 · IP 10.240.18.92 · 무단반출금지
                        </div>
                      </div>
                    )}

                    {/* 메시지 리스트 */}
                    <div className="flex-1 overflow-y-auto p-3.5 space-y-3 relative z-0">
                      {channelMessages[activeChannel].map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            msg.isMine ? 'items-end' : 'items-start'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="text-xs font-bold text-slate-800">
                              {msg.sender}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {msg.role}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              · {msg.time}
                            </span>
                          </div>
                          <div
                            className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                              msg.isMine
                                ? 'bg-indigo-700 text-white rounded-tr-xs'
                                : 'bg-slate-100 text-slate-800 border border-slate-200/80 rounded-tl-xs'
                            }`}
                          >
                            <p>{msg.text}</p>
                            <div
                              className={`mt-1.5 pt-1 border-t flex items-center justify-between gap-3 text-[10px] ${
                                msg.isMine
                                  ? 'border-indigo-500/50 text-indigo-200'
                                  : 'border-slate-200 text-slate-500'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1 font-medium">
                                <Lock className="w-2.5 h-2.5" />
                                E2E 암호화 전송됨
                              </span>
                              <span>읽음 {msg.readCount}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={chatEndRef} />
                    </div>

                    {/* 메시지 입력 폼 */}
                    <form
                      onSubmit={handleSendMessage}
                      className="p-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2 relative z-20"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="보안 메시지를 입력해 직접 테스트해보세요..."
                        className="flex-1 text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                      />
                      <button
                        type="submit"
                        disabled={isEncrypting}
                        className="px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 disabled:bg-indigo-400 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        {isEncrypting ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>전송</span>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
              <p className="text-center text-xs text-slate-500 mt-3">
                * 위 라이브 데모에 메시지를 입력하면 사내망 TLS 암호화 및 워터마크 오버레이를 즉시 체험할 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 핵심 보안 및 기술 기능 (6개 카드 그리드) */}
      <section id="features" className="py-20 lg:py-28 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
              Enterprise Security & Performance
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              금융·방산·연구기관 수준의 강력한 보안 아키텍처
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-600">
              외부 퍼블릭 클라우드 SaaS가 해결할 수 없는 데이터 통제권과 폐쇄망 운영 요건을 완벽히 충족합니다.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[
              {
                icon: Server,
                title: '완전 독립형 온프레미스 구축',
                desc: '사내 물리 서버 및 프라이빗 IDC에 100% 독립 설치됩니다. 외부 인터넷 연결이 전혀 없는 에어갭(Air-Gapped) 폐쇄망에서도 모든 기능이 완벽하게 동작합니다.',
                tag: 'Zero External Traffic'
              },
              {
                icon: Lock,
                title: '종단간 및 전송 구간 암호화',
                desc: 'WebSocket(STOMP) over TLS 1.3 통신과 함께 JWT 토큰 기반 세션 보안 및 자동 갱신(Refresh Rotation)을 적용해 패킷 스니핑과 세션 탈취를 원천 차단합니다.',
                tag: 'STOMP over TLS · JWT'
              },
              {
                icon: EyeOff,
                title: '화면 캡처 방지 및 보안 워터마크',
                desc: '대화창과 문서 뷰어 전면에 접속자의 사번·이름·IP 주소가 포함된 동적 워터마크를 실시간 렌더링하며, 부서별 파일 다운로드 및 미리보기 권한을 통제합니다.',
                tag: 'Dynamic Watermark'
              },
              {
                icon: Cpu,
                title: '초경량·고성능 엔터프라이즈 엔진',
                desc: 'Java 21 가상 스레드와 Spring Boot, PostgreSQL의 최적화된 인덱싱 구조를 채택하여 수천 명의 동시 접속 환경에서도 1초 이내의 쾌적한 응답 속도를 보장합니다.',
                tag: 'Spring Boot · PostgreSQL'
              },
              {
                icon: FileCheck,
                title: '세밀한 관리자 감사 로그 및 보존 정책',
                desc: '대화 및 첨부파일 보존 주기 자동 파기, 메시지 발신/열람 이력 감사 로그 추적, 인사 DB 연동을 통한 퇴사자 계정 및 모바일 세션 즉각 회수 기능을 제공합니다.',
                tag: 'Compliance & Audit'
              },
              {
                icon: Users,
                title: '직관적인 조직도 및 채널 협업',
                desc: '사내 LDAP / Active Directory / HR 시스템과 조직도를 자동 동기화합니다. 스레드 답글, 긴급 공지 알림, 대용량 사내 파일 고속 전송으로 업무 생산성을 높입니다.',
                tag: 'AD / LDAP Sync'
              }
            ].map((feature, idx) => {
              const IconComponent = feature.icon;
              return (
                <div
                  key={idx}
                  className="group bg-white rounded-2xl p-7 border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-xl hover:shadow-indigo-950/5 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center group-hover:bg-indigo-700 group-hover:text-white transition-colors">
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                        {feature.tag}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. 아키텍처 & 클라우드 메신저 비교 섹션 */}
      <section
        id="architecture"
        className="py-20 lg:py-28 bg-slate-50 border-y border-slate-200/80 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-700 bg-white px-3 py-1 rounded-full border border-slate-200">
              System Architecture & Comparison
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              사내 방화벽 안에서 완결되는 무결점 데이터 흐름
            </h2>
            <p className="mt-4 text-base text-slate-600">
              모든 메시지와 첨부파일은 오직 귀사의 내부망 인프라에만 저장되며, 외부 벤더 서버를 절대 거치지 않습니다.
            </p>

            {/* 탭 전환 버튼 */}
            <div className="mt-8 inline-flex p-1 bg-slate-200/70 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setArchTab('diagram')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                  archTab === 'diagram'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                온프레미스 배포 구조도
              </button>
              <button
                type="button"
                onClick={() => setArchTab('compare')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                  archTab === 'compare'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                클라우드 SaaS vs ChatHub 비교
              </button>
            </div>
          </div>

          {archTab === 'diagram' ? (
            /* 온프레미스 배포 구조도 시각화 */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
              <div className="relative border-2 border-dashed border-indigo-300 rounded-2xl bg-indigo-50/25 p-6 sm:p-8">
                {/* 방화벽 경계 라벨 */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-indigo-900 text-white text-xs font-bold shadow-xs mb-6">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  <span>기업 사내 방화벽 내부 (Intranet / Air-Gapped Zone)</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-11 gap-6 items-center">
                  {/* 1단계: 임직원 클라이언트 */}
                  <div className="lg:col-span-3 bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded">
                        Client Layer
                      </span>
                      <Users className="w-5 h-5 text-slate-500" />
                    </div>
                    <h4 className="font-bold text-slate-900 text-base">임직원 단말기</h4>
                    <ul className="text-xs text-slate-600 space-y-1.5">
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Windows / macOS 전용 앱</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>사내망 웹 브라우저 & 모바일</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>동적 워터마크 & 캡처 차단</span>
                      </li>
                    </ul>
                  </div>

                  {/* 연결 화살표 1 */}
                  <div className="lg:col-span-1 flex flex-col items-center justify-center text-center py-1">
                    <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded mb-1">
                      WSS/TLS
                    </span>
                    <div className="hidden lg:flex items-center text-indigo-500 font-bold">
                      ——▶
                    </div>
                    <div className="lg:hidden text-indigo-500 font-bold">▼</div>
                    <span className="text-[10px] text-slate-500 mt-1">JWT 인증</span>
                  </div>

                  {/* 2단계: ChatHub Core Server */}
                  <div className="lg:col-span-4 bg-slate-900 text-white rounded-xl p-6 border border-slate-800 shadow-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded">
                        Core Application Engine
                      </span>
                      <Server className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-lg">ChatHub Server Cluster</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Spring Boot 3 · Java 21 · STOMP Message Broker
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-800/90 p-2.5 rounded-lg border border-slate-700">
                        <div className="font-bold text-indigo-300">실시간 메시징</div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          초저지연 Pub/Sub 라우팅
                        </div>
                      </div>
                      <div className="bg-slate-800/90 p-2.5 rounded-lg border border-slate-700">
                        <div className="font-bold text-indigo-300">보안 게이트웨이</div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          RBAC 권한·감사 로그 필터
                        </div>
                      </div>
                      <div className="bg-slate-800/90 p-2.5 rounded-lg border border-slate-700 col-span-2">
                        <div className="font-bold text-emerald-300">사내 기간계 시스템 연동</div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          SSO / LDAP / AD 인사정보 및 그룹웨어 결재 알림 Webhook
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 연결 화살표 2 */}
                  <div className="lg:col-span-1 flex flex-col items-center justify-center text-center py-1">
                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded mb-1">
                      AES-256
                    </span>
                    <div className="hidden lg:flex items-center text-emerald-600 font-bold">
                      ——▶
                    </div>
                    <div className="lg:hidden text-emerald-600 font-bold">▼</div>
                    <span className="text-[10px] text-slate-500 mt-1">암호화 저장</span>
                  </div>

                  {/* 3단계: 사내 데이터 스토리지 */}
                  <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded">
                        Data Layer
                      </span>
                      <Database className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h4 className="font-bold text-slate-900 text-base">사내 전용 DB/볼륨</h4>
                    <div className="space-y-2 text-xs text-slate-600">
                      <div className="p-2 rounded bg-slate-50 border border-slate-200/80">
                        <div className="font-bold text-slate-800">PostgreSQL HA</div>
                        <div className="text-[11px] text-slate-500">대화·조직·감사로그</div>
                      </div>
                      <div className="p-2 rounded bg-slate-50 border border-slate-200/80">
                        <div className="font-bold text-slate-800">NAS / S3 호환 볼륨</div>
                        <div className="text-[11px] text-slate-500">암호화 파일 저장소</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 외부망 차단 표시 배너 */}
                <div className="mt-6 pt-4 border-t border-indigo-200/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2 font-semibold text-rose-700">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>외부 퍼블릭 인터넷 / 해외 클라우드 서버로의 아웃바운드 통신 0건 (완벽 격리)</span>
                  </div>
                  <span className="text-slate-500 font-mono">ISO/IEC 27001 · ISMS-P 보안 아키텍처 준수</span>
                </div>
              </div>
            </div>
          ) : (
            /* 기존 클라우드 SaaS 메신저 vs ChatHub 비교표 */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-sm">
                      <th className="py-4 px-6 font-bold">비교 항목</th>
                      <th className="py-4 px-6 font-semibold text-slate-300">
                        일반 클라우드 SaaS 메신저
                      </th>
                      <th className="py-4 px-6 font-extrabold bg-indigo-700 text-white">
                        ChatHub (온프레미스 보안 특화)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {[
                      {
                        item: '데이터 저장 위치',
                        saas: '외부 벤더 퍼블릭 클라우드 (해외 리전 포함)',
                        chathub: '100% 기업 내부 서버 / 사내 IDC / 프라이빗 클라우드'
                      },
                      {
                        item: '폐쇄망(Air-Gap) 지원',
                        saas: '불가 (외부 인터넷 연결 필수)',
                        chathub: '완벽 지원 (인터넷 단절 환경 독립 설치 및 운영)'
                      },
                      {
                        item: '화면 워터마크 & 유출 통제',
                        saas: '미지원 또는 고가 최상위 플랜 일부 제한 지원',
                        chathub: '기본 탑재 (사번/IP 동적 워터마크, 다운로드 권한 통제)'
                      },
                      {
                        item: '기간계(ERP/그룹웨어/SSO) 연동',
                        saas: '제한적 Webhook 및 외부 방화벽 오픈 필요',
                        chathub: '내부망 직접 연동 (AD/LDAP/SSO 및 맞춤형 API 지원)'
                      },
                      {
                        item: '보안 감사 및 보존 정책',
                        saas: '벤더 정책 종속 및 로그 추출 제약',
                        chathub: '사내 보안 규정 맞춤형 보존 주기·WORM 감사로그 제공'
                      },
                      {
                        item: '장기 TCO (총소유비용)',
                        saas: '인원 증가에 따른 매월 반복적인 고액 구독료 발생',
                        chathub: '합리적인 구축형 라이선스로 대규모 인원 운영 시 비용 절감'
                      }
                    ].map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-6 font-bold text-slate-900 whitespace-nowrap">
                          {row.item}
                        </td>
                        <td className="py-4 px-6 text-slate-500">
                          <div className="flex items-start gap-2">
                            <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            <span>{row.saas}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-semibold text-indigo-950 bg-indigo-50/40">
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                            <span>{row.chathub}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. 구축 라이선스 및 도입 플랜 */}
      <section id="plans" className="py-20 lg:py-28 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
              Deployment & Licensing
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              기업 규모와 보안 등급에 맞춘 유연한 도입 플랜
            </h2>
            <p className="mt-4 text-base text-slate-600">
              중소·중견기업의 빠른 단독 서버 구축부터 금융·공공기관의 무중단 이중화 및 완전 폐쇄망 패키지까지 지원합니다.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {/* Standard Plan */}
            <div className="rounded-2xl border border-slate-200 bg-white p-8 flex flex-col justify-between shadow-xs hover:border-slate-300 transition-all">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    중소·중견기업 추천
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                    50 ~ 300명
                  </span>
                </div>
                <h3 className="mt-3 text-2xl font-extrabold text-slate-900">Standard</h3>
                <p className="mt-2 text-sm text-slate-600">
                  단일 온프레미스 서버 또는 사내 VM 환경에 신속하게 구축하는 표준 보안 메신저 패키지
                </p>

                <div className="my-6 pt-6 border-t border-slate-100">
                  <div className="text-2xl font-extrabold text-slate-900">
                    단독 서버 패키지
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    연간 라이선스 또는 영구 라이선스 선택 가능
                  </div>
                </div>

                <ul className="space-y-3 text-sm text-slate-700">
                  {[
                    '사내 Linux/Docker 기반 단독 서버 원클릭 설치',
                    'WebSocket(STOMP) TLS 암호화 & JWT 인증',
                    '기본 동적 보안 워터마크 & 파일 권한 통제',
                    'PostgreSQL DB 자동 백업 스크립트 제공',
                    '전용 데스크톱(Win/Mac) 및 웹 클라이언트 제공'
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleOpenContactWithPlan('Standard')}
                className="mt-8 w-full py-3 px-4 rounded-xl border border-slate-300 hover:border-indigo-600 hover:text-indigo-700 font-bold text-sm text-slate-800 transition-colors cursor-pointer"
              >
                Standard 도입 문의
              </button>
            </div>

            {/* Enterprise Plan (Highlighted) */}
            <div className="rounded-2xl border-2 border-indigo-700 bg-white p-8 flex flex-col justify-between shadow-xl shadow-indigo-950/10 relative">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-indigo-700 text-white text-xs font-bold px-3.5 py-1 rounded-full shadow-xs">
                가장 많이 선택하는 엔터프라이즈 표준
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    대기업·금융·공공기관
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                    300 ~ 10,000명+
                  </span>
                </div>
                <h3 className="mt-3 text-2xl font-extrabold text-slate-900">Enterprise</h3>
                <p className="mt-2 text-sm text-slate-600">
                  무중단 고가용성(HA) 이중화 클러스터 및 사내 SSO·LDAP·그룹웨어 완벽 통합 패키지
                </p>

                <div className="my-6 pt-6 border-t border-slate-100">
                  <div className="text-2xl font-extrabold text-indigo-700">
                    HA 이중화 & 기간계 연동
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    전담 아키텍트 기술 지원 및 SLA 보장
                  </div>
                </div>

                <ul className="space-y-3 text-sm text-slate-700">
                  {[
                    'Standard의 모든 보안 및 협업 기능 포함',
                    'Active-Active 서버 이중화 및 PostgreSQL HA 구성',
                    '사내 SSO (SAML/OAuth2) 및 AD/LDAP 인사정보 자동 동기화',
                    '부서·직급별 세밀한 파일 반출/캡처 차단 정책 제어',
                    '실시간 관리자 감사 로그 대시보드 및 보존 주기 정책',
                    '사내 그룹웨어/ERP 결재 알림 Bot API 연동'
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                      <span className="font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleOpenContactWithPlan('Enterprise')}
                className="mt-8 w-full py-3.5 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 font-bold text-sm text-white shadow-md shadow-indigo-700/20 transition-all cursor-pointer"
              >
                Enterprise 맞춤형 상담 신청
              </button>
            </div>

            {/* Custom / Air-Gapped Plan */}
            <div className="rounded-2xl border border-slate-200 bg-slate-900 text-white p-8 flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    국방·연구소·핵심기술기업
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                    Air-Gapped
                  </span>
                </div>
                <h3 className="mt-3 text-2xl font-extrabold text-white">
                  Custom / Air-Gapped
                </h3>
                <p className="mt-2 text-sm text-slate-300">
                  외부 네트워크가 물리적으로 분리된 완전 폐쇄망 및 망연계 환경 특화 구축 패키지
                </p>

                <div className="my-6 pt-6 border-t border-slate-800">
                  <div className="text-2xl font-extrabold text-white">
                    완전 폐쇄망 맞춤형 구축
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    보안 심의 대응 및 온사이트 엔지니어 파견
                  </div>
                </div>

                <ul className="space-y-3 text-sm text-slate-300">
                  {[
                    '오프라인 폐쇄망 전용 바이너리·컨테이너 레지스트리 제공',
                    '국가정보원 검증필 암호모듈(KCMVP) 및 HSM 연동 지원',
                    '망연계 솔루션 연동 및 WORM(변조방지) 감사 스토리지',
                    '기관 전용 커스텀 브랜딩 및 특수 보안 요구사항 개발',
                    '보안 인증(ISMS-P 등) 심의 산출물 및 기술 문서 제공'
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleOpenContactWithPlan('Custom / Air-Gapped')}
                className="mt-8 w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 font-bold text-sm text-slate-900 transition-colors cursor-pointer"
              >
                폐쇄망 구축 전담 문의
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 도입 문의 및 구축 견적 시뮬레이터 */}
      <section
        id="quote-contact"
        className="py-20 lg:py-28 bg-slate-50 border-t border-slate-200/80 scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-700 bg-white px-3 py-1 rounded-full border border-slate-200">
              Interactive Quote & Contact
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              예상 구축 사양 시뮬레이터 및 도입 상담
            </h2>
            <p className="mt-4 text-base text-slate-600">
              임직원 수와 배포 환경을 선택해 권장 서버 아키텍처와 예상 도입 규모를 미리 확인해보세요.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 좌측: 인터랙티브 견적 시뮬레이터 */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-7">
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    온프레미스 구축 구성 시뮬레이터
                  </h3>
                  <p className="text-xs text-slate-500">
                    조건 변경 시 권장 서버 스펙과 예상 견적이 실시간 산출됩니다.
                  </p>
                </div>
              </div>

              {/* 임직원 수 슬라이더 */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="user-slider"
                    className="text-sm font-bold text-slate-800"
                  >
                    사용 임직원 수
                  </label>
                  <span className="text-lg font-extrabold text-indigo-700 bg-indigo-50 px-3 py-0.5 rounded-lg border border-indigo-100">
                    {userCount.toLocaleString()}명
                  </span>
                </div>
                <input
                  id="user-slider"
                  type="range"
                  min={50}
                  max={3000}
                  step={50}
                  value={userCount}
                  onChange={(e) => setUserCount(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-700"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 font-medium">
                  <span>50명</span>
                  <span>1,000명</span>
                  <span>2,000명</span>
                  <span>3,000명+</span>
                </div>
              </div>

              {/* 배포 환경 선택 */}
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2.5">
                  배포 아키텍처 유형
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'single', label: '단독 서버', sub: 'Standard' },
                    { id: 'ha', label: 'HA 이중화', sub: 'Enterprise' },
                    { id: 'airgapped', label: '완전 폐쇄망', sub: 'Air-Gapped' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDeployType(opt.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        deployType === opt.id
                          ? 'border-indigo-700 bg-indigo-50/70 ring-2 ring-indigo-700/15'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="text-sm font-extrabold text-slate-900">
                        {opt.label}
                      </div>
                      <div className="text-xs text-indigo-700 font-semibold mt-0.5">
                        {opt.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 시뮬레이션 결과 요약 카드 */}
              <div className="bg-slate-900 text-white rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <div className="text-xs text-slate-400">권장 패키지</div>
                    <div className="text-base font-extrabold text-emerald-400 mt-0.5">
                      {quoteResult.title}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">예상 연간 라이선스</div>
                    <div className="text-xl font-extrabold text-white">
                      약 {quoteResult.annualLicenseManwon.toLocaleString()}만원
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400 shrink-0">권장 서버 사양</span>
                    <span className="text-slate-200 font-medium text-right">
                      {quoteResult.serverSpec}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400 shrink-0">데이터베이스 구성</span>
                    <span className="text-slate-200 font-medium text-right">
                      {quoteResult.dbSpec}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400 shrink-0">초기 구축 및 연동비</span>
                    <span className="text-indigo-300 font-bold text-right">
                      약 {quoteResult.setupFee.toLocaleString()}만원 (1회)
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400 shrink-0">예상 구축 기간</span>
                    <span className="text-slate-200 font-medium text-right">
                      {quoteResult.timeline}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 우측: 도입 문의 폼 */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
              {formSubmitted ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-slate-900">
                    도입 상담 신청이 정상 접수되었습니다
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    입력하신 기업 인프라 환경({userCount.toLocaleString()}명 규모)을 바탕으로
                    엔터프라이즈 보안 아키텍트가 영업일 기준 4시간 이내에 상세 제안서와 데모 계정을 안내해 드립니다.
                  </p>
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => setFormSubmitted(false)}
                      className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-bold text-slate-800 transition-colors cursor-pointer"
                    >
                      추가 문의 작성하기
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  <div className="pb-2 border-b border-slate-100">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      전담 보안 아키텍트 구축 상담 신청
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      사내 테스트(PoC)용 온프레미스 설치 패키지 및 기술 제안서를 무료로 제공해 드립니다.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        기업 / 기관명 *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.company}
                        onChange={(e) =>
                          setFormData({ ...formData, company: e.target.value })
                        }
                        placeholder="예: (주)한국보안테크"
                        className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        담당자 성함 / 직책 *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="예: 김민준 인프라팀장"
                        className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        업무용 이메일 *
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="security@company.co.kr"
                        className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        연락처 *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        placeholder="010-1234-5678"
                        className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      희망 구축 환경
                    </label>
                    <select
                      value={formData.environment}
                      onChange={(e) =>
                        setFormData({ ...formData, environment: e.target.value })
                      }
                      className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                    >
                      <option>단독 온프레미스 서버 (Standard)</option>
                      <option>사내 IDC / 프라이빗 클라우드 (HA 이중화)</option>
                      <option>완전 폐쇄망 맞춤형 (Air-Gapped)</option>
                      <option>PoC(기술검증) 테스트 패키지 먼저 요청</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      추가 문의사항 (SSO 연동, 망연계 요건 등)
                    </label>
                    <textarea
                      rows={3}
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="현재 운영 중인 OS/DB 환경이나 사내 그룹웨어 연동 필요 여부를 적어주시면 더욱 정확한 안내가 가능합니다."
                      className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm rounded-xl shadow-md shadow-indigo-700/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>무료 구축 상담 및 PoC 패키지 신청하기</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7. 푸터 (Footer) */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-800/80">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-xl font-extrabold text-white tracking-tight">
                  ChatHub <span className="text-indigo-400 font-semibold text-sm">Enterprise</span>
                </span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                기업의 핵심 기밀과 데이터 주권을 수호하는 100% 사내 설치형 보안 특화 메신저.
                금융, 공공, 국방, R&D 엔터프라이즈 환경에 최적화된 온프레미스 협업 플랫폼을 제공합니다.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-300">
                  ISO/IEC 27001 준수
                </span>
                <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-300">
                  ISMS-P 보안 아키텍처
                </span>
                <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-300">
                  TLS 1.3 / AES-256-GCM
                </span>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-sm">
              <div className="font-bold text-white mb-3">제품 안내</div>
              <div>
                <button onClick={() => scrollToSection('features')} className="hover:text-white transition-colors cursor-pointer">
                  핵심 보안 기능
                </button>
              </div>
              <div>
                <button onClick={() => scrollToSection('architecture')} className="hover:text-white transition-colors cursor-pointer">
                  온프레미스 아키텍처
                </button>
              </div>
              <div>
                <button onClick={() => scrollToSection('live-demo')} className="hover:text-white transition-colors cursor-pointer">
                  인터랙티브 데모
                </button>
              </div>
              <div>
                <button onClick={() => scrollToSection('plans')} className="hover:text-white transition-colors cursor-pointer">
                  도입 라이선스 플랜
                </button>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-sm">
              <div className="font-bold text-white mb-3">기술 스택</div>
              <div className="text-slate-400">Spring Boot 3 / Java 21</div>
              <div className="text-slate-400">WebSocket (STOMP)</div>
              <div className="text-slate-400">PostgreSQL HA</div>
              <div className="text-slate-400">Docker / Kubernetes</div>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm">
              <div className="font-bold text-white mb-3">엔터프라이즈 도입 지원</div>
              <p className="text-slate-400">기술영업 및 구축 문의: 02-6950-2026</p>
              <p className="text-slate-400">이메일: enterprise@chathub-sec.co.kr</p>
              <p className="text-slate-400">평일 09:00 ~ 18:00 (긴급 장애지원 24/365)</p>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>© 2026 ChatHub Enterprise. All rights reserved.</div>
            <div className="flex items-center gap-6">
              <span>개인정보처리방침</span>
              <span>보안 취약점 제보 정책</span>
              <span>소프트웨어 사용권 계약(EULA)</span>
            </div>
          </div>
        </div>
      </footer>

      {/* 도입 문의 모달 (상단/플랜 버튼 클릭 시) */}
      {contactModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setContactModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 sm:p-7 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setContactModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="닫기"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-indigo-700">
                  선택 플랜: {selectedPlanForModal}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  ChatHub 온프레미스 도입 상담
                </h3>
              </div>
            </div>

            {formSubmitted ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="text-xl font-extrabold text-slate-900">
                  상담 신청이 접수되었습니다!
                </h4>
                <p className="text-sm text-slate-600">
                  담당 엔지니어가 검토 후 빠르게 연락드리겠습니다.
                </p>
                <button
                  type="button"
                  onClick={() => setContactModalOpen(false)}
                  className="mt-2 px-6 py-2.5 bg-indigo-700 text-white text-sm font-bold rounded-xl cursor-pointer"
                >
                  확인
                </button>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    기업 / 기관명 *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company}
                    onChange={(e) =>
                      setFormData({ ...formData, company: e.target.value })
                    }
                    placeholder="기업명을 입력하세요"
                    className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      담당자명 *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="성함/직책"
                      className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      연락처 *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder="010-0000-0000"
                      className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    업무용 이메일 *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="name@company.co.kr"
                    className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    구축 환경
                  </label>
                  <input
                    type="text"
                    value={formData.environment}
                    onChange={(e) =>
                      setFormData({ ...formData, environment: e.target.value })
                    }
                    className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 bg-slate-50 text-slate-700"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm rounded-xl shadow-md transition-colors cursor-pointer"
                >
                  상담 및 PoC 패키지 신청 완료
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}