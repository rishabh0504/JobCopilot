/**
 * CandidateEvidenceStore
 *
 * Extracts and indexes discrete, immutable EvidenceAtom records from a candidate profile.
 * Every atom represents a verified FACT with provenance (company, role, source type, raw text).
 *
 * CORE RULE: "No scoring or interpretation happens in the Evidence Store."
 */

import { CandidateProfile } from '../../candidate';
import { EvidenceAtom, CandidateProfileSnapshot, MATCHING_ENGINE_VERSION } from '../types/match.types';

export class CandidateEvidenceStore {
  public static createSnapshot(
    profile: CandidateProfile,
    candidateId = 'candidate_default'
  ): CandidateProfileSnapshot {
    const evidenceAtoms: EvidenceAtom[] = [];
    let atomCounter = 100;

    // 1. Index Professional Experience bullets & technologies
    if (Array.isArray(profile.experience)) {
      profile.experience.forEach((exp, expIdx) => {
        const company = exp.company || `Company_${expIdx + 1}`;
        const role = exp.title || 'Software Engineer';
        const sourceId = `exp_${expIdx + 1}`;

        // Add role title as an evidence atom
        atomCounter++;
        evidenceAtoms.push({
          id: `E-${atomCounter}`,
          sourceType: 'experience',
          sourceId,
          company,
          role,
          text: `Role: ${role} at ${company} (${exp.startDate || ''} - ${exp.endDate || 'Present'})`,
          extractionConfidence: 1.0,
        });

        // Add each responsibility bullet
        if (Array.isArray(exp.responsibilities)) {
          exp.responsibilities.forEach((resp) => {
            if (typeof resp === 'string' && resp.trim().length > 0) {
              atomCounter++;
              evidenceAtoms.push({
                id: `E-${atomCounter}`,
                sourceType: 'experience',
                sourceId,
                company,
                role,
                text: resp.trim(),
                extractionConfidence: 1.0,
              });
            }
          });
        }

        // Add technologies listed for this company
        if (Array.isArray(exp.technologies) && exp.technologies.length > 0) {
          atomCounter++;
          evidenceAtoms.push({
            id: `E-${atomCounter}`,
            sourceType: 'experience',
            sourceId,
            company,
            role,
            text: `Technologies used at ${company}: ${exp.technologies.join(', ')}`,
            extractionConfidence: 1.0,
          });
        }
      });
    }

    // 2. Index Skills Matrix
    if (Array.isArray(profile.skills)) {
      profile.skills.forEach((skill, skillIdx) => {
        if (skill && skill.name) {
          atomCounter++;
          evidenceAtoms.push({
            id: `E-${atomCounter}`,
            sourceType: 'skills',
            sourceId: `skill_${skillIdx + 1}`,
            text: `Technical Skill: ${skill.name}${skill.yearsOfExperience ? ` (${skill.yearsOfExperience}y)` : ''}${skill.proficiency ? ` [${skill.proficiency}]` : ''}`,
            extractionConfidence: 1.0,
          });
        }
      });
    }

    // 3. Index Projects
    if (Array.isArray(profile.projects)) {
      profile.projects.forEach((proj, projIdx) => {
        const sourceId = `proj_${projIdx + 1}`;
        atomCounter++;
        evidenceAtoms.push({
          id: `E-${atomCounter}`,
          sourceType: 'project',
          sourceId,
          text: `Project ${proj.name}: ${proj.description || ''}${proj.technologies ? ` (Tech: ${proj.technologies.join(', ')})` : ''}`,
          extractionConfidence: 1.0,
        });

        if (Array.isArray(proj.responsibilities)) {
          proj.responsibilities.forEach((r) => {
            atomCounter++;
            evidenceAtoms.push({
              id: `E-${atomCounter}`,
              sourceType: 'project',
              sourceId,
              text: `Project ${proj.name} responsibility: ${r}`,
              extractionConfidence: 1.0,
            });
          });
        }
      });
    }

    // 4. Index Education & Certifications
    if (Array.isArray(profile.education)) {
      profile.education.forEach((edu, eduIdx) => {
        atomCounter++;
        evidenceAtoms.push({
          id: `E-${atomCounter}`,
          sourceType: 'education',
          sourceId: `edu_${eduIdx + 1}`,
          text: `Degree: ${edu.degree || 'Degree'} in ${edu.field || 'Field'} from ${edu.institution || 'University'} (${edu.endDate || ''})`,
          extractionConfidence: 1.0,
        });
      });
    }

    return {
      id: `snapshot_${candidateId}_${Date.now()}`,
      candidateId,
      version: MATCHING_ENGINE_VERSION,
      createdAt: new Date().toISOString(),
      evidenceAtoms,
    };
  }
}
