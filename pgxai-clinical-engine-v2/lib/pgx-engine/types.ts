export type Gene = "CYP2D6" | "CYP2C19" | "CYP2B6" | "CYP1A2" | "CYP3A4" | "CYP3A5" | "CYP2C9" | "other";
export type Phenotype = "poor" | "intermediate" | "normal" | "rapid" | "ultrarapid" | "indeterminate" | "unknown";
export type ConfidenceLevel = "high" | "medium" | "low";
export type EvidenceLevel = "high" | "moderate" | "low" | "limited" | "demo";
export type EvidenceTier = "guideline_high" | "guideline_moderate" | "label" | "clinical_annotation" | "pathway" | "pharmgkb_annotation" | "pk_study" | "mechanistic" | "local_demo" | "limited";
export type DrugClass = "SSRI" | "SNRI" | "TCA" | "NaSSA" | "NDRI" | "Serotonin Modulator";
export type RecommendationBucket =
  | "preferred"
  | "reasonable"
  | "reasonable_with_monitoring"
  | "use_with_caution"
  | "clinical_review_required"
  | "consider_alternative"
  | "avoid"
  | "insufficient_information";
export type RuleLayer = "pgx" | "combined" | "phenoconversion" | "clinical_safety" | "preference" | "contraindication" | "answer_quality" | "missing_data" | "pathway_model" | "prior_history" | "dose_context";
export type Severity = "info" | "caution" | "warning" | "critical";
export type TestingMethod = "not_provided" | "phenotype_only" | "targeted_genotyping" | "panel_genotyping" | "sequencing" | "sequencing_plus_cnv";
export type RiskFlag = "unknown" | "no" | "yes";
export type PregnancyLactationStatus = "not_reported" | "none" | "pregnant" | "lactating" | "planning";

export type DrugId =
  | "citalopram"
  | "escitalopram"
  | "sertraline"
  | "fluoxetine"
  | "fluvoxamine"
  | "paroxetine"
  | "venlafaxine"
  | "duloxetine"
  | "desvenlafaxine"
  | "amitriptyline"
  | "nortriptyline"
  | "imipramine"
  | "clomipramine"
  | "doxepin"
  | "bupropion"
  | "mirtazapine"
  | "vortioxetine"
  | "trazodone";

export interface SourceRegistryEntry {
  source_id: string;
  name: string;
  organization: string;
  source_type: string;
  version: string;
  evidence_tier: EvidenceTier;
  last_reviewed: string;
  url?: string | null;
  notes: string;
}

export interface DrugSafetyFlags {
  sedation: "low" | "moderate" | "high";
  weightGain: "low" | "moderate" | "high";
  sexualSideEffects: "low" | "moderate" | "high";
  qt: "low" | "moderate" | "high";
  seizure: "low" | "moderate" | "high";
  overdoseToxicity: "low" | "moderate" | "high";
  hepaticCaution: boolean;
  renalCaution: boolean;
  bleeding: "low" | "moderate" | "high";
  anticholinergic: "low" | "moderate" | "high";
  activation: "low" | "moderate" | "high";
  nausea: "low" | "moderate" | "high";
  serotonergic: boolean;
}

export interface DrugDefinition {
  id: DrugId;
  name: string;
  drugClass: DrugClass;
  evidenceTier: EvidenceTier;
  evidenceConfidenceBase: number;
  primarySources: string[];
  pathways: Partial<Record<Gene, number>>;
  flags: DrugSafetyFlags;
  summary: string;
}

export interface GenePhenotypeResult {
  gene: Gene;
  diplotype?: string;
  phenotype: Phenotype;
  activityScore?: number;
  confidence: ConfidenceLevel;
  warnings: string[];
  assumptions: string[];
  alleleDetails: string[];
  methodNote: string;
  interpretation: string;
}

export type GenotypeInterpretation = GenePhenotypeResult;

export interface MedicationEntry {
  raw: string;
  normalized: string;
  canonical: string;
  categories: string[];
}

export interface PhenoconversionEvent {
  ruleId: string;
  affectedGene: Gene;
  perpetrators: MedicationEntry[];
  inhibitorStrength: "strong" | "moderate" | "weak" | "unknown";
  geneticPhenotype: Phenotype;
  functionalPhenotype: Phenotype;
  confidence: ConfidenceLevel;
  explanation: string;
}

