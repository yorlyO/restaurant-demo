# Spec — Recherche, filtrage et tri intelligents du menu

> Statut : brouillon v0.1 — document vivant.
> Sources : code de `restaurant-demo` (`src/data.js`, `src/components/Menu.jsx`, `src/App.jsx`) et brief de la feature. **Aucun Product Doc / discovery / prototype n'a été fourni** : tout ce qui n'est pas dans le code ou le brief est marqué **« à confirmer »**.

---

## 1. Context et User Persona

**Problème.** Le menu affiche aujourd'hui les 12 plats d'un bloc. Les boutons de catégorie (Starters / Mains / Desserts / All) existent dans l'UI, mais ne filtrent rien (`filteredDishes = dishes` dans `Menu.jsx`). Le client ne peut ni chercher un plat, ni écarter ce qu'il ne peut pas manger, ni cadrer son budget.

**Pour qui.**
- **Client avec régime ou allergie** (végétarien, vegan, sans gluten) : doit lire chaque description pour savoir ce qu'il peut commander.
- **Client qui sait ce qu'il veut** (ex. « tiramisu », « pizza ») : veut y accéder sans scroller.
- **Client qui a un budget** (commande pour un repas à prix cadré) : veut voir ce qui rentre dans son enveloppe.
- **Client indécis / nouveau** : veut un repère social (« les plus populaires »).

**Pourquoi c'est important.** Réduire le temps entre l'ouverture du menu et le premier ajout au panier, et éviter l'abandon des clients qui ne trouvent pas de plat compatible.

**KPI visé** *(à confirmer)* : taux de sessions avec au moins un « Add to cart » ; temps jusqu'au premier ajout au panier.

**Hors périmètre de cette spec** : recherche multi-restaurants, historique de recherches, suggestions/autocomplétion, filtre allergènes au-delà des 3 tags, persistance des filtres entre sessions *(à confirmer)*.

---

## 2. User Stories

**Epic : Trouver rapidement un plat adapté dans le menu**

