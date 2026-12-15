-- Viaggio 2027: consigli. Da incollare in Supabase → SQL Editor → Run, UNA SOLA VOLTA.
-- È tutto in una transazione: se qualcosa va storto non cambia niente e si può riprovare.
-- Generato da scripts/sql-unico.mjs a partire da 20261221000001_consigli.sql

begin;
-- Consigli del venerdì: film, musica e luoghi per prepararsi al viaggio, con una notifica push.
-- Il primo arriva appena una persona finisce di votare (un film); poi ogni venerdì alle 18 italiane, a turno
-- musica, luogo (il più votato non ancora proposto) e film. Aurora riceve i film per ragazzi.
-- L'ultimo venerdì prima della partenza arriva a tutti il saluto. Si spengono con la preferenza "consigli".

alter table public.push_queue drop constraint push_queue_tipo_check;
alter table public.push_queue add constraint push_queue_tipo_check
  check (tipo in ('gruppo', 'fuso', 'parola', 'promemoria', 'voto', 'consiglio'));

create table public.consigli (
  id text primary key,
  genere text not null check (genere in ('film', 'musica', 'luogo')),
  pubblico text not null check (pubblico in ('adulti', 'ragazzi', 'tutti')),
  ordine int not null,
  titolo text not null,
  testo text not null,
  url text not null unique
);
alter table public.consigli enable row level security;
revoke all on public.consigli from anon, authenticated;

