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
