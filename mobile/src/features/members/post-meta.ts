/** The line under a trainer's name: their role, when it was posted and, once changed, "edited". */
export function postMeta(parts: { role: string; moment: string; edited?: string }): string {
  return [parts.role, parts.moment, parts.edited].filter(Boolean).join(' · ');
}
