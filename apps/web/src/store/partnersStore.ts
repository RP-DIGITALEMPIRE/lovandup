import type { PartnerAccount, PartnerBooking, PartnerCategory, PartnerOffer } from '../types';
import { hashPassword } from '../lib/adminAuth';
import { addDays, todayISO, uid } from '../lib/utils';

export const PARTNERS_STORAGE_KEY = 'lovandup_partners';
export const OFFERS_STORAGE_KEY = 'lovandup_partner_offers';
export const BOOKINGS_STORAGE_KEY = 'lovandup_partner_bookings';

export const PARTNER_DEMO_PASSWORD = 'Partner#2026';

export const PARTNER_CATEGORIES: { id: PartnerCategory; label: string }[] = [
  { id: 'fleurs', label: 'Fleurs' },
  { id: 'restaurant', label: 'Restaurants' },
  { id: 'bienetre', label: 'Bien-être' },
  { id: 'gourmandise', label: 'Gourmandises' },
  { id: 'experience', label: 'Expériences' },
  { id: 'cadeau', label: 'Cadeaux' },
];

export const partnerCategoryMeta = (cat: PartnerCategory) =>
  PARTNER_CATEGORIES.find((c) => c.id === cat) ?? PARTNER_CATEGORIES[0];

const DEFAULT_SALT = 'lovup_partner_v1_salt';

async function buildSeedPartners(): Promise<PartnerAccount[]> {
  const passwordHash = await hashPassword(DEFAULT_SALT, PARTNER_DEMO_PASSWORD);
  const today = todayISO();
  return [
    {
      id: 'p-petale',
      login: 'petale',
      salt: DEFAULT_SALT,
      passwordHash,
      businessName: 'Atelier Pétale',
      category: 'fleurs',
      emoji: 'fleurs',
      city: 'Paris & Livraison 24h',
      tagline: 'Fleurs françaises de saison & mots manuscrits',
      description: 'Bouquets composés à la main le matin même avec des fleurs locales, livrés avec votre carte écrite à la plume.',
      website: 'https://atelier-petale.exemple.fr',
      accentColor: '#D97A54',
      status: 'active',
      verified: true,
      createdAt: addDays(today, -60),
    },
    {
      id: 'p-solaire',
      login: 'solaire',
      salt: DEFAULT_SALT,
      passwordHash,
      businessName: 'Table Solaire',
      category: 'restaurant',
      emoji: 'restaurant',
      city: 'Paris 11e · Lyon 2e',
      tagline: 'Bistrot méditerranéen & tables complices',
      description: 'Cuisine de partage au feu de bois, lumière tamisée et table d’angle réservée aux amoureux et trouples.',
      website: 'https://table-solaire.exemple.fr',
      accentColor: '#C98A4B',
      status: 'active',
      verified: true,
      createdAt: addDays(today, -45),
    },
    {
      id: 'p-brume',
      login: 'brume',
      salt: DEFAULT_SALT,
      passwordHash,
      businessName: 'Maison Brume Spa',
      category: 'bienetre',
      emoji: 'bienetre',
      city: 'Bordeaux & Paris',
      tagline: 'Bains nordiques & massages déconnectés',
      description: 'Bulles privatives, sauna cèdre et massages en duo ou trio pour recharger les batteries sans écran.',
      website: 'https://maison-brume.exemple.fr',
      accentColor: '#2C4A3E',
      status: 'active',
      verified: true,
      createdAt: addDays(today, -32),
    },
    {
      id: 'p-croissant',
      login: 'croissant',
      salt: DEFAULT_SALT,
      passwordHash,
      businessName: 'Kiff & Croissant',
      category: 'gourmandise',
      emoji: 'gourmandise',
      city: 'Livraison matinale (7h-10h)',
      tagline: 'Petits-déjeuners chauds livrés au réveil',
      description: 'Croissants aux amandes encore tièdes, café de spécialité fraîchement moulu et jus pressés déposés devant la porte.',
      accentColor: '#B87333',
      status: 'active',
      verified: true,
      createdAt: addDays(today, -20),
    },
    {
      id: 'p-argile',
      login: 'argile',
      salt: DEFAULT_SALT,
      passwordHash,
      businessName: 'Atelier Argile & Vin',
      category: 'experience',
      emoji: 'experience',
      city: 'Paris · Nantes · Marseille',
      tagline: 'Ateliers céramique & apéro complice',
      description: 'Deux heures les mains dans la terre autour d’un verre de vin naturel. Repartez avec vos bols créés ensemble.',
      accentColor: '#7C6FD6',
      status: 'active',
      verified: true,
      createdAt: addDays(today, -14),
    },
  ];
}

