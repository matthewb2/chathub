"use client";

import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Server,
  Cpu,
  EyeOff,
  FileCheck,
  Users,
  Menu,
  X,
  Hash,
  Terminal,
  KeyRound,
  Database
} from 'lucide-react';

interface FeatureItem {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  tag: string;
}

const FEATURES: FeatureItem[] = [
  {
    icon: Server,
    title: '완전 독립형 온프레미스 구축',
    desc: '사내 물리 서버 및 프라이빗 인프라에 100% 독립 설치됩니다. 외부 인터넷 연결이 없는 폐쇄망 환경에서도 핵심 메시징 기능을 안정적으로 운영할 수 있습니다.',
    tag: '100% On-Premise'
  },
  {
    icon: Lock,
    title: '전송 구간 암호화 및 JWT 인증',
    desc: 'WebSocket(STOMP) over TLS 통신과 JWT 토큰 기반 세션 보안을 적용해 사내 네트워크 내 메시지 송수신과 인증 과정을 안전하게 보호합니다.',
    tag: 'STOMP over TLS · JWT'
  },
  {
    icon: EyeOff,
    title: '동적 보안 워터마크 및 열람 제어',
    desc: '대화 화면과 문서 열람 시 접속자 정보 기반 워터마크를 표시하여 내부 자료 유출을 억제하고, 채널별 접근 권한을 세밀하게 관리합니다.',
    tag: 'Dynamic Watermark'
  },
  {
    icon: Cpu,
    title: '경량·고성능 백엔드 엔진',
    desc: 'Java 21과 Spring Boot, PostgreSQL 기반으로 구성되어 불필요한 외부 의존성을 줄이고 빠른 응답 속도와 안정적인 동시 접속 처리를 지원합니다.',
    tag: 'Spring Boot · PostgreSQL'
  },
  {
    icon: FileCheck,
    title: '감사 로그 및 데이터 보존 정책',
    desc: '메시지 이력 및 접속 기록을 체계적으로 관리하고, 조직 보안 정책에 맞춘 데이터 보관 및 계정 권한 회수 체계를 지원합니다.',
    tag: 'Audit & Retention'
  },
  {
    icon: Users,
    title: '조직도 기반 채널 및 실시간 협업',
    desc: '부서 및 프로젝트 단위 채널, 공지 전달, 실시간 읽음 확인 등 사내 업무 소통에 꼭 필요한 기능을 직관적인 인터페이스로 제공합니다.',
    tag: 'Team Channels'
  }
];

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    label: '외부 클라우드 전송 0%',
    detail: '사내 서버 직접 제어'
  },
  {
    icon: Terminal,
    label: '실시간 STOMP 메시징',
    detail: '저지연 양방향 통신'
  },
  {
    icon: Database,
    label: 'PostgreSQL 기반 저장소',
    detail: '안정적인 정합성 보장'
  },
  {
    icon: KeyRound,
    label: 'JWT 세션 보안',
    detail: '인가된 사용자만 접속'
  }
];

import Image from 'next/image';

const ChatHubLogo: React.FC<{ className?: string; textClass?: string }> = ({
  className = 'w-8 h-8',
  textClass = 'text-xl'
}) => (
  <div className="flex items-center gap-2.5 select-none">
    <Image
      src="/chathub_logo.svg"
      alt="ChatHub logo"
      width={40}
      height={40}
      className={className}
      priority
    />
    <div className="flex items-baseline gap-1.5">
      <span className={`font-extrabold tracking-tight text-slate-900 ${textClass}`}>
        Chat<span className="text-indigo-700">Hub</span>
      </span>
      <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
        On-Premise
      </span>
    </div>
  </div>
);

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans antialiased selection:bg-indigo-100 selection:text-indigo-900">
      {/* 상단 네비게이션 */}
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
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

            <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
              <button
                type="button"
                onClick={() => scrollToSection('overview')}
                className="hover:text-indigo-700 transition-colors cursor-pointer"
              >
                메신저 개요
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="hover:text-indigo-700 transition-colors cursor-pointer"
              >
                주요 기능
              </button>
              <a
                href="https://github.com/matthewb2/chathub.git"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 fill-current"
                  aria-hidden="true"
                >
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
                GitHub
              </a>
            </nav>

            <div className="md:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2.5 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none"
                aria-label="메뉴 열기"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-4 space-y-1 shadow-lg">
            <button
              type="button"
              onClick={() => scrollToSection('overview')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              메신저 개요
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              주요 기능
            </button>
            <a
              href="https://github.com/matthewb2/chathub.git"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 fill-current"
                aria-hidden="true"
              >
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
              GitHub
            </a>
          </div>
        )}
      </header>

      {/* 히어로 섹션 (미리보기 없이 특징 소개에 집중) */}
      <section
        id="top"
        className="bg-gradient-to-b from-slate-50 via-white to-white py-16 lg:py-24 border-b border-slate-200/70"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-800 text-xs sm:text-sm font-bold">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>사내 설치형 보안특화 메신저</span>
          </div>

          <h1 className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.2]">
            내부 데이터 통제에 초점을 맞춘
            <br />
            보안형 사내 메신저{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-900 to-indigo-600">
              ChatHub
            </span>
          </h1>

          <p id="overview" className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto scroll-mt-24">
            ChatHub는 조직 내부 서버 환경에서 직접 운영할 수 있도록 설계된 사내 메신저입니다.
            외부 서비스 의존도를 낮추고 암호화 통신, 접근 제어, 채널 기반 실시간 협업을 한곳에 담았습니다.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-slate-600">
            <span className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200">
              Java 21 &amp; Spring Boot
            </span>
            <span className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200">
              WebSocket · STOMP
            </span>
            <span className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200">
              PostgreSQL
            </span>
            <span className="px-3 py-1.5 rounded-md bg-slate-100 border border-slate-200">
              JWT 인증
            </span>
          </div>

          {/* 핵심 요약 4카드 */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-2xs"
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">{item.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{item.detail}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 주요 특징 섹션 */}
      <section id="features" className="py-20 lg:py-24 bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
              <Hash className="w-3.5 h-3.5" />
              Core Features
            </span>
            <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              ChatHub 메신저의 주요 특징
            </h2>
            <p className="mt-3 text-base text-slate-600">
              사내 보안 요구사항과 실시간 업무 소통 흐름을 고려해 구성한 핵심 기능입니다.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature) => {
              const IconComponent = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="bg-white rounded-2xl p-6 border border-slate-200/90 hover:border-indigo-300 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                        {feature.tag}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 푸터 */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <ChatHubLogo className="w-6 h-6" textClass="text-base" />
          <p>© {new Date().getFullYear()} ChatHub. 사내 설치형 보안 메신저 소개 페이지.</p>
        </div>
      </footer>
    </div>
  );
}