const CACHE_NAME = 'brewmaster-static-v1'; 

const APP_SHELL = [ 

  './', 

  './index.html', 

  './manifest.webmanifest', 

  './style.css', 

  './app.js'

]; 

 

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(APP_SHELL);
      })
  );

}); 

self.addEventListener('fetch', event => {

  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request)
      .then(cachedResponse => {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(request);
      })
  );
}); 


async function initialiserCatalogue() {

  const bieresLocales = await getBeersFromDB(db);

  beers = bieresLocales;
  afficherBieres(beers);

  try {

    const { resultat, base } = await demanderJSON(
      "/beers?page=1&per_page=75"
    );

    if (!Array.isArray(resultat)) {
      throw new Error("La réponse de l'API n'est pas un tableau.");
    }

    const catalogueFusionne = fusionnerBieres(
      bieresLocales,
      resultat
    );

    await enregistrerBieresDansDB(catalogueFusionne);

    beers = await getBeersFromDB(db);
    afficherBieres(beers, base);

    statut.textContent = "Catalogue actualisé avec succès.";

  } catch (erreur) {

    console.error("Erreur réseau :", erreur);

    afficherBieres(bieresLocales);

    statut.textContent =
      "Mode hors connexion : données locales";

  }
}


 