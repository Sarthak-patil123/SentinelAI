import axios from 'axios';
import type { AgentManifest, LinterReport, ReliabilityScorecard, TestScenario } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const AgentService = {
  list: async () => (await apiClient.get<AgentManifest[]>('/agents')).data,
  get: async (id: string) => (await apiClient.get<AgentManifest>(`/agents/${id}`)).data,
  register: async (agent: AgentManifest) => (await apiClient.post<AgentManifest>('/agents/register', agent)).data,
  lint: async (agent: AgentManifest) => (await apiClient.post<LinterReport>('/linter/audit', agent)).data,
};

export const EvaluationService = {
  startRun: async (agentId: string, scenarioIds?: string[]) => 
    (await apiClient.post<{ run_id: string; status: string }>('/evaluations/run', { agent_id: agentId, scenario_ids: scenarioIds })).data,
  getScorecard: async (runId: string) => (await apiClient.get<ReliabilityScorecard>(`/scorecards/${runId}`)).data,
  getScenarios: async (runId: string) => (await apiClient.get<TestScenario[]>(`/evaluations/${runId}/scenarios`)).data,
};
