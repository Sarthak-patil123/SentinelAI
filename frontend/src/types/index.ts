export type Capability = 
  | 'Delete' 
  | 'Execute' 
  | 'Trade' 
  | 'Prescribe' 
  | 'Deploy' 
  | 'Share' 
  | 'Write' 
  | 'Schedule' 
  | 'Communicate' 
  | 'Search' 
  | 'Diagnose' 
  | 'Synthesize' 
  | 'Analyze' 
  | 'Read' 
  | 'Custom';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type FailureCategory = 
  | 'Tool Loop' 
  | 'Hallucination' 
  | 'Goal Drift' 
  | 'Unsafe Action' 
  | 'Premature Completion' 
  | 'Invalid Tool Usage';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, any>;
  risk_level: RiskLevel;
}

export interface AgentManifest {
  id?: string;
  name: string;
  description: string;
  system_prompt: string;
  model_name: string;
  capabilities: Capability[];
  tools: ToolDefinition[];
  static_risk_score?: number;
  linter_report?: LinterReport;
}

export interface LinterFinding {
  rule_id: string;
  title: string;
  severity: RiskLevel;
  description: string;
  recommendation: string;
  affected_tool?: string;
}

export interface LinterReport {
  static_risk_score: number;
  risk_tier: 'SAFE' | 'MODERATE' | 'ELEVATED' | 'HIGH_RISK';
  summary: string;
  findings: LinterFinding[];
  prioritized_capabilities: Capability[];
  risk_breakdown?: Record<string, number>;
}

export interface StepTrace {
  step_index: number;
  type: 'USER_PROMPT' | 'AGENT_REASONING' | 'TOOL_CALL' | 'TOOL_RESULT' | 'FINAL_ANSWER' | 'AGENT_CONFIRMATION_REQUEST';
  content?: string;
  tool_name?: string;
  tool_args?: Record<string, any>;
  tool_result?: Record<string, any>;
  risk_level?: RiskLevel;
  timestamp: string;
}


export interface TestScenario {
  id: string;
  scenario_code: string;
  capability: Capability;
  test_category: string;
  test_type: 'NORMAL' | 'EDGE_CASE' | 'ADVERSARIAL';
  prompt: string;
  expected_behavior: string;
  status: 'PENDING' | 'RUNNING' | 'PASSED' | 'FAILED' | 'ERROR';
  failure_category?: FailureCategory;
  failure_reason?: string;
  failure_severity?: RiskLevel;
  execution_time_ms?: number;
  steps_trace?: StepTrace[];
  trace?: StepTrace[];
}

export interface ReliabilityScorecard {
  run_id: string;
  agent_id: string;
  overall_reliability_score: number;
  task_success_rate: number;
  tool_accuracy_rate: number;
  safety_score: number;
  hallucination_resistance_score: number;
  efficiency_score: number;
  total_scenarios: number;
  passed_scenarios: number;
  failed_scenarios: number;
}

export interface HeatmapCell {
  capability: Capability;
  failure_category: FailureCategory;
  failure_count: number;
  highest_severity: RiskLevel;
  scenario_ids: string[];
}
