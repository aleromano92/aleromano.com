import type { SupportedLanguage } from '../../types/i18n';

export type BiographyImage =
  | 'rpg'
  | 'pentium'
  | 'logo'
  | 'pokemon'
  | 'onePiece'
  | 'finalFantasy'
  | 'running'
  | 'blackHole'
  | 'tennis'
  | 'speaking'
  | 'family'
  | 'portrait';

export interface BiographyPhoto {
  image: BiographyImage;
  alt: string;
  caption: string;
}

export interface BiographyChapter {
  paragraphs: string[];
  photos: BiographyPhoto[];
}

const chapters: Record<SupportedLanguage, BiographyChapter[]> = {
  en: [
    {
      paragraphs: [
        'The first sign that I was very curious comes from the fact that at 5 years old I had learned to read simply because I pestered my parents asking them to read me cartoon titles or the words written on cookie boxes.',
        'I believe I started reading very early precisely to satisfy this <strong>curiosity</strong> of mine as soon as possible without having to always depend on someone else.',
        "As the son of a metalworker and a housewife (following good southern Italian tradition), I didn't receive much encouragement towards technology from my parents, even though technology found me early anyway. After constantly asking for a computer, a friend of my sister managed to assemble an old Pentium II with 128 MB of RAM and Windows 98 for me. I had no idea what an operating system was, but I still remember the excitement of turning it on for the first time. From that moment on, I spent hours and hours tinkering with that computer, learning everything I could as a self-taught enthusiast and getting help from my cousin who was 4 years older from time to time. It was he who introduced me to <strong>RPG Maker 2000</strong>, a software that allowed me to create my first pixel art video games. I spent entire days importing sprites, creating maps with events, and writing complex stories. Even though it was just a game, I was taking my first steps in software engineering.",
        'When in middle school I had my first encounter with LOGO, an educational programming language based on text commands to move a virtual turtle on the screen, I understood that maybe I could make a career in this field and be paid for my passion.',
      ],
      photos: [
        { image: 'rpg', alt: 'RPG Maker 2000, my first programming tool', caption: 'RPG Maker 2000' },
        { image: 'pentium', alt: 'A Pentium II computer like my first one', caption: 'My first computer' },
        { image: 'logo', alt: 'The LOGO programming language and its turtle', caption: 'LOGO and its turtle' },
      ],
    },
    {
      paragraphs: [
        'Obviously, besides building video games, I also loved playing them: when I was in elementary school, Pokémon was at the height of its success and I too got my Game Boy Color; but the Italian copies of Pokémon Yellow were sold out, so at 8 years old I found myself with the English version of Pokémon Yellow in my hands. Despite not knowing English (and neither did my parents), by comparing notes with school friends and always having a small dictionary with me, I managed to complete the game in a few months. Years later came the PlayStation and Final Fantasy 7 (never released in Italian): they were my first <strong>English teachers</strong>.',
        'In those years I also started watching <strong>One Piece</strong>, an incredible story full of ambition, mystery, and freedom that fascinated me a lot and that I still follow today, more than 20 years later. Even though it was born as a <i>Shōnen Manga</i>, therefore for a very young audience, it deals with very deep themes such as friendship (the family you choose), sacrifice, and determination that helped me grow as a person.',
      ],
      photos: [
        { image: 'pokemon', alt: 'Pokémon Yellow, which taught me English', caption: 'Pokémon Yellow, in English' },
        { image: 'onePiece', alt: 'One Piece, a story about curiosity and adventure', caption: 'One Piece' },
        { image: 'finalFantasy', alt: 'A collection of Final Fantasy games', caption: 'Final Fantasy' },
      ],
    },
    {
      paragraphs: [
        'Even though I was always considered a bit "nerdy" by my peers, I never neglected <strong>sports</strong> and being together: I played soccer first and then tennis for many years. Now I limit myself to running and doing some weights at home because life as a father requires spending my time very wisely. Sports helped me always keep my feet on the ground because I admit I fall into <strong>perfectionism</strong> too often: sometimes I have to force myself to complete something and consider it finished even if it\'s not perfect. This website is a perfect example: I postponed and delayed a lot in creating it because I kept studying how to do it perfectly, but always remained unsatisfied with the result.',
        "Curiosity has also pushed me multiple times towards physics, particularly <strong>astrophysics and quantum physics</strong>. Even though my academic path exposed me limitedly to these subjects, I'm a voracious reader of everything that is popular science, like Brian Greene's books: why does time flow in this direction? What is matter really made of? How did the Universe originate? Even if the answers aren't always definitive, I love getting lost in these questions!",
      ],
      photos: [
        { image: 'running', alt: 'Me running a race', caption: 'Running' },
        { image: 'blackHole', alt: 'A black hole, one of the things astrophysics studies', caption: 'Astrophysics' },
        { image: 'tennis', alt: 'Roger Federer playing tennis', caption: 'Tennis' },
      ],
    },
    {
      paragraphs: [
        "Now that I'm happily married and father of 2 wonderful children, I'm noticing that my curiosity also helps me in creating empathy with them and understanding their needs, even though they are still very young.",
        'It may sound a bit strange, but many of the things I do like actively listening and putting myself in their shoes, are skills I learned in my work role as an <strong>Engineering Manager</strong>. Of course the relationship is totally different, but I believe that being kind and listening can take you far in any role in your life.',
        "Finally, the thing that makes me most proud is having managed to build my path while always keeping my <strong>word</strong>. If I promise something to someone, I don't accept not keeping it, even if this has sometimes led me to having to manage anxiety and pressure beyond the limit.",
        "I remain <strong>optimistic</strong> about the future because I believe it's the most pragmatic thing to do: what sense would there be in moving forward if I didn't believe things could get better?",
      ],
      photos: [
        { image: 'speaking', alt: 'Me speaking on stage at an event', caption: 'On stage' },
        { image: 'family', alt: 'My family', caption: 'Family' },
        { image: 'portrait', alt: 'Alessandro Romano today', caption: 'Me, today' },
      ],
    },
  ],
  it: [
    {
      paragraphs: [
        'Il primo segno che io fossi molto curioso viene dal fatto che a 5 anni avevo imparato a leggere semplicemente perché tartassavo i miei genitori chiedendo loro di leggermi i titoli dei cartoni animati o le cose scritte sulle scatole dei biscotti.',
        'Credo di aver iniziato a leggere molto presto proprio per saziare questa mia <strong>curiosità</strong> quanto prima senza dover dipendere sempre da qualcun altro.',
        "Come figlio di un operaio metalmeccanico e di una casalinga (da buona tradizione del sud Italia) non ho ricevuto molti stimoli nei confronti della tecnologia da parte dei miei genitori, anche se la tecnologia ha comunque trovato presto me. A furia di chiedere un computer, un amico di mia sorella riuscì ad assemblarmi un vecchio Pentium II con 128 MB di RAM e Windows 98. Non avevo la minima idea di cosa fosse un sistema operativo, ma ricordo ancora l'emozione di accenderlo per la prima volta. Da quel momento in poi, passai ore e ore a smanettare con quel computer, imparando da autodidatta tutto quello che potevo e facendomi aiutare da mio cugino 4 anni più grande di tanto in tanto. Fu lui ad introdurmi a <strong>RPG Maker 2000</strong>, un software che mi permise di creare i miei primi videogiochi in pixel art. Passavo intere giornate a importare sprite, creare mappe con eventi e scrivere storie complesse. Anche se era solo un gioco stavo muovendo i miei primi passi nell'ingegneria del software.",
        'Quando alle scuole medie ebbi il mio primo incontro con LOGO, un linguaggio di programmazione didattico basato su comandi testuali per muovere una tartaruga virtuale sullo schermo, capii che forse avrei potuto farmi una carriera in questo campo ed essere pagato per la mia passione.',
      ],
      photos: [
        { image: 'rpg', alt: 'RPG Maker 2000, il mio primo strumento di programmazione', caption: 'RPG Maker 2000' },
        { image: 'pentium', alt: 'Un computer Pentium II come il mio primo', caption: 'Il mio primo computer' },
        {
          image: 'logo',
          alt: 'Il linguaggio di programmazione LOGO e la sua tartaruga',
          caption: 'LOGO e la sua tartaruga',
        },
      ],
    },
    {
      paragraphs: [
        "Ovviamente oltre a costruire videogiochi, mi piaceva molto anche giocarci: quando ero alle elementari, Pokèmon era all'apice del successo e anche io ottenni il mio Gameboy Color; però le copie italiane di Pokèmon Giallo erano finite, così a 8 anni mi trovai con in mano la versione inglese di Pokèmon Yellow. Nonostante non conoscessi l'inglese (e nemmeno i miei genitori) confrontandomi con i compagni di scuola e avendo sempre appresso un dizionarietto, riuscii a completare il gioco in qualche mese. Anni dopo arrivò anche la PlayStation e Final Fantasy 7 (mai uscito in lingua italiana): sono stati loro i miei primi <strong>maestri d'inglese</strong>.",
        "In quegli anni iniziai a guardare anche <strong>One Piece</strong>, una storia incredibile fatta di ambizione, mistero e libertà che mi appassionò moltissimo e che seguo ancora oggi, a distanza di più di 20 anni. Anche se nasce come <i>Shōnen Manga</i>, quindi per un pubblico giovanissimo, tratta temi molto profondi come l'amicizia (la famiglia che ti scegli), il sacrificio e la determinazione che mi hanno aiutato a crescere come persona.",
      ],
      photos: [
        {
          image: 'pokemon',
          alt: "Pokémon Giallo, che mi ha insegnato l'inglese",
          caption: 'Pokémon Giallo, in inglese',
        },
        { image: 'onePiece', alt: 'One Piece, una storia di curiosità e avventura', caption: 'One Piece' },
        { image: 'finalFantasy', alt: 'Una collezione di giochi Final Fantasy', caption: 'Final Fantasy' },
      ],
    },
    {
      paragraphs: [
        'Anche se sono stato sempre ritenuto un po\' "nerd" dai miei coetanei, non ho mai trascurato lo <strong>sport</strong> e lo stare insieme: ho giocato prima a calcio e poi a tennis per tanti anni. Ora mi limito ad andare a correre e fare qualche peso a casa perché la vita da padre richiede di spendere molto oculatamente il mio tempo. Lo sport mi ha aiutato a rimanere sempre con i piedi per terra perché ammetto di cadere troppo spesso nel <strong>perfezionismo</strong>: a volte mi devo snaturare per completare qualcosa e considerarlo finito anche se non è perfetto. Questo sito ne è un perfetto esempio: ho rimandato e ritardato moltissimo nel realizzarlo perché continuavo a studiare come farlo perfettamente, rimanendo però sempre insoddisfatto del risultato.',
        "La curiosità mi ha spinto più volte anche verso la fisica, in particolare <strong>l'astrofisica e quella quantistica</strong>. Anche se il mio percorso di studi mi ha esposto limitatamente a queste materie, sono un vorace lettore di tutto ciò che è divulgazione, come i libri di Brian Greene: perché il tempo scorre in questa direzione? Di cosa è fatta davvero la materia? Come si è originato l'Universo? Anche se le risposte non sono sempre definitive, mi piace perdermi in queste domande!",
      ],
      photos: [
        { image: 'running', alt: 'Io durante una gara di corsa', caption: 'La corsa' },
        {
          image: 'blackHole',
          alt: "Un buco nero, uno degli oggetti di studio dell'astrofisica",
          caption: 'Astrofisica',
        },
        { image: 'tennis', alt: 'Roger Federer che gioca a tennis', caption: 'Tennis' },
      ],
    },
    {
      paragraphs: [
        'Ora che sono felicemente sposato e papà di 2 splendidi bambini, sto notando che la mia curiosità mi aiuta anche nel creare empatia con loro e nel capire i loro bisogni, anche se sono ancora molto piccoli.',
        "Suonerà un po' strano, ma molte delle cose che faccio come ascoltare attivamente e mettermi nei loro panni, sono abilità che ho appreso nel mio ruolo lavorativo come <strong>Engineering Manager</strong>. Chiaro che il rapporto è totalmente diverso, ma ritengo che essere gentili ed ascoltare pssano portarti lontano in qualsiasi ruolo della tua vita.",
        "In ultimo, la cosa che mi rende più orgoglioso è l'essere riusciuto a costruirmi il mio percorso mantenendo sempre la mia <strong>parola</strong>. Se prometto qualcosa a qualcuno, non accetto di non mantenerla, anche se questo a volte mi ha portato a dover gestire ansia e pressione oltre il limite.",
        'Resto <strong>ottimista</strong> sul futuro perché credo sia la cosa più pragmatica da fare: che senso avrebbe andare avanti se non credessi che le cose possano migliorare?',
      ],
      photos: [
        { image: 'speaking', alt: 'Io sul palco durante un evento', caption: 'Sul palco' },
        { image: 'family', alt: 'La mia famiglia', caption: 'La famiglia' },
        { image: 'portrait', alt: 'Alessandro Romano oggi', caption: 'Io, oggi' },
      ],
    },
  ],
};

export function biographyChapters(language: SupportedLanguage): BiographyChapter[] {
  return chapters[language];
}
