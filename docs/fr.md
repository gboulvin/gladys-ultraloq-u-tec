# Ultraloq (U-tec)

Pilotez et surveillez vos serrures connectées Ultraloq via le cloud U-tec.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Ultraloq (U-tec)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Cette intégration utilise le **cloud U-tec** (pas de connexion locale). Il faut une application sur le portail développeur U-tec.

1. Saisissez l'**identifiant client** et le **secret client** de votre application, puis enregistrez.
2. Cliquez sur **Connecter** dans le champ _Compte U-tec_ et identifiez-vous avec votre compte U-tec.
3. Ouvrez l'onglet **Découverte** : vos serrures apparaissent, ajoutez-les.

L'_intervalle de rafraîchissement_ règle la fréquence de lecture des serrures (60 s minimum). Le bouton _Tester la connexion U-tec_ vérifie le compte.

Chaque serrure a une fonction **Verrou** (verrouillée / déverrouillée, pilotable) et une fonction **Batterie** (%).

## Scènes et tableaux de bord

**Déclencheurs** : _État de la serrure modifié_ (verrouillée, déverrouillée ou bloquée, filtrable par serrure et par état) et _Serrure hors ligne_. Ils partent quand une lecture constate un changement, donc avec un délai pouvant atteindre l'intervalle de rafraîchissement ; les commandes envoyées depuis Gladys ne déclenchent rien.

**Actions** : _Verrouiller une porte_, _Déverrouiller une porte_ et _Rafraîchir les serrures_.

**Widget** _Serrures_ : l'état de chaque serrure, un bouton _Verrouiller_ par serrure et un bouton de rafraîchissement. Le déverrouillage n'est pas proposé sur le tableau de bord.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-ultraloq-u-tec/issues).
