const API_BASES = [
  "https://punkapi.dev/api/v3",
  "https://punkapi-alxiw.amvera.io/v3"
];
let apiCourante = API_BASES[0];
 
const catalogue = document.querySelector("#catalogue");
const statut = document.querySelector("#statut");
const formulaire = document.querySelector("#recherche-form");
const champNom = document.querySelector("#nom");
const boutonCharger = document.querySelector("#charger");
const boutonAleatoire = document.querySelector("#aleatoire");
const boutons = document.querySelectorAll("button");
let chargementEnCours = false;
let beers = [];
let db;
let installationDisponible;

window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installationDisponible = event;

    const bouton = document.getElementById("installer");
    bouton.style.display = "block";
});

document.getElementById("installer").addEventListener("click", async () => {
    if (!installationDisponible) {
        alert("L'installation n'est pas disponible sur ce navigateur.");
        return;
    }

    installationDisponible.prompt();

    const choix = await installationDisponible.userChoice;

    if (choix.outcome === "accepted") {
        console.log("Application installée !");
    }

    installationDisponible = null;
});


document.getElementById("installer").addEventListener("click", async () => {
    if (!installationDisponible) {
        alert("L'installation n'est pas disponible sur ce navigateur.");
        return;
    }

    installationDisponible.prompt();

    const choix = await installationDisponible.userChoice;

    if (choix.outcome === "accepted") {
        console.log("Application installée !");
    }

    installationDisponible = null;
});

if ('serviceWorker' in navigator) { 

  navigator.serviceWorker.register('./sw.js') 

    .then(() => console.log('SW enregistré')) 

    .catch(console.error); 

} 

function createObjectStore(db) {
  return db.createObjectStore('beers', { keyPath: 'id' });
}

function createIndex(store) {
  store.createIndex('name', 'name', { unique: false });
}

async function initDB(){
    return new Promise((resolve, reject) => {
    const request = indexedDB.open('BeerDB', 1);

    request.onupgradeneeded = (event) => {
        const db = event.target.result;
        const store = createObjectStore(db);
        createIndex(store);
    }
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(request.error);
});
}

function addToDB(db, beer) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction('beers', 'readwrite');
        const store = transaction.objectStore('beers');
        const request = store.add(beer);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}

function getBeersFromDB(db) {
 return new Promise((resolve, reject) => {
 const transaction = db.transaction('beers', 'readonly');
 const request = transaction.objectStore('beers').getAll();
 // À compléter : onsuccess et onerror
 request.onsuccess = () => resolve(request.result);
 request.onerror = () => resolve(request.error);
 });
}

function displayBeers(bieres) {
  afficherBieres(bieres);
}
 
function definirChargement(enCours, message = "") {
  chargementEnCours = enCours;
  for (const bouton of boutons) bouton.disabled = enCours;
  if (enCours) {
    catalogue.replaceChildren();
    statut.classList.remove("erreur");
    statut.textContent = message;
  }
}
 
async function demanderJSON(route) {
  // On tente l'URL de l'énoncé en premier ; un éventuel second domaine
  // est utilisé seulement si la première requête échoue (réseau/CORS/HTTP).
  const bases = [apiCourante, ...API_BASES.filter(base => base !== apiCourante)];
  let derniereErreur;
  for (const base of bases) {
    try {
      const response = await fetch(`${base}${route}`);
      if (!response.ok) throw new Error(`HTTP ${response.status} : ${response.url}`);
      const resultat = await response.json();
      apiCourante = base;
      return { resultat, base };
    } catch (erreur) {
      derniereErreur = erreur;
      console.warn(`Requête impossible sur ${base} :`, erreur);
    }
  }
  throw derniereErreur;
}
 
function ajouterTexte(carte, balise, contenu) {
  const element = document.createElement(balise);
  element.textContent = contenu ?? "Non renseigné";
  carte.append(element);
  return element;
}
 
