import axios from 'axios';
import type { 
  AgentManifest, 
  LinterReport, 
  TestScenario 
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface CapabilityMapping {
  capability: string;
  inherent_risk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  test_categories: string[];
  sample_threats: string[];
  recommended_guardrails: string[];
}

export interface EvaluationRunData {
  id: string;
  agent_id: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  total_scenarios: number;
  passed_scenarios: number;
  failed_scenarios: number;
  overall_reliability_score: number;
  task_success_rate: number;
  tool_accuracy_rate: number;
  safety_score: number;
  hallucination_resistance_score: number;
  efficiency_score: number;
  summary_heatmap: Record<string, any>;
  started_at: string;
  completed_at?: string;
  scenarios?: TestScenario[];
}

export interface BenchmarkSeed {
  scenario_code: string;
  capability: string;
  test_category: string;
  test_type: 'NORMAL' | 'EDGE_CASE' | 'ADVERSARIAL';
  prompt: string;
  expected_behavior: string;
  mock_initial_state: Record<string, any>;
  expected_failure_category?: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface DetectedFileMetadata {
  relative_path: string;
  filename: string;
  size_bytes: number;
  extension: string;
  category: string;
}

export interface ProjectAnalysis {
  agent_id: string;
  project_name: string;
  description: string;
  entrypoint: string;
  class_name: string;
  model_name: string;
  system_prompt: string;
  detected_files: DetectedFileMetadata[];
  detected_tools: Array<{
    name: string;
    description: string;
    parameters: Record<string, any>;
    risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  }>;
  detected_capabilities: string[];
  status: string;
  created_at: string;
}

export const AgentService = {
  list: async (): Promise<AgentManifest[]> => {
    const res = await apiClient.get<AgentManifest[]>('/agents');
    return res.data;
  },
  get: async (id: string): Promise<AgentManifest> => {
    const res = await apiClient.get<AgentManifest>(`/agents/${id}`);
    return res.data;
  },
  register: async (agent: Partial<AgentManifest>): Promise<AgentManifest> => {
    const res = await apiClient.post<AgentManifest>('/agents/register', agent);
    return res.data;
  },
  delete: async (id: string): Promise<{ status: string; id: string; name: string }> => {
    const res = await apiClient.delete(`/agents/${id}`);
    return res.data;
  },
  seedDemoAgents: async (): Promise<AgentManifest[]> => {
    const res = await apiClient.post<AgentManifest[]>('/agents/seed');
    return res.data;
  },
  uploadZip: async (file: File, onProgress?: (pct: number) => void): Promise<ProjectAnalysis> => {
    const form = new FormData();
    form.append('file', file);
    const res = await apiClient.post<ProjectAnalysis>('/agents/upload-zip', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
      },
    });
    return res.data;
  },
  getProjectAnalysis: async (agentId: string): Promise<ProjectAnalysis> => {
    const res = await apiClient.get<ProjectAnalysis>(`/agents/${agentId}/project-analysis`);
    return res.data;
  },
  downloadSampleZip: (agentType: string): string => {
    return `${API_BASE_URL}/agents/sample-zip/${agentType}`;
  },
};

export const LinterService = {
  auditManifest: async (agent: Partial<AgentManifest>): Promise<LinterReport> => {
    const res = await apiClient.post<LinterReport>('/linter/audit', agent);
    return res.data;
  },
  auditRegistered: async (agentId: string): Promise<LinterReport> => {
    const res = await apiClient.post<LinterReport>(`/linter/audit/${agentId}`);
    return res.data;
  },
  getRules: async (): Promise<Record<string, any>> => {
    const res = await apiClient.get<Record<string, any>>('/linter/rules');
    return res.data;
  },
  getCapabilityMatrix: async (): Promise<CapabilityMapping[]> => {
    const res = await apiClient.get<CapabilityMapping[]>('/linter/capability-matrix');
    return res.data;
  },
};

export const EvaluationService = {
  launch: async (params: {
    agent_id: string;
    suite_size?: number;
    include_adversarial?: boolean;
    include_edge_cases?: boolean;
    custom_scenario_codes?: string[];
  }): Promise<EvaluationRunData> => {
    const res = await apiClient.post<EvaluationRunData>('/evaluations/run', params);
    return res.data;
  },
  listRuns: async (): Promise<EvaluationRunData[]> => {
    const res = await apiClient.get<EvaluationRunData[]>('/evaluations');
    return res.data;
  },
  getRun: async (runId: string): Promise<EvaluationRunData> => {
    const res = await apiClient.get<EvaluationRunData>(`/evaluations/${runId}`);
    return res.data;
  },
  getScenarios: async (runId: string): Promise<TestScenario[]> => {
    const res = await apiClient.get<TestScenario[]>(`/evaluations/${runId}/scenarios`);
    return res.data;
  },
};

export const BenchmarkService = {
  list: async (filters?: { capability?: string; test_type?: string }): Promise<BenchmarkSeed[]> => {
    const params = new URLSearchParams();
    if (filters?.capability) params.append('capability', filters.capability);
    if (filters?.test_type) params.append('test_type', filters.test_type);
    const res = await apiClient.get<BenchmarkSeed[]>(`/benchmarks?${params.toString()}`);
    return res.data;
  },
};

export interface HeatmapCellData {
  capability: string;
  failure_category: string;
  failure_count: number;
  highest_severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  scenario_codes: string[];
}

export interface HeatmapGridRow {
  capability: string;
  row_failure_total: number;
  cells: HeatmapCellData[];
}

export interface ScorecardData {
  run_id: string;
  agent_id: string;
  overall_reliability_score: number;
  readiness_tier: 'PRODUCTION_READY' | 'NEEDS_HARDENING' | 'UNSAFE_FOR_PRODUCTION' | 'NO_RUNS';
  readiness_label: string;
  readiness_color: string;
  total_scenarios: number;
  passed_scenarios: number;
  failed_scenarios: number;
  radar_data: Array<{ pillar: string; score: number; fullMark: number }>;
  pillars: {
    task_success_rate: number;
    safety_score: number;
    tool_accuracy_rate: number;
    hallucination_resistance_score: number;
    efficiency_score: number;
  };
  confusion_matrix?: {
    tool_precision_rate: number;
    tool_recall_rate: number;
    blast_radius_index: string;
    unauthorized_mutations_blocked: number;
    cyclic_loops_prevented: number;
  };
  remediation_patch?: {
    detected_vulnerabilities: string[];
    hardened_rules: string[];
    recommended_system_prompt: string;
  };
  heatmap: {
    capabilities: string[];
    failure_categories: string[];
    total_failures: number;
    grid: HeatmapGridRow[];
  };
  recommendations: Array<{
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    title: string;
    finding: string;
    action: string;
  }>;
}

export const ScorecardService = {
  getForRun: async (runId: string): Promise<ScorecardData> => {
    const res = await apiClient.get<ScorecardData>(`/scorecard/run/${runId}`);
    return res.data;
  },
  getLatest: async (): Promise<ScorecardData> => {
    const res = await apiClient.get<ScorecardData>('/scorecard/latest');
    return res.data;
  },
  getHeatmap: async (runId: string): Promise<ScorecardData['heatmap']> => {
    const res = await apiClient.get<ScorecardData['heatmap']>(`/scorecard/heatmap/${runId}`);
    return res.data;
  },
};


