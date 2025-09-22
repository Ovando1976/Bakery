"use client";
import * as React from "react";
import { Box, Paper, Stack, Typography, Button, Chip } from "@mui/material";
export default function PTOApprovals() {
  const mock = [
    {
      id: "r1",
      emp: "Alex Rivera",
      range: "Oct 10–12",
      type: "vacation",
      status: "pending",
    },
    {
      id: "r2",
      emp: "Maya Chen",
      range: "Oct 3",
      type: "sick",
      status: "pending",
    },
  ];
  return (
    <Stack spacing={1}>
      {mock.map((r) => (
        <Paper
          key={r.id}
          sx={{ p: 2, display: "flex", alignItems: "center", gap: 2 }}
        >
          <Typography sx={{ flex: 1 }}>
            {r.emp} — {r.range} ({r.type})
          </Typography>
          <Chip label={r.status} size="small" />
          <Button variant="contained" size="small">
            Approve
          </Button>
          <Button variant="outlined" size="small" color="error">
            Deny
          </Button>
        </Paper>
      ))}
    </Stack>
  );
}
