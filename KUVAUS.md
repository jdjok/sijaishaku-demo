# Projektin kuvaus – Sijaishaku-demo

## 1. Ratkaistava ongelma

Siivousyrityksen vuorosuunnittelussa työntekijän äkillinen poissaolo voi aiheuttaa tarpeen löytää vuoroon sijainen lyhyellä varoitusajalla.

Projektissa ratkaistaan ongelmaa, jossa työnjohdon täytyy löytää avoimeen siivousvuoroon sopiva työntekijä huomioiden esimerkiksi työntekijän osaaminen, työvuorot, lepoajat ja käytettävissä oleva työaika.

## 2. Toteutettu ratkaisu

Toteutin selainpohjaisen minidemon, jossa voidaan:

- Kirjata työntekijän poissaolo.
- Tunnistaa poissaolon vuoksi avoimeksi jäävä työvuoro.
- Etsiä vuoroon sopivia sijaisia.
- Näyttää myös ehdokkaat, jotka eivät sovellu vuoroon, sekä hylkäyksen syyt.
- Simuloida sijaisen suostumista tai kieltäytymistä.
- Seurata tapahtumia tapahtumalokista.

Sovellus käyttää kuvitteellisia työntekijä-, kohde- ja vuorotietoja.

## 3. Teknologiavalinnat

- React käyttöliittymän rakentamiseen.
- TypeScript sovelluksen tyypitykseen.
- Vite kehitysympäristöön ja sovelluksen paketointiin.
- CSS käyttöliittymän ulkoasuun.
- localStorage sovelluksen tietojen tallentamiseen selaimessa.
- Vitest automaattisiin testeihin.

Valitsin selainpohjaisen toteutuksen, jotta demoa voi kokeilla helposti ilman palvelinta tai ulkoisia järjestelmäintegraatioita.

## 4. Testaus

Sovelluksen toimintaa testattiin automaattisilla testeillä ja manuaalisesti selaimessa.

Automaattisilla testeillä tarkistettiin muun muassa sijaiskelpoisuuden arviointia ja sovelluksen tietojen käsittelyä.

Manuaalisessa testauksessa kokeiltiin esimerkiksi:
- Poissaolon kirjaamista.
- Sopivan sijaisen löytymistä.
- Sijaisen kieltäytymistä.
- Tilannetta, jossa sopivaa sijaista ei löydy.
- Virheellisten tietojen syöttämistä.
- Tietojen säilymistä sivun päivittämisen jälkeen.

## 5. Tekoälyn hyödyntäminen ja oma oppiminen

Projekti on toteutettu tekoälyä hyödyntäen. Minulla ei ollut ennen projektin aloittamista aiempaa käytännön kokemusta projektissa käytetyistä teknologioista.

Hyödynsin tekoälyä teknologioiden käytössä, sovelluksen rakenteen suunnittelussa, ongelmatilanteiden ratkaisemisessa ja toteutuksen kehittämisessä.

Projektin tavoitteena oli myös oppia uusien teknologioiden käyttöä käytännön tekemisen kautta. Osallistuin itse ongelman määrittelyyn, toiminnallisuuksien valintaan, ratkaisujen arviointiin ja sovelluksen testaamiseen.

## 6. Keskeneräiset asiat ja jatkokehitys

Demo on rajattu esimerkkitoteutus eikä valmis tuotantojärjestelmä.

Mahdollisia jatkokehityskohteita ovat esimerkiksi:
- Vuorojen manuaalinen muokkaaminen.
- Tilanteen jatkokäsittely, jos sopivaa sijaista ei löydy.
- Käyttäjäroolit ja kirjautuminen.
- Oikea tietokanta ja taustapalvelu.
- Kirjattujen poissaolojen poistaminen ja muokkaaminen.

## 7. Rajaukset

Sovellus käyttää ainoastaan kuvitteellisia esimerkkitietoja. Se ei käsittele oikeita henkilötietoja eikä ole yhteydessä yritysten todellisiin järjestelmiin.