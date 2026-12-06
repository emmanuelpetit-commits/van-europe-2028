# JOURNAL : année en van, Europe 2027

## État
- Phase en cours : PHASE 2, page en ligne le 06/12/2026 à https://emmanuelpetit-commits.github.io/van-europe-2028/ (GO DEPLOY donné par Manu : « Go c'est on »). En attente des réponses de Manu et de Lisa.
- Dépôt : `van-europe-2028` (public), branche main, GitHub Pages activé par Manu. La copie dans `flight-investigator` (branche claude/van-europe-app-2027-wlisva) n'est plus la référence.
- Date de départ : janvier 2028 [DÉCLARÉ par Manu le 06/12/2026]. CLAUDE.md indique encore 2027 : à corriger par Manu (titre, date de départ, paragraphe « Urgence », contrainte CT dont la fenêtre tombe désormais avant le départ).
- Portes franchies : GO ARCHI (décision de Manu : « une page repo GitHub, point barre »). PHASE 1 (concepts UX) sautée à sa demande : la page a été construite directement, à ajuster sur retours.
- Décisions validées : aucune.
- Données : aucune réponse, aucun vote, aucun veto (l'app n'existe pas encore).

## Historique
- 06/12/2026 : première session. Lecture de CLAUDE.md. Constat : ce dépôt contient un autre projet (comparateur de billets d'avion), pas de JOURNAL.md ni de SOURCES.md. Création de JOURNAL.md, SOURCES.md et docs/ARCHITECTURE.md. En attente de « GO ARCHI » et de la décision sur le dépôt (nouveau dépôt privé recommandé).
- 06/12/2026 : Manu précise que le départ est en janvier 2028, pas 2027. Calendrier de docs/ARCHITECTURE.md refait sur 13 mois ; la contrainte CT pendant le voyage disparaît a priori (à confirmer). CLAUDE.md n'est pas dans le dépôt, donc non modifié ici.
- 06/12/2026 : architecture tranchée par Manu : page statique GitHub Pages, publique, protégée par un code à 6 chiffres par personne (empreintes SHA-256 salées dans data.js, codes envoyés par e-mail). Pas de serveur : les réponses restent sur le téléphone de chacun (localStorage), le mode aveugle repose sur « chacun son téléphone » et sur l'export qui ne dévoile une section que si les deux l'ont terminée. Page construite (index.html, app.js, data.js, 44 questions, 19 photos Wikimedia Commons), testée en bout en bout sur mobile (Playwright) : codes, deux parcours, verrou, mise en commun, résolution, reprise, photos.
- 06/12/2026 : page mise en ligne et testée sur l'URL réelle (code, accueil, 19 photos, aucune erreur JS). Codes envoyés à chacun par e-mail (adresses fournies par Manu, non recopiées ici). Prochaines étapes : photos de Harry et Billy pour les visuels d'ambiance (Higgsfield), réponses des deux, puis PHASE 3 (mise en commun).
- 06/12/2026 : demande de Manu : toutes les questions à choix unique acceptent désormais plusieurs réponses (stockage en tableau, anciennes réponses converties). Mise en commun : match dès qu'une réponse est commune. Test de bout en bout repassé. Plafond : deux réponses maximum par question à options (la plus ancienne saute si on en coche une troisième).
