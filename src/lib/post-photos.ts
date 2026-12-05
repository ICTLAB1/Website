import { PHOTOS, type SitePhoto } from "@/lib/page-photos";

/**
 * A picture for an article card.
 *
 * Articles carry no cover image of their own, so a card borrows one of the licensed stock
 * photographs already on the site (see `docs/image-licences.md`), chosen by the article's
 * category and then varied by its slug so neighbouring cards do not repeat. They are
 * pictures of a subject, never of people or places that belong to TechZoid, and their alt
 * text says what they show.
 */
const BY_TOPIC: Array<[RegExp, SitePhoto[]]> = [
  [/cyber|security/i, [PHOTOS.security, PHOTOS.datacentre]],
  [/cloud/i, [PHOTOS.cloud, PHOTOS.datacentre]],
  [/autodesk|cad|bim|architect/i, [PHOTOS.design, PHOTOS.construction]],
  [/government|gem/i, [PHOTOS.government, PHOTOS.boardroom]],
  [/procurement|asset|buying/i, [PHOTOS.boardroom, PHOTOS.team]],
  [/microsoft|office|365|productivity/i, [PHOTOS.workplace, PHOTOS.team, PHOTOS.boardroom]],
  [/adobe|creative|design/i, [PHOTOS.design, PHOTOS.workplace]],
  [/licen/i, [PHOTOS.team, PHOTOS.boardroom, PHOTOS.workplace]],
];

export function postPhoto(category: string, slug: string): SitePhoto {
  const pool = BY_TOPIC.find(([pattern]) => pattern.test(category))?.[1] ?? [PHOTOS.workplace, PHOTOS.team];
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return pool[hash % pool.length]!;
}
