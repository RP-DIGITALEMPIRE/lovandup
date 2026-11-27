import type { CouponCategory, CouponHotLevel, CouponTemplate } from '../types/index.js';

export interface CouponCategoryMeta {
  id: CouponCategory;
  label: string;
  shortLabel: string;
  subtitle: string;
  hex: string;
}

export const COUPON_CATEGORIES: CouponCategoryMeta[] = [
  { id: 'mignon', label: 'Coupons mignons', shortLabel: 'Mignon', subtitle: 'Tendresse & petites attentions', hex: '#5B8A72' },
  { id: 'sortie', label: 'Coupons sortie', shortLabel: 'Sortie', subtitle: 'Escapades, restos & découvertes', hex: '#4E6E8E' },
  { id: 'coquin', label: 'Coupons coquins', shortLabel: 'Coquin', subtitle: 'Complicité de 1 à 4 HOT', hex: '#C8765A' },
];

export const COUPON_CATEGORY_MAP: Record<CouponCategory, CouponCategoryMeta> = {
  mignon: COUPON_CATEGORIES[0],
  sortie: COUPON_CATEGORIES[1],
  coquin: COUPON_CATEGORIES[2],
};

export const HOT_LEVELS: { level: CouponHotLevel; label: string; hint: string }[] = [
  { level: 1, label: '1 HOT', hint: 'Taquin & doux' },
  { level: 2, label: '2 HOT', hint: 'Sensuel & joueur' },
  { level: 3, label: '3 HOT', hint: 'Intense & audacieux' },
  { level: 4, label: '4 HOT', hint: 'Carte blanche enflammée' },
];

/* ───────────────────────────────────────────────────────────────────────────
 * 1. BASE DE 500 COUPONS MIGNONS (25 bases drôles × 20 déclinaisons = 500)
 * ─────────────────────────────────────────────────────────────────────────── */
const MIGNON_BASES: { title: string; body: string; basePts: number }[] = [
  { title: 'Service royal au lit', body: 'un petit-déjeuner royal servi directement au lit', basePts: 25 },
  { title: 'Opération dos détendu', body: 'un vrai massage du dos et des épaules de 20 minutes', basePts: 25 },
  { title: 'Joker zéro vaisselle', body: 'une dispense totale de vaisselle et de rangement de cuisine', basePts: 15 },
  { title: 'Câlin anti-gravité', body: 'une séance de câlins XXL sans téléphone ni montre', basePts: 15 },
  { title: 'Chef privé du soir', body: 'un dîner maison cuisiné sur mesure selon tes envies', basePts: 30 },
  { title: 'Télécommande souveraine', body: 'le contrôle absolu du choix du film ou de la série', basePts: 10 },
  { title: 'Barista personnel', body: 'ta boisson chaude ou glacée préférée préparée à la demande', basePts: 10 },
  { title: 'Pluie de compliments', body: 'une déclaration sincère avec cinq raisons pour lesquelles je t’adore', basePts: 15 },
  { title: 'Pause pieds légers', body: 'un massage des pieds relaxant après une grosse journée', basePts: 20 },
  { title: 'Grasse matinée protégée', body: 'une matinée tranquille pendant que je gère tout le reste', basePts: 30 },
  { title: 'Playlist sur mesure', body: 'une playlist dédiée créée exprès pour ton humeur du moment', basePts: 15 },
  { title: 'Lettre d’amour papier', body: 'une vraie lettre manuscrite glissée dans ta poche ou ton sac', basePts: 20 },
  { title: 'Détente capillaire', body: 'quinze minutes de caresses dans les cheveux et massage du crâne', basePts: 20 },
  { title: 'Joker corvée express', body: 'la reprise intégrale de la corvée que tu détestes le plus', basePts: 25 },
  { title: 'Bouquet surprise', body: 'de jolies fleurs fraîches choisies rien que pour illuminer ta journée', basePts: 30 },
  { title: 'Goûter régressif', body: 'des crêpes, gaufres ou cookies chauds préparés maison', basePts: 20 },
  { title: 'Écoute 100 % VIP', body: 'trente minutes d’écoute totale et bienveillante sans aucune distraction', basePts: 15 },
  { title: 'Slow improvisé', body: 'une danse lente dans le salon sur notre chanson préférée', basePts: 10 },
  { title: 'Bain moussant palace', body: 'un bain chaud préparé avec bougies, musique douce et serviette chaude', basePts: 30 },
  { title: 'Mot doux du matin', body: 'une semaine de petits mots tendres cachés chaque matin', basePts: 35 },
  { title: 'Chauffeur particulier', body: 'un trajet aller-retour assuré en mode chauffeur privé avec ta musique', basePts: 20 },
  { title: 'Sieste en duo', body: 'une sieste complice sous un plaid douillet sans culpabilité', basePts: 15 },
  { title: 'Album souvenir express', body: 'une sélection imprimée ou montée de nos plus belles photos récentes', basePts: 35 },
  { title: 'Pause goûter boulangerie', body: 'une livraison surprise de tes pâtisseries préférées de la boulangerie', basePts: 20 },
  { title: 'Soirée cocooning zéro charge', body: 'une soirée entière où tu ne lèves pas le petit doigt', basePts: 35 },
];

