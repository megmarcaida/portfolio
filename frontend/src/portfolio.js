const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
const hasTextKeys = (value, keys) => isRecord(value) && keys.every((key) => hasText(value[key]));
const isStringList = (value) => Array.isArray(value) && value.length > 0 && value.every(hasText);
const isOptionalText = (value) => value === null || hasText(value);

export function isSafeHttpUrl(value) {
  try {
    const url = new URL(value);

    return ['https:', 'http:'].includes(url.protocol)
      && url.username === ''
      && url.password === '';
  } catch {
    return false;
  }
}

const isLink = (value) => hasTextKeys(value, ['label', 'url']) && isSafeHttpUrl(value.url);

export function isPortfolio(value) {
  if (!isRecord(value)) {
    return false;
  }

  const profile = value.profile;
  const profileIsValid = hasTextKeys(profile, [
    'name',
    'title',
    'location',
    'email',
    'linkedin',
    'intro',
    'about',
  ])
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)
    && isSafeHttpUrl(profile.linkedin)
    && isStringList(profile.languages)
    && (profile.resumeUrl === null || isSafeHttpUrl(profile.resumeUrl));

  const projectsAreValid = Array.isArray(value.projects)
    && value.projects.length > 0
    && new Set(value.projects.map((project) => project?.slug)).size === value.projects.length
    && value.projects.every((project) => hasTextKeys(project, [
      'slug',
      'name',
      'summary',
    ])
      && /^[a-z0-9-]+$/.test(project.slug)
      && isOptionalText(project.contribution)
      && Array.isArray(project.stack)
      && project.stack.every(hasText)
      && Array.isArray(project.links)
      && project.links.every(isLink));

  const experienceIsValid = Array.isArray(value.experience)
    && value.experience.length > 0
    && value.experience.every((item) => hasTextKeys(item, ['company', 'role', 'description'])
      && isOptionalText(item.via)
      && isOptionalText(item.dates)
      && isStringList(item.highlights));

  const expertiseIsValid = Array.isArray(value.expertise)
    && value.expertise.length > 0
    && value.expertise.every((item) => hasText(item.name) && isStringList(item.skills));

  const ratings = value.skillRatings;
  const ratingsAreValid = ratings === undefined
    || (Array.isArray(ratings) && ratings.length > 0
      && ratings.every((item) => hasTextKeys(item, ['name'])
        && (item.score === null || (Number.isInteger(item.score) && item.score >= 1 && item.score <= 10)))
      && new Set(ratings.map((item) => item.name)).size === ratings.length);

  const additionalIsValid = Array.isArray(value.additional)
    && value.additional.length > 0
    && value.additional.every((item) => hasTextKeys(item, ['name', 'description']));

  const approachIsValid = Array.isArray(value.approach)
    && value.approach.length > 0
    && value.approach.every((item) => hasTextKeys(item, ['name', 'description']));

  const educationIsValid = hasTextKeys(value.education, ['degree', 'focus', 'school', 'dates']);

  const recognitionIsValid = Array.isArray(value.recognition)
    && value.recognition.length > 0
    && value.recognition.every((item) => hasTextKeys(item, ['year', 'title', 'description']));

  return profileIsValid
    && projectsAreValid
    && experienceIsValid
    && expertiseIsValid
    && ratingsAreValid
    && additionalIsValid
    && approachIsValid
    && educationIsValid
    && recognitionIsValid;
}

function normalizeApiBaseUrl(value) {
  if (!hasText(value) || !isSafeHttpUrl(value)) {
    return null;
  }

  const url = new URL(value);
  url.search = '';
  url.hash = '';

  return url.toString().replace(/\/+$/, '');
}

export async function loadPortfolio({
  baseUrl,
  bundled,
  signal,
  fetchImpl = fetch,
  timeoutMs = 4000,
}) {
  const apiBaseUrl = normalizeApiBaseUrl(baseUrl);

  if (!apiBaseUrl || signal?.aborted) {
    return bundled;
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);

  signal?.addEventListener('abort', abort, { once: true });

  try {
    const response = await fetchImpl(`${apiBaseUrl}/portfolio`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    });

    if (!response.ok) {
      return bundled;
    }

    const data = await response.json();

    return isPortfolio(data) ? data : bundled;
  } catch {
    return bundled;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
