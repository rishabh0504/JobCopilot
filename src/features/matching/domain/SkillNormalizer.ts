/**
 * SkillNormalizer
 *
 * Normalizes any free-form raw skill or requirement name into a canonical skill ID
 * using the deterministic SKILL_TAXONOMY mapping.
 */

import { SKILL_TAXONOMY, CanonicalSkillDefinition } from './SkillTaxonomy';
import { MatchDimension } from '../types/match.types';

export class SkillNormalizer {
  private static aliasMap: Map<string, CanonicalSkillDefinition> = new Map();

  static {
    for (const def of SKILL_TAXONOMY) {
      this.aliasMap.set(def.id.toLowerCase(), def);
      this.aliasMap.set(def.name.toLowerCase(), def);
      for (const alias of def.aliases) {
        this.aliasMap.set(alias.toLowerCase(), def);
      }
    }
  }

  public static normalize(rawSkill: string): {
    canonicalId: string;
    canonicalName: string;
    dimension: MatchDimension;
  } {
    const cleaned = rawSkill.toLowerCase().trim().replace(/[^a-z0-9.+_\s-]/g, '');

    // 1. Direct match in alias map
    if (this.aliasMap.has(cleaned)) {
      const def = this.aliasMap.get(cleaned)!;
      return {
        canonicalId: def.id,
        canonicalName: def.name,
        dimension: def.dimension,
      };
    }

    // 2. Substring matching for phrases (e.g. "strong node.js knowledge" -> node.js)
    for (const def of SKILL_TAXONOMY) {
      if (def.aliases.some(a => cleaned.includes(a.toLowerCase()))) {
        return {
          canonicalId: def.id,
          canonicalName: def.name,
          dimension: def.dimension,
        };
      }
    }

    // 3. Fallback unmapped skill
    return {
      canonicalId: cleaned.replace(/\s+/g, '_'),
      canonicalName: rawSkill.trim(),
      dimension: this.inferDimension(cleaned),
    };
  }

  private static inferDimension(cleaned: string): MatchDimension {
    if (/data|sql|query|table|schema|storage/i.test(cleaned)) return 'data';
    if (/queue|stream|message|event|broker/i.test(cleaned)) return 'messaging';
    if (/cloud|infra|deploy|container|pipeline|k8s|serverless/i.test(cleaned)) return 'cloud_devops';
    if (/auth|security|protect|token|crypto|compliance/i.test(cleaned)) return 'security';
    if (/test|qa|spec|mock|coverage/i.test(cleaned)) return 'testing';
    if (/doc|diagram|spec|standard|openapi/i.test(cleaned)) return 'documentation';
    if (/architect|design|lead|scale|distribute/i.test(cleaned)) return 'architecture';
    return 'core_backend';
  }
}