const MIGNON_TWISTS: { tag: string; suffix: string; bonusPts: number }[] = [
  { tag: 'Édition express', suffix: 'dès que tu sors ce coupon de ta poche.', bonusPts: 0 },
  { tag: 'Version luxe', suffix: 'avec une attention surprise en plus pour marquer le coup.', bonusPts: 10 },
  { tag: 'Sans négociation', suffix: 'sans aucune négociation possible et avec le grand sourire.', bonusPts: 5 },
  { tag: 'Mode dimanche', suffix: 'à déguster un dimanche matin tout en douceur.', bonusPts: 5 },
  { tag: 'Anti-stress', suffix: 'spécialement pensé pour effacer la fatigue de la semaine.', bonusPts: 5 },
  { tag: 'Sous les étoiles', suffix: 'accompagné de notre playlist calme préférée en fond.', bonusPts: 5 },
  { tag: 'Bonus chocolat', suffix: 'avec un carré de ton chocolat préféré en prime.', bonusPts: 5 },
  { tag: 'Zéro écran', suffix: 'avec nos deux téléphones en mode avion du début à la fin.', bonusPts: 10 },
  { tag: 'À la bougie', suffix: 'dans une ambiance tamisée aux bougies.', bonusPts: 5 },
  { tag: 'Sourire garanti', suffix: 'livré avec un bisou sur le front et un compliment bonus.', bonusPts: 0 },
  { tag: 'Format XXL', suffix: 'en version prolongée tant que tu en as envie.', bonusPts: 10 },
  { tag: 'Spécial pluie', suffix: 'idéal pour transformer un jour gris en cocon parfait.', bonusPts: 5 },
  { tag: 'Top chrono', suffix: 'exécuté avec enthousiasme dans la journée même.', bonusPts: 5 },
  { tag: 'Touche secrète', suffix: 'agrémenté d’un petit détail secret que tu découvriras sur place.', bonusPts: 10 },
  { tag: 'Mode pyjama', suffix: 'en tenue ultra confortable et ambiance 100 % détendue.', bonusPts: 0 },
  { tag: 'Cœur fondant', suffix: 'accompagné d’un vrai merci pour tout ce que tu fais au quotidien.', bonusPts: 5 },
  { tag: 'Édition dorée', suffix: 'avec le droit de rajouter une petite exigence bonus.', bonusPts: 15 },
  { tag: 'Version matinale', suffix: 'pour démarrer la journée sur un petit nuage.', bonusPts: 5 },
  { tag: 'Version nocturne', suffix: 'pour finir la soirée en beauté avant de dormir.', bonusPts: 5 },
  { tag: 'Double dose', suffix: 'valable avec un rappel douceur le lendemain.', bonusPts: 10 },
];

export const COUPONS_MIGNONS: CouponTemplate[] = MIGNON_BASES.flatMap((base, bi) =>
  MIGNON_TWISTS.map((twist, ti) => {
    const idx = bi * MIGNON_TWISTS.length + ti + 1;
    return {
      id: `cp-mignon-${String(idx).padStart(3, '0')}`,
      category: 'mignon' as const,
      title: `${base.title} · ${twist.tag}`,
      description: `Bon pour ${base.body}, ${twist.suffix}`,
      points: base.basePts + twist.bonusPts,
    };
  }),
);