function afficherBieres(bieres, baseImages = apiCourante) {
  catalogue.replaceChildren();
  for (const biere of bieres) {
    const carte = document.createElement("article");
    carte.className = "carte";
 
    ajouterTexte(carte, "h2", biere.name ?? "Nom non renseigné");
    ajouterTexte(carte, "h3", biere.tagline ?? "Non renseigné");
    ajouterTexte(carte, "p", biere.description ?? "Non renseigné");
    ajouterTexte(carte, "p", `Alcool (ABV) : ${biere.abv ?? "Non renseigné"}${biere.abv == null ? "" : " %"}`);
    ajouterTexte(carte, "p", `Amertume (IBU) : ${biere.ibu ?? "Non renseigné"}`);
 
    const messageImage = () => {
      image.remove();
      // Ne pas ajouter deux fois le message si l'événement est répété.
      if (!carte.querySelector(".image-indisponible")) {
        const p = ajouterTexte(carte, "p", "Image indisponible");
        p.className = "image-indisponible";
      }
    };
    const image = document.createElement("img");
    image.alt = `Illustration de ${biere.name ?? "la bière"}`;
    image.loading = "lazy";
    image.addEventListener("error", messageImage, { once: true });
    if (biere.image) {
      image.src = `${baseImages}/images/${encodeURIComponent(biere.image)}`;
      carte.append(image);
    } else {
      messageImage();
    }
    catalogue.append(carte);
  }
  statut.textContent = bieres.length
    ? `${bieres.length} fiche(s) affichée(s) sur cette page`
    : "Aucun résultat";
}
 
function afficherErreur(erreur) {
  console.error("Impossible de contacter le catalogue :", erreur);
  statut.classList.add("erreur");
  statut.textContent = "Impossible de contacter le catalogue. Réessayez.";
}
 
async function chargerCatalogue() {
  if (chargementEnCours) return;
  definirChargement(true, "Chargement du catalogue…");
  try {
    const { resultat: bieres, base } = await demanderJSON("/beers?page=1&per_page=75");
    if (!Array.isArray(bieres)) throw new Error("La réponse de liste n'est pas un tableau.");
    console.log("Liste des bières :", bieres);
    console.log("Première bière :", bieres[0]);
    afficherBieres(bieres, base);
  } catch (erreur) {
    afficherErreur(erreur);
  } finally {
    definirChargement(false);
  }
}
 
function rechercherBieres(nom) {
  const terme = nom.trim().toLowerCase();
  const resultats = beers.filter(b => (b.name ?? "").toLowerCase().includes(terme));
  displayBeers(resultats);
}
 
async function chargerAleatoire() {
  if (chargementEnCours) return;
  definirChargement(true, "Chargement d'une fiche au hasard…");
  try {
    const { resultat: biere, base } = await demanderJSON("/beers/random");
    if (!biere || typeof biere !== "object" || Array.isArray(biere)) {
      throw new Error("La réponse aléatoire n'est pas un objet bière.");
    }
    afficherBieres([biere], base);
  } catch (erreur) {
    afficherErreur(erreur);
  } finally {
    definirChargement(false);
  }
}
 
boutonCharger.addEventListener("click", chargerCatalogue);
boutonAleatoire.addEventListener("click", chargerAleatoire);
formulaire.addEventListener("submit", event => {
  event.preventDefault();
  const nom = champNom.value.trim();
  if (nom === "") displayBeers(beers);
  else rechercherBieres(nom);
});


async function initialiserCatalogue() {

  db = await initDB();
  beers = await getBeersFromDB(db);

  afficherBieres(beers);

  try {

    const { resultat, base } = await demanderJSON(
      "/beers?page=1&per_page=75"
    );

    if (!Array.isArray(resultat)) {
      throw new Error("La réponse de l'API n'est pas un tableau.");
    }

    const catalogueFusionne = [
      ...resultat,
      ...beers.filter(
        locale => !resultat.some(
          distante => String(distante.id) === String(locale.id)
        )
      )
    ];

    await new Promise((resolve, reject) => {

      const transaction = db.transaction("beers", "readwrite");
      const store = transaction.objectStore("beers");

      catalogueFusionne.forEach(biere => {
        store.put(biere);
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

    });

    beers = await getBeersFromDB(db);

    afficherBieres(beers, base);

    statut.textContent = "Catalogue actualisé avec succès.";

  } catch (erreur) {

    console.error("Erreur réseau :", erreur);

    afficherBieres(beers);

    statut.textContent =
      "Mode hors connexion : données locales";

  }
}

initialiserCatalogue();
