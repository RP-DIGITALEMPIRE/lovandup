export interface ChatMessage {
  raw: string;
  date?: string;
  time?: string;
  sender: string;
  content: string;
  isMedia: boolean;
  isSystem: boolean;
  isDeleted: boolean;
}

export interface ParsedChat {
  messages: ChatMessage[];
  participants: string[];
  totalMessages: number;
  mediaCount: number;
  deletedCount: number;
  systemCount: number;
  startDate?: string;
  endDate?: string;
}

const INVISIBLE_CHARS = /[\u200e\u200f\u202a-\u202e\u2060\ufeff]/g;
const MEDIA_PATTERN =
  /^(<médias omis>|<media omitted>|image (omise|absente)|vidéo (omise|absente)|audio (omis|absent)|sticker (omis|absent)|document (omis|absent)|gif (omis|absent)|fichier joint)/i;
const DELETED_PATTERN =
  /^(ce message a été supprimé|vous avez supprimé ce message|this message was deleted|you deleted this message)/i;
const SYSTEM_PATTERN =
  /(chiffrés de bout en bout|end-to-end encrypted|a changé le sujet|a créé le groupe|a ajouté|a quitté le groupe|code de sécurité|les messages éphémères|appel vocal manqué|appel vidéo manqué)/i;

/**
 * Nettoie et extrait les messages d'un export WhatsApp (iOS / Android, FR / EN)
 * ou d'une discussion collée au format simple `Prénom: message`.
 */
export function parseWhatsAppExport(text: string): ParsedChat {
  const lines = text.split(/\r?\n/);
  const messages: ChatMessage[] = [];

  // Formats WhatsApp Android & iOS (FR/EN, 12h/24h, avec ou sans crochets/secondes)
  const waWithSender =
    /^\[?(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})[,\s]+(?:à\s+)?(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]?\s*(?:-|–)?\s*([^:]{1,40}):\s*(.+)$/;
  const waSystem =
    /^\[?(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})[,\s]+(?:à\s+)?(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]?\s*(?:-|–)?\s*(.+)$/;
  const simpleSender = /^([A-Za-zÀ-ÖØ-öø-ÿ0-9 _.-]{1,28}):\s*(.+)$/;

  let currentMsg: ChatMessage | null = null;
  let hasTimestampedLines = false;

  for (const rawLine of lines) {
    const line = rawLine.replace(INVISIBLE_CHARS, '').trim();
    if (!line) continue;

    const waMatch = line.match(waWithSender);
    if (waMatch) {
      hasTimestampedLines = true;
      if (currentMsg) messages.push(currentMsg);
      const [, date, time, rawSender, rawContent] = waMatch;
      const sender = rawSender.trim();
      const content = rawContent.trim();
      const isMedia = MEDIA_PATTERN.test(content);
      const isDeleted = DELETED_PATTERN.test(content);
      const isSystem = SYSTEM_PATTERN.test(content);

      currentMsg = { raw: line, date: date.trim(), time: time.trim(), sender, content, isMedia, isDeleted, isSystem };
      continue;
    }

    const sysMatch = line.match(waSystem);
    if (sysMatch) {
      hasTimestampedLines = true;
      if (currentMsg) messages.push(currentMsg);
      currentMsg = {
        raw: line,
        date: sysMatch[1].trim(),
        time: sysMatch[2].trim(),
        sender: 'Système',
        content: sysMatch[3].trim(),
        isMedia: false,
        isDeleted: false,
        isSystem: true,
      };
      continue;
    }

    // Fallback pour discussion collée sans horodatage (ex: "Alex: Salut")
    if (!hasTimestampedLines) {
      const simpleMatch = line.match(simpleSender);
      if (simpleMatch) {
        if (currentMsg) messages.push(currentMsg);
        const sender = simpleMatch[1].trim();
        const content = simpleMatch[2].trim();
        currentMsg = {
          raw: line,
          sender,
          content,
          isMedia: MEDIA_PATTERN.test(content),
          isDeleted: DELETED_PATTERN.test(content),
          isSystem: SYSTEM_PATTERN.test(content),
        };
        continue;
      }
    }

    if (currentMsg) {
      currentMsg.content += '\n' + line;
    }
  }

  if (currentMsg) messages.push(currentMsg);

  const mediaCount = messages.filter((m) => m.isMedia).length;
  const deletedCount = messages.filter((m) => m.isDeleted).length;
  const systemCount = messages.filter((m) => m.isSystem).length;

  const validMessages = messages.filter((m) => !m.isSystem && !m.isMedia && !m.isDeleted && m.content.length > 0);
  const participantSet = new Set<string>();
  validMessages.forEach((m) => participantSet.add(m.sender));

  const dated = validMessages.filter((m) => m.date);

  return {
    messages: validMessages,
    participants: Array.from(participantSet),
    totalMessages: validMessages.length,
    mediaCount,
    deletedCount,
    systemCount,
    startDate: dated[0]?.date,
    endDate: dated[dated.length - 1]?.date,
  };
}
