import { getDashboard } from '../services/dashboardService.js';

export function showDashboard(req, res) {
  res.json({ data: getDashboard() });
}
