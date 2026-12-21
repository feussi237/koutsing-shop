import { useState, type FormEvent } from 'react'
import PhoneField from '../components/PhoneField'
import { useSettings } from '../context/SettingsContext'
import { api } from '../lib/api'
import { btn, errMessage, inputCls, Loading, Notice, panel, useL, useResource } from './shared'

type Lang = { code: string; name: string; is_active: boolean; is_default: boolean }

function Settings() {
  const l = useL()
  const { reload: reloadPublic } = useSettings()
  const { data, error } = useResource<{ data: Record<string, string> }>('/admin/settings')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  if (!data) return <Loading error={error} />
  const labels: [string, string, string][] = [
    ['shop_name', l('Nom de la boutique', 'Shop name'), 'text'], ['whatsapp_number', l('Numéro WhatsApp', 'WhatsApp number'), 'phone'],
    ['contact_phone', l('Téléphone de contact', 'Contact phone'), 'phone'], ['contact_email', l('E-mail de contact', 'Contact e-mail'), 'email'],
    ['shipping_fee', l('Frais de livraison (FCFA)', 'Delivery fee (FCFA)'), 'number'],
    ['free_shipping_from', l('Livraison offerte dès (FCFA, 0 = jamais)', 'Free delivery from (FCFA, 0 = never)'), 'number'], ['low_stock_threshold', l('Seuil de stock faible par défaut', 'Default low-stock threshold'), 'number'], ['currency', l('Devise', 'Currency'), 'text'],
  ]
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    try {
      await api('/admin/settings', { method: 'PUT', body: Object.fromEntries(labels.map(([k]) => [k, k === 'whatsapp_number' ? String(d.get(k) ?? '').replace(/\D/g, '') : String(d.get(k) ?? '')])) })
      reloadPublic()
      setMsg({ ok: true, text: `✓ ${l('Enregistré', 'Saved')}` })
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  return (
    <form onSubmit={save} className={`${panel} grid gap-4 p-5 sm:grid-cols-2`}>
      <h2 className="text-[16px] font-semibold sm:col-span-2">{l('Paramètres du site', 'Website settings')}</h2>
      {labels.map(([k, label, type]) => type === 'phone' ? (
        <PhoneField key={k} name={k} label={label} defaultValue={k === 'whatsapp_number' && data.data[k] ? `+${data.data[k]}` : data.data[k]} labelClass="mb-1 text-[11px]" className="h-[38px] text-[13px]" />
      ) : (<label key={k} className="flex flex-col gap-1 text-[11px] font-medium">{label}<input name={k} type={type} step="any" defaultValue={data.data[k]} className={inputCls} /></label>))}
      <div className="flex items-center gap-3 sm:col-span-2"><button className={btn('primary')} type="submit">{l('Enregistrer', 'Save')}</button>{msg && <Notice ok={msg.ok}>{msg.text}</Notice>}</div>
    </form>
  )
}

function Languages() {
  const l = useL()
  const { reload: reloadPublic } = useSettings()
  const { data, reload } = useResource<{ data: Lang[] }>('/admin/languages')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const update = async (code: string, body: Record<string, unknown>) => {
    try {
      await api(`/admin/languages/${code}`, { method: 'PUT', body })
      setMsg(null)
      reload()
      reloadPublic()
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    void update(String(d.get('code')).toLowerCase(), { name: d.get('name') })
    e.currentTarget.reset()
  }
  return (
    <section className={`${panel} p-5`}>
      <h2 className="text-[16px] font-semibold">{l('Langues de la boutique', 'Shop languages')}</h2>
      <p className="mt-1 text-[12px] text-muted">{l('Le sélecteur de langue du site propose les langues actives (l’interface est traduite en FR et EN).', 'The site language switcher lists the active languages (the interface is translated into FR and EN).')}</p>
      <ul className="mt-3 divide-y divide-line text-[13px]">
        {data?.data.map((g) => (
          <li key={g.code} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span><strong>{g.code.toUpperCase()}</strong> · {g.name} {g.is_default && <span className="text-success">({l('par défaut', 'default')})</span>}</span>
            <span className="flex gap-2">
              <button type="button" className={btn()} onClick={() => void update(g.code, { is_active: !g.is_active })}>{g.is_active ? l('Désactiver', 'Deactivate') : l('Activer', 'Activate')}</button>
              {!g.is_default && <button type="button" className={btn()} onClick={() => void update(g.code, { is_default: true })}>{l('Définir par défaut', 'Make default')}</button>}
            </span>
          </li>
        ))}
      </ul>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
      <form onSubmit={add} className="mt-3 flex flex-wrap gap-2"><input name="code" maxLength={2} required placeholder="es" aria-label="Code" className={`${inputCls} w-20`} /><input name="name" required placeholder="Español" aria-label={l('Nom', 'Name')} className={`${inputCls} max-w-[200px]`} /><button className={btn()} type="submit">+ {l('Ajouter', 'Add')}</button></form>
    </section>
  )
}

function Broadcast() {
  const l = useL()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [audience, setAudience] = useState('all')
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    try {
      const r = await api<{ sent: number }>('/admin/notifications', { method: 'POST', body: { audience, user_id: audience === 'user' ? Number(d.get('user_id')) : undefined, type: d.get('type'), title: d.get('title'), message: d.get('message') } })
      form.reset()
      setMsg({ ok: true, text: `✓ ${r.sent} ${l('destinataire(s)', 'recipient(s)')}` })
    } catch (err) {
      setMsg({ ok: false, text: errMessage(err) })
    }
  }
  return (
    <form onSubmit={send} className={`${panel} grid gap-3 p-5 sm:grid-cols-2`}>
      <h2 className="text-[16px] font-semibold sm:col-span-2">{l('Envoyer une notification', 'Send a notification')}</h2>
      <select value={audience} onChange={(e) => setAudience(e.target.value)} aria-label={l('Destinataires', 'Audience')} className={inputCls}><option value="all">{l('Tous les clients actifs', 'All active customers')}</option><option value="user">{l('Un client (ID)', 'One customer (ID)')}</option></select>
      {audience === 'user' ? <input name="user_id" type="number" min={1} required placeholder="ID" className={inputCls} /> : <select name="type" className={inputCls} aria-label="Type"><option value="promotion">{l('Promotion', 'Promotion')}</option><option value="system">{l('Information', 'Information')}</option></select>}
      {audience === 'user' && <input type="hidden" name="type" value="system" />}
      <input name="title" required maxLength={190} placeholder={l('Titre', 'Title')} aria-label={l('Titre', 'Title')} className={`${inputCls} sm:col-span-2`} />
      <textarea name="message" required maxLength={2000} rows={3} placeholder="Message" aria-label="Message" className="rounded-[4px] border border-line p-3 text-[13px] sm:col-span-2" />
      <div className="flex items-center gap-3 sm:col-span-2"><button className={btn('primary')} type="submit">{l('Envoyer', 'Send')}</button>{msg && <Notice ok={msg.ok}>{msg.text}</Notice>}</div>
    </form>
  )
}

export default function SettingsPage() {
  const l = useL()
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[26px] font-bold">{l('Paramètres & notifications', 'Settings & notifications')}</h1>
      <Settings />
      <Languages />
      <Broadcast />
    </div>
  )
}
