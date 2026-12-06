# PHASE 0 : Architecture proposée (en attente de « GO ARCHI »)

Rédigé le 06/12/2026, corrigé le même jour : départ en janvier 2028 (et non 2027). Rien n'est codé tant que la porte n'est pas franchie.

Niveaux d'information utilisés : [FAIT SOURCÉ] [DÉCLARÉ] [INFÉRENCE] [OPINION/HYPOTHÈSE] [INCERTAIN].

## 0. Deux questions préalables (à trancher avec le GO)

1. **Dépôt.** Ce dépôt (`flight-investigator`) contient déjà un comparateur de billets d'avion en Python. L'app « année en van » est un produit différent. Recommandation : un **nouveau dépôt privé** (`van-europe-2027`), créé à ta demande ; à défaut, un sous-dossier `van-app/` ici. Les fichiers de pilotage (JOURNAL.md, SOURCES.md, docs/) suivront le dépôt choisi.
2. **Calendrier.** Nous sommes le 6 décembre 2026, départ en janvier 2028 : 13 mois devant nous. Le plan de phases (section 6) en profite pour faire les choses dans le bon ordre, sans précipitation.

## 1. Stack et hébergement

| Option | Avantages | Inconvénients | Coût | Effort |
|---|---|---|---|---|
| **A. Next.js (App Router) + Supabase (Postgres + Auth) + Prisma + Tailwind + shadcn, hébergé sur Vercel Hobby, Supabase Free (région UE)** | Ta stack habituelle, donc zéro apprentissage et maintenance facile après moi ; mobile d'abord natif (PWA) ; server actions pour tout l'accès aux données ; déploiement en 1 push | Vercel Hobby : usage personnel uniquement et quotas ; Supabase Free : projet mis en pause après 1 semaine d'inactivité [FAIT SOURCÉ], il faut le réveiller à la main ; Prisma + Supabase demande le pooler de connexions (réglage connu) | 0 €/mois (Vercel Hobby gratuit, Supabase Free gratuit) [FAIT SOURCÉ]. Si la pause gêne : Supabase Pro 25 $/mois [FAIT SOURCÉ] | Faible : 2 à 3 jours pour la PHASE 2 |
| B. Next.js + Supabase sans Prisma (supabase-js + types générés + RLS) | Une couche de moins ; le verrou aveugle peut vivre dans une policy Postgres | Moins familier pour toi ; requêtes moins lisibles qu'avec Prisma ; tests du verrou côté SQL plus pénibles | 0 €/mois | Faible à moyen |
| C. FastAPI + HTMX (la stack de ce dépôt) sur Render | Réutilise ce dépôt tel quel | UX mobile tactile (swipe, drag and drop, animations) bien plus coûteuse à faire sans React ; pas ta stack front ; Render Free s'endort aussi | 0 €/mois | Moyen à élevé pour l'UX demandée |

**Recommandation : A.** C'est la plus rapide pour livrer une UX soignée avant le 15 décembre, et c'est celle que tu sauras reprendre seul.

Détails de A :
- Next.js 15, TypeScript, Tailwind, shadcn/ui, Framer Motion pour les micro-animations, `@dnd-kit` pour les classements par glisser-déposer, `react-swipeable` ou équivalent pour les cartes à swiper.
- PWA (manifest + icône) pour l'installer sur l'écran d'accueil du téléphone de Lisa.
- Supabase en région UE (Francfort ou Paris) [INFÉRENCE : latence et données en Europe].
- Prisma via le pooler Supabase (port 6543) pour l'app, connexion directe (5432) pour les migrations.
- Vercel Hobby : une app à deux utilisateurs reste très loin des quotas [INFÉRENCE].

## 2. Authentification des deux comptes et verrou du mode aveugle

