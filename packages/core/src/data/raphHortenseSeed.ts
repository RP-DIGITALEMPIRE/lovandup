import type {
  AppState,
  CustomEventCategory,
  MemberId,
  MoodCheckin,
  MoodEntry,
  PlannedEvent,
  QuizQuestion,
  SpaceRecord,
  StoryEvent,
} from '../types/index.js';
import { computeScoresFromCheckin } from './moodAxes.js';
import { addDays, todayISO } from '../lib/utils.js';

export const RH_SPACE_ID = 'space-raphael-hortense';
export const RH_INVITE_CODE = 'RH2026';
export const RH_ENRICH_FLAG = 'lovandup_rh_history_seeded_v1';
export const RH_EVENTS_50_FLAG = 'lovandup_rh_events_50_seeded_v1';

export const RAPH_HORTENSE_CUSTOM_CATEGORIES: CustomEventCategory[] = [
  { name: 'Gastronomie', color: '#C8765A' },
  { name: 'Culture & Concerts', color: '#7A5E8A' },
  { name: 'Nature & Rando', color: '#5B8A72' },
];

const RAPH_PATTERN: MoodCheckin[] = [
  { somatic: 5, cognitive: 4, emotional: 'serein', relational: 5, need: 'savoure' },
  { somatic: 3, cognitive: 2, emotional: 'stresse', relational: 3, need: 'calme' },
  { somatic: 2, cognitive: 1, emotional: 'irritable', relational: 3, need: 'reconfort' },
  { somatic: 4, cognitive: 3, emotional: 'neutre', relational: 4, need: 'legerete' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 6, need: 'tendresse' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'savoure' },
  { somatic: 5, cognitive: 4, emotional: 'serein', relational: 5, need: 'tendresse' },
  { somatic: 3, cognitive: 4, emotional: 'neutre', relational: 4, need: 'legerete' },
  { somatic: 2, cognitive: 1, emotional: 'stresse', relational: 2, need: 'reconfort' },
  { somatic: 3, cognitive: 3, emotional: 'triste', relational: 3, need: 'reconfort' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 5, need: 'tendresse' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'legerete' },
  { somatic: 5, cognitive: 4, emotional: 'serein', relational: 5, need: 'savoure' },
  { somatic: 3, cognitive: 2, emotional: 'stresse', relational: 3, need: 'calme' },
  { somatic: 4, cognitive: 4, emotional: 'neutre', relational: 4, need: 'tendresse' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 6, need: 'savoure' },
  { somatic: 3, cognitive: 3, emotional: 'irritable', relational: 3, need: 'calme' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 5, need: 'legerete' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'tendresse' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 5, need: 'savoure' },
];

const HORTENSE_PATTERN: MoodCheckin[] = [
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 6, need: 'tendresse' },
  { somatic: 4, cognitive: 4, emotional: 'neutre', relational: 4, need: 'legerete' },
  { somatic: 2, cognitive: 2, emotional: 'stresse', relational: 3, need: 'reconfort' },
  { somatic: 4, cognitive: 4, emotional: 'serein', relational: 5, need: 'tendresse' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'savoure' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'legerete' },
  { somatic: 5, cognitive: 4, emotional: 'serein', relational: 5, need: 'tendresse' },
  { somatic: 3, cognitive: 2, emotional: 'stresse', relational: 3, need: 'calme' },
  { somatic: 3, cognitive: 3, emotional: 'triste', relational: 3, need: 'reconfort' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 5, need: 'tendresse' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 6, need: 'savoure' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'legerete' },
  { somatic: 4, cognitive: 4, emotional: 'neutre', relational: 4, need: 'calme' },
  { somatic: 3, cognitive: 2, emotional: 'stresse', relational: 3, need: 'reconfort' },
  { somatic: 5, cognitive: 4, emotional: 'serein', relational: 5, need: 'tendresse' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'savoure' },
  { somatic: 4, cognitive: 3, emotional: 'neutre', relational: 4, need: 'legerete' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 6, need: 'tendresse' },
  { somatic: 5, cognitive: 5, emotional: 'serein', relational: 6, need: 'savoure' },
  { somatic: 6, cognitive: 6, emotional: 'serein', relational: 6, need: 'tendresse' },
];