/* ───────────────────────────────────────────────────────────────────────────
 * 2. BASE DE 500 COUPONS SORTIE (25 sorties fun × 20 variantes = 500)
 * ─────────────────────────────────────────────────────────────────────────── */
const SORTIE_BASES: { title: string; body: string; basePts: number }[] = [
  { title: 'Dîner mystère en ville', body: 'un restaurant surprise que je choisis et réserve de A à Z', basePts: 45 },
  { title: 'Ciné + débrief gourmand', body: 'une séance de cinéma suivie d’un verre ou d’une glace pour débriefer', basePts: 30 },
  { title: 'Brunch royal du week-end', body: 'un brunch généreux dans une adresse que tu rêves de tester', basePts: 35 },
  { title: 'Bar à cocktails caché', body: 'une soirée dans un bar à cocktails feutré ou speakeasy', basePts: 35 },
  { title: 'Pique-nique panoramique', body: 'un pique-nique chic préparé par mes soins dans un beau parc', basePts: 30 },
  { title: 'Concert live en duo', body: 'deux places pour un concert ou une soirée jazz / acoustique', basePts: 50 },
  { title: 'Musée & café chic', body: 'une exposition culturelle suivie d’une pause pâtisserie au salon de thé', basePts: 35 },
  { title: 'Escape game complice', body: 'une mission escape game pour tester notre esprit d’équipe', basePts: 40 },
  { title: 'Soirée tapas & rires', body: 'une tournée de tapas à partager dans une ambiance chaleureuse', basePts: 35 },
  { title: 'Coucher de soleil nomade', body: 'une sortie improvisée pour admirer le coucher de soleil avec boissons fraîches', basePts: 25 },
  { title: 'Atelier créatif à deux', body: 'un atelier poterie, cuisine ou peinture en binôme', basePts: 50 },
  { title: 'Balade à vélo découverte', body: 'une virée à vélo hors des sentiers battus avec arrêt gourmand', basePts: 30 },
  { title: 'Théâtre ou stand-up', body: 'une soirée spectacle de théâtre ou comedy club pour rire aux éclats', basePts: 45 },
  { title: 'Spa & thermes en duo', body: 'une parenthèse spa, hammam ou bains chauds rien que tous les deux', basePts: 60 },
  { title: 'Chasse aux librairies', body: 'une balade en librairie où chacun offre un livre coup de cœur à l’autre', basePts: 30 },
  { title: 'Soirée rooftop', body: 'un apéro panoramique en hauteur pour refaire le monde', basePts: 40 },
  { title: 'Street-food tour', body: 'un parcours dégustation de trois adresses street-food dans un quartier', basePts: 30 },
  { title: 'Évasion bord de mer', body: 'une journée ou demi-journée iodée face à l’eau avec déjeuner sur place', basePts: 65 },
  { title: 'Rando & auberge', body: 'une belle marche en nature récompensée par un déjeuner en auberge', basePts: 45 },
  { title: 'Brocante & café terrasse', body: 'une matinée chine en brocante avec budget trésor et café en terrasse', basePts: 25 },
  { title: 'Dégustation vin & fromages', body: 'une soirée dégustation chez un caviste ou bar à vins', basePts: 45 },
  { title: 'Soirée bowling ou arcade', body: 'une revanche ludique au bowling, billard ou bar à jeux', basePts: 30 },
  { title: 'Nuit d’hôtel boutique', body: 'une escapade d’une nuit dans un hôtel cosy hors du quotidien', basePts: 75 },
  { title: 'Glacier nocturne', body: 'une balade nocturne jusqu’au meilleur glacier de la ville', basePts: 20 },
  { title: 'Marché gourmand du matin', body: 'une virée au marché pour composer notre festin du midi', basePts: 25 },
];