-- Generato da scripts/consigli-sql.mjs (film e musica da src/contenuti/consigli.ts, luoghi dalle schede).
-- dati:inizio
insert into public.consigli (id, genere, pubblico, ordine, titolo, testo, url) values
  ('film-adulti-01', 'film', 'adulti', 1, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Colazione da Tiffany».', '/consiglio/film-adulti-01'),
  ('film-adulti-02', 'film', 'adulti', 2, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Frida».', '/consiglio/film-adulti-02'),
  ('film-adulti-03', 'film', 'adulti', 3, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Harry, ti presento Sally».', '/consiglio/film-adulti-03'),
  ('film-adulti-04', 'film', 'adulti', 4, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Roma».', '/consiglio/film-adulti-04'),
  ('film-adulti-05', 'film', 'adulti', 5, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Il diavolo veste Prada».', '/consiglio/film-adulti-05'),
  ('film-adulti-06', 'film', 'adulti', 6, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Apocalypto».', '/consiglio/film-adulti-06'),
  ('film-adulti-07', 'film', 'adulti', 7, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «West Side Story».', '/consiglio/film-adulti-07'),
  ('film-adulti-08', 'film', 'adulti', 8, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Come l''acqua per il cioccolato».', '/consiglio/film-adulti-08'),
  ('film-adulti-09', 'film', 'adulti', 9, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Gangs of New York».', '/consiglio/film-adulti-09'),
  ('film-adulti-10', 'film', 'adulti', 10, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Y tu mamá también».', '/consiglio/film-adulti-10'),
  ('film-adulti-11', 'film', 'adulti', 11, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Il Padrino».', '/consiglio/film-adulti-11'),
  ('film-adulti-12', 'film', 'adulti', 12, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Il tesoro della Sierra Madre».', '/consiglio/film-adulti-12'),
  ('film-adulti-13', 'film', 'adulti', 13, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Big».', '/consiglio/film-adulti-13'),
  ('film-ragazzi-01', 'film', 'ragazzi', 14, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Spider-Man: Un nuovo universo».', '/consiglio/film-ragazzi-01'),
  ('film-ragazzi-02', 'film', 'ragazzi', 15, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Coco».', '/consiglio/film-ragazzi-02'),
  ('film-ragazzi-03', 'film', 'ragazzi', 16, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Mamma, ho perso l''aereo 2 – Mi sono smarrito a New York».', '/consiglio/film-ragazzi-03'),
  ('film-ragazzi-04', 'film', 'ragazzi', 17, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Il libro della vita».', '/consiglio/film-ragazzi-04'),
  ('film-ragazzi-05', 'film', 'ragazzi', 18, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Una notte al museo».', '/consiglio/film-ragazzi-05'),
  ('film-ragazzi-06', 'film', 'ragazzi', 19, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «La strada per El Dorado».', '/consiglio/film-ragazzi-06'),
  ('film-ragazzi-07', 'film', 'ragazzi', 20, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Come d''incanto».', '/consiglio/film-ragazzi-07'),
  ('film-ragazzi-08', 'film', 'ragazzi', 21, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Nacho Libre».', '/consiglio/film-ragazzi-08'),
  ('film-ragazzi-09', 'film', 'ragazzi', 22, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Spider-Man: Homecoming».', '/consiglio/film-ragazzi-09'),
  ('film-ragazzi-10', 'film', 'ragazzi', 23, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Selena».', '/consiglio/film-ragazzi-10'),
  ('film-ragazzi-11', 'film', 'ragazzi', 24, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Wonder».', '/consiglio/film-ragazzi-11'),
  ('film-ragazzi-12', 'film', 'ragazzi', 25, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Sotto la stessa luna».', '/consiglio/film-ragazzi-12'),
  ('film-ragazzi-13', 'film', 'ragazzi', 26, '🎬 Il film del weekend', 'Preparati al viaggio a New York e in Messico: guarda «Percy Jackson e gli dei dell''Olimpo – Il ladro di fulmini».', '/consiglio/film-ragazzi-13'),
  ('musica-01', 'musica', 'tutti', 27, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Empire State of Mind» di Jay-Z e Alicia Keys.', '/consiglio/musica-01'),
  ('musica-02', 'musica', 'tutti', 28, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «La Bamba» di Ritchie Valens.', '/consiglio/musica-02'),
  ('musica-03', 'musica', 'tutti', 29, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «New York, New York» di Frank Sinatra.', '/consiglio/musica-03'),
  ('musica-04', 'musica', 'tutti', 30, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Bésame mucho» di Consuelo Velázquez.', '/consiglio/musica-04'),
  ('musica-05', 'musica', 'tutti', 31, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Rhapsody in Blue» di George Gershwin.', '/consiglio/musica-05'),
  ('musica-06', 'musica', 'tutti', 32, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «La Llorona» di Chavela Vargas.', '/consiglio/musica-06'),
  ('musica-07', 'musica', 'tutti', 33, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Welcome to New York» di Taylor Swift.', '/consiglio/musica-07'),
  ('musica-08', 'musica', 'tutti', 34, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «El Rey» di Vicente Fernández.', '/consiglio/musica-08'),
  ('musica-09', 'musica', 'tutti', 35, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «New York State of Mind» di Billy Joel.', '/consiglio/musica-09'),
  ('musica-10', 'musica', 'tutti', 36, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Ella Baila Sola» di Eslabon Armado e Peso Pluma.', '/consiglio/musica-10'),
  ('musica-11', 'musica', 'tutti', 37, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Englishman in New York» di Sting.', '/consiglio/musica-11'),
  ('musica-12', 'musica', 'tutti', 38, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Oye como va» di Santana.', '/consiglio/musica-12'),
  ('musica-13', 'musica', 'tutti', 39, '🎵 Entra nelle note del tuo viaggio', 'Questa settimana ascolta «Cucurrucucú paloma» di Caetano Veloso.', '/consiglio/musica-13'),
  ('luogo-moma', 'luogo', 'tutti', 1, '📍 Il luogo della settimana: MoMA', 'Lo sapevi? Il museo aprì nel novembre 1929, appena nove giorni dopo il crollo della Borsa di Wall Street, ed è nato per iniziativa di tre signore appassionate…', '/luogo/moma'),
  ('luogo-national-geographic-encounter', 'luogo', 'tutti', 2, '📍 Il luogo della settimana: National Geographic Encounter', 'Lo sapevi? Era pensata per far "entrare" i visitatori nell''oceano senza bagnarsi, usando soprattutto schermi enormi, proiezioni e suoni.', '/luogo/national-geographic-encounter'),
  ('luogo-madame-tussauds', 'luogo', 'tutti', 3, '📍 Il luogo della settimana: Madame Tussauds', 'Lo sapevi? Marie Tussaud imparò l''arte della cera da un medico francese e, durante la Rivoluzione, modellò le maschere mortuarie di personaggi famosi: da lì…', '/luogo/madame-tussauds'),
  ('luogo-ground-zero-9-11-memorial', 'luogo', 'tutti', 4, '📍 Il luogo della settimana: Ground Zero e 9/11 Memorial', 'Lo sapevi? Le due vasche del memoriale, chiamate "Reflecting Absence", occupano esattamente l''impronta delle due torri; sui parapetti sono incisi i nomi di…', '/luogo/ground-zero-9-11-memorial'),
  ('luogo-broadway', 'luogo', 'tutti', 5, '📍 Il luogo della settimana: Broadway (spettacolo)', 'Lo sapevi? Broadway è soprannominata "Great White Way", la grande via bianca: il nome viene dalle luci elettriche che all''inizio del Novecento la illuminavano…', '/luogo/broadway'),
  ('luogo-wall-street-toro', 'luogo', 'tutti', 6, '📍 Il luogo della settimana: Wall Street e il Toro', 'Lo sapevi? Il Toro non doveva stare lì: lo scultore Arturo Di Modica lo piazzò di nascosto davanti alla Borsa nella notte del 15 dicembre 1989, a sue spese; il…', '/luogo/wall-street-toro'),
  ('luogo-statua-della-liberta-ellis-island', 'luogo', 'tutti', 7, '📍 Il luogo della settimana: Statua della Libertà ed Ellis Island', 'Lo sapevi? La Statua è un dono della Francia, inaugurato nel 1886: l''ossatura di ferro interna fu progettata da Gustave Eiffel, lo stesso della torre di Parigi.', '/luogo/statua-della-liberta-ellis-island'),
  ('luogo-upper-east-side-gossip-girl', 'luogo', 'tutti', 8, '📍 Il luogo della settimana: Upper East Side (Gossip Girl)', 'Lo sapevi? La scuola della serie, Constance Billard, non esiste: l''esterno è quello del Museum of the City of New York, in Fifth Avenue, tra la 103ª e la 104ª…', '/luogo/upper-east-side-gossip-girl'),
  ('luogo-central-park', 'luogo', 'tutti', 9, '📍 Il luogo della settimana: Central Park (Friends)', 'Lo sapevi? Il parco è interamente artificiale: fu progettato a metà Ottocento da Frederick Law Olmsted e Calvert Vaux, che spostarono tonnellate di terra e…', '/luogo/central-park'),
  ('luogo-caserma-ghostbusters', 'luogo', 'tutti', 10, '📍 Il luogo della settimana: Caserma dei Ghostbusters', 'Lo sapevi? Nel film del 1984 solo l''esterno è quello di New York: gli interni furono girati in una caserma di Los Angeles.', '/luogo/caserma-ghostbusters'),
  ('luogo-empire-state-building', 'luogo', 'tutti', 11, '📍 Il luogo della settimana: Empire State Building', 'Lo sapevi? Fu costruito in appena 410 giorni, tra il 1930 e il 1931: nei momenti di punta saliva di più di quattro piani a settimana.', '/luogo/empire-state-building'),
  ('luogo-messa-gospel-harlem', 'luogo', 'tutti', 12, '📍 Il luogo della settimana: Messa gospel ad Harlem', 'Lo sapevi? L''Abyssinian Baptist Church, fondata nel 1808, è una delle chiese afroamericane più antiche e influenti degli Stati Uniti, e per decenni è stata il…', '/luogo/messa-gospel-harlem'),
  ('luogo-chinatown-little-italy', 'luogo', 'tutti', 13, '📍 Il luogo della settimana: Chinatown e Little Italy', 'Lo sapevi? Little Italy oggi è piccolissima, poche strade attorno a Mulberry Street, perché il quartiere è stato assorbito nel tempo da Chinatown, che invece è…', '/luogo/chinatown-little-italy'),
  ('luogo-ponte-di-brooklyn', 'luogo', 'tutti', 14, '📍 Il luogo della settimana: Ponte di Brooklyn', 'Lo sapevi? Nel 1884, per dimostrare che il ponte era solido, il circo di P. T. Barnum lo attraversò con 21 elefanti.', '/luogo/ponte-di-brooklyn'),
  ('luogo-top-of-the-rock', 'luogo', 'tutti', 15, '📍 Il luogo della settimana: Top of the Rock', 'Lo sapevi? La famosa foto "Lunch atop a Skyscraper", con undici operai seduti su una trave a centinaia di metri da terra, fu scattata nel 1932 durante la…', '/luogo/top-of-the-rock'),
  ('luogo-rockefeller-center', 'luogo', 'tutti', 16, '📍 Il luogo della settimana: Rockefeller Center', 'Lo sapevi? La tradizione dell''albero di Natale nacque nel 1931: gli operai del cantiere, in piena Grande Depressione, ne misero uno piccolo tra le baracche e…', '/luogo/rockefeller-center'),
  ('luogo-times-square', 'luogo', 'tutti', 17, '📍 Il luogo della settimana: Times Square', 'Lo sapevi? Fino al 1904 la zona si chiamava Longacre Square: prese il nome attuale quando il giornale New York Times trasferì qui la sua sede.', '/luogo/times-square'),
  ('luogo-coney-island', 'luogo', 'tutti', 18, '📍 Il luogo della settimana: Coney Island', 'Lo sapevi? La montagna russa Cyclone è aperta dal 1927, è in legno e ancora oggi funziona: è stata dichiarata monumento storico nazionale.', '/luogo/coney-island'),
  ('luogo-madison-square-garden', 'luogo', 'tutti', 19, '📍 Il luogo della settimana: Madison Square Garden', 'Lo sapevi? Quella attuale è la quarta arena con questo nome ed è stata inaugurata nel 1968: fu costruita sopra una stazione ferroviaria in funzione.', '/luogo/madison-square-garden'),
  ('luogo-escape-room', 'luogo', 'tutti', 20, '📍 Il luogo della settimana: Escape room', 'Lo sapevi? Il formato nacque in Giappone nel 2007, a Kyoto, come "gioco di fuga dal vivo" ispirato ai videogiochi, e da lì si diffuse in tutto il mondo.', '/luogo/escape-room'),
  ('luogo-cancun-zona-hotelera', 'luogo', 'tutti', 21, '📍 Il luogo della settimana: Cancún – Zona Hotelera e spiagge', 'Lo sapevi? Fino ai primi anni Settanta qui c''erano quasi solo palme e pescatori: la Zona Hotelera è stata progettata a tavolino dal governo messicano per…', '/luogo/cancun-zona-hotelera'),
  ('luogo-musa-museo-subacqueo', 'luogo', 'tutti', 22, '📍 Il luogo della settimana: MUSA – Museo Subacqueo', 'Lo sapevi? Molte statue sono calchi di persone reali, tra cui abitanti dell''isola: il loro volto è davvero sotto il mare, trasformato piano piano in un piccolo…', '/luogo/musa-museo-subacqueo'),
  ('luogo-isla-mujeres', 'luogo', 'tutti', 23, '📍 Il luogo della settimana: Isla Mujeres', 'Lo sapevi? Il nome significa "isola delle donne": nel 1517 gli spagnoli vi trovarono statuette di una dea maya, probabilmente Ixchel, dea della luna e della…', '/luogo/isla-mujeres'),
  ('luogo-isla-contoy', 'luogo', 'tutti', 24, '📍 Il luogo della settimana: Isla Contoy', 'Lo sapevi? Sull''isola nidificano più di cento specie di uccelli e sulle sue spiagge depongono le uova diverse specie di tartarughe marine.', '/luogo/isla-contoy'),
  ('luogo-holbox', 'luogo', 'tutti', 25, '📍 Il luogo della settimana: Holbox', 'Lo sapevi? Nelle notti senza luna il mare può accendersi di una luce azzurra: sono i microrganismi bioluminescenti del plancton, che brillano quando si muovono.', '/luogo/holbox'),
  ('luogo-squalo-balena', 'luogo', 'tutti', 26, '📍 Il luogo della settimana: Nuotata con lo squalo balena', 'Lo sapevi? Lo squalo balena può superare i 12 metri, ma è innocuo per l''uomo: si nutre filtrando l''acqua e non caccia pesci grandi né persone.', '/luogo/squalo-balena'),
  ('luogo-coco-bongo', 'luogo', 'tutti', 27, '📍 Il luogo della settimana: Coco Bongo', 'Lo sapevi? Il Coco Bongo ha aperto a Cancún nel 1997 ed è considerato un''istituzione della città: da allora ha aperto sedi anche in altre località e all''estero.', '/luogo/coco-bongo'),
  ('luogo-puerto-morelos', 'luogo', 'tutti', 28, '📍 Il luogo della settimana: Puerto Morelos', 'Lo sapevi? Il faro del paese pende da una parte: dopo un uragano si è inclinato e oggi tutti lo chiamano "el faro inclinado".', '/luogo/puerto-morelos'),
  ('luogo-ruta-de-los-cenotes', 'luogo', 'tutti', 29, '📍 Il luogo della settimana: Ruta de los Cenotes (Puerto Morelos)', 'Lo sapevi? Nella zona c''è il Cenote Zapote, noto per le "Hells Bells": formazioni a campana che si trovano in profondità e che di solito vedono solo i sub.', '/luogo/ruta-de-los-cenotes'),
  ('luogo-playa-del-carmen', 'luogo', 'tutti', 30, '📍 Il luogo della settimana: Playa del Carmen e la Quinta Avenida', 'Lo sapevi? Fino agli anni Settanta era un villaggio di poche case: oggi è una delle città del Messico che crescono più in fretta.', '/luogo/playa-del-carmen'),
  ('luogo-cozumel', 'luogo', 'tutti', 31, '📍 Il luogo della settimana: Cozumel', 'Lo sapevi? Cozumel è stata resa celebre dal navigatore Jacques Cousteau, che negli anni Sessanta ne fece conoscere le barriere, Palancar in primis.', '/luogo/cozumel'),
  ('luogo-xcaret', 'luogo', 'tutti', 32, '📍 Il luogo della settimana: Parco Xcaret', 'Lo sapevi? Al posto del parco c''era un''antica località maya chiamata Polé, uno dei porti da cui si partiva per Cozumel: le rovine sono ancora nel parco.', '/luogo/xcaret'),
  ('luogo-xel-ha', 'luogo', 'tutti', 33, '📍 Il luogo della settimana: Xel-Há', 'Lo sapevi? Xel-Há in maya si traduce di solito come "dove nasce l''acqua": è una laguna dove l''acqua dolce dei fiumi sotterranei si mescola con quella del mare.', '/luogo/xel-ha'),
  ('luogo-xplor-xenses-xavage', 'luogo', 'tutti', 34, '📍 Il luogo della settimana: Xplor, Xenses e Xavage', 'Lo sapevi? Xplor ha anche una versione serale, Xplor Fuego, in cui si fa il percorso alla luce di torce e fuochi.', '/luogo/xplor-xenses-xavage'),
  ('luogo-akumal', 'luogo', 'tutti', 35, '📍 Il luogo della settimana: Akumal', 'Lo sapevi? Akumal in maya si traduce di solito come "luogo delle tartarughe": le tartarughe verdi qui vengono a mangiare le praterie di erba marina.', '/luogo/akumal'),
  ('luogo-cenote-dos-ojos', 'luogo', 'tutti', 36, '📍 Il luogo della settimana: Cenote Dos Ojos e Sac Actun', 'Lo sapevi? "Dos Ojos" significa "due occhi": il nome viene dalle due grandi aperture rotonde dei cenote, che da sopra sembrano gli occhi di un viso.', '/luogo/cenote-dos-ojos'),
  ('luogo-tulum-zona-archeologica', 'luogo', 'tutti', 37, '📍 Il luogo della settimana: Zona archeologica di Tulum', 'Lo sapevi? Tulum in lingua maya significa "muro": era una delle poche città maya fortificate, con una cinta di pietra su tre lati e il mare a difenderla sul…', '/luogo/tulum-zona-archeologica'),
  ('luogo-tulum-paese-spiagge', 'luogo', 'tutti', 38, '📍 Il luogo della settimana: Tulum paese e spiagge', 'Lo sapevi? Fino a pochi decenni fa qui c''erano solo qualche capanna e viaggiatori con lo zaino: Tulum è diventata una delle mete più famose dei Caraibi in…', '/luogo/tulum-paese-spiagge'),
  ('luogo-gran-cenote', 'luogo', 'tutti', 39, '📍 Il luogo della settimana: Gran Cenote', 'Lo sapevi? Il Gran Cenote fa parte del grande sistema di grotte sommerse di Sac Actun, tra i più lunghi del mondo, che passa sotto buona parte di questa zona.', '/luogo/gran-cenote'),
  ('luogo-cenote-calavera-car-wash', 'luogo', 'tutti', 40, '📍 Il luogo della settimana: Cenote Calavera e Car Wash (Aktun Ha)', 'Lo sapevi? Calavera significa "teschio": il nome viene dalle tre aperture sul soffitto della grotta, che viste dall''alto sembrano occhi e bocca. Car Wash deve…', '/luogo/cenote-calavera-car-wash'),
  ('luogo-coba', 'luogo', 'tutti', 41, '📍 Il luogo della settimana: Cobá', 'Lo sapevi? Da Cobá partiva una strada bianca di pietra (sacbé) lunga circa cento chilometri fino alla città di Yaxuná: una delle più lunghe del mondo maya.', '/luogo/coba'),
  ('luogo-cenote-di-coba', 'luogo', 'tutti', 42, '📍 Il luogo della settimana: Cenote di Cobá (Choo-Ha, Tamcach-Ha, Multum-Ha)', 'Lo sapevi? Nei tre cenote l''acqua è fresca e trasparente perché filtra attraverso la roccia calcarea dello Yucatán: la penisola non ha quasi fiumi e l''acqua…', '/luogo/cenote-di-coba'),
  ('luogo-sian-kaan-muyil', 'luogo', 'tutti', 43, '📍 Il luogo della settimana: Riserva di Sian Ka''an e Muyil', 'Lo sapevi? Sian Ka''an significa più o meno "dove nasce il cielo" in lingua maya, ed è un''ampia riserva tutelata dall''UNESCO dal 1987.', '/luogo/sian-kaan-muyil'),
  ('luogo-laguna-bacalar', 'luogo', 'tutti', 44, '📍 Il luogo della settimana: Laguna di Bacalar', 'Lo sapevi? Sul fondo della laguna ci sono gli stromatoliti, strutture formate da microrganismi tra le più antiche forme di vita del pianeta: da non toccare…', '/luogo/laguna-bacalar'),
  ('luogo-valladolid', 'luogo', 'tutti', 45, '📍 Il luogo della settimana: Valladolid', 'Lo sapevi? Valladolid è stata fondata dagli spagnoli nel 1543 sopra il centro maya di Zací e ha tuttora il titolo di "Pueblo Mágico", assegnato dal Messico…', '/luogo/valladolid'),
  ('luogo-cenote-zaci', 'luogo', 'tutti', 46, '📍 Il luogo della settimana: Cenote Zací', 'Lo sapevi? Per i primi abitanti maya della zona questo cenote era una fonte d''acqua dolce fondamentale: la città di Valladolid è nata attorno ad esso.', '/luogo/cenote-zaci'),
  ('luogo-cenote-suytun', 'luogo', 'tutti', 47, '📍 Il luogo della settimana: Cenote Suytun', 'Lo sapevi? Il fascio di luce si vede bene solo intorno a mezzogiorno, quando il sole è alto e passa dall''apertura sopra la piattaforma.', '/luogo/cenote-suytun'),
  ('luogo-cenote-oxman', 'luogo', 'tutti', 48, '📍 Il luogo della settimana: Cenote Oxman (Hacienda San Lorenzo)', 'Lo sapevi? Le haciendas dello Yucatán erano grandi aziende agricole: molte, come questa, producevano henequén, una fibra vegetale usata per le corde, ed erano…', '/luogo/cenote-oxman'),
  ('luogo-ek-balam-xcanche', 'luogo', 'tutti', 49, '📍 Il luogo della settimana: Ek Balam e cenote X''Canché', 'Lo sapevi? Ek Balam in maya significa "giaguaro nero": gli stucchi dell''Acropoli sono così ben conservati da sembrare modellati da poco, e sono tra i più belli…', '/luogo/ek-balam-xcanche'),
  ('luogo-chichen-itza', 'luogo', 'tutti', 50, '📍 Il luogo della settimana: Chichén Itzá', 'Lo sapevi? La piramide è un calendario di pietra: quattro scalinate da 91 gradini più la piattaforma in cima fanno 365, i giorni dell''anno.', '/luogo/chichen-itza'),
  ('luogo-chichen-itza-spettacolo', 'luogo', 'tutti', 51, '📍 Il luogo della settimana: Spettacolo serale di luci a Chichén Itzá', 'Lo sapevi? Lo spettacolo ufficiale si chiama "Noches de Kukulcán" e usa la facciata stessa della piramide come schermo: le proiezioni seguono i gradoni e le…', '/luogo/chichen-itza-spettacolo'),
  ('luogo-cenote-ik-kil', 'luogo', 'tutti', 52, '📍 Il luogo della settimana: Cenote Ik Kil', 'Lo sapevi? Ik Kil in maya significa "luogo dei venti": il cenote è profondo e rotondo, con un''apertura nel soffitto, e ha ospitato gare internazionali di tuffi…', '/luogo/cenote-ik-kil'),
  ('luogo-cenote-saamal', 'luogo', 'tutti', 53, '📍 Il luogo della settimana: Cenote Saamal (Hacienda Selva Maya)', 'Lo sapevi? Il nome Saamal viene dalla lingua maya e il cenote è dentro una vecchia hacienda: in passato queste grandi fattorie producevano henequén, la fibra…', '/luogo/cenote-saamal'),
  ('luogo-izamal', 'luogo', 'tutti', 54, '📍 Il luogo della settimana: Izamal', 'Lo sapevi? Papa Giovanni Paolo II visitò Izamal nel 1993: da allora il giallo e il bianco del convento ricordano i colori del Vaticano.', '/luogo/izamal'),
  ('luogo-rio-lagartos', 'luogo', 'tutti', 55, '📍 Il luogo della settimana: Río Lagartos', 'Lo sapevi? Il nome significa "fiume delle lucertole": gli spagnoli chiamavano "lagartos" i coccodrilli, che ancora oggi vivono nella laguna.', '/luogo/rio-lagartos'),
  ('luogo-las-coloradas', 'luogo', 'tutti', 56, '📍 Il luogo della settimana: Las Coloradas', 'Lo sapevi? Il colore rosa viene da microscopiche alghe e da piccoli crostacei che vivono nell''acqua molto salata e producono pigmenti.', '/luogo/las-coloradas'),
  ('luogo-el-cuyo', 'luogo', 'tutti', 57, '📍 Il luogo della settimana: El Cuyo', 'Lo sapevi? El Cuyo è noto tra gli appassionati di kitesurf per il vento regolare e l''acqua bassa del Golfo.', '/luogo/el-cuyo'),
  ('luogo-merida', 'luogo', 'tutti', 58, '📍 Il luogo della settimana: Mérida', 'Lo sapevi? Mérida fu fondata nel 1542 dagli spagnoli sopra la città maya di T''Ho, usando le pietre dei suoi templi per costruire la cattedrale e le case.', '/luogo/merida'),
  ('luogo-cenote-homun', 'luogo', 'tutti', 59, '📍 Il luogo della settimana: Cenote di Homún', 'Lo sapevi? I cenote di Homún si trovano lungo un arco legato al cratere di Chicxulub, quello dell''asteroide che, 66 milioni di anni fa, cambiò la vita sulla…', '/luogo/cenote-homun'),
  ('luogo-uxmal-ruta-puuc', 'luogo', 'tutti', 60, '📍 Il luogo della settimana: Uxmal e la Ruta Puuc', 'Lo sapevi? Secondo la leggenda la Piramide dell''Indovino fu costruita in una sola notte da un nano nato da un uovo: in realtà fu ampliata in più fasi.', '/luogo/uxmal-ruta-puuc'),
  ('luogo-celestun', 'luogo', 'tutti', 61, '📍 Il luogo della settimana: Celestún', 'Lo sapevi? I fenicotteri sono rosa grazie al cibo: mangiano crostacei piccolissimi ricchi di carotenoidi, gli stessi pigmenti delle carote.', '/luogo/celestun'),
  ('luogo-campeche', 'luogo', 'tutti', 62, '📍 Il luogo della settimana: Campeche', 'Lo sapevi? Le mura furono costruite nel Seicento per difendere la città dai pirati, che la saccheggiavano spesso.', '/luogo/campeche'),
  ('luogo-temazcal', 'luogo', 'tutti', 63, '📍 Il luogo della settimana: Temazcal', 'Lo sapevi? La parola "temazcal" viene dal nahuatl, la lingua degli Aztechi, e significa all''incirca "casa del vapore"; bagni rituali simili si facevano però in…', '/luogo/temazcal'),
  ('luogo-cucina-yucateca', 'luogo', 'tutti', 64, '📍 Il luogo della settimana: Lezione di cucina yucateca', 'Lo sapevi? La cucina yucateca usa il "recado rojo", una pasta di achiote, spezie e agrumi: è il segreto del colore e del profumo di molti piatti, dalla…', '/luogo/cucina-yucateca'),
  ('luogo-catamarano-isla-mujeres', 'luogo', 'tutti', 65, '📍 Il luogo della settimana: Catamarano Cancún – Isla Mujeres', 'Lo sapevi? L''isola prende il nome dalle statuette femminili in terracotta che i primi conquistatori spagnoli trovarono in un santuario maya dedicato alla dea…', '/luogo/catamarano-isla-mujeres'),
  ('luogo-quad-giungla', 'luogo', 'tutti', 66, '📍 Il luogo della settimana: Tour in quad nella giungla con cenote', 'Lo sapevi? Molti tour passano su piste che in origine servivano per il chicle, la gomma naturale estratta dal sapodilla e usata per il chewing gum: la Riviera…', '/luogo/quad-giungla'),
  ('luogo-immersioni-sub', 'luogo', 'tutti', 67, '📍 Il luogo della settimana: Immersioni nei cenote o a Cozumel', 'Lo sapevi? In alcuni cenote si incontra l''aloclino, lo strato in cui l''acqua dolce si mescola a quella salata: la vista si offusca come se si nuotasse dentro…', '/luogo/immersioni-sub'),
  ('luogo-tequila-mezcal', 'luogo', 'tutti', 68, '📍 Il luogo della settimana: Degustazione di tequila e mezcal', 'Lo sapevi? Il tequila si produce solo con l''agave azul in zone dichiarate a denominazione di origine (soprattutto nello stato di Jalisco), mentre il mezcal si…', '/luogo/tequila-mezcal'),
  ('luogo-tartarughe-uova', 'luogo', 'tutti', 69, '📍 Il luogo della settimana: Tartarughe che depongono le uova', 'Lo sapevi? La temperatura della sabbia decide il sesso dei piccoli: più è calda, più nascono femmine. Da ogni nido, dopo circa 50–60 giorni, escono decine di…', '/luogo/tartarughe-uova');
-- dati:fine

create or replace function public._vuole(p_partecipante uuid, p_tipo text)
returns boolean language sql stable security definer set search_path = public, extensions
as $$
  select coalesce((p.preferenze ->> (case p_tipo when 'parola' then 'parole' when 'promemoria' then 'promemoria'
    when 'voto' then 'promemoria' when 'consiglio' then 'consigli' else 'notifiche' end))::boolean, true)
  from public.participants p where p.id = p_partecipante
$$;

create or replace function public._ha_votato_tutto(p_partecipante uuid)
returns boolean language sql stable security definer set search_path = public, extensions
as $$
  select not exists (select 1 from public.places pl where pl.attivo
    and not exists (select 1 from public.votes v where v.participant_id = p_partecipante and v.slug = pl.slug))
$$;

/** Accoda il prossimo consiglio di quella persona (a turno film, musica, luogo; se un genere è finito, il successivo). */
create or replace function public._manda_consiglio(p_partecipante uuid, p_quando timestamptz, p_chiave text, p_primo boolean)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare
  generi text[] := array['film', 'musica', 'luogo'];
  n int; k int; g text; c public.consigli%rowtype; ragazzi boolean;
begin
  if exists (select 1 from public.push_queue where chiave = p_chiave) then return; end if;
  select count(*) into n from public.push_queue where partecipante = p_partecipante and tipo = 'consiglio' and url <> '/';
  select nome = 'Aurora' into ragazzi from public.participants where id = p_partecipante;
  for k in 0..2 loop
    g := generi[1 + (case when p_primo then 0 else n end + k) % 3];
    select x.* into c from public.consigli x
    left join (select v.slug, sum(v.valore) as punti from public.votes v group by v.slug) v on x.id = 'luogo-' || v.slug
    left join public.places pl on x.id = 'luogo-' || pl.slug
    where x.genere = g
      and x.pubblico in ('tutti', case when ragazzi then 'ragazzi' else 'adulti' end)
      and (x.genere <> 'luogo' or coalesce(pl.attivo, false))
      and not exists (select 1 from public.push_queue q where q.partecipante = p_partecipante and q.tipo = 'consiglio' and q.url = x.url)
    order by coalesce(v.punti, 0) desc, x.ordine
    limit 1;
    if found then
      perform public._accoda(p_partecipante, 'consiglio',
        case when p_primo then '🎉 Hai votato tutto! Ecco il tuo primo consiglio' else c.titolo end, c.testo, c.url, p_quando, p_chiave);
      return;
    end if;
  end loop;
end
$$;

/** Appena una persona ha votato tutti i luoghi: il primo consiglio, subito. */
create or replace function public._consiglio_dopo_voto()
returns trigger language plpgsql volatile security definer set search_path = public, extensions
as $$
begin
  if public._ha_votato_tutto(new.participant_id) then
    perform public._manda_consiglio(new.participant_id, now(), 'cons-primo-' || new.participant_id, true);
  end if;
  return null;
end
$$;
create trigger consiglio_dopo_voto after insert on public.votes for each row execute function public._consiglio_dopo_voto();

/** Da chiamare ogni ora: il venerdì (data italiana) prepara i consigli delle 18. Rilanciarla non crea doppioni. */
create or replace function public.prepara_consigli(p_oggi date)
returns void language plpgsql volatile security definer set search_path = public, extensions
as $$
declare partenza date; p record; ore timestamptz := (p_oggi + time '18:00') at time zone 'Europe/Rome';
begin
  if extract(dow from p_oggi) <> 5 then return; end if;
  select data_inizio into partenza from public.itinerary_settings where id = 1;
  if partenza is null or p_oggi >= partenza then return; end if;
  for p in select id from public.participants loop
    if p_oggi > partenza - 7 then
      perform public._accoda(p.id, 'consiglio', '✈️ Si parte!',
        'Mancano pochi giorni: valigie pronte? Nell''app trovate itinerario, prenotazioni e audioguide.', '/', ore, 'cons-' || p_oggi || '-' || p.id);
    elsif public._ha_votato_tutto(p.id) then
      perform public._manda_consiglio(p.id, ore, 'cons-' || p_oggi || '-' || p.id, false);
    end if;
  end loop;
end
$$;

/** Il mio ultimo consiglio arrivato (per il riquadro nella Home). */
create or replace function public.mio_consiglio()
returns text language sql stable security definer set search_path = public, extensions
as $$
  select q.url from public.push_queue q
  where q.partecipante = public._partecipante() and q.tipo = 'consiglio' and q.url <> '/' and q.quando <= now()
  order by q.quando desc, q.id desc limit 1
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public._vuole(uuid, text)', 'public._ha_votato_tutto(uuid)', 'public._manda_consiglio(uuid, timestamptz, text, boolean)',
    'public._consiglio_dopo_voto()', 'public.prepara_consigli(date)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  revoke execute on function public.mio_consiglio() from public, anon;
  grant execute on function public.mio_consiglio() to authenticated;
end
$$;

-- Sveglia: ogni ora (al minuto 7) per la data italiana. Solo dove c'è pg_cron (online sì, nei test no).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('consigli-venerdi', '7 * * * *', $c$select public.prepara_consigli((now() at time zone 'Europe/Rome')::date)$c$);
  end if;
end
$$;

-- Chi ha già finito di votare riceve subito il primo consiglio.
do $$
declare p record;
begin
  for p in select id from public.participants loop
    if public._ha_votato_tutto(p.id) then
      perform public._manda_consiglio(p.id, now(), 'cons-primo-' || p.id, true);
    end if;
  end loop;
end
$$;

commit;