| Option | Avantages | Inconvénients | Coût | Effort |
|---|---|---|---|---|
| **A. Supabase Auth par code à 6 chiffres envoyé par e-mail (OTP), liste blanche de 2 adresses vérifiée côté serveur, aucune page d'inscription** | Pas de mot de passe à retenir ; le code fonctionne mieux qu'un lien magique sur mobile (le lien s'ouvre parfois dans un autre navigateur) ; sessions gérées par Supabase | L'e-mail intégré de Supabase a un débit limité [INCERTAIN sur le chiffre exact] ; prévoir un SMTP tiers gratuit (Resend) si besoin | 0 € | Faible |
| B. Auth.js (NextAuth) + Resend, sans Supabase Auth | Indépendant de Supabase | Une brique de plus à configurer ; même besoin de SMTP | 0 € | Moyen |
| C. Mot de passe partagé + choix « Je suis Manu / Je suis Lisa » | Ultra simple | Aucune garantie d'identité : Manu pourrait ouvrir le parcours de Lisa ; incompatible avec un mode aveugle honnête | 0 € | Très faible |

**Recommandation : A.** C est exclue : le mode aveugle n'a de valeur que si chacun est vraiment identifié.

**Verrou du mode aveugle, garanti côté serveur (quelle que soit l'option d'auth) :**
1. Le navigateur ne reçoit jamais les réponses de l'autre : tout accès aux données passe par des server actions et route handlers Next.js (package `server-only`), jamais par le client.
2. Une seule fonction `getPartnerAnswers(section)` renvoie les réponses du partenaire, et elle refuse tant que `section_progress.completed_at` n'est pas renseigné pour les deux comptes sur cette section. Tout le reste du code passe par elle.
3. RLS (row level security) activée sur toutes les tables avec aucune policy pour les rôles `anon` et `authenticated` : la clé publique Supabase ne peut rien lire, seul le serveur (connexion Prisma) accède aux données.
4. Tests automatiques du verrou : tests unitaires (Vitest) sur la fonction, et un test de bout en bout (Playwright) avec les deux comptes fictifs qui vérifie l'étanchéité avant et après la fin de section.
5. Les sections « en commun » ont une table d'historique (`shared_field_history` : qui, quoi, quand, ancienne valeur, nouvelle valeur).

**Modèle de données (résumé) :** `users` (2), `answers` (user, question, valeur JSON, date), `section_progress`, `shared_fields` + `shared_field_history`, `divergences` (réponse de chacun, pourquoi ça compte, compromis, statut, décision), `vetos` (auteur, cible), `serenity_entries` (thème, valeur, date) pour la jauge de sérénité de Lisa, `proposals` (fiches scénarios, pays, régions, lieux, avec niveau d'information et sources) + `votes` (like, commentaire, veto), `sources`.

## 3. Moteur de recherche des destinations

| Option | Avantages | Inconvénients | Coût | Effort |
|---|---|---|---|---|
| **A. Moi en session (Claude Code) : je lis vos réponses et vos votes via un export protégé, je cherche sur le web, je vérifie et je source, j'écris les fiches dans l'app via un import protégé** | Qualité et jugement : je vérifie chaque source, je croise météo, règles pour Harry, campings ; vous relisez mes raisonnements ; aucune clé API ni coût variable ; je respecte les portes et les vetos | Rien ne se passe entre deux sessions ; l'app n'a pas de bouton « chercher » autonome | 0 € en plus de l'abonnement Claude existant | Faible : 2 routes `/api/admin/export` et `/api/admin/import` protégées par un jeton en variable d'environnement |
| B. L'app appelle l'API Anthropic (Claude Opus 5.5 + outil web search) depuis un bouton | Autonome, utilisable sans moi | Les recherches de la PHASE 4 (10 pays × 12 mois, sources officielles) durent plusieurs minutes : incompatible avec une fonction serverless Vercel, il faut une file de tâches (Inngest, Trigger.dev ou Managed Agents), soit 2 à 3 jours de plus ; qualité et sourcing à contrôler quand même ; clé API à gérer | Tarifs API [FAIT SOURCÉ] : Opus 5.5 à 4 $/M jetons en entrée et 20 $/M en sortie, web search à 10 $ pour 1 000 recherches. Estimation [INFÉRENCE] d'un passage de PHASE 4 : 40 recherches (0,40 $) + 300 k jetons entrée (1,20 $) + 30 k sortie (0,60 $) ≈ 2,20 $ ; 20 passages sur les phases 4 à 6 ≈ 45 $, plus l'infra de file de tâches | Élevé |
| C. Hybride : A pour les phases 4 à 6, plus de petits appels API (Claude Haiku 5.5) dans l'app pour des micro-tâches instantanées (reformuler une inquiétude, proposer 3 compromis sur un point à résoudre) | Réactivité dans l'app là où ça compte pour Lisa, sans file de tâches | Une clé API quand même | Haiku 5.5 : 0,10 $/M entrée, 0,50 $/M sortie [FAIT SOURCÉ] ; usage estimé < 1 €/mois [INFÉRENCE] | Faible à moyen |

**Recommandation : A maintenant, C si vous voulez des suggestions instantanées en PHASE 3.** Avec 4 à 6 semaines devant nous, le temps de développement doit aller à l'UX du questionnaire, pas à une infrastructure d'agent. Je garde le rôle de moteur de recherche, avec sources et niveaux d'information écrits dans chaque fiche.

## 4. Génération du PDF

| Option | Avantages | Inconvénients | Coût | Effort |
|---|---|---|---|---|
| **A. `@react-pdf/renderer` dans une route Next.js (bouton « Générer le PDF » dans l'app)** | Vrai PDF généré par l'app, mise en page contrôlée, fonctionne sur Vercel sans navigateur ; les composants réutilisent les données des fiches | Mise en page à écrire à la main ; la carte doit être un SVG (voir ci-dessous) | 0 € | Moyen (1 à 2 jours en PHASE 7) |
| B. Page « impression » + CSS print, le navigateur enregistre en PDF | Le plus simple, rendu identique à l'app | Dépend du navigateur et du téléphone ; en-têtes et sauts de page peu fiables sur mobile | 0 € | Faible |
| C. Chromium headless (Playwright) côté serveur | Rendu HTML parfait | Lourd sur Vercel (binaire Chromium, délais) ; plus simple sur un autre hébergeur | 0 € mais complexité | Élevé |

**Recommandation : A, avec B comme plan de secours** (la page d'impression sert aussi d'aperçu dans l'app).
Carte de l'itinéraire : un fond de carte d'Europe en SVG sous licence libre (source indiquée dans SOURCES.md au moment du choix), sur lequel je trace les étapes à partir de leurs coordonnées. Pas de tuiles cartographiques externes : licences et quotas incertains [INCERTAIN].

## 5. Sécurité des données

- Dépôt privé (déjà le cas pour ce dépôt [FAIT SOURCÉ via l'API GitHub, 06/12/2026]) ; le nouveau dépôt sera créé privé.
- Aucune donnée personnelle dans le code : vos prénoms apparaissent, mais pas d'adresse e-mail, de téléphone ni de réponses. La liste blanche des 2 adresses est en variable d'environnement (`ALLOWED_EMAILS`).
- Secrets en variables d'environnement Vercel et Supabase uniquement : `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN`, éventuellement `ANTHROPIC_API_KEY` (option C). Un `.env.example` sans valeurs.
- RLS « tout refuser » sur toutes les tables, accès données uniquement côté serveur (section 2).
- Pas d'analytics ni de tracker tiers.
- Export et import des réponses réservés au jeton `ADMIN_TOKEN` ; vos réponses ne sortent de l'app que vers ce dépôt (fiches, journal) et vers moi en session.
- Sauvegarde : export JSON hebdomadaire des réponses dans le dépôt privé (chiffrement non nécessaire tant que le dépôt reste privé [OPINION]).

## 6. Calendrier proposé (départ janvier 2028)

| Période | Phase | Porte |
|---|---|---|
| Décembre 2026 | PHASE 0 architecture, PHASE 1 concepts UX | GO ARCHI, GO UX |
| Décembre 2026 à janvier 2027 | PHASE 2 : questionnaire, tests avec 2 comptes fictifs, URL + mode d'emploi pour Lisa | GO DEPLOY |
| Janvier à février 2027 | Vous répondez à votre rythme (Lisa : sessions de 5 à 10 min, sans pression) | |
| Mars 2027 | PHASE 3 : mise en commun, matchs, points à résoudre, critères pondérés | GO CRITÈRES |
| Printemps 2027 | PHASE 4 : pays et calendrier, scénarios d'itinéraire, matrice pondérée | GO PAYS |
| Été 2027 | PHASE 5 : régions. Idée à discuter : une semaine test en Billy avec Lisa en télétravail, pour vérifier en vrai son confort (poste, connexion, chaleur) avant d'engager 12 mois | GO RÉGIONS |
| Septembre à novembre 2027 | PHASE 6 : lieux. C'est le bon moment : les tarifs et dates d'ouverture 2028 des campings sont rarement publiés avant l'automne 2027 [INFÉRENCE] | GO LIEUX |
| Novembre à décembre 2027 | PHASE 7 : PDF final, réservations (sur votre GO), checklist administrative | GO PDF |

Points de vigilance, dits franchement :
- **Contrôle technique de Billy.** La fenêtre indiquée dans CLAUDE.md (du 12/04/2027 au 12/10/2027) tombe désormais avant le départ : le CT se passe en France, tranquillement, en 2027, et la contrainte « passage en France pendant le voyage » disparaît, sauf si la fenêtre indiquée était elle-même calée sur un départ en 2027. À confirmer par Manu ; CLAUDE.md est à mettre à jour (titre, date de départ, paragraphe « Urgence », contrainte CT).
- **Harry hors UE.** Le titrage antirabique garde tout son sens, mais il peut être fait sereinement en 2027 : prise de sang, résultat, inscription dans le passeport, le tout avant le départ. À caler en PHASE 4 si une étape hors UE est retenue.
- **Données périssables.** Les prix, dates d'ouverture et avis vérifiés en 2027 devront être revérifiés en fin d'année 2027 avant le PDF. Chaque fiche porte sa date de consultation pour cette raison.
- **Supabase Free se met en pause après 1 semaine d'inactivité** [FAIT SOURCÉ] : sur un projet qui vit 13 mois avec des creux, il faudra réveiller le projet avant chaque session (un clic dans le tableau de bord) ou passer en Pro à 25 $/mois pendant les périodes d'usage.
- **Départ en janvier.** Même avec le temps, le soleil maximal en plein hiver reste un problème contraint. Je chiffrerai en PHASE 4 ce qui est atteignable (jours de pluie, ensoleillement, températures) plutôt que de promettre du « zéro pluie ».
- Ce dépôt n'avait pas de JOURNAL.md ni de SOURCES.md : ils ont été créés avec ce document.