const SORTIE_TWISTS: { tag: string; suffix: string; bonusPts: number }[] = [
  { tag: 'Tout inclus', suffix: 'entièrement organisé et pris en charge par mes soins.', bonusPts: 10 },
  { tag: 'Tenue chic', suffix: 'avec prétexte officiel pour se mettre sur son trente-et-un.', bonusPts: 5 },
  { tag: 'Sans téléphone', suffix: 'avec nos téléphones rangés pour profiter à 100 % du moment.', bonusPts: 5 },
  { tag: 'Destination mystère', suffix: 'où tu ne découvres le lieu qu’en arrivant devant la porte.', bonusPts: 10 },
  { tag: 'Avec dessert bonus', suffix: 'prolongé par une pause sucrée où tu veux.', bonusPts: 5 },
  { tag: 'Version spontanée', suffix: 'décidé sur un coup de tête sans prise de tête.', bonusPts: 0 },
  { tag: 'Photo souvenir', suffix: 'immortalisé par une photo ajoutée à notre Storyline.', bonusPts: 0 },
  { tag: 'Retour en VTC', suffix: 'avec retour tout confort sans regarder l’heure.', bonusPts: 10 },
  { tag: 'Ambiance vacances', suffix: 'comme si on était en week-end dans une ville étrangère.', bonusPts: 5 },
  { tag: 'Choix libre', suffix: 'dans le quartier ou la ville de ton choix.', bonusPts: 5 },
  { tag: 'Pause apéro', suffix: 'précédé d’un verre complice en terrasse.', bonusPts: 5 },
  { tag: 'Édition dorée', suffix: 'avec option surprise supplémentaire en fin de sortie.', bonusPts: 15 },
  { tag: 'Mode explorateur', suffix: 'dans un endroit où nous ne sommes encore jamais allés.', bonusPts: 5 },
  { tag: 'Coucher de soleil', suffix: 'calé pile à l’heure dorée pour la plus belle lumière.', bonusPts: 5 },
  { tag: 'Zéro logistique', suffix: 'où tu n’as absolument rien à réserver ni planifier.', bonusPts: 5 },
  { tag: 'Double plaisir', suffix: 'combiné avec une balade main dans la main au retour.', bonusPts: 0 },
  { tag: 'Spécial gourmand', suffix: 'avec interdiction formelle de compter les calories.', bonusPts: 5 },
  { tag: 'Soirée prolongée', suffix: 'avec autorisation officielle de rentrer tard.', bonusPts: 5 },
  { tag: 'Esprit léger', suffix: 'avec interdiction absolue de parler boulot pendant toute la sortie.', bonusPts: 5 },
  { tag: 'VIP à deux', suffix: 'pensé rien que pour célébrer notre duo.', bonusPts: 10 },
];

export const COUPONS_SORTIE: CouponTemplate[] = SORTIE_BASES.flatMap((base, bi) =>
  SORTIE_TWISTS.map((twist, ti) => {
    const idx = bi * SORTIE_TWISTS.length + ti + 1;
    return {
      id: `cp-sortie-${String(idx).padStart(3, '0')}`,
      category: 'sortie' as const,
      title: `${base.title} · ${twist.tag}`,
      description: `Bon pour ${base.body}, ${twist.suffix}`,
      points: base.basePts + twist.bonusPts,
    };
  }),
);

/* ───────────────────────────────────────────────────────────────────────────
 * 3. BASE DE 500 COUPONS COQUINS (4 niveaux HOT × 125 coupons chacun = 500)
 *    25 bases par niveau × 5 variations = 125 par niveau → 500 au total !
 * ─────────────────────────────────────────────────────────────────────────── */
const COQUIN_BY_HOT: Record<
  CouponHotLevel,
  {
    bases: { title: string; body: string; basePts: number }[];
    twists: { tag: string; suffix: string; bonusPts: number }[];
  }