function buildSeedOffers(): PartnerOffer[] {
  return [
    {
      id: 'o-petale-1',
      partnerId: 'p-petale',
      title: 'Bouquet de saison « Matin Doux »',
      description: 'Fleurs fraîches de producteurs français + carte calligraphiée avec ton petit mot livrée en 24h.',
      category: 'fleurs',
      givingCategory: 'surprise',
      priceLabel: '39 €',
      priceValue: 39,
      promoCode: 'LOVUP15',
      promoLabel: '-15 % avec lov&Up',
      ctaLabel: 'Offrir ce bouquet',
      suggestInGivings: true,
      givingPitch: 'Surprends {name} avec un bouquet de fleurs françaises de saison livré avec un mot écrit à la main (Atelier Pétale).',
      active: true,
      bookingsCount: 14,
    },
    {
      id: 'o-petale-2',
      partnerId: 'p-petale',
      title: 'Mini-bouquet séché pour son bureau',
      description: 'Une touche poétique durable à poser près de son ordinateur, livrée en boîte aux lettres.',
      category: 'fleurs',
      givingCategory: 'express',
      priceLabel: '22 €',
      priceValue: 22,
      promoCode: 'LOVUP10',
      promoLabel: 'Livraison offerte',
      ctaLabel: 'Commander en 1 min',
      suggestInGivings: true,
      givingPitch: 'Glisse un mini-bouquet de fleurs séchées sur le coin bureau de {name} via Atelier Pétale.',
      active: true,
      bookingsCount: 9,
    },
    {
      id: 'o-solaire-1',
      partnerId: 'p-solaire',
      title: 'Table complice — Menu dégustation 4 temps',
      description: 'Réservation prioritaire sur les tables d’angle + coupe de bienvenue offerte pour chaque convive.',
      category: 'restaurant',
      givingCategory: 'surprise',
      priceLabel: '52 € / pers.',
      priceValue: 104,
      promoCode: 'LOVUPTABLE',
      promoLabel: 'Coupe offerte',
      ctaLabel: 'Réserver une table',
      suggestInGivings: true,
      givingPitch: 'Réserve une table complice chez Table Solaire pour surprendre {name} cette semaine (coupe de bienvenue offerte).',
      active: true,
      bookingsCount: 18,
    },
    {
      id: 'o-solaire-2',
      partnerId: 'p-solaire',
      title: 'Brunch méditerranéen du dimanche',
      description: 'Assiettes chaudes à partager, pains maison et café filtre illimité.',
      category: 'restaurant',
      givingCategory: 'coupdemain',
      priceLabel: '32 € / pers.',
      priceValue: 64,
      promoCode: 'BRUNCHLOV',
      promoLabel: 'Dessert offert',
      ctaLabel: 'Réserver le brunch',
      suggestInGivings: false,
      givingPitch: 'Invite {name} au brunch du dimanche chez Table Solaire — zéro cuisine, zéro vaisselle.',
      active: true,
      bookingsCount: 11,
    },
    {
      id: 'o-brume-1',
      partnerId: 'p-brume',
      title: 'Parenthèse Spa & Bain Nordique (1h30)',
      description: 'Accès privatif bain chaud, sauna cèdre et tisanerie bio (adapté duo ou trouple).',
      category: 'bienetre',
      givingCategory: 'surprise',
      priceLabel: '68 €',
      priceValue: 68,
      promoCode: 'BRUMELOV',
      promoLabel: '-10 % lov&Up',
      ctaLabel: 'Réserver ce moment',
      suggestInGivings: true,
      givingPitch: 'Offre à {name} une parenthèse de 1h30 au bain nordique privatif de Maison Brume pour déconnecter.',
      active: true,
      bookingsCount: 12,
    },
    {
      id: 'o-croissant-1',
      partnerId: 'p-croissant',
      title: 'Box petit-déjeuner chaud livrée à 8h',
      description: 'Croissants aux amandes, café filtre de spécialité et jus pressés déposés en silence sur le paillasson.',
      category: 'gourmandise',
      givingCategory: 'express',
      priceLabel: '29 €',
      priceValue: 29,
      promoCode: 'MATINLOV',
      promoLabel: '1 viennoiserie offerte',
      ctaLabel: 'Programmer la livraison',
      suggestInGivings: true,
      givingPitch: 'Fais livrer une box petit-déjeuner chaud Kiff & Croissant demain matin pour réveiller {name} en douceur.',
      active: true,
      bookingsCount: 21,
    },
    {
      id: 'o-argile-1',
      partnerId: 'p-argile',
      title: 'Atelier poterie & apéro duo / trouple',
      description: 'Initiation au tournage (2h), tabliers et verre de vin naturel inclus — cuisson de vos pièces comprise.',
      category: 'experience',
      givingCategory: 'surprise',
      priceLabel: '49 € / pers.',
      priceValue: 98,
      promoCode: 'ARGILELOV',
      promoLabel: '2e verre offert',
      ctaLabel: 'Réserver l’atelier',
      suggestInGivings: true,
      givingPitch: 'Embarque {name} pour un atelier poterie & apéro chez Atelier Argile : vos bols faits main deviendront un souvenir.',
      active: true,
      bookingsCount: 7,
    },
  ];
}

