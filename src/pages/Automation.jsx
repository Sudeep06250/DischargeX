import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import useNow from '../hooks/useNow'
import { simMs, fmt } from '../utils/time'
import { DEPARTMENTS, DEMO_PATIENTS, WARN_MIN, ESCALATE_MIN } from '../data/config'

const MEDS = {
  Dengue: 'Paracetamol 500mg SOS, ORS, plenty of fluids',
  Typhoid: 'Cefixime 200mg twice daily x 7 days, Paracetamol 500mg SOS',
  'Leg fracture': 'Calcium + Vitamin D3, Pain relief x 5 days, cast care',
}
const WARD_RATE = {
  'General ward (Rs 600/day)': 600,
  'Semi-private (Rs 1500/day)': 1500,
  'Private (Rs 3000/day)': 3000,
}

const buildSummary = (p, t) =>
  [
    t('DISCHARGE SUMMARY (DRAFT)'),
    '',
    `${t('Patient:')} ${p.name}, ${p.age || '-'} ${t('yrs')}`,
    `${t('Bed:')} ${p.bed}   ${t('Ward:')} ${t(p.ward || '-')}`,
    `${t('Diagnosis:')} ${t(p.diagnosis || '-')}`,
    '',
    `${t('Treatment given:')} ${t('As per case sheet')}`,
    `${t('Medicines at discharge:')} ${MEDS[p.diagnosis] ? t(MEDS[p.diagnosis]) : t('To be filled by doctor')}`,
    `${t('Advice:')} ${t('Rest, light diet, hydration')}`,
    `${t('Follow-up:')} ${t('OPD after 7 days')}`,
    '',
    `[${t('Doctor to review and sign')}]`,
  ].join('\n')

