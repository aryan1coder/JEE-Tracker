import type {
  Chapter,
  ChapterDifficulty,
  ChapterPriority,
  ClassLevel,
  Subject,
} from '../types';

export interface SyllabusSeedItem {
  id: string;
  subject: Subject;
  name: string;
  classLevel: ClassLevel;
  priority: ChapterPriority;
  defaultDifficulty: ChapterDifficulty;
  prerequisites: readonly string[];
}

/**
 * Single Canonical Official NTA JEE Main Paper 1 Syllabus (57 units: 20 Physics, 21 Chemistry, 16 Mathematics).
 * Initial priorities and prerequisites reflect academic dependency structure, NOT guaranteed exam weightage.
 */
export const JEE_MAIN_SYLLABUS: readonly SyllabusSeedItem[] = [
  // ================= PHYSICS (Class 11 — 10 units) =================
  { id: 'phy-11-units', subject: 'Physics', name: 'Units and Measurements', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: [] },
  { id: 'phy-11-kinematics', subject: 'Physics', name: 'Kinematics', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['phy-11-units'] },
  { id: 'phy-11-laws-of-motion', subject: 'Physics', name: 'Laws of Motion', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['phy-11-kinematics'] },
  { id: 'phy-11-work-energy-power', subject: 'Physics', name: 'Work, Energy and Power', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['phy-11-laws-of-motion'] },
  { id: 'phy-11-rotational-motion', subject: 'Physics', name: 'Rotational Motion', classLevel: 'Class 11', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: ['phy-11-work-energy-power'] },
  { id: 'phy-11-gravitation', subject: 'Physics', name: 'Gravitation', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['phy-11-work-energy-power'] },
  { id: 'phy-11-properties-solids-liquids', subject: 'Physics', name: 'Properties of Solids and Liquids', classLevel: 'Class 11', priority: 'MEDIUM', defaultDifficulty: 'MODERATE', prerequisites: ['phy-11-laws-of-motion'] },
  { id: 'phy-11-thermodynamics', subject: 'Physics', name: 'Thermodynamics', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['phy-11-work-energy-power'] },
  { id: 'phy-11-ktg', subject: 'Physics', name: 'Kinetic Theory of Gases', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['phy-11-thermodynamics'] },
  { id: 'phy-11-oscillations-waves', subject: 'Physics', name: 'Oscillations and Waves', classLevel: 'Class 11', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: ['phy-11-kinematics', 'phy-11-laws-of-motion'] },

  // ================= PHYSICS (Class 12 — 10 units) =================
  { id: 'phy-12-electrostatics', subject: 'Physics', name: 'Electrostatics', classLevel: 'Class 12', priority: 'CRITICAL', defaultDifficulty: 'HARD', prerequisites: ['phy-11-work-energy-power', 'phy-11-gravitation'] },
  { id: 'phy-12-current-electricity', subject: 'Physics', name: 'Current Electricity', classLevel: 'Class 12', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['phy-12-electrostatics'] },
  { id: 'phy-12-magnetic-effects', subject: 'Physics', name: 'Magnetic Effects of Current and Magnetism', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['phy-12-current-electricity'] },
  { id: 'phy-12-emi-ac', subject: 'Physics', name: 'Electromagnetic Induction and Alternating Currents', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'HARD', prerequisites: ['phy-12-magnetic-effects'] },
  { id: 'phy-12-em-waves', subject: 'Physics', name: 'Electromagnetic Waves', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'EASY', prerequisites: ['phy-12-emi-ac'] },
  { id: 'phy-12-optics', subject: 'Physics', name: 'Optics (Ray and Wave Optics)', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: ['phy-11-oscillations-waves'] },
  { id: 'phy-12-dual-nature', subject: 'Physics', name: 'Dual Nature of Matter and Radiation', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: [] },
  { id: 'phy-12-atoms-nuclei', subject: 'Physics', name: 'Atoms and Nuclei', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['phy-12-dual-nature'] },
  { id: 'phy-12-electronic-devices', subject: 'Physics', name: 'Electronic Devices', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['phy-12-current-electricity'] },
  { id: 'phy-12-experimental-skills', subject: 'Physics', name: 'Experimental Skills', classLevel: 'Class 12', priority: 'LOW', defaultDifficulty: 'EASY', prerequisites: ['phy-11-units'] },

  // ================= CHEMISTRY (Class 11 — 10 units) =================
  { id: 'chem-11-basic-concepts', subject: 'Chemistry', name: 'Some Basic Concepts in Chemistry', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'EASY', prerequisites: [] },
  { id: 'chem-11-atomic-structure', subject: 'Chemistry', name: 'Atomic Structure', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-basic-concepts'] },
  { id: 'chem-11-chemical-bonding', subject: 'Chemistry', name: 'Chemical Bonding and Molecular Structure', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-atomic-structure'] },
  { id: 'chem-11-thermodynamics', subject: 'Chemistry', name: 'Chemical Thermodynamics', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'HARD', prerequisites: ['chem-11-basic-concepts'] },
  { id: 'chem-11-equilibrium', subject: 'Chemistry', name: 'Equilibrium', classLevel: 'Class 11', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: ['chem-11-thermodynamics'] },
  { id: 'chem-11-redox', subject: 'Chemistry', name: 'Redox Reactions', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['chem-11-basic-concepts'] },
  { id: 'chem-11-periodicity', subject: 'Chemistry', name: 'Classification of Elements and Periodicity in Properties', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['chem-11-atomic-structure'] },
  { id: 'chem-11-goc', subject: 'Chemistry', name: 'Some Basic Principles of Organic Chemistry (GOC)', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-chemical-bonding'] },
  { id: 'chem-11-hydrocarbons', subject: 'Chemistry', name: 'Hydrocarbons', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-goc'] },
  { id: 'chem-11-purification', subject: 'Chemistry', name: 'Purification and Characterisation of Organic Compounds', classLevel: 'Class 11', priority: 'LOW', defaultDifficulty: 'EASY', prerequisites: ['chem-11-goc'] },

  // ================= CHEMISTRY (Class 12 — 11 units) =================
  { id: 'chem-12-solutions', subject: 'Chemistry', name: 'Solutions', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['chem-11-basic-concepts'] },
  { id: 'chem-12-electrochemistry', subject: 'Chemistry', name: 'Electrochemistry', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-redox', 'chem-11-thermodynamics'] },
  { id: 'chem-12-chemical-kinetics', subject: 'Chemistry', name: 'Chemical Kinetics', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['chem-11-basic-concepts'] },
  { id: 'chem-12-p-block', subject: 'Chemistry', name: 'p-Block Elements', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-periodicity', 'chem-11-chemical-bonding'] },
  { id: 'chem-12-d-f-block', subject: 'Chemistry', name: 'd- and f-Block Elements', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: ['chem-11-periodicity'] },
  { id: 'chem-12-coordination', subject: 'Chemistry', name: 'Coordination Compounds', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-chemical-bonding', 'chem-12-d-f-block'] },
  { id: 'chem-12-halogens', subject: 'Chemistry', name: 'Organic Compounds Containing Halogens', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-goc', 'chem-11-hydrocarbons'] },
  { id: 'chem-12-oxygen', subject: 'Chemistry', name: 'Organic Compounds Containing Oxygen (Alcohols, Phenols, Ethers, Aldehydes, Ketones, Carboxylic Acids)', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'HARD', prerequisites: ['chem-11-goc', 'chem-12-halogens'] },
  { id: 'chem-12-nitrogen', subject: 'Chemistry', name: 'Organic Compounds Containing Nitrogen (Amines, Diazonium Salts)', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'MODERATE', prerequisites: ['chem-11-goc', 'chem-12-oxygen'] },
  { id: 'chem-12-biomolecules', subject: 'Chemistry', name: 'Biomolecules', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'EASY', prerequisites: ['chem-11-goc'] },
  { id: 'chem-12-practical-chemistry', subject: 'Chemistry', name: 'Principles Related to Practical Chemistry', classLevel: 'Class 12', priority: 'LOW', defaultDifficulty: 'EASY', prerequisites: ['chem-11-redox'] },

  // ================= MATHEMATICS (Class 11 — 9 units) =================
  { id: 'math-11-sets-relations-functions', subject: 'Mathematics', name: 'Sets, Relations and Functions', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'EASY', prerequisites: [] },
  { id: 'math-11-complex-quadratic', subject: 'Mathematics', name: 'Complex Numbers and Quadratic Equations', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['math-11-sets-relations-functions'] },
  { id: 'math-11-permutations-combinations', subject: 'Mathematics', name: 'Permutations and Combinations', classLevel: 'Class 11', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: [] },
  { id: 'math-11-binomial-theorem', subject: 'Mathematics', name: 'Binomial Theorem and its Simple Applications', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['math-11-permutations-combinations'] },
  { id: 'math-11-sequences-series', subject: 'Mathematics', name: 'Sequence and Series', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: [] },
  { id: 'math-11-straight-lines-circles', subject: 'Mathematics', name: 'Coordinate Geometry: Straight Lines and Circles', classLevel: 'Class 11', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['math-11-sets-relations-functions'] },
  { id: 'math-11-conic-sections', subject: 'Mathematics', name: 'Coordinate Geometry: Conic Sections (Parabola, Ellipse, Hyperbola)', classLevel: 'Class 11', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: ['math-11-straight-lines-circles'] },
  { id: 'math-11-trigonometry', subject: 'Mathematics', name: 'Trigonometry', classLevel: 'Class 11', priority: 'MEDIUM', defaultDifficulty: 'MODERATE', prerequisites: ['math-11-sets-relations-functions'] },
  { id: 'math-11-statistics', subject: 'Mathematics', name: 'Statistics', classLevel: 'Class 11', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: [] },

  // ================= MATHEMATICS (Class 12 — 7 units) =================
  { id: 'math-12-matrices-determinants', subject: 'Mathematics', name: 'Matrices and Determinants', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'EASY', prerequisites: [] },
  { id: 'math-12-limits-continuity-diff', subject: 'Mathematics', name: 'Limit, Continuity and Differentiability', classLevel: 'Class 12', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: ['math-11-sets-relations-functions', 'math-11-trigonometry'] },
  { id: 'math-12-applications-derivatives', subject: 'Mathematics', name: 'Applications of Derivatives', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: ['math-12-limits-continuity-diff'] },
  { id: 'math-12-integral-calculus', subject: 'Mathematics', name: 'Integral Calculus (Indefinite and Definite)', classLevel: 'Class 12', priority: 'MEDIUM', defaultDifficulty: 'HARD', prerequisites: ['math-12-limits-continuity-diff'] },
  { id: 'math-12-differential-equations', subject: 'Mathematics', name: 'Differential Equations', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['math-12-integral-calculus'] },
  { id: 'math-12-vectors-3d', subject: 'Mathematics', name: 'Vector Algebra and Three Dimensional Geometry', classLevel: 'Class 12', priority: 'CRITICAL', defaultDifficulty: 'MODERATE', prerequisites: [] },
  { id: 'math-12-probability', subject: 'Mathematics', name: 'Probability', classLevel: 'Class 12', priority: 'HIGH', defaultDifficulty: 'MODERATE', prerequisites: ['math-11-permutations-combinations'] },
] as const;

export function buildInitialChapters(nowIso: string): Chapter[] {
  return JEE_MAIN_SYLLABUS.map((item) => ({
    id: item.id,
    subject: item.subject,
    name: item.name,
    classLevel: item.classLevel,
    priority: item.priority,
    manualPriorityOverride: null,
    syllabusStatus: 'OFFICIAL',
    prerequisites: [...item.prerequisites],
    userDifficulty: item.defaultDifficulty,
    lastStudiedDate: null,
    status: 'NOT STARTED',
    confidence: 1,
    pyqsAttempted: 0,
    pyqsCorrect: 0,
    lastRevisionDate: null,
    notes: '',
    updatedAt: nowIso,
  }));
}
