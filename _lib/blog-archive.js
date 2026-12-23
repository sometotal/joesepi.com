// Helpers for the 2005-2012 WordPress blog archive (/blog/).
// The post files keep their original links and image addresses. These helpers
// adjust the rendered HTML so an old post still works as a page today.

const FIRST_YEAR = 2005
const LAST_YEAR = 2012

// Sites whose old addresses are still good. Every other outside link is sent
// to the Wayback Machine, as it was around the date of the post, because many
// of these domains have since lapsed or changed hands.
const LIVE_HOSTS = [
  'bandcamp.com',
  'comedyminusone.com',
  'dougjohnmichael.com',
  'electricalaudio.com',
  'nps.gov',
  'wikipedia.org',
  'youtube.com'
]

const OWN_HOST = /^https?:\/\/(?:www\.)?joesepi\.com(?=\/|$)/i

function isArchivePost(item) {
  const year = item.date.getUTCFullYear()
  return item.inputPath.includes('/posts/') && year >= FIRST_YEAR && year <= LAST_YEAR
}

function waybackUrl(url, date) {
  const stamp = new Date(date).toISOString().slice(0, 10).replace(/-/g, '')
  return `https://web.archive.org/web/${stamp}/${url}`
}

function isLiveHost(url) {
  const host = url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase()
  return LIVE_HOSTS.some(live => host === live || host.endsWith('.' + live))
}

function archiveLink(href, date) {
  // One old link has a stray space before the host name.
  href = href.trim().replace(/^(https?:\/\/)(?:%20|\s)+/i, '$1')
  if (OWN_HOST.test(href)) href = href.replace(OWN_HOST, '') || '/'

  if (href.startsWith('/') && !href.startsWith('//')) {
    if (href === '/' || href.startsWith('/wp-content/')) return href
    const post = href.match(/^\/blog(\/\d{4}\/\d{2}\/\d{2}\/.+)$/)
    if (post) return post[1]
    if (href === '/blog/?p=23') return '/2006/05/31/second-show-photos/'
    // Old galleries, session pages and MP3s that are no longer on the site.
    return waybackUrl('http://www.joesepi.com' + href, date)
  }

  if (!/^https?:\/\//i.test(href) || isLiveHost(href)) return href
  return waybackUrl(href, date)
}

function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'))
  return match ? match[1] || match[2] || '' : ''
}

function archiveImage(tag, photos) {
  const original = attribute(tag, 'src')
  const src = original.replace(OWN_HOST, '')
  if (src.startsWith('/wp-content/')) return tag.replace(original, src)
  const photo = photos[original]
  if (photo && photo.standIn) {
    // A different picture in place of a lost one, with a caption that says so.
    return `<span class="stand-in-photo"><img src="${photo.standIn}" alt="${photo.alt}"><span>${photo.caption}</span></span>`
  }
  if (photo) return tag.replace(original, photo)

  const caption = attribute(tag, 'title') || attribute(tag, 'alt')
  return `<span class="lost-photo">Photo not saved${caption ? ': ' + caption : ''}</span>`
}

function archiveHtml(html, date, photos) {
  return String(html)
    .replace(/<img\b[^>]*>/gi, tag => archiveImage(tag, photos || {}))
    .replace(/(<a\b[^>]*?\shref=")([^"]*)(")/gi, (_, before, href, after) =>
      before + archiveLink(href, date) + after)
}

function groupByYear(items) {
  const years = new Map()
  for (const item of items) {
    const year = new Date(item.date).getUTCFullYear()
    if (!years.has(year)) years.set(year, [])
    years.get(year).push(item)
  }
  return [...years].map(([year, entries]) => ({ year, entries }))
}

module.exports = { isArchivePost, archiveHtml, groupByYear }
