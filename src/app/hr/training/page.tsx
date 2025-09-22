"use client";
import * as React from "react";
import {
  Box,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  Typography,
} from "@mui/material";
export default function TrainingMatrix() {
  const people = [
    { name: "Alex", skills: { mixer: 2, oven: 1, pack: 3 } },
    { name: "Maya", skills: { mixer: 1, bench: 3, oven: 2 } },
  ];
  const stations = [
    "mixer",
    "bench",
    "proofer",
    "oven",
    "decor",
    "pack",
  ] as const;
  return (
    <Paper>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Employee</TableCell>
            {stations.map((s) => (
              <TableCell key={s}>{s}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {people.map((p) => (
            <TableRow key={p.name}>
              <TableCell>{p.name}</TableCell>
              {stations.map((s) => (
                <TableCell key={s}>
                  {p.skills[s as keyof typeof p.skills] ? (
                    <Chip
                      size="small"
                      label={`L${p.skills[s as keyof typeof p.skills]}`}
                    />
                  ) : (
                    <Typography color="text.disabled">—</Typography>
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}
