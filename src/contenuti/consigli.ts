// Consigli del venerdì: film e musica per prepararsi al viaggio (i luoghi li sceglie il server dai voti).
// Ogni settimana, a turno: film, musica, luogo. Aurora riceve i film "ragazzi", gli altri quelli "adulti".
// Da qui si genera anche la tabella public.consigli (scripts/consigli-sql.mjs): un test controlla che siano allineate.
import type { Paese } from './tipi'

export type Consiglio = {
  id: string
  genere: 'film' | 'musica'
  pubblico: 'adulti' | 'ragazzi' | 'tutti'
  paese: Paese
  titolo: string
  /** Film: regista e anno. Musica: artista. */
  chi: string
  perche: string
}

const film = (pubblico: 'adulti' | 'ragazzi', paese: Paese, titolo: string, chi: string, perche: string) => ({ genere: 'film' as const, pubblico, paese, titolo, chi, perche })
const brano = (paese: Paese, titolo: string, chi: string, perche: string) => ({ genere: 'musica' as const, pubblico: 'tutti' as const, paese, titolo, chi, perche })

const ADULTI = [
  film('adulti', 'ny', 'Colazione da Tiffany', 'Blake Edwards, 1961', 'Audrey Hepburn che fa colazione davanti alla vetrina di Tiffany: la New York elegante degli anni Sessanta. Il negozio è ancora lì, sulla Fifth Avenue all\'angolo con la 57ª strada.'),
  film('adulti', 'mx', 'Frida', 'Julie Taymor, 2002', 'Salma Hayek è Frida Kahlo: colori, dolore e passione del Messico. Un ripasso di arte e storia messicana prima di partire.'),
  film('adulti', 'ny', 'Harry, ti presento Sally', 'Rob Reiner, 1989', 'Dodici anni di amicizia tra le strade di Manhattan: Central Park in autunno, il Metropolitan e la scena più famosa da Katz\'s Delicatessen, dove si può ancora mangiare.'),
  film('adulti', 'mx', 'Roma', 'Alfonso Cuarón, 2018', 'Città del Messico negli anni Settanta, in bianco e nero: tre Oscar e il ritratto intimo di una famiglia messicana e della sua tata.'),
  film('adulti', 'ny', 'Il diavolo veste Prada', 'David Frankel, 2006', 'Meryl Streep, Anne Hathaway e la moda di Manhattan: taxi gialli, uffici a Midtown e il ritmo di una città che non si ferma mai.'),
  film('adulti', 'mx', 'Apocalypto', 'Mel Gibson, 2006', 'La civiltà maya al tramonto, tra giungla e città di pietra: un\'idea di come vivevano i popoli delle piramidi che vedremo. Attenzione: è molto violento.'),
  film('adulti', 'ny', 'West Side Story', 'Steven Spielberg, 2021', 'Il musical di Bernstein rifatto da Spielberg: Jets contro Sharks nell\'Upper West Side degli anni Cinquanta, il quartiere demolito per costruire il Lincoln Center.'),
  film('adulti', 'mx', 'Come l\'acqua per il cioccolato', 'Alfonso Arau, 1992', 'Amore e ricette nel Messico della rivoluzione: i piatti di Tita fanno provare a tutti le sue emozioni. Da vedere con fame.'),
  film('adulti', 'ny', 'Gangs of New York', 'Martin Scorsese, 2002', 'La Lower Manhattan dell\'Ottocento, tra immigrati e bande rivali: la storia dura da cui è nata la città che visiteremo.'),
  film('adulti', 'mx', 'Y tu mamá también', 'Alfonso Cuarón, 2001', 'Due ragazzi e una donna in viaggio verso una spiaggia segreta sul Pacifico: un road movie messicano divertente e malinconico. Per adulti.'),
  film('adulti', 'ny', 'Il Padrino', 'Francis Ford Coppola, 1972', 'Gli italiani di New York secondo Coppola: Little Italy e la famiglia Corleone. Da rivedere prima di passeggiare per Mulberry Street.'),
  film('adulti', 'mx', 'Il tesoro della Sierra Madre', 'John Huston, 1948', 'Humphrey Bogart a caccia d\'oro tra le montagne messicane: un classico in bianco e nero su avidità e amicizia.'),
  film('adulti', 'ny', 'Big', 'Penny Marshall, 1988', 'Tom Hanks bambino nel corpo di un adulto, a New York. La scena del pianoforte gigante è da FAO Schwarz, che oggi è al Rockefeller Center.'),
]