export interface RiskFactors {
  qtRisk?: RiskFlag;
  seizureRisk?: RiskFlag;
  hepaticImpairment?: RiskFlag;
  renalImpairment?: RiskFlag;
  pregnancyLactation?: PregnancyLactationStatus;
  suicideOverdoseRisk?: RiskFlag;
  bipolarHistory?: RiskFlag;
  bleedingRisk?: RiskFlag;
  elderlyFallRisk?: RiskFlag;
  eatingDisorderHistory?: RiskFlag;
}

export interface Preferences {
  avoidSedation?: boolean;
  avoidWeightGain?: boolean;
  avoidSexualSideEffects?: boolean;
  avoidNausea?: boolean;
  avoidActivationAnxiety?: boolean;
  preferSleepHelp?: boolean;
  preferEnergizingProfile?: boolean;
  avoidAnticholinergicEffects?: boolean;
}

export interface DoseContext {
  currentDoseMg?: number;
  targetDoseMg?: number;
  doseRangePosition?: "low" | "standard" | "high" | "unknown";
  titrationSpeed?: "slow" | "normal" | "fast";
}

export interface PriorMedicationTrial {
  drug: DrugId;
  maxDose?: number;
  durationWeeks?: number;
  response: "good" | "partial" | "none" | "unknown";
  adverseEffects: string[];
  severeAdverseEvent?: boolean;
  reasonStopped?: string;
}

export interface PatientInput {
  mode?: "simple" | "detailed" | "compare";
  genotypes?: Partial<Record<Gene, string>>;
  cyp2d6Diplotype?: string;
  cyp2c19Diplotype?: string;
  cyp2b6Diplotype?: string;
  testingMethod?: TestingMethod;
  currentMedications?: string[];
  currentMedicationListKnown?: boolean;
  riskFactors?: RiskFactors;
  preferences?: Preferences;
  priorTrials?: PriorMedicationTrial[];
  priorFailedAntidepressants?: DrugId[];
  priorGoodAntidepressants?: DrugId[];
  priorAdverseEffects?: string[];
  priorTreatmentHistoryKnown?: boolean;
  doseContext?: DoseContext;
}

export type PatientContext = PatientInput & {
  cyp2d6Phenotype?: Phenotype;
  cyp2c19Phenotype?: Phenotype;
  cyp2b6Phenotype?: Phenotype;
  genotypeInterpretations?: GenePhenotypeResult[];
};

export interface RuleCondition {
  gene?: Gene;
  phenotype?: Phenotype;
  phenotypeIn?: Phenotype[];
  phenotypeType?: "genetic" | "functional";
  riskFactor?: keyof RiskFactors;
  preference?: keyof Preferences;
  value?: string | boolean | number;
  valueIn?: Array<string | boolean | number>;
  medicationCategory?: string;
  currentMedication?: string;
  drug?: DrugId;
  drug_class?: DrugClass;
  drugFlag?: keyof DrugSafetyFlags;
  missingField?: string;
  anyOf?: RuleCondition[];
  allOf?: RuleCondition[];
}

export interface RuleEffect {
  metabolismFitDelta?: number;
  exposureRiskDelta?: number;
  efficacyRiskDelta?: number;
  interactionRiskDelta?: number;
  clinicalSafetyDelta?: number;
  preferenceFitDelta?: number;
  evidenceConfidenceDelta?: number;
  missingDataPenaltyDelta?: number;
  bucketOverride?: RecommendationBucket;
  hardStop?: boolean;
  convert?: Partial<Record<Phenotype, Phenotype>>;
}

export interface RecommendationImpact {
  bucketImpact?: RecommendationBucket | null;
  action: string;
  patientText: string;
  clinicianText: string;
}

export interface RuleEvidence {
  level: "high" | "moderate" | "low";
  source_id: string;
  source_version: string;
  confidence: ConfidenceLevel;
}

export interface RuleExplainability {
  mechanism: string;
  expectedEffect: string;
  riskType: string;
}

export interface EngineRule {
  rule_id: string;
  layer: RuleLayer;
  drug?: DrugId;
  drug_class?: DrugClass;
  affected_gene?: Gene;
  conditions: { all?: RuleCondition[]; any?: RuleCondition[] };
  effect: RuleEffect;
  recommendation: RecommendationImpact;
  evidence: RuleEvidence;
  explainability: RuleExplainability;
  generatedFrom?: "clinpgx" | "local";
  sourceObjectId?: string;
  sourceObjectType?: string;
  sourceObjectName?: string;
  sourceObjectUrl?: string;
  sourceEvidenceLevel?: string;
  sourceImpactMagnitude?: string;
  sourceImpactDirection?: string;
  requiresHumanReview?: boolean;
  reviewNotes?: string[];
  supersedesLocalRuleIds?: string[];
  importedDuplicateRuleIds?: string[];
  conflictGroup?: string;
  last_reviewed?: string;
}