function buildSeedBookings(): PartnerBooking[] {
  const today = todayISO();
  return [
    {
      id: 'bk-1',
      offerId: 'o-petale-1',
      partnerId: 'p-petale',
      offerTitle: 'Bouquet de saison « Matin Doux »',
      customerName: 'Alex',
      recipientName: 'Sam',
      note: 'Pour illuminer ta semaine chargée.',
      date: addDays(today, 1),
      amount: 39,
      promoCode: 'LOVUP15',
      status: 'new',
      createdAt: today,
    },
    {
      id: 'bk-2',
      offerId: 'o-solaire-1',
      partnerId: 'p-solaire',
      offerTitle: 'Table complice — Menu dégustation 4 temps',
      customerName: 'Camille',
      recipientName: 'Sacha',
      note: 'Table calme près de la fenêtre si possible !',
      date: addDays(today, 3),
      amount: 104,
      promoCode: 'LOVUPTABLE',
      status: 'confirmed',
      createdAt: addDays(today, -1),
    },
    {
      id: 'bk-3',
      offerId: 'o-croissant-1',
      partnerId: 'p-croissant',
      offerTitle: 'Box petit-déjeuner chaud livrée à 8h',
      customerName: 'Sam',
      recipientName: 'Alex',
      note: 'Café bien serré svp !',
      date: addDays(today, -2),
      amount: 29,
      promoCode: 'MATINLOV',
      status: 'completed',
      createdAt: addDays(today, -3),
    },
  ];
}

let seedPromise: Promise<void> | null = null;

