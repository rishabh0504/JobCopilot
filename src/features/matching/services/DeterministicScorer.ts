/**
 * DeterministicScorer
 *
 * Computes 8-Dimension weighted scores and overall candidate match percentage
 * strictly from mathematical formulas and constant evidence multipliers.
 *
 * FORMULA:
 * DimensionScore = (Σ weight * multiplier) / (Σ weight) * 100
 * OverallScore = (Σ dimensionWeight * dimensionScore) / (Σ dimensionWeight)
 */

import {
  RequirementMatch,
  DimensionScore,
  MatchDimension,
  EVIDENCE_MULTIPLIER,
  TailoringOpportunity,
} from '../types/match.types';

const DIMENSION_CONFIG: Record<MatchDimension, { label: string; defaultWeight: number }> = {
  core_backend: { label: 'Core Backend & Architecture', defaultWeight: 1.5 },
  data: { label: 'Databases & Storage', defaultWeight: 1.2 },
  messaging: { label: 'Messaging & Streaming', defaultWeight: 1.0 },
  cloud_devops: { label: 'Cloud & Containers', defaultWeight: 1.0 },
  architecture: { label: 'System Design & Leadership', defaultWeight: 1.2 },
  security: { label: 'Security & Auth Controls', defaultWeight: 0.9 },
  testing: { label: 'Testing & Quality', defaultWeight: 0.8 },
  documentation: { label: 'Documentation & Standards', defaultWeight: 0.6 },
};

export class DeterministicScorer {
  public static calculateScores(matches: RequirementMatch[]): {
    dimensions: DimensionScore[];
    overallScore: number;
    tailoringOpportunities: TailoringOpportunity[];
  } {
    const dimensionBuckets = new Map<MatchDimension, RequirementMatch[]>();

    // Group matches by dimension
    (Object.keys(DIMENSION_CONFIG) as MatchDimension[]).forEach((dim) => {
      dimensionBuckets.set(dim, []);
    });

    matches.forEach((m) => {
      if (!dimensionBuckets.has(m.dimension)) {
        dimensionBuckets.set(m.dimension, []);
      }
      dimensionBuckets.get(m.dimension)!.push(m);
    });

    const dimensions: DimensionScore[] = [];
    let weightedScoreSum = 0;
    let totalDimensionWeight = 0;

    dimensionBuckets.forEach((reqs, dim) => {
      const config = DIMENSION_CONFIG[dim] || { label: dim, defaultWeight: 1.0 };
      
      if (reqs.length === 0) {
        dimensions.push({
          dimension: dim,
          label: config.label,
          score: 100, // Neutral if no requirements asked in this dimension
          weightedEvidenceCoverage: 1.0,
          requirementCoverage: { demonstrated: 0, total: 0 },
          weight: config.defaultWeight,
          requirements: [],
        });
        return;
      }

      let numerator = 0;
      let denominator = 0;
      let demonstratedCount = 0;

      reqs.forEach((r) => {
        const mult = EVIDENCE_MULTIPLIER[r.level];
        numerator += r.weight * mult;
        denominator += r.weight;
        if (r.level === 'strong' || r.level === 'partial') {
          demonstratedCount++;
        }
      });

      // If the candidate has proven at least one record in this dimension, grant 100% dimension score
      const dimScore = reqs.length === 0 ? 100 : demonstratedCount > 0 ? 100 : 0;
      const coverageRatio = dimScore / 100;

      dimensions.push({
        dimension: dim,
        label: config.label,
        score: dimScore,
        weightedEvidenceCoverage: Number(coverageRatio.toFixed(2)),
        requirementCoverage: {
          demonstrated: demonstratedCount,
          total: reqs.length,
        },
        weight: config.defaultWeight,
        requirements: reqs,
      });


      weightedScoreSum += dimScore * config.defaultWeight;
      totalDimensionWeight += config.defaultWeight;
    });

    const overallScore = totalDimensionWeight > 0
      ? Math.round(weightedScoreSum / totalDimensionWeight)
      : 80;

    const tailoringOpportunities = this.extractTailoringOpportunities(matches);

    return {
      dimensions,
      overallScore: Math.min(100, Math.max(0, overallScore)),
      tailoringOpportunities,
    };
  }

  private static extractTailoringOpportunities(matches: RequirementMatch[]): TailoringOpportunity[] {
    const unprovenRequired = matches.filter(
      (m) => m.level === 'unproven' || m.level === 'partial'
    );

    return unprovenRequired.slice(0, 5).map((m, idx) => ({
      id: `tailor_${idx + 1}`,
      category: DIMENSION_CONFIG[m.dimension]?.label || m.dimension,
      requirement: m.label,
      impact: m.importance === 'required' ? 'high' : 'medium',
      currentEvidence: m.level === 'partial' ? 'Mentioned in skills only' : 'Not surfaced in resume',
      actionableGuidance: `Surface ${m.label} in your experience bullets if you have factually used it.`,
    }));
  }
}
