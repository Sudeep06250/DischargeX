import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { modules } from '../data/modules'
import { useRole } from '../context/RoleContext'
import { canAccess } from '../data/access'

const stats = [
  { value: '3 to 6 hrs', label: 'extra wait after discharge decision' },
  { value: '5 depts', label: 'cleared in parallel, not one by one' },
  { value: '1 screen', label: 'live view of every delayed patient' },
]

export default function Home() {
  const { t } = useTranslation()
  const { role, user } = useRole()
  const visible = modules.filter((m) => canAccess(role, m.path))

  return (
    <div>
      <section className="bg-gradient-to-b from-teal-50 to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <p className="mb-4 inline-block rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
            {user?.name} · {t(role)}
          </p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
            {t('The doctor has written the discharge.')}
            <br />
            <span className="text-teal-700">{t('Why do patients take hours to leave the bed?')}</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            {t('DischargeX tracks the time of every discharge, clears billing, pharmacy, summary and transport together, and shows where the bottleneck is.')}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/workflow"
              className="rounded-lg bg-teal-700 px-6 py-3 font-semibold text-white shadow hover:bg-teal-800"
            >
              {t('Open discharge workflow')}
            </Link>
            {canAccess(role, '/analyzer') && (
              <Link
                to="/analyzer"
                className="rounded-lg border border-teal-700 px-6 py-3 font-semibold text-teal-800 hover:bg-teal-50"
              >
                {t('See bottlenecks')}
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-10 md:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="text-3xl font-extrabold text-teal-700">{t(s.value)}</div>
            <div className="mt-1 text-slate-600">{t(s.label)}</div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <h2 className="mb-5 text-2xl font-bold text-slate-900">{t('Your modules')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((m) => (
            <Link
              key={m.path}
              to={m.path}
              className="group rounded-xl border border-slate-200 bg-white p-6 transition hover:border-teal-600 hover:shadow-md"
            >
              <div className="text-3xl">{m.icon}</div>
              <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-teal-800">{t(m.name)}</h3>
              <p className="mt-1 text-sm text-slate-600">{t(m.desc)}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}