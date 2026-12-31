# Tilanne

Päivitetty 31.12.2026.

## Seuraava tehtävä: asetusvalikko ja manuaalinen päivitys

Malli: `Viggum/cookbook`, `src/pwa/update.ts` (Asetukset → Tarkista päivitys).

- [ ] Asetukset hammasrattaan takana. Sijainti ei saa peittää linssinappeja, vihjettä eikä Palauta kohdalleen -painiketta.
- [ ] Käytössä oleva versionumero näkyy. Versio on yhdessä paikassa, ja päivityksen tarkistus lukee sen samasta paikasta.
- [ ] **Tarkista päivitys:** vertaa julkaistuun versioon välimuistin ohi (`cache: 'no-store'`) ja kertoo tuloksen, myös kun verkkoa ei ole.
- [ ] **Asenna uusin versio uudelleen:** tarkistaa ensin verkon, poistaa vain `camera-overlay-`-välimuistit ja oman service workerin ja lataa sivun. Vanha kuva ja asetukset säilyvät.
- [ ] Selaimen HTTP-välimuisti ei saa palauttaa vanhoja tiedostoja päivityksen jälkeen (GitHub Pages antaa tiedostoille säilytysajan).
- [ ] Kamera sammuu, kun asetukset avataan, ja käynnistyy, kun ne suljetaan.

## Testattu iPhonella (käyttäjä 30.12.2026, ensimmäinen versio)

- [x] Kuvan koko 3024 × 4032 (linssi Back Triple Camera)
- [x] Tallennus Kuvat-sovellukseen

## Toteutettu ja testattu tietokoneella, iPhonella testaamatta

- [ ] Linssinapit 0,5×, 1×, Tele ja Etu sekä linssin muistaminen; kuvan koko 1×- ja Tele-linssillä
- [ ] Kamera sulkeutuu, kun sovellus suljetaan kesken kameran käynnistyksen

## Avoimet havainnot

- iPhonen vihreä kameramerkki syttyi toistuvasti sovelluksen sulkemisen jälkeen (ensimmäinen versio), kunnes puhelin käynnistettiin uudelleen. Syytä ei ole varmistettu: se voi olla sovelluksessa tai iOS:ssä. Jos merkki palaa, Ohjauskeskus näyttää, mikä appi käyttää kameraa.

## Ideoita

- Linssin ja zoomin ehdotus vanhan kuvan EXIF-polttovälin perusteella, jos tieto on tallella.
