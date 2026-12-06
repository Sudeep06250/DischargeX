import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import Logo from './Logo'
import NotificationBell from './NotificationBell'
import { modules } from '../data/modules'
import { useTheme } from '../context/ThemeContext'
import { useRole } from '../context/RoleContext'
import { canAccess, homeFor } from '../data/access'

const MAIN_COUNT = 4

const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'or', label: 'ଓଡ଼ିଆ' },
  { code: 'bn', label: 'বাংলা' },
]

const ROLE_ICON = {
  Admin: '🛡️',
  Doctor: '🩺',
  Nurse: '💉',
  Billing: '💳',
  Pharmacy: '💊',
  Transport: '🚑',
  Patient: '🙂',
}

function ripple(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const size = Math.max(r.width, r.height) * 2
  const s = document.createElement('span')
  s.className = 'ripple'
  s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`
  el.appendChild(s)
  setTimeout(() => s.remove(), 600)
}

function Avatar({ icon, size = 34, big = false }) {
  return (
    <span className="relative flex-none" style={{ width: size, height: size }}>
      <span className="absolute inset-0 rounded-full bg-[conic-gradient(#2dd4bf,#0f766e,#5eead4,#2dd4bf)] [animation-duration:2.2s] group-hover:animate-spin" />
      <span
        className={`absolute inset-[2.5px] flex items-center justify-center rounded-full bg-[#0b1120] ${big ? 'text-xl' : 'text-base'}`}
      >
        {icon}
      </span>
      <span className="absolute -bottom-px -right-px h-2.5 w-2.5 rounded-full border-2 border-[#0b1120] bg-green-500" />
    </span>
  )
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [ind, setInd] = useState({ left: 0, width: 0, show: false })

  const { theme, toggleTheme } = useTheme()
  const { t, i18n } = useTranslation()
  const { user, role, logout } = useRole()
  const { pathname } = useLocation()

  const itemRefs = useRef({})
  const moreRef = useRef(null)
  const avatarRef = useRef(null)
  const animate = useRef(false)

  const visible = modules.filter((m) => canAccess(role, m.path))
  const showHome = canAccess(role, '/')

  const items = [
    ...(showHome ? [{ path: '/', label: t('home', { defaultValue: 'Home' }), icon: '🏠' }] : []),
    ...visible.map((m) => ({
      path: m.path,
      label: m.path === '/workflow' ? t('workflow', { defaultValue: 'Workflow' }) : t(m.name),
      icon: m.icon || '•',
    })),
  ]
  const mainItems = items.slice(0, MAIN_COUNT)
  const moreItems = items.slice(MAIN_COUNT)
  const hasLinks = items.length > 0

  const isActive = (path) => (path === '/' ? pathname === '/' : pathname.startsWith(path))
  const activeMain = mainItems.find((i) => isActive(i.path))
  const activeMore = moreItems.find((i) => isActive(i.path))
  const activeKey = activeMain ? activeMain.path : activeMore ? 'more' : null
  const roleIcon = ROLE_ICON[role] || '🙂'
  const currentLang = i18n.resolvedLanguage || i18n.language

  useLayoutEffect(() => {
    const measure = () => {
      const el = activeKey && itemRefs.current[activeKey]
      if (!el) {
        setInd((p) => ({ ...p, show: false }))
        return
      }
      setInd({ left: el.offsetLeft, width: el.offsetWidth, show: true })
      setTimeout(() => (animate.current = true), 50)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [activeKey, i18n.language, role])

  useEffect(() => {
    setMobileOpen(false)
    setMoreOpen(false)
    setAvatarOpen(false)
  }, [pathname])

  useEffect(() => {
    const close = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false)
      if (avatarRef.current && !avatarRef.current.contains(e.target)) setAvatarOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const menuBase =
    'absolute top-[calc(100%+10px)] z-30 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl transition duration-200 dark:border-slate-700'
  const menuState = (open) =>
    open ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1.5 opacity-0'

  const itemBase =
    'relative flex w-full items-center gap-2.5 overflow-hidden rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-all duration-150 active:scale-[0.96]'

  const dropItem = (path) =>
    `${itemBase} ${
      isActive(path)
        ? "bg-teal-50 text-teal-800 before:absolute before:left-0 before:top-[20%] before:bottom-[20%] before:w-[3px] before:bg-teal-500 before:content-[''] before:[transform:skewX(-16deg)]"
        : 'text-slate-600 hover:bg-slate-100 hover:pl-4 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-slate-800'
    }`

  const closeMoreSoon = () => setTimeout(() => setMoreOpen(false), 300)

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur transition-colors duration-300 dark:border-slate-700 dark:bg-slate-900/90">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link to={homeFor(user)} className="shrink-0 transition-transform duration-200 hover:scale-[1.03]">
          <Logo />
        </Link>

        {hasLinks ? (
          <nav className="relative hidden items-center justify-self-center lg:flex">
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-md border-b-[3px] border-teal-300 bg-teal-700"
              style={{
                width: ind.width,
                opacity: ind.show ? 1 : 0,
                transform: `translateX(${ind.left}px) skewX(-16deg)`,
                transition: animate.current
                  ? 'transform .45s cubic-bezier(.34,1.4,.64,1), width .45s cubic-bezier(.34,1.4,.64,1), opacity .2s'
                  : 'none',
              }}
            />

            {mainItems.map((i) => (
              <Link
                key={i.path}
                to={i.path}
                ref={(el) => (itemRefs.current[i.path] = el)}
                className={`group relative z-10 flex items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive(i.path)
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <span className="text-base transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-110 group-active:scale-90">
                  {i.icon}
                </span>
                {i.label}
              </Link>
            ))}

            {moreItems.length > 0 && (
              <div
                ref={(el) => {
                  moreRef.current = el
                  itemRefs.current.more = el
                }}
                className="relative z-10"
              >
                <button
                  onClick={() => {
                    setAvatarOpen(false)
                    setMoreOpen(!moreOpen)
                  }}
                  className={`group flex items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    activeMore
                      ? 'text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <span className="text-base transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-110">
                    ▦
                  </span>
                  {t('More', { defaultValue: 'More' })}
                  <span className={`text-xs transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`}>▾</span>
                </button>

                <div className={`${menuBase} left-0 min-w-[230px] ${menuState(moreOpen)}`}>
                  {moreItems.map((i) => (
                    <Link
                      key={i.path}
                      to={i.path}
                      onClick={(e) => {
                        ripple(e)
                        closeMoreSoon()
                      }}
                      className={dropItem(i.path)}
                    >
                      <span className="text-base">{i.icon}</span>
                      {i.label}
                      <span
                        className={`ml-auto text-sm transition duration-300 ${
                          isActive(i.path) ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                        }`}
                      >
                        ✓
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </nav>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2 justify-self-end">
          <NotificationBell />

          <div ref={avatarRef} className="relative">
            <button
              onClick={() => {
                setMoreOpen(false)
                setAvatarOpen(!avatarOpen)
              }}
              aria-label="Account menu"
              className="group flex items-center gap-2 rounded-full border border-slate-300 bg-white py-1 pl-1 pr-3 text-sm font-semibold text-slate-700 transition hover:border-teal-500 active:scale-95 dark:border-slate-600 dark:text-slate-200"
            >
              <Avatar icon={roleIcon} />
              <span className="hidden max-w-[90px] truncate sm:block">{user?.name}</span>
              <span className={`text-xs transition-transform duration-200 ${avatarOpen ? 'rotate-180' : ''}`}>▾</span>
            </button>

            <div className={`${menuBase} right-0 w-72 ${menuState(avatarOpen)}`}>
              <div className="group mb-1.5 flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3 dark:border-teal-700/40">
                <Avatar icon={roleIcon} size={46} big />
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-bold text-slate-800">{user?.name}</div>
                  <span className="mt-0.5 inline-block rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                    {t(role)}
                  </span>
                </div>
              </div>

              <div className="px-2 pb-1 pt-2 text-xs font-semibold text-slate-500">
                {t('Language', { defaultValue: 'Language' })}
              </div>
              <div className="grid grid-cols-2 gap-1.5 px-1.5 pb-2">
                {LANGS.map((l) => {
                  const on = currentLang === l.code
                  return (
                    <button
                      key={l.code}
                      onClick={(e) => {
                        ripple(e)
                        i18n.changeLanguage(l.code)
                      }}
                      className={`relative overflow-hidden rounded-lg border px-2 py-1.5 text-sm font-semibold transition active:scale-95 ${
                        on
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-300 text-slate-600 hover:border-teal-600 hover:text-teal-800'
                      }`}
                    >
                      {l.label}
                    </button>
                  )
                })}
              </div>

              <button
                onClick={(e) => {
                  ripple(e)
                  toggleTheme()
                }}
                className={`${itemBase} text-slate-600 hover:bg-slate-100 hover:pl-4 dark:text-slate-300 dark:hover:bg-slate-800`}
              >
                <span className="text-base">{theme === 'light' ? '🌙' : '☀️'}</span>
                {t('Dark theme', { defaultValue: 'Dark theme' })}
                <span
                  className={`relative ml-auto h-5 w-9 flex-none rounded-full transition-colors duration-300 ${
                    theme === 'dark' ? 'bg-teal-700' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-300 ${
                      theme === 'dark' ? 'translate-x-4' : ''
                    }`}
                  />
                </span>
              </button>

              <div className="my-1.5 h-px bg-slate-200 dark:bg-slate-700" />

              <button
                onClick={(e) => {
                  ripple(e)
                  logout()
                }}
                className={`${itemBase} text-slate-600 hover:bg-red-50 hover:pl-4 hover:text-red-600 dark:hover:bg-red-500/15`}
              >
                <span className="text-base">⎋</span>
                {t('Logout', { defaultValue: 'Logout' })}
              </button>
            </div>
          </div>

          {hasLinks && (
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition active:scale-95 dark:border-slate-600 dark:text-slate-200 lg:hidden"
            >
              {mobileOpen ? '✕' : '☰'}
            </button>
          )}
        </div>
      </div>

      {mobileOpen && hasLinks && (
        <nav className="flex flex-col gap-1 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-700 lg:hidden">
          {items.map((i) => (
            <Link
              key={i.path}
              to={i.path}
              onClick={(e) => {
                ripple(e)
                setMobileOpen(false)
              }}
              className={dropItem(i.path)}
            >
              <span className="text-base">{i.icon}</span>
              {i.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}