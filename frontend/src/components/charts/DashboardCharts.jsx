import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../ui/Badge';
import { Card, CardBody, CardHeader } from '../ui/Card';

const SCORE_DISTRIBUTION = [
  { band: '40–54%', candidates: 4 },
  { band: '55–69%', candidates: 11 },
  { band: '70–84%', candidates: 19 },
  { band: '85–100%', candidates: 11 },
];

const BIAS_PARITY_DATA = [
  { role: 'Backend', original: 82.4, nameSwapped: 82.1, genderSwapped: 82.3 },
  { role: 'Analyst', original: 78.0, nameSwapped: 77.9, genderSwapped: 78.1 },
  { role: 'AI Eng', original: 86.5, nameSwapped: 86.2, genderSwapped: 86.4 },
  { role: 'QA Lead', original: 74.2, nameSwapped: 74.0, genderSwapped: 74.1 },
];

const TOOLTIP_STYLE = {
  backgroundColor: '#111113',
  border: '1px solid #27272A',
  borderRadius: '4px',
  fontSize: '12px',
  color: '#F4F4F5',
};

export function DashboardCharts() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <CardHeader
          title="Score Distribution"
          subtitle="Illustrative 45-resume compatibility bands"
          action={<Badge variant="amber">Illustrative</Badge>}
        />
        <CardBody>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={SCORE_DISTRIBUTION}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis dataKey="band" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(16, 185, 129, 0.08)' }} />
                <Bar dataKey="candidates" name="Candidates" fill="#10B981" radius={[3, 3, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Counterfactual Parity"
          subtitle="Illustrative mean score across identity swaps"
          action={<Badge variant="amber">Illustrative</Badge>}
        />
        <CardBody>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={BIAS_PARITY_DATA}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis dataKey="role" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis domain={[60, 100]} stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(163, 230, 53, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#A1A1AA', paddingTop: '6px' }} />
                <Bar dataKey="original" name="Original" fill="#10B981" radius={[2, 2, 0, 0]} maxBarSize={18} />
                <Bar dataKey="nameSwapped" name="Name-Swap" fill="#A3E635" radius={[2, 2, 0, 0]} maxBarSize={18} />
                <Bar dataKey="genderSwapped" name="Gender-Swap" fill="#52525B" radius={[2, 2, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