export interface ActivatedRule {
  id: string;
  ruleId: string;
  layer: RuleLayer;
  title: string;
  drugId?: DrugId;
  drugName?: string;
  gene?: Gene;
  severity: Severity;
  evidenceLevel: EvidenceLevel;
  sourceId: string;
  sourceCategory: string;
  explanation: string;
  recommendationText: string;
  bucketImpact?: RecommendationBucket | null;
  scoreDeltas: RuleEffect;
  evidenceWeight: number;
  mechanism?: string;
  expectedEffect?: string;
  generatedFrom?: "clinpgx" | "local";
  sourceObjectId?: string;
  sourceObjectType?: string;
  requiresHumanReview?: boolean;
  supersedesLocalRuleIds?: string[];
}

export interface Warning {
  id: string;
  severity: Severity;
  message: string;
  layer: RuleLayer;
  drugId?: DrugId;
  gene?: Gene;
  ruleId?: string;
}

export interface MissingDataImpact {
  id: string;
  missingField: string;
  field: string;
  affectedDrugs: DrugId[];
  confidencePenalty: number;
  confidenceImpact: number;
  severity: Severity;
  message: string;
}
export type MissingDataWarning = MissingDataImpact;

export interface ExplanationBlock {
  level: "patient" | "score" | "rules" | "audit" | "counterfactual";
  title: string;
  text?: string;
  items?: string[];
}

export interface CounterfactualExplanation {
  label: string;
  explanation: string;
  expectedDirection: "rank_higher" | "rank_lower" | "confidence_higher" | "safety_review_less" | "uncertain";
}

export interface PathwayAssessment {
  effectiveClearance: number;
  exposureIndex: number;
  missingGenes: Gene[];
  modeledGenes: Gene[];
  notes: string[];
}

export interface ScoreBreakdown {
  finalScore: number;
  confidenceScore: number;
  metabolismFit: number;
  exposureRisk: number;
  efficacyRisk: number;
  interactionRisk: number;
  clinicalSafety: number;
  preferenceFit: number;
  evidenceConfidence: number;
  missingDataPenalty: number;
}

export interface DrugScore extends ScoreBreakdown {
  rank: number;
  drugId: DrugId;
  drugName: string;
  drug: DrugDefinition;
  finalBucket: RecommendationBucket;
  bucket: RecommendationBucket;
  geneticPhenotypes: Record<string, GenePhenotypeResult>;
  functionalPhenotypes: Record<string, GenePhenotypeResult>;
  pathwayAssessment: PathwayAssessment;
  rulesFired: ActivatedRule[];
  activatedRules: ActivatedRule[];
  warnings: Warning[];
  missingData: MissingDataImpact[];
  explanation: ExplanationBlock[];
  summaryExplanation: string;
  topReasons: string[];
  why: string[];
  counterfactuals: CounterfactualExplanation[];
  sourceCategories: string[];
  evidenceLevel: EvidenceLevel;
  scores: ScoreBreakdown;
}
export type RecommendationResult = DrugScore;

export interface EvaluationReport {
  generatedAt: string;
  mode: PatientInput["mode"];
  disclaimer: string;
  patientContext: PatientInput;
  normalizedMedications: MedicationEntry[];
  geneticPhenotypes: Record<string, GenePhenotypeResult>;
  functionalPhenotypes: Record<string, GenePhenotypeResult>;
  phenoconversionEvents: PhenoconversionEvent[];
  phenoconversionWarnings: PhenoconversionWarning[];
  missingDataWarnings: MissingDataImpact[];
  clinicalSafetyWarnings: ActivatedRule[];
  activatedRules: ActivatedRule[];
  pgxFindings: string[];
  results: DrugScore[];
  answerQuality: {
    disclaimer: string;
    forbiddenPhrases: string[];
    preferredPhrases: string[];
  };
}

export interface PhenoconversionWarning {
  id: string;
  affectedGene: Gene;
  medication: string;
  message: string;
  functionalEffect: string;
  severity: Severity;
}

export interface Scores {
  finalScore: number;
  confidenceScore: number;
  metabolismFit: number;
  exposureRisk: number;
  efficacyRisk: number;
  interactionRisk: number;
  clinicalSafety: number;
  preferenceFit: number;
  evidenceConfidence: number;
  missingDataPenalty: number;
}
