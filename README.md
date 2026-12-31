# Camera Overlay

PWA, jolla otetaan uusi kuva samasta kulmasta kuin vanha. Vanha kuva näkyy läpikuultavana kameran päällä.

Osoite: <https://viggum.github.io/camera-overlay/>

- Pelkkä staattinen sivu: ei koontia eikä riippuvuuksia. GitHub Pages julkaisee `main`-haaran sellaisenaan.
- Kuvat eivät lähde laitteelta. Viimeisin vanha kuva ja asetukset ovat selaimen IndexedDB:ssä (`camera-overlay:db`).
- Kuva otetaan videovirrasta, joten rajaus on sama kuin esikatselussa. Zoom on digitaalinen.
- iPhonella valittavissa ovat vain kiinteät linssit, koska yhdistelmäkamerat voivat vaihtaa linssiä kesken kohdistuksen.
- Asetuksista (hammasratas) näkee version, voi tarkistaa päivityksen ja asentaa uusimman version uudelleen. Kasvata versiota jokaisessa julkaisussa: `VERSION` tiedostossa `app.js`.
- Tunniste: `camera-overlay`. Kun tiedostolista muuttuu, kasvata välimuistin numeroa tiedostossa `sw.js`.