> = {
  // HOT 1 : Taquin & doux (15 à 25 pts)
  1: {
    bases: [
      { title: 'Baiser de cinéma', body: 'un baiser au ralenti digne d’une scène finale de film', basePts: 15 },
      { title: 'Chuchotement troublant', body: 'un secret complice murmuré tout près de ton oreille', basePts: 15 },
      { title: 'Regard magnétique', body: 'deux minutes les yeux dans les yeux avant le premier baiser', basePts: 15 },
      { title: 'Massage nuque velours', body: 'un massage tout en douceur de la nuque et des épaules', basePts: 20 },
      { title: 'Message brûlant en journée', body: 'un texto taquin envoyé en pleine journée pour te faire sourire', basePts: 15 },
      { title: 'Danse collé-serré', body: 'un slow très rapproché dans la pénombre du salon', basePts: 20 },
      { title: 'Couvertures partagées', body: 'une soirée blottis peau contre peau sous la couette', basePts: 20 },
      { title: 'Jeu des frissons', body: 'dix minutes de caresses légères du bout des doigts sur les bras et le dos', basePts: 20 },
      { title: 'Compliment sensuel', body: 'trois choses que je trouve irrésistibles chez toi dites à voix basse', basePts: 15 },
      { title: 'Baiser volé surprise', body: 'trois baisers volés à des moments totalement inattendus de la journée', basePts: 15 },
      { title: 'Apéro flirty', body: 'un verre à la maison où l’on se séduit comme au premier rendez-vous', basePts: 20 },
      { title: 'Baiser dans le cou', body: 'une pluie de baisers tendres dans le cou pour faire monter la température', basePts: 15 },
      { title: 'Mains baladeuses autorisées', body: 'un laisser-passer officiel pour des câlins très rapprochés sur le canapé', basePts: 15 },
      { title: 'Réveil tendre', body: 'un réveil tout en baisers et caresses avant même le café', basePts: 20 },
      { title: 'Défi sourire interdit', body: 'un jeu de séduction où le premier qui cède embrasse l’autre', basePts: 15 },
      { title: 'Soin des mains sensuel', body: 'un massage lent des mains et des poignets à l’huile parfumée', basePts: 20 },
      { title: 'Promesse du soir', body: 'un indice mystérieux glissé à midi sur ce qui t’attend ce soir', basePts: 15 },
      { title: 'Rapprochement canapé', body: 'une soirée film où le film a de grandes chances de passer au second plan', basePts: 20 },
      { title: 'Douceur au creux des reins', body: 'des caresses lentes dans le bas du dos pour te détendre complètement', basePts: 20 },
      { title: 'Baiser chrono 60 secondes', body: 'un baiser ininterrompu d’au moins une minute entière', basePts: 15 },
      { title: 'Séduction express', body: 'dix minutes où je fais tout pour te faire rougir avec élégance', basePts: 15 },
      { title: 'Ambiance bougies', body: 'une chambre préparée aux bougies et musique sensuelle', basePts: 20 },
      { title: 'Câlin matinal prolongé', body: 'quinze minutes de plus sous la couette rien que pour nous', basePts: 20 },
      { title: 'Dégustation complice', body: 'des fraises ou du chocolat partagés de manière très gourmande', basePts: 20 },
      { title: 'Geste aimanté', body: 'une soirée où je ne te lâche pas d’une semelle avec tendresse', basePts: 15 },
    ],
    twists: [
      { tag: 'Douceur', suffix: 'tout en lenteur et en délicatesse.', bonusPts: 0 },
      { tag: 'À la bougie', suffix: 'dans une lumière tamisée ultra complice.', bonusPts: 5 },
      { tag: 'Surprise', suffix: 'déclenché au moment où tu t’y attends le moins.', bonusPts: 5 },
      { tag: 'Sans hâte', suffix: 'en prenant tout notre temps sans regarder l’heure.', bonusPts: 5 },
      { tag: 'Spécial frissons', suffix: 'avec une playlist sensuelle choisie exprès.', bonusPts: 5 },
    ],
  },

  // HOT 2 : Sensuel & joueur (30 à 45 pts)
  2: {
    bases: [
      { title: 'Massage à l’huile tiède', body: 'un massage complet du corps à l’huile parfumée de 30 minutes', basePts: 35 },
      { title: 'Douche en duo', body: 'une douche chaude et complice partagée sans se presser', basePts: 30 },
      { title: 'Bain moussant sensuel', body: 'un bain chaud à deux aux bougies avec verre à portée de main', basePts: 35 },
      { title: 'Code vestimentaire surprise', body: 'le choix de la tenue dans laquelle tu as envie de me voir ce soir', basePts: 35 },
      { title: 'Jeu du bandeau', body: 'un moment sensoriel les yeux bandés guidé par les parfums et les caresses', basePts: 35 },
      { title: 'Chaud-froid joueur', body: 'un jeu sensoriel mêlant chaleur des mains et souffle léger', basePts: 30 },
      { title: 'Striptease malicieux', body: 'un déshabillage lent et joueur sur la chanson de ton choix', basePts: 40 },
      { title: 'Dîner très rapproché', body: 'un apéro dînatoire à la maison où l’on se nourrit l’un l’autre', basePts: 30 },
      { title: 'Vingt minutes de prélude', body: 'un long moment de caresses et baisers où la précipitation est interdite', basePts: 35 },
      { title: 'Quiz des envies', body: 'un échange complice où chacun révèle trois envies secrètes à tester', basePts: 30 },
      { title: 'Rendez-vous d’inconnus', body: 'un jeu de rôle léger où l’on se séduit au bar comme si on ne se connaissait pas', basePts: 35 },
      { title: 'Plume & frissons', body: 'un parcours de caresses ultra légères de la tête aux pieds', basePts: 30 },
      { title: 'Photo complice privée', body: 'une photo glamour et élégante envoyée rien que pour tes yeux', basePts: 35 },
      { title: 'Nuit sans pyjama', body: 'une soirée peau contre peau sous des draps tout frais', basePts: 30 },
      { title: 'Règle du silence', body: 'quinze minutes de séduction uniquement par les gestes et les regards', basePts: 35 },
      { title: 'Dégustation les yeux fermés', body: 'une dégustation gourmande et sensuelle les yeux fermés', basePts: 35 },
      { title: 'Massage des jambes & hanches', body: 'un massage lent et enveloppant pour faire monter le désir', basePts: 35 },
      { title: 'Action ou désir', body: 'une partie de défis sensuels choisis sur mesure pour nous deux', basePts: 35 },
      { title: 'Sieste coquine', body: 'une sieste de l’après-midi qui ne sert pas vraiment à dormir', basePts: 35 },
      { title: 'Baisers cartographie', body: 'une exploration lente de chaque zone qui te fait frissonner', basePts: 35 },
      { title: 'Ambiance hôtel à la maison', body: 'la chambre transformée en suite romantique avec bougies et musique', basePts: 40 },
      { title: 'Gage sensuel', body: 'un jeu de société à deux où chaque manche gagnée offre un gage tendre', basePts: 30 },
      { title: 'Réveil très complice', body: 'une matinée dédiée au plaisir avant même de sortir du lit', basePts: 35 },
      { title: 'Danse privée', body: 'une danse sensuelle improvisée rien que pour toi', basePts: 35 },
      { title: 'Murmures & promesses', body: 'une séance de baisers guidée par tes envies chuchotées à l’oreille', basePts: 35 },
    ],
    twists: [
      { tag: 'Sensuel', suffix: 'en prenant le temps de savourer chaque seconde.', bonusPts: 0 },
      { tag: 'Tamisé', suffix: 'éclairé uniquement à la lueur des bougies.', bonusPts: 5 },
      { tag: 'Joueur', suffix: 'avec une touche d’humour et de complicité.', bonusPts: 0 },
      { tag: 'Prolongé', suffix: 'sans aucune limite de durée pour le reste de la soirée.', bonusPts: 5 },
      { tag: 'Sur mesure', suffix: 'où tu décides du rythme du début à la fin.', bonusPts: 5 },
    ],
  },

  // HOT 3 : Intense & audacieux (50 à 70 pts)
  3: {
    bases: [
      { title: 'Soirée aux commandes', body: 'une soirée où tu prends entièrement les commandes de nos envies', basePts: 55 },
      { title: 'Massage intégral sans tabou', body: 'un long massage intégral à l’huile chaude qui ne s’arrête pas aux épaules', basePts: 55 },
      { title: 'Scénario sur mesure', body: 'un jeu de rôle passionné imaginé ensemble pour casser la routine', basePts: 55 },
      { title: 'Défi des cinq sens', body: 'un rituel intense mêlant bandeau, textures, chaleur et murmures', basePts: 55 },
      { title: 'Réveil enflammé', body: 'un réveil passionné pour démarrer la journée en pleine énergie', basePts: 50 },
      { title: 'Parenthèse en plein jour', body: 'une pause passionnée en pleine après-midi loin du quotidien', basePts: 55 },
      { title: 'Lieu inhabituel à la maison', body: 'un moment intense dans une autre pièce que la chambre', basePts: 55 },
      { title: 'Nuit d’hôtel incognito', body: 'une escapade secrète d’une nuit rien que pour se retrouver', basePts: 65 },
      { title: 'Règle du « oui »', body: 'une soirée où chacune de tes envies bienveillantes obtient un oui enthousiaste', basePts: 60 },
      { title: 'Séquence lenteur extrême', body: 'une montée du désir ultra lente où chaque geste compte double', basePts: 55 },
      { title: 'Tenue de rêve', body: 'une surprise vestimentaire audacieuse préparée rien que pour toi', basePts: 55 },
      { title: 'Menu 3 désirs', body: 'trois envies au choix réalisées dans la même soirée', basePts: 60 },
      { title: 'Bain nocturne enflammé', body: 'un moment brûlant dans le bain ou sous la douche à la bougie', basePts: 55 },
      { title: 'Chuchotements audacieux', body: 'le partage sans filtre d’un fantasme doux à explorer ensemble', basePts: 50 },
      { title: 'Rendez-vous secret', body: 'un rendez-vous donné par message avec dress code et fin de soirée brûlante', basePts: 60 },
      { title: 'Jeu du meneur', body: 'trente minutes où l’un guide l’autre uniquement à la voix', basePts: 55 },
      { title: 'Duo miroir', body: 'une séance de séduction lente et assumée face au miroir', basePts: 55 },
      { title: 'Pause coupe-circuit', body: 'tout arrêter sur-le-champ pour une parenthèse passionnée', basePts: 55 },
      { title: 'Soirée champagne & satin', body: 'une soirée luxueuse, bulles fraîches et rapprochement garanti', basePts: 60 },
      { title: 'Défi sans les mains', body: 'dix minutes de jeu sensuel où seuls les baisers sont autorisés', basePts: 50 },
      { title: 'Inversion des rôles', body: 'une soirée où l’on inverse nos habitudes pour se surprendre', basePts: 55 },
      { title: 'Nuit blanche complice', body: 'une soirée sans réveil le lendemain consacrée à notre désir', basePts: 60 },
      { title: 'Exploration nouvelle', body: 'une nouveauté complice choisie ensemble pour pimenter nos retrouvailles', basePts: 60 },
      { title: 'Rappel du matin', body: 'une double session : soirée passionnée et rappel doux au réveil', basePts: 65 },
      { title: 'Atmosphère ciné-noir', body: 'une mise en scène élégante et magnétique façon film culte', basePts: 55 },
    ],
    twists: [
      { tag: 'Intense', suffix: 'avec une intensité assumée du début à la fin.', bonusPts: 5 },
      { tag: 'Complice', suffix: 'toujours dans l’écoute, le jeu et le plaisir partagé.', bonusPts: 0 },
      { tag: 'Audacieux', suffix: 'pour sortir franchement de notre zone de confort habituelle.', bonusPts: 5 },
      { tag: 'Sans filtre', suffix: 'en laissant libre cours à nos envies du moment.', bonusPts: 5 },
      { tag: 'Prolongé', suffix: 'avec interdiction de regarder l’horloge avant demain.', bonusPts: 5 },
    ],
  },

  // HOT 4 : Carte blanche enflammée (75 à 100 pts)
  4: {
    bases: [
      { title: 'Carte blanche absolue', body: 'une soirée carte blanche où tu imagines le programme de A à Z', basePts: 85 },
      { title: 'Week-end 100 % passion', body: 'un week-end en amoureux dédié à la déconnexion et au désir', basePts: 95 },
      { title: 'Fantasme réalisé', body: 'la réalisation complice d’une envie secrète dont on rêve depuis longtemps', basePts: 90 },
      { title: 'Nuit royale sans limite', body: 'une nuit entière dédiée à ton plaisir sans aucune contrainte', basePts: 85 },
      { title: 'Suite privée & champagne', body: 'une nuit en suite avec jacuzzi ou baignoire îlot rien que pour nous', basePts: 95 },
      { title: 'Marathon de séduction', body: 'une journée entière de tension douce qui culmine en soirée', basePts: 85 },
      { title: 'Pouvoir absolu du soir', body: 'les pleins pouvoirs sur le rythme, l’ambiance et chaque détail de la nuit', basePts: 85 },
      { title: 'Boîte à désirs', body: 'un tirage de cinq envies audacieuses à enchaîner sur le week-end', basePts: 80 },
      { title: 'Échappée secrète', body: 'une fugue imprévue hors de la ville pour une nuit inoubliable', basePts: 90 },
      { title: 'Rituel sensoriel complet', body: 'un parcours complet huile chaude, bandeau, musique et passion', basePts: 80 },
      { title: 'Scénario grand format', body: 'une soirée jeu de rôle préparée avec soin de l’apéro jusqu’à l’aube', basePts: 85 },
      { title: 'Trois vœux brûlants', body: 'trois vœux sensuels exaucés dans la même semaine sans condition', basePts: 85 },
      { title: 'Journée sous la couette', body: 'une journée entière sans sortir du lit avec repas livrés à la porte', basePts: 80 },
      { title: 'Nuit d’exception', body: 'une soirée de gala privée à deux qui se termine en feu d’artifice', basePts: 85 },
      { title: 'Défi haute tension', body: 'une soirée de défis progressifs du niveau 1 jusqu’au niveau 4', basePts: 80 },
      { title: 'Rêve sur mesure', body: 'la mise en scène fidèle de ton scénario préféré en toute complicité', basePts: 90 },
      { title: 'Immersion spa privé', body: 'une privatisation bien-être & nuit passionnée rien que tous les deux', basePts: 95 },
      { title: 'Double nuit magique', body: 'deux soirées consécutives où la routine est strictement bannie', basePts: 90 },
      { title: 'Surprise intégrale', body: 'une soirée mystère enflammée dont je garde chaque détail secret', basePts: 85 },
      { title: 'L’ultime joker désir', body: 'un joker utilisable à tout moment pour une parenthèse passionnée', basePts: 80 },
      { title: 'Festival des sens', body: 'une nuit d’exploration lente, intense et mémorable', basePts: 85 },
      { title: 'Célébration corps & cœur', body: 'un hommage total à notre alchimie de l’apéro au petit matin', basePts: 85 },
      { title: 'Rendez-vous interdit', body: 'un jeu de séduction palpitant du premier regard jusqu’au dernier baiser', basePts: 80 },
      { title: 'Édition prestige', body: 'une soirée d’exception mêlant luxe, surprise et désir assumé', basePts: 90 },
      { title: 'Grand chelem coquin', body: 'la combinaison libre de trois de tes coupons préférés réunis en une nuit', basePts: 95 },
    ],
    twists: [
      { tag: 'Prestige', suffix: 'avec chaque détail soigné pour un souvenir inoubliable.', bonusPts: 5 },
      { tag: 'Sans limite', suffix: 'sans montre, sans téléphone et sans aucune interruption.', bonusPts: 5 },
      { tag: 'Haute flamme', suffix: 'pensé pour faire monter la température au maximum.', bonusPts: 5 },
      { tag: 'VIP', suffix: 'avec une surprise bonus préparée en secret pour toi.', bonusPts: 5 },
      { tag: 'Absolu', suffix: 'validé d’avance avec un grand sourire complice.', bonusPts: 0 },
    ],
  },
};

