# Tilanne

Päivitetty 31.12.2026.

## Seuraava tehtävä: version 1.1.0 julkaisu ja testaus iPhonella

- [ ] Julkaise `main`-haaraan (käyttäjän luvalla). Versiossa 1.0 ei ole asetusvalikkoa, joten ensimmäinen päivitys tulee vielä itsestään: sulje sovellus ja avaa se uudelleen, tarvittaessa noin 10 minuutin kuluttua.
- [ ] Käy iPhonella läpi alla olevan listan testaamattomat kohdat.

## Testattu iPhonella (käyttäjä 30.12.2026, ensimmäinen versio)

- [x] Kuvan koko 3024 × 4032 (linssi Back Triple Camera)
- [x] Tallennus Kuvat-sovellukseen

## Toteutettu ja testattu tietokoneella, iPhonella testaamatta

- [ ] Asetukset hammasrattaan takana (aloitus- ja kameranäkymän vasen yläkulma); hammasratas ei peitä linssinappeja, vihjettä eikä Palauta kohdalleen -painiketta
- [ ] Tarkista päivitys: uusin versio käytössä, uusi versio saatavilla, ei verkkoa
- [ ] Asenna uusin versio uudelleen: uusi versio tulee käyttöön, vanha kuva ja asetukset säilyvät, muiden sovellusten välimuistit ja service workerit säilyvät, ilman verkkoa mitään ei poisteta
- [ ] Selaimen HTTP-välimuisti ei palauta vanhoja tiedostoja (testattu palvelimella, joka antaa 10 minuutin säilytysajan)
- [ ] Kamera sammuu asetusten ajaksi, myös kesken käynnistyksen, ja käynnistyy, kun asetukset suljetaan
- [ ] Linssinapit 0,5×, 1×, Tele ja Etu sekä linssin muistaminen; kuvan koko 1×- ja Tele-linssillä
- [ ] Kamera sulkeutuu, kun sovellus suljetaan kesken kameran käynnistyksen

## Avoimet havainnot

- iPhonen vihreä kameramerkki syttyi toistuvasti sovelluksen sulkemisen jälkeen (ensimmäinen versio), kunnes puhelin käynnistettiin uudelleen. Syytä ei ole varmistettu: se voi olla sovelluksessa tai iOS:ssä. Jos merkki palaa, Ohjauskeskus näyttää, mikä appi käyttää kameraa.

## Ideoita

- Linssin ja zoomin ehdotus vanhan kuvan EXIF-polttovälin perusteella, jos tieto on tallella.