/** Génère 20 jours d'historique météo complet (5 axes) pour Raphaël & Hortense. */
export function buildRaphHortenseMoods(
  raphId: MemberId = 'alex',
  hortenseId: MemberId = 'sam',
  today = todayISO(),
): MoodEntry[] {
  const entries: MoodEntry[] = [];
  for (let i = 0; i < RAPH_PATTERN.length; i++) {
    // De J-20 jusqu'à J-1 (laisse J-0 libre pour permettre de voter aujourd'hui ou conserver le vote existant)
    const offset = -(RAPH_PATTERN.length - i);
    const date = addDays(today, offset);

    const rCheck = RAPH_PATTERN[i];
    const rScores = computeScoresFromCheckin(rCheck);
    entries.push({ date, memberId: raphId, ...rScores, checkin: rCheck });

    const hCheck = HORTENSE_PATTERN[i];
    const hScores = computeScoresFromCheckin(hCheck);
    entries.push({ date, memberId: hortenseId, ...hScores, checkin: hCheck });
  }
  return entries;
}

export function buildRaphHortenseEvents(today = todayISO()): StoryEvent[] {
  return [
    {
      id: 'rh-ev-01',
      title: 'Notre premier dîner improvisé',
      date: addDays(today, -910),
      category: 'Première fois',
      description: 'Trois heures à refaire le monde sans voir le temps passer, bougie presque consumée.',
      location: { place: 'Bistrot du Marais', city: 'Paris', country: 'France', lat: 48.8575, lng: 2.3584 },
    },
    {
      id: 'rh-ev-02',
      title: 'Première balade nocturne sur les quais',
      date: addDays(today, -895),
      category: 'Première fois',
      description: 'Deux cafés à emporter et une marche de minuit entre Notre-Dame et le Pont des Arts.',
      location: { place: 'Quai de Conti', city: 'Paris', country: 'France', lat: 48.8576, lng: 2.3375 },
    },
    {
      id: 'rh-ev-03',
      title: 'Exposition impressionniste sous la pluie',
      date: addDays(today, -875),
      category: 'Culture & Concerts',
      description: 'Refugiés de l’averse devant Monet, puis chocolat chaud en débattant de nos toiles préférées.',
      location: { place: 'Musée d’Orsay', city: 'Paris', country: 'France', lat: 48.86, lng: 2.3266 },
    },
    {
      id: 'rh-ev-04',
      title: 'Premier week-end à Honfleur',
      date: addDays(today, -850),
      category: 'Voyage',
      description: 'Vieux bassin au lever du jour, cidre brut et galettes au sarrasin face aux bateaux.',
      location: { place: 'Vieux Bassin', city: 'Honfleur', country: 'France', lat: 49.4202, lng: 0.233 },
    },
    {
      id: 'rh-ev-05',
      title: 'Pique-nique improvisé au parc',
      date: addDays(today, -830),
      category: 'Petit bonheur',
      description: 'Baguette chaude, comté affiné, fraises et sieste au soleil sous les cèdres.',
      location: { place: 'Parc des Buttes-Chaumont', city: 'Paris', country: 'France', lat: 48.8809, lng: 2.3828 },
    },
    {
      id: 'rh-ev-06',
      title: 'Soirée jazz intimiste en cave',
      date: addDays(today, -805),
      category: 'Culture & Concerts',
      description: 'Quartet saxophone-piano au premier rang, ambiance feutrée hors du temps.',
      location: { place: 'Duc des Lombards', city: 'Paris', country: 'France', lat: 48.8599, lng: 2.3484 },
    },
    {
      id: 'rh-ev-07',
      title: 'Découverte de la table étoilée de Lyon',
      date: addDays(today, -782),
      category: 'Gastronomie',
      description: 'Menu dégustation en 6 temps et accord mets-vins mémorable dans le Vieux-Lyon.',
      location: { place: 'Bouchon & Table des Cordeliers', city: 'Lyon', country: 'France', lat: 45.764, lng: 4.8357 },
    },
    {
      id: 'rh-ev-08',
      title: 'Lever de soleil sur les falaises d’Étretat',
      date: addDays(today, -760),
      category: 'Nature & Rando',
      description: 'Réveil à 6h, vent iodé, thermos de café fumant et personne d’autre sur le sentier.',
      location: { place: 'Falaises d’Aval', city: 'Étretat', country: 'France', lat: 49.7072, lng: 0.2016 },
    },
    {
      id: 'rh-ev-09',
      title: 'Notre première brocante du dimanche',
      date: addDays(today, -740),
      category: 'Petit bonheur',
      description: 'Chiné deux verres en cristal et un vieux vinyle de Nina Simone pour trois fois rien.',
      location: { place: 'Marché aux Puces', city: 'Saint-Ouen', country: 'France', lat: 48.9016, lng: 2.3435 },
    },
    {
      id: 'rh-ev-10',
      title: 'Escapade automnale à Bruges',
      date: addDays(today, -715),
      category: 'Voyage',
      description: 'Canaux brumeux, gaufres chaudes et balade à vélo jusqu’aux moulins.',
      location: { place: 'Rozenhoedkaai', city: 'Bruges', country: 'Belgique', lat: 51.2076, lng: 3.2279 },
    },
    {
      id: 'rh-ev-11',
      title: 'Atelier céramique à quatre mains',
      date: addDays(today, -692),
      category: 'Première fois',
      description: 'Deux tasses un peu tordues mais faites avec amour, toujours nos préférées le matin.',
      location: { place: 'Atelier Terre & Grès', city: 'Paris', country: 'France', lat: 48.8671, lng: 2.3692 },
    },
    {
      id: 'rh-ev-12',
      title: 'Premier Noël ensemble à la montagne',
      date: addDays(today, -670),
      category: 'Étape clé',
      description: 'Chalet en bois, neige fraîche sur le balcon, fondue savoyarde et jeux de société tardifs.',
      location: { place: 'Val d’Arly', city: 'Megève', country: 'France', lat: 45.8567, lng: 6.6176 },
    },
    {
      id: 'rh-ev-13',
      title: 'Réveillon calme face aux étoiles',
      date: addDays(today, -655),
      category: 'Petit bonheur',
      description: 'Champagne sur la terrasse emmitouflés dans les plaids à faire nos vœux pour l’année.',
      location: { place: 'Chalet des Cimes', city: 'Annecy', country: 'France', lat: 45.8992, lng: 6.1294 },
    },
    {
      id: 'rh-ev-14',
      title: 'Ramen brûlants rue Sainte-Anne',
      date: addDays(today, -630),
      category: 'Gastronomie',
      description: 'Trente minutes de queue dans le froid récompensées par le meilleur bouillon de Paris.',
      location: { place: 'Kodawari Ramen', city: 'Paris', country: 'France', lat: 48.8669, lng: 2.3358 },
    },
    {
      id: 'rh-ev-15',
      title: 'Week-end amoureux à Rome',
      date: addDays(today, -605),
      category: 'Voyage',
      description: 'Trastevere au crépuscule, cacio e pepe, espresso au comptoir et 30 000 pas par jour.',
      location: { place: 'Piazza Santa Maria in Trastevere', city: 'Rome', country: 'Italie', lat: 41.8894, lng: 12.4701 },
    },
    {
      id: 'rh-ev-16',
      title: 'Premier concert symphonique ensemble',
      date: addDays(today, -585),
      category: 'Culture & Concerts',
      description: 'Frissons du début à la fin sur le concerto de Rachmaninov dans la grande salle.',
      location: { place: 'Philharmonie de Paris', city: 'Paris', country: 'France', lat: 48.8917, lng: 2.3937 },
    },
    {
      id: 'rh-ev-17',
      title: 'Nos 1 an ensemble',
      date: addDays(today, -560),
      category: 'Anniversaire',
      description: 'Dîner surprise aux chandelles, lettre manuscrite chacun et promesse de continuer à s’étonner.',
      location: { place: 'Septime', city: 'Paris', country: 'France', lat: 48.8536, lng: 2.3806 },
    },
    {
      id: 'rh-ev-18',
      title: 'Randonnée dans les gorges du Verdon',
      date: addDays(today, -538),
      category: 'Nature & Rando',
      description: 'Eau turquoise, sentier Blanc-Martel et baignade glacée bien méritée à l’arrivée.',
      location: { place: 'Point Sublime', city: 'Rougon', country: 'France', lat: 43.7924, lng: 6.3991 },
    },
    {
      id: 'rh-ev-19',
      title: 'Dégustation de vins en Saint-Émilion',
      date: addDays(today, -515),
      category: 'Gastronomie',
      description: 'Balade dans les vignes dorées, cave voûtée et rencontre passionnante avec le vigneron.',
      location: { place: 'Château de la Côte', city: 'Saint-Émilion', country: 'France', lat: 44.8944, lng: -0.1558 },
    },
    {
      id: 'rh-ev-20',
      title: 'Fête de la musique jusqu’à 2h du matin',
      date: addDays(today, -495),
      category: 'Petit bonheur',
      description: 'Dansé sur un groupe funk improvisé place des Vosges avant de rentrer pieds nus.',
      location: { place: 'Place des Vosges', city: 'Paris', country: 'France', lat: 48.8556, lng: 2.3655 },
    },
    {
      id: 'rh-ev-21',
      title: 'Road-trip d’une semaine au Portugal',
      date: addDays(today, -470),
      category: 'Voyage',
      description: 'Lisbonne, Sintra, Comporta et Nazaré : tramways jaunes, pastéis tièdes et océan infini.',
      location: { place: 'Miradouro de Santa Luzia', city: 'Lisbonne', country: 'Portugal', lat: 38.7117, lng: -9.1304 },
    },
    {
      id: 'rh-ev-22',
      title: 'Coucher de soleil sur la dune du Pilat',
      date: addDays(today, -445),
      category: 'Nature & Rando',
      description: 'Sable encore chaud, ciel rose-orangé sur le bassin d’Arcachon et silence total.',
      location: { place: 'Dune du Pilat', city: 'La Teste-de-Buch', country: 'France', lat: 44.5897, lng: -1.2133 },
    },
    {
      id: 'rh-ev-23',
      title: 'Signature de notre appartement à deux',
      date: addDays(today, -420),
      category: 'Étape clé',
      description: 'Remise des clés, pizza mangée par terre au milieu des cartons et fou rire de soulagement.',
      location: { place: 'Notre chez-nous', city: 'Paris', country: 'France', lat: 48.8647, lng: 2.3712 },
    },
    {
      id: 'rh-ev-24',
      title: 'Premier brunch dans notre nouveau salon',
      date: addDays(today, -408),
      category: 'Première fois',
      description: 'Pancakes maison, jus d’orange pressé et lumière du matin sur le parquet neuf.',
      location: { place: 'Chez nous', city: 'Paris', country: 'France' },
    },
    {
      id: 'rh-ev-25',
      title: 'Pièce de théâtre mémorable',
      date: addDays(today, -385),
      category: 'Culture & Concerts',
      description: 'Deux heures entre rires et émotion, suivies d’un verre tardif à débriefer chaque scène.',
      location: { place: 'Théâtre de la Porte Saint-Martin', city: 'Paris', country: 'France', lat: 48.8691, lng: 2.3568 },
    },
    {
      id: 'rh-ev-26',
      title: 'Week-end au bord de l’océan à Biarritz',
      date: addDays(today, -365),
      category: 'Voyage',
      description: 'Lever de soleil sur la plage, café chaud, balade à vélo et pintxos face aux vagues.',
      location: { place: 'Plage de la Côte des Basques', city: 'Biarritz', country: 'France', lat: 43.4785, lng: -1.5661 },
    },
    {
      id: 'rh-ev-27',
      title: 'Premier cours de surf un peu chaotique',
      date: addDays(today, -363),
      category: 'Première fois',
      description: 'Beaucoup de chutes dans l’écume, deux vagues réussies debout et courbatures mémorables.',
      location: { place: 'Grande Plage', city: 'Biarritz', country: 'France', lat: 43.4832, lng: -1.5586 },
    },
    {
      id: 'rh-ev-28',
      title: 'Soirée raclette & jeux de société d’hiver',
      date: addDays(today, -340),
      category: 'Petit bonheur',
      description: 'Pluie battante dehors, fromage fondant dedans et partie acharnée de Wingspan.',
      location: { place: 'Chez nous', city: 'Paris', country: 'France' },
    },
    {
      id: 'rh-ev-29',
      title: 'Marché de Noël et vin chaud à Strasbourg',
      date: addDays(today, -315),
      category: 'Voyage',
      description: 'Petite France illuminée, bretzels tièdes et mains glacées réchauffées dans la même poche.',
      location: { place: 'La Petite France', city: 'Strasbourg', country: 'France', lat: 48.5808, lng: 7.7422 },
    },
    {
      id: 'rh-ev-30',
      title: 'Dîner de fête en amoureux',
      date: addDays(today, -298),
      category: 'Gastronomie',
      description: 'Saint-Jacques rôties, champagne blanc de blancs et bilan tendre de notre année écoulée.',
      location: { place: 'Le Châteaubriand', city: 'Paris', country: 'France', lat: 48.8692, lng: 2.3718 },
    },
    {
      id: 'rh-ev-31',
      title: 'Balade raquettes dans les Alpes',
      date: addDays(today, -275),
      category: 'Nature & Rando',
      description: 'Forêt silencieuse sous 60 cm de poudreuse et pique-nique au soleil face au Mont-Blanc.',
      location: { place: 'Plateau d’Assy', city: 'Chamonix', country: 'France', lat: 45.9237, lng: 6.8694 },
    },
    {
      id: 'rh-ev-32',
      title: 'Soirée cinéma rétro en salle d’art et essai',
      date: addDays(today, -255),
      category: 'Culture & Concerts',
      description: 'Double séance Truffaut dans le Quartier Latin et débat passionné jusqu’à minuit.',
      location: { place: 'Le Champo', city: 'Paris', country: 'France', lat: 48.85, lng: 2.3431 },
    },
    {
      id: 'rh-ev-33',
      title: 'Week-end surprise à Amsterdam',
      date: addDays(today, -235),
      category: 'Voyage',
      description: 'Vélos le long des canaux, musée Van Gogh et brunch dans le quartier du Jordaan.',
      location: { place: 'Jordaan', city: 'Amsterdam', country: 'Pays-Bas', lat: 52.3745, lng: 4.8825 },
    },
    {
      id: 'rh-ev-34',
      title: 'Nos 2 ans ensemble',
      date: addDays(today, -210),
      category: 'Anniversaire',
      description: 'Nuit dans une maison d’hôtes au milieu des bois, spa extérieur et promesse pour la suite.',
      location: { place: 'Domaine des Bois', city: 'Fontainebleau', country: 'France', lat: 48.4047, lng: 2.7016 },
    },
    {
      id: 'rh-ev-35',
      title: 'Première grande fête pendaison de crémaillère',
      date: addDays(today, -195),
      category: 'Étape clé',
      description: 'Tous nos proches réunis dans notre salon, playlist parfaite et beaucoup de tendresse.',
      location: { place: 'Chez nous', city: 'Paris', country: 'France' },
    },
    {
      id: 'rh-ev-36',
      title: 'Matinée marché et fleurs fraîches',
      date: addDays(today, -178),
      category: 'Petit bonheur',
      description: 'Pivoines roses, tomates anciennes, burrata et café en terrasse au soleil.',
      location: { place: 'Marché d’Aligre', city: 'Paris', country: 'France', lat: 48.8491, lng: 2.3778 },
    },
    {
      id: 'rh-ev-37',
      title: 'Escapade en Bretagne sauvage',
      date: addDays(today, -160),
      category: 'Nature & Rando',
      description: 'Sentier des douaniers à Crozon, criques désertes et kouign-amann tiède au retour.',
      location: { place: 'Cap de la Chèvre', city: 'Crozon', country: 'France', lat: 48.1686, lng: -4.5553 },
    },
    {
      id: 'rh-ev-38',
      title: 'Concert en plein air au coucher du soleil',
      date: addDays(today, -142),
      category: 'Culture & Concerts',
      description: 'Musique indie dans le parc, bières artisanales et ciel doré au-dessus de la scène.',
      location: { place: 'Domaine de Saint-Cloud', city: 'Saint-Cloud', country: 'France', lat: 48.8376, lng: 2.2165 },
    },
    {
      id: 'rh-ev-39',
      title: 'Semaine magique en Toscane',
      date: addDays(today, -120),
      category: 'Voyage',
      description: 'Collines de cyprès, Florence au matin, pâtes à la truffe et coucher de soleil à Sienne.',
      location: { place: 'Val d’Orcia', city: 'Sienne', country: 'Italie', lat: 43.0637, lng: 11.6213 },
    },
    {
      id: 'rh-ev-40',
      title: 'Cours de cuisine toscane dans une ferme',
      date: addDays(today, -116),
      category: 'Gastronomie',
      description: 'Pici roulés à la main avec la nonna et tiramisu maison dégusté sous la pergola.',
      location: { place: 'Podere San Quirico', city: 'Pienza', country: 'Italie', lat: 43.0769, lng: 11.6788 },
    },
    {
      id: 'rh-ev-41',
      title: 'Baignade de fin d’été dans les calanques',
      date: addDays(today, -95),
      category: 'Nature & Rando',
      description: 'Descente à En-Vau dès le matin, eau cristalline et pique-nique sur les rochers blancs.',
      location: { place: 'Calanque d’En-Vau', city: 'Cassis', country: 'France', lat: 43.2026, lng: 5.4981 },
    },
    {
      id: 'rh-ev-42',
      title: 'Bouillabaisse face au Vieux-Port',
      date: addDays(today, -92),
      category: 'Gastronomie',
      description: 'Long déjeuner au soleil face aux bateaux, rouille maison et vue sur Notre-Dame de la Garde.',
      location: { place: 'Vallon des Auffes', city: 'Marseille', country: 'France', lat: 43.2855, lng: 5.3502 },
    },
    {
      id: 'rh-ev-43',
      title: 'Rentrée organisée autour d’un carnet de projets',
      date: addDays(today, -75),
      category: 'Étape clé',
      description: 'Posé nos envies voyages, équilibre pro-perso et petits rituels pour les 12 prochains mois.',
      location: { place: 'Café de Flore', city: 'Paris', country: 'France', lat: 48.854, lng: 2.3326 },
    },
    {
      id: 'rh-ev-44',
      title: 'Week-end vendanges en Bourgogne',
      date: addDays(today, -60),
      category: 'Voyage',
      description: 'Route des Grands Crus à vélo, feuilles mordorées et dîner au coin du feu à Beaune.',
      location: { place: 'Hospices de Beaune', city: 'Beaune', country: 'France', lat: 47.022, lng: 4.8364 },
    },
    {
      id: 'rh-ev-45',
      title: 'Exposition photo et balade dans le Marais',
      date: addDays(today, -46),
      category: 'Culture & Concerts',
      description: 'Superbe rétrospective noir et blanc suivie d’un thé matcha et pâtisseries japonaises.',
      location: { place: 'Maison Européenne de la Photographie', city: 'Paris', country: 'France', lat: 48.8551, lng: 2.3587 },
    },
    {
      id: 'rh-ev-46',
      title: 'Dimanche forêt et cueillette de châtaignes',
      date: addDays(today, -34),
      category: 'Nature & Rando',
      description: 'Grand bol d’air d’automne, bottes boueuses et châtaignes grillées au four le soir.',
      location: { place: 'Forêt de Rambouillet', city: 'Rambouillet', country: 'France', lat: 48.6438, lng: 1.8299 },
    },
    {
      id: 'rh-ev-47',
      title: 'Soirée cuisine italienne maison',
      date: addDays(today, -24),
      category: 'Petit bonheur',
      description: 'Pâtes fraîches un peu épaisses, sauce tomate mijotée 2 heures et fou rire mémorable.',
      location: { place: 'Chez nous', city: 'Paris', country: 'France' },
    },
    {
      id: 'rh-ev-48',
      title: 'Dîner sans téléphones au bistrot du coin',
      date: addDays(today, -14),
      category: 'Gastronomie',
      description: 'Téléphones en mode avion dès l’entrée, vraie discussion douce et fondant au chocolat partagé.',
      location: { place: 'Bistro Paul Bert', city: 'Paris', country: 'France', lat: 48.8529, lng: 2.3849 },
    },
    {
      id: 'rh-ev-49',
      title: 'Matinée spa et déconnexion totale',
      date: addDays(today, -7),
      category: 'Petit bonheur',
      description: 'Hammam, massage en duo et tisane au gingembre pour recharger les batteries ensemble.',
      location: { place: 'Les Bains du Marais', city: 'Paris', country: 'France', lat: 48.8659, lng: 2.3578 },
    },
    {
      id: 'rh-ev-50',
      title: 'Balade dorée de fin d’après-midi',
      date: addDays(today, -2),
      category: 'Petit bonheur',
      description: 'Lumière rasante sur les arbres, main dans la main et sensation simple d’être exactement au bon endroit.',
      location: { place: 'Jardin du Luxembourg', city: 'Paris', country: 'France', lat: 48.8462, lng: 2.3372 },
    },
  ];
}

