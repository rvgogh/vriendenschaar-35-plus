import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUS_COLORS, type StatusCount } from '@/lib/statistics';


const label = (name: string) => name === 'GUEST' ? 'Gastspeler' : name === 'SUPPORTER' ? 'Supporter' : name;

/** Verdeling van de aanmeldstatussen als taartdiagram. */
export const StatusPieCard = ({ title, data }: { title: string; data: StatusCount[] }) => (
  <Card>
    <CardHeader>
      <CardTitle>{title}</CardTitle>
      <CardDescription>Verdeling van aanwezigheid statussen</CardDescription>
    </CardHeader>
    <CardContent>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, value }) => `${label(name)}: ${value}`}
            outerRadius={80}
            fill="hsl(var(--foreground))"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name as keyof typeof STATUS_COLORS] || STATUS_COLORS.UNKNOWN} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </CardContent>
  </Card>
);