export const COUPONS_COQUINS: CouponTemplate[] = ([1, 2, 3, 4] as CouponHotLevel[]).flatMap((hotLevel) => {
  const bucket = COQUIN_BY_HOT[hotLevel];
  return bucket.bases.flatMap((base, bi) =>
    bucket.twists.map((twist, ti) => {
      const localIdx = (hotLevel - 1) * 125 + bi * bucket.twists.length + ti + 1;
      return {
        id: `cp-coquin-${String(localIdx).padStart(3, '0')}`,
        category: 'coquin' as const,
        hotLevel,
        title: `${base.title} · ${twist.tag}`,
        description: `Bon pour ${base.body}, ${twist.suffix}`,
        points: Math.min(100, base.basePts + twist.bonusPts),
      };
    }),
  );
});

export const ALL_COUPONS: CouponTemplate[] = [
  ...COUPONS_MIGNONS,
  ...COUPONS_SORTIE,
  ...COUPONS_COQUINS,
];

export function getCouponsForCategory(category: CouponCategory, hotLevel?: CouponHotLevel | 'all'): CouponTemplate[] {
  if (category === 'mignon') return COUPONS_MIGNONS;
  if (category === 'sortie') return COUPONS_SORTIE;
  if (hotLevel && hotLevel !== 'all') {
    return COUPONS_COQUINS.filter((c) => c.hotLevel === hotLevel);
  }
  return COUPONS_COQUINS;
}
