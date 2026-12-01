# Space Storm — Shoot'em up (Projet Master IA, Steering Behaviors)
Pour ce projet, je voulais faire un vrai petit jeu, pas seulement une démo des algorithmes vus en cours. Je me suis surtout inspiré des shoot'em up japonais de type bullet hell, en particulier de Touhou

## SHOOT'EM UP

L'idée principale, c'est que chaque ennemi a son propre steering behavior. Les éclaireurs suivent un chemin (Path following), les kamikazes foncent là où le joueur va être (Pursuit), l'essaim se déplace en groupe (Flocking), les canonnières rejoignent leur poste (Arrive), les gardiens se placent entre le joueur et le boss (Interpose), et le boss change de comportement selon sa vie (Action selection). En plus, un algorithme génétique fait évoluer l'essaim d'une vague à l'autre, et un Mode IA permet de regarder le vaisseau apprendre à jouer tout seul.

<img width="1112" height="956" alt="{09531BD7-FA78-46E7-8139-25DFB5E0F033}" src="https://github.com/user-attachments/assets/99c7230e-16a7-4f9b-a4a6-b48db046731c" />

<img width="1108" height="946" alt="{AC60087E-99BA-457E-B9CB-54E58F727BA1}" src="https://github.com/user-attachments/assets/eff36859-6535-4e57-872b-7691b987cbd6" />

## Serpent Arrival

On guide un serpent-vaisseau à la souris : sa tête arrive sur le réticule et freine en douceur, et chaque anneau du corps fait la même chose derrière l'anneau précédent, ce qui donne ce mouvement fluide de serpent. Chaque cristal d'énergie rapporte 1 point et ajoute un anneau. Le jeu compte 10 niveaux : d'abord des astéroïdes fixes, puis des astéroïdes qui bougent (Wander + Containment), et à partir du niveau 4 un serpent amiral qui nous chasse (Seek + Obstacle avoidance). Si on lui survit 10 secondes, un jeton doré apparaît, et il suffit de l'attraper pour détruire le boss (+5 points à chaque fois). On a 3 vies, et il ne faut toucher ni les astéroïdes ni la tête du boss.


<img width="1627" height="948" alt="{BBC431DB-895F-4634-9170-6A04E8C67E29}" src="https://github.com/user-attachments/assets/f23bfea9-cd75-4f8a-87b5-b2610bebb56c" />


## Crédits

Voir **[CREDITS.md](CREDITS.md)** : thème graphique et musique de **Luis Zuno (Ansimuz)** (CC0), projectiles ennemis de **FoX71** (crédit demandé par l'auteur), modèle théorique de Craig W. Reynolds (GDC 1999).