export function buildRaphHortensePlanned(
  raphId: MemberId = 'alex',
  hortenseId: MemberId = 'sam',
  today = todayISO(),
): PlannedEvent[] {
  return [
    {
      id: 'rh-plan-1',
      title: 'Dîner sans téléphones au bistrot',
      rhythm: '7d',
      date: addDays(today, 4),
      location: 'Centre-ville',
      notes: 'Table réservée pour 20h.',
      organizerId: raphId,
      status: 'planned',
      createdAt: addDays(today, -2),
    },
    {
      id: 'rh-plan-2',
      title: 'Nuit en maison d’hôtes & spa',
      rhythm: '7w',
      date: addDays(today, 26),
      location: 'Vallée de la Loire',
      notes: 'Idée escapade 7 semaines.',
      organizerId: hortenseId,
      status: 'planned',
      createdAt: addDays(today, -5),
    },
    {
      id: 'rh-plan-3',
      title: 'Semaine road-trip en Italie',
      rhythm: '7m',
      date: addDays(today, 110),
      location: 'Toscane',
      notes: 'Vacances 7 mois à préparer ensemble.',
      organizerId: raphId,
      status: 'planned',
      createdAt: addDays(today, -10),
    },
  ];
}

export function buildRaphHortenseQuizzes(
  raphId: MemberId = 'alex',
  hortenseId: MemberId = 'sam',
  today = todayISO(),
): QuizQuestion[] {
  return [
    {
      id: 'rh-quiz-1',
      date: addDays(today, -4),
      authorId: raphId,
      question: 'Quel est mon petit rituel préféré le dimanche matin ?',
      options: ['Café filtre + croissants chauds', 'Grasse matinée jusqu’à midi', 'Séance de sport tôt'],
      correctIndex: 0,
      points: 10,
      answers: {
        [hortenseId]: { chosenIndex: 0, isCorrect: true, answeredAt: addDays(today, -4) },
      },
      createdAt: addDays(today, -4),
    },
    {
      id: 'rh-quiz-2',
      date: addDays(today, -2),
      authorId: hortenseId,
      question: 'Quel voyage m’a le plus marquée entre nous ?',
      options: ['Le week-end à l’océan', 'Notre escapade en montagne', 'La soirée rooftop d’été'],
      correctIndex: 0,
      points: 10,
      answers: {
        [raphId]: { chosenIndex: 0, isCorrect: true, answeredAt: addDays(today, -2) },
      },
      createdAt: addDays(today, -2),
    },
    {
      id: 'rh-quiz-3',
      date: today,
      authorId: hortenseId,
      question: 'Qu’est-ce qui me ferait le plus plaisir pour notre prochain rendez-vous 7 jours ?',
      options: ['Un dîner surprise en tête-à-tête', 'Une soirée cinéma + glace', 'Une balade au coucher du soleil'],
      correctIndex: 0,
      points: 10,
      answers: {},
      createdAt: today,
    },
  ];
}

