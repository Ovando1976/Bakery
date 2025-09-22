"use client";
import * as React from "react";
import {
  Box,
  Paper,
  Typography,
  Stack,
  TextField,
  Button,
  Avatar,
  Alert,
} from "@mui/material";
export default function TimeclockKiosk() {
  const [pin, setPin] = React.useState("");
  const [state, setState] = React.useState<{
    name?: string;
    last?: string;
    error?: string;
  }>({});
  function punch(dir: "in" | "out") {
    setState({
      name: "Sample Employee",
      last: new Date().toLocaleTimeString(),
    });
    setPin("");
  }
  return (
    <Box sx={{ display: "grid", placeItems: "center", minHeight: "70vh" }}>
      <Paper sx={{ p: 4, width: 380 }} elevation={3}>
        <Stack spacing={2} alignItems="center">
          <Avatar sx={{ width: 72, height: 72 }}>SE</Avatar>
          <Typography variant="h5">Timeclock</Typography>
          {state.error && <Alert severity="error">{state.error}</Alert>}
          <TextField
            label="PIN"
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            fullWidth
          />
          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              size="large"
              onClick={() => punch("in")}
            >
              Clock In
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => punch("out")}
            >
              Clock Out
            </Button>
          </Stack>
          {state.last && (
            <Typography color="text.secondary">
              Last punch recorded at {state.last}
            </Typography>
          )}
        </Stack>
      </Paper>
    </Box>
  );
}
