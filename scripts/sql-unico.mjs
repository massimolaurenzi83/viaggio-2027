// Rigenera supabase/da-applicare/fasi-2-9.sql: le migrazioni dalla Fase 2 in poi, in un'unica transazione.
import fs from 'node:fs'
const file = fs.readdirSync('supabase/migrations').filter((f) => f >= '20261215' && f < '20261221').sort()
let out = `-- Viaggio 2027: tutte le modifiche al database dalla Fase 2 alla Fase 9, in un solo file.
-- Da incollare in Supabase → SQL Editor → Run, UNA SOLA VOLTA (la Fase 1 è già applicata).
-- È tutto in una transazione: se qualcosa va storto non cambia niente e si può riprovare.
-- Generato da scripts/sql-unico.mjs a partire da: ${file.join(', ')}

begin;
`
for (const f of file) out += `\n-- ===== ${f} =====\n` + fs.readFileSync('supabase/migrations/' + f, 'utf8').trimEnd() + '\n'
out += '\ncommit;\n'
fs.writeFileSync('supabase/da-applicare/fasi-2-9.sql', out)
console.log(`${file.length} migrazioni → supabase/da-applicare/fasi-2-9.sql`)

// Le modifiche successive, una per file (già applicato fasi-2-9.sql): da incollare una volta ciascuna.
for (const f of fs.readdirSync('supabase/migrations').filter((f) => f >= '20261221').sort()) {
  const nome = f.replace(/^\d+_/, '')
  fs.writeFileSync('supabase/da-applicare/' + nome, `-- Viaggio 2027: ${nome.replace('.sql', '')}. Da incollare in Supabase → SQL Editor → Run, UNA SOLA VOLTA.
-- È tutto in una transazione: se qualcosa va storto non cambia niente e si può riprovare.
-- Generato da scripts/sql-unico.mjs a partire da ${f}

begin;
${fs.readFileSync('supabase/migrations/' + f, 'utf8').trimEnd()}

commit;
`)
  console.log(f + ' → supabase/da-applicare/' + nome)
}
