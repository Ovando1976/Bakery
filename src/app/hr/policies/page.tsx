"use client";
import * as React from "react";
import { Paper, Stack, TextField, Button, Typography } from "@mui/material";
const DEFAULT = JSON.stringify(
  {
    breaks: { mealAfterMin: 300, restAfterMin: 240, mealDurationMin: 30 },
    overtime: { dailyThresholdHrs: 8, weeklyThresholdHrs: 40 },
    restBetweenShifts: { minHours: 10 },
  },
  null,
  2
);
export default function Policies() {
  const [json, setJson] = React.useState(DEFAULT);
  const [msg, setMsg] = React.useState<string>("");
  return (
    <Stack spacing={1}>
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2">Policy JSON</Typography>
        <TextField
          multiline
          minRows={10}
          fullWidth
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <Button
            variant="contained"
            onClick={() => {
              try {
                JSON.parse(json);
                setMsg("Saved (mock)");
              } catch {
                setMsg("Invalid JSON");
              }
            }}
          >
            Save
          </Button>
          {msg && <Typography color="text.secondary">{msg}</Typography>}
        </Stack>
      </Paper>
    </Stack>
  );
}
