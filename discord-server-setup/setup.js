#!/usr/bin/env node
// Richtet einen bestehenden Discord-Server anhand von server-config.json ein.
//   node setup.js --dry-run   zeigt nur, was passieren würde (ohne Token: reiner Offline-Plan)
//   node setup.js             legt fehlende Rollen, Kategorien und Kanäle an
//   node setup.js --sync      gleicht zusätzlich bestehende Rollen/Kanäle an die Konfiguration an
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { ChannelType, Client, Events, GatewayIntentBits, PermissionFlagsBits } from 'discord.js';
import { buildPlan, EVERYONE } from './plan.js';

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const SYNC = args.includes('--sync');
const configPath = args.find((a) => a.startsWith('--config='))?.slice(9) ?? new URL('./server-config.json', import.meta.url);
const REASON = 'Automatisches Server-Setup';
const TYPES = { text: ChannelType.GuildText, voice: ChannelType.GuildVoice };

if (args.includes('--help')) {
  console.log('Nutzung: node setup.js [--dry-run] [--sync] [--config=pfad.json]');
  process.exit(0);
}

const log = (icon, msg) => console.log(`${icon}  ${msg}`);
const flags = (names) => names.map((p) => PermissionFlagsBits[p]);

function printOfflinePlan(plan) {
  log('ℹ️', 'Offline-Plan (kein DISCORD_TOKEN/GUILD_ID gesetzt), Konfiguration ist gültig.\n');
  console.log('Rollen (oben = höchste):');
  plan.roles.forEach((r) => console.log(`  • ${r.name}  [${(r.permissions ?? []).join(', ') || 'keine Sonderrechte'}]`));
  plan.categories.forEach((cat) => {
    console.log(`\n${cat.name}`);
    cat.channels.forEach((ch) => {
      const who = ch.access.roles ? ch.access.roles.join(', ') || 'nur Admins' : 'alle';
      const ro = ch.access.readOnly ? ` | schreiben: ${(ch.access.writers ?? []).join(', ') || 'niemand'}` : '';
      console.log(`  ${ch.type === 'voice' ? '🔊' : '#'} ${ch.name}  (sichtbar: ${who}${ro})`);
    });
  });
}

async function ensureRoles(guild, me, plan) {
  const ids = new Map([[EVERYONE, guild.roles.everyone.id]]);
  for (const r of plan.roles) {
    const data = {
      name: r.name,
      color: r.color,
      hoist: r.hoist ?? false,
      mentionable: r.mentionable ?? false,
      permissions: flags(r.permissions ?? []),
    };
    let role = guild.roles.cache.find((x) => x.name === r.name);
    if (!role) {
      if (!DRY) role = await guild.roles.create({ ...data, reason: REASON });
      log('➕', `Rolle "${r.name}" ${DRY ? 'würde angelegt' : 'angelegt'}`);
    } else if (SYNC) {
      if (role.position >= me.roles.highest.position) {
        log('⚠️', `Rolle "${r.name}" liegt über der Bot-Rolle, übersprungen`);
      } else {
        if (!DRY) await role.edit({ ...data, reason: REASON });
        log('🔄', `Rolle "${r.name}" ${DRY ? 'würde aktualisiert' : 'aktualisiert'}`);
      }
    } else {
      log('✔️', `Rolle "${r.name}" existiert bereits`);
    }
    if (role) ids.set(r.name, role.id);
  }
  return ids;
}

const resolveOverwrites = (spec, ids) =>
  spec.map((o) => ({ id: ids.get(o.target), allow: flags(o.allow), deny: flags(o.deny) }));

async function ensureChannel(guild, { name, type, parent, topic, overwrites, message }, label) {
  const candidates = guild.channels.cache.filter((c) => c.type === type && c.name === name);
  const existing = candidates.find((c) => c.parentId === (parent?.id ?? null)) ?? candidates.first();

  if (!existing) {
    if (DRY) return log('➕', `${label} würde angelegt`);
    const created = await guild.channels.create({
      name,
      type,
      parent: parent?.id,
      topic: type === ChannelType.GuildText ? topic : undefined,
      permissionOverwrites: overwrites,
      reason: REASON,
    });
    log('➕', `${label} angelegt`);
    if (message) await created.send(message);
    return created;
  }

  if (SYNC) {
    if (!DRY) {
      if (type !== ChannelType.GuildCategory) {
        await existing.edit({ parent: parent?.id ?? null, topic: type === ChannelType.GuildText ? topic : undefined, reason: REASON });
      }
      await existing.permissionOverwrites.set(overwrites, REASON);
    }
    log('🔄', `${label} ${DRY ? 'würde aktualisiert' : 'aktualisiert'}`);
  } else {
    log('✔️', `${label} existiert bereits`);
  }
  return existing;
}

async function run(guild) {
  await Promise.all([guild.roles.fetch(), guild.channels.fetch()]);
  const me = await guild.members.fetchMe();
  const missing = ['ManageRoles', 'ManageChannels'].filter((p) => !me.permissions.has(PermissionFlagsBits[p]));
  if (missing.length) throw new Error(`Dem Bot fehlen Rechte: ${missing.join(', ')}`);

  log('🏠', `Server: ${guild.name}${DRY ? '  (Probelauf, nichts wird geändert)' : ''}`);
  const ids = await ensureRoles(guild, me, plan);

  for (const cat of plan.categories) {
    const parent = await ensureChannel(
      guild,
      { name: cat.name, type: ChannelType.GuildCategory, overwrites: resolveOverwrites(cat.overwrites, ids) },
      `Kategorie "${cat.name}"`,
    );
    for (const ch of cat.channels) {
      await ensureChannel(
        guild,
        { ...ch, type: TYPES[ch.type], parent, overwrites: resolveOverwrites(ch.overwrites, ids) },
        `  Kanal ${ch.type === 'voice' ? '🔊' : '#'}${ch.name}`,
      );
    }
  }
  log('✅', DRY ? 'Probelauf beendet.' : 'Setup abgeschlossen.');
}

const config = JSON.parse(await readFile(configPath, 'utf8'));
const plan = buildPlan(config);
const { DISCORD_TOKEN: token, GUILD_ID: guildId } = process.env;

if (!token || !guildId) {
  if (DRY) {
    printOfflinePlan(plan);
    process.exit(0);
  }
  console.error('❌ DISCORD_TOKEN und GUILD_ID müssen in .env gesetzt sein (siehe .env.example).');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const ready = new Promise((resolve) => client.once(Events.ClientReady, resolve));
try {
  await client.login(token);
  await ready;
  await run(await client.guilds.fetch(guildId));
} catch (err) {
  console.error(`❌ ${err.message}`);
  process.exitCode = 1;
} finally {
  await client.destroy();
}
