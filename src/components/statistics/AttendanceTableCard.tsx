import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { PlayerAttendance } from '@/lib/statistics';

/** Aanwezigheid per speler; toont de eerste tien en klapt uit naar iedereen. */
export const AttendanceTableCard = ({ title, rows }: { title: string; rows: PlayerAttendance[] }) => {
  const [showAll, setShowAll] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Spelers op basis van aanwezigheid percentage</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Speler</TableHead>
              <TableHead className="text-right">%</TableHead>
              <TableHead className="text-right">Aantal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(showAll ? rows : rows.slice(0, 10)).map((player) => (
              <TableRow key={player.name}>
                <TableCell className="font-medium">{player.name}</TableCell>
                <TableCell className="text-right">{player.percentage}%</TableCell>
                <TableCell className="text-right">{player.attended}/{player.total}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {rows.length > 10 && (
          <div className="mt-4 text-center">
            <Button variant="outline" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Toon minder' : 'Toon alle spelers'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
