import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Info, LoaderCircle, Inbox, Upload, X, CheckCircle2 } from 'lucide-react'
import { useT } from '../context'
export function Button({ to, variant = 'primary', className = '', type = 'button', ...props }) {
  const cls = 'btn ' + variant + ' ' + className
  return to ? (
    <Link className={cls} to={to} {...props} />
  ) : (
    <button type={type} className={cls} {...props} />
  )
}
export const Card = ({ className = '', ...props }) => (
  <section className={'card ' + className} {...props} />
)
function Field({ as: Tag, label, icon: Icon, children, end, ...props }) {
  const id = props.id
  return (
    <label className="field" htmlFor={id}>
      {label}
      <span className="relative block">
        {Icon && <Icon className="field-icon" size={19} />}
        <Tag {...props} className={'control ' + (Icon ? 'pl-12 ' : '') + (end ? 'pr-12' : '')}>
          {children}
        </Tag>
        {end}
      </span>
    </label>
  )
}
export const Input = (props) => <Field as="input" {...props} />
export const Textarea = (props) => <Field as="textarea" rows={4} {...props} />
export const Select = ({ options, ...props }) => (
  <Field as="select" {...props}>
    {options.map((o) => (
      <option key={o.value ?? o} value={o.value ?? o}>
        {o.label ?? o}
      </option>
    ))}
  </Field>
)
export function FileUpload({ label, ...props }) {
  return (
    <label className="field">
      <span className="row">
        <Upload size={18} />
        {label}
      </span>
      <input
        className="control border-dashed p-3 text-sm"
        type="file"
        accept="image/*,.pdf"
        {...props}
      />
    </label>
  )
}
export const Badge = ({ children, tone = 'mint' }) => (
  <span className={'badge ' + tone}>{children}</span>
)
export function Table({ headers, rows }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <EmptyState />}
    </div>
  )
}
export function Modal({ title, onClose, children }) {
  const dialog = useRef()
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  return (
    <dialog
      aria-label={title}
      className="rounded-2xl p-6 max-w-md w-[90%] text-ink backdrop:bg-slate-900/40"
      ref={dialog}
      onCancel={onClose}
    >
      <div className="stack">
        <div className="row justify-between">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export const Tabs = ({ options, value, onChange }) => (
  <div className="tabs">
    {options.map((o) => (
      <button
        type="button"
        key={o.value}
        aria-pressed={value === o.value}
        onClick={() => onChange(o.value)}
      >
        {o.label}
      </button>
    ))}
  </div>
)
export function Toast({ children }) {
  return (
    <div role="status" className="row rounded-xl bg-teal-50 text-brand p-3">
      <CheckCircle2 size={18} />
      {children}
    </div>
  )
}
export function Loader() {
  const t = useT()
  return (
    <div className="row p-8 justify-center" role="status">
      <LoaderCircle className="animate-spin" />
      {t('loading')}
    </div>
  )
}
export function EmptyState({ children }) {
  const t = useT()
  return (
    <div className="stack items-center p-8 text-slate-500">
      <Inbox />
      {children || t('none')}
    </div>
  )
}
export const PageHeader = ({ title, description, children }) => (
  <div className="row justify-between gap-4">
    <div>
      <h1>{title}</h1>
      {description && <p className="mt-2">{description}</p>}
    </div>
    {children}
  </div>
)
export const Stepper = ({ steps }) => (
  <ol className="stack">
    {steps.map((s, i) => (
      <li key={i} className="row">
        <Badge>{i + 1}</Badge>
        {s}
      </li>
    ))}
  </ol>
)
export const Alert = ({ children, danger = false }) => (
  <div
    role={danger ? 'alert' : 'status'}
    className={
      'rounded-xl flex items-start gap-3 p-4 ' +
      (danger ? 'bg-red-50 text-red-800' : 'bg-sky-50 text-sky-900')
    }
  >
    <Info size={20} className="shrink-0 mt-0.5" />
    <div>{children}</div>
  </div>
)
export function DisclaimerBanner({ estimate = false }) {
  const t = useT()
  return <Alert>{t(estimate ? 'estimateNotice' : 'notice')}</Alert>
}
export const money = (n) => '₹' + Number(n).toLocaleString('en-IN')
export const formData = (e) =>
  Object.fromEntries(
    [...new FormData(e.currentTarget)].map(([k, v]) => [k, v instanceof File ? v.name : v]),
  )
// Shared request state for module pages. Keep failures local to the current page.
export function useAction() {
  const [state, set] = useState({})
  const run = async (job, done) => {
    set({ busy: true })
    try {
      const result = await job()
      done?.(result)
      set({ result })
    } catch (error) {
      set({ error: error.message })
    }
  }
  return {
    run,
    ...state,
    feedback: state.error ? <Alert danger>{state.error}</Alert> : state.busy ? <Loader /> : null,
  }
}
export function Resource({ load, children }) {
  const t = useT()
  const [state, set] = useState({})
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(load)
      .then((data) => active && set({ data }))
      .catch((e) => active && set({ error: e.message }))
    return () => {
      active = false
    }
  }, [load, attempt])
  return state.error ? (
    <Alert danger>
      <div className="row">
        {state.error}
        <Button
          onClick={() => {
            set({})
            retry((n) => n + 1)
          }}
        >
          {t('Try again', 'फिर कोशिश करें')}
        </Button>
      </div>
    </Alert>
  ) : state.data === undefined ? (
    <Loader />
  ) : (
    children(state.data)
  )
}
