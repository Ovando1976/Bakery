"use client";
import * as React from "react";
import { format, addDays, startOfWeek } from "date-fns";
import {
  Box,
  Paper,
  Grid,
  Typography,
  Stack,
  Chip,
  Button,
  Select,
  MenuItem,
} from "@mui/material";
import {
  listEmployees,
  listShifts,
  upsertShift,
  isEligibleForStation,
} from "@/src/hr/api";
import type { EmployeeDoc, StationKey } from "@/src/hr/types";

const ORG = "three-little-birds";
const SITE = "main";
const STATIONS: StationKey[] = [
  "mixer",
  "bench",
  "proofer",
  "oven",
  "decor",
  "pack",
  "driver",
  "cafe",
];

export default function WeekScheduler() {
  const [anchor, setAnchor] = React.useState(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [emps, setEmps] = React.useState<EmployeeDoc[]>([]);
  const [shifts, setShifts] = React.useState<any[]>([]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(anchor, i));

  React.useEffect(() => {
    listEmployees(ORG, SITE).then(setEmps);
  }, []);
  React.useEffect(() => {
    refresh();
  }, [anchor]);
  async function refresh() {
    const s = await listShifts(
      ORG,
      SITE,
      format(days[0], "yyyy-MM-dd"),
      format(days[6], "yyyy-MM-dd")
    );
    setShifts(s);
  }

  return (
    <Box>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography variant="h6">Week of {format(anchor, "MMM d")}</Typography>
        <Stack direction="row" spacing={1}>
          <Button onClick={() => setAnchor(addDays(anchor, -7))}>Prev</Button>
          <Button onClick={() => setAnchor(addDays(anchor, 7))}>Next</Button>
        </Stack>
      </Stack>

      {STATIONS.map((station) => (
        <Paper key={station} sx={{ p: 1, mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            {station.toUpperCase()}
          </Typography>
          <Grid container spacing={1}>
            {days.map((d, i) => (
              <Grid item xs={12} sm={6} md={12 / 7} key={i}>
                <DayCell
                  date={d}
                  station={station}
                  emps={emps}
                  shifts={shifts.filter(
                    (s) =>
                      s.date === format(d, "yyyy-MM-dd") &&
                      s.station === station
                  )}
                  onCreate={async (start, end, empId) => {
                    await upsertShift(ORG, SITE, {
                      date: format(d, "yyyy-MM-dd"),
                      station,
                      role: station,
                      start,
                      end,
                      empId,
                      status: empId ? "assigned" : "open",
                    });
                    await refresh();
                  }}
                />
              </Grid>
            ))}
          </Grid>
        </Paper>
      ))}
    </Box>
  );
}
