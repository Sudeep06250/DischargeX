import { useLocation } from 'react-router-dom'
import { modules } from '../data/modules'

export default function Placeholder() {
  const { pathname } = useLocation()
  const m = modules.find((x) => x.path === pathname)

  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="text-5xl">{m?.icon}</div>
      <h1 className="mt-4 text-3xl font-extrabold text-slate-900">{m?.name}</h1>
      <p className="mt-2 text-slate-600">{m?.desc}</p>
      <div className="mt-8 rounded-xl border-2 border-dashed border-slate-300 p-10 text-center text-slate-500">
        Ye page next step mein banega.
      </div>
    </div>
  )
}