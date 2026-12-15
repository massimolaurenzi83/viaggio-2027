# Pronti a partire — design (approvato da Ciccio il 15/12/2026)

## Perché
Una lista di controllo per ognuno dei 5, perché nessuno arrivi alla partenza senza documenti in regola.
Gli anelli di avanzamento di tutti sono visibili a tutti, per creare un po' di sana competizione.
In più tiene viva l'app nei mesi prima del viaggio.

## Cosa
- **Pagina `/pronti`**, raggiungibile dalla Home. In alto gli anelli dei 5, con nome, avatar e percentuale.
- **I miei documenti**, per persona:
  - passaporto (elettronico, scadenza dopo il 20/02/2028);
  - ESTA (40 $, solo sul sito ufficiale);
  - ingresso in Messico;
  - copie dei documenti;
  - documenti per minori, solo per Aurora.
  Ogni voce ha una spiegazione e il link ufficiale.
- **Cose di gruppo:** assicurazione sanitaria, auto a noleggio, patente internazionale per chi guida, adattatori. Basta che uno spunti e vale per tutti; chiunque può togliere la spunta.
- **La mia valigia:** voci già pronte per New York e per il Messico, più le voci proprie (massimo 50). Il contenuto è privato: agli altri arriva solo il conteggio per l'anello.
- **Interruttore** "Promemoria per la partenza" in "Chi sei" (preferenza `partenza`).

## Notifiche (tipo `partenza`), alle 18 italiane, solo a chi non ha spuntato
| Quando | Cosa |
|---|---|
| 31/01/2027 | Passaporto, a tutti quelli senza spunta |
| 15/03/2027 | ESTA |
| 15/06/2027 | Ingresso in Messico, e assicurazione se nessuno l'ha spuntata |
| Partenza − 7 | Valigia, a tutti |

**Promemoria del passaporto nelle altre notifiche:** dal 31/01/2027 alle 18, ogni altra notifica di chi non ha spuntato il passaporto aggiunge in fondo " · 🛂 Ricorda: controlla il passaporto".

## Approcci
- **A (scelto):** le spunte nel database e il testo delle voci nell'app (`src/contenuti/partenza.ts`). Il database conosce solo gli id che servono alle notifiche.
- **B:** anche le voci nel database. Più rigido, e ogni modifica di testo richiederebbe un SQL. Scartato.

## Decisioni mie
- Aurora è riconosciuta dal nome, come nei consigli.
- La patente internazionale è una voce di gruppo ("per chi guida").
- Le voci di gruppo contano nell'anello di tutti.
