// Reine Logik ohne Discord-Verbindung: prüft die Konfiguration und berechnet
// die effektiven Berechtigungen je Kanal. Dadurch lässt sich alles offline testen.
import { PermissionFlagsBits } from 'discord.js';

export const EVERYONE = '@everyone';
const CHANNEL_TYPES = new Set(['text', 'voice']);
const ACCESS_KEYS = ['roles', 'readOnly', 'writers'];
const WRITE_PERMS = ['SendMessages', 'SendMessagesInThreads', 'CreatePublicThreads'];

const pickAccess = (obj) =>
  Object.fromEntries(ACCESS_KEYS.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

// Discord speichert Textkanalnamen klein und mit Bindestrichen statt Leerzeichen.
export const normalizeName = (name, type) =>
  type === 'text' ? name.trim().toLowerCase().replace(/\s+/g, '-') : name.trim();

export function buildPlan(config) {
  const errors = [];
  const roles = config.roles ?? [];
  const roleNames = new Set(roles.map((r) => r.name));

  roles.forEach((r) =>
    (r.permissions ?? []).forEach((p) => {
      if (!(p in PermissionFlagsBits)) errors.push(`Rolle "${r.name}": unbekannte Berechtigung "${p}"`);
    }),
  );

  const checkRoleRefs = (list = [], where) =>
    list.forEach((n) => {
      if (n !== EVERYONE && !roleNames.has(n)) errors.push(`${where}: Rolle "${n}" ist nicht definiert`);
    });

  const categories = (config.categories ?? []).map((cat) => {
    const catAccess = pickAccess(cat);
    checkRoleRefs(cat.roles, `Kategorie "${cat.name}"`);
    checkRoleRefs(cat.writers, `Kategorie "${cat.name}"`);

    const channels = (cat.channels ?? []).map((ch) => {
      const type = ch.type ?? 'text';
      if (!CHANNEL_TYPES.has(type)) errors.push(`Kanal "${ch.name}": Typ "${type}" wird nicht unterstützt`);
      checkRoleRefs(ch.roles, `Kanal "${ch.name}"`);
      checkRoleRefs(ch.writers, `Kanal "${ch.name}"`);
      const access = { ...catAccess, ...pickAccess(ch) };
      return {
        name: normalizeName(ch.name, type),
        type,
        topic: ch.topic,
        message: ch.message,
        access,
        overwrites: toOverwriteSpec(access),
      };
    });

    return { name: cat.name, access: catAccess, overwrites: toOverwriteSpec(catAccess), channels };
  });

  if (errors.length) throw new Error(`Konfiguration ungültig:\n- ${errors.join('\n- ')}`);
  return { roles, categories };
}

// Übersetzt { roles, readOnly, writers } in Discord-Overwrites (noch mit Rollennamen).
// Rollen-Overwrites schlagen @everyone-Overwrites, daher reicht "deny" bei @everyone.
export function toOverwriteSpec({ roles, readOnly, writers = [] }) {
  const map = new Map();
  const entry = (target) => {
    if (!map.has(target)) map.set(target, { target, allow: [], deny: [] });
    return map.get(target);
  };

  if (roles) {
    entry(EVERYONE).deny.push('ViewChannel');
    roles.forEach((r) => entry(r).allow.push('ViewChannel'));
  }
  if (readOnly) {
    entry(EVERYONE).deny.push(...WRITE_PERMS);
    writers.forEach((w) => entry(w).allow.push(...WRITE_PERMS));
  }
  return [...map.values()];
}