- **US1 — Recherche texte.** En tant que client, quand je tape un mot dans la barre de recherche, je veux voir uniquement les plats dont le nom ou la description le contiennent, afin de trouver un plat précis sans scroller.
- **US2 — Catégories multiples.** En tant que client, quand je sélectionne une ou plusieurs catégories, je veux voir les plats de ces catégories, afin de composer un repas (ex. entrée + dessert).
- **US3 — Tags diététiques.** En tant que client avec un régime (végétarien, vegan, sans gluten), quand j'active un ou plusieurs tags, je veux ne voir que les plats compatibles, afin de commander sans lire chaque description.
- **US4 — Fourchette de prix.** En tant que client avec un budget, quand je règle le curseur de prix, je veux ne voir que les plats dans cette fourchette, afin de rester dans mon budget.
- **US5 — Tri.** En tant que client, quand je choisis un tri par prix ou par popularité, je veux que la liste soit réordonnée, afin de repérer les plats les moins chers ou les plus plébiscités.
- **US6 — Aucun résultat.** En tant que client, quand ma recherche et mes filtres ne donnent aucun plat, je veux comprendre pourquoi et pouvoir revenir en arrière en un clic, afin de ne pas rester bloqué devant un écran vide.
- **US7 — Réinitialisation.** En tant que client, quand j'ai activé plusieurs critères, je veux tout réinitialiser en une action, afin de repartir du menu complet.
- **US8 — Données menu (interne : ops / back office).** En tant que responsable du menu, quand je crée ou modifie un plat, je veux renseigner ses tags diététiques, afin que les filtres soient fiables. *(Dans la démo, les tags sont saisis dans `data.js` ; l'outil back office est hors périmètre — à confirmer.)*

---

## 3. Releases

| Release | Contenu | Valeur |
|---|---|---|
| **R1 (MVP)** | US1 recherche texte + US2 catégories multiples + US6 aucun résultat + US7 réinitialisation | Câble le filtrage aujourd'hui inopérant, trouver un plat par nom |
| **R2** | US3 tags diététiques + US8 données tags | Valeur principale pour les régimes (nécessite l'enrichissement des données) |
| **R3** | US4 fourchette de prix + US5 tri prix | Cadrage du budget |
| **R4** | US5 tri popularité | Dépend d'une source de popularité inexistante aujourd'hui (voir Management Rules) |

*Ordre à confirmer avec le Product Doc.*

---

## 4. Acceptance Criteria

**Recherche (US1)**
- GIVEN le menu complet affiché, WHEN je tape « pizza », THEN seul « Margherita Pizza » est affiché.
- GIVEN le menu complet, WHEN je tape « parmesan », THEN « Caesar Salad » et « Mushroom Risotto » sont affichés (correspondance dans la description).
- GIVEN le menu complet, WHEN je tape « PIZZA » ou « pizza » ou « Pizza », THEN le résultat est identique (insensible à la casse).
- GIVEN le menu complet, WHEN je tape « creme brulee » (sans accents), THEN « Crème Brûlée » est affiché.
- GIVEN une recherche active, WHEN j'efface le champ, THEN les plats correspondant aux autres critères restent affichés.

**Catégories (US2)**
- GIVEN « All » sélectionné, WHEN je clique sur « Mains », THEN seuls les 5 plats Mains sont affichés et « All » n'est plus actif.
- GIVEN « Mains » sélectionné, WHEN je clique aussi sur « Desserts », THEN les plats Mains **et** Desserts sont affichés (union des catégories).
- GIVEN « Mains » seul sélectionné, WHEN je clique de nouveau sur « Mains », THEN je reviens à « All » (menu complet).
- GIVEN des catégories sélectionnées, WHEN je clique sur « All », THEN les sélections sont effacées et tous les plats sont affichés.

**Tags diététiques (US3)**
- GIVEN le menu complet, WHEN j'active « Vegan », THEN seuls les plats tagués vegan sont affichés.
- GIVEN « Végétarien » et « Sans gluten » actifs, WHEN la liste s'affiche, THEN seuls les plats portant **les deux** tags sont affichés (combinaison en ET).
- GIVEN « Vegan » actif, WHEN j'ouvre la liste, THEN les plats vegan sont aussi considérés comme végétariens (voir Management Rules).

**Prix (US4)**
- GIVEN le curseur réglé entre 5,00 € et 10,00 €, WHEN la liste s'affiche, THEN seuls les plats dont le prix est compris entre ces bornes **incluses** sont affichés (ex. « Soup of the Day » 5,00 € et « Garlic Prawns » 9,50 € oui ; « Classic Burger » 14,00 € non).
- GIVEN le curseur, WHEN je tente de croiser les bornes (min > max), THEN le curseur l'empêche et garde min ≤ max.

**Tri (US5)**
- GIVEN le tri « Prix croissant », WHEN la liste s'affiche, THEN les plats sont ordonnés du moins cher au plus cher.
- GIVEN le tri « Prix décroissant », THEN l'ordre est inversé.
- GIVEN deux plats au même prix, WHEN je trie par prix, THEN ils sont départagés par ordre alphabétique du nom (ordre stable et prévisible).
- GIVEN le tri « Popularité », WHEN la liste s'affiche, THEN les plats sont ordonnés du plus au moins populaire *(source à confirmer)*.
- GIVEN aucun tri choisi, WHEN le menu s'affiche, THEN l'ordre par défaut est celui de `data.js` (ordre actuel du menu).
- GIVEN un tri actif, WHEN je modifie un filtre, THEN le tri reste appliqué aux résultats filtrés.

**Aucun résultat (US6)**
- GIVEN une recherche « sushi », WHEN aucun plat ne correspond, THEN un message « Aucun plat ne correspond à "sushi" » est affiché à la place de la grille, avec un bouton « Réinitialiser les filtres ».
- GIVEN des filtres actifs sans résultat, WHEN le message s'affiche, THEN il rappelle les critères actifs (ex. « Vegan · Desserts · ≤ 6 € ») et propose de réinitialiser.
- GIVEN l'état « aucun résultat », WHEN je clique sur « Réinitialiser les filtres », THEN le menu complet réapparaît et tous les critères sont remis à zéro.
- GIVEN l'état « aucun résultat », THEN la grille de plats n'est pas rendue (pas de zone vide sans explication).

**Combinaison (transverse)**
- GIVEN recherche « salad », catégorie « Starters » et prix ≤ 8 €, WHEN la liste s'affiche, THEN seul « Caesar Salad » (7,00 €) est affiché : tous les critères se combinent en ET, sauf les catégories entre elles (OU).

**Compteur**
- GIVEN un filtre actif, WHEN la liste s'affiche, THEN le nombre de plats affichés est visible (ex. « 3 plats ») et se met à jour à chaque changement.

---

## 5. Management Rules

1. **Logique de combinaison** : recherche ET (catégories en OU entre elles) ET (tags en ET entre eux) ET prix. Le tri s'applique en dernier.
2. **Champs recherchés** : `name` et `description` uniquement. La catégorie n'est pas recherchée par le texte libre.
3. **Normalisation de la recherche** : insensible à la casse et aux accents ; espaces de début/fin ignorés ; la recherche est une correspondance de sous-chaîne. Plusieurs mots : *à confirmer* (proposition : chaque mot doit être présent, dans n'importe quel ordre).
4. **Déclenchement** : filtrage en temps réel à la frappe ; délai (debounce) *à confirmer*. Une saisie d'un seul caractère déclenche le filtrage *(à confirmer)*.
5. **Catégories** : issues des valeurs de `category` (Starters, Mains, Desserts) ; « All » = aucune catégorie sélectionnée (équivalent).
6. **Tags diététiques** : ensemble fermé de 3 valeurs (`vegetarian`, `vegan`, `gluten_free`). **Ils n'existent pas dans les données actuelles** : chaque plat devra être enrichi. Un plat sans information de tag est traité comme **non compatible** (principe de précaution : on ne prétend jamais qu'un plat est sûr sans donnée).
7. **Hiérarchie** : `vegan` implique `vegetarian` ; un plat vegan est retourné par le filtre Végétarien.
8. **Avertissement** : les tags sont indicatifs ; une mention du type « Vérifiez les allergènes auprès du restaurant » est affichée près des filtres *(formulation légale à confirmer)*.
9. **Prix** : bornes incluses, en euros, 2 décimales ; la borne basse par défaut = plat le moins cher du menu, la haute = plat le plus cher (aujourd'hui 5,00 € et 18,50 €, calculées dynamiquement et non codées en dur). Pas du curseur : *à confirmer* (proposition : 0,50 €).
10. **Popularité** : **aucune donnée de popularité n'existe aujourd'hui**. Source à définir *(à confirmer)* : nombre de commandes, ajouts au panier, ou flag manuel. Tant que la source n'est pas décidée, l'option de tri est masquée (R4).
11. **Tri par défaut** : ordre du menu. Départage des ex æquo : nom alphabétique.
12. **Plats dans le panier** : le panier est indépendant des filtres ; filtrer ne retire jamais un plat du panier.
13. **Persistance** : les filtres sont conservés pendant la session (ouverture/fermeture du panier ou du paiement) mais remis à zéro au rechargement *(à confirmer, URL partageable hors périmètre)*.
14. **Langue** : l'UI actuelle est en anglais (« Add to cart », « Menu »). La langue des nouveaux libellés est à aligner avec le Product Doc *(à confirmer)* ; la spec les rédige en français pour la lisibilité.

---

## 6. Edge Cases

- Si la recherche ne contient que des espaces, alors elle est traitée comme vide (menu non filtré).
- Si l'utilisateur colle un texte très long (> 100 caractères), alors il est tronqué à 100 caractères *(limite à confirmer)* sans erreur.
- Si la recherche contient des caractères spéciaux (`(`, `*`, `\`, `[`), alors ils sont traités comme du texte littéral et ne provoquent aucune erreur.
- Si l'utilisateur tape un nom avec ou sans accent (« Brûlée » / « brulee »), alors le même plat est trouvé.
- Si les filtres actifs produisent exactement un plat, alors il s'affiche normalement (pas de message particulier).
- Si l'utilisateur active des filtres qui donnent zéro résultat puis en retire un, alors la liste se met à jour immédiatement sans rechargement.
- Si la fourchette de prix est réduite à une valeur unique (min = max = 7,00 €), alors les plats exactement à 7,00 € sont affichés (Caesar Salad, Tiramisu).
- Si le curseur est réglé sur une fourchette sans plat (ex. 10,10 € – 12,90 €), alors l'état « aucun résultat » s'affiche avec le critère prix rappelé.
- Si le menu contient un plat sans tags ou sans prix valide, alors il n'apparaît jamais sous un filtre diététique et n'est pas exclu du tri (placé en fin de liste).
- Si le menu change (ajout/suppression d'un plat), alors les bornes du curseur de prix s'ajustent ; si la fourchette sélectionnée sort des nouvelles bornes, elle est ramenée dans les bornes.
- Si l'utilisateur clique plusieurs fois très vite sur une catégorie ou un tag, alors l'état final correspond au nombre de clics (pas d'état intermédiaire figé).
- Si l'utilisateur change de filtre pendant qu'un plat est ajouté au panier, alors l'ajout aboutit normalement.
- Si l'utilisateur appuie sur Échap avec le panier ouvert pendant qu'une recherche est active, alors seul le panier se ferme ; la saisie est conservée.
- Si la dernière catégorie sélectionnée est désélectionnée, alors le menu revient à « All » (toutes catégories) et non à une liste vide.
- Si le tri « popularité » est indisponible (pas de donnée), alors l'option n'est pas proposée plutôt que de trier aléatoirement.
- **Edge case à story dédiée** : accessibilité clavier et lecteur d'écran du curseur de prix et des filtres (annonce du nombre de résultats, navigation au clavier) → à créer en R2/R3 *(à confirmer)*.

---

## 7. Designs et Workflow Diagrams

- Designs / prototype : **à fournir** (aucun lien disponible).
- Éléments d'UI attendus d'après le brief : champ de recherche, boutons de catégories multi-sélection (existants à étendre), puces de tags diététiques, curseur de fourchette de prix (double poignée), sélecteur de tri, compteur de résultats, écran « aucun résultat ».
- Diagramme de flux : non nécessaire (logique de filtres simple, pas de rôles ni de permissions).

---

## 8. Tracking

*4 events maximum, noms en snake_case.*

| Event | Trigger | Propriétés clés | Métrique servie |
|---|---|---|---|
| `menu_search_submitted` | Saisie de recherche stabilisée (≥ 2 caractères, après 500 ms sans frappe) | `query_length`, `results_count` | Usage de la recherche |
| `menu_filter_applied` | Activation/modification d'une catégorie, d'un tag, du prix ou du tri | `filter_type` (category / dietary / price / sort), `value`, `results_count` | Adoption des filtres, filtres les plus utilisés |
| `menu_no_results_shown` | Affichage de l'état « aucun résultat » | `active_filters`, `query_length` | Friction : filtres qui bloquent le client |
| `menu_filters_reset` | Clic sur « Réinitialiser les filtres » | `from_no_results` (booléen) | Efficacité de l'état vide |

Le KPI « ajout au panier après usage d'un filtre » est calculé en croisant avec l'event d'ajout au panier existant *(à confirmer qu'il existe)*. Aucune donnée personnelle dans les propriétés : le texte de recherche n'est pas stocké, seulement sa longueur.

---

## 9. Rollout plan

| Phase | Audience | Timing | État de la feature |
|---|---|---|---|
| **Alpha** | Équipe interne | *à confirmer* | R1 derrière un flag, vérification des données menu |
| **Beta** | Petit pourcentage de clients *(ex. 10 %, à confirmer)* | *à confirmer* | R1 + R2 actifs, suivi de `menu_no_results_shown` |
| **Stable** | 100 % des clients | Après validation des KPI | R1 à R3 (R4 quand la source de popularité existe) |

---

## 10. Testing plan

**Flows critiques business (à tester avant chaque release)**
1. Filtrer puis ajouter un plat au panier, puis payer : le panier et le paiement ne sont pas affectés par les filtres.
2. Combinaison recherche + catégorie + prix + tri : résultats corrects (cas des acceptance criteria « Combinaison »).
3. État « aucun résultat » puis réinitialisation.

**Cœur fonctionnel** : aucun bug bloquant ; tests unitaires de la fonction de filtrage/tri (pure, testable sans UI, sur le modèle de `cartQuantity.test.js`) : casse, accents, bornes de prix incluses, union des catégories, ET des tags, départage des ex æquo.

**Events** : chacun des 4 events se déclenche une seule fois par action, avec les bonnes propriétés.

**UX** : fluidité sur mobile (curseur utilisable au doigt), pas de saut de mise en page entre résultats et état vide, navigation clavier.

---

## Points à confirmer (bloquants avant développement)

1. **Product Doc / discovery / prototype** : liens Notion à fournir, aucun contexte n'a été trouvé.
2. **Source de popularité** pour le tri (aucune donnée aujourd'hui).
3. **Données des tags diététiques** : qui les renseigne, et validation de ceux des 12 plats actuels (non déduits ici pour ne pas inventer de données alimentaires).
4. **Recherche multi-mots, debounce, pas du curseur, persistance** des filtres.
5. **Langue de l'UI** et formulation de l'avertissement allergènes.
6. **KPI cible** et seuils de succès.

## Constat sur le code existant (à titre informatif, hors périmètre de la spec)

- `Menu.jsx` : le filtre catégorie n'est pas câblé (`filteredDishes = dishes`) et la sélection est unique ; la feature la remplace par une sélection multiple.
- `App.jsx` : `removeFromCart` utilise `item.id === id`, ce qui supprime tous les autres articles au lieu de celui visé. Bug distinct à traiter séparément.
