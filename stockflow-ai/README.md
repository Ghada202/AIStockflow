# StockFlow V7 — Step 7.1 — Predictive Inventory (FastAPI + scikit-learn)

## Objectif

Microservice indépendant de prévision de la demande par produit et par entrepôt.
On conserve StockFlow V6 opérationnel : aucun fichier backend Java, React, Docker
V6 ou SQL n'est remplacé dans cette étape. La suite intégrera le service via
Spring Boot, sans donner au navigateur un accès direct au microservice.

Les algorithmes sont une moyenne glissante (baseline) et une régression Ridge
supervisée utilisant le jour de la semaine. Le moteur choisit le modèle par
validation chronologique sur des données historiques. Ce n'est ni un LLM
ni une garantie de demande future.

## 1. Installation Docker Desktop (recommandée)

Extraire le ZIP dans C:\Users\ghada\Downloads\demo. Ne pas extraire dans
le dossier deploy/ existant et ne pas arrêter StockFlow V6.

PowerShell :

    cd C:\Users\ghada\Downloads\demo\stockflow-ai

Générer une clé privée de communication locale (ne jamais la partager) :

    $bytes = New-Object byte[] 48
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
        $token = [Convert]::ToBase64String($bytes)
    } finally {
        $rng.Dispose()
    }
    if (-not (Test-Path .env)) {
        "STOCKFLOW_AI_TOKEN=$token" | Set-Content .env -Encoding ASCII
    }

Si .env existe déjà, vérifier qu'il contient un token non vide, aléatoire et
de longueur >=32, et garder sa valeur. Ne pas publier le contenu de .env.

    docker compose config --quiet
    docker compose up -d --build
    docker compose ps

Le projet Compose indépendant est stockflow-ai-dev. Il utilise le port
localhost 8090, donc ne remplace pas l'application StockFlow V6 sur 8088.

La version indépendante publie temporairement 127.0.0.1:8090 pour les tests.
Pour l'intégration V7 finale, le microservice sera ajouté au réseau Docker
privé de StockFlow V6 et ce port publié sera supprimé. Aucun accès direct
depuis le navigateur, aucune clé dans VITE_*. Le secret de service est
transmis uniquement au backend Spring Boot.

## 2. Test du microservice

    Invoke-RestMethod http://127.0.0.1:8090/healthz

Résultat attendu : status = ok et model_version = 7.1.0.

Utiliser la clé existante de .env, sans l'afficher :

    $tokenLine = Get-Content .env | Where-Object { $_ -like 'STOCKFLOW_AI_TOKEN=*' } | Select-Object -First 1
    $token = $tokenLine.Substring("STOCKFLOW_AI_TOKEN=".Length)
    $result = Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8090/internal/v1/forecast" -Headers @{ "X-StockFlow-AI-Key" = $token } -ContentType "application/json" -InFile ".\examples\forecast-demo.json"
    $result.results | Select-Object product_id,model,expected_demand,suggested_reorder,risk

Le JSON d'exemple est synthétique et fixe, sans lien avec votre DB. Pour 42
jours de ventes de 3 unités/jour et un stock de 30 (minimum 10), la prévision
sur 30 jours donne 90 unités, un stock projeté de 0 et une suggestion de 70
unités. Le second produit sans historique a un stock nul, il est signalé
OUT_OF_STOCK mais sans prévision ni commande automatique.

Nettoyage des variables PowerShell (le token reste dans .env) :

    Remove-Variable token,tokenLine -ErrorAction SilentlyContinue

## 3. Exécution indépendante sans Docker (facultative)

Python 3.12 recommandé. Dans stockflow-ai :

    py -3.12 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
    .\.venv\Scripts\python.exe -m unittest discover -s tests -v

Aucune activation PowerShell ni modification d'ExecutionPolicy nécessaire.
Pour démarrer, lire la clé depuis .env comme ci-dessus, puis :

    $env:STOCKFLOW_AI_TOKEN = $token
    .\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8090

N'utiliser qu'un mode de lancement à la fois (même port). Docker seul suffit
pour tester le service si Python n'est pas installé sur Windows.

## 4. Contrat HTTP interne

POST /internal/v1/forecast (JSON)
Header X-StockFlow-AI-Key : secret partagé serveur à serveur.

Entrée :

- warehouse_id : ID positif.
- as_of_date : date du snapshot du stock en calendrier Africa/Tunis.
- horizon_days : 7, 30 ou 90.
- products : entre 1 et 250 produits distincts, avec product_id, on_hand
  (quantité actuelle), minimum_stock, first_sale_date (première vente confirmée
  observée, null si aucune), daily_sales (date et somme des quantités des
  ventes confirmées pour ce produit ET cet entrepôt).
- daily_sales contient seulement les 90 jours complets précédant as_of_date.
  Une date ne peut pas apparaître deux fois. Spring doit transmettre l'historique
  complet de cette fenêtre (les jours sans vente peuvent être omis). Il ne faut
  pas transmettre une page partielle ni ignorer une erreur de lecture. La
  première vente doit apparaître si elle est dans la fenêtre; elle peut être antérieure à la fenêtre de 90 jours; aucun remplissage
  ne précède la première vente.
- Le service ne reçoit aucun nom de client, prix, profit, mot de passe ou
  identifiant d'utilisateur. Spring reste la source des données et des droits.