const RAGAZZI = [
  film('ragazzi', 'ny', 'Spider-Man: Un nuovo universo', 'Persichetti, Ramsey e Rothman, 2018', 'Miles Morales, ragazzo di Brooklyn, diventa Spider-Man: animazione spettacolare, musica e una New York piena di colori. Ha vinto l\'Oscar.'),
  film('ragazzi', 'mx', 'Coco', 'Pixar, 2017', 'Miguel, la musica e il Día de Muertos: l\'aldilà più colorato del cinema. Perfetto per capire una festa che in Messico è sacra.'),
  film('ragazzi', 'ny', 'Mamma, ho perso l\'aereo 2 – Mi sono smarrito a New York', 'Chris Columbus, 1992', 'Kevin da solo a Manhattan a Natale: il Plaza Hotel, Central Park e l\'albero del Rockefeller Center.'),
  film('ragazzi', 'mx', 'Il libro della vita', 'Jorge R. Gutiérrez, 2014', 'Un\'avventura animata nel Messico del Día de Muertos, con canzoni famose rifatte in stile mariachi: colori e leggende messicane.'),
  film('ragazzi', 'ny', 'Una notte al museo', 'Shawn Levy, 2006', 'Al Museo di Storia Naturale di New York, di notte, si svegliano tutti: T-rex compreso. Il museo esiste davvero, accanto a Central Park.'),
  film('ragazzi', 'mx', 'La strada per El Dorado', 'DreamWorks, 2000', 'Due truffatori spagnoli scoprono una città d\'oro ispirata a Maya e Aztechi: piramidi, giungla e tante risate. Le piramidi vere le vedremo a Chichén Itzá.'),
  film('ragazzi', 'ny', 'Come d\'incanto', 'Kevin Lima, 2007', 'Una principessa delle fiabe finisce nella vera New York: canta a Central Park e scopre che la vita reale è tutta un\'altra cosa.'),
  film('ragazzi', 'mx', 'Nacho Libre', 'Jared Hess, 2006', 'Jack Black è un frate che di nascosto fa il lottatore di lucha libre: comicità pura e le maschere colorate della lotta messicana.'),
  film('ragazzi', 'ny', 'Spider-Man: Homecoming', 'Jon Watts, 2017', 'Peter Parker ha 15 anni, vive nel Queens e prova a fare il supereroe senza farsi scoprire: New York vista da un ragazzo.'),
  film('ragazzi', 'mx', 'Selena', 'Gregory Nava, 1997', 'Jennifer Lopez è Selena, la regina della musica tejana tra Stati Uniti e Messico: una storia vera di musica e sogni.'),
  film('ragazzi', 'ny', 'Wonder', 'Stephen Chbosky, 2017', 'Auggie, dieci anni, va a scuola per la prima volta, a Manhattan: una storia che fa ridere e commuovere.'),
  film('ragazzi', 'mx', 'Sotto la stessa luna', 'Patricia Riggen, 2007', 'Un bambino messicano attraversa il confine per ritrovare la mamma a Los Angeles: un film delicato su chi parte e chi resta.'),
  film('ragazzi', 'ny', 'Percy Jackson e gli dei dell\'Olimpo – Il ladro di fulmini', 'Chris Columbus, 2010', 'Nel film l\'Olimpo è al 600° piano dell\'Empire State Building. Quando ci saliremo, cercate l\'ascensore segreto!'),
]

