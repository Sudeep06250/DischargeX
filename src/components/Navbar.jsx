import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import Logo from './Logo'
import { modules } from '../data/modules'
import { useTheme } from '../context/ThemeContext'
import { useRole } from '../context/RoleContext'
import { canAccess, homeFor } from '../data/access'

export default function Navbar() {
  const [open, setOpen] = useState(false)

  const { theme, toggleTheme } = useTheme()
  const { t, i18n } = useTranslation()
  const { user, role, logout } = useRole()

  const visible = modules.filter((m) => canAccess(role, m.path))
  const showHome = canAccess(role, '/')
  const hasLinks = showHome || visible.length > 0

  const linkClass = ({ isActive }) =>
    `px-2.5 py-2 rounded-lg text-sm font-semibold transition ${
      isActive
        ? 'bg-teal-700 text-white'
        : 'text-slate-600 hover:bg-teal-50 hover:text-teal-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-teal-300'
    }`

  const selectClass =
    'rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-white'

  const getModuleName = (module) => (module.path === '/workflow' ? t('workflow') : module.name)

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 transition-colors duration-300">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <Link to={homeFor(user)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-0.5 xl:flex">
          {showHome && (
            <NavLink to="/" end className={linkClass}>
              {t('home')}
            </NavLink>
          )}
          {visible.map((m) => (
            <NavLink key={m.path} to={m.path} className={linkClass}>
              {getModuleName(m)}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden text-right leading-tight sm:block">
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{user.name}</div>
            <div className="text-xs text-teal-700 dark:text-teal-300">{role}</div>
          </div>

          <select
            value={i18n.resolvedLanguage || i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
            aria-label="Select language"
            className={`max-w-[110px] ${selectClass}`}
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="or">ଓଡ଼ିଆ</option>
            <option value="bn">বাংলা</option>
          </select>

          <button
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-xl hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 transition-all"
            title="Toggle Theme"
            aria-label="Toggle dark and light theme"
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>

          <button
            onClick={logout}
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700 dark:bg-slate-200 dark:text-slate-900"
          >
            Logout
          </button>

          {hasLinks && (
            <button
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200 xl:hidden"
              onClick={() => setOpen(!open)}
            >
              {open ? 'Close' : 'Menu'}
            </button>
          )}
        </div>
      </div>

      {open && hasLinks && (
        <nav className="flex flex-col gap-1 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900 xl:hidden">
          {showHome && (
            <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
              {t('home')}
            </NavLink>
          )}
          {visible.map((m) => (
            <NavLink key={m.path} to={m.path} className={linkClass} onClick={() => setOpen(false)}>
              {getModuleName(m)}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}