- Les quantités d'entrée stock utilisent l'int Java non négatif; daily_sales
  autorise des agrégats jusqu'à 1 000 000 000 000 unités. Lire les agrégats et
  suggestions côté Java en long/double, jamais convertir en quantité Integer
  de commande sans validation.
- En cas de plus de 250 produits, Spring doit répartir par lots indépendants
  (pas de perte silencieuse de produit). Aucun accès direct à PostgreSQL
  ni historique permanent dans le microservice.

Sortie : warehouse_id, as_of_date, horizon_days, model_version, results.
Chaque produit contient on_hand, minimum_stock, historique journalier,
modèle sélectionné, demande attendue, stock projeté, date estimée de rupture
si elle tombe dans l'horizon, quantité suggérée, MAE de validation quotidienne
et hebdomadaire, nombre de fenêtres, forecast (points journaliers) et risk.

Pour un nouvel article ou un produit très intermittent (moins de 28 jours
observables ou moins de 4 jours avec des ventes dans les 90 derniers jours),
les valeurs prédictives sont null, pas zéro. Un stock actuel nul ou inférieur
au seuil est encore détecté. Les prévisions débutent au lendemain du snapshot
pour ne pas répéter les ventes déjà réalisées aujourd'hui. Le restant de la
journée actuelle n'est pas estimé; les ruptures peuvent donc survenir avant
la date calculée.

## 5. Modèles et limites

- MA28 : moyenne des dernières 28 observations (ou toutes si le jeu
  d'entraînement d'un fold contient moins de 28).
- Ridge : régression linéaire régularisée sur l'indicateur du jour de semaine,
  pondération exponentielle en faveur des observations récentes, demi-vie
  28 jours, alpha = 5. Les sorties négatives sont ramenées à zéro.
- Comparaison sur 2 à 6 fenêtres historiques non chevauchantes de sept jours :
  le modèle est entraîné uniquement sur les dates antérieures à chaque
  fenêtre. Le score combine la MAE quotidienne et l'erreur de total
  hebdomadaire ramenée à l'échelle quotidienne. Une égalité préfère MA28.
  Le modèle retenu est ensuite entraîné sur les observations disponibles.
- MAE = erreur absolue moyenne (en unités vendues). Cette estimation est un
  backtest utilisé aussi pour sélectionner le modèle, pas une précision
  indépendante ni un intervalle de confiance.
- Projection = max(0, stock - demande prévue).
- Suggestion = ceil(max(0, demande prévue + seuil minimum - stock)).
  Cette approximation ne considère pas les commandes ouvertes,
  les délais fournisseurs, les articles réservés, l'arrivage prévu,
  les ventes perdues pendant les ruptures, les retours, la saisonnalité
  annuelle ni les promotions. Elle doit être examinée par un humain et
  ne crée jamais une commande d'achat. Une demande client non satisfaite
  n'est pas observable dans les ventes confirmées.
- Compter la demande à partir des ventes CONFIRMED et non des brouillons,
  transferts, ajustements manuels ou achats. Dans V6, la confirmation de la
  vente est l'événement de déstockage selon le contrat de contrôleur.

## 6. Tests et sécurité

- 12 tests de calcul + 7 tests API exécutés avec Python 3.12,
  FastAPI, scikit-learn et httpx installés dans l'environnement de préparation.
  Le test client signale un avertissement de dépréciation httpx/Starlette
  (aucun test échoué); versions épinglées à celles effectivement testées.
- Les clés manquantes/incorrectes, doublons, dates hors fenêtre et corps
  dépassant 4 Mio sont rejetés. Les erreurs de validation ne recopient pas
  les données d'entrée. La documentation publique OpenAPI est désactivée.
- Pas de connexion DB, pas de mutation ni d'appel à un service d'IA externe.
  Le jeton partagé est une protection complémentaire; la passerelle Java
  devra contrôler JWT, rôles et autorisations sur chaque entrepôt.
- L'image Docker et le démarrage de la vraie application V6 n'ont pas été
  exécutés dans l'environnement de préparation. Vérifier sur Docker Desktop.
- Ne pas exposer le port IA à Internet. Pour la production, utiliser réseau
  privé, gestionnaire de secrets, limites de ressources, journalisation,
  audit et TLS dans l'architecture choisie.

## 7. Étapes V7 suivantes

7.2 — Passerelle Spring Boot : repository de lecture agrégée, DTO Java,
client HTTP avec délais, controller protégé, cache à portée utilisateur/
entrepôt si nécessaire. Vérification du schéma réel de sales_orders,
sales_order_items, warehouse_stocks, products et warehouses et du
SecurityConfig avant d'écrire des requêtes ou des autorisations.

7.3 — Frontend : DTO TypeScript et hooks sur l'API Spring uniquement,
page Stock Forecast, cartes risque de rupture et réapprovisionnement,
courbe historique/prédiction et filtres produit, entrepôt, horizon.

7.4 — Dashboard principal : intégration ADMIN, MANAGER, EMPLOYEE selon
la matrice des permissions ; aucune donnée financière supplémentaire.
Pour EMPLOYEE, les suggestions restent informatives (pas de création
de commande fournisseur). Préserver le dashboard actuel et ses routes.

7.5 — Tests bout-en-bout, évaluation sur jeu de validation réel, déploiement
Docker intégré. Comparer les résultats à une baseline et vérifier la
qualité des données. Aucun chiffre de précision commerciale n'est garanti
par des tests sur données synthétiques.

Les étapes 7.2–7.5 sont à réaliser après validation de cette première brique.
