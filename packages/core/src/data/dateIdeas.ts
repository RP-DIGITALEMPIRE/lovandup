import type { Ambiance, Budget, DateIdea, Duration } from '../types/index.js';

export const BUDGETS: Budget[] = ['€', '€€', '€€€'];
export const AMBIANCES: { id: Ambiance }[] = [
  { id: 'Cocooning' },
  { id: 'Insolite' },
  { id: 'Gastronomie' },
  { id: 'Aventure' },
  { id: 'Culture' },
];
export const DURATIONS: Duration[] = ['1h', 'Soirée', 'Week-end'];

export const DATE_IDEAS: DateIdea[] = [
  // Cocooning
  { id: 'c1', emoji: 'Cocooning', budget: '€', ambiance: 'Cocooning', duration: 'Soirée', title: 'Soirée cabane dans le salon', description: 'Draps, guirlande lumineuse, coussins : construisez une cabane et regardez le film préféré de l’un·e de vous sans révéler lequel.', troupleTip: 'Chacun·e apporte un snack mystère, dégustation à l’aveugle.' },
  { id: 'c2', emoji: 'Cocooning', budget: '€', ambiance: 'Cocooning', duration: '1h', title: 'Crêpes à garniture secrète', description: 'Chacun·e prépare une garniture en cachette. Les autres doivent deviner les ingrédients.', troupleTip: 'Trois garnitures, un vote final, le perdant fait la vaisselle.' },
  { id: 'c3', emoji: 'Cocooning', budget: '€', ambiance: 'Cocooning', duration: '1h', title: 'Lecture à voix haute sous le plaid', description: 'Un roman court, un chapitre chacun·e, thé brûlant et téléphones dans une autre pièce.' },
  { id: 'c4', emoji: 'Cocooning', budget: '€€', ambiance: 'Cocooning', duration: 'Soirée', title: 'Dîner « pays tiré au sort »', description: 'Tirez un pays au hasard, faites les courses ensemble et cuisinez un plat typique avec la musique locale.', troupleTip: 'Entrée, plat, dessert : un pays par personne.' },
  { id: 'c5', emoji: 'Cocooning', budget: '€€', ambiance: 'Cocooning', duration: 'Week-end', title: 'Gîte sans écran', description: 'Un gîte à moins d’1h de chez vous. Téléphones dans une boîte à l’arrivée, jeux de cartes et longues siestes.' },
  { id: 'c6', emoji: 'Cocooning', budget: '€€€', ambiance: 'Cocooning', duration: 'Week-end', title: 'Spa nordique & nuit en cabane', description: 'Bain chaud en plein air, sauna, puis une nuit dans une cabane perchée avec petit-déj livré.', troupleTip: 'Réservez une cabane familiale : souvent le même prix pour 3.' },
  { id: 'c7', emoji: 'Cocooning', budget: '€€€', ambiance: 'Cocooning', duration: 'Soirée', title: 'Chef à domicile', description: 'Un·e chef vient cuisiner chez vous. Vous dressez la table, il/elle s’occupe du reste — même de la vaisselle.' },

  // Insolite
  { id: 'i1', emoji: 'Insolite', budget: '€', ambiance: 'Insolite', duration: '1h', title: 'Safari photo à thème absurde', description: 'Thème imposé (« quelque chose de jaune et mélancolique ») : 10 photos chacun·e dans le quartier, puis vote.', troupleTip: 'Un thème différent par personne, les autres devinent.' },
  { id: 'i2', emoji: 'Insolite', budget: '€', ambiance: 'Insolite', duration: 'Soirée', title: 'Dîner 100 % produits inconnus', description: 'Épicerie du monde : n’achetez que des produits dont vous ignorez le nom, puis improvisez un repas.' },
  { id: 'i3', emoji: 'Insolite', budget: '€€', ambiance: 'Insolite', duration: '1h', title: 'Escape game', description: 'Choisissez un scénario que personne n’a envie de faire au départ. Débrief obligatoire autour d’un verre.', troupleTip: 'Idéal à 3 : chacun·e son rôle (fouilleur, logicien, chef d’orchestre).' },
  { id: 'i4', emoji: 'Insolite', budget: '€€', ambiance: 'Insolite', duration: 'Soirée', title: 'Cours d’impro découverte', description: 'Un atelier d’improvisation théâtrale pour débutants : fous rires et lâcher-prise garantis.' },
  { id: 'i5', emoji: 'Insolite', budget: '€€€', ambiance: 'Insolite', duration: 'Soirée', title: 'Dîner dans le noir', description: 'Un repas entièrement à l’aveugle, servi par des personnes non-voyantes. Les sens en éveil.' },
  { id: 'i6', emoji: 'Insolite', budget: '€€€', ambiance: 'Insolite', duration: 'Week-end', title: 'Nuit dans une bulle transparente', description: 'Une bulle au milieu des arbres pour dormir sous les étoiles, sans moustiques.' },
  { id: 'i7', emoji: 'Insolite', budget: '€€', ambiance: 'Insolite', duration: 'Week-end', title: 'Train vers une gare au hasard', description: 'Tirez une destination à moins de 2h de train, réservez sans chercher sur Internet, improvisez sur place.' },

  // Gastronomie
  { id: 'g1', emoji: 'Gastronomie', budget: '€', ambiance: 'Gastronomie', duration: '1h', title: 'Dégustation à l’aveugle', description: '5 fromages (ou fruits, ou chocolats noirs) du marché, yeux bandés, carnet de notes très sérieux.' },
  { id: 'g2', emoji: 'Gastronomie', budget: '€', ambiance: 'Gastronomie', duration: 'Soirée', title: 'Battle de street-food', description: 'Chacun·e ramène un plat d’un food-truck différent. Notation à l’aveugle sur 20.', troupleTip: 'Trois plats, trois juges : le jury parfait.' },
  { id: 'g3', emoji: 'Gastronomie', budget: '€€', ambiance: 'Gastronomie', duration: '1h', title: 'Tournée des boulangeries', description: 'Trois boulangeries, la même viennoiserie, un classement officiel avec diplôme imprimé.' },
  { id: 'g4', emoji: 'Gastronomie', budget: '€€', ambiance: 'Gastronomie', duration: 'Soirée', title: 'Cours de cuisine à deux mains', description: 'Gyozas, pâtes fraîches ou curry thaï : un atelier où vous cuisinez en binôme.', troupleTip: 'Prenez un atelier en petit groupe : un plat chacun·e.' },
  { id: 'g5', emoji: 'Gastronomie', budget: '€€€', ambiance: 'Gastronomie', duration: 'Soirée', title: 'Comptoir face au chef', description: 'Menu dégustation assis au comptoir de la cuisine ouverte : le spectacle est dans l’assiette.' },
  { id: 'g6', emoji: 'Gastronomie', budget: '€€', ambiance: 'Gastronomie', duration: 'Week-end', title: 'Route des producteurs', description: 'Un week-end de ferme en ferme : fromager, maraîcher, brasseur. Panier rempli au retour.' },
  { id: 'g7', emoji: 'Gastronomie', budget: '€€€', ambiance: 'Gastronomie', duration: 'Week-end', title: 'Week-end dans les vignes', description: 'Nuit dans un domaine, balade dans les vignes et atelier d’assemblage où vous créez votre cuvée.' },

  // Aventure
  { id: 'a1', emoji: 'Aventure', budget: '€', ambiance: 'Aventure', duration: '1h', title: 'Course d’orientation improvisée', description: 'Point de départ commun, point d’arrivée secret, une boussole et une carte papier. Premier arrivé choisit le dessert.' },
  { id: 'a2', emoji: 'Aventure', budget: '€', ambiance: 'Aventure', duration: 'Soirée', title: 'Pique-nique au coucher du soleil', description: 'Repérez le point le plus haut accessible autour de chez vous et montez-y avec un pique-nique simple.' },
  { id: 'a3', emoji: 'Aventure', budget: '€€', ambiance: 'Aventure', duration: '1h', title: 'Initiation à l’escalade', description: 'Une séance de bloc en salle : on s’encourage, on rate, on recommence.', troupleTip: 'Système de défis : chacun·e invente une voie pour les deux autres.' },
  { id: 'a4', emoji: 'Aventure', budget: '€€', ambiance: 'Aventure', duration: 'Soirée', title: 'Randonnée frontale nocturne', description: 'Une boucle de 6 km à la lampe frontale, pause chocolat chaud au sommet.' },
  { id: 'a5', emoji: 'Aventure', budget: '€€', ambiance: 'Aventure', duration: 'Week-end', title: 'Micro-aventure bivouac', description: 'Train + 2h de marche + une nuit sous tente. Le dépaysement à 1h de chez vous.' },
  { id: 'a6', emoji: 'Aventure', budget: '€€€', ambiance: 'Aventure', duration: '1h', title: 'Baptême de parapente', description: 'Un vol biplace au-dessus des montagnes : l’adrénaline à partager.' },
  { id: 'a7', emoji: 'Aventure', budget: '€€€', ambiance: 'Aventure', duration: 'Week-end', title: 'Descente en canoë sur 2 jours', description: 'Rivière, bivouac sur une plage de galets, feu de camp. Équipement fourni.', troupleTip: 'Canoë 3 places : rotation du capitaine toutes les heures.' },

  // Culture
  { id: 'k1', emoji: 'Culture', budget: '€', ambiance: 'Culture', duration: '1h', title: 'Musée en mode cambriolage', description: 'Chacun·e choisit l’œuvre qu’il/elle « volerait » et doit défendre son choix en 1 minute.', troupleTip: 'Les deux autres jouent les juges d’instruction.' },
  { id: 'k2', emoji: 'Culture', budget: '€', ambiance: 'Culture', duration: 'Soirée', title: 'Ciné-club maison à thème', description: 'Un réalisateur, deux films, un débat avec fiches de critique notées.' },
  { id: 'k3', emoji: 'Culture', budget: '€', ambiance: 'Culture', duration: 'Week-end', title: 'Week-end brocante & bouquinistes', description: 'Budget de 10 € chacun·e pour trouver le livre le plus improbable à offrir à l’autre.' },
  { id: 'k4', emoji: 'Culture', budget: '€€', ambiance: 'Culture', duration: '1h', title: 'Atelier poterie découverte', description: 'Tournage d’argile pour débutants : vos bols ratés deviendront des souvenirs.' },
  { id: 'k5', emoji: 'Culture', budget: '€€', ambiance: 'Culture', duration: 'Soirée', title: 'Concert d’un groupe inconnu', description: 'Ouvrez l’agenda local, choisissez un concert au hasard sous 20 €, et laissez-vous surprendre.' },
  { id: 'k6', emoji: 'Culture', budget: '€€€', ambiance: 'Culture', duration: 'Soirée', title: 'Opéra ou ballet en dernière minute', description: 'Places de dernière minute, tenue un peu chic, et entracte au bar du théâtre.' },
  { id: 'k7', emoji: 'Culture', budget: '€€€', ambiance: 'Culture', duration: 'Week-end', title: 'City-break architecture', description: 'Une ville européenne choisie pour son architecture, avec un parcours que chacun·e prépare à tour de rôle.' },
];
