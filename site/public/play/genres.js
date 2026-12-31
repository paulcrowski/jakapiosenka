// Category cards contain only song-identification metadata. No media URLs or audio.
import { songs, top250 } from './songs.js';
import { polishHits } from './polish.js';

export const genreKeys = ['disco-polo', 'rock', 'latino', 'french'];
export const genreLabels = {'disco-polo':'Disco polo', rock:'Rock', latino:'Latino', french:'French'};
const normalized = s => String(s).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim();
const trackKey = (title, artist) => normalized(artist)+' / '+normalized(title);
const card = (title, artist, year = null) => ['meta:'+trackKey(title,artist),title,artist,year||null,0];
const metadata = rows => [...new Map(rows.map(([title,artist,year])=>[trackKey(title,artist),card(title,artist,year)] )).values()];
const catalog = [...songs,...polishHits,...top250];
const fromArtists = names => {
  const allowed = new Set(names.split('|').map(normalized));
  return catalog.filter(row=>allowed.has(normalized(row[2]))).map(row=>[row[1],row[2],row[3]]);
};
const rock = fromArtists("AC/DC|Aerosmith|Alanis Morissette|Audioslave|Avril Lavigne|Bajm|Beck|Billy Idol|Blondie|Bon Jovi|Boston|Bruce Springsteen|Budka Suflera|Cinderella|Coldplay|Crosby, Stills & Nash|Czerwone Gitary|David Bowie|Deep Purple|Dire Straits|Dżem|Electric Light Orchestra|Elektryczne Gitary|Eric Clapton|Evanescence|Extreme|Foo Fighters|Gary Moore|Genesis|Goo Goo Dolls|Green Day|Guns N' Roses|Heart|Hey|Hoobastank|Imagine Dragons|Joan Jett & the Blackhearts|Journey|KISS|Kansas|Kings of Leon|Korn|Kult|Lady Pank|Linkin Park|Maanam|Marilyn Manson|Metallica|Midnight Oil|Myslovitz|Nickelback|Nirvana|No Doubt|Oasis|Paramore|Perfect|Pink Floyd|Queen|R.E.M.|Radiohead|Rage Against the Machine|Ram Jam|Rammstein|Ramones|Red Hot Chili Peppers|Republika|Roxette|Sabaton|Skillet|Slipknot|Smash Mouth|Smokie|Soundgarden|Starship|Survivor|System of a Down|T. Rex|Toto|The Band|The Calling|The Cars|The Clash|The Cranberries|The Doors|The Hollies|The Killers|The Kinks|The Police|The Rolling Stones|The Smashing Pumpkins|The Smiths|The Verve|The White Stripes|Twenty One Pilots|U2|Van Halen|Wilki|ZZ Top");
const latino = fromArtists("A.B. Quintanilla III Y Los Kumbia Kings|Alejandro Sanz|Anuel AA|Aventura|Bad Bunny|Becky G|Bizarrap|Bobby Pulido|Boza|Cardenales De Nuevo León|Carín León|Chino & Nacho|Cris MJ|Danny Ocean|Don Omar|Duelo|El Bogueto|El Poder Del Norte|Enrique Iglesias|FloyyMenor & Cris MJ|Fuerza Regida|Gente de Zona|Grupo Frontera|Guaynaa|Ingratax|J Balvin|J Balvin & Maria Becerra|J Balvin & Willy William|Jarabe de Palo|Jay Wheeler|Jennifer Lopez|Jhayco|José José|Juan Gabriel|Junior H|Karol G|Karol G, Anuel AA & J Balvin|KEVIN ROLDAN|LATIN MAFIA|La Sonora Dinamita|Lenier|Liberación|Los Acosta|Los Rieleros Del Norte|Luis Fonsi|Luis Fonsi feat. Daddy Yankee|Maluma|Manuel Turizo|Maná|Marco Antonio Solís|Mariah Angeliq|Michel Teló|Natti Natasha|Neton Vega|Nicky Jam|O Rappa|Omar Courtz|Ozuna|Peso Pluma|Pimpinela|Piso 21|Pitbull|Quevedo|Rauw Alejandro|Ricky Martin|Romeo Santos|Rosalía|Santana|Sech|Selena|Shakira|Shakira & Rauw Alejandro|Shakira feat. Freshlyground|Tainy|Yailin La Más Viral|Young Miko");
const french = fromArtists("Alain Souchon|Aya Nakamura|Christophe|Début de Soirée|Francis Cabrel|Joe Dassin|Michel Polnareff|Michel Sardou|Moha K|Naps|Serge Lama|Soolking|Soso Maness feat. PLK|Tayc|Téléphone|Mauvais djo");
french.push(['Pour que tu m’aimes encore','Céline Dion',1995],
  ['La Vie en rose','Édith Piaf',1947], ['Non, je ne regrette rien','Édith Piaf',1960], ['Padam Padam','Édith Piaf',1951],
  ['La Bohème','Charles Aznavour',1965], ['Emmenez-moi','Charles Aznavour',1967], ['Les Champs-Élysées','Joe Dassin',1969],
  ['L’été indien','Joe Dassin',1975], ['Santiano','Hugues Aufray',1961], ['Poupée de cire, poupée de son','France Gall',1965],
  ['Ella, elle l’a','France Gall',1987], ['Résiste','France Gall',1981], ['L’Aventurier','Indochine',1982],
  ['J’ai demandé à la lune','Indochine',2002], ['Alors on danse','Stromae',2009], ['Papaoutai','Stromae',2013],
  ['Formidable','Stromae',2013], ['Dernière danse','Indila',2013], ['Tourner dans le vide','Indila',2014],
  ['Je veux','Zaz',2010], ['On ira','Zaz',2013], ['Moi… Lolita','Alizée',2000], ['Djadja','Aya Nakamura',2018],
  ['Les Démons de minuit','Images',1986], ['Voyage, voyage','Desireless',1986], ['Joe le taxi','Vanessa Paradis',1987],
  ['Mistral gagnant','Renaud',1985], ['Belle','Garou, Daniel Lavoie & Patrick Fiori',1998], ['Je te donne','Jean-Jacques Goldman & Michael Jones',1985]);
