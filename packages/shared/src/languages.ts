/**
 * Publication languages.
 *
 * Requirement R5 names three languages: Bengali, Hindi and English
 * (TECHNICAL_ARCHITECTURE.md section 14.4). Codes are ISO 639-1.
 */
export const LANGUAGES = ["bn", "hi", "en"] as const;

export type Language = (typeof LANGUAGES)[number];

/**
 * Languages that must each be verified before a version can be published.
 *
 * "Until D36 is decided, the publish function requires three verified
 * languages" (TECHNICAL_ARCHITECTURE.md L2173). D36 is OPEN. Changing this
 * list is a founder decision, not a code change.
 */
export const REQUIRED_PUBLICATION_LANGUAGES: readonly Language[] = LANGUAGES;

export function isLanguage(value: string): value is Language {
  return (LANGUAGES as readonly string[]).includes(value);
}
