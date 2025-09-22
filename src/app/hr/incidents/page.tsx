"use client";
import * as React from "react";
import { Paper, Stack, TextField, Button, Typography } from "@mui/material";
export default function Incidents() {
  const [text, setText] = React.useState("");
  const [rows, setRows] = React.useState<any[]>([]);
  return (
    <Stack spacing={1}>
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2">New Report</Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
          <TextField
            fullWidth
            label="What happened?"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button
            variant="contained"
            onClick={() => {
              if (text)
                setRows((r) => [
                  { id: Date.now(), text, status: "open" },
                  ...r,
                ]);
              setText("");
            }}
          >
            Log
          </Button>
        </Stack>
      </Paper>
      {rows.map((r) => (
        <Paper key={r.id} sx={{ p: 2 }}>
          <Typography>{r.text}</Typography>
          <Typography color="text.secondary">status: {r.status}</Typography>
        </Paper>
      ))}
    </Stack>
  );
}