const disco = [
  ['Przez twe oczy zielone','Akcent',2014], ['Przekorny los','Akcent'], ['Życie to są chwile','Akcent'], ['Kochana wierzę w miłość','Akcent'], ['Królowa nocy','Akcent'],
  ['Jesteś szalona','Boys',1997], ['Wolność','Boys'], ['Chłop z Mazur','Boys'], ['Ostatni dzień, ostatnia noc','Boys'],
  ['Ona tańczy dla mnie','Weekend',2012], ['Za każdą chwilę z tobą','Weekend'], ['Ruda tańczy jak szalona','Czadoman',2014],
  ['Kocham cię tak','Milano'], ['Bara bara','Milano'], ['Jasnowłosa','Milano'], ['Żono moja','Masters'],
  ['Nikt na świecie nie wie','Masters'], ['Miód malina','Piękni i Młodzi'], ['Niewiara','Piękni i Młodzi'],
  ['Tak już bez ciebie','Piękni i Młodzi'], ['Będę na zawsze','Top Girls'], ['Mleczko','Top Girls'], ['Tylko ona jedyna','After Party'],
  ['Nie daj życiu się','After Party'], ['Ona czuje we mnie piniądz','Łobuzy'],
  ['Wymarzona','Mig'], ['Co ty mi dasz','Mig'], ['Hej czy ty wiesz','Classic'],
  ['Jolka','Classic'], ['W siną dal','Skaner'], ['Lato w Kołobrzegu','Skaner'], ['Biały miś','Top One'], ['Ciao Italia','Top One'],
  ['Bierz co chcesz','Shazza'], ['Egipskie noce','Shazza'], ['Tańczę z nim do rana','Mejk'], ['Tańcz, tańcz, tańcz','Mejk']
];
export const genrePools = new Map([
  ['disco-polo',metadata(disco)], ['rock',metadata(rock)], ['latino',metadata(latino)], ['french',metadata(french)]
]);
export const genreMetadataOnly = track => typeof track?.[0]==='string' && track[0].startsWith('meta:');