export function isRaphHortenseSpace(members: AppState['members'], joinedIds: MemberId[]): boolean {
  const names = joinedIds.map((id) => (members[id]?.name ?? '').toLowerCase());
  const hasRaph = names.some((n) => n.includes('raph'));
  const hasHortense = names.some((n) => n.includes('hortense'));
  return hasRaph || hasHortense;
}

export function detectRaphHortenseSlots(members: AppState['members']): { raphId: MemberId; hortenseId: MemberId } {
  const ids: MemberId[] = ['alex', 'sam', 'charlie'];
  const raphId = ids.find((id) => (members[id]?.name ?? '').toLowerCase().includes('raph')) ?? 'alex';
  const hortenseId =
    ids.find((id) => id !== raphId && (members[id]?.name ?? '').toLowerCase().includes('hortense')) ??
    (raphId === 'alex' ? 'sam' : 'alex');
  return { raphId, hortenseId };
}

export function buildRaphHortenseSpaceRecord(today = todayISO()): SpaceRecord {
  return {
    id: RH_SPACE_ID,
    inviteCode: RH_INVITE_CODE,
    mode: 'couple',
    startDate: addDays(today, -365),
    createdAt: addDays(today, -25),
    joinedMemberIds: ['alex', 'sam'],
    members: {
      alex: {
        id: 'alex',
        name: 'Raphaël',
        emoji: 'compass',
        color: '#2C4A3E',
        loveLanguage: 'temps',
        kiffs: ['Un bon café le matin', 'Les dîners improvisés', 'Les week-ends nature'],
        email: 'raphael@lovandup.app',
        bio: 'Toujours partant pour construire de beaux projets à deux.',
        joinedAt: addDays(today, -25),
      },
      sam: {
        id: 'sam',
        name: 'Hortense',
        emoji: 'bloom',
        color: '#C8765A',
        loveLanguage: 'mots',
        kiffs: ['Les fleurs fraîches', 'Les balades au soleil', 'Les petits mots doux'],
        email: 'hortense@lovandup.app',
        bio: 'Amoureuse des attentions simples et des escapades.',
        joinedAt: addDays(today, -24),
      },
      charlie: {
        id: 'charlie',
        name: 'Partenaire',
        emoji: 'heart',
        color: '#D97A54',
        loveLanguage: 'temps',
        kiffs: [],
      },
    },
    inviteUsedBy: [{ memberId: 'sam', name: 'Hortense', joinedAt: addDays(today, -24) }],
    coupleStatus: {
      confirmed: {
        status: 'en_couple',
        confirmedAt: addDays(today, -20),
        proposedBy: 'alex',
        approvedBy: ['alex', 'sam'],
      },
    },
  };
}