/** Initialise de manière idempotente la base partenaires si elle n'existe pas encore. */
export async function ensurePartnersSeeded(): Promise<void> {
  if (localStorage.getItem(PARTNERS_STORAGE_KEY) && localStorage.getItem(OFFERS_STORAGE_KEY)) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      if (!localStorage.getItem(PARTNERS_STORAGE_KEY)) {
        const partners = await buildSeedPartners();
        localStorage.setItem(PARTNERS_STORAGE_KEY, JSON.stringify(partners));
      }
      if (!localStorage.getItem(OFFERS_STORAGE_KEY)) {
        localStorage.setItem(OFFERS_STORAGE_KEY, JSON.stringify(buildSeedOffers()));
      }
      if (!localStorage.getItem(BOOKINGS_STORAGE_KEY)) {
        localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(buildSeedBookings()));
      }
    })();
  }
  await seedPromise;
}

function notifyPartnersUpdated() {
  window.dispatchEvent(new Event('lovandup:partners-updated'));
}

export function loadPartners(): PartnerAccount[] {
  try {
    const raw = localStorage.getItem(PARTNERS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PartnerAccount[];
  } catch {
    /* ignore */
  }
  return [];
}

export function savePartners(partners: PartnerAccount[]) {
  localStorage.setItem(PARTNERS_STORAGE_KEY, JSON.stringify(partners));
  notifyPartnersUpdated();
}

export function loadOffers(): PartnerOffer[] {
  try {
    const raw = localStorage.getItem(OFFERS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PartnerOffer[];
  } catch {
    /* ignore */
  }
  return buildSeedOffers();
}

export function saveOffers(offers: PartnerOffer[]) {
  localStorage.setItem(OFFERS_STORAGE_KEY, JSON.stringify(offers));
  notifyPartnersUpdated();
}

export function loadBookings(): PartnerBooking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PartnerBooking[];
  } catch {
    /* ignore */
  }
  return buildSeedBookings();
}

export function saveBookings(bookings: PartnerBooking[]) {
  localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
  notifyPartnersUpdated();
}

/** Renvoie toutes les offres actives appartenant à des partenaires actifs. */
export function getPublicOffers(): Array<{ offer: PartnerOffer; partner: PartnerAccount }> {
  const partners = loadPartners().filter((p) => p.status === 'active');
  const partnerMap = new Map(partners.map((p) => [p.id, p]));
  return loadOffers()
    .filter((o) => o.active && partnerMap.has(o.partnerId))
    .map((offer) => ({ offer, partner: partnerMap.get(offer.partnerId)! }));
}

/** Offres activées pour apparaître dans le générateur de petites attentions (Givings). */
export function getGivingPartnerOffers(): Array<{ offer: PartnerOffer; partner: PartnerAccount }> {
  return getPublicOffers().filter(({ offer }) => offer.suggestInGivings);
}

/** Crée une réservation / commande depuis l'app utilisateur et incrémente les stats partenaire. */
export function createPartnerBooking(input: {
  offer: PartnerOffer;
  customerName: string;
  recipientName: string;
  date: string;
  note?: string;
}): PartnerBooking {
  const booking: PartnerBooking = {
    id: `bk-${uid()}`,
    offerId: input.offer.id,
    partnerId: input.offer.partnerId,
    offerTitle: input.offer.title,
    customerName: input.customerName,
    recipientName: input.recipientName,
    note: input.note?.trim() || undefined,
    date: input.date,
    amount: input.offer.priceValue,
    promoCode: input.offer.promoCode,
    status: 'new',
    createdAt: todayISO(),
  };

  saveBookings([booking, ...loadBookings()]);
  saveOffers(
    loadOffers().map((o) => (o.id === input.offer.id ? { ...o, bookingsCount: o.bookingsCount + 1 } : o)),
  );
  return booking;
}

export async function resetPartnersPlatform() {
  localStorage.removeItem(PARTNERS_STORAGE_KEY);
  localStorage.removeItem(OFFERS_STORAGE_KEY);
  localStorage.removeItem(BOOKINGS_STORAGE_KEY);
  seedPromise = null;
  await ensurePartnersSeeded();
  notifyPartnersUpdated();
}