const Card = ({ title, sub, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="font-bold text-slate-900">{title}</h2>
    {sub && <p className="text-xs text-slate-500">{sub}</p>}
    <div className="mt-3">{children}</div>
  </div>
)

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600'

export default function Automation() {
  const { t } = useTranslation()
  const { cases } = useDischarge()
  const now = useNow()
  const active = cases.filter((c) => !c.departedAt)

  // Alerts and escalation (live)
  const alerts = []
  active.forEach((c) => {
    const min = simMs(c.decisionAt, now) / 60000
    alerts.push({
      lvl: 2,
      tone: 'info',
      text: t('Discharge alert sent to {{n}} departments for {{name}} (Bed {{bed}})', {
        n: DEPARTMENTS.length,
        name: c.patient.name,
        bed: c.patient.bed,
      }),
    })
    c.tasks
      .filter((x) => x.status !== 'done')
      .forEach((x) => {
        const dep = DEPARTMENTS.find((d) => d.key === x.key)
        const vars = { dept: t(dep.name), time: fmt(min * 60000), name: c.patient.name }
        if (min >= ESCALATE_MIN)
          alerts.push({ lvl: 0, tone: 'bad', text: t('ESCALATION: {{dept}} pending for {{time}} for {{name}}. SMS sent to supervisor.', vars) })
        else if (min >= WARN_MIN)
          alerts.push({ lvl: 1, tone: 'warn', text: t('Reminder: {{dept}} pending for {{time}} for {{name}}.', vars) })
      })
  })
  alerts.sort((a, b) => a.lvl - b.lvl)
  const tone = {
    bad: 'border-red-300 bg-red-50 text-red-800',
    warn: 'border-amber-300 bg-amber-50 text-amber-800',
    info: 'border-slate-200 bg-slate-50 text-slate-700',
  }

  // Summary draft (auto, editable)
  const patients = [...cases.slice(0, 15).map((c) => c.patient), ...DEMO_PATIENTS]
  const [pi, setPi] = useState(0)
  const [draft, setDraft] = useState(null)
  const summary = draft ?? buildSummary(patients[pi] || patients[0], t)

  // Bill
  const [days, setDays] = useState(3)
  const [rate, setRate] = useState(600)
  const [meds, setMeds] = useState(1800)
  const [tests, setTests] = useState(2500)
  const [proc, setProc] = useState(0)
  const total = days * rate + Number(meds) + Number(tests) + Number(proc)

  // Expected discharges tomorrow
  const [pred, setPred] = useState([
    { name: 'Sita Devi', bed: 'B-07', note: 'Keep Billing and Pharmacy ready' },
    { name: 'Anil Behera', bed: 'O-03', note: 'Insurance approval pending' },
  ])
  const [pf, setPf] = useState({ name: '', bed: '', note: '' })
  const addPred = (e) => {
    e.preventDefault()
    if (!pf.name) return
    setPred([...pred, pf])
    setPf({ name: '', bed: '', note: '' })
  }

  // Status link / QR
  const [sel, setSel] = useState('')
  const selCase = active.find((c) => String(c.id) === sel) || active[0]
  const link = selCase ? `${window.location.origin}/status/${selCase.id}` : ''

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">{t('Automation')}</h1>
      <p className="mt-1 text-slate-600">
        {t('Alerts, escalation, summary draft, bill estimate and patient status link.')}
      </p>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card
          title={t('Live notifications and escalation')}
          sub={t('{{w}} min reminder, {{e}} min supervisor escalation', { w: WARN_MIN, e: ESCALATE_MIN })}
        >
          {alerts.length === 0 && (
            <p className="text-sm text-slate-500">
              {t('No active discharge. Start one in Workflow and alerts will appear here automatically.')}
            </p>
          )}
          <div className="max-h-64 space-y-2 overflow-auto">
            {alerts.slice(0, 12).map((a, i) => (
              <div key={i} className={`rounded-lg border px-3 py-2 text-sm ${tone[a.tone]}`}>
                {a.text}
              </div>
            ))}
          </div>
        </Card>

        <Card title={t('Auto discharge summary draft')} sub={t('Choose a patient and the draft is pre-filled')}>
          <select
            value={pi}
            onChange={(e) => {
              setPi(Number(e.target.value))
              setDraft(null)
            }}
            className={input}
          >
            {patients.map((p, i) => (
              <option key={i} value={i}>
                {t('{{name}} ({{dx}})', { name: p.name, dx: t(p.diagnosis || 'no diagnosis') })}
              </option>
            ))}
          </select>
          <textarea
            value={summary}
            onChange={(e) => setDraft(e.target.value)}
            rows={10}
            className={`${input} mt-3 font-mono`}
          />
          <button
            onClick={() => navigator.clipboard.writeText(summary)}
            className="mt-2 rounded-lg border border-teal-700 px-3 py-1.5 text-sm font-semibold text-teal-800 hover:bg-teal-50"
          >
            {t('Copy draft')}
          </button>
        </Card>

        <Card title={t('Bill pre-calculation')} sub={t('Estimated bill ready before discharge')}>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label>
              {t('Days')}
              <input type="number" min="1" value={days} onChange={(e) => setDays(Number(e.target.value))} className={input} />
            </label>
            <label>
              {t('Ward')}
              <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className={input}>
                {Object.entries(WARD_RATE).map(([k, v]) => (
                  <option key={k} value={v}>
                    {t(k)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('Medicines (Rs)')}
              <input type="number" value={meds} onChange={(e) => setMeds(e.target.value)} className={input} />
            </label>
            <label>
              {t('Tests (Rs)')}
              <input type="number" value={tests} onChange={(e) => setTests(e.target.value)} className={input} />
            </label>
            <label className="col-span-2">
              {t('Procedure (Rs)')}
              <input type="number" value={proc} onChange={(e) => setProc(e.target.value)} className={input} />
            </label>
          </div>
          <div className="mt-4 flex items-baseline justify-between rounded-lg bg-teal-50 px-4 py-3">
            <span className="text-sm font-semibold text-teal-800">{t('Estimated total')}</span>
            <span className="text-3xl font-extrabold text-teal-700">Rs {total.toLocaleString('en-IN')}</span>
          </div>
        </Card>

        <Card title={t('Expected discharges tomorrow')} sub={t('Heads-up to departments today')}>
          <div className="space-y-2">
            {pred.map((p, i) => (
              <div key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span className="font-bold">{p.name}</span>{' '}
                <span className="text-slate-500">{t('Bed {{bed}}', { bed: p.bed })}</span>
                <div className="text-xs text-slate-600">{t(p.note)}</div>
              </div>
            ))}
          </div>
          <form onSubmit={addPred} className="mt-3 grid grid-cols-3 gap-2">
            <input placeholder={t('Name')} value={pf.name} onChange={(e) => setPf({ ...pf, name: e.target.value })} className={input} />
            <input placeholder={t('Bed')} value={pf.bed} onChange={(e) => setPf({ ...pf, bed: e.target.value })} className={input} />
            <input placeholder={t('Note')} value={pf.note} onChange={(e) => setPf({ ...pf, note: e.target.value })} className={input} />
            <button className="col-span-3 rounded-lg bg-teal-700 py-2 text-sm font-semibold text-white">
              {t('Add and notify departments')}
            </button>
          </form>
        </Card>

        <div className="lg:col-span-2">
          <Card title={t('Patient status link / QR')} sub={t('The attendant scans the QR to see their patient status')}>
            {!selCase ? (
              <p className="text-sm text-slate-500">{t('No active discharge. Start one in Workflow.')}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-6">
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <QRCodeSVG value={link} size={150} />
                </div>
                <div className="min-w-0 flex-1">
                  <select value={selCase.id} onChange={(e) => setSel(e.target.value)} className={input}>
                    {active.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.patient.name} ({t('Bed {{bed}}', { bed: c.patient.bed })})
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 break-all text-sm text-teal-700">{link}</p>
                  <a href={link} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-teal-800 underline">
                    {t('Open status page')}
                  </a>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}