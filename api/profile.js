import { createHmac, timingSafeEqual } from 'node:crypto'
import { neon } from '@neondatabase/serverless'

function verifyTelegramInitData(initData, botToken) {
  if (!initData || !botToken) return null
  const params = new URLSearchParams(initData)
  const receivedHash = params.get('hash')
  if (!receivedHash) return null
  params.delete('hash')
  params.delete('signature')
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const expected = createHmac('sha256', secret).update(check).digest('hex')
  const a = Buffer.from(expected, 'hex'), b = Buffer.from(receivedHash, 'hex')
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  const authDate = Number(params.get('auth_date') || 0)
  if (!authDate || Date.now()/1000-authDate > 86400 || authDate > Date.now()/1000+60) return null
  try { const user = JSON.parse(params.get('user') || 'null'); return user && Number.isSafeInteger(user.id) ? user : null } catch { return null }
}
function ageAtLeast18(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false
  const d = new Date(value + 'T00:00:00Z')
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0,10) !== value) return false
  const n = new Date()
  let age = n.getUTCFullYear()-d.getUTCFullYear()
  if (n.getUTCMonth()<d.getUTCMonth() || (n.getUTCMonth()===d.getUTCMonth() && n.getUTCDate()<d.getUTCDate())) age--
  return age >= 18 && age <= 110
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  if (!['GET','POST'].includes(req.method)) return res.status(405).json({error:'Method not allowed'})
  const token=process.env.TELEGRAM_BOT_TOKEN, db=process.env.DATABASE_URL
  if (!token || !db) return res.status(503).json({error:'Сервер профилей ещё не настроен. Нужны TELEGRAM_BOT_TOKEN и DATABASE_URL.'})
  const user=verifyTelegramInitData(req.headers['x-telegram-init-data'] || req.body?.initData,token)
  if (!user) return res.status(401).json({error:'Не удалось подтвердить Telegram. Открой LII через бота и попробуй снова.'})
  const sql=neon(db)
  try {
    await sql`CREATE TABLE IF NOT EXISTS lii_profiles (
      telegram_id BIGINT PRIMARY KEY, telegram_username TEXT, first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '', display_name TEXT NOT NULL, birth_date DATE NOT NULL,
      city TEXT NOT NULL, country TEXT NOT NULL, languages TEXT[] NOT NULL DEFAULT '{}',
      bio TEXT NOT NULL DEFAULT '', accepted_terms BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`
    if (req.method==='GET') {
      const rows=await sql`SELECT telegram_id,display_name,birth_date,city,country,languages,bio,accepted_terms FROM lii_profiles WHERE telegram_id=${user.id} LIMIT 1`
      return res.status(200).json({profile:rows[0]||null,telegramUser:{first_name:user.first_name||'',last_name:user.last_name||'',username:user.username||''}})
    }
    const b=req.body||{}, displayName=String(b.displayName||'').trim().slice(0,60)
    const birthDate=String(b.birthDate||''), city=String(b.city||'').trim().slice(0,100), country=String(b.country||'').trim().slice(0,100)
    const bio=String(b.bio||'').trim().slice(0,500), languages=Array.isArray(b.languages)?[...new Set(b.languages.map(x=>String(x).trim()).filter(Boolean))].slice(0,10):[]
    if (!displayName||!birthDate||!city||!country||!languages.length||b.acceptedTerms!==true) return res.status(400).json({error:'Заполни обязательные поля и подтверди правила LII.'})
    if (!ageAtLeast18(birthDate)) return res.status(403).json({error:'LII доступен только с 18 лет. Проверь дату рождения.'})
    const rows=await sql`INSERT INTO lii_profiles (telegram_id,telegram_username,first_name,last_name,display_name,birth_date,city,country,languages,bio,accepted_terms,updated_at)
      VALUES (${user.id},${user.username||null},${user.first_name||''},${user.last_name||''},${displayName},${birthDate},${city},${country},${languages},${bio},TRUE,NOW())
      ON CONFLICT (telegram_id) DO UPDATE SET telegram_username=EXCLUDED.telegram_username,first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,display_name=EXCLUDED.display_name,birth_date=EXCLUDED.birth_date,city=EXCLUDED.city,country=EXCLUDED.country,languages=EXCLUDED.languages,bio=EXCLUDED.bio,accepted_terms=TRUE,updated_at=NOW()
      RETURNING telegram_id,display_name,birth_date,city,country,languages,bio,accepted_terms`
    return res.status(200).json({profile:rows[0]})
  } catch(e) { console.error('LII profile API',e); return res.status(500).json({error:'Не удалось сохранить профиль. Попробуй позже.'}) }
}
