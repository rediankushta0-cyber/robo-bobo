# ROBO & BOBO Studio

Skenë vertikale dhe panel për të simuluar ndërveprimin me publikun. Kërkon Node.js 20 ose më të ri dhe funksionon pa paketa shtesë.

1. Ekzekuto `npm start` nga ky direktor.
2. Hap `http://localhost:3000`.
3. Shtyp `!robo` ose `!bobo`, ose shkruaj një koment në panel.
4. Për OBS, kopjo lidhjen e skenës nga paneli dhe shtoje si **Browser Source** me përmasa **1080 × 1920**. Përdor adresën lokale kur OBS dhe serveri punojnë në të njëjtin kompjuter.

Paneli dhe burimi OBS përdorin të njëjtën dhomë. Ruaje lidhjen e dhomës për vete. Numëruesit dhe 20 komentet e fundit ruhen në memorie dhe fshihen kur serveri riniset. Në prototip, komentet vijnë nga paneli i simulimit. Lidhja me komentet reale të TikTok LIVE kërkon një integrim të veçantë.

## Zëri

Shtyp **Aktivizo zërin** një herë në pamjen ku dëshiron ta dëgjosh. Shfletuesit kërkojnë një klikim për të lejuar audion. Për OBS, hap **Interact** te Browser Source, aktivizo zërin në skenë dhe kontrollo nivelin te **Audio Mixer**. Mbaje audion të fikur në panel kur OBS merr zërin nga skena. Pas rifreskimit të skenës, aktivizoje përsëri.

## Dialogët komikë

Shkruaj një koment të zakonshëm për të luajtur katër replika me titra. Versioni demo zgjedh dialogë të regjistruar sipas fjalëve kyçe për punën, ushqimin, paratë ose gjumin. Për tema të tjera përdor një dialog të përgjithshëm. Komandat `!robo` dhe `!bobo` luajnë reagimet e shkurtra.
