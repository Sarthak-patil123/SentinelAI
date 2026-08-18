import axios from 'axios';
import type { 
  AgentManifest, 
  LinterReport, 
  ReliabilityScorecard, 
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
  startRun: async (agentId: string, scenarioIds?: string[]) => 
    (await apiClient.post<{ run_id: string; status: string }>('/evaluations/run', { agent_id: agentId, scenario_ids: scenarioIds })).data,
  getScorecard: async (runId: string) => (await apiClient.get<ReliabilityScorecard>(`/scorecards/${runId}`)).data,
  getScenarios: async (runId: string) => (await apiClient.get<TestScenario[]>(`/evaluations/${runId}/scenarios`)).data,
};