const MUSICA = [
  brano('ny', 'Empire State of Mind', 'Jay-Z e Alicia Keys', 'L\'inno moderno di New York: da Brooklyn a Times Square, la città dei sogni in quattro minuti.'),
  brano('mx', 'La Bamba', 'Ritchie Valens', 'Una canzone popolare di Veracruz diventata rock and roll nel 1958: impossibile stare fermi.'),
  brano('ny', 'New York, New York', 'Frank Sinatra', 'La canzone che allo stadio degli Yankees si suona alla fine di ogni partita in casa.'),
  brano('mx', 'Bésame mucho', 'Consuelo Velázquez', 'Scritta dalla pianista messicana Consuelo Velázquez intorno al 1940: è una delle canzoni più incise di sempre. Provate la versione che preferite.'),
  brano('ny', 'Rhapsody in Blue', 'George Gershwin', 'Il clarinetto che apre il nostro trailer: Gershwin la scrisse nel 1924, ispirato dal ritmo dell\'America moderna.'),
  brano('mx', 'La Llorona', 'Chavela Vargas', 'La leggenda della donna che piange vicino all\'acqua, nella voce profonda di Chavela Vargas. In Coco la canta nonna Imelda.'),
  brano('ny', 'Welcome to New York', 'Taylor Swift', 'Il primo brano di «1989»: l\'arrivo in città con gli occhi di chi ci arriva per la prima volta.'),
  brano('mx', 'El Rey', 'Vicente Fernández', 'Il canto dei mariachi per eccellenza: in Messico lo cantano tutti alle feste, a squarciagola.'),
  brano('ny', 'New York State of Mind', 'Billy Joel', 'Billy Joel torna a casa dopo anni in California: la nostalgia di New York in una ballata al pianoforte.'),
  brano('mx', 'Ella Baila Sola', 'Eslabon Armado e Peso Pluma', 'Il «corrido» moderno che nel 2023 ha portato la musica messicana in cima alle classifiche di tutto il mondo.'),
  brano('ny', 'Englishman in New York', 'Sting', 'Un inglese a New York, tra buone maniere e una città che corre: ascoltate il sax di Branford Marsalis.'),
  brano('mx', 'Oye como va', 'Santana', 'Carlos Santana è nato in Messico, nello stato di Jalisco: con la sua chitarra i ritmi latini sono entrati nel rock.'),
  brano('mx', 'Cucurrucucú paloma', 'Caetano Veloso', 'Una canzone messicana degli anni Cinquanta, di Tomás Méndez, sulla colomba che piange un amore perduto: qui nella versione più dolce.'),
]

const numera = <T extends { genere: string; pubblico: string }>(lista: T[], prefisso: string) =>
  lista.map((c, i) => ({ ...c, id: `${prefisso}-${String(i + 1).padStart(2, '0')}` }))

export const CONSIGLI: Consiglio[] = [...numera(ADULTI, 'film-adulti'), ...numera(RAGAZZI, 'film-ragazzi'), ...numera(MUSICA, 'musica')]

export const consiglioPerId = (id: string) => CONSIGLI.find((c) => c.id === id)

/** Dove vederlo o ascoltarlo: ricerca su JustWatch (piattaforme in Italia) o su Spotify. */
export function linkConsiglio(c: Consiglio): { url: string; etichetta: string } {
  return c.genere === 'film'
    ? { url: `https://www.justwatch.com/it/cerca?q=${encodeURIComponent(c.titolo)}`, etichetta: 'Dove vederlo' }
    : { url: `https://open.spotify.com/search/${encodeURIComponent(`${c.titolo} ${c.chi}`)}`, etichetta: 'Ascolta su Spotify' }
}

/** Testo della notifica: lo stesso nel database (generato da qui). */
export function notifica(c: Consiglio): { titolo: string; testo: string } {
  return c.genere === 'film'
    ? { titolo: '🎬 Il film del weekend', testo: `Preparati al viaggio a New York e in Messico: guarda «${c.titolo}».` }
    : { titolo: '🎵 Entra nelle note del tuo viaggio', testo: `Questa settimana ascolta «${c.titolo}» di ${c.chi}.` }
}
