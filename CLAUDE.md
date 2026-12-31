# CLAUDE.md – camera-overlay (Camera Overlay)

PWA, jolla otetaan uusi kuva samasta kulmasta kuin vanha: vanha kuva näkyy läpikuultavana kameran päällä. Julkaistaan GitHub Pagesiin osoitteeseen `https://viggum.github.io/camera-overlay/`. Tekninen tunniste on `camera-overlay`.

Lue istunnon alussa `PROGRESS.md` (tilanne ja seuraava tehtävä).

## Rakenne

| Tiedosto | Sisältö |
| --- | --- |
| `index.html` | Näkymät: aloitus (`#start`), kamera (`#cam`), vertailu (`#review`), asetukset (`#settings`) |
| `app.js` | Koko logiikka: muisti, kamera ja linssit, vanha kuva ja ääriviivat, sormieleet, kuvan ottaminen, jakaminen, asetukset ja päivitys |
| `style.css` | Tyylit; vaaka-asennon säännöt lopussa |
| `sw.js` | Service worker: verkko ensin, välimuisti varalla |
| `manifest.webmanifest`, `icons/` | Asennus kotinäytölle |

## Ehdottomat vaatimukset

- **Asetusvalikko ja manuaalinen päivitys.** Sovelluksessa on asetusvalikko, josta uuden version voi ladata itse, eikä päivitystä tarvitse odottaa. Versio on vain `app.js`:n rivillä `const VERSION = '…';`, jonka myös päivityksen tarkistus lukee: säilytä rivin muoto ja kasvata versiota jokaisessa julkaisussa.
- **Staattinen sivu:** ei koontia eikä riippuvuuksia. Pages julkaisee `main`-haaran juuren sellaisenaan, joten push `main`-haaraan on julkaisu.
- **Kuvat eivät lähde laitteelta.** Vanha kuva ja asetukset ovat vain IndexedDB:ssä (`camera-overlay:db`).
- **Eristys:** kaikki `viggum.github.io`-sivut jakavat saman alkuperän. Välimuistien nimet alkavat `camera-overlay-` ja tallennusavaimet `camera-overlay:`. Muiden sovellusten välimuisteihin tai service workereihin ei kosketa. Manifestin `id` on absoluuttinen polku.
- **CSP säilyy tiukkana:** ei ulkoisia osoitteita, ei inline-skriptejä eikä inline-tyylejä HTML:ssä.
- **0 €.** Ei palveluita, jotka voivat laskuttaa.
- **Repositorio on julkinen:** ei omia kuvia, henkilötietoja eikä salaisuuksia.
- **Hyväksymisalusta on iPhone kotinäytön PWA:na.** Tietokoneella toimiminen ei riitä.

## Miksi näin (älä muuta vahingossa)

- **Kamera ei saa jäädä päälle.** Jokaisella käynnistyksellä on numero (`run`). Jos kamera aukeaa vasta, kun sovellus on piilossa tai käynnistys on vanhentunut, `openStream` sulkee sen heti. Avaa kamera vain `startCamera`-funktion kautta ja sulje se `stopCamera`-funktiolla.
- **Kuva otetaan videovirrasta**, jotta rajaus on täsmälleen sama kuin esikatselussa.
- **Service worker ohittaa `no-store`-pyynnöt** ja hakee muut `no-cache`-tilassa. Muuten päivityksen tarkistus voisi saada vastauksen välimuistista ja GitHub Pagesin säilytysaika palauttaa vanhoja tiedostoja.
- **Zoom on digitaalinen** ja tehdään samalla kertoimella esikatseluun ja kuvaan.
- **Vain kiinteät linssit** (0,5×, 1×, Tele, Etu). Yhdistelmäkamerat (Back Triple / Dual Camera) voivat vaihtaa linssiä kesken kohdistuksen. Linssit tunnistetaan englanninkielisistä nimistä; jos nimet ovat muut, näytetään tavallinen valikko.
- **Jaettavat tiedostot tehdään valmiiksi** ennen Tallenna-painiketta, koska iOS avaa jakovalikon vain suoraan napautuksesta.

## Työskentelysäännöt

- Kommunikointi ja käyttöliittymä suomeksi.
- Pyydä lupa ennen commitia ja pushia.
- Erottele "toteutettu", "testattu tietokoneella" ja "testattu iPhonella". Älä merkitse testaamatonta toimivaksi.
- Päivitä `PROGRESS.md` jokaisen merkittävän muutoksen jälkeen.
- Suosi yksinkertaista koodia. Uusi riippuvuus vain käyttäjän luvalla.
- Portaaliin (`Viggum/pwa-apps`) sovellus lisätään vain, jos käyttäjä pyytää.

## Kokeilu tietokoneella

`python3 -m http.server 8000` repositorion juuressa ja `http://localhost:8000/`. Ilman kameraa Chromium toimii valitsimilla `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`. Automaattisia testejä ei ole repositoriossa.